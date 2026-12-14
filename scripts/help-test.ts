import { helpRichHtml } from "../src/ui.js";
const h = helpRichHtml("@belzzzea");
console.log(h.slice(0, 700) + "\n...");
for (const t of ["details", "summary", "ul", "li", "blockquote", "footer", "h2"]) {
  const open = (h.match(new RegExp(`<${t}[ >]`, "g")) || []).length;
  const close = (h.match(new RegExp(`</${t}>`, "g")) || []).length;
  console.log(`${t}: ${open}/${close} ${open === close ? "OK" : "CEK!"}`);
}
