import { financeNote } from "./finance-note.js";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import type { BurnReport } from "./analysis/index.js";
import { localToday } from "./services/analysis-service.js";

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const money = (cents: number) => usd.format(cents / 100);

export function saveSnapshot(directory: string, report: BurnReport, synced: Date): string {
  const day = localToday(synced);
  const current = report.months.at(-1);
  if (!current || !report.coverage.covered.to || current.period.month !== day.slice(0, 7)) {
    throw new Error("No usable transaction coverage for this snapshot.");
  }
  const { possibleTransfer, uncategorized } = current.outflowReview;
  const data = financeNote.parse({
    version: 1, kind: "cash-flow", currency: "USD", asOf: day,
    syncedAt: synced.toISOString(), latestTransaction: report.coverage.covered.to,
    months: report.months.map((m) => ({
      month: m.period.month, complete: m.period.complete,
      inflowCents: m.inflow.totalCents, outflowCents: -m.outflow.totalCents,
      netCents: m.net.totalCents,
      possibleTransferCents: -m.outflowReview.possibleTransfer.totalCents,
      uncategorizedCents: -m.outflowReview.uncategorized.totalCents,
    })),
  });
  const lines = [
    `# Household cash flow · ${day}`,
    "",
    `**Month to date · ${money(current.net.totalCents)} net**`,
    "",
    "| Month | In | Out | Net |",
    "| --- | ---: | ---: | ---: |",
    ...report.months.slice().reverse().map(({ period, inflow, outflow, net }) =>
      `| ${period.month}${period.complete ? "" : " (partial)"} | ${money(inflow.totalCents)} | ${money(-outflow.totalCents || 0)} | ${money(net.totalCents)} |`),
    "",
    "## Review this month",
    "",
    `- Possible transfers included in outflows · ${money(-possibleTransfer.totalCents || 0)} across ${possibleTransfer.transactionCount} entries`,
    `- Other uncategorized outflows · ${money(-uncategorized.totalCents || 0)} across ${uncategorized.transactionCount} entries`,
    "",
    "Simplifi uses transaction dates. Identified transfers are excluded. Partial months may have missing days.",
    "",
    `Last transaction sync · ${synced.toISOString()}  `,
    `Latest cached transaction through this date · ${report.coverage.covered.to}`,
    "",
    "## Structured data", "", "```json", JSON.stringify(data, null, 2), "```", "",
  ];
  const file = join(directory, `Household cash flow ${day}.md`);
  writeFileSync(file, lines.join("\n"), { flag: "wx", mode: 0o600 });
  return file;
}
