import { richDemoHtml } from "../src/ui.js";
const html = richDemoHtml();
console.log(html);
// cek tag tidak seimbang sederhana
for (const t of ["details", "summary", "table", "blockquote", "ol", "ul", "p", "h2", "h3"]) {
  const open = (html.match(new RegExp(`<${t}[ >]`, "g")) || []).length;
  const close = (html.match(new RegExp(`</${t}>`, "g")) || []).length;
  console.log(`${t}: open=${open} close=${close} ${open === close ? "OK" : "CEK!"}`);
}
