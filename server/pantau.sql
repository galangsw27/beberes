-- Database D1 "game-pantau", dipakai bersama oleh tumbas dan beberes. Terpisah dari papan skor. Waktu = detik UTC.
CREATE TABLE IF NOT EXISTS pemain (game TEXT NOT NULL, id TEXT NOT NULL, pertama INTEGER NOT NULL, terakhir INTEGER NOT NULL, sampai INTEGER NOT NULL, menit_main INTEGER NOT NULL, negara TEXT NOT NULL, wilayah TEXT NOT NULL, kota TEXT NOT NULL, asal TEXT NOT NULL, hp INTEGER NOT NULL, langkah INTEGER NOT NULL, ronde INTEGER NOT NULL, kilat INTEGER NOT NULL, santai INTEGER NOT NULL, PRIMARY KEY (game, id)) WITHOUT ROWID;
-- hari = nomor hari WIB
CREATE TABLE IF NOT EXISTS aktif (game TEXT NOT NULL, hari INTEGER NOT NULL, id TEXT NOT NULL, PRIMARY KEY (game, hari, id)) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS menit (game TEXT NOT NULL, menit INTEGER NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (game, menit)) WITHOUT ROWID;
