-- One row per invoice that is being chased. Deleted when it is paid, stopped or finished.
CREATE TABLE IF NOT EXISTS reminders (
  id TEXT PRIMARY KEY, okey TEXT NOT NULL UNIQUE, ckey TEXT NOT NULL UNIQUE,
  owner TEXT NOT NULL, client TEXT NOT NULL, message TEXT NOT NULL, due TEXT NOT NULL,
  made INTEGER NOT NULL, confirmed INTEGER NOT NULL DEFAULT 0, step INTEGER NOT NULL DEFAULT 0, warned TEXT NOT NULL DEFAULT '', fails INTEGER NOT NULL DEFAULT 0
);
-- People who asked never to be emailed again, as a keyed hash and not as an address.
CREATE TABLE IF NOT EXISTS blocked (hash TEXT PRIMARY KEY);
-- Counters against abuse, keyed by a hash. Emptied after two days.
CREATE TABLE IF NOT EXISTS hits (key TEXT PRIMARY KEY, n INTEGER NOT NULL, day TEXT NOT NULL);
