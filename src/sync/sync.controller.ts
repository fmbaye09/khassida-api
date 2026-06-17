import { Body, Controller, Get, Param, ParseIntPipe, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import { SyncService } from './sync.service';
import { SaveSyncDto, SyncQueryDto } from './dto/sync.dto';

@ApiTags('Synchronisation')
@Controller('audios')
export class SyncController {
  constructor(private readonly syncService: SyncService) {}

  @Get(':id/sync')
  @ApiOperation({ summary: 'Synchronisation complète d\'un audio' })
  getFullSync(@Param('id') id: string, @Query() query: SyncQueryDto) {
    return this.syncService.getFullSync(id, query.revision ?? 1);
  }

  @Get(':id/sync/verse/:verseNumber')
  @ApiOperation({ summary: 'Timing d\'un seul verset (karaoké)' })
  @ApiParam({ name: 'verseNumber', type: Number })
  getVerseSync(
    @Param('id') id: string,
    @Param('verseNumber', ParseIntPipe) verseNumber: number,
    @Query() query: SyncQueryDto,
  ) {
    return this.syncService.getVerseSync(id, verseNumber, query.revision ?? 1);
  }

  @Post(':id/sync')
  @ApiOperation({ summary: 'Enregistrer ou remplacer une synchronisation' })
  saveSync(@Param('id') id: string, @Body() dto: SaveSyncDto) {
    return this.syncService.saveSync(id, dto);
  }
}
