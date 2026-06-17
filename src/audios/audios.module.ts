import { Module } from '@nestjs/common';
import { AudiosController } from './audios.controller';

@Module({
  controllers: [AudiosController],
})
export class AudiosModule {}
