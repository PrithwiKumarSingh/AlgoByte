import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { validateImportPayloadWithRowErrors } from "@/lib/validations/import";
import { extractExternalProblemIdentity, slugify } from "@/lib/utils/slug";

describe("Import validation and canonicalization", () => {
  it("validates a well-formed sheet JSON payload", () => {
    const result = validateImportPayloadWithRowErrors({
      sheet: { name: "Blind 75", description: "Core problems" },
      questions: [
        {
          title: "Two Sum",
          description: null,
          difficulty: "EASY",
          problemUrl: "https://leetcode.com/problems/two-sum/",
          topics: ["Arrays"],
          patterns: ["Hashing"],
          companies: [],
          position: 1,
        },
      ],
    });

    expect(result.success).toBe(true);
    expect(result.errors).toHaveLength(0);
    expect(result.data?.questions[0]?.title).toBe("Two Sum");
  });

  it("reports row-level errors for invalid question fields", () => {
    const result = validateImportPayloadWithRowErrors({
      sheet: { name: "Test Sheet" },
      questions: [
        {
          title: "",
          difficulty: "INVALID_LEVEL",
          problemUrl: "not-a-url",
        },
      ],
    });

    expect(result.success).toBe(false);
    expect(result.errors.some((e) => e.rowIndex === 0 && e.field === "title")).toBe(true);
    expect(result.errors.some((e) => e.rowIndex === 0 && e.field === "difficulty")).toBe(
      true
    );
    expect(result.errors.some((e) => e.rowIndex === 0 && e.field === "problemUrl")).toBe(
      true
    );
  });

  it("extracts canonical LeetCode, GFG, and Codeforces identities", () => {
    const lc = extractExternalProblemIdentity(
      "https://leetcode.com/problems/two-sum/description/?envType=daily"
    );
    expect(lc.externalId).toBe("leetcode:two-sum");
    expect(lc.canonicalUrl).toBe("https://leetcode.com/problems/two-sum/");

    const gfg = extractExternalProblemIdentity(
      "https://www.geeksforgeeks.org/problems/kadanes-algorithm-1587115620/1"
    );
    expect(gfg.externalId).toBe("gfg:kadanes-algorithm-1587115620");

    const cf = extractExternalProblemIdentity(
      "https://codeforces.com/problemset/problem/4/a"
    );
    expect(cf.externalId).toBe("codeforces:4-A");
    expect(slugify("Sliding Window!")).toBe("sliding-window");
  });

  it("validates the startup pattern-dsa-sheet.json dataset", () => {
    const raw = JSON.parse(
      fs.readFileSync(
        path.join(process.cwd(), "prisma/data/pattern-dsa-sheet.json"),
        "utf-8"
      )
    );
    const result = validateImportPayloadWithRowErrors({
      sheet: { name: "Pattern-Wise DSA Master Sheet" },
      questions: raw,
    });
    expect(result.success).toBe(true);
    expect(result.errors).toHaveLength(0);
    expect(result.data?.questions.length).toBe(185);
  });
});
