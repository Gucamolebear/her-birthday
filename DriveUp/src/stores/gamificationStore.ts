import { create } from 'zustand';
import { supabase } from '../services/supabase';
import type { Achievement, Skill, WeeklyGoal, XPEvent } from '../types';
import { ACHIEVEMENTS, getLevelForXP, getXPToNextLevel } from '../data/achievements';

interface GamificationState {
  achievements: Achievement[];
  unlockedAchievements: Achievement[];
  skills: Skill[];
  weeklyGoal: WeeklyGoal | null;
  recentXPEvents: XPEvent[];
  totalXP: number;
  level: ReturnType<typeof getLevelForXP>;
  xpProgress: ReturnType<typeof getXPToNextLevel>;
  streakDays: number;
  isLoading: boolean;

  loadGamification: (teenId: string) => Promise<void>;
  awardXP: (teenId: string, amount: number, reason: string, category: XPEvent['category']) => Promise<void>;
  checkAchievements: (teenId: string) => Promise<Achievement[]>;
  updateSkill: (teenId: string, skillId: string, xpGained: number) => Promise<void>;
  updateStreak: (teenId: string) => Promise<void>;
}

const DEFAULT_SKILLS: Skill[] = [
  { id: 'parking', category: 'parking', name: 'Parking', description: 'General parking skills', level: 0, xpToNextLevel: 200, currentXP: 0 },
  { id: 'lane_changes', category: 'lane_changes', name: 'Lane Changes', description: 'Smooth lane transitions', level: 0, xpToNextLevel: 200, currentXP: 0 },
  { id: 'highway', category: 'highway', name: 'Highway Driving', description: 'High-speed road confidence', level: 0, xpToNextLevel: 300, currentXP: 0 },
  { id: 'defensive', category: 'defensive', name: 'Defensive Driving', description: 'Safe and aware driving', level: 0, xpToNextLevel: 300, currentXP: 0 },
  { id: 'night_driving', category: 'night_driving', name: 'Night Driving', description: 'Low-visibility navigation', level: 0, xpToNextLevel: 250, currentXP: 0 },
  { id: 'parallel_parking', category: 'parallel_parking', name: 'Parallel Parking', description: 'Tight space parking', level: 0, xpToNextLevel: 200, currentXP: 0 },
  { id: 'merging', category: 'merging', name: 'Merging', description: 'Smooth traffic merging', level: 0, xpToNextLevel: 200, currentXP: 0 },
  { id: 'emergency', category: 'emergency', name: 'Emergency Handling', description: 'Responding to hazards', level: 0, xpToNextLevel: 300, currentXP: 0 },
];

