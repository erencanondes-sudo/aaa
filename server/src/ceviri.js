/* Sohbet çevirisi (Cloudflare Workers AI, m2m100). Yalnız kimliği doğrulanmış kullanıcı için modeli çağırıp
   çeviriyi döndürür: veritabanına yazmaz, oda çağırmaz, kayıt ya da sayaç tutmaz. */
import { Hata } from "./ortak.js";
import { DILLER } from "../../shared/oyun.js";
import { EN_UZUN_MESAJ } from "./duelloOdasi.js";

const MODEL = "@cf/meta/m2m100-1.2b";

export async function cevir({ env, govde }) {
  const { kaynak, hedef } = govde;
  if (!DILLER[kaynak] || !DILLER[hedef] || kaynak === hedef) throw new Hata("dil-gecersiz");
  const metin = typeof govde.metin === "string" ? govde.metin.trim() : "";
  if (!metin || [...metin].length > EN_UZUN_MESAJ) throw new Hata("metin-gecersiz");
  const sonuc = await env.AI.run(MODEL, { text: metin, source_lang: kaynak, target_lang: hedef });
  if (!sonuc || typeof sonuc.translated_text !== "string" || !sonuc.translated_text.trim()) throw new Hata("ceviri-yok", 502);
  return { ceviri: sonuc.translated_text.trim() };
}
