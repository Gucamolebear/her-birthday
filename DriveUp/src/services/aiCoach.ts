import type { DrivingSession, HoursProgress, CoachingInsight } from '../types';
import { supabase } from './supabase';

const ANTHROPIC_KEY = process.env.EXPO_PUBLIC_ANTHROPIC_API_KEY;

export const AICoachService = {
  async generateInsight(
    session: DrivingSession,
    progress: HoursProgress,
    streakDays: number,
    stateName: string,
  ): Promise<CoachingInsight> {
    const prompt = buildPrompt(session, progress, streakDays, stateName);

    try {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': ANTHROPIC_KEY ?? '',
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: 'claude-haiku-4-5-20251001',
          max_tokens: 400,
          messages: [{ role: 'user', content: prompt }],
        }),
      });

      if (!response.ok) throw new Error('AI request failed');

      const data = await response.json();
      const text: string = data.content?.[0]?.text ?? '';
      return parseInsight(text, session.id, session.teenId);
    } catch {
      return generateFallbackInsight(session, progress, stateName);
    }
  },

  async saveInsight(insight: CoachingInsight): Promise<void> {
    await supabase.from('coaching_insights').insert({
      session_id: insight.sessionId,
      teen_id: insight.teenId,
      summary: insight.summary,
      highlights: insight.highlights,
      recommendations: insight.recommendations,
    });
  },
};

function buildPrompt(
  session: DrivingSession,
  progress: HoursProgress,
  streakDays: number,
  stateName: string,
): string {
  const hoursLeft = Math.max(0, progress.totalRequired - progress.totalCompleted).toFixed(1);
  const nightLeft = Math.max(0, progress.nightRequired - progress.nightCompleted).toFixed(1);
  const isNight = session.isNight ? 'yes' : 'no';
  const isHighway = session.isHighway ? 'yes' : 'no';
  const isRain = session.isRain ? 'yes' : 'no';

  return `You are a friendly, encouraging driving coach for a teen driver. Generate a brief, motivating coaching insight after their driving session.

SESSION DATA:
- Duration: ${session.durationMinutes.toFixed(0)} minutes
- Distance: ${session.distanceMiles.toFixed(1)} miles
- Night driving: ${isNight}
- Highway driving: ${isHighway}
- Rain/weather: ${isRain}

STATE PROGRESS (${stateName}):
- Total hours completed: ${progress.totalCompleted.toFixed(1)} of ${progress.totalRequired} required
- Hours remaining: ${hoursLeft}
- Night hours completed: ${progress.nightCompleted.toFixed(1)} of ${progress.nightRequired} required
- Night hours remaining: ${nightLeft}
- Current streak: ${streakDays} days

Respond in JSON with this exact format:
{
  "summary": "1-2 sentence encouraging summary of this session",
  "highlights": ["highlight 1", "highlight 2"],
  "recommendations": ["recommendation 1", "recommendation 2", "recommendation 3"]
}

Keep it short, positive, and specific. Use plain language a teen would appreciate. No jargon.`;
}

function parseInsight(text: string, sessionId: string, teenId: string): CoachingInsight {
  try {
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      return {
        id: generateId(),
        sessionId,
        teenId,
        summary: parsed.summary ?? '',
        highlights: parsed.highlights ?? [],
        recommendations: parsed.recommendations ?? [],
        generatedAt: new Date().toISOString(),
      };
    }
  } catch {
    // fall through to fallback
  }
  return generateFallbackInsight({ id: sessionId, teenId } as DrivingSession, { totalCompleted: 0, totalRequired: 50, nightCompleted: 0, nightRequired: 10, weatherCompleted: 0, weatherRequired: 0, sessionsCompleted: 0, sessionsRequired: 0 }, '');
}

function generateFallbackInsight(
  session: DrivingSession,
  progress: HoursProgress,
  stateName: string,
): CoachingInsight {
  const hoursLeft = Math.max(0, progress.totalRequired - progress.totalCompleted);
  const nightLeft = Math.max(0, progress.nightRequired - progress.nightCompleted);

  const highlights = [
    `Drove ${session.durationMinutes?.toFixed(0) ?? 0} minutes — great work!`,
    session.isHighway ? 'You got highway experience in this session.' : 'City/suburban practice adds important skills.',
  ];

  const recommendations: string[] = [];
  if (hoursLeft > 0) recommendations.push(`You have ${hoursLeft.toFixed(1)} hours left to reach your state requirement.`);
  if (nightLeft > 0) recommendations.push(`Try to schedule ${nightLeft.toFixed(1)} more hours of night driving.`);
  recommendations.push('Keep up the great work — consistency is key to becoming a confident driver.');

  return {
    id: generateId(),
    sessionId: session.id,
    teenId: session.teenId,
    summary: `Great session! You've been building solid driving experience${stateName ? ` toward your ${stateName} license` : ''}.`,
    highlights,
    recommendations,
    generatedAt: new Date().toISOString(),
  };
}

function generateId(): string {
  return Math.random().toString(36).substring(2) + Date.now().toString(36);
}
