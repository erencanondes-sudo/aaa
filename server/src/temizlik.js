/* Gece işi (Cron Trigger, her gece 03:07): eski kayıtları siler ve düello oyuncu listesini hazırlar.
   Oyunlar kendi odalarında kendiliğinden kapanıp silinir. */

import { GUN } from "./ortak.js";
import { DILLER } from "../../shared/oyun.js";

export const SATIR = 1000;       // bütün diller: 0–999
export const DIL_SATIRI = 100;   // her dil ayrıca: 1000 + dil sırası × 100 (DILLER sırası)
const SATIRDA = 50;

/* Düelloya açık oyuncular 1000 satıra, ayrıca her dilin oyuncuları kendi 100 satırına dağıtılır. Her satırın yarısı son 1 ayda
   görülmüş, yarısı son 1 yılda (1 aydan eski) görülmüş oyunculardan rastgele seçilir; bir grup yetmezse eksik öteki gruptan
   tamamlanır. Oyuncusu olmayan dilin satırı yoktur. */
async function havuzHazirla(env, simdi) {
  const { results } = await env.DB.prepare(
    "SELECT u.username, u.avatar, u.country, u.challenge_count, u.challenge_wins, u.word_score_sum, u.word_score_count, u.found_words_count, u.last_seen, u.game_lang, m.madalya " +
    "FROM users u LEFT JOIN madalyalar m ON m.uid = u.uid AND m.dil = u.game_lang WHERE u.duel_open = 1 AND u.last_seen > ?"
  ).bind(simdi - 365 * GUN).all();
  const yeni = [], eski = [];
  for (const u of results) {
    const o = {
      username: u.username, avatar: u.avatar, country: u.country,
      basari: u.challenge_count ? Math.round((u.challenge_wins / u.challenge_count) * 100) : 0,
      ortalama: u.word_score_count ? Math.round(u.word_score_sum / u.word_score_count) : 0,
      kelime: u.found_words_count || 0,
      madalya: u.madalya || 1, // kaydı olmayan ya da eski 0 olan oyuncu bronz
      dil: u.game_lang || "tr",
    };
    (u.last_seen > simdi - 30 * GUN ? yeni : eski).push(o);
  }

  const komutlar = [env.DB.prepare("DELETE FROM duel_pool")];
  const satirlar = (yeni, eski, ilk, adet) => {
    if (!yeni.length && !eski.length) return;
    for (let i = 0; i < adet; i++) {
      let nYeni = Math.min(SATIRDA / 2, yeni.length);
      const nEski = Math.min(SATIRDA - nYeni, eski.length);
      nYeni = Math.min(SATIRDA - nEski, yeni.length);
      const satir = karistir(ornek(yeni, nYeni).concat(ornek(eski, nEski)));
      komutlar.push(env.DB.prepare("INSERT INTO duel_pool (id, data) VALUES (?, ?)").bind(ilk + i, JSON.stringify(satir)));
    }
  };
  satirlar(yeni, eski, 0, SATIR);
  Object.keys(DILLER).forEach((d, i) => satirlar(yeni.filter((o) => o.dil === d), eski.filter((o) => o.dil === d), SATIR + i * DIL_SATIRI, DIL_SATIRI));
  for (let i = 0; i < komutlar.length; i += 100) await env.DB.batch(komutlar.slice(i, i + 100));
}

/* Diziden rastgele n kişi (yalnız n adım; dizinin sırası karışır, önemi yok) */
function ornek(dizi, n) {
  for (let k = 0; k < n; k++) {
    const j = k + Math.floor(Math.random() * (dizi.length - k));
    [dizi[k], dizi[j]] = [dizi[j], dizi[k]];
  }
  return dizi.slice(0, n);
}

function karistir(dizi) {
  for (let i = dizi.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [dizi[i], dizi[j]] = [dizi[j], dizi[i]];
  }
  return dizi;
}

export async function temizle(env) {
  const simdi = Date.now();
  await env.DB.batch([
    // 1 ayı geçen cevapsız arkadaşlık istekleri
    env.DB.prepare("DELETE FROM friends WHERE status = 'istek' AND created_at < ?").bind(simdi - 30 * GUN),
  ]);
  await havuzHazirla(env, simdi);
}
