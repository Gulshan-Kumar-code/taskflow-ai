import {
  IsArray,
  IsEmail,
  IsEnum,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class RegisterDto {
  @ApiProperty({ example: 'Sarah Chen' })
  @IsString()
  @MinLength(2)
  name!: string;

  @ApiProperty({ example: 'sarah@example.com' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'supersecret123' })
  @IsString()
  @MinLength(8)
  password!: string;

  @ApiProperty({
    enum: ['admin', 'moderator', 'viewer'],
    example: 'moderator',
    required: false,
  })
  @IsOptional()
  @IsEnum(['admin', 'moderator', 'viewer'])
  role?: 'admin' | 'moderator' | 'viewer';

  @ApiProperty({ example: ['react', 'nodejs', 'jwt'], required: false })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  skills?: string[];
}

export class LoginDto {
  @ApiProperty({ example: 'sarah@example.com' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'supersecret123' })
  @IsString()
  password!: string;
}

export class RefreshDto {
  @ApiProperty()
  @IsString()
  refreshToken!: string;
}
