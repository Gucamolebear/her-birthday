import React, { useEffect } from 'react';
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
import Animated, { FadeInDown, FadeInRight } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { Card } from '../../components/ui/Card';
import { ProgressRing } from '../../components/ui/ProgressRing';
import { XPBar } from '../../components/ui/XPBar';
import { StreakBadge } from '../../components/ui/StreakBadge';
import { useAuthStore } from '../../stores/authStore';
import { useDrivingStore } from '../../stores/drivingStore';
import { useGamificationStore } from '../../stores/gamificationStore';
import { Colors, Typography, Spacing, Radius } from '../../design/theme';
import { format } from 'date-fns';

export default function TeenHomeScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user, teenProfile } = useAuthStore();
  const { hoursProgress, sessions, loadProgress, loadSessions } = useDrivingStore();
  const { totalXP, level, xpProgress, streakDays, weeklyGoal, loadGamification, unlockedAchievements } = useGamificationStore();
  const [refreshing, setRefreshing] = React.useState(false);

  useEffect(() => {
    if (user && teenProfile) {
      loadData();
    }
  }, [user]);

  const loadData = async () => {
    if (!user || !teenProfile) return;
    await Promise.all([
      loadProgress(user.id, user.state),
      loadSessions(user.id),
      loadGamification(user.id),
    ]);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const hoursPercent = hoursProgress
    ? hoursProgress.totalCompleted / hoursProgress.totalRequired
    : 0;

  const recentSessions = sessions.slice(0, 3);
  const firstName = user?.firstName ?? 'Driver';
  const greeting = getGreeting();

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 100 }]}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <Animated.View entering={FadeInDown.delay(0).springify()} style={styles.header}>
        <View>
          <Text style={styles.greeting}>{greeting} 👋</Text>
          <Text style={styles.name}>{firstName}</Text>
        </View>
        <View style={styles.headerRight}>
          <StreakBadge days={streakDays} size="sm" />
          <TouchableOpacity
            onPress={() => router.push('/(teen)/profile')}
            style={styles.avatar}
          >
            <Text style={styles.avatarText}>{firstName[0]?.toUpperCase()}</Text>
          </TouchableOpacity>
        </View>
      </Animated.View>

      {/* XP Bar */}
      <Animated.View entering={FadeInDown.delay(80).springify()}>
        <Card style={styles.xpCard}>
          <XPBar
            currentXP={xpProgress.current}
            requiredXP={xpProgress.required}
            level={level.level}
            badge={level.badge}
          />
          <Text style={styles.levelTitle}>{level.title}</Text>
        </Card>
      </Animated.View>

      {/* Hours Progress Hero */}
      <Animated.View entering={FadeInDown.delay(160).springify()}>
        <LinearGradient
          colors={[Colors.primary, Colors.primaryDark]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.progressHero}
        >
          <View style={styles.progressHeroContent}>
            <View style={styles.progressHeroText}>
              <Text style={styles.progressHeroTitle}>Practice Hours</Text>
              <Text style={styles.progressHeroSubtitle}>{user?.state} requirements</Text>
              <Text style={styles.progressHeroHours}>
                {hoursProgress?.totalCompleted.toFixed(1) ?? '0'}{' '}
                <Text style={styles.progressHeroOf}>
                  / {hoursProgress?.totalRequired ?? 50} hrs
                </Text>
              </Text>
              {hoursProgress && hoursProgress.totalRequired > hoursProgress.totalCompleted && (
                <Text style={styles.progressHeroRemaining}>
                  {(hoursProgress.totalRequired - hoursProgress.totalCompleted).toFixed(1)} hours to go
                </Text>
              )}
            </View>
            <ProgressRing
              progress={hoursPercent}
              size={100}
              strokeWidth={8}
              color={Colors.white}
              trackColor="rgba(255,255,255,0.25)"
              label={`${Math.round(hoursPercent * 100)}%`}
              sublabel="complete"
            />
          </View>

          {/* Sub-requirements */}
          {hoursProgress && (
            <View style={styles.subReqs}>
              <SubReqPill
                label="Night"
                completed={hoursProgress.nightCompleted}
                required={hoursProgress.nightRequired}
                emoji="🌙"
              />
              <SubReqPill
                label="Weather"
                completed={hoursProgress.weatherCompleted}
                required={hoursProgress.weatherRequired}
                emoji="🌧️"
              />
            </View>
          )}
        </LinearGradient>
      </Animated.View>

      {/* Quick Actions */}
      <Animated.View entering={FadeInDown.delay(240).springify()} style={styles.section}>
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.actionsGrid}>
          <QuickAction
            emoji="🚗"
            label="Start Drive"
            color={Colors.primary}
            onPress={() => router.push('/(teen)/drive')}
          />
          <QuickAction
            emoji="📝"
            label="Log Drive"
            color={Colors.success}
            onPress={() => router.push('/(teen)/log')}
          />
          <QuickAction
            emoji="📚"
            label="Practice Quiz"
            color={Colors.accent}
            onPress={() => router.push('/(teen)/quiz')}
          />
          <QuickAction
            emoji="🏆"
            label="Achievements"
            color={Colors.xpGold}
            onPress={() => router.push('/(teen)/achievements')}
          />
        </View>
      </Animated.View>

      {/* Weekly Goal */}
      {weeklyGoal && (
        <Animated.View entering={FadeInDown.delay(300).springify()}>
          <Card style={styles.weeklyCard}>
            <View style={styles.weeklyHeader}>
              <Text style={styles.weeklyTitle}>🎯 Weekly Goal</Text>
              {weeklyGoal.completed && (
                <View style={styles.completedBadge}>
                  <Text style={styles.completedText}>Done!</Text>
                </View>
              )}
            </View>
            <View style={styles.weeklyGoals}>
              <GoalItem
                label="Hours"
                completed={weeklyGoal.completedHours}
                target={weeklyGoal.targetHours}
                unit="hrs"
              />
              <GoalItem
                label="Sessions"
                completed={weeklyGoal.completedSessions}
                target={weeklyGoal.targetSessions}
                unit=""
              />
              <GoalItem
                label="Quizzes"
                completed={weeklyGoal.completedQuizzes}
                target={weeklyGoal.targetQuizzes}
                unit=""
              />
            </View>
            {!weeklyGoal.completed && (
              <Text style={styles.weeklyBonus}>
                Complete for +{weeklyGoal.xpBonus} XP bonus!
              </Text>
            )}
          </Card>
        </Animated.View>
      )}

      {/* Recent Sessions */}
      <Animated.View entering={FadeInDown.delay(360).springify()} style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent Drives</Text>
          <TouchableOpacity onPress={() => router.push('/(teen)/log')}>
            <Text style={styles.seeAll}>See all</Text>
          </TouchableOpacity>
        </View>

        {recentSessions.length === 0 ? (
          <Card style={styles.emptyCard} bordered>
            <Text style={styles.emptyEmoji}>🚗</Text>
            <Text style={styles.emptyTitle}>No drives yet</Text>
            <Text style={styles.emptyText}>Log your first practice session to start earning XP!</Text>
          </Card>
        ) : (
          recentSessions.map((session, i) => (
            <Animated.View key={session.id} entering={FadeInRight.delay(400 + i * 60).springify()}>
              <SessionCard session={session} />
            </Animated.View>
          ))
        )}
      </Animated.View>

      {/* Recent Achievements */}
      {unlockedAchievements.length > 0 && (
        <Animated.View entering={FadeInDown.delay(440).springify()} style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recent Achievements</Text>
            <TouchableOpacity onPress={() => router.push('/(teen)/achievements')}>
              <Text style={styles.seeAll}>See all</Text>
            </TouchableOpacity>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.achievementsList}>
            {unlockedAchievements.slice(0, 5).map(a => (
              <View key={a.id} style={styles.achievementChip}>
                <Text style={styles.achievementEmoji}>{a.icon}</Text>
                <Text style={styles.achievementName}>{a.title}</Text>
              </View>
            ))}
          </ScrollView>
        </Animated.View>
      )}
    </ScrollView>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function SubReqPill({ label, completed, required, emoji }: { label: string; completed: number; required: number; emoji: string }) {
  const done = completed >= required;
  return (
    <View style={[subStyles.pill, done && subStyles.pillDone]}>
      <Text style={subStyles.emoji}>{emoji}</Text>
      <Text style={subStyles.text}>
        {label}: {completed.toFixed(1)}/{required}h
      </Text>
      {done && <Text style={subStyles.check}>✓</Text>}
    </View>
  );
}

