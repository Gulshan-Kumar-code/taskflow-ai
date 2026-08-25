/**
 * Gemini prompts — the core IP of this system.
 * These are sent to Google Gemini 2.x for task analysis.
 * They are designed for structured JSON output and high signal.
 */

export const CATEGORIZE_TASK_PROMPT = `You are an AI task routing agent for a project management platform.

Analyze the following task and return a JSON object with:
1. category: one of ["bug", "feature", "support", "documentation", "other"]
2. priority: one of ["low", "medium", "high", "critical"] based on urgency cues
3. suggestedSkills: array of 2-4 technical/domain skills required (e.g., ["react", "nodejs", "api-design"])
4. aiNotes: a 2-3 sentence helpful summary for the moderator handling this task
5. confidenceScore: a number between 0 and 1 indicating how confident you are in this analysis

Task Title: {{title}}
Task Description: {{description}}

Return ONLY valid JSON. No markdown, no extra text.
Example output:
{
  "category": "bug",
  "priority": "high",
  "suggestedSkills": ["javascript", "debugging", "react"],
  "aiNotes": "This appears to be a critical login flow bug affecting mobile users. Check the JWT token expiration logic and the useAuth hook.",
  "confidenceScore": 0.92
}`;

export const EXPLAIN_MATCH_PROMPT = `You are a project coordinator explaining why a specific moderator was assigned to a task.

Task Category: {{category}}
Required Skills: {{suggestedSkills}}
Moderator Name: {{modName}}
Moderator Skills: {{modSkills}}

Generate a short, human-friendly explanation (1-2 sentences) for why this moderator is the best fit.
Be specific about their matching skills.
Example: "Alex is assigned because they have 4+ years of React experience and have resolved 12 similar bug reports in the last month."`;
