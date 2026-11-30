export type Source = "greenhouse" | "ashby" | "smartrecruiters" | "waymo" | "ebay" | "uber" | "medallia" | "qualtrics" | "glassbox" | "workday" | "teamtailor" | "lever" | "adobe" | "tiktok";
export type Confidence = "high" | "medium" | "low" | "none";
export type Category = "so" | "cx" | "adobe";

export interface Company {
  slug: string;
  label: string;
  source: Source;
  category: Category;
  wdInstance?: string; // Workday only: "wd1", "wd5", etc. Defaults to "wd1"
  wdBoard?: string;    // Workday only: board path if different from slug
  crustdataDomain?: string; // Workday only: company domain for the Crustdata fallback used when Workday blocks direct requests
  ttDomain?: string;   // Teamtailor only: e.g. "careers.moove.io"
  keywords?: string[]; // Replaces the category keyword list (Workday scanner only)
  jdKeywords?: string[]; // Case-sensitive whole words required in the job description; replaces category keywords (TikTok scanner only)
  trackAll?: boolean;    // Keep every US job (no keyword filter) and record daily counts in DailyStat (Adobe scanner only)
}

// A fetch that returned some of a board's jobs but can't be trusted to list them all (e.g. from a fallback source).
// runScan adds and updates these jobs but leaves the board's missing jobs active instead of marking them closed.
export interface PartialFetch {
  jobs: ScannedJob[];
  partial: string; // why the result is partial, for the scan log
}

export interface ParsedLocation {
  raw: string | null;
  country: string | null;
  region: string | null;
  city: string | null;
  remote: boolean;
  confidence: Confidence;
  display: string;
}

export interface ScannedJob {
  id: string;
  source: Source;
  slug: string;
  label: string;
  title: string;
  location: string | null;
  country: string | null;
  region: string | null;
  city: string | null;
  remote: boolean;
  locationConfidence: Confidence;
  url: string;
  department: string | null;
  createdAt: string | null;
  category: Category;
}
