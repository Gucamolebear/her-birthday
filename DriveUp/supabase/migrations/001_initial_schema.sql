-- DriveUp Initial Database Schema
-- Run this in your Supabase SQL editor

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ─── Users ───────────────────────────────────────────────────────────────────

CREATE TABLE public.users (
  id UUID PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL CHECK (role IN ('teen', 'parent')),
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  avatar_url TEXT,
  state TEXT NOT NULL DEFAULT 'CA',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_users_email ON public.users(email);
CREATE INDEX idx_users_role ON public.users(role);

-- ─── Teen Profiles ────────────────────────────────────────────────────────────

CREATE TABLE public.teen_profiles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  permit_date DATE,
  target_license_date DATE,
  parent_ids UUID[] DEFAULT '{}',
  current_level INT NOT NULL DEFAULT 1,
  total_xp INT NOT NULL DEFAULT 0,
  streak_days INT NOT NULL DEFAULT 0,
  last_active_date DATE,
  subscription_tier TEXT NOT NULL DEFAULT 'free' CHECK (subscription_tier IN ('free', 'premium')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE UNIQUE INDEX idx_teen_profiles_user_id ON public.teen_profiles(user_id);

-- ─── Parent Profiles ──────────────────────────────────────────────────────────

CREATE TABLE public.parent_profiles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  teen_ids UUID[] DEFAULT '{}',
  notification_preferences JSONB DEFAULT '{"practiceReminders": true, "parentApprovals": true, "goalStreaks": true, "testPrepReminders": true, "milestoneAlerts": true}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE UNIQUE INDEX idx_parent_profiles_user_id ON public.parent_profiles(user_id);

-- ─── Linked Pairs ────────────────────────────────────────────────────────────

CREATE TABLE public.linked_pairs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  parent_id UUID REFERENCES public.users(id),
  teen_id UUID REFERENCES public.users(id),
  link_code TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'active')),
  linked_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '24 hours')
);

CREATE INDEX idx_linked_pairs_code ON public.linked_pairs(link_code);
CREATE INDEX idx_linked_pairs_parent ON public.linked_pairs(parent_id);
CREATE INDEX idx_linked_pairs_teen ON public.linked_pairs(teen_id);

-- ─── Driving Sessions ─────────────────────────────────────────────────────────

CREATE TABLE public.driving_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  teen_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ NOT NULL,
  duration_minutes DECIMAL(10, 2) NOT NULL,
  distance_miles DECIMAL(10, 2) NOT NULL DEFAULT 0,
  avg_speed_mph DECIMAL(10, 2) NOT NULL DEFAULT 0,
  max_speed_mph DECIMAL(10, 2) NOT NULL DEFAULT 0,
  drive_types TEXT[] DEFAULT '{}',
  is_night BOOLEAN DEFAULT FALSE,
  is_rain BOOLEAN DEFAULT FALSE,
  is_highway BOOLEAN DEFAULT FALSE,
  start_location JSONB,
  end_location JSONB,
  route_polyline TEXT,
  notes TEXT,
  supervisor_name TEXT,
  xp_earned INT DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending_approval'
    CHECK (status IN ('active', 'pending_review', 'pending_approval', 'approved', 'rejected')),
  auto_detected BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_sessions_teen_id ON public.driving_sessions(teen_id);
CREATE INDEX idx_sessions_status ON public.driving_sessions(status);
CREATE INDEX idx_sessions_start_time ON public.driving_sessions(start_time);

-- ─── Drive Approvals ─────────────────────────────────────────────────────────

CREATE TABLE public.drive_approvals (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  session_id UUID NOT NULL REFERENCES public.driving_sessions(id) ON DELETE CASCADE,
  teen_id UUID NOT NULL REFERENCES public.users(id),
  parent_id UUID NOT NULL REFERENCES public.users(id),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  parent_note TEXT,
  requested_at TIMESTAMPTZ DEFAULT NOW(),
  responded_at TIMESTAMPTZ
);

CREATE INDEX idx_approvals_session ON public.drive_approvals(session_id);
CREATE INDEX idx_approvals_parent ON public.drive_approvals(parent_id);

-- ─── Achievements ─────────────────────────────────────────────────────────────

