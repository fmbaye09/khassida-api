import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsOptional, IsString, Min, MinLength } from 'class-validator';

export class CreateVerseDto {
  @ApiProperty()
  @IsString()
  @MinLength(1)
  arabicText: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  transcriptionText?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  translationFr?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  translationEn?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  translationIt?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;
}

export class UpdateVerseDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  arabicText?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  transcriptionText?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  translationFr?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  translationEn?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  translationIt?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;
}

export class ReorderVerseDto {
  @ApiProperty()
  @IsString()
  verseId: string;

  @ApiProperty({ enum: ['up', 'down'] })
  @IsString()
  direction: 'up' | 'down';
}

export class CreateReciterDto {
  @ApiProperty()
  @IsString()
  @MinLength(1)
  name: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  slug?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  image?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  country?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  bio?: string;
}

export class UpdateReciterDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  slug?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  image?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  country?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  bio?: string;
}

export class CreateAudioDto {
  @ApiProperty()
  @IsString()
  khassidaId: string;

  @ApiProperty()
  @IsString()
  reciterId: string;

  @ApiProperty()
  @IsString()
  audioUrl: string;

  @ApiPropertyOptional()
  @IsOptional()
  duration?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  bitrate?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  format?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  source?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(1)
  version?: number;
}

export class UpdateAudioDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  audioUrl?: string;

  @ApiPropertyOptional()
  @IsOptional()
  duration?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  bitrate?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  format?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  source?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(1)
  version?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  reciterId?: string;
}
