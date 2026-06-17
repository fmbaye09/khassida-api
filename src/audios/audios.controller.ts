import { Controller, Get, NotFoundException, Param } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { PrismaService } from '../prisma/prisma.service';

@ApiTags('Audios')
@Controller('audios')
export class AudiosController {
  constructor(private readonly prisma: PrismaService) {}

  @Get(':id')
  @ApiOperation({ summary: 'Détail d\'un audio' })
  async findOne(@Param('id') id: string) {
    const audio = await this.prisma.audio.findUnique({
      where: { id },
      include: {
        reciter: true,
        khassida: { select: { id: true, slug: true, titleLatin: true } },
      },
    });
    if (!audio) throw new NotFoundException(`Audio introuvable (id: ${id}).`);
    return audio;
  }
}
