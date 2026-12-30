-- Konfeti veritabanı (Cloudflare D1)
-- Oyunlar burada değil: her oyunun kendi odası, her kullanıcının kendi oyun listesi odası var.

CREATE TABLE IF NOT EXISTS users (
  uid TEXT PRIMARY KEY,
  username TEXT NOT NULL UNIQUE COLLATE NOCASE,
  name TEXT,
  country TEXT,
  avatar TEXT,
  created_at INTEGER NOT NULL,
  username_changed_at INTEGER,
  challenge_count INTEGER NOT NULL DEFAULT 0,
  challenge_wins INTEGER NOT NULL DEFAULT 0,
  word_score_sum INTEGER NOT NULL DEFAULT 0,
  word_score_count INTEGER NOT NULL DEFAULT 0,
  found_words_count INTEGER NOT NULL DEFAULT 0,
  duel_open INTEGER NOT NULL DEFAULT 0,
  notify_game INTEGER NOT NULL DEFAULT 1,
  notify_msg INTEGER NOT NULL DEFAULT 1,
  push_token TEXT,
  last_seen INTEGER,
  game_lang TEXT NOT NULL DEFAULT 'tr'
);
-- game_lang (oyun dili: tr, en): eski veritabanına yükleme işi bir kez ALTER TABLE ile ekler

-- Gece listesi için dizin gerekmiyor (gece bir kez bütün tablo okunur, okuma çok ucuz);
-- dizinli sütuna her yazma ayrıca yazma sayıldığı için eski dizin kaldırılır
DROP INDEX IF EXISTS users_duel_open;

-- Arkadaşlık: a < b olacak şekilde tek satır
CREATE TABLE IF NOT EXISTS friends (
  a TEXT NOT NULL,
  b TEXT NOT NULL,
  status TEXT NOT NULL,          -- 'istek' | 'arkadas'
  requested_by TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (a, b)
);

CREATE INDEX IF NOT EXISTS friends_b ON friends(b);

CREATE TABLE IF NOT EXISTS blocks (
  uid TEXT NOT NULL,
  blocked_uid TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (uid, blocked_uid)
);

CREATE TABLE IF NOT EXISTS reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  reporter TEXT NOT NULL,
  target TEXT NOT NULL,
  game_id TEXT,
  reason TEXT,
  created_at INTEGER NOT NULL
);

-- Rastgele rakip bekleyenler (12 saat); bicim: 1 = 1 oyun, 3 = 3 oyun, 0 = herhangi biri
DROP TABLE IF EXISTS queue;
CREATE TABLE IF NOT EXISTS eslesme (
  uid TEXT PRIMARY KEY,
  bicim INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);

-- Düelloya açık oyuncular: her gece hazırlanan 1000 satır, her satırda rastgele 50 oyuncu
-- Kelime Serüveni madalyası oyun dili başına (0 yok, 1 bronz, 2 gümüş, 3 altın); telefon değişince açılışta bildirir,
-- gece düello listesine oyuncunun oyun dilindeki madalya eklenir
DROP TABLE IF EXISTS medals;
CREATE TABLE IF NOT EXISTS madalyalar (
  uid TEXT NOT NULL,
  dil TEXT NOT NULL,
  madalya INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (uid, dil)
);

CREATE TABLE IF NOT EXISTS duel_pool (
  id INTEGER PRIMARY KEY,
  data TEXT NOT NULL
);

-- Sunucunun kendi ayarları (oturum belgelerini imzalayan anahtar ilk kullanımda kendiliğinden oluşur)
CREATE TABLE IF NOT EXISTS settings (
  k TEXT PRIMARY KEY,
  v TEXT NOT NULL
);

