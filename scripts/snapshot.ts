import { monthlyBurn } from "../src/analysis/index.js";
import { DatabaseContext } from "../src/db/database.js";
import { cachedCategoryNames, loadCachedRange, localToday } from "../src/services/analysis-service.js";
import { saveSnapshot } from "../src/snapshot.js";

const [cache, directory] = process.argv.slice(2);
if (!cache || !directory) throw new Error("Usage: npm run snapshot -- CACHE_FILE EXISTING_NOTE_FOLDER");

const db = new DatabaseContext(cache, { readOnly: true });
try {
  const state = db.getSyncState();
  if (state.syncStatus !== "ok" || !state.lastSyncAt) throw new Error("Sync transactions successfully first.");
  const synced = new Date(state.lastSyncAt);
  const asOf = localToday(synced);
  if (asOf !== localToday()) throw new Error("Refresh transactions before saving today's snapshot.");
  const from = localToday(new Date(synced.getFullYear(), synced.getMonth() - 2, 1));
  const range = loadCachedRange(db, { from, asOf });
  if (!range.transactions.length) throw new Error("No transactions in the requested period.");
  const categoryNames = cachedCategoryNames(db);
  console.log(saveSnapshot(directory, monthlyBurn({ ...range, categoryNames }), synced));
} finally {
  db.close();
}
