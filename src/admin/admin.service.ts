import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { uniqueSlug } from '../common/slug';
import {
  CreateAudioDto,
  CreateReciterDto,
  CreateVerseDto,
  ReorderVerseDto,
  UpdateAudioDto,
  UpdateReciterDto,
  UpdateVerseDto,
} from './dto/admin.dto';
import { CreateKhassidaDto, UpdateKhassidaDto } from './dto/khassida-admin.dto';

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  async getStats() {
    const [khassidas, verses, reciters, audios, syncs] = await Promise.all([
      this.prisma.khassida.count(),
      this.prisma.verse.count(),
      this.prisma.reciter.count(),
      this.prisma.audio.count(),
      this.prisma.audioSync.count(),
    ]);
    return { khassidas, verses, reciters, audios, syncs };
  }

  async createKhassida(dto: CreateKhassidaDto) {
    const slug = dto.slug
      ? await uniqueSlug(this.prisma, dto.slug)
      : await uniqueSlug(this.prisma, dto.titleLatin);
    return this.prisma.khassida.create({
      data: {
        slug,
        titleLatin: dto.titleLatin,
        titleArabic: dto.titleArabic ?? null,
        description: dto.description ?? null,
        category: dto.category ?? null,
        author: dto.author ?? null,
        source: dto.source ?? null,
        year: dto.year ?? null,
        featured: dto.featured ?? false,
        popularity: dto.popularity ?? 0,
      },
    });
  }

  async updateKhassida(id: string, dto: UpdateKhassidaDto) {
    await this.assertKhassida(id);
    const slug =
      dto.slug || dto.titleLatin
        ? await uniqueSlug(this.prisma, dto.slug ?? dto.titleLatin!, id)
        : undefined;
    return this.prisma.khassida.update({
      where: { id },
      data: {
        ...(dto.titleLatin ? { titleLatin: dto.titleLatin } : {}),
        ...(slug ? { slug } : {}),
        ...(dto.titleArabic !== undefined ? { titleArabic: dto.titleArabic } : {}),
        ...(dto.description !== undefined ? { description: dto.description } : {}),
        ...(dto.description !== undefined ? { description: dto.description } : {}),
        ...(dto.category !== undefined ? { category: dto.category } : {}),
        ...(dto.author !== undefined ? { author: dto.author } : {}),
        ...(dto.source !== undefined ? { source: dto.source } : {}),
        ...(dto.year !== undefined ? { year: dto.year } : {}),
        ...(dto.featured !== undefined ? { featured: dto.featured } : {}),
        ...(dto.popularity !== undefined ? { popularity: dto.popularity } : {}),
      },
    });
  }

  async deleteKhassida(id: string) {
    await this.assertKhassida(id);
    await this.prisma.khassida.delete({ where: { id } });
    return { ok: true };
  }

  async addVerse(khassidaId: string, dto: CreateVerseDto) {
    await this.assertKhassida(khassidaId);
    const last = await this.prisma.verse.findFirst({
      where: { khassidaId },
      orderBy: { verseNumber: 'desc' },
    });
    const verseNumber = (last?.verseNumber ?? 0) + 1;
    const verse = await this.prisma.verse.create({
      data: {
        khassidaId,
        verseNumber,
        arabicText: dto.arabicText,
        transcriptionText: dto.transcriptionText ?? null,
        translationFr: dto.translationFr ?? null,
        translationEn: dto.translationEn ?? null,
        translationIt: dto.translationIt ?? null,
        notes: dto.notes ?? null,
      },
    });
    await this.refreshKhassidaFlags(khassidaId);
    return verse;
  }

  async updateVerse(id: string, dto: UpdateVerseDto) {
    const verse = await this.prisma.verse.findUnique({ where: { id } });
    if (!verse) throw new NotFoundException(`Verset introuvable (id: ${id}).`);
    const updated = await this.prisma.verse.update({
      where: { id },
      data: {
        ...(dto.arabicText !== undefined ? { arabicText: dto.arabicText } : {}),
        ...(dto.transcriptionText !== undefined ? { transcriptionText: dto.transcriptionText } : {}),
        ...(dto.translationFr !== undefined ? { translationFr: dto.translationFr } : {}),
        ...(dto.translationEn !== undefined ? { translationEn: dto.translationEn } : {}),
        ...(dto.translationIt !== undefined ? { translationIt: dto.translationIt } : {}),
        ...(dto.notes !== undefined ? { notes: dto.notes } : {}),
      },
    });
    await this.refreshKhassidaFlags(verse.khassidaId);
    return updated;
  }

  async deleteVerse(id: string) {
    const verse = await this.prisma.verse.findUnique({ where: { id } });
    if (!verse) throw new NotFoundException(`Verset introuvable (id: ${id}).`);
    await this.prisma.verse.delete({ where: { id } });
    const rest = await this.prisma.verse.findMany({
      where: { khassidaId: verse.khassidaId },
      orderBy: { verseNumber: 'asc' },
    });
    for (let i = 0; i < rest.length; i++) {
      if (rest[i].verseNumber !== i + 1) {
        await this.prisma.verse.update({
          where: { id: rest[i].id },
          data: { verseNumber: i + 1 },
        });
      }
    }
    await this.refreshKhassidaFlags(verse.khassidaId);
    return { ok: true };
  }

  async reorderVerse(khassidaId: string, dto: ReorderVerseDto) {
    const verses = await this.prisma.verse.findMany({
      where: { khassidaId },
      orderBy: { verseNumber: 'asc' },
    });
    const idx = verses.findIndex((v) => v.id === dto.verseId);
    if (idx < 0) throw new NotFoundException('Verset introuvable.');
    const swap = dto.direction === 'up' ? idx - 1 : idx + 1;
    if (swap < 0 || swap >= verses.length) return { ok: true };
    const a = verses[idx];
    const b = verses[swap];
    await this.prisma.$transaction([
      this.prisma.verse.update({ where: { id: a.id }, data: { verseNumber: b.verseNumber } }),
      this.prisma.verse.update({ where: { id: b.id }, data: { verseNumber: a.verseNumber } }),
    ]);
    return { ok: true };
  }

  async createReciter(dto: CreateReciterDto) {
    const slug = dto.slug
      ? dto.slug.trim().toLowerCase().replace(/_/g, '-')
      : dto.name.trim().toLowerCase().replace(/\s+/g, '-');
    return this.prisma.reciter.create({
      data: {
        name: dto.name,
        slug,
        image: dto.image ?? null,
        country: dto.country ?? null,
        bio: dto.bio ?? null,
      },
    });
  }

  async updateReciter(id: string, dto: UpdateReciterDto) {
    await this.assertReciter(id);
    return this.prisma.reciter.update({
      where: { id },
      data: {
        ...(dto.name !== undefined ? { name: dto.name } : {}),
        ...(dto.slug !== undefined ? { slug: dto.slug } : {}),
        ...(dto.image !== undefined ? { image: dto.image } : {}),
        ...(dto.country !== undefined ? { country: dto.country } : {}),
        ...(dto.bio !== undefined ? { bio: dto.bio } : {}),
      },
    });
  }

  async deleteReciter(id: string) {
    await this.assertReciter(id);
    await this.prisma.reciter.delete({ where: { id } });
    return { ok: true };
  }

  async createAudio(dto: CreateAudioDto) {
    await this.assertKhassida(dto.khassidaId);
    await this.assertReciter(dto.reciterId);
    try {
      return await this.prisma.audio.create({
        data: {
          khassidaId: dto.khassidaId,
          reciterId: dto.reciterId,
          audioUrl: dto.audioUrl,
          duration: dto.duration ?? null,
          bitrate: dto.bitrate ?? null,
          format: dto.format ?? 'mp3',
          source: dto.source ?? null,
          version: dto.version ?? 1,
        },
        include: { reciter: true },
      });
    } catch {
      throw new BadRequestException(
        'Audio déjà existant pour ce khassida, récitateur et version.',
      );
    }
  }

  async updateAudio(id: string, dto: UpdateAudioDto) {
    await this.assertAudio(id);
    return this.prisma.audio.update({
      where: { id },
      data: {
        ...(dto.audioUrl !== undefined ? { audioUrl: dto.audioUrl } : {}),
        ...(dto.duration !== undefined ? { duration: dto.duration } : {}),
        ...(dto.bitrate !== undefined ? { bitrate: dto.bitrate } : {}),
        ...(dto.format !== undefined ? { format: dto.format } : {}),
        ...(dto.source !== undefined ? { source: dto.source } : {}),
        ...(dto.version !== undefined ? { version: dto.version } : {}),
        ...(dto.reciterId !== undefined ? { reciterId: dto.reciterId } : {}),
      },
      include: { reciter: true },
    });
  }

  async deleteAudio(id: string) {
    await this.assertAudio(id);
    await this.prisma.audio.delete({ where: { id } });
    return { ok: true };
  }

  private async refreshKhassidaFlags(khassidaId: string) {
    const verses = await this.prisma.verse.findMany({ where: { khassidaId } });
    await this.prisma.khassida.update({
      where: { id: khassidaId },
      data: {
        totalVerses: verses.length,
        hasTranslationFr: verses.some((v) => Boolean(v.translationFr?.trim())),
        hasTranslationEn: verses.some((v) => Boolean(v.translationEn?.trim())),
        hasTranslationIt: verses.some((v) => Boolean(v.translationIt?.trim())),
        hasTranscription: verses.some((v) => Boolean(v.transcriptionText?.trim())),
      },
    });
  }

  private async assertKhassida(id: string) {
    const k = await this.prisma.khassida.findUnique({ where: { id }, select: { id: true } });
    if (!k) throw new NotFoundException(`Khassida introuvable (id: ${id}).`);
  }

  private async assertReciter(id: string) {
    const r = await this.prisma.reciter.findUnique({ where: { id }, select: { id: true } });
    if (!r) throw new NotFoundException(`Récitateur introuvable (id: ${id}).`);
  }

  private async assertAudio(id: string) {
    const a = await this.prisma.audio.findUnique({ where: { id }, select: { id: true } });
    if (!a) throw new NotFoundException(`Audio introuvable (id: ${id}).`);
  }
}
