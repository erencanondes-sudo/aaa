/* Sohbet çevirisi. Yalnız kimliği doğrulanmış kullanıcı için çeviriyi yapıp döndürür:
   veritabanına yazmaz, oda çağırmaz, kayıt ya da sayaç tutmaz.
   cevir: Cloudflare Workers AI (m2m100). cevirAzure: Microsoft Azure Translator (anahtar ve bölge gizli değer olarak). */
import { Hata } from "./ortak.js";
import { DILLER } from "../../shared/oyun.js";
import { EN_UZUN_MESAJ } from "./duelloOdasi.js";

const MODEL = "@cf/meta/m2m100-1.2b";
const AZURE = "https://api.cognitive.microsofttranslator.com/translate?api-version=3.0";

/* Diller oyunun dillerinden ve farklı olmalı; metin boş olmamalı ve sohbet mesajı sınırını aşmamalı */
function dogrula(govde) {
  const { kaynak, hedef } = govde;
  if (!DILLER[kaynak] || !DILLER[hedef] || kaynak === hedef) throw new Hata("dil-gecersiz");
  const metin = typeof govde.metin === "string" ? govde.metin.trim() : "";
  if (!metin || [...metin].length > EN_UZUN_MESAJ) throw new Hata("metin-gecersiz");
  return { metin, kaynak, hedef };
}

export async function cevir({ env, govde }) {
  const { metin, kaynak, hedef } = dogrula(govde);
  const sonuc = await env.AI.run(MODEL, { text: metin, source_lang: kaynak, target_lang: hedef });
  if (!sonuc || typeof sonuc.translated_text !== "string" || !sonuc.translated_text.trim()) throw new Hata("ceviri-yok", 502);
  return { ceviri: sonuc.translated_text.trim() };
}

export async function cevirAzure({ env, govde }) {
  const { metin, kaynak, hedef } = dogrula(govde);
  if (!env.AZURE_ANAHTAR || !env.AZURE_BOLGE) throw new Hata("azure-ayarsiz", 503);
  const yanit = await fetch(AZURE + "&from=" + kaynak + "&to=" + hedef, {
    method: "POST",
    headers: { "Ocp-Apim-Subscription-Key": env.AZURE_ANAHTAR, "Ocp-Apim-Subscription-Region": env.AZURE_BOLGE, "content-type": "application/json" },
    body: JSON.stringify([{ Text: metin }]),
  });
  // Kota dolduysa (ücretsiz plan) Azure 403 döndürür
  if (!yanit.ok) throw new Hata(yanit.status === 403 ? "azure-kota" : "azure-" + yanit.status, 502);
  const v = await yanit.json().catch(() => null);
  const ceviri = v && v[0] && v[0].translations && v[0].translations[0] && v[0].translations[0].text;
  if (typeof ceviri !== "string" || !ceviri.trim()) throw new Hata("ceviri-yok", 502);
  return { ceviri: ceviri.trim() };
}
