import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import * as bcrypt from 'bcryptjs';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { User, UserDocument } from './entities/user.entity';
import { RegisterDto } from './dto/auth.dto';
import { UpdateUserDto } from './dto/update-user.dto';

export interface JwtPayload {
  sub: string;
  email: string;
  role: string;
}

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
  ) {}

  // ---- Registration ----
  async register(dto: RegisterDto) {
    const existing = await this.userModel.findOne({ email: dto.email.toLowerCase() });
    if (existing) throw new ConflictException('Email already registered');

    const passwordHash = await bcrypt.hash(dto.password, 12);
    const user = await this.userModel.create({
      name: dto.name,
      email: dto.email.toLowerCase(),
      password: passwordHash,
      role: dto.role ?? 'moderator',
      skills: dto.skills ?? [],
    });

    return this.issueTokens(user);
  }

  // ---- Login ----
  async login(email: string, password: string) {
    const user = await this.userModel.findOne({ email: email.toLowerCase() });
    if (!user || !user.isActive) throw new UnauthorizedException('Invalid credentials');

    const ok = await bcrypt.compare(password, user.password);
    if (!ok) throw new UnauthorizedException('Invalid credentials');

    user.lastLoginAt = new Date();
    await user.save();
    return this.issueTokens(user);
  }

  // ---- Refresh ----
  async refresh(refreshToken: string) {
    try {
      const payload = this.jwtService.verify<JwtPayload>(refreshToken, {
        secret: this.config.get<string>('JWT_REFRESH_SECRET'),
      });
      const user = await this.userModel.findById(payload.sub);
      if (!user || !user.refreshTokenHash) throw new UnauthorizedException();

      const valid = await bcrypt.compare(refreshToken, user.refreshTokenHash);
      if (!valid) throw new UnauthorizedException();

      return this.issueTokens(user);
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  // ---- Logout ----
  async logout(userId: string) {
    await this.userModel.updateOne(
      { _id: userId },
      { $unset: { refreshTokenHash: 1 } },
    );
    return { success: true };
  }

  // ---- Profile ----
  async getProfile(userId: string) {
    const user = await this.userModel.findById(userId);
    if (!user) throw new NotFoundException('User not found');
    return user.toJSON();
  }

  // ---- CRUD ----
  async findAll(filter: { role?: string; skill?: string; isActive?: boolean } = {}) {
    const query: any = {};
    if (filter.role) query.role = filter.role;
    if (filter.isActive !== undefined) query.isActive = filter.isActive;
    if (filter.skill) query.skills = filter.skill;
    return this.userModel.find(query).sort({ name: 1 }).exec();
  }

  async findById(id: string) {
    if (!Types.ObjectId.isValid(id)) throw new BadRequestException('Invalid user id');
    const user = await this.userModel.findById(id);
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async findModerators() {
    return this.userModel
      .find({ role: 'moderator', isActive: true })
      .sort({ taskLoad: 1, name: 1 })
      .exec();
  }

  async update(id: string, dto: UpdateUserDto) {
    if (dto.skills) {
      // Normalize & dedupe skills
      dto.skills = Array.from(new Set(dto.skills.map((s) => s.toLowerCase().trim())));
    }
    const user = await this.userModel.findByIdAndUpdate(id, dto, { new: true });
    if (!user) throw new NotFoundException('User not found');
    return user.toJSON();
  }

  async remove(id: string) {
    const res = await this.userModel.findByIdAndDelete(id);
    if (!res) throw new NotFoundException('User not found');
    return { success: true };
  }

  // ---- Internal helpers ----
  async incrementTaskLoad(userId: string, by = 1) {
    await this.userModel.updateOne(
      { _id: userId, $expr: { $lt: ['$taskLoad', 5] } },
      { $inc: { taskLoad: by } },
    );
  }

  async decrementTaskLoad(userId: string, by = 1) {
    await this.userModel.updateOne(
      { _id: userId, taskLoad: { $gt: 0 } },
      { $inc: { taskLoad: -by } },
    );
  }

  // ---- Token helpers ----
  private async issueTokens(user: UserDocument) {
    const payload: JwtPayload = {
      sub: user._id.toString(),
      email: user.email,
      role: user.role,
    };

    const accessToken = this.jwtService.sign(payload, {
      secret: this.config.get<string>('JWT_SECRET'),
      expiresIn: this.config.get<string>('JWT_EXPIRES_IN') || '15m',
    });

    const refreshToken = this.jwtService.sign(payload, {
      secret: this.config.get<string>('JWT_REFRESH_SECRET'),
      expiresIn: this.config.get<string>('JWT_REFRESH_EXPIRES_IN') || '7d',
    });

    const hash = await bcrypt.hash(refreshToken, 10);
    await this.userModel.updateOne({ _id: user._id }, { $set: { refreshTokenHash: hash } });

    return {
      user: user.toJSON(),
      accessToken,
      refreshToken,
    };
  }
}
