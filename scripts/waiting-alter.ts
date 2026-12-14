import "dotenv/config";
import { qExec } from "../src/db/index.js";
const main = async () => {
  const r = await qExec(
    "ALTER TABLE tb_smm_orders MODIFY status ENUM('CREATED','WAITING_FUNDS','SENT','COMPLETED','PARTIAL','CANCELED','REFUNDED','FAILED') NOT NULL DEFAULT 'CREATED'"
  );
  console.log("ALTER ok, affected:", r.affectedRows);
  process.exit(0);
};
main().catch((e) => { console.log("ERR:", e.message); process.exit(1); });
