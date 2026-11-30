const INCLUDE = [
  "strategy and operations",
  "strategy & operations",
  "strategy and ops",
  "strategy & ops",
  "strategy and bizops",
  "strategy & bizops",
  "strategy operations",
  "strategy ops",
  "strategy and planning",
  "strategy & planning",
  "bizops",
  "biz ops",
  "business ops",
  "business operations",
  "operations manager",
  "operations lead",
  "operations associate",
  "operations analyst",
  "operations specialist",
  "marketplace operations",
  "product operations",
  "revenue operations",
  "growth operations",
  "sales operations",
  "customer operations",
  "launch operations",
  "fleet operations",
  "logistics operations",
  "s&o",
  "gtm program manager",
  "operations program manager",
  "strategy program manager",
];

import { CX_INCLUDE, matchesCXKeywords } from "./cx-keywords";
import type { Category } from "@/types";

const EXCLUDE = ["actimize"];

function matchesSOKeywords(title: string, department?: string | null): boolean {
  const text = `${title} ${department ?? ""}`.toLowerCase();
  if (EXCLUDE.some((kw) => text.includes(kw))) return false;
  return INCLUDE.some((kw) => text.includes(kw));
}

// Punctuation-insensitive so "CSX - Manager" matches "csx manager"
const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9&]+/g, " ").trim();

export function matchesKeywords(
  title: string,
  department: string | null | undefined,
  category: Category,
  customKeywords?: string[],
): boolean {
  if (customKeywords) {
    const text = normalize(`${title} ${department ?? ""}`);
    return customKeywords.some((kw) => text.includes(normalize(kw)));
  }
  return category === "cx" ? matchesCXKeywords(title, department) : matchesSOKeywords(title, department);
}

// The phrases matchesKeywords looks for, for sources that narrow by title server-side before matching locally
export function includeKeywords(category: Category, customKeywords?: string[]): string[] {
  if (customKeywords) return customKeywords;
  return category === "cx" ? CX_INCLUDE : INCLUDE;
}
