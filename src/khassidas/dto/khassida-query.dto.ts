import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString } from 'class-validator';

export class ListKhassidasQueryDto {
  @ApiPropertyOptional({ description: 'Filtrer par catégorie' })
  @IsOptional()
  @IsString()
  category?: string;

  @ApiPropertyOptional({ description: 'Recherche texte (titre, auteur, catégorie)' })
  @IsOptional()
  @IsString()
  q?: string;

  @ApiPropertyOptional({ description: 'Uniquement les khassidas en vedette' })
  @IsOptional()
  @IsString()
  featured?: string;
}

export class ListVersesQueryDto {
  @ApiPropertyOptional({
    enum: ['fr', 'en', 'it', 'all'],
    default: 'all',
    description: 'Langue de traduction à retourner',
  })
  @IsOptional()
  @IsIn(['fr', 'en', 'it', 'all'])
  lang?: 'fr' | 'en' | 'it' | 'all' = 'all';
}
