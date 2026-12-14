import { tosRichHtml } from "../src/ui.js";
const h = tosRichHtml(15, "@belzzzea");
console.log(h);
for (const t of ["details", "summary", "table", "tr", "th", "td", "blockquote", "footer", "h1", "hr"]) {
  const open = (h.match(new RegExp(`<${t}[ >]`, "g")) || []).length;
  const close = (h.match(new RegExp(`</${t}>`, "g")) || []).length;
  console.log(`${t}: ${open}/${close} ${open === close ? "OK" : "CEK!"}`);
}
