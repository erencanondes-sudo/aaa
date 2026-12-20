/* Oyun sözlükleri: uygulamadaki diller/<dil>-kelimeler.js dosyalarının kendisi okunur, ayrı kopya tutulmaz.
   Listeler belleğe ayrıca hazırlanmaz (ücretsiz planın işlemci sınırı); kelime sıralı metinde ikili aramayla bulunur. */

import { sozlukHazirla } from "../../shared/oyun.js";
import trMetin from "../../diller/tr-kelimeler.js";
import enMetin from "../../diller/en-kelimeler.js";
import esMetin from "../../diller/es-kelimeler.js";
import deMetin from "../../diller/de-kelimeler.js";
import frMetin from "../../diller/fr-kelimeler.js";
import itMetin from "../../diller/it-kelimeler.js";
import ptMetin from "../../diller/pt-kelimeler.js";
import nlMetin from "../../diller/nl-kelimeler.js";
import plMetin from "../../diller/pl-kelimeler.js";

function hazirla(metin) {
  return sozlukHazirla(metin.slice(metin.indexOf("`") + 1, metin.lastIndexOf("`")));
}

const SOZLUKLER = {
  tr: hazirla(trMetin), en: hazirla(enMetin), es: hazirla(esMetin), de: hazirla(deMetin), fr: hazirla(frMetin),
  it: hazirla(itMetin), pt: hazirla(ptMetin), nl: hazirla(nlMetin), pl: hazirla(plMetin),
};

export function sozluk(dil) {
  return SOZLUKLER[dil] || SOZLUKLER.tr;
}
