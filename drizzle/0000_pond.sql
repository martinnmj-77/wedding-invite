CREATE TABLE wishes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  receipt TEXT UNIQUE NOT NULL,
  sender TEXT NOT NULL CHECK(length(sender) <= 48),
  note TEXT NOT NULL CHECK(length(note) BETWEEN 1 AND 360),
  floated INTEGER NOT NULL DEFAULT (unixepoch())
);
