/* Gizli Tablo resim odası: her günlük resim için bir oda (id: resmin id'si). Beğeniler (kişi başı bir: "b:<uid>", sayısı
   "begeni") ve yorumlar (turnuva sohbetiyle aynı kurallar, sohbet.js; sayısı "yorum") burada durur. Resmin yayında ve
   günü gelmiş olduğu worker'da (gunluk.js) denetlenir. */

import { DurableObject } from "cloudflare:workers";
import { mesajlariYukle, sohbeteBagla, mesajYaz } from "./sohbet.js";

export class ResimOdasi extends DurableObject {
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
    return sohbeteBagla(this.ctx, istek, this.mesajlar);
  }

  async webSocketMessage(ws, ham) {
    await this.yukle();
    let v;
    try { v = JSON.parse(ham); } catch (e) { return; }
    if (v.t !== "mesaj") return;
    if (await mesajYaz(this.ctx, ws, ws.deserializeAttachment(), v, this.mesajlar, this.sonMesaj, Date.now())) {
      await this.ctx.storage.put("yorum", ((await this.ctx.storage.get("yorum")) || 0) + 1);
    }
  }
}
