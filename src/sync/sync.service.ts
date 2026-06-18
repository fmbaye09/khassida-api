import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { SaveSyncDto, SyncVerseItemDto } from './dto/sync.dto';

@Injectable()
export class SyncService {
  constructor(private readonly prisma: PrismaService) {}

  /** Synchronisation complète d'un audio pour une révision donnée. */
  async getFullSync(audioId: string, revision = 1) {
    const audio = await this.assertAudioExists(audioId);

    const syncRows = await this.prisma.audioSync.findMany({
      where: { audioId, revision },
      include: {
        verse: true,
      },
      orderBy: { verse: { verseNumber: 'asc' } },
    });

    if (syncRows.length === 0) {
      return {
        audioId,
        khassidaId: audio.khassidaId,
        revision,
        message: 'Aucune synchronisation enregistrée pour cet audio à cette révision.',
        verses: [] as unknown[],
      };
    }

    return {
      audioId,
      khassidaId: audio.khassidaId,
      revision,
      message: null,
      verses: syncRows.map((row) => ({
        verseId: row.verseId,
        verseNumber: row.verse.verseNumber,
        startTime: row.startTime,
        endTime: row.endTime,
        arabicText: row.verse.arabicText,
        transcriptionText: row.verse.transcriptionText,
        translationFr: row.verse.translationFr,
        translationEn: row.verse.translationEn,
        translationIt: row.verse.translationIt,
      })),
    };
  }

  /** Timing précis d'un seul verset (karaoké temps réel). */
  async getVerseSync(audioId: string, verseNumber: number, revision = 1) {
    const audio = await this.assertAudioExists(audioId);

    const verse = await this.prisma.verse.findUnique({
      where: {
        khassidaId_verseNumber: {
          khassidaId: audio.khassidaId,
          verseNumber,
        },
      },
    });

    if (!verse) {
      throw new NotFoundException(
        `Verset ${verseNumber} introuvable pour ce khassida.`,
      );
    }

    const sync = await this.prisma.audioSync.findUnique({
      where: {
        audioId_verseId_revision: {
          audioId,
          verseId: verse.id,
          revision,
        },
      },
    });

    if (!sync) {
      return {
        audioId,
        verseNumber,
        revision,
        message: `Aucune synchronisation pour le verset ${verseNumber} à la révision ${revision}.`,
        startTime: null,
        endTime: null,
        verse: {
          id: verse.id,
          arabicText: verse.arabicText,
          transcriptionText: verse.transcriptionText,
          translationFr: verse.translationFr,
          translationEn: verse.translationEn,
          translationIt: verse.translationIt,
        },
      };
    }

    return {
      audioId,
      verseNumber,
      revision,
      message: null,
      startTime: sync.startTime,
      endTime: sync.endTime,
      verse: {
        id: verse.id,
        arabicText: verse.arabicText,
        transcriptionText: verse.transcriptionText,
        translationFr: verse.translationFr,
        translationEn: verse.translationEn,
        translationIt: verse.translationIt,
      },
    };
  }

  /** Enregistre ou met à jour la synchronisation (merge partiel — les versets déjà sauvés restent intacts). */
  async saveSync(audioId: string, dto: SaveSyncDto) {
    const audio = await this.assertAudioExists(audioId);
    const revision = dto.revision ?? 1;
    const syncData = dto.syncData ?? [];

    if (syncData.length > 0) {
      this.validerSyncData(syncData);

      const verseIds = syncData.map((s) => s.verseId);
      const verses = await this.prisma.verse.findMany({
        where: {
          id: { in: verseIds },
          khassidaId: audio.khassidaId,
        },
      });

      if (verses.length !== verseIds.length) {
        throw new BadRequestException(
          'Un ou plusieurs verseId sont invalides ou n\'appartiennent pas à ce khassida.',
        );
      }
    }

    await this.prisma.$transaction(async (tx) => {
      for (const item of syncData) {
        await tx.audioSync.deleteMany({
          where: { audioId, verseId: item.verseId, revision },
        });
        await tx.audioSync.create({
          data: {
            audioId,
            verseId: item.verseId,
            startTime: item.startTime,
            endTime: item.endTime,
            revision,
          },
        });
      }
    });

    const total = await this.prisma.audioSync.count({
      where: { audioId, revision },
    });

    return {
      audioId,
      revision,
      savedNow: syncData.length,
      total,
      message:
        syncData.length === 0
          ? 'Aucun verset complet à enregistrer (début et fin requis).'
          : `${syncData.length} verset(s) mis à jour · ${total} au total pour cette révision.`,
    };
  }

  private async assertAudioExists(audioId: string) {
    const audio = await this.prisma.audio.findUnique({
      where: { id: audioId },
      select: { id: true, khassidaId: true },
    });
    if (!audio) {
      throw new NotFoundException(`Audio introuvable (id: ${audioId}).`);
    }
    return audio;
  }

  /** Vérifie la cohérence des plages temporelles. */
  private validerSyncData(syncData: SyncVerseItemDto[]) {
    for (const item of syncData) {
      if (item.endTime <= item.startTime) {
        throw new BadRequestException(
          `endTime doit être supérieur à startTime pour le verset ${item.verseId}.`,
        );
      }
    }
  }
}
