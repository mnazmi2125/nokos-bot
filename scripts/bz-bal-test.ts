import "dotenv/config";
import { q1 } from "../src/db/index.js";
const main = async () => {
  const byTg = await q1("SELECT id, telegram_id, balance FROM tb_users WHERE telegram_id = ?", [1411187927]);
  const byId = await q1("SELECT id, telegram_id, balance FROM tb_users WHERE id = ?", [1411187927]);
  console.log("WHERE telegram_id =", JSON.stringify(byTg));
  console.log("WHERE id         =", JSON.stringify(byId));
  process.exit(0);
};
main().catch((e) => { console.log("ERR:", e.message); process.exit(1); });
