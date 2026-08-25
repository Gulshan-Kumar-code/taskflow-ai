import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsArray, IsString, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { MatchingService } from './matching.service';
import { Roles, Role } from '@/common/decorators/roles.decorator';
import { RolesGuard } from '@/common/guards/roles.guard';

class PreviewMatchDto {
  @ApiProperty({ example: ['react', 'jwt', 'authentication'] })
  @IsArray()
  @IsString({ each: true })
  suggestedSkills!: string[];

  @ApiProperty({ example: 'bug' })
  @IsString()
  @MinLength(2)
  category!: string;
}

@ApiTags('matching')
@ApiBearerAuth()
@UseGuards(RolesGuard)
@Controller('matching')
export class MatchingController {
  constructor(private readonly matching: MatchingService) {}

  @Post('preview')
  @Roles('admin', 'moderator')
  preview(@Body() dto: PreviewMatchDto) {
    return this.matching.findBestModerators(dto.suggestedSkills, dto.category);
  }
}
