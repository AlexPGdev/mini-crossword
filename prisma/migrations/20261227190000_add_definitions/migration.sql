-- CreateTable
CREATE TABLE "Definition" (
    "id" TEXT NOT NULL,
    "targetWord" TEXT NOT NULL,
    "sentence" TEXT NOT NULL,
    "definition" TEXT NOT NULL,
    "partOfSpeech" TEXT NOT NULL,
    "isWordplay" BOOLEAN NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Definition_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Definition_targetWord_sentence_key" ON "Definition"("targetWord", "sentence");
