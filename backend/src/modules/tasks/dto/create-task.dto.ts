import {
  IsDateString,
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateTaskDto {
  @ApiProperty({ example: 'Login button broken on mobile' })
  @IsString()
  @MinLength(3)
  @MaxLength(200)
  title!: string;

  @ApiProperty({
    example: 'Users on iOS Safari report the login button does nothing when tapped. Reproduces 100% of the time.',
  })
  @IsString()
  @MinLength(5)
  @MaxLength(5000)
  description!: string;

  @ApiProperty({ required: false, example: '2026-09-01T00:00:00.000Z' })
  @IsOptional()
  @IsDateString()
  dueDate?: string;

  @ApiProperty({ required: false, enum: ['bug', 'feature', 'support', 'documentation', 'other'] })
  @IsOptional()
  @IsEnum(['bug', 'feature', 'support', 'documentation', 'other'])
  category?: 'bug' | 'feature' | 'support' | 'documentation' | 'other';

  @ApiProperty({ required: false, enum: ['low', 'medium', 'high', 'critical'] })
  @IsOptional()
  @IsEnum(['low', 'medium', 'high', 'critical'])
  priority?: 'low' | 'medium' | 'high' | 'critical';
}
