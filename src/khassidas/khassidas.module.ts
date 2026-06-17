import { Module } from '@nestjs/common';
import { KhassidasController } from './khassidas.controller';
import { KhassidasService } from './khassidas.service';

@Module({
  controllers: [KhassidasController],
  providers: [KhassidasService],
  exports: [KhassidasService],
})
export class KhassidasModule {}
