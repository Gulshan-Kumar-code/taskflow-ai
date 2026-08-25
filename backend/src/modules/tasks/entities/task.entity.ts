import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type TaskDocument = Task & Document;
export type TaskStatus =
  | 'pending'
  | 'categorized'
  | 'assigned'
  | 'in-progress'
  | 'completed'
  | 'escalated';
export type TaskCategory = 'bug' | 'feature' | 'support' | 'documentation' | 'other';
export type TaskPriority = 'low' | 'medium' | 'high' | 'critical';

@Schema({ timestamps: true })
export class Task {
  _id!: Types.ObjectId;

  @Prop({ required: true, trim: true, maxlength: 200 })
  title!: string;

  @Prop({ required: true, maxlength: 5000 })
  description!: string;

  @Prop({
    enum: ['pending', 'categorized', 'assigned', 'in-progress', 'completed', 'escalated'],
    default: 'pending',
    index: true,
  })
  status!: TaskStatus;

  @Prop({
    enum: ['bug', 'feature', 'support', 'documentation', 'other'],
    default: 'other',
    index: true,
  })
  category!: TaskCategory;

  @Prop({
    enum: ['low', 'medium', 'high', 'critical'],
    default: 'medium',
    index: true,
  })
  priority!: TaskPriority;

  @Prop({ type: [String], default: [], index: true })
  suggestedSkills!: string[];

  @Prop({ type: Types.ObjectId, ref: 'User', default: null, index: true })
  assignedTo!: Types.ObjectId | null;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  createdBy!: Types.ObjectId;

  @Prop({ default: '' })
  aiNotes!: string;

  @Prop({ default: 0, min: 0, max: 1 })
  aiConfidenceScore!: number;

  @Prop({ default: 0, min: 0, max: 100 })
  matchScore!: number;

  @Prop({ default: '' })
  matchReason!: string;

  @Prop({ type: Date, default: null })
  dueDate?: Date | null;

  @Prop({ type: Date, default: null })
  assignedAt?: Date | null;

  @Prop({ type: Date, default: null })
  completedAt?: Date | null;

  // Lightweight history of state changes for the UI
  @Prop({
    type: [
      {
        status: String,
        at: Date,
        by: { type: Types.ObjectId, ref: 'User', default: null },
        note: String,
      },
    ],
    default: [],
    _id: false,
  })
  history!: Array<{ status: TaskStatus; at: Date; by?: Types.ObjectId | null; note?: string }>;

  createdAt!: Date;
  updatedAt!: Date;
}

export const TaskSchema = SchemaFactory.createForClass(Task);
TaskSchema.index({ status: 1, priority: 1, createdAt: -1 });
TaskSchema.index({ assignedTo: 1, status: 1 });
