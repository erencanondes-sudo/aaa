/* GEÇİCİ: Avatar testi (Ayarlar → Deneme). Cloudflare Workers AI, FLUX.2 [klein] 4B ya da 9B.
   Gelen resimler (1. geniş kadraj, isteğe bağlı 2. yüz) ve metin modele aynen gider; resimler saklanmaz (sunucu yalnız modele iletip sonucu döndürür). */
import { Hata } from "./ortak.js";

const MODELLER = { "4b": "@cf/black-forest-labs/flux-2-klein-4b", "9b": "@cf/black-forest-labs/flux-2-klein-9b" };

export async function avatarDene({ env, govde }) {
  const { resimler, metin, model } = govde;
  const boyut = govde.boyut === 1024 ? 1024 : govde.boyut === 512 ? 512 : 0;
  if (!Array.isArray(resimler) || resimler.length < 1 || resimler.length > 2 || !resimler.every((r) => typeof r === "string" && r) ||
    typeof metin !== "string" || !metin || !boyut || !MODELLER[model]) throw new Hata("istek-gecersiz");
  // Seed boşsa rastgele; kullanılan sayı geri döner
  const seed = Number.isInteger(govde.seed) && govde.seed >= 0 ? govde.seed : Math.floor(Math.random() * 2147483647);
  const form = new FormData();
  form.append("prompt", metin);
  form.append("width", String(boyut));
  form.append("height", String(boyut));
  form.append("seed", String(seed));
  resimler.forEach((r, n) => {
    form.append("input_image_" + n, new Blob([Uint8Array.from(atob(r), (c) => c.charCodeAt(0))], { type: "image/jpeg" }), "giris" + n + ".jpg");
  });
  const paket = new Response(form);
  let sonuc;
  try {
    sonuc = await env.AI.run(MODELLER[model], { multipart: { body: paket.body, contentType: paket.headers.get("content-type") } });
  } catch (e) {
    throw new Hata("model: " + ((e && e.message) || e), 502);
  }
  if (!sonuc || typeof sonuc.image !== "string" || !sonuc.image) throw new Hata("resim-yok", 502);
  return { resim: sonuc.image, seed, model };
}
