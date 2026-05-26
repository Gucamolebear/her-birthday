import { create } from 'zustand';
import { supabase } from '../services/supabase';
import type { User, TeenProfile, ParentProfile } from '../types';

interface AuthState {
  user: User | null;
  teenProfile: TeenProfile | null;
  parentProfile: ParentProfile | null;
  isLoading: boolean;
  isAuthenticated: boolean;

  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, firstName: string, lastName: string, role: 'teen' | 'parent', state: string) => Promise<void>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  loadUser: () => Promise<void>;
  updateProfile: (updates: Partial<User>) => Promise<void>;
  linkParentTeen: (code: string) => Promise<void>;
  generateLinkCode: () => Promise<string>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  teenProfile: null,
  parentProfile: null,
  isLoading: false,
  isAuthenticated: false,

  signIn: async (email, password) => {
    set({ isLoading: true });
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      await get().loadUser();
    } finally {
      set({ isLoading: false });
    }
  },

  signUp: async (email, password, firstName, lastName, role, state) => {
    set({ isLoading: true });
    try {
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { firstName, lastName, role, state },
        },
      });
      if (authError) throw authError;
      if (!authData.user) throw new Error('Sign up failed');

      const { error: userError } = await supabase.from('users').insert({
        id: authData.user.id,
        email,
        role,
        first_name: firstName,
        last_name: lastName,
        state,
      });
      if (userError) throw userError;

      if (role === 'teen') {
        await supabase.from('teen_profiles').insert({
          user_id: authData.user.id,
          current_level: 1,
          total_xp: 0,
          streak_days: 0,
          subscription_tier: 'free',
        });
      } else {
        await supabase.from('parent_profiles').insert({
          user_id: authData.user.id,
          notification_preferences: {
            practiceReminders: true,
            parentApprovals: true,
            goalStreaks: true,
            testPrepReminders: true,
            milestoneAlerts: true,
          },
        });
      }

      await get().loadUser();
    } finally {
      set({ isLoading: false });
    }
  },

  signOut: async () => {
    await supabase.auth.signOut();
    set({ user: null, teenProfile: null, parentProfile: null, isAuthenticated: false });
  },

  resetPassword: async (email) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: 'driveup://reset-password',
    });
    if (error) throw error;
  },

  loadUser: async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) {
      set({ isAuthenticated: false, user: null });
      return;
    }

    const { data: userData } = await supabase
      .from('users')
      .select('*')
      .eq('id', session.user.id)
      .single();

    if (!userData) {
      set({ isAuthenticated: false });
      return;
    }

    const user: User = {
      id: userData.id,
      email: userData.email,
      role: userData.role,
      firstName: userData.first_name,
      lastName: userData.last_name,
      avatarUrl: userData.avatar_url,
      state: userData.state,
      createdAt: userData.created_at,
      updatedAt: userData.updated_at,
    };

    set({ user, isAuthenticated: true });

    if (userData.role === 'teen') {
      const { data: teen } = await supabase
        .from('teen_profiles')
        .select('*')
        .eq('user_id', session.user.id)
        .single();

      if (teen) {
        set({
          teenProfile: {
            id: teen.id,
            userId: teen.user_id,
            permitDate: teen.permit_date,
            targetLicenseDate: teen.target_license_date,
            parentIds: teen.parent_ids ?? [],
            currentLevel: teen.current_level,
            totalXP: teen.total_xp,
            streakDays: teen.streak_days,
            lastActiveDate: teen.last_active_date,
            subscriptionTier: teen.subscription_tier,
          },
        });
      }
    } else {
      const { data: parent } = await supabase
        .from('parent_profiles')
        .select('*')
        .eq('user_id', session.user.id)
        .single();

      if (parent) {
        set({
          parentProfile: {
            id: parent.id,
            userId: parent.user_id,
            teenIds: parent.teen_ids ?? [],
            notificationPreferences: parent.notification_preferences,
          },
        });
      }
    }
  },

  updateProfile: async (updates) => {
    const { user } = get();
    if (!user) return;
    const { error } = await supabase
      .from('users')
      .update({
        first_name: updates.firstName,
        last_name: updates.lastName,
        state: updates.state,
      })
      .eq('id', user.id);
    if (error) throw error;
    set({ user: { ...user, ...updates } });
  },

  generateLinkCode: async () => {
    const { user } = get();
    if (!user) throw new Error('Not authenticated');
    const code = Math.random().toString(36).substring(2, 8).toUpperCase();
    await supabase.from('linked_pairs').insert({
      parent_id: user.role === 'parent' ? user.id : null,
      teen_id: user.role === 'teen' ? user.id : null,
      link_code: code,
      status: 'pending',
    });
    return code;
  },

  linkParentTeen: async (code) => {
    const { user } = get();
    if (!user) throw new Error('Not authenticated');

    const { data: pair } = await supabase
      .from('linked_pairs')
      .select('*')
      .eq('link_code', code)
      .eq('status', 'pending')
      .single();

    if (!pair) throw new Error('Invalid or expired link code');

    const update = user.role === 'parent'
      ? { parent_id: user.id, status: 'active' }
      : { teen_id: user.id, status: 'active' };

    await supabase.from('linked_pairs').update(update).eq('id', pair.id);
    await get().loadUser();
  },
}));