CREATE TABLE public.teen_achievements (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  teen_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  achievement_id TEXT NOT NULL,
  unlocked_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE UNIQUE INDEX idx_teen_achievements_unique ON public.teen_achievements(teen_id, achievement_id);
CREATE INDEX idx_teen_achievements_teen ON public.teen_achievements(teen_id);

-- ─── Skills ───────────────────────────────────────────────────────────────────

CREATE TABLE public.teen_skills (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  teen_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  skill_id TEXT NOT NULL,
  level INT NOT NULL DEFAULT 0 CHECK (level BETWEEN 0 AND 5),
  current_xp INT NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE UNIQUE INDEX idx_teen_skills_unique ON public.teen_skills(teen_id, skill_id);

-- ─── XP Events ───────────────────────────────────────────────────────────────

CREATE TABLE public.xp_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  teen_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  amount INT NOT NULL,
  reason TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('driving', 'quiz', 'streak', 'achievement', 'bonus')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_xp_events_teen ON public.xp_events(teen_id);
CREATE INDEX idx_xp_events_created ON public.xp_events(created_at);

-- ─── Weekly Goals ────────────────────────────────────────────────────────────

CREATE TABLE public.weekly_goals (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  teen_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  week_start DATE NOT NULL,
  target_hours DECIMAL(10, 2) NOT NULL DEFAULT 2,
  completed_hours DECIMAL(10, 2) NOT NULL DEFAULT 0,
  target_sessions INT NOT NULL DEFAULT 3,
  completed_sessions INT NOT NULL DEFAULT 0,
  target_quizzes INT NOT NULL DEFAULT 2,
  completed_quizzes INT NOT NULL DEFAULT 0,
  completed BOOLEAN DEFAULT FALSE,
  xp_bonus INT DEFAULT 250,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE UNIQUE INDEX idx_weekly_goals_unique ON public.weekly_goals(teen_id, week_start);

-- ─── Quiz Sessions ────────────────────────────────────────────────────────────

CREATE TABLE public.quiz_sessions (
  id TEXT PRIMARY KEY,
  teen_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  question_ids TEXT[] NOT NULL,
  answers INT[],
  score INT NOT NULL DEFAULT 0,
  total_questions INT NOT NULL,
  is_mock_exam BOOLEAN DEFAULT FALSE,
  started_at TIMESTAMPTZ NOT NULL,
  completed_at TIMESTAMPTZ,
  xp_earned INT DEFAULT 0
);

CREATE INDEX idx_quiz_sessions_teen ON public.quiz_sessions(teen_id);

-- ─── State Requirements ───────────────────────────────────────────────────────

CREATE TABLE public.state_requirements (
  state_code TEXT PRIMARY KEY,
  state_name TEXT NOT NULL,
  total_hours_required DECIMAL(10, 2) NOT NULL DEFAULT 50,
  night_hours_required DECIMAL(10, 2) NOT NULL DEFAULT 10,
  weather_hours_required DECIMAL(10, 2) NOT NULL DEFAULT 0,
  minimum_sessions INT NOT NULL DEFAULT 0,
  permit_age_years DECIMAL(10, 2) NOT NULL DEFAULT 15.5,
  license_age_years DECIMAL(10, 2) NOT NULL DEFAULT 16,
  holding_period_months INT NOT NULL DEFAULT 6,
  supervisor_must_be_age INT NOT NULL DEFAULT 21,
  additional_notes TEXT[],
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── Subscriptions ───────────────────────────────────────────────────────────

CREATE TABLE public.subscriptions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  tier TEXT NOT NULL DEFAULT 'free' CHECK (tier IN ('free', 'premium')),
  stripe_customer_id TEXT,
  stripe_subscription_id TEXT UNIQUE,
  current_period_start TIMESTAMPTZ,
  current_period_end TIMESTAMPTZ,
  cancel_at_period_end BOOLEAN DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'canceled', 'past_due', 'trialing')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE UNIQUE INDEX idx_subscriptions_user ON public.subscriptions(user_id);
CREATE INDEX idx_subscriptions_stripe ON public.subscriptions(stripe_subscription_id);

-- ─── Push Tokens ─────────────────────────────────────────────────────────────

CREATE TABLE public.push_tokens (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  token TEXT NOT NULL,
  platform TEXT NOT NULL CHECK (platform IN ('ios', 'android', 'web')),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE UNIQUE INDEX idx_push_tokens_user ON public.push_tokens(user_id);

-- ─── Coaching Insights ────────────────────────────────────────────────────────

CREATE TABLE public.coaching_insights (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  session_id UUID REFERENCES public.driving_sessions(id),
  teen_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  summary TEXT NOT NULL,
  highlights TEXT[] DEFAULT '{}',
  recommendations TEXT[] DEFAULT '{}',
  generated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_coaching_insights_teen ON public.coaching_insights(teen_id);
CREATE INDEX idx_coaching_insights_session ON public.coaching_insights(session_id);

-- ─── RPC Functions ────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION increment_xp(p_teen_id UUID, p_amount INT)
RETURNS VOID AS $$
BEGIN
  UPDATE public.teen_profiles
  SET total_xp = total_xp + p_amount,
      updated_at = NOW()
  WHERE user_id = p_teen_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION get_teen_stats(p_teen_id UUID)
RETURNS JSONB AS $$
DECLARE
  v_stats JSONB;
BEGIN
  SELECT jsonb_build_object(
    'total_hours', COALESCE(SUM(duration_minutes) / 60.0, 0),
    'total_sessions', COUNT(*),
    'total_distance', COALESCE(SUM(distance_miles), 0),
    'night_hours', COALESCE(SUM(CASE WHEN is_night THEN duration_minutes ELSE 0 END) / 60.0, 0)
  )
  INTO v_stats
  FROM public.driving_sessions
  WHERE teen_id = p_teen_id AND status = 'approved';

  -- Add streak and quiz data
  SELECT v_stats || jsonb_build_object(
    'streak_days', COALESCE(streak_days, 0),
    'total_xp', COALESCE(total_xp, 0)
  )
  INTO v_stats
  FROM public.teen_profiles
  WHERE user_id = p_teen_id;

  SELECT v_stats || jsonb_build_object(
    'quiz_attempts', COUNT(*)
  )
  INTO v_stats
  FROM public.quiz_sessions
  WHERE teen_id = p_teen_id AND completed_at IS NOT NULL;

  RETURN COALESCE(v_stats, '{}'::JSONB);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ─── Row Level Security ───────────────────────────────────────────────────────

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teen_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.parent_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.linked_pairs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.driving_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.drive_approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teen_achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teen_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.xp_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.weekly_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.push_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coaching_insights ENABLE ROW LEVEL SECURITY;

-- Users: see own profile
CREATE POLICY "users_own" ON public.users
  FOR ALL USING (auth.uid() = id);

-- Teen profiles: own access + linked parents
CREATE POLICY "teen_profiles_own" ON public.teen_profiles
  FOR ALL USING (auth.uid() = user_id);

-- Parent can read teen profiles they're linked to
CREATE POLICY "teen_profiles_parent_read" ON public.teen_profiles
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.linked_pairs
      WHERE parent_id = auth.uid()
      AND teen_id = teen_profiles.user_id
      AND status = 'active'
    )
  );

-- Parent profiles: own access
CREATE POLICY "parent_profiles_own" ON public.parent_profiles
  FOR ALL USING (auth.uid() = user_id);

-- Driving sessions: teen owns their own, parents can view linked teens
CREATE POLICY "sessions_own" ON public.driving_sessions
  FOR ALL USING (auth.uid() = teen_id);

CREATE POLICY "sessions_parent_read" ON public.driving_sessions
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.linked_pairs
      WHERE parent_id = auth.uid()
      AND teen_id = driving_sessions.teen_id
      AND status = 'active'
    )
  );

CREATE POLICY "sessions_parent_update" ON public.driving_sessions
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.linked_pairs
      WHERE parent_id = auth.uid()
      AND teen_id = driving_sessions.teen_id
      AND status = 'active'
    )
  );

