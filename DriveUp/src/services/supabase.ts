import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';

const supabaseUrl = Constants.expoConfig?.extra?.supabaseUrl ?? process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const supabaseAnonKey = Constants.expoConfig?.extra?.supabaseAnonKey ?? process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

export const db = {
  users: () => supabase.from('users'),
  teenProfiles: () => supabase.from('teen_profiles'),
  parentProfiles: () => supabase.from('parent_profiles'),
  linkedPairs: () => supabase.from('linked_pairs'),
  drivingSessions: () => supabase.from('driving_sessions'),
  driveApprovals: () => supabase.from('drive_approvals'),
  achievements: () => supabase.from('achievements'),
  teenAchievements: () => supabase.from('teen_achievements'),
  skills: () => supabase.from('skills'),
  teenSkills: () => supabase.from('teen_skills'),
  xpEvents: () => supabase.from('xp_events'),
  weeklyGoals: () => supabase.from('weekly_goals'),
  quizQuestions: () => supabase.from('quiz_questions'),
  quizSessions: () => supabase.from('quiz_sessions'),
  quizStats: () => supabase.from('quiz_stats'),
  stateRequirements: () => supabase.from('state_requirements'),
  subscriptions: () => supabase.from('subscriptions'),
  notifications: () => supabase.from('notifications'),
  coachingInsights: () => supabase.from('coaching_insights'),
};
