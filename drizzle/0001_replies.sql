CREATE TABLE replies (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 receipt TEXT NOT NULL UNIQUE,
 guest TEXT NOT NULL, contact TEXT NOT NULL,
 attending INTEGER NOT NULL CHECK(attending IN (0,1)),
 guests INTEGER NOT NULL CHECK(guests BETWEEN 0 AND 99),
 celebrations TEXT NOT NULL, dietary TEXT NOT NULL, message TEXT NOT NULL,
 submitted INTEGER NOT NULL DEFAULT (unixepoch())
);
--> statement-breakpoint
ALTER TABLE wishes ADD COLUMN hidden INTEGER NOT NULL DEFAULT 0;