-- Achievements: own access
CREATE POLICY "achievements_own" ON public.teen_achievements
  FOR ALL USING (auth.uid() = teen_id);

-- XP Events
CREATE POLICY "xp_events_own" ON public.xp_events
  FOR ALL USING (auth.uid() = teen_id);

-- Weekly Goals
CREATE POLICY "weekly_goals_own" ON public.weekly_goals
  FOR ALL USING (auth.uid() = teen_id);

-- Quiz Sessions
CREATE POLICY "quiz_sessions_own" ON public.quiz_sessions
  FOR ALL USING (auth.uid() = teen_id);

-- Subscriptions
CREATE POLICY "subscriptions_own" ON public.subscriptions
  FOR ALL USING (auth.uid() = user_id);

-- Push Tokens
CREATE POLICY "push_tokens_own" ON public.push_tokens
  FOR ALL USING (auth.uid() = user_id);

-- Coaching Insights
CREATE POLICY "insights_own" ON public.coaching_insights
  FOR ALL USING (auth.uid() = teen_id);

CREATE POLICY "insights_parent_read" ON public.coaching_insights
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.linked_pairs
      WHERE parent_id = auth.uid()
      AND teen_id = coaching_insights.teen_id
      AND status = 'active'
    )
  );

-- State requirements: readable by all authenticated users
CREATE POLICY "state_requirements_read" ON public.state_requirements
  FOR SELECT USING (auth.role() = 'authenticated');