function QuickAction({ emoji, label, color, onPress }: { emoji: string; label: string; color: string; onPress: () => void }) {
  return (
    <TouchableOpacity onPress={onPress} style={subStyles.actionCard} activeOpacity={0.8}>
      <View style={[subStyles.actionIcon, { backgroundColor: `${color}18` }]}>
        <Text style={subStyles.actionEmoji}>{emoji}</Text>
      </View>
      <Text style={subStyles.actionLabel}>{label}</Text>
    </TouchableOpacity>
  );
}

function GoalItem({ label, completed, target, unit }: { label: string; completed: number; target: number; unit: string }) {
  const done = completed >= target;
  return (
    <View style={subStyles.goalItem}>
      <Text style={subStyles.goalLabel}>{label}</Text>
      <View style={subStyles.goalBar}>
        <View style={[subStyles.goalFill, { width: `${Math.min(100, (completed / target) * 100)}%` }, done && subStyles.goalDone]} />
      </View>
      <Text style={[subStyles.goalCount, done && subStyles.goalDoneText]}>
        {typeof completed === 'number' && completed % 1 !== 0 ? completed.toFixed(1) : completed}/{target}{unit}
      </Text>
    </View>
  );
}

function SessionCard({ session }: { session: import('../../types').DrivingSession }) {
  const statusColor = {
    approved: Colors.success,
    pending_approval: Colors.warning,
    rejected: Colors.danger,
    pending_review: Colors.gray400,
    active: Colors.primary,
  }[session.status] ?? Colors.gray400;

  return (
    <Card style={sessionStyles.card} onPress={() => {}}>
      <View style={sessionStyles.row}>
        <View style={[sessionStyles.statusDot, { backgroundColor: statusColor }]} />
        <View style={sessionStyles.info}>
          <Text style={sessionStyles.date}>
            {format(new Date(session.startTime), 'EEE, MMM d')}
          </Text>
          <Text style={sessionStyles.details}>
            {session.durationMinutes.toFixed(0)} min · {session.distanceMiles.toFixed(1)} mi
            {session.isNight ? ' · 🌙' : ''}
            {session.isHighway ? ' · 🛣️' : ''}
          </Text>
        </View>
        <View style={sessionStyles.xp}>
          <Text style={sessionStyles.xpText}>+{session.xpEarned}</Text>
          <Text style={sessionStyles.xpLabel}>XP</Text>
        </View>
      </View>
    </Card>
  );
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { paddingHorizontal: Spacing.base, gap: Spacing.base },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.md,
  },
  greeting: { fontSize: Typography.sm, color: Colors.gray500, fontWeight: '500' },
  name: { fontSize: Typography.xl, fontWeight: '800', color: Colors.gray900, letterSpacing: -0.5 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: Colors.white, fontWeight: '700', fontSize: Typography.base },
  xpCard: { padding: Spacing.base, gap: Spacing.sm },
  levelTitle: { fontSize: Typography.xs, color: Colors.gray500, textAlign: 'right', fontWeight: '500' },
  progressHero: {
    borderRadius: Radius['2xl'],
    padding: Spacing.base,
    gap: Spacing.md,
  },
  progressHeroContent: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  progressHeroText: { flex: 1, gap: Spacing.xs },
  progressHeroTitle: { fontSize: Typography.lg, fontWeight: '700', color: Colors.white },
  progressHeroSubtitle: { fontSize: Typography.sm, color: 'rgba(255,255,255,0.7)' },
  progressHeroHours: { fontSize: Typography['2xl'], fontWeight: '800', color: Colors.white, marginTop: 4 },
  progressHeroOf: { fontSize: Typography.base, fontWeight: '400', color: 'rgba(255,255,255,0.7)' },
  progressHeroRemaining: { fontSize: Typography.sm, color: 'rgba(255,255,255,0.7)' },
  subReqs: { flexDirection: 'row', gap: Spacing.sm },
  section: { gap: Spacing.md },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { fontSize: Typography.md, fontWeight: '700', color: Colors.gray900 },
  seeAll: { fontSize: Typography.sm, color: Colors.primary, fontWeight: '600' },
  actionsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.md },
  weeklyCard: { gap: Spacing.md },
  weeklyHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  weeklyTitle: { fontSize: Typography.md, fontWeight: '700', color: Colors.gray900 },
  completedBadge: {
    backgroundColor: Colors.successSoft,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: Radius.full,
  },
  completedText: { fontSize: Typography.xs, color: Colors.success, fontWeight: '700' },
  weeklyGoals: { gap: Spacing.sm },
  weeklyBonus: { fontSize: Typography.sm, color: Colors.xpGold, fontWeight: '600', textAlign: 'center' },
  emptyCard: { alignItems: 'center', gap: Spacing.sm, paddingVertical: Spacing['2xl'] },
  emptyEmoji: { fontSize: 36 },
  emptyTitle: { fontSize: Typography.base, fontWeight: '700', color: Colors.gray700 },
  emptyText: { fontSize: Typography.sm, color: Colors.gray400, textAlign: 'center' },
  achievementsList: { gap: Spacing.sm, paddingVertical: Spacing.xs },
  achievementChip: {
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderRadius: Radius.xl,
    padding: Spacing.md,
    gap: Spacing.xs,
    minWidth: 80,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  achievementEmoji: { fontSize: 28 },
  achievementName: { fontSize: Typography.xs, fontWeight: '600', color: Colors.gray700, textAlign: 'center' },
});

