-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Bot" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "discordTag" TEXT,
    "token" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'OFFLINE',
    "provider" TEXT NOT NULL DEFAULT 'GEMINI',
    "settings" TEXT DEFAULT '{"mentionOnly":false,"showTyping":true,"streaming":true}',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "characterId" TEXT,
    CONSTRAINT "Bot_characterId_fkey" FOREIGN KEY ("characterId") REFERENCES "Character" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Bot" ("characterId", "createdAt", "discordTag", "id", "name", "settings", "status", "token", "updatedAt") SELECT "characterId", "createdAt", "discordTag", "id", "name", "settings", "status", "token", "updatedAt" FROM "Bot";
DROP TABLE "Bot";
ALTER TABLE "new_Bot" RENAME TO "Bot";
CREATE UNIQUE INDEX "Bot_token_key" ON "Bot"("token");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
