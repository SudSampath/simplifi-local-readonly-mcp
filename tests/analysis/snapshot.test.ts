import { parseFinanceNote } from "../../src/finance-note.js";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import { monthlyBurn } from "../../src/analysis/index.js";
import { saveSnapshot } from "../../src/snapshot.js";
import { aCachedTransaction } from "../support/fixtures.js";

describe("Given a private cash flow snapshot", () => {
  test("When saved twice, then only aggregate amounts appear and the original is preserved", () => {
    const directory = mkdtempSync(join(tmpdir(), "snapshot-"));
    try {
      const day = "2026-01-05";
      const synced = new Date(2026, 0, 5, 12);
      const report = monthlyBurn({
        transactions: [aCachedTransaction({ id: "private-id", amountCents: -1234, transactionDate: day })],
        from: "2026-01-01", to: day, asOf: day, cachedEarliest: day, cachedLatest: day,
      });
      const file = saveSnapshot(directory, report, synced);
      const note = readFileSync(file, "utf8");
      expect(note).toContain("-$12.34 net");
      expect(note).toContain("2026-01 (partial)");
      expect(parseFinanceNote(note)).toMatchObject({
        version: 1, kind: "cash-flow", months: [{ netCents: -1234, outflowCents: 1234 }],
      });
      expect(() => parseFinanceNote(note.replace('"version": 1', '"version": 2'))).toThrow();
      expect(note).not.toContain("private-id");
      expect(() => saveSnapshot(directory, report, synced)).toThrow(/EEXIST/);
      expect(readFileSync(file, "utf8")).toBe(note);
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });
});
