/* Gizli Tablo resim odası: her günlük resim için bir oda (id: resmin id'si). Beğeniler (kişi başı bir: "b:<uid>", sayısı
   "begeni") ve yorumlar (bütün sohbetlerle ortak kurallar, sohbet.js; sayısı "yorum") burada durur. Resmin yayında ve
   günü gelmiş olduğu worker'da (gunluk.js) denetlenir. Yorumlar şikâyetle gizlenir ve 9 dile çevrilir. */

import { DurableObject } from "cloudflare:workers";
import { mesajlariYukle, sohbeteBagla, mesajYaz, sohbetIslemi, sohbetYonet } from "./sohbet.js";

export class ResimOdasi extends DurableObject {
  gizlenir = true;
  cevrilir = true;

  async yukle() {
    if (this.mesajlar) return;
    this.mesajlar = await mesajlariYukle(this.ctx);
    this.sonMesaj = {};
  }

  async sayilar() {
    return { begeni: (await this.ctx.storage.get("begeni")) || 0, yorum: (await this.ctx.storage.get("yorum")) || 0 };
  }

  /* Beğeni durumu açıkça gelir (beğenildi / beğenilmedi): aynı istek iki kez gelse de sayı bozulmaz */
  async begen(uid, begendi) {
    const vardi = !!(await this.ctx.storage.get("b:" + uid));
    if (vardi !== begendi) {
      const n = ((await this.ctx.storage.get("begeni")) || 0) + (begendi ? 1 : -1);
      if (begendi) await this.ctx.storage.put("b:" + uid, 1);
      else await this.ctx.storage.delete("b:" + uid);
      await this.ctx.storage.put("begeni", Math.max(0, n));
    }
    return Object.assign({ begendi }, await this.sayilar());
  }

  /* Yorumlar: anlık bağlantı (yalnız yorum sayfası açıkken) */
  async fetch(istek) {
    await this.yukle();
    return sohbeteBagla(this, istek);
  }

  async webSocketMessage(ws, ham) {
    await this.yukle();
    let v;
    try { v = JSON.parse(ham); } catch (e) { return; }
    const kim = ws.deserializeAttachment(), simdi = Date.now();
    if (v.t !== "mesaj") return sohbetIslemi(this, ws, kim, v, simdi);
    if (await mesajYaz(this, ws, kim, v, simdi)) {
      await this.ctx.storage.put("yorum", ((await this.ctx.storage.get("yorum")) || 0) + 1);
    }
  }

  async silindi() {
    await this.ctx.storage.put("yorum", Math.max(0, ((await this.ctx.storage.get("yorum")) || 0) - 1));
  }

  async sohbetYonet(n, islem) {
    await this.yukle();
    await sohbetYonet(this, n, islem);
  }
}
