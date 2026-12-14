import "dotenv/config";
import { listServices, listCategories } from "../src/providers/buzzerpanel/catalog.js";

const main = async () => {
  const cats = await listCategories("instagram");
  const s = await listServices("instagram", cats[0]);
  console.log("KATEGORI:", cats[0], "| tampil:", s.length);
  s.forEach((x, i) => console.log(String(i + 1).padStart(2), "|", x.service, "|", x.name.slice(0, 55)));
};
main().then(() => process.exit(0));
