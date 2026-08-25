import {
  IsArray,
  IsEmail,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateUserDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiProperty({ enum: ['admin', 'moderator', 'viewer'], required: false })
  @IsOptional()
  @IsEnum(['admin', 'moderator', 'viewer'])
  role?: 'admin' | 'moderator' | 'viewer';

  @ApiProperty({ example: ['react', 'nodejs'], required: false })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  skills?: string[];

  @ApiProperty({ required: false })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(5)
  taskLoad?: number;

  @ApiProperty({ required: false })
  @IsOptional()
  isActive?: boolean;
}
