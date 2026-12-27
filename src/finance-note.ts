import { z } from "zod";

const cents = z.number().int().safe();
const amount = cents.nonnegative();
const base = z.object({
  version: z.literal(1),
  currency: z.literal("USD"),
  asOf: z.string().date(),
}).strict();

const month = z.object({
  month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
  complete: z.boolean(),
  inflowCents: amount,
  outflowCents: amount,
  netCents: cents,
  possibleTransferCents: amount,
  uncategorizedCents: amount,
}).strict();

const allocation = z.object({
  destination: z.string().regex(/^[a-z][a-z0-9_-]*$/),
  label: z.string().min(1),
  amountCents: amount,
}).strict();

export const financeNote = z.discriminatedUnion("kind", [
  base.extend({
    kind: z.literal("cash-flow"),
    syncedAt: z.string().datetime(),
    latestTransaction: z.string().date(),
    months: z.array(month).nonempty(),
  }),
  base.extend({
    kind: z.literal("pay-plan"),
    statement: z.object({
      payDate: z.string().date(),
      depositConfirmed: z.boolean(),
      salaryCents: amount, holidayCents: amount, bonusCents: amount,
      grossCents: amount, employee401kCents: amount, taxesCents: amount, netCents: amount,
    }).strict(),
    observed: z.array(allocation.extend({
      cadence: z.enum(["weekly", "monthly"]),
      first: z.string().date(), last: z.string().date(), count: z.number().int().positive(),
    })),
    proposal: z.object({
      status: z.literal("draft"),
      oneTime: z.array(allocation),
      perPaycheck: z.array(allocation),
      paychecksPerMonth: z.number().int().positive(),
    }).strict(),
    monthlyTargets: z.array(allocation.extend({
      startMonth: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/).optional(),
      taxYear: z.number().int().optional(),
    })).optional(),
    fundPurposes: z.array(z.string().trim().min(1)).optional(),
    priorPlan: z.object({
      year: z.number().int(), employer: z.string(), reportedMaxed: z.boolean(),
      verified: z.boolean(), reviewEmployeeDeferralCents: amount,
    }).strict().optional(),
    openQuestions: z.array(z.string()),
  }),
]).superRefine((data, ctx) => {
  const check = (ok: boolean, message: string) => {
    if (!ok) ctx.addIssue({ code: "custom", message });
  };
  if (data.kind === "cash-flow") {
    for (const m of data.months) {
      check(m.possibleTransferCents + m.uncategorizedCents <= m.outflowCents, "Review amounts exceed outflow");
      check(m.inflowCents - m.outflowCents === m.netCents, "Cash flow does not reconcile");
    }
    return;
  }
  const s = data.statement;
  check(s.salaryCents + s.holidayCents + s.bonusCents === s.grossCents, "Gross mismatch");
  check(s.grossCents - s.employee401kCents - s.taxesCents === s.netCents, "Net mismatch");
  check(data.proposal.oneTime.reduce((n, row) => n + row.amountCents, 0) === s.netCents, "Allocation mismatch");
});

export type FinanceNote = z.infer<typeof financeNote>;

// Browser-safe. Accept note text only, never a filesystem path.
export function parseFinanceNote(markdown: string): FinanceNote {
  const blocks = [...markdown.matchAll(/^```json\r?\n([\s\S]*?)\r?\n```\r?$/gm)];
  if (blocks.length !== 1) throw new Error("Expected one JSON block");
  return financeNote.parse(JSON.parse(blocks[0]![1]!));
}
