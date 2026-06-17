import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsInt,
  IsNumber,
  IsOptional,
  IsUUID,
  Min,
  ValidateNested,
} from 'class-validator';

export class SyncQueryDto {
  @ApiPropertyOptional({
    description: 'Numéro de révision de synchronisation',
    default: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  revision?: number = 1;
}

export class SyncVerseItemDto {
  @ApiProperty({ description: 'ID du verset' })
  @IsUUID()
  verseId: string;

  @ApiProperty({ description: 'Début en secondes (flottant)', example: 12.53 })
  @IsNumber()
  @Min(0)
  startTime: number;

  @ApiProperty({ description: 'Fin en secondes (flottant)', example: 18.2 })
  @IsNumber()
  @Min(0)
  endTime: number;
}

export class SaveSyncDto {
  @ApiPropertyOptional({ description: 'Révision à enregistrer', default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  revision?: number = 1;

  @ApiProperty({ type: [SyncVerseItemDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => SyncVerseItemDto)
  syncData: SyncVerseItemDto[];
}
