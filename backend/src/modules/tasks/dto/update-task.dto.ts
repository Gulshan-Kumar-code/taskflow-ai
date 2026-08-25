import {
  IsArray,
  IsDateString,
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Types } from 'mongoose';

export class UpdateTaskDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(200)
  title?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  description?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsEnum(['bug', 'feature', 'support', 'documentation', 'other'])
  category?: 'bug' | 'feature' | 'support' | 'documentation' | 'other';

  @ApiProperty({ required: false })
  @IsOptional()
  @IsEnum(['low', 'medium', 'high', 'critical'])
  priority?: 'low' | 'medium' | 'high' | 'critical';

  @ApiProperty({ required: false, type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  suggestedSkills?: string[];

  @ApiProperty({ required: false })
  @IsOptional()
  @IsDateString()
  dueDate?: string;
}

export class AssignTaskDto {
  @ApiProperty({ example: '66f1a2b3c4d5e6f7a8b9c0d1' })
  @IsString()
  userId!: string;
}

export class UpdateStatusDto {
  @ApiProperty({
    enum: ['pending', 'categorized', 'assigned', 'in-progress', 'completed', 'escalated'],
  })
  @IsEnum(['pending', 'categorized', 'assigned', 'in-progress', 'completed', 'escalated'])
  status!:
    | 'pending'
    | 'categorized'
    | 'assigned'
    | 'in-progress'
    | 'completed'
    | 'escalated';

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}
