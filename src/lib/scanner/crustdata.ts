import { includeKeywords, matchesKeywords } from "./keywords";
import type { Company, ScannedJob } from "@/types";

// Crustdata's indexed job dataset, used as a fallback for Workday boards when Workday blocks direct requests
// (Cloudflare challenge). Its Workday-sourced records keep Workday's URL, req ID and posted date, so jobs get the
// same IDs as the direct fetcher. The index lags about a day and can miss postings, so a job missing here doesn't
// mean it closed. Costs about 0.03 credits per job returned; the key is CRUSTDATA_API_KEY in .env.
const API = "https://api.crustdata.com/job/search";
const PAGE_SIZE = 200;
const MAX_RESULTS = 1000; // credit guard: stop paging past this

interface CDJob {
  job_details?: { title?: string; url?: string; workplace_type?: string };
  location?: { raw?: string };
  metadata?: { date_added?: string };
}

interface CDResponse {
  job_listings?: CDJob[];
  next_cursor?: string | null;
}

// Workday req ID from the posting URL: ".../Senior-Manager--Product-Operations_REF089355W" -> "REF089355W".
// A short "-1" suffix marks a re-posted req and isn't part of the ID the direct fetcher uses.
function reqIdFromUrl(url: string): string {
  return (url.split("?")[0].split("_").pop() ?? "").replace(/-\d{1,2}$/, "");
}

export async function fetchCrustdataWorkday(company: Company): Promise<ScannedJob[]> {
  const key = process.env.CRUSTDATA_API_KEY?.trim();
  if (!key) throw new Error("CRUSTDATA_API_KEY is not set");
  if (!company.crustdataDomain) throw new Error(`no crustdataDomain for ${company.slug}`);
  const tenant = company.slug;

  // Narrow by title phrase server-side to keep credit use low, then apply the direct fetcher's keyword match
  const filters = {
    op: "and",
    conditions: [
      { field: "company.basic_info.primary_domain", type: "=", value: company.crustdataDomain },
      { field: "job_details.source", type: "=", value: "workday" },
      { field: "location.country", type: "=", value: "United States" },
      {
        op: "or",
        conditions: includeKeywords(company.category, company.keywords)
          .map((kw) => ({ field: "job_details.title", type: "[.]", value: kw })),
      },
    ],
  };
  const fields = ["job_details.title", "job_details.url", "job_details.workplace_type", "location.raw", "metadata.date_added"];

  const listings: CDJob[] = [];
  let cursor: string | null = null;
  do {
    const res = await fetch(API, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-api-version": "2025-11-01", Authorization: `Bearer ${key}` },
      body: JSON.stringify({ filters, fields, limit: PAGE_SIZE, ...(cursor ? { cursor } : {}) }),
    });
    if (!res.ok) throw new Error(`Crustdata HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
    const data = await res.json() as CDResponse;
    listings.push(...(data.job_listings ?? []));
    cursor = data.next_cursor ?? null;
  } while (cursor && listings.length < MAX_RESULTS);

  const jobs = new Map<string, ScannedJob>();
  for (const listing of listings) {
    const title = listing.job_details?.title?.trim() ?? "";
    const url = listing.job_details?.url ?? "";
    // Only this tenant's Workday postings, so IDs line up with the direct fetcher's
    if (!title || !url.startsWith(`https://${tenant}.`) || !url.includes(".myworkdayjobs.com/")) continue;
    if (!matchesKeywords(title, null, company.category, company.keywords)) continue;
    const id = reqIdFromUrl(url);
    if (!id) continue;

    const loc = listing.location?.raw ?? "";
    const createdAt = listing.metadata?.date_added?.split("T")[0] ?? null;
    const prev = jobs.get(id);
    if (prev && (prev.createdAt ?? "") >= (createdAt ?? "")) continue; // keep the newest copy of a req

    jobs.set(id, {
      id: `workday-${tenant}-${id}`,
      source: "workday",
      slug: company.slug,
      label: company.label,
      title,
      location: loc || "United States",
      country: "US",
      region: null,
      city: null,
      remote: /remote/i.test(loc) || /remote/i.test(listing.job_details?.workplace_type ?? ""),
      locationConfidence: "high",
      url,
      department: null,
      createdAt,
      category: company.category,
    });
  }

  console.log(`[crustdata:${tenant}] ${jobs.size} matching ${company.category} jobs (${listings.length} returned)`);
  return [...jobs.values()];
}
