import { BadRequestException, Body, Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { randomUUID } from 'crypto';
import { existsSync, mkdirSync } from 'fs';
import { AdminKeyGuard } from './guards/admin-key.guard';
import { AdminService } from './admin.service';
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

const uploadsDir = join(process.cwd(), 'uploads');
if (!existsSync(uploadsDir)) mkdirSync(uploadsDir, { recursive: true });

@ApiTags('Administration')
@Controller('admin')
@UseGuards(AdminKeyGuard)
export class AdminController {
  constructor(private readonly admin: AdminService) {}

  @Get('stats')
  @ApiOperation({ summary: 'Statistiques globales' })
  stats() {
    return this.admin.getStats();
  }

  @Post('khassidas')
  createKhassida(@Body() dto: CreateKhassidaDto) {
    return this.admin.createKhassida(dto);
  }

  @Patch('khassidas/:id')
  updateKhassida(@Param('id') id: string, @Body() dto: UpdateKhassidaDto) {
    return this.admin.updateKhassida(id, dto);
  }

  @Delete('khassidas/:id')
  deleteKhassida(@Param('id') id: string) {
    return this.admin.deleteKhassida(id);
  }

  @Post('khassidas/:id/verses')
  addVerse(@Param('id') id: string, @Body() dto: CreateVerseDto) {
    return this.admin.addVerse(id, dto);
  }

  @Patch('verses/:id')
  updateVerse(@Param('id') id: string, @Body() dto: UpdateVerseDto) {
    return this.admin.updateVerse(id, dto);
  }

  @Delete('verses/:id')
  deleteVerse(@Param('id') id: string) {
    return this.admin.deleteVerse(id);
  }

  @Post('khassidas/:id/verses/reorder')
  reorderVerse(@Param('id') id: string, @Body() dto: ReorderVerseDto) {
    return this.admin.reorderVerse(id, dto);
  }

  @Post('reciters')
  createReciter(@Body() dto: CreateReciterDto) {
    return this.admin.createReciter(dto);
  }

  @Patch('reciters/:id')
  updateReciter(@Param('id') id: string, @Body() dto: UpdateReciterDto) {
    return this.admin.updateReciter(id, dto);
  }

  @Delete('reciters/:id')
  deleteReciter(@Param('id') id: string) {
    return this.admin.deleteReciter(id);
  }

  @Post('audios')
  createAudio(@Body() dto: CreateAudioDto) {
    return this.admin.createAudio(dto);
  }

  @Patch('audios/:id')
  updateAudio(@Param('id') id: string, @Body() dto: UpdateAudioDto) {
    return this.admin.updateAudio(id, dto);
  }

  @Delete('audios/:id')
  deleteAudio(@Param('id') id: string) {
    return this.admin.deleteAudio(id);
  }

  @Post('upload/audio')
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Upload fichier audio MP3' })
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: uploadsDir,
        filename: (_req, file, cb) => {
          cb(null, `${randomUUID()}${extname(file.originalname) || '.mp3'}`);
        },
      }),
      limits: { fileSize: 80 * 1024 * 1024 },
    }),
  )
  uploadAudio(@UploadedFile() file: Express.Multer.File) {
    if (!file) throw new BadRequestException('Fichier requis.');
    return { url: `/uploads/${file.filename}`, filename: file.filename };
  }

  @Post('upload/image')
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Upload image (récitateur)' })
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: uploadsDir,
        filename: (_req, file, cb) => {
          cb(null, `${randomUUID()}${extname(file.originalname) || '.jpg'}`);
        },
      }),
      limits: { fileSize: 8 * 1024 * 1024 },
    }),
  )
  uploadImage(@UploadedFile() file: Express.Multer.File) {
    if (!file) throw new BadRequestException('Fichier requis.');
    return { url: `/uploads/${file.filename}`, filename: file.filename };
  }
}
