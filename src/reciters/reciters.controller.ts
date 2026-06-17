import { Controller, Get, Param } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { RecitersService } from './reciters.service';

@ApiTags('Récitateurs')
@Controller('reciters')
export class RecitersController {
  constructor(private readonly recitersService: RecitersService) {}

  @Get()
  @ApiOperation({ summary: 'Liste tous les récitateurs' })
  findAll() {
    return this.recitersService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Détail d\'un récitateur' })
  findOne(@Param('id') id: string) {
    return this.recitersService.findOne(id);
  }
}
