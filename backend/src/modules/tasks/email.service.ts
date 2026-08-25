import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import { TaskDocument } from './entities/task.entity';
import { UserDocument } from '../users/entities/user.entity';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private transporter: nodemailer.Transporter | null = null;

  constructor(private readonly config: ConfigService) {
    const host = this.config.get<string>('SMTP_HOST');
    const user = this.config.get<string>('SMTP_USER');
    const pass = this.config.get<string>('SMTP_PASS');

    if (host && user && pass) {
      this.transporter = nodemailer.createTransport({
        host,
        port: Number(this.config.get<string>('SMTP_PORT') || '587'),
        secure: false,
        auth: { user, pass },
      });
      this.logger.log(`SMTP configured (${host})`);
    } else {
      this.logger.warn('SMTP not configured — emails will be logged only.');
    }
  }

  async sendTaskAssignment(task: TaskDocument, mod: UserDocument) {
    const subject = `[TaskFlow] ${task.priority.toUpperCase()} — ${task.title}`;
    const html = this.renderAssignmentEmail(task, mod);
    return this.send(mod.email, subject, html);
  }

  async sendEscalation(task: TaskDocument, adminEmail: string) {
    const subject = `[TaskFlow] ESCALATION — ${task.title}`;
    const html = `
      <h2>Task escalated to admin</h2>
      <p><strong>${task.title}</strong></p>
      <p>${task.description}</p>
      <p>No moderator matched at the required threshold. AI suggested skills: ${task.suggestedSkills.join(', ')}</p>
      <p><a href="${this.config.get('CLIENT_URL')}/tasks/${task._id}">Review task</a></p>
    `;
    return this.send(adminEmail, subject, html);
  }

  private async send(to: string, subject: string, html: string) {
    if (!this.transporter) {
      this.logger.log(`[email-mock] to=${to} subject=${subject}`);
      return { mocked: true };
    }
    try {
      await this.transporter.sendMail({
        from: this.config.get<string>('SMTP_FROM') || 'TaskFlow <noreply@taskflow.ai>',
        to,
        subject,
        html,
      });
      return { sent: true };
    } catch (err) {
      this.logger.error(`Email send failed: ${(err as Error).message}`);
      return { error: true };
    }
  }

  private renderAssignmentEmail(task: TaskDocument, mod: UserDocument): string {
    return `
      <div style="font-family: -apple-system, system-ui, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; background: #fafafa;">
        <h2 style="color: #1a1a1a;">📋 You've been assigned a task</h2>
        <div style="background: white; border: 1px solid #e5e5e5; border-radius: 8px; padding: 20px; margin: 16px 0;">
          <p style="margin: 0 0 8px;"><strong style="font-size: 18px;">${task.title}</strong></p>
          <p style="color: #666; margin: 0 0 16px;">${task.description}</p>
          <p>
            <span style="background: ${this.priorityColor(task.priority)}; color: white; padding: 4px 10px; border-radius: 4px; font-size: 12px; text-transform: uppercase;">${task.priority}</span>
            <span style="background: #e0e7ff; color: #4338ca; padding: 4px 10px; border-radius: 4px; font-size: 12px; margin-left: 6px;">${task.category}</span>
          </p>
        </div>
        <div style="background: #fef3c7; border: 1px solid #fbbf24; border-radius: 8px; padding: 16px; margin: 16px 0;">
          <p style="margin: 0 0 4px;"><strong>⭐ AI Notes</strong></p>
          <p style="margin: 0; color: #78350f;">${task.aiNotes || 'No notes generated.'}</p>
        </div>
        ${
          task.matchReason
            ? `<div style="background: #ecfdf5; border: 1px solid #6ee7b7; border-radius: 8px; padding: 16px; margin: 16px 0;">
                <p style="margin: 0 0 4px;"><strong>🎯 Why you?</strong></p>
                <p style="margin: 0; color: #065f46;">${task.matchReason}</p>
                <p style="margin: 8px 0 0; font-size: 12px; color: #047857;">Match score: ${task.matchScore}%</p>
              </div>`
            : ''
        }
        <p style="text-align: center; margin-top: 24px;">
          <a href="${this.config.get('CLIENT_URL')}/tasks/${task._id}" style="background: #4f46e5; color: white; padding: 12px 24px; border-radius: 6px; text-decoration: none;">Open Task</a>
        </p>
        <p style="font-size: 12px; color: #999; text-align: center; margin-top: 24px;">TaskFlow AI — Smart Task Routing</p>
      </div>
    `;
  }

  private priorityColor(p: string): string {
    return p === 'critical' ? '#dc2626' : p === 'high' ? '#ea580c' : p === 'medium' ? '#ca8a04' : '#16a34a';
  }
}
