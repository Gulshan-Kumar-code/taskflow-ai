import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenerativeAI, GenerativeModel } from '@google/generative-ai';
import { CATEGORIZE_TASK_PROMPT, EXPLAIN_MATCH_PROMPT } from './prompts';

export interface AiCategorizationResult {
  category: 'bug' | 'feature' | 'support' | 'documentation' | 'other';
  priority: 'low' | 'medium' | 'high' | 'critical';
  suggestedSkills: string[];
  aiNotes: string;
  confidenceScore: number;
}

@Injectable()
export class AiService implements OnModuleInit {
  private readonly logger = new Logger(AiService.name);
  private client: GoogleGenerativeAI | null = null;
  private model!: GenerativeModel;
  private readonly modelName: string;

  constructor(private readonly config: ConfigService) {
    this.modelName = this.config.get<string>('GEMINI_MODEL') || 'gemini-2.0-flash-exp';
  }

  onModuleInit() {
    const apiKey = this.config.get<string>('GEMINI_API_KEY');
    if (!apiKey) {
      this.logger.warn(
        'GEMINI_API_KEY not set — AI features will use a deterministic mock fallback.',
      );
      return;
    }
    this.client = new GoogleGenerativeAI(apiKey);
    this.model = this.client.getGenerativeModel({
      model: this.modelName,
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.2,
        topP: 0.8,
        maxOutputTokens: 1024,
      },
    });
    this.logger.log(`Gemini ready (model=${this.modelName})`);
  }

  /**
   * Categorize a task. Uses Gemini if API key is configured, otherwise
   * falls back to a deterministic mock so the rest of the system works locally.
   */
  async categorize(title: string, description: string): Promise<AiCategorizationResult> {
    if (!this.client) {
      return this.mockCategorize(title, description);
    }

    const prompt = CATEGORIZE_TASK_PROMPT
      .replace('{{title}}', title)
      .replace('{{description}}', description);

    try {
      const result = await this.model.generateContent(prompt);
      const text = result.response.text();
      const parsed = JSON.parse(text) as AiCategorizationResult;
      return this.normalize(parsed);
    } catch (err) {
      this.logger.error(`Gemini categorize failed, falling back to mock: ${(err as Error).message}`);
      return this.mockCategorize(title, description);
    }
  }

  async explainMatch(params: {
    category: string;
    suggestedSkills: string[];
    modName: string;
    modSkills: string[];
  }): Promise<string> {
    if (!this.client) {
      const overlap = params.suggestedSkills.filter((s) =>
        params.modSkills.includes(s),
      );
      return `${params.modName} is a strong match — they cover ${overlap.length}/${params.suggestedSkills.length} required skills (${overlap.join(', ') || 'general ' + params.category}).`;
    }

    const prompt = EXPLAIN_MATCH_PROMPT
      .replace('{{category}}', params.category)
      .replace('{{suggestedSkills}}', params.suggestedSkills.join(', '))
      .replace('{{modName}}', params.modName)
      .replace('{{modSkills}}', params.modSkills.join(', '));

    try {
      const result = await this.model.generateContent(prompt);
      return result.response.text().trim();
    } catch (err) {
      this.logger.error(`explainMatch failed: ${(err as Error).message}`);
      return `${params.modName} is the best match for this ${params.category} task.`;
    }
  }

  private normalize(raw: any): AiCategorizationResult {
    const validCategories = ['bug', 'feature', 'support', 'documentation', 'other'];
    const validPriorities = ['low', 'medium', 'high', 'critical'];

    return {
      category: validCategories.includes(raw.category) ? raw.category : 'other',
      priority: validPriorities.includes(raw.priority) ? raw.priority : 'medium',
      suggestedSkills: Array.isArray(raw.suggestedSkills)
        ? raw.suggestedSkills.map((s: string) => s.toLowerCase().trim()).filter(Boolean).slice(0, 5)
        : [],
      aiNotes: typeof raw.aiNotes === 'string' ? raw.aiNotes.slice(0, 1000) : '',
      confidenceScore:
        typeof raw.confidenceScore === 'number'
          ? Math.max(0, Math.min(1, raw.confidenceScore))
          : 0.5,
    };
  }

  private mockCategorize(title: string, description: string): AiCategorizationResult {
    const text = `${title} ${description}`.toLowerCase();
    const bugSignals = ['bug', 'fix', 'error', 'crash', 'broken', 'fails', 'issue', 'not working'];
    const featureSignals = ['add', 'feature', 'new', 'implement', 'support for', 'allow'];
    const supportSignals = ['help', 'how to', 'question', 'support', 'assistance', 'guidance'];
    const docSignals = ['document', 'docs', 'readme', 'tutorial', 'guide', 'example'];

    const score = (signals: string[]) => signals.reduce((acc, s) => acc + (text.includes(s) ? 1 : 0), 0);

    const scores = {
      bug: score(bugSignals),
      feature: score(featureSignals),
      support: score(supportSignals),
      documentation: score(docSignals),
      other: 0,
    };

    const category = (Object.entries(scores).sort((a, b) => b[1] - a[1])[0][0] ||
      'other') as AiCategorizationResult['category'];

    const priority: AiCategorizationResult['priority'] = text.match(/urgent|critical|asap|down|outage|prod/)
      ? 'critical'
      : text.match(/important|broken|blocker|high priority/)
      ? 'high'
      : text.match(/when you can|nice to have|low priority/)
      ? 'low'
      : 'medium';

    const suggestedSkills: string[] = [];
    const skillMap: Record<string, string[]> = {
      react: ['react', 'jsx', 'component', 'hook'],
      nodejs: ['node', 'express', 'api', 'server'],
      mongodb: ['mongo', 'database', 'schema', 'query'],
      authentication: ['login', 'auth', 'jwt', 'session', 'password'],
      ui: ['ui', 'css', 'style', 'design', 'layout'],
      testing: ['test', 'jest', 'unit', 'e2e'],
      docker: ['docker', 'container', 'compose'],
      api: ['api', 'rest', 'graphql', 'endpoint'],
      debugging: ['debug', 'trace', 'log', 'stack'],
    };
    for (const [skill, signals] of Object.entries(skillMap)) {
      if (signals.some((s) => text.includes(s))) suggestedSkills.push(skill);
    }
    if (suggestedSkills.length === 0) suggestedSkills.push('general');

    return {
      category,
      priority,
      suggestedSkills: suggestedSkills.slice(0, 4),
      aiNotes: `[Mock AI] Categorized as ${category} (${priority}) based on keyword analysis. Provide a real GEMINI_API_KEY to enable LLM-powered analysis.`,
      confidenceScore: 0.6,
    };
  }
}
