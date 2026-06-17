import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class KhassidasService {
  constructor(private readonly prisma: PrismaService) {}

  /** Liste tous les khassidas avec compteurs et flags de disponibilité. */
  async findAll(category?: string, q?: string, featured?: boolean) {
    const khassidas = await this.prisma.khassida.findMany({
      where: {
        ...(category ? { category } : {}),
        ...(featured ? { featured: true } : {}),
        ...(q
          ? {
              OR: [
                { titleLatin: { contains: q, mode: 'insensitive' } },
                { titleArabic: { contains: q, mode: 'insensitive' } },
                { author: { contains: q, mode: 'insensitive' } },
                { category: { contains: q, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      orderBy: [{ popularity: 'desc' }, { titleLatin: 'asc' }],
      include: {
        _count: { select: { audios: true } },
      },
    });

    return khassidas.map((k) => ({
      id: k.id,
      slug: k.slug,
      titleArabic: k.titleArabic,
      titleLatin: k.titleLatin,
      description: k.description,
      category: k.category,
      author: k.author,
      source: k.source,
      year: k.year,
      popularity: k.popularity,
      featured: k.featured,
      totalVerses: k.totalVerses,
      hasTranslationFr: k.hasTranslationFr,
      hasTranslationEn: k.hasTranslationEn,
      hasTranslationIt: k.hasTranslationIt,
      hasTranscription: k.hasTranscription,
      audioCount: k._count.audios,
      createdAt: k.createdAt,
      updatedAt: k.updatedAt,
    }));
  }

  /** Détail complet avec récitateurs dédupliqués. */
  async findOneById(id: string) {
    const khassida = await this.prisma.khassida.findUnique({
      where: { id },
      include: {
        audios: {
          include: { reciter: true },
          orderBy: { createdAt: 'asc' },
        },
        _count: { select: { audios: true, verses: true } },
      },
    });

    if (!khassida) {
      throw new NotFoundException(`Khassida introuvable (id: ${id}).`);
    }

    return this.formatDetail(khassida);
  }

  /** Détail complet par slug. */
  async findOneBySlug(slug: string) {
    const khassida = await this.prisma.khassida.findUnique({
      where: { slug },
      include: {
        audios: {
          include: { reciter: true },
          orderBy: { createdAt: 'asc' },
        },
        _count: { select: { audios: true, verses: true } },
      },
    });

    if (!khassida) {
      throw new NotFoundException(`Khassida introuvable (slug: ${slug}).`);
    }

    return this.formatDetail(khassida);
  }

  /** Versets d'un khassida, avec filtre de langue optionnel. */
  async findVerses(khassidaId: string, lang: 'fr' | 'en' | 'it' | 'all' = 'all') {
    await this.assertKhassidaExists(khassidaId);

    const verses = await this.prisma.verse.findMany({
      where: { khassidaId },
      orderBy: { verseNumber: 'asc' },
    });

    return verses.map((v) => this.formatVerse(v, lang));
  }

  /** Audios disponibles pour un khassida. */
  async findAudios(khassidaId: string) {
    await this.assertKhassidaExists(khassidaId);

    const audios = await this.prisma.audio.findMany({
      where: { khassidaId },
      include: { reciter: true },
      orderBy: [{ reciter: { name: 'asc' } }, { version: 'asc' }],
    });

    return audios.map((a) => ({
      id: a.id,
      audioUrl: a.audioUrl,
      duration: a.duration,
      bitrate: a.bitrate,
      format: a.format,
      source: a.source,
      version: a.version,
      createdAt: a.createdAt,
      reciter: {
        id: a.reciter.id,
        name: a.reciter.name,
        slug: a.reciter.slug,
        image: a.reciter.image,
        country: a.reciter.country,
      },
    }));
  }

  private async assertKhassidaExists(id: string) {
    const exists = await this.prisma.khassida.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!exists) {
      throw new NotFoundException(`Khassida introuvable (id: ${id}).`);
    }
  }

  private formatDetail(
    khassida: {
      id: string;
      slug: string;
      titleArabic: string | null;
      titleLatin: string;
      description: string | null;
      category: string | null;
      author: string | null;
      source: string | null;
      year: number | null;
      popularity: number;
      featured: boolean;
      totalVerses: number;
      hasTranslationFr: boolean;
      hasTranslationEn: boolean;
      hasTranslationIt: boolean;
      hasTranscription: boolean;
      createdAt: Date;
      updatedAt: Date;
      audios: {
        reciter: {
          id: string;
          name: string;
          slug: string;
          image: string | null;
          country: string | null;
          bio: string | null;
        };
      }[];
      _count: { audios: number; verses: number };
    },
  ) {
    const recitersMap = new Map<string, (typeof khassida.audios)[0]['reciter']>();
    for (const audio of khassida.audios) {
      recitersMap.set(audio.reciter.id, audio.reciter);
    }

    return {
      id: khassida.id,
      slug: khassida.slug,
      titleArabic: khassida.titleArabic,
      titleLatin: khassida.titleLatin,
      description: khassida.description,
      category: khassida.category,
      author: khassida.author,
      source: khassida.source,
      year: khassida.year,
      popularity: khassida.popularity,
      featured: khassida.featured,
      totalVerses: khassida.totalVerses,
      hasTranslationFr: khassida.hasTranslationFr,
      hasTranslationEn: khassida.hasTranslationEn,
      hasTranslationIt: khassida.hasTranslationIt,
      hasTranscription: khassida.hasTranscription,
      audioCount: khassida._count.audios,
      verseCount: khassida._count.verses,
      reciters: Array.from(recitersMap.values()).map((r) => ({
        id: r.id,
        name: r.name,
        slug: r.slug,
        image: r.image,
        country: r.country,
        bio: r.bio,
      })),
      createdAt: khassida.createdAt,
      updatedAt: khassida.updatedAt,
    };
  }

  private formatVerse(
    verse: {
      id: string;
      verseNumber: number;
      arabicText: string;
      transcriptionText: string | null;
      translationFr: string | null;
      translationEn: string | null;
      translationIt: string | null;
      notes: string | null;
    },
    lang: 'fr' | 'en' | 'it' | 'all',
  ) {
    const base = {
      id: verse.id,
      verseNumber: verse.verseNumber,
      arabicText: verse.arabicText,
      notes: verse.notes,
    };

    if (lang === 'all') {
      return {
        ...base,
        transcriptionText: verse.transcriptionText,
        translationFr: verse.translationFr,
        translationEn: verse.translationEn,
        translationIt: verse.translationIt,
      };
    }

    if (lang === 'fr') {
      return { ...base, translationFr: verse.translationFr };
    }
    if (lang === 'en') {
      return { ...base, translationEn: verse.translationEn };
    }
    return { ...base, translationIt: verse.translationIt };
  }
}
