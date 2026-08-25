import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type UserDocument = User & Document;

@Schema({ timestamps: true })
export class User {
  _id!: Types.ObjectId;

  @Prop({ required: true, trim: true })
  name!: string;

  @Prop({ required: true, unique: true, lowercase: true, trim: true, index: true })
  email!: string;

  @Prop({ required: true })
  password!: string;

  @Prop({
    enum: ['admin', 'moderator', 'viewer'],
    default: 'moderator',
    index: true,
  })
  role!: 'admin' | 'moderator' | 'viewer';

  @Prop({ type: [String], default: [] })
  skills!: string[];

  @Prop({ default: true, index: true })
  isActive!: boolean;

  @Prop({ default: 0, min: 0, max: 5 })
  taskLoad!: number;

  @Prop()
  refreshTokenHash?: string;

  @Prop()
  lastLoginAt?: Date;

  createdAt!: Date;
  updatedAt!: Date;
}

export const UserSchema = SchemaFactory.createForClass(User);

// Hide sensitive fields in JSON output
UserSchema.set('toJSON', {
  virtuals: true,
  transform: (_doc, ret: any) => {
    if ('password' in ret) delete ret.password;
    if ('refreshTokenHash' in ret) delete ret.refreshTokenHash;
    if ('__v' in ret) delete ret.__v;
    return ret;
  },
});
