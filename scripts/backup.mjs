// Copies the cards to one file, also while the server runs. Run: node scripts/backup.mjs <file>
import { DatabaseSync } from "node:sqlite";
import { renameSync, rmSync } from "node:fs";

const to = process.argv[2], part = `${to}.part`;
rmSync(part, { force: true });
const db = new DatabaseSync(`${process.env.DATA_DIR ?? `${import.meta.dirname}/../data`}/cards.db`, { readOnly: true, timeout: 5000 });
db.prepare("VACUUM INTO ?").run(part); // one read, so a save cannot change it halfway
db.close();
const copy = new DatabaseSync(part);
copy.exec("PRAGMA journal_mode = DELETE"); // one file, with no log beside it
const { quick_check: result } = copy.prepare("PRAGMA quick_check").get();
const { n } = copy.prepare("SELECT count(*) AS n FROM card").get();
copy.close();
if (result !== "ok") throw new Error(result);
renameSync(part, to); // the last good copy stays until the new one is checked
console.log(`${n} cards saved`);
