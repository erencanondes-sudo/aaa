/* Turnuva sohbeti (oyunOdasi.js) ve Gizli Tablo yorumlarının (resimOdasi.js) ortak kuralları: anlık bağlantı, 100 harf,
   1 saniye aralık, son 100 mesaj görünür, engellenen kişilerin mesajları gelmez. Her mesaj odanın deposunda ayrı kayıt
   ("m:<zaman>"); bütün mesajlar şikâyetler için oda silinene kadar saklanır. */

export const GORUNEN_MESAJ = 100;
const EN_UZUN_MESAJ = 100;

export function disMesaj(m, bakan) {
  return { id: m.id, ben: m.uid === bakan, ad: m.ad, metin: m.metin, zaman: m.zaman };
}

export async function mesajlariYukle(ctx) {
  return [...(await ctx.storage.list({ prefix: "m:", reverse: true, limit: GORUNEN_MESAJ })).values()].reverse();
}

/* Worker'dan odaya bağlantı isteği: kullanıcı adı ve engellediği kişiler başlıklarla gider (profili yoksa null) */
export async function sohbetBasliklari(env, uid) {
  const u = await env.DB.prepare("SELECT username FROM users WHERE uid = ?").bind(uid).first();
  if (!u) return null;
  const { results } = await env.DB.prepare("SELECT blocked_uid FROM blocks WHERE uid = ?").bind(uid).all();
  return { upgrade: "websocket", "x-uid": uid, "x-ad": encodeURIComponent(u.username), "x-engelli": JSON.stringify(results.map((r) => r.blocked_uid)) };
}

/* Odada: bağlantı kabul edilir, geçmiş (engellenenler hariç) gönderilir */
export function sohbeteBagla(ctx, istek, mesajlar) {
  const uid = istek.headers.get("x-uid");
  const [telefon, oda] = Object.values(new WebSocketPair());
  ctx.acceptWebSocket(oda, [uid]);
  const engelli = JSON.parse(istek.headers.get("x-engelli") || "[]");
  oda.serializeAttachment({ uid, ad: decodeURIComponent(istek.headers.get("x-ad") || ""), engelli });
  oda.send(JSON.stringify({ t: "gecmis", mesajlar: mesajlar.filter((m) => !engelli.includes(m.uid)).map((m) => disMesaj(m, uid)) }));
  return new Response(null, { status: 101, webSocket: telefon });
}

/* Mesaj: kurallara uyuyorsa saklanır ve yazanı engellemeyen bağlı herkese gider; yazıldıysa true. sonMesaj: uid → son mesaj zamanı */
export async function mesajYaz(ctx, ws, kim, v, mesajlar, sonMesaj, simdi) {
  const metin = String(v.metin || "").replace(/\s+/g, " ").trim();
  if (!metin || [...metin].length > EN_UZUN_MESAJ) { ws.send(JSON.stringify({ t: "hata", hata: "mesaj-gecersiz" })); return false; }
  if (simdi - (sonMesaj[kim.uid] || 0) < 1000) { ws.send(JSON.stringify({ t: "hata", hata: "cok-hizli" })); return false; }
  sonMesaj[kim.uid] = simdi;
  const son = mesajlar[mesajlar.length - 1];
  const m = { id: son && son.id >= simdi ? son.id + 1 : simdi, uid: kim.uid, ad: kim.ad, metin, zaman: simdi };
  mesajlar.push(m);
  if (mesajlar.length > GORUNEN_MESAJ) mesajlar.splice(0, mesajlar.length - GORUNEN_MESAJ);
  await ctx.storage.put("m:" + String(m.id).padStart(15, "0"), m);
  for (const d of ctx.getWebSockets()) {
    const a = d.deserializeAttachment();
    if (a.engelli.includes(kim.uid)) continue;
    try { d.send(JSON.stringify({ t: "mesaj", mesaj: disMesaj(m, a.uid) })); } catch (e) {}
  }
  return true;
}
