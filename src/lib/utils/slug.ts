/**
 * URL canonicalization and slug utilities for DSA entities.
 * Used for consistent routing and duplicate question detection.
 */

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function normalizeEnumToken(input: string): string {
  return input
    .trim()
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .split(" ")
    .map((word) => (word ? word.charAt(0).toUpperCase() + word.slice(1).toLowerCase() : ""))
    .join(" ");
}

export interface ExternalProblemIdentity {
  canonicalUrl: string | null;
  externalId: string | null;
  externalPlatform: string | null;
}

/**
 * Normalizes known competitive programming / interview URLs to a canonical form
 * and extracts a platform-scoped external ID to prevent duplicate questions across sheets.
 */
export function extractExternalProblemIdentity(rawUrl?: string | null): ExternalProblemIdentity {
  if (!rawUrl) {
    return { canonicalUrl: null, externalId: null, externalPlatform: null };
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { canonicalUrl: null, externalId: null, externalPlatform: null };
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return { canonicalUrl: null, externalId: null, externalPlatform: null };
  }

  const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
  const cleanPath = parsed.pathname.replace(/\/+$/, "");

  // LeetCode: https://leetcode.com/problems/two-sum/... -> leetcode:two-sum
  if (host === "leetcode.com" || host === "leetcode.cn") {
    const match = cleanPath.match(/^\/problems\/([a-z0-9-]+)/i);
    if (match?.[1]) {
      const slug = match[1].toLowerCase();
      return {
        canonicalUrl: `https://leetcode.com/problems/${slug}/`,
        externalId: `leetcode:${slug}`,
        externalPlatform: "leetcode",
      };
    }
  }

  // GeeksforGeeks: https://www.geeksforgeeks.org/problems/slug/1 -> gfg:slug
  if (host === "geeksforgeeks.org" || host === "practice.geeksforgeeks.org") {
    const match = cleanPath.match(/^\/problems\/([a-z0-9-]+)/i);
    if (match?.[1]) {
      const slug = match[1].toLowerCase();
      return {
        canonicalUrl: `https://www.geeksforgeeks.org/problems/${slug}/`,
        externalId: `gfg:${slug}`,
        externalPlatform: "geeksforgeeks",
      };
    }
  }

  // Codeforces: https://codeforces.com/problemset/problem/4/A -> codeforces:4-A
  if (host === "codeforces.com") {
    const match = cleanPath.match(/^\/(?:problemset\/problem|contest)\/(\d+)\/(?:problem\/)?([a-z0-9]+)/i);
    if (match?.[1] && match?.[2]) {
      const id = `${match[1]}-${match[2].toUpperCase()}`;
      return {
        canonicalUrl: `https://codeforces.com/problemset/problem/${match[1]}/${match[2].toUpperCase()}`,
        externalId: `codeforces:${id}`,
        externalPlatform: "codeforces",
      };
    }
  }

  // HackerRank: https://www.hackerrank.com/challenges/slug
  if (host === "hackerrank.com") {
    const match = cleanPath.match(/^\/challenges\/([a-z0-9-]+)/i);
    if (match?.[1]) {
      const slug = match[1].toLowerCase();
      return {
        canonicalUrl: `https://www.hackerrank.com/challenges/${slug}`,
        externalId: `hackerrank:${slug}`,
        externalPlatform: "hackerrank",
      };
    }
  }

  // Generic canonicalization: strip query tracking params & trailing slash
  return {
    canonicalUrl: `${parsed.protocol}//${host}${cleanPath}`,
    externalId: null,
    externalPlatform: host,
  };
}