export const useGamificationStore = create<GamificationState>((set, get) => ({
  achievements: ACHIEVEMENTS,
  unlockedAchievements: [],
  skills: DEFAULT_SKILLS,
  weeklyGoal: null,
  recentXPEvents: [],
  totalXP: 0,
  level: getLevelForXP(0),
  xpProgress: getXPToNextLevel(0),
  streakDays: 0,
  isLoading: false,

  loadGamification: async (teenId) => {
    set({ isLoading: true });
    try {
      const [
        { data: profile },
        { data: teenAchievements },
        { data: teenSkills },
        { data: goal },
        { data: xpEvents },
      ] = await Promise.all([
        supabase.from('teen_profiles').select('*').eq('user_id', teenId).single(),
        supabase.from('teen_achievements').select('*').eq('teen_id', teenId),
        supabase.from('teen_skills').select('*').eq('teen_id', teenId),
        supabase.from('weekly_goals')
          .select('*')
          .eq('teen_id', teenId)
          .gte('week_start', getWeekStart())
          .single(),
        supabase.from('xp_events')
          .select('*')
          .eq('teen_id', teenId)
          .order('created_at', { ascending: false })
          .limit(20),
      ]);

      const totalXP = profile?.total_xp ?? 0;
      const streakDays = profile?.streak_days ?? 0;

      const unlockedIds = new Set((teenAchievements ?? []).map((a: Record<string, string>) => a.achievement_id));
      const unlocked = ACHIEVEMENTS.filter(a => unlockedIds.has(a.id)).map(a => ({
        ...a,
        unlockedAt: (teenAchievements ?? []).find((ta: Record<string, string>) => ta.achievement_id === a.id)?.unlocked_at,
      }));

      const skills = DEFAULT_SKILLS.map(skill => {
        const saved = (teenSkills ?? []).find((s: Record<string, string | number>) => s.skill_id === skill.id);
        return saved ? { ...skill, level: saved.level as number, currentXP: saved.current_xp as number } : skill;
      });

      set({
        totalXP,
        level: getLevelForXP(totalXP),
        xpProgress: getXPToNextLevel(totalXP),
        streakDays,
        unlockedAchievements: unlocked,
        skills,
        weeklyGoal: goal ? mapWeeklyGoal(goal) : null,
        recentXPEvents: (xpEvents ?? []).map(mapXPEvent),
      });
    } finally {
      set({ isLoading: false });
    }
  },

  awardXP: async (teenId, amount, reason, category) => {
    const { data, error } = await supabase.from('xp_events').insert({
      teen_id: teenId,
      amount,
      reason,
      category,
    }).select().single();

    if (error) throw error;

    await supabase.rpc('increment_xp', { p_teen_id: teenId, p_amount: amount });

    const { totalXP } = get();
    const newXP = totalXP + amount;
    set({
      totalXP: newXP,
      level: getLevelForXP(newXP),
      xpProgress: getXPToNextLevel(newXP),
      recentXPEvents: [mapXPEvent(data), ...get().recentXPEvents.slice(0, 19)],
    });
  },

  checkAchievements: async (teenId) => {
    const { unlockedAchievements } = get();
    const unlockedIds = new Set(unlockedAchievements.map(a => a.id));
    const newlyUnlocked: Achievement[] = [];

    const { data: stats } = await supabase.rpc('get_teen_stats', { p_teen_id: teenId });
    if (!stats) return [];

    for (const achievement of ACHIEVEMENTS) {
      if (unlockedIds.has(achievement.id)) continue;

      let unlocked = false;
      const { type, value, category } = achievement.requirement;

      switch (type) {
        case 'hours':
          unlocked = (stats.total_hours ?? 0) >= value;
          break;
        case 'sessions':
          unlocked = (stats.total_sessions ?? 0) >= value;
          break;
        case 'streak':
          unlocked = (stats.streak_days ?? 0) >= value;
          break;
        case 'distance':
          unlocked = (stats.total_distance ?? 0) >= value;
          break;
        case 'quiz_score':
          unlocked = (stats.quiz_attempts ?? 0) >= value;
          break;
      }

      if (unlocked) {
        await supabase.from('teen_achievements').insert({
          teen_id: teenId,
          achievement_id: achievement.id,
        });
        newlyUnlocked.push({ ...achievement, unlockedAt: new Date().toISOString() });
      }
    }

    if (newlyUnlocked.length > 0) {
      set(state => ({
        unlockedAchievements: [...state.unlockedAchievements, ...newlyUnlocked],
      }));
    }

    return newlyUnlocked;
  },

  updateSkill: async (teenId, skillId, xpGained) => {
    const { skills } = get();
    const skill = skills.find(s => s.id === skillId);
    if (!skill) return;

    const newXP = skill.currentXP + xpGained;
    const newLevel = newXP >= skill.xpToNextLevel ? skill.level + 1 : skill.level;
    const remainingXP = newXP >= skill.xpToNextLevel ? newXP - skill.xpToNextLevel : newXP;

    await supabase.from('teen_skills').upsert({
      teen_id: teenId,
      skill_id: skillId,
      level: Math.min(newLevel, 5),
      current_xp: remainingXP,
    });

    set({
      skills: skills.map(s =>
        s.id === skillId
          ? { ...s, level: Math.min(newLevel, 5), currentXP: remainingXP }
          : s,
      ),
    });
  },

  updateStreak: async (teenId) => {
    const { streakDays } = get();
    const { data: profile } = await supabase
      .from('teen_profiles')
      .select('last_active_date, streak_days')
      .eq('user_id', teenId)
      .single();

    if (!profile) return;

    const today = new Date().toISOString().split('T')[0];
    const lastActive = profile.last_active_date;
    const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];

    let newStreak = streakDays;
    if (lastActive === yesterday) {
      newStreak = profile.streak_days + 1;
    } else if (lastActive !== today) {
      newStreak = 1;
    }

    await supabase.from('teen_profiles').update({
      streak_days: newStreak,
      last_active_date: today,
    }).eq('user_id', teenId);

    set({ streakDays: newStreak });
  },
}));

function getWeekStart(): string {
  const d = new Date();
  d.setDate(d.getDate() - d.getDay());
  return d.toISOString().split('T')[0];
}

function mapWeeklyGoal(data: Record<string, unknown>): WeeklyGoal {
  return {
    id: data.id as string,
    teenId: data.teen_id as string,
    weekStart: data.week_start as string,
    targetHours: data.target_hours as number,
    completedHours: data.completed_hours as number,
    targetSessions: data.target_sessions as number,
    completedSessions: data.completed_sessions as number,
    targetQuizzes: data.target_quizzes as number,
    completedQuizzes: data.completed_quizzes as number,
    completed: data.completed as boolean,
    xpBonus: data.xp_bonus as number,
  };
}

function mapXPEvent(data: Record<string, unknown>): XPEvent {
  return {
    id: data.id as string,
    teenId: data.teen_id as string,
    amount: data.amount as number,
    reason: data.reason as string,
    category: data.category as XPEvent['category'],
    createdAt: data.created_at as string,
  };
}