-- Gizli Tablo günlük resimleri: her güne tek resim. id rastgele (tahmin edilemez); oyuncu resmi yalnız "yayinda" ve günü
-- gelmişse görür (Türkiye günüyle). gomulu: uygulamanın içindeki resmin adı (images/sakin/<ad>.webp, R2'de dosyası yok);
-- dosya: R2'deki dosyaların rastgele kimliği (<dosya>-b.webp büyük, -k küçük, -p puslu), resim değişince yenisi.
-- dosya_adi: panelden yüklenen dosyanın uzantısız adı (gömülüde boş: gömülü ad kullanılır), yazılar dosyasında bu adla eşleşir.
-- ad ve hikaye Türkçe, yazıldığı gibi; ceviriler: {"kaynak":{"ad","hikaye"},"diller":{"en":{"ad","hikaye"},...}}
-- (kaynak: çevirilerin uyduğu Türkçe yazı; Türkçe sonra değişirse "Çeviriler eski kaldı"). renkler: kapalı kart için 3 soluk renk (JSON dizi).
CREATE TABLE IF NOT EXISTS gunluk_resimler (
  id TEXT PRIMARY KEY,
  gun TEXT NOT NULL UNIQUE,
  durum TEXT NOT NULL DEFAULT 'taslak',   -- 'taslak' | 'yayinda'
  gomulu TEXT,
  dosya TEXT,
  dosya_adi TEXT,
  ad TEXT NOT NULL DEFAULT '',
  hikaye TEXT NOT NULL DEFAULT '',
  ceviriler TEXT,
  renkler TEXT NOT NULL,
  eklenme INTEGER NOT NULL
);

-- Uygulamadaki 30 tablo (bir kez; id'leri sabit olduğu için yeniden yüklemede eklenmez, değiştirilen kayıt ezilmez)
INSERT OR IGNORE INTO gunluk_resimler (id, gun, durum, gomulu, ad, hikaye, renkler, eklenme) VALUES
  ('rxf08muzz7gkiic8', '2026-11-30', 'yayinda', 'koy', '', '', '["#efc3a9","#efa9c1","#a9c3ef"]', 1798653615083),
  ('bduggrnaq5meupu0', '2026-12-01', 'yayinda', 'balkon', '', '', '["#efc2a9","#efa9c3","#b2a9ef"]', 1798653615083),
  ('z3iukx76ipic4cks', '2026-12-02', 'yayinda', 'sonbahar', '', '', '["#efc5a9","#efa9c3","#b6a9ef"]', 1798653615083),
  ('ii8k7scvb02ghlnq', '2026-12-03', 'yayinda', 'kar', '', '', '["#a9b3ef","#efb1a9","#d5a9ef"]', 1798653615083),
  ('piiouku4gz7fslyz', '2026-12-04', 'yayinda', 'lavanta', '', '', '["#efc4a9","#efa9c5","#e6a9ef"]', 1798653615083),
  ('krdc7h91t72tf7ko', '2026-12-05', 'yayinda', 'gol', '', '', '["#a9e4ef","#e5efa9","#efc6a9"]', 1798653615083),
  ('m867e6jh9tli403v', '2026-12-06', 'yayinda', 'tramvay', '', '', '["#efc3a9","#a9cfef","#efa9c3"]', 1798653615083),
  ('tisi394z1xrd0djf', '2026-12-07', 'yayinda', 'pazar', '', '', '["#efc2a9","#efa9c3","#a9d0ef"]', 1798653615083),
  ('9dek42nczuh2fnxy', '2026-12-08', 'yayinda', 'meksika', 'Avluda Sabah', 'Yer: Oaxaca, Meksika
Eski Meksika evlerinde hayat avluda geçer. Kalın duvarlar ve gölgeli veranda.', '["#efc1a9","#e6efa9","#a9d0ef"]', 1798653615083),
  ('rc11z6n6dgti8arh', '2026-12-09', 'yayinda', 'japonya', 'Bahçeye Açılan Oda', 'Yer: Japonya
Geleneksel Japon evlerinde kâğıt kapılar kenara kayar, oda bahçeyle birleşir.', '["#efc4a9","#e7efa9","#a9b8ef"]', 1798653615083),
  ('m8169us4f2rsyvhv', '2026-12-10', 'yayinda', 'hollanda', 'Yolu Olmayan Köy', 'Yer: Giethoorn, Hollanda
Bu köyün eski kısmında araba yolu yoktur. Evler küçük adaların üstündedir. Köylüler yakacak turba çıkarmak ve taşımak için kanallar kazmış, sonra her işlerini tekneyle görmüş.', '["#efe9a9","#a9c6ef","#efb8a9"]', 1798653615083),
  ('aqxc2cv9iyfhl5y7', '2026-12-11', 'yayinda', 'isvicre', '', '', '["#efe8a9","#a9c5ef","#efb6a9"]', 1798653615083),
  ('wmxkm4c3rzq7vwn0', '2026-12-12', 'yayinda', 'kore', '', '', '["#efc8a9","#a9c4ef","#bfa9ef"]', 1798653615083),
  ('twhp7v8be8z3151b', '2026-12-13', 'yayinda', 'italya', 'Güneşlenen Kemanlar', 'Yer: Cremona, İtalya
Cremona yüzyıllardır keman ustalarının şehridir. Ünlü usta Stradivari''nin de kemanlarını evinin çatısındaki terasta, güneşte kuruttuğu anlatılır.', '["#efc7a9","#a9c6ef","#cea9ef"]', 1798653615083),
  ('rol6zt4rbbpx37d4', '2026-12-14', 'yayinda', 'penguen', '', '', '["#efc3a9","#a9c4ef","#efa9c3"]', 1798653615083),
  ('xr3axqtcxzypx9jd', '2026-12-15', 'yayinda', 'vietnam', 'Güneşte Pirinç Yufkası', 'Yer: Vietnam
Vietnam böreklerinin incecik yufkası pirinçten yapılır. Yufkalar bambu tepsilere tek tek serilir ve güneşte kurutulur.', '["#efcfa9","#a9c8ef","#efa9c6"]', 1798653615083),
  ('oypuz1pvaz78f6q4', '2026-12-16', 'yayinda', 'kanada', 'Ağaçtan Gelen Şurup', 'Yer: Quebec, Kanada
Kış biterken gece ayaz, gündüz güneş olunca akçaağaçların özsuyu akmaya başlar. Kovalarda damla damla biriken özsu kulübede kaynatılır. Bir litre şurup için yaklaşık kırk litre özsu gerekir.', '["#efc4a9","#a9c4ef","#bfa9ef"]', 1798653615083),
  ('7px5s70wrjr9bfoe', '2026-12-17', 'yayinda', 'misir', 'Rüzgârla Git, Akıntıyla Dön', 'Yer: Asvan, Mısır
Nil kuzeye akar, rüzgâr ise çoğunlukla güneye eser. Bu yüzden yelkenliler binlerce yıldır güneye rüzgârla, kuzeye akıntıyla gider.', '["#a9c9ef","#efd3a9","#daefa9"]', 1798653615083),
  ('27r7sz2a7c0smlx1', '2026-12-18', 'yayinda', 'izlanda', '', '', '["#a9c8ef","#e9efa9","#efb2a9"]', 1798653615083),
  ('we1js54yeennbdec', '2026-12-19', 'yayinda', 'kizak', '', '', '["#efc2a9","#b1a9ef","#efa9d5"]', 1798653615083),
  ('chpltdgjl41ojl8d', '2026-12-20', 'yayinda', 'dut', '', '', '["#e6efa9","#efc5a9","#a9d5ef"]', 1798653615083),
  ('ftigav8vg03mriz0', '2026-12-21', 'yayinda', 'hali', '', '', '["#efc2a9","#a9c7ef","#e7efa9"]', 1798653615083),
  ('wvu40hy1b37wz0hr', '2026-12-22', 'yayinda', 'yastik', '', '', '["#efb2a9","#a9ebef","#efe5a9"]', 1798653615083),
  ('gr0j83lop5e7bf6h', '2026-12-23', 'yayinda', 'bencildev', 'Bencil Dev', 'Oscar Wilde''ın Bencil Dev öyküsünden. Bir devin bahçesine yıllardır bahar gelmez. Çünkü orada oynayan çocukları kovmuş, etrafına da yüksek bir duvar örmüştür. Bir sabah çocuklar duvardaki delikten gizlice girer, ağaçlar çiçek açar. Yalnız bir taraf hâlâ kıştır.', '["#a9c2ef","#efe6a9","#efb2a9"]', 1798653615083),
  ('64uji06sd4hymqk3', '2026-12-24', 'yayinda', 'mutluprens', 'Mutlu Prens', 'Altın kaplı heykelin üstü yavaş yavaş soyuluyor. Çünkü prens, yüksek sütunundan şehirdeki bütün yoksulları görüyor ama yerinden kıpırdayamıyor. Altınlarını tek tek küçük kırlangıca verip onlara yolluyor.', '["#a9b4ef","#efd1a9","#d5a9ef"]', 1798653615083),
  ('z3tent4apucnvazd', '2026-12-25', 'yayinda', 'heidi', 'Heidi', 'Dağlardan büyük şehre getirilen Heidi, sofradaki yumuşak ekmekleri gizlice dolabında biriktiriyor. Çünkü dağda, sert ekmeği çiğneyemeyen bir büyükanne var. Heidi bir gün geri dönüp ekmekleri ona götürecek.', '["#efc5a9","#a9b7ef","#efe8a9"]', 1798653615083),
  ('brbxrzovuhztb1yc', '2026-12-26', 'yayinda', 'martineden', 'Martin Eden', 'Jack London''ın Martin Eden romanından. Burası Martin''in küçücük pansiyon odası. Yatağın üstünde tavana asılı bir bisiklet, aynanın kenarlarında kelime listeleri var. Çünkü okula pek gidememiş bu genç denizci, yazar olmaya karar vermiştir. Tıraş olurken, yemek yaparken bile yeni kelimeler ezberler. Yazdıkları ise bir bir geri gelmektedir.', '["#efc4a9","#a9b7ef","#efe6a9"]', 1798653615083),
  ('k7wkz03w360yjeh4', '2026-12-27', 'yayinda', 'sonada', 'Son Ada', 'Bu resim, Zülfü Livaneli''nin Son Ada romanından esinlendi. Emekli bir general, adada martılara savaş açmış, yumurtalarını kırdırıyordu. Bakkalın sessiz oğlu ise yumurtaları gizlice kümese taşıdı, tavukların altına koydu. Yavrular büyüdü. Bir gün gökyüzüne karıştıklarında, dünyanın en mutlu çocuğu oydu.', '["#e9efa9","#a9d0ef","#efb4a9"]', 1798653615083),
  ('g4udfhlflabjxtsk', '2026-12-28', 'yayinda', 'tomsawyer', 'Tom Sawyer', 'Çiti boyama cezası aslında Tom''un. Ama o gölgede elma yiyor, arkadaşları ise boyamak için sıraya girmiş. Üstelik sıra gelsin diye ona elmalarını, uçurtmalarını, bilyelerini veriyorlar. Çünkü Tom bu işi öyle keyifle yapıyormuş gibi göstermiştir ki herkes onu bir ceza değil, kaçırılmayacak bir eğlence sanır.', '["#efc6a9","#e6efa9","#a9d1ef"]', 1798653615083),
  ('aawt7j0kvx7rooud', '2026-12-29', 'yayinda', 'sonyaprak', 'Son Yaprak', 'Yaşlı bir ressam, soğuk bir gecede duvara tek bir yaprak çiziyor. Çünkü karşı evde yatan hasta genç kız, sarmaşığın son yaprağı düşünce kendisinin de öleceğine inanmıştır. Sabah perde açılır. Bütün gece rüzgâr esmiştir, ama yaprak hâlâ yerindedir.', '["#efb0a9","#a9b1ef","#d5a9ef"]', 1798653615083);

-- Uygulamadaki 30 tablonun renkleri canlı pastele çevrildi: kayıt daha önce eklendiyse yalnız eski renkteyken güncellenir
UPDATE gunluk_resimler SET renkler = '["#efc3a9","#efa9c1","#a9c3ef"]' WHERE id = 'rxf08muzz7gkiic8' AND renkler = '["#d5c4bd","#c3b9a8","#f0dbd6"]';
UPDATE gunluk_resimler SET renkler = '["#efc2a9","#efa9c3","#b2a9ef"]' WHERE id = 'bduggrnaq5meupu0' AND renkler = '["#d7bda9","#dad6f7","#c3bdbd"]';
UPDATE gunluk_resimler SET renkler = '["#efc5a9","#efa9c3","#b6a9ef"]' WHERE id = 'z3iukx76ipic4cks' AND renkler = '["#d7c0aa","#dfd0c0","#f2d5a6"]';
UPDATE gunluk_resimler SET renkler = '["#a9b3ef","#efb1a9","#d5a9ef"]' WHERE id = 'ii8k7scvb02ghlnq' AND renkler = '["#dad4f2","#d8c0c0","#c1c2d6"]';
UPDATE gunluk_resimler SET renkler = '["#efc4a9","#efa9c5","#e6a9ef"]' WHERE id = 'piiouku4gz7fslyz' AND renkler = '["#d7c4be","#dac1d9","#c4bca7"]';
UPDATE gunluk_resimler SET renkler = '["#a9e4ef","#e5efa9","#efc6a9"]' WHERE id = 'krdc7h91t72tf7ko' AND renkler = '["#d8d6c0","#bed6d9","#bec2aa"]';
UPDATE gunluk_resimler SET renkler = '["#efc3a9","#a9cfef","#efa9c3"]' WHERE id = 'm867e6jh9tli403v' AND renkler = '["#eeddd7","#d7c5bf","#c1dff8"]';
UPDATE gunluk_resimler SET renkler = '["#efc2a9","#efa9c3","#a9d0ef"]' WHERE id = 'tisi394z1xrd0djf' AND renkler = '["#d7c4bd","#c3bba9","#eeddd6"]';
UPDATE gunluk_resimler SET renkler = '["#efc1a9","#e6efa9","#a9d0ef"]' WHERE id = '9dek42nczuh2fnxy' AND renkler = '["#d8bba9","#c2aba2","#efd5c1"]';
UPDATE gunluk_resimler SET renkler = '["#efc4a9","#e7efa9","#a9b8ef"]' WHERE id = 'rc11z6n6dgti8arh' AND renkler = '["#d6beaa","#c4ada1","#dcd4c1"]';
UPDATE gunluk_resimler SET renkler = '["#efe9a9","#a9c6ef","#efb8a9"]' WHERE id = 'm8169us4f2rsyvhv' AND renkler = '["#c2bfa8","#d5c6bb","#d9d5a7"]';
UPDATE gunluk_resimler SET renkler = '["#efe8a9","#a9c5ef","#efb6a9"]' WHERE id = 'aqxc2cv9iyfhl5y7' AND renkler = '["#d8d4a6","#eddfd7","#c1bea6"]';
UPDATE gunluk_resimler SET renkler = '["#efc8a9","#a9c4ef","#bfa9ef"]' WHERE id = 'wmxkm4c3rzq7vwn0' AND renkler = '["#c5bca9","#f1dbc2","#d6c6b9"]';
UPDATE gunluk_resimler SET renkler = '["#efc7a9","#a9c6ef","#cea9ef"]' WHERE id = 'twhp7v8be8z3151b' AND renkler = '["#f0d6c0","#dabca9","#d7e1f2"]';
UPDATE gunluk_resimler SET renkler = '["#efc3a9","#a9c4ef","#efa9c3"]' WHERE id = 'rol6zt4rbbpx37d4' AND renkler = '["#f2ddd8","#d6e2f9","#c4c1a5"]';
UPDATE gunluk_resimler SET renkler = '["#efcfa9","#a9c8ef","#efa9c6"]' WHERE id = 'xr3axqtcxzypx9jd' AND renkler = '["#f1dbc1","#dac0ac","#f8ebdc"]';
UPDATE gunluk_resimler SET renkler = '["#efc4a9","#a9c4ef","#bfa9ef"]' WHERE id = 'oypuz1pvaz78f6q4' AND renkler = '["#d8c0ab","#d9d5d8","#edd5bd"]';
UPDATE gunluk_resimler SET renkler = '["#a9c9ef","#efd3a9","#daefa9"]' WHERE id = '7px5s70wrjr9bfoe' AND renkler = '["#c4cfd8","#dad2c3","#f0ddc5"]';
UPDATE gunluk_resimler SET renkler = '["#a9c8ef","#e9efa9","#efb2a9"]' WHERE id = '27r7sz2a7c0smlx1' AND renkler = '["#d7d6a8","#bfc2c0","#dae9fc"]';
UPDATE gunluk_resimler SET renkler = '["#efc2a9","#b1a9ef","#efa9d5"]' WHERE id = 'we1js54yeennbdec' AND renkler = '["#f2eef6","#d8c4be","#ddd6da"]';
UPDATE gunluk_resimler SET renkler = '["#e6efa9","#efc5a9","#a9d5ef"]' WHERE id = 'chpltdgjl41ojl8d' AND renkler = '["#c0bfaa","#d9d6bf","#d9ebf3"]';
UPDATE gunluk_resimler SET renkler = '["#efc2a9","#a9c7ef","#e7efa9"]' WHERE id = 'ftigav8vg03mriz0' AND renkler = '["#d9c4c0","#f1d8c0","#dbd4d4"]';
UPDATE gunluk_resimler SET renkler = '["#efb2a9","#a9ebef","#efe5a9"]' WHERE id = 'wvu40hy1b37wz0hr' AND renkler = '["#dbd6d8","#d7c3bd","#c2d2d2"]';
UPDATE gunluk_resimler SET renkler = '["#a9c2ef","#efe6a9","#efb2a9"]' WHERE id = 'gr0j83lop5e7bf6h' AND renkler = '["#d7d7d9","#c1baac","#dfe9f7"]';
UPDATE gunluk_resimler SET renkler = '["#a9b4ef","#efd1a9","#d5a9ef"]' WHERE id = '64uji06sd4hymqk3' AND renkler = '["#d7d7f2","#f0dded","#c2bdbf"]';
UPDATE gunluk_resimler SET renkler = '["#efc5a9","#a9b7ef","#efe8a9"]' WHERE id = 'z3tent4apucnvazd' AND renkler = '["#c0aca3","#d5c4bc","#aba29e"]';
UPDATE gunluk_resimler SET renkler = '["#efc4a9","#a9b7ef","#efe6a9"]' WHERE id = 'brbxrzovuhztb1yc' AND renkler = '["#baada8","#d6c1b9","#efd5c0"]';
UPDATE gunluk_resimler SET renkler = '["#e9efa9","#a9d0ef","#efb4a9"]' WHERE id = 'k7wkz03w360yjeh4' AND renkler = '["#d8d8ac","#bfdefa","#c2c1aa"]';
UPDATE gunluk_resimler SET renkler = '["#efc6a9","#e6efa9","#a9d1ef"]' WHERE id = 'g4udfhlflabjxtsk' AND renkler = '["#c1bdaa","#dbd3c3","#f1edec"]';
UPDATE gunluk_resimler SET renkler = '["#efb0a9","#a9b1ef","#d5a9ef"]' WHERE id = 'aawt7j0kvx7rooud' AND renkler = '["#c2b9be","#dad3dd","#bbadaa"]';
