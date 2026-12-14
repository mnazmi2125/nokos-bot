import "dotenv/config";
import { bzServices } from "../src/providers/buzzerpanel/client.js";

const main = async () => {
  const s = await bzServices();
  // cari layanan REFILL 15 DAYS
  const hits = s.filter((x) => /REFILL 15 DAYS/i.test(x.name)).slice(0, 3);
  for (const h of hits) {
    console.log("NAME :", h.name.slice(0, 70));
    console.log("  refill:", h.refill, "| refill_days:", h.refill_days, "| cancel:", h.cancel);
  }
  // statistik: nama mengandung REFILL tapi refill=false
  const mismatch = s.filter((x) => /refill/i.test(x.name) && !x.refill);
  console.log("\nNama ada 'refill' tapi refill=false:", mismatch.length, "dari", s.filter(x=>/refill/i.test(x.name)).length);
  // sebaliknya: refill=true tapi nama tak menyebut
  const rev = s.filter((x) => x.refill && !/refill/i.test(x.name));
  console.log("refill=true tapi nama tak menyebut:", rev.length);
  process.exit(0);
};
main();