const subStyles = StyleSheet.create({
  pill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
  },
  pillDone: { backgroundColor: 'rgba(34,197,94,0.25)' },
  emoji: { fontSize: 12 },
  text: { fontSize: Typography.xs, color: Colors.white, fontWeight: '500', flex: 1 },
  check: { color: Colors.successLight, fontSize: 12, fontWeight: '700' },
  actionCard: {
    width: '47%',
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderRadius: Radius.xl,
    padding: Spacing.base,
    gap: Spacing.sm,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  actionIcon: {
    width: 52,
    height: 52,
    borderRadius: Radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionEmoji: { fontSize: 26 },
  actionLabel: { fontSize: Typography.sm, fontWeight: '600', color: Colors.gray700 },
  goalItem: { gap: Spacing.xs },
  goalLabel: { fontSize: Typography.sm, fontWeight: '500', color: Colors.gray600 },
  goalBar: {
    height: 6,
    backgroundColor: Colors.gray100,
    borderRadius: Radius.full,
    overflow: 'hidden',
  },
  goalFill: {
    height: '100%',
    backgroundColor: Colors.primary,
    borderRadius: Radius.full,
  },
  goalDone: { backgroundColor: Colors.success },
  goalCount: { fontSize: Typography.xs, color: Colors.gray500 },
  goalDoneText: { color: Colors.success, fontWeight: '600' },
});

const sessionStyles = StyleSheet.create({
  card: { padding: Spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  info: { flex: 1, gap: 2 },
  date: { fontSize: Typography.sm, fontWeight: '600', color: Colors.gray800 },
  details: { fontSize: Typography.sm, color: Colors.gray500 },
  xp: { alignItems: 'center' },
  xpText: { fontSize: Typography.base, fontWeight: '700', color: Colors.xpGold },
  xpLabel: { fontSize: Typography.xs, color: Colors.gray400 },
});
