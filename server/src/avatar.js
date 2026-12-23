/* GEÇİCİ: Avatar testi (Ayarlar → Deneme). Cloudflare Workers AI, FLUX.2 [klein] 4B.
   Gelen resim ve metin modele aynen gider; resimler saklanmaz (sunucu yalnız modele iletip sonucu döndürür). */
import { Hata } from "./ortak.js";

const MODEL = "@cf/black-forest-labs/flux-2-klein-4b";

export async function avatarDene({ env, govde }) {
  const { resim, metin } = govde;
  const boyut = govde.boyut === 1024 ? 1024 : govde.boyut === 512 ? 512 : 0;
  if (typeof resim !== "string" || !resim || typeof metin !== "string" || !metin || !boyut) throw new Hata("istek-gecersiz");
  // Seed boşsa rastgele; kullanılan sayı geri döner
  const seed = Number.isInteger(govde.seed) && govde.seed >= 0 ? govde.seed : Math.floor(Math.random() * 2147483647);
  const ikili = Uint8Array.from(atob(resim), (c) => c.charCodeAt(0));
  const form = new FormData();
  form.append("prompt", metin);
  form.append("width", String(boyut));
  form.append("height", String(boyut));
  form.append("seed", String(seed));
  form.append("input_image_0", new Blob([ikili], { type: "image/jpeg" }), "giris.jpg");
  const paket = new Response(form);
  let sonuc;
  try {
    sonuc = await env.AI.run(MODEL, { multipart: { body: paket.body, contentType: paket.headers.get("content-type") } });
  } catch (e) {
    throw new Hata("model: " + ((e && e.message) || e), 502);
  }
  if (!sonuc || typeof sonuc.image !== "string" || !sonuc.image) throw new Hata("resim-yok", 502);
  return { resim: sonuc.image, seed };
}
