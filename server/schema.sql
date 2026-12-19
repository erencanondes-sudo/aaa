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
