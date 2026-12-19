/* Oyun sözlükleri: uygulamadaki diller/<dil>-kelimeler.js dosyalarının kendisi okunur, ayrı kopya tutulmaz.
   Listeler belleğe ayrıca hazırlanmaz (ücretsiz planın işlemci sınırını aşıyordu); kelime doğrudan metnin içinde aranır. */

import trMetin from "../../diller/tr-kelimeler.js";
import enMetin from "../../diller/en-kelimeler.js";

function hazirla(metin) {
  const liste = metin.slice(metin.indexOf("`") + 1, metin.lastIndexOf("`"));
  return {
    has: (kelime) => typeof kelime === "string" && kelime.length > 0 && !kelime.includes("\n") && liste.includes("\n" + kelime + "\n"),
  };
}

const SOZLUKLER = { tr: hazirla(trMetin), en: hazirla(enMetin) };

export function sozluk(dil) {
  return SOZLUKLER[dil] || SOZLUKLER.tr;
}
