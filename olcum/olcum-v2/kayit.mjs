/* Oyun kaydı dosyasını okur (yazmaz) */
import fs from "node:fs";

export function kayitOku(dosya, ilk, son) {
  return fs.readFileSync(dosya, "utf8").trim().split(/\n\s*\n/).map((b) => ({
    no: Number(b.match(/Test (\d+)/)[1]),
    puan: Number(b.match(/puan (\d+)/)[1]),
    harfler: b.match(/Harfler: (.*)/)[1].trim().split(" "),
    kelimeler: b.match(/Kelimeler: (.*)/)[1].trim().split(", ").map((x) => { const [k, z] = x.split(" "); return { k, t: Number(z.split("-").at(-1)) }; }),
  })).filter((t) => t.no >= ilk && t.no <= son);
}
