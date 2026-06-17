import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import { KhassidasService } from './khassidas.service';
import { ListKhassidasQueryDto, ListVersesQueryDto } from './dto/khassida-query.dto';

@ApiTags('Khassidas')
@Controller('khassidas')
export class KhassidasController {
  constructor(private readonly khassidasService: KhassidasService) {}

  @Get()
  @ApiOperation({ summary: 'Liste tous les khassidas' })
  findAll(@Query() query: ListKhassidasQueryDto) {
    const featured = query.featured === 'true' || query.featured === '1';
    return this.khassidasService.findAll(query.category, query.q, featured || undefined);
  }

  @Get('slug/:slug')
  @ApiOperation({ summary: 'Détail d\'un khassida par slug' })
  @ApiParam({ name: 'slug', description: 'Slug unique du khassida' })
  findBySlug(@Param('slug') slug: string) {
    return this.khassidasService.findOneBySlug(slug);
  }

  @Get(':id/verses')
  @ApiOperation({ summary: 'Versets d\'un khassida' })
  findVerses(@Param('id') id: string, @Query() query: ListVersesQueryDto) {
    return this.khassidasService.findVerses(id, query.lang ?? 'all');
  }

  @Get(':id/audios')
  @ApiOperation({ summary: 'Audios disponibles pour un khassida' })
  findAudios(@Param('id') id: string) {
    return this.khassidasService.findAudios(id);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Détail d\'un khassida par ID' })
  findOne(@Param('id') id: string) {
    return this.khassidasService.findOneById(id);
  }
}
