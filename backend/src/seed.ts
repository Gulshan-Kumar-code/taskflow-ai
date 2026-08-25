/**
 * Seed script — run with `npm run seed`.
 * Creates 1 admin + 5 moderators with diverse skills, and 3 sample tasks.
 */
import 'dotenv/config';
import mongoose from 'mongoose';
import * as bcrypt from 'bcryptjs';

const MONG_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/taskflow';

const UserSchema = new mongoose.Schema(
  {
    name: String,
    email: { type: String, unique: true, lowercase: true },
    password: String,
    role: { type: String, enum: ['admin', 'moderator', 'viewer'] },
    skills: [String],
    isActive: { type: Boolean, default: true },
    taskLoad: { type: Number, default: 0 },
  },
  { timestamps: true },
);

const TaskSchema = new mongoose.Schema(
  {
    title: String,
    description: String,
    status: String,
    category: String,
    priority: String,
    suggestedSkills: [String],
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    aiNotes: String,
    aiConfidenceScore: Number,
    matchScore: Number,
    history: Array,
  },
  { timestamps: true },
);

import { ensureMongoRunning } from './memory-db';

async function run() {
  console.log('🌱 Seeding...');
  await ensureMongoRunning();
  await mongoose.connect(MONG_URI);
  const User = mongoose.model('User', UserSchema);
  const Task = mongoose.model('Task', TaskSchema);

  await User.deleteMany({});
  await Task.deleteMany({});

  const hash = await bcrypt.hash('password123', 12);

  const [admin, sarah, alex, maya, jordan, riley] = await User.create([
    { name: 'Admin User', email: 'admin@taskflow.dev', password: hash, role: 'admin', skills: ['leadership', 'ops'] },
    { name: 'Sarah Chen', email: 'sarah@taskflow.dev', password: hash, role: 'moderator', skills: ['react', 'javascript', 'ui', 'css'] },
    { name: 'Alex Park', email: 'alex@taskflow.dev', password: hash, role: 'moderator', skills: ['nodejs', 'mongodb', 'authentication', 'api'] },
    { name: 'Maya Singh', email: 'maya@taskflow.dev', password: hash, role: 'moderator', skills: ['documentation', 'technical-writing', 'api'] },
    { name: 'Jordan Lee', email: 'jordan@taskflow.dev', password: hash, role: 'moderator', skills: ['debugging', 'react', 'testing', 'javascript'] },
    { name: 'Riley Kim', email: 'riley@taskflow.dev', password: hash, role: 'moderator', skills: ['docker', 'nodejs', 'mongodb', 'devops'] },
  ]);

  const tasks = [
    {
      title: 'Login button broken on iOS Safari',
      description: 'Users on iOS Safari report the login button does nothing when tapped. Reproduces 100% of the time. Started after the v2.1 release.',
      status: 'pending',
      category: 'bug',
      priority: 'high',
      suggestedSkills: ['react', 'debugging', 'mobile'],
      createdBy: admin._id,
      aiNotes: 'Looks like a touch event handler issue specific to iOS Safari. Check pointer events on the Button component and test with the React DevTools profiler.',
      aiConfidenceScore: 0.9,
      history: [{ status: 'pending', at: new Date(), note: 'Seeded' }],
    },
    {
      title: 'Add dark mode toggle to settings page',
      description: 'Feature request from design team: users want a dark mode toggle in /settings. Should persist across sessions and respect system preference on first visit.',
      status: 'pending',
      category: 'feature',
      priority: 'medium',
      suggestedSkills: ['react', 'ui', 'css'],
      createdBy: admin._id,
      aiNotes: 'Implement using CSS custom properties + a React context. Persist to localStorage. Use the prefers-color-scheme media query for first-visit detection.',
      aiConfidenceScore: 0.85,
      history: [{ status: 'pending', at: new Date(), note: 'Seeded' }],
    },
    {
      title: 'Update onboarding docs for new JWT flow',
      description: 'We recently switched from session cookies to JWT. The /docs/onboarding page still references the old flow. Please update the code samples and diagrams.',
      status: 'pending',
      category: 'documentation',
      priority: 'low',
      suggestedSkills: ['documentation', 'authentication', 'api'],
      createdBy: admin._id,
      aiNotes: 'Audit all code samples in the onboarding page. Replace cookie-based examples with JWT Bearer token examples. Update the sequence diagram to show the token refresh flow.',
      aiConfidenceScore: 0.88,
      history: [{ status: 'pending', at: new Date(), note: 'Seeded' }],
    },
  ];

  await Task.create(tasks);

  console.log('✅ Seeded:');
  console.log(`   Admin:    admin@taskflow.dev / password123`);
  console.log(`   Moderator: sarah@taskflow.dev / password123`);
  console.log(`   ...and 4 more moderators with different skill sets.`);
  console.log(`   ${tasks.length} sample tasks created.`);

  await mongoose.disconnect();
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
