import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { financeNote, parseFinanceNote } from "../../src/finance-note.js";

const example = (name: string) =>
  readFileSync(new URL(`../../examples/finance-notes/${name}.md`, import.meta.url), "utf8");

describe("Given a portable finance note", () => {
  test("When reading the synthetic plan, then proposed amounts stay separate from observed deposits", () => {
    const plan = parseFinanceNote(example("pay-plan").replace(/\r?\n/g, "\r\n"));
    expect(plan).toMatchObject({
      kind: "pay-plan",
      statement: { depositConfirmed: false, netCents: 8000 },
      observed: [{ amountCents: 300 }],
      monthlyTargets: [{ amountCents: 400 }],
      proposal: { status: "draft", perPaycheck: [{ amountCents: 250 }] },
      fundPurposes: ["maintenance", "replacement"],
    });
  });

  test("When a paycheck or its allocation is off by one cent, then validation fails", () => {
    const plan = parseFinanceNote(example("pay-plan"));
    if (plan.kind !== "pay-plan") throw new Error("Wrong fixture");
    for (const key of ["salaryCents", "taxesCents"] as const) {
      const statement = { ...plan.statement, [key]: plan.statement[key] + 1 };
      expect(financeNote.safeParse({ ...plan, statement }).success).toBe(false);
    }
    plan.proposal.oneTime[0]!.amountCents++;
    expect(financeNote.safeParse(plan).success).toBe(false);
  });

  test("When a cash flow includes private fields or inconsistent totals, then the parser rejects it", () => {
    const note = parseFinanceNote(example("cash-flow"));
    if (note.kind !== "cash-flow") throw new Error("Wrong fixture");
    for (const patch of [{ accountId: "synthetic" }, { netCents: 1 }, { possibleTransferCents: 3500 }]) {
      expect(financeNote.safeParse({ ...note, months: [{ ...note.months[0], ...patch }] }).success).toBe(false);
    }
  });

  test("When structured data is missing or ambiguous, then parsing stops", () => {
    expect(() => parseFinanceNote("# Empty")).toThrow("Expected one JSON block");
    expect(() => parseFinanceNote(example("cash-flow") + example("pay-plan"))).toThrow("Expected one JSON block");
  });
});
