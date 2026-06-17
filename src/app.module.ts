import { Module } from '@nestjs/common';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';
import { AdminModule } from './admin/admin.module';
import { AudiosModule } from './audios/audios.module';
import { KhassidasModule } from './khassidas/khassidas.module';
import { PrismaModule } from './prisma/prisma.module';
import { RecitersModule } from './reciters/reciters.module';
import { SyncModule } from './sync/sync.module';

@Module({
  imports: [
    ServeStaticModule.forRoot({
      rootPath: join(process.cwd(), 'uploads'),
      serveRoot: '/uploads',
    }),
    PrismaModule,
    KhassidasModule,
    RecitersModule,
    AudiosModule,
    SyncModule,
    AdminModule,
  ],
})
export class AppModule {}
