import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { Card } from '../../components/ui/Card';
import { ProgressRing } from '../../components/ui/ProgressRing';
import { useAuthStore } from '../../stores/authStore';
import { supabase } from '../../services/supabase';
import { Colors, Typography, Spacing, Radius } from '../../design/theme';
import { format, formatDistanceToNow } from 'date-fns';
import type { DrivingSession, HoursProgress, TeenProfile, User } from '../../types';
import { getStateRequirement } from '../../data/stateRequirements';

interface TeenData {
  user: User;
  profile: TeenProfile;
  sessions: DrivingSession[];
  progress: HoursProgress;
}

export default function ParentDashboardScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user, parentProfile } = useAuthStore();
  const [teensData, setTeensData] = useState<TeenData[]>([]);
  const [pendingApprovals, setPendingApprovals] = useState<DrivingSession[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedTeenIndex, setSelectedTeenIndex] = useState(0);

  useEffect(() => {
    loadData();
  }, [parentProfile]);

  const loadData = async () => {
    if (!parentProfile?.teenIds?.length) return;

    const results: TeenData[] = [];

    for (const teenId of parentProfile.teenIds) {
      const [{ data: userData }, { data: profileData }, { data: sessions }] = await Promise.all([
        supabase.from('users').select('*').eq('id', teenId).single(),
        supabase.from('teen_profiles').select('*').eq('user_id', teenId).single(),
        supabase.from('driving_sessions').select('*').eq('teen_id', teenId).order('start_time', { ascending: false }),
      ]);

      if (!userData || !profileData) continue;

      const req = getStateRequirement(userData.state);
      const approvedSessions = (sessions ?? []).filter((s: DrivingSession) => s.status === 'approved');
      const totalMinutes = approvedSessions.reduce((sum: number, s: DrivingSession) => sum + s.durationMinutes, 0);
      const nightMinutes = approvedSessions.filter((s: DrivingSession) => s.isNight).reduce((sum: number, s: DrivingSession) => sum + s.durationMinutes, 0);
      const rainMinutes = approvedSessions.filter((s: DrivingSession) => s.isRain).reduce((sum: number, s: DrivingSession) => sum + s.durationMinutes, 0);

      results.push({
        user: {
          id: userData.id,
          email: userData.email,
          role: userData.role,
          firstName: userData.first_name,
          lastName: userData.last_name,
          state: userData.state,
          createdAt: userData.created_at,
          updatedAt: userData.updated_at,
        },
        profile: {
          id: profileData.id,
          userId: profileData.user_id,
          parentIds: profileData.parent_ids ?? [],
          currentLevel: profileData.current_level,
          totalXP: profileData.total_xp,
          streakDays: profileData.streak_days,
          subscriptionTier: profileData.subscription_tier,
        },
        sessions: sessions ?? [],
        progress: {
          totalCompleted: totalMinutes / 60,
          totalRequired: req?.totalHoursRequired ?? 50,
          nightCompleted: nightMinutes / 60,
          nightRequired: req?.nightHoursRequired ?? 10,
          weatherCompleted: rainMinutes / 60,
          weatherRequired: req?.weatherHoursRequired ?? 0,
          sessionsCompleted: approvedSessions.length,
          sessionsRequired: req?.minimumSessions ?? 0,
        },
      });
    }

    setTeensData(results);

    // Load pending approvals
    const allPending: DrivingSession[] = [];
    for (const teen of results) {
      const pending = teen.sessions.filter(s => s.status === 'pending_approval');
      allPending.push(...pending);
    }
    setPendingApprovals(allPending);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleApprove = async (sessionId: string) => {
    await supabase
      .from('driving_sessions')
      .update({ status: 'approved' })
      .eq('id', sessionId);
    setPendingApprovals(prev => prev.filter(s => s.id !== sessionId));
    loadData();
  };

  const handleReject = async (sessionId: string) => {
    await supabase
      .from('driving_sessions')
      .update({ status: 'rejected' })
      .eq('id', sessionId);
    setPendingApprovals(prev => prev.filter(s => s.id !== sessionId));
  };

  const teen = teensData[selectedTeenIndex];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 100 }]}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <Animated.View entering={FadeInDown.delay(0).springify()} style={styles.header}>
        <Text style={styles.title}>Parent Dashboard</Text>
        <Text style={styles.subtitle}>Monitor {user?.firstName}'s teen driver</Text>
      </Animated.View>

      {/* No teens linked */}
      {teensData.length === 0 && (
        <Animated.View entering={FadeInDown.delay(80).springify()}>
          <Card style={styles.emptyCard} bordered>
            <Text style={styles.emptyEmoji}>👨‍👩‍👧</Text>
            <Text style={styles.emptyTitle}>Link a teen account</Text>
            <Text style={styles.emptyText}>
              Ask your teen to generate a link code in their app, then enter it below to connect accounts.
            </Text>
            <TouchableOpacity
              onPress={() => router.push('/(auth)/link-account')}
              style={styles.linkButton}
            >
              <Text style={styles.linkButtonText}>Link Account</Text>
            </TouchableOpacity>
          </Card>
        </Animated.View>
      )}

      {/* Teen selector (if multiple teens) */}
      {teensData.length > 1 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.teenTabs}>
          {teensData.map((t, i) => (
            <TouchableOpacity
              key={t.user.id}
              onPress={() => setSelectedTeenIndex(i)}
              style={[styles.teenTab, selectedTeenIndex === i && styles.teenTabActive]}
            >
              <Text style={[styles.teenTabText, selectedTeenIndex === i && styles.teenTabTextActive]}>
                {t.user.firstName}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      {/* Pending Approvals Banner */}
      {pendingApprovals.length > 0 && (
        <Animated.View entering={FadeInDown.delay(100).springify()}>
          <View style={styles.approvalBanner}>
            <Text style={styles.approvalBannerTitle}>
              🔔 {pendingApprovals.length} drive{pendingApprovals.length !== 1 ? 's' : ''} need{pendingApprovals.length === 1 ? 's' : ''} your approval
            </Text>
            {pendingApprovals.slice(0, 3).map(session => (
              <View key={session.id} style={styles.approvalItem}>
                <View style={styles.approvalInfo}>
                  <Text style={styles.approvalDate}>
                    {format(new Date(session.startTime), 'EEE, MMM d')}
                  </Text>
                  <Text style={styles.approvalDetails}>
                    {session.durationMinutes.toFixed(0)} min · {session.distanceMiles.toFixed(1)} mi
                    {session.isNight ? ' · 🌙' : ''}
                    {session.isHighway ? ' · 🛣️' : ''}
                  </Text>
                  <Text style={styles.approvalTime}>
                    {formatDistanceToNow(new Date(session.startTime), { addSuffix: true })}
                  </Text>
                </View>
                <View style={styles.approvalActions}>
                  <TouchableOpacity
                    onPress={() => handleApprove(session.id)}
                    style={styles.approveBtn}
                  >
                    <Text style={styles.approveBtnText}>✓ Approve</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => handleReject(session.id)}
                    style={styles.rejectBtn}
                  >
                    <Text style={styles.rejectBtnText}>✗</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
            {pendingApprovals.length > 3 && (
              <TouchableOpacity onPress={() => router.push('/(parent)/approvals')}>
                <Text style={styles.viewAllApprovals}>View all {pendingApprovals.length} →</Text>
              </TouchableOpacity>
            )}
          </View>
        </Animated.View>
      )}

      {teen && (
        <>
          {/* Progress Overview */}
          <Animated.View entering={FadeInDown.delay(160).springify()}>
            <LinearGradient
              colors={[Colors.primaryDark, Colors.primary]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.progressCard}
            >
              <View style={styles.progressHeader}>
                <View>
                  <Text style={styles.progressTeenName}>{teen.user.firstName}'s Progress</Text>
                  <Text style={styles.progressState}>{teen.user.state} requirements</Text>
                </View>
                <ProgressRing
                  progress={teen.progress.totalCompleted / teen.progress.totalRequired}
                  size={80}
                  strokeWidth={7}
                  color={Colors.white}
                  trackColor="rgba(255,255,255,0.25)"
                  label={`${Math.round((teen.progress.totalCompleted / teen.progress.totalRequired) * 100)}%`}
                  sublabel="done"
                />
              </View>

              <View style={styles.progressStats}>
                <ProgressStat
                  label="Total Hours"
                  completed={teen.progress.totalCompleted}
                  required={teen.progress.totalRequired}
                  unit="hrs"
                />
                <ProgressStat
                  label="Night Hours"
                  completed={teen.progress.nightCompleted}
                  required={teen.progress.nightRequired}
                  unit="hrs"
                />
                <ProgressStat
                  label="Sessions"
                  completed={teen.progress.sessionsCompleted}
                  required={Math.max(1, teen.progress.sessionsRequired)}
                  unit=""
                />
              </View>
            </LinearGradient>
          </Animated.View>

          {/* Gamification snapshot */}
          <Animated.View entering={FadeInDown.delay(220).springify()}>
            <Card style={styles.gamCard}>
              <Text style={styles.cardTitle}>🎮 Gamification</Text>
              <View style={styles.gamRow}>
                <GamStat emoji="⭐" label="Total XP" value={teen.profile.totalXP.toLocaleString()} />
                <GamStat emoji="📊" label="Level" value={String(teen.profile.currentLevel)} />
                <GamStat emoji="🔥" label="Streak" value={`${teen.profile.streakDays}d`} />
              </View>
            </Card>
          </Animated.View>

          {/* Recent Activity */}
          <Animated.View entering={FadeInDown.delay(280).springify()} style={styles.section}>
            <Text style={styles.sectionTitle}>Recent Drives</Text>
            {teen.sessions.slice(0, 5).map(session => (
              <Card key={session.id} style={styles.sessionCard}>
                <View style={styles.sessionRow}>
                  <View style={[styles.sessionStatus, { backgroundColor: statusColor(session.status) }]} />
                  <View style={styles.sessionInfo}>
                    <Text style={styles.sessionDate}>
                      {format(new Date(session.startTime), 'EEE, MMM d · h:mm a')}
                    </Text>
                    <Text style={styles.sessionDetails}>
                      {session.durationMinutes.toFixed(0)} min · {session.distanceMiles.toFixed(1)} mi
                      {session.isNight ? ' · 🌙 Night' : ''}
                      {session.isHighway ? ' · 🛣️ Highway' : ''}
                    </Text>
                  </View>
                  <View style={[styles.statusChip, { backgroundColor: statusColor(session.status) + '20' }]}>
                    <Text style={[styles.statusText, { color: statusColor(session.status) }]}>
                      {session.status.replace('_', ' ')}
                    </Text>
                  </View>
                </View>
              </Card>
            ))}
          </Animated.View>
        </>
      )}
    </ScrollView>
  );
}

function ProgressStat({ label, completed, required, unit }: { label: string; completed: number; required: number; unit: string }) {
  const done = completed >= required;
  return (
    <View style={pStyles.stat}>
      <Text style={pStyles.label}>{label}</Text>
      <Text style={[pStyles.value, done && pStyles.done]}>
        {completed.toFixed(1)}{unit}/{required}{unit}
      </Text>
      {done && <Text style={pStyles.check}>✓</Text>}
    </View>
  );
}

function GamStat({ emoji, label, value }: { emoji: string; label: string; value: string }) {
  return (
    <View style={{ alignItems: 'center', gap: 4 }}>
      <Text style={{ fontSize: 24 }}>{emoji}</Text>
      <Text style={{ fontSize: Typography.base, fontWeight: '700', color: Colors.gray900 }}>{value}</Text>
      <Text style={{ fontSize: Typography.xs, color: Colors.gray500 }}>{label}</Text>
    </View>
  );
}

function statusColor(status: string) {
  const map: Record<string, string> = {
    approved: Colors.success,
    pending_approval: Colors.warning,
    rejected: Colors.danger,
    pending_review: Colors.gray400,
    active: Colors.primary,
  };
  return map[status] ?? Colors.gray400;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { paddingHorizontal: Spacing.base, gap: Spacing.base },
  header: { paddingVertical: Spacing.md },
  title: { fontSize: Typography['2xl'], fontWeight: '800', color: Colors.gray900, letterSpacing: -0.5 },
  subtitle: { fontSize: Typography.base, color: Colors.gray500 },
  emptyCard: { alignItems: 'center', gap: Spacing.base, paddingVertical: Spacing['3xl'] },
  emptyEmoji: { fontSize: 48 },
  emptyTitle: { fontSize: Typography.lg, fontWeight: '700', color: Colors.gray800 },
  emptyText: { fontSize: Typography.sm, color: Colors.gray500, textAlign: 'center', lineHeight: Typography.sm * 1.6 },
  linkButton: {
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderRadius: Radius.lg,
    marginTop: Spacing.sm,
  },
  linkButtonText: { color: Colors.white, fontWeight: '700', fontSize: Typography.base },
  teenTabs: { gap: Spacing.sm, paddingVertical: Spacing.xs },
  teenTab: {
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.full,
    backgroundColor: Colors.white,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  teenTabActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  teenTabText: { fontSize: Typography.sm, fontWeight: '600', color: Colors.gray600 },
  teenTabTextActive: { color: Colors.white },
  approvalBanner: {
    backgroundColor: Colors.warningSoft,
    borderRadius: Radius.xl,
    padding: Spacing.base,
    gap: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.warning + '40',
  },
  approvalBannerTitle: { fontSize: Typography.base, fontWeight: '700', color: Colors.gray800 },
  approvalItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    gap: Spacing.md,
  },
  approvalInfo: { flex: 1, gap: 2 },
  approvalDate: { fontSize: Typography.sm, fontWeight: '600', color: Colors.gray800 },
  approvalDetails: { fontSize: Typography.sm, color: Colors.gray600 },
  approvalTime: { fontSize: Typography.xs, color: Colors.gray400 },
  approvalActions: { flexDirection: 'row', gap: Spacing.sm },
  approveBtn: {
    backgroundColor: Colors.success,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.full,
  },
  approveBtnText: { color: Colors.white, fontWeight: '700', fontSize: Typography.sm },
  rejectBtn: {
    backgroundColor: Colors.dangerSoft,
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rejectBtnText: { color: Colors.danger, fontWeight: '700', fontSize: Typography.base },
  viewAllApprovals: { color: Colors.warning, fontWeight: '600', textAlign: 'center', fontSize: Typography.sm },
  progressCard: {
    borderRadius: Radius['2xl'],
    padding: Spacing.xl,
    gap: Spacing.lg,
  },
  progressHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  progressTeenName: { fontSize: Typography.lg, fontWeight: '800', color: Colors.white },
  progressState: { fontSize: Typography.sm, color: 'rgba(255,255,255,0.7)' },
  progressStats: { flexDirection: 'row', justifyContent: 'space-around' },
  gamCard: { gap: Spacing.md },
  cardTitle: { fontSize: Typography.base, fontWeight: '700', color: Colors.gray900 },
  gamRow: { flexDirection: 'row', justifyContent: 'space-around' },
  section: { gap: Spacing.md },
  sectionTitle: { fontSize: Typography.md, fontWeight: '700', color: Colors.gray900 },
  sessionCard: { padding: Spacing.md },
  sessionRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  sessionStatus: { width: 8, height: 8, borderRadius: 4 },
  sessionInfo: { flex: 1, gap: 2 },
  sessionDate: { fontSize: Typography.sm, fontWeight: '600', color: Colors.gray800 },
  sessionDetails: { fontSize: Typography.sm, color: Colors.gray500 },
  statusChip: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 3,
    borderRadius: Radius.full,
  },
  statusText: { fontSize: Typography.xs, fontWeight: '600', textTransform: 'capitalize' },
});

const pStyles = StyleSheet.create({
  stat: { alignItems: 'center', gap: 2 },
  label: { fontSize: Typography.xs, color: 'rgba(255,255,255,0.7)' },
  value: { fontSize: Typography.sm, fontWeight: '700', color: Colors.white },
  done: { color: Colors.successLight },
  check: { fontSize: 10, color: Colors.successLight },
});
