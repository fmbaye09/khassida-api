-- CreateTable
CREATE TABLE "Khassida" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "titleArabic" TEXT,
    "titleLatin" TEXT NOT NULL,
    "description" TEXT,
    "category" TEXT,
    "author" TEXT,
    "source" TEXT,
    "year" INTEGER,
    "popularity" INTEGER NOT NULL DEFAULT 0,
    "hasTranslationFr" BOOLEAN NOT NULL DEFAULT false,
    "hasTranslationEn" BOOLEAN NOT NULL DEFAULT false,
    "hasTranslationIt" BOOLEAN NOT NULL DEFAULT false,
    "hasTranscription" BOOLEAN NOT NULL DEFAULT false,
    "totalVerses" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Khassida_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Verse" (
    "id" TEXT NOT NULL,
    "khassidaId" TEXT NOT NULL,
    "verseNumber" INTEGER NOT NULL,
    "arabicText" TEXT NOT NULL,
    "transcriptionText" TEXT,
    "translationFr" TEXT,
    "translationEn" TEXT,
    "translationIt" TEXT,
    "notes" TEXT,

    CONSTRAINT "Verse_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Reciter" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "image" TEXT,
    "country" TEXT,
    "bio" TEXT,

    CONSTRAINT "Reciter_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Audio" (
    "id" TEXT NOT NULL,
    "khassidaId" TEXT NOT NULL,
    "reciterId" TEXT NOT NULL,
    "audioUrl" TEXT NOT NULL,
    "duration" DOUBLE PRECISION,
    "bitrate" INTEGER,
    "format" TEXT NOT NULL DEFAULT 'mp3',
    "source" TEXT,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Audio_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AudioSync" (
    "id" TEXT NOT NULL,
    "audioId" TEXT NOT NULL,
    "verseId" TEXT NOT NULL,
    "startTime" DOUBLE PRECISION NOT NULL,
    "endTime" DOUBLE PRECISION NOT NULL,
    "revision" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "AudioSync_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Khassida_slug_key" ON "Khassida"("slug");

-- CreateIndex
CREATE INDEX "Khassida_category_idx" ON "Khassida"("category");

-- CreateIndex
CREATE INDEX "Khassida_popularity_idx" ON "Khassida"("popularity");

-- CreateIndex
CREATE INDEX "Verse_khassidaId_idx" ON "Verse"("khassidaId");

-- CreateIndex
CREATE UNIQUE INDEX "Verse_khassidaId_verseNumber_key" ON "Verse"("khassidaId", "verseNumber");

-- CreateIndex
CREATE UNIQUE INDEX "Reciter_slug_key" ON "Reciter"("slug");

-- CreateIndex
CREATE INDEX "Reciter_name_idx" ON "Reciter"("name");

-- CreateIndex
CREATE INDEX "Audio_khassidaId_idx" ON "Audio"("khassidaId");

-- CreateIndex
CREATE INDEX "Audio_reciterId_idx" ON "Audio"("reciterId");

-- CreateIndex
CREATE UNIQUE INDEX "Audio_khassidaId_reciterId_version_key" ON "Audio"("khassidaId", "reciterId", "version");

-- CreateIndex
CREATE INDEX "AudioSync_audioId_revision_idx" ON "AudioSync"("audioId", "revision");

-- CreateIndex
CREATE INDEX "AudioSync_verseId_idx" ON "AudioSync"("verseId");

-- CreateIndex
CREATE UNIQUE INDEX "AudioSync_audioId_verseId_revision_key" ON "AudioSync"("audioId", "verseId", "revision");

-- AddForeignKey
ALTER TABLE "Verse" ADD CONSTRAINT "Verse_khassidaId_fkey" FOREIGN KEY ("khassidaId") REFERENCES "Khassida"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Audio" ADD CONSTRAINT "Audio_khassidaId_fkey" FOREIGN KEY ("khassidaId") REFERENCES "Khassida"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Audio" ADD CONSTRAINT "Audio_reciterId_fkey" FOREIGN KEY ("reciterId") REFERENCES "Reciter"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AudioSync" ADD CONSTRAINT "AudioSync_audioId_fkey" FOREIGN KEY ("audioId") REFERENCES "Audio"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AudioSync" ADD CONSTRAINT "AudioSync_verseId_fkey" FOREIGN KEY ("verseId") REFERENCES "Verse"("id") ON DELETE CASCADE ON UPDATE CASCADE;
