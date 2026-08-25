import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { UsersService } from '../users/users.service';
import { AiService } from '../ai/ai.service';
import { UserDocument } from '../users/entities/user.entity';

export interface MatchScore {
  user: UserDocument;
  /** Raw skill overlap (0..1) */
  skillOverlap: number;
  /** Final weighted match (0..100) */
  score: number;
  matchedSkills: string[];
  missingSkills: string[];
  /** LLM-generated explanation */
  reason: string;
}

@Injectable()
export class MatchingService {
  private readonly logger = new Logger(MatchingService.name);
  private readonly threshold: number;

  constructor(
    private readonly users: UsersService,
    private readonly ai: AiService,
    config: ConfigService,
  ) {
    this.threshold = Number(config.get<string>('MATCH_THRESHOLD') ?? '70');
  }

  /**
   * Find the best moderator for a task.
   * Scoring:
   *   raw   = |A ∩ B| / |A ∪ B|   (Jaccard similarity on skill sets)
   *   load  = max(0.2, 1 - taskLoad / 5)
   *   score = raw * 100 * load
   *
   * Returns sorted matches, best first.
   */
  async findBestModerators(
    suggestedSkills: string[],
    category: string,
  ): Promise<MatchScore[]> {
    const moderators = await this.users.findModerators();
    if (moderators.length === 0) return [];

    const required = new Set(suggestedSkills.map((s) => s.toLowerCase()));
    const ranked: MatchScore[] = [];

    for (const mod of moderators) {
      const modSkills = new Set(mod.skills.map((s) => s.toLowerCase()));
      const intersection = [...required].filter((s) => modSkills.has(s));
      const union = new Set([...required, ...modSkills]);

      const overlap = union.size === 0 ? 0 : intersection.length / union.size;
      const loadFactor = Math.max(0.2, 1 - mod.taskLoad / 5);
      const score = overlap * 100 * loadFactor;

      const missingSkills = [...required].filter((s) => !modSkills.has(s));

      ranked.push({
        user: mod,
        skillOverlap: overlap,
        score: Math.round(score * 10) / 10,
        matchedSkills: intersection,
        missingSkills,
        reason: '', // filled in async
      });
    }

    ranked.sort((a, b) => b.score - a.score);

    // Generate AI explanations for the top 3 (best UX vs. cost tradeoff)
    const top3 = ranked.slice(0, 3);
    await Promise.all(
      top3.map(async (m) => {
        try {
          m.reason = await this.ai.explainMatch({
            category,
            suggestedSkills: [...required],
            modName: m.user.name,
            modSkills: m.user.skills,
          });
        } catch (err) {
          m.reason = `${m.user.name} matches ${m.matchedSkills.length}/${required.size} required skills.`;
        }
      }),
    );

    return ranked;
  }

  /**
   * Auto-assign: returns the best moderator if score >= threshold, otherwise null.
   */
  async pickBestMatch(
    suggestedSkills: string[],
    category: string,
  ): Promise<MatchScore | null> {
    const ranked = await this.findBestModerators(suggestedSkills, category);
    if (ranked.length === 0) return null;
    const best = ranked[0];
    if (best.score >= this.threshold) return best;
    this.logger.log(
      `No moderator above ${this.threshold}% threshold — best was ${best.user.name} (${best.score}%)`,
    );
    return null;
  }

  get thresholdPercent(): number {
    return this.threshold;
  }
}
