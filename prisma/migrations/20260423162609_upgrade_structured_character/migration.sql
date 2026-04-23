-- AlterTable
ALTER TABLE "Character" ADD COLUMN "background" TEXT DEFAULT '';
ALTER TABLE "Character" ADD COLUMN "exampleDialogues" TEXT DEFAULT '';
ALTER TABLE "Character" ADD COLUMN "rules" TEXT DEFAULT '';
ALTER TABLE "Character" ADD COLUMN "traits" TEXT DEFAULT '';

-- CreateTable
CREATE TABLE "ChannelSummary" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "botId" TEXT NOT NULL,
    "channelId" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ChannelSummary_botId_fkey" FOREIGN KEY ("botId") REFERENCES "Bot" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "ChannelSummary_botId_channelId_key" ON "ChannelSummary"("botId", "channelId");
