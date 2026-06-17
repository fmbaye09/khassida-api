import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class RecitersService {
  constructor(private readonly prisma: PrismaService) {}

  /** Liste tous les récitateurs avec compteur d'audios. */
  async findAll() {
    const reciters = await this.prisma.reciter.findMany({
      orderBy: { name: 'asc' },
      include: { _count: { select: { audios: true } } },
    });

    return reciters.map((r) => ({
      id: r.id,
      name: r.name,
      slug: r.slug,
      image: r.image,
      country: r.country,
      bio: r.bio,
      audioCount: r._count.audios,
    }));
  }

  /** Détail d'un récitateur avec tous ses audios. */
  async findOne(id: string) {
    const reciter = await this.prisma.reciter.findUnique({
      where: { id },
      include: {
        audios: {
          include: {
            khassida: {
              select: {
                id: true,
                slug: true,
                titleLatin: true,
                titleArabic: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
        _count: { select: { audios: true } },
      },
    });

    if (!reciter) {
      throw new NotFoundException(`Récitateur introuvable (id: ${id}).`);
    }

    return {
      id: reciter.id,
      name: reciter.name,
      slug: reciter.slug,
      image: reciter.image,
      country: reciter.country,
      bio: reciter.bio,
      audioCount: reciter._count.audios,
      audios: reciter.audios.map((a) => ({
        id: a.id,
        audioUrl: a.audioUrl,
        duration: a.duration,
        bitrate: a.bitrate,
        format: a.format,
        source: a.source,
        version: a.version,
        createdAt: a.createdAt,
        khassida: a.khassida,
      })),
    };
  }
}
