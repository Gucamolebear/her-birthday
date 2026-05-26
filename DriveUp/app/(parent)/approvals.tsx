import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  RefreshControl,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Card } from '../../src/components/ui/Card';
import { useAuthStore } from '../../src/stores/authStore';
import { supabase } from '../../src/services/supabase';
import { Colors, Typography, Spacing, Radius } from '../../src/design/theme';
import { format, formatDistanceToNow } from 'date-fns';
import type { DrivingSession } from '../../src/types';

export default function ApprovalsScreen() {
  const insets = useSafeAreaInsets();
  const { user, parentProfile } = useAuthStore();
  const [sessions, setSessions] = useState<DrivingSession[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadPending();
  }, [parentProfile]);

  const loadPending = async () => {
    if (!parentProfile?.teenIds?.length) return;
    const { data } = await supabase
      .from('driving_sessions')
      .select('*')
      .in('teen_id', parentProfile.teenIds)
      .eq('status', 'pending_approval')
      .order('start_time', { ascending: false });
    setSessions((data ?? []) as DrivingSession[]);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadPending();
    setRefreshing(false);
  };

  const approve = async (id: string) => {
    await supabase.from('driving_sessions').update({ status: 'approved' }).eq('id', id);
    setSessions(prev => prev.filter(s => s.id !== id));
  };

  const reject = async (id: string) => {
    Alert.alert('Reject Drive?', 'This drive will not count toward requirements.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Reject',
        style: 'destructive',
        onPress: async () => {
          await supabase.from('driving_sessions').update({ status: 'rejected' }).eq('id', id);
          setSessions(prev => prev.filter(s => s.id !== id));
        },
      },
    ]);
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 100 }]}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Text style={styles.title}>Drive Approvals</Text>
        <Text style={styles.subtitle}>
          {sessions.length > 0
            ? `${sessions.length} session${sessions.length !== 1 ? 's' : ''} waiting`
            : 'All caught up!'}
        </Text>
      </View>

      {sessions.length === 0 ? (
        <Animated.View entering={FadeInDown.springify()}>
          <Card style={styles.emptyCard} bordered>
            <Text style={styles.emptyEmoji}>✅</Text>
            <Text style={styles.emptyTitle}>No pending approvals</Text>
            <Text style={styles.emptyText}>
              When your teen logs a drive, it will appear here for review.
            </Text>
          </Card>
        </Animated.View>
      ) : (
        sessions.map((session, i) => (
          <Animated.View key={session.id} entering={FadeInDown.delay(i * 60).springify()}>
            <Card style={styles.approvalCard}>
              {/* Header */}
              <View style={styles.approvalHeader}>
                <View>
                  <Text style={styles.approvalDate}>
                    {format(new Date(session.startTime), 'EEEE, MMMM d')}
                  </Text>
                  <Text style={styles.approvalTime}>
                    {format(new Date(session.startTime), 'h:mm a')} → {format(new Date(session.endTime), 'h:mm a')}
                  </Text>
                </View>
                <Text style={styles.approvalAge}>
                  {formatDistanceToNow(new Date(session.startTime), { addSuffix: true })}
                </Text>
              </View>

              {/* Stats */}
              <View style={styles.statsRow}>
                <StatChip emoji="⏱️" label={`${session.durationMinutes.toFixed(0)} min`} />
                <StatChip emoji="📍" label={`${session.distanceMiles.toFixed(1)} mi`} />
                {session.isNight && <StatChip emoji="🌙" label="Night" highlight />}
                {session.isHighway && <StatChip emoji="🛣️" label="Highway" />}
                {session.isRain && <StatChip emoji="🌧️" label="Rain" />}
              </View>

              {session.supervisorName && (
                <Text style={styles.supervisor}>👤 Supervisor: {session.supervisorName}</Text>
              )}
              {session.notes && (
                <Text style={styles.notes}>📝 {session.notes}</Text>
              )}

              {session.autoDetected && (
                <View style={styles.autoBadge}>
                  <Text style={styles.autoBadgeText}>📱 Auto-detected drive</Text>
                </View>
              )}

              {/* Actions */}
              <View style={styles.actions}>
                <TouchableOpacity
                  onPress={() => reject(session.id)}
                  style={styles.rejectBtn}
                >
                  <Text style={styles.rejectText}>✗ Reject</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => approve(session.id)}
                  style={styles.approveBtn}
                >
                  <Text style={styles.approveText}>✓ Approve Drive</Text>
                </TouchableOpacity>
              </View>
            </Card>
          </Animated.View>
        ))
      )}
    </ScrollView>
  );
}

function StatChip({ emoji, label, highlight }: { emoji: string; label: string; highlight?: boolean }) {
  return (
    <View style={[chipStyles.chip, highlight && chipStyles.highlighted]}>
      <Text style={chipStyles.emoji}>{emoji}</Text>
      <Text style={[chipStyles.label, highlight && chipStyles.highlightedText]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { paddingHorizontal: Spacing.base, gap: Spacing.md },
  header: { paddingVertical: Spacing.md },
  title: { fontSize: Typography['2xl'], fontWeight: '800', color: Colors.gray900, letterSpacing: -0.5 },
  subtitle: { fontSize: Typography.base, color: Colors.gray500 },
  emptyCard: { alignItems: 'center', gap: Spacing.base, paddingVertical: Spacing['3xl'] },
  emptyEmoji: { fontSize: 48 },
  emptyTitle: { fontSize: Typography.lg, fontWeight: '700', color: Colors.gray800 },
  emptyText: { fontSize: Typography.sm, color: Colors.gray500, textAlign: 'center', lineHeight: Typography.sm * 1.6 },
  approvalCard: { gap: Spacing.md },
  approvalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  approvalDate: { fontSize: Typography.base, fontWeight: '700', color: Colors.gray900 },
  approvalTime: { fontSize: Typography.sm, color: Colors.gray500 },
  approvalAge: { fontSize: Typography.xs, color: Colors.gray400 },
  statsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  supervisor: { fontSize: Typography.sm, color: Colors.gray600 },
  notes: { fontSize: Typography.sm, color: Colors.gray600, fontStyle: 'italic' },
  autoBadge: {
    backgroundColor: Colors.primarySoft,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: Radius.full,
    alignSelf: 'flex-start',
  },
  autoBadgeText: { fontSize: Typography.xs, color: Colors.primary, fontWeight: '600' },
  actions: { flexDirection: 'row', gap: Spacing.md, marginTop: Spacing.sm },
  rejectBtn: {
    flex: 1,
    paddingVertical: Spacing.md,
    borderRadius: Radius.lg,
    alignItems: 'center',
    backgroundColor: Colors.dangerSoft,
    borderWidth: 1,
    borderColor: Colors.danger + '30',
  },
  rejectText: { fontSize: Typography.base, fontWeight: '700', color: Colors.danger },
  approveBtn: {
    flex: 2,
    paddingVertical: Spacing.md,
    borderRadius: Radius.lg,
    alignItems: 'center',
    backgroundColor: Colors.success,
  },
  approveText: { fontSize: Typography.base, fontWeight: '700', color: Colors.white },
});

const chipStyles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.gray50,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  highlighted: { backgroundColor: Colors.night + '15', borderColor: Colors.night + '30' },
  emoji: { fontSize: 12 },
  label: { fontSize: Typography.xs, fontWeight: '600', color: Colors.gray700 },
  highlightedText: { color: Colors.night },
});
