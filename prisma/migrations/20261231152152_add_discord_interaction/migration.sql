-- CreateTable
CREATE TABLE "DiscordInteraction" (
    "id" TEXT NOT NULL,
    "discordUserId" TEXT NOT NULL,
    "channelId" TEXT NOT NULL,
    "guildId" TEXT,
    "applicationId" TEXT NOT NULL,
    "interactionToken" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DiscordInteraction_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "DiscordInteraction_interactionToken_key" ON "DiscordInteraction"("interactionToken");

-- CreateIndex
CREATE INDEX "DiscordInteraction_discordUserId_channelId_expiresAt_idx" ON "DiscordInteraction"("discordUserId", "channelId", "expiresAt");
