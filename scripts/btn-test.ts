const shortName = (name: string) => {
  const clean = name.replace(/\s+/g, " ").trim();
  const max = 60;
  if (Buffer.byteLength(clean, "utf8") <= max) return clean;
  let out = "";
  for (const ch of clean) {
    if (Buffer.byteLength(out + ch, "utf8") > max - 1) break;
    out += ch;
  }
  return out + "…";
};
const t = "🇲🇨 Telegram Reaction Premium Accounts Aman & Berkualitas Tinggi Sekali";
const r = shortName(t);
console.log(JSON.stringify(r), Buffer.byteLength(r, "utf8"), "byte");
