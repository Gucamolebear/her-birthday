import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Card } from '../../src/components/ui/Card';
import { ProgressRing } from '../../src/components/ui/ProgressRing';
import { useAuthStore } from '../../src/stores/authStore';
import { supabase } from '../../src/services/supabase';
import { Colors, Typography, Spacing, Radius } from '../../src/design/theme';
import { getStateRequirement } from '../../src/data/stateRequirements';
import { format } from 'date-fns';

export default function InsightsScreen() {
  const insets = useSafeAreaInsets();
  const { parentProfile } = useAuthStore();
  const [insights, setInsights] = useState<any[]>([]);
  const [weeklyStats, setWeeklyStats] = useState({ hours: 0, sessions: 0, distance: 0 });
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadInsights();
  }, [parentProfile]);

  const loadInsights = async () => {
    if (!parentProfile?.teenIds?.length) return;

    // Load coaching insights for linked teens
    const { data } = await supabase
      .from('coaching_insights')
      .select('*')
      .in('teen_id', parentProfile.teenIds)
      .order('generated_at', { ascending: false })
      .limit(10);

    setInsights(data ?? []);

    // This week's approved drives
    const weekAgo = new Date(Date.now() - 7 * 24 * 3600 * 1000).toISOString();
    const { data: sessions } = await supabase
      .from('driving_sessions')
      .select('duration_minutes, distance_miles')
      .in('teen_id', parentProfile.teenIds)
      .eq('status', 'approved')
      .gte('start_time', weekAgo);

    if (sessions) {
      const totalHours = sessions.reduce((s, r) => s + r.duration_minutes, 0) / 60;
      const totalDist = sessions.reduce((s, r) => s + r.distance_miles, 0);
      setWeeklyStats({ hours: totalHours, sessions: sessions.length, distance: totalDist });
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadInsights();
    setRefreshing(false);
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 100 }]}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />}
      showsVerticalScrollIndicator={false}
    >
      <Animated.View entering={FadeInDown.delay(0).springify()} style={styles.header}>
        <Text style={styles.title}>Insights</Text>
        <Text style={styles.subtitle}>This week's activity at a glance</Text>
      </Animated.View>

      {/* Weekly summary */}
      <Animated.View entering={FadeInDown.delay(60).springify()}>
        <Card style={styles.weekCard}>
          <Text style={styles.weekTitle}>📅 This Week</Text>
          <View style={styles.weekRow}>
            <WeekStat emoji="⏱️" label="Hours" value={weeklyStats.hours.toFixed(1)} />
            <WeekStat emoji="🚗" label="Sessions" value={String(weeklyStats.sessions)} />
            <WeekStat emoji="📍" label="Miles" value={weeklyStats.distance.toFixed(0)} />
          </View>
        </Card>
      </Animated.View>

      {/* AI Coaching Insights */}
      <Animated.View entering={FadeInDown.delay(120).springify()} style={styles.section}>
        <Text style={styles.sectionTitle}>🤖 AI Coaching Insights</Text>
        {insights.length === 0 ? (
          <Card bordered style={styles.emptyCard}>
            <Text style={styles.emptyEmoji}>🤖</Text>
            <Text style={styles.emptyTitle}>No insights yet</Text>
            <Text style={styles.emptyText}>
              AI coaching insights appear here after your teen completes driving sessions.
            </Text>
          </Card>
        ) : (
          insights.map((insight, i) => (
            <Animated.View key={insight.id} entering={FadeInDown.delay(i * 60).springify()}>
              <Card style={styles.insightCard}>
                <Text style={styles.insightDate}>
                  {format(new Date(insight.generated_at), 'EEE, MMM d · h:mm a')}
                </Text>
                <Text style={styles.insightSummary}>{insight.summary}</Text>

                {insight.highlights?.length > 0 && (
                  <View style={styles.insightSection}>
                    <Text style={styles.insightSectionTitle}>✨ Highlights</Text>
                    {insight.highlights.map((h: string, j: number) => (
                      <Text key={j} style={styles.insightBullet}>• {h}</Text>
                    ))}
                  </View>
                )}

                {insight.recommendations?.length > 0 && (
                  <View style={styles.insightSection}>
                    <Text style={styles.insightSectionTitle}>💡 Recommendations</Text>
                    {insight.recommendations.map((r: string, j: number) => (
                      <Text key={j} style={styles.insightBullet}>• {r}</Text>
                    ))}
                  </View>
                )}
              </Card>
            </Animated.View>
          ))
        )}
      </Animated.View>

      {/* Safety Tips */}
      <Animated.View entering={FadeInDown.delay(200).springify()} style={styles.section}>
        <Text style={styles.sectionTitle}>🛡️ Safety Tips for Parents</Text>
        {SAFETY_TIPS.map((tip, i) => (
          <Card key={i} bordered style={styles.tipCard}>
            <Text style={styles.tipEmoji}>{tip.emoji}</Text>
            <View style={styles.tipContent}>
              <Text style={styles.tipTitle}>{tip.title}</Text>
              <Text style={styles.tipText}>{tip.text}</Text>
            </View>
          </Card>
        ))}
      </Animated.View>
    </ScrollView>
  );
}

function WeekStat({ emoji, label, value }: { emoji: string; label: string; value: string }) {
  return (
    <View style={{ alignItems: 'center', gap: 4 }}>
      <Text style={{ fontSize: 22 }}>{emoji}</Text>
      <Text style={{ fontSize: Typography.xl, fontWeight: '800', color: Colors.gray900 }}>{value}</Text>
      <Text style={{ fontSize: Typography.xs, color: Colors.gray500 }}>{label}</Text>
    </View>
  );
}

const SAFETY_TIPS = [
  { emoji: '📵', title: 'No Phone Policy', text: 'Reinforce a strict no-phone rule. Even hands-free calls increase crash risk for teens by 4x.' },
  { emoji: '🌙', title: 'Night Driving', text: 'Teen crash rates triple at night. Practice night driving in familiar areas first.' },
  { emoji: '👥', title: 'Limit Passengers', text: 'Each additional teen passenger doubles crash risk. Enforce limits during the first year.' },
  { emoji: '🌧️', title: 'Weather Practice', text: 'Practice in rain before your teen encounters it alone. Wet roads require 3x more stopping distance.' },
];

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { paddingHorizontal: Spacing.base, gap: Spacing.base },
  header: { paddingVertical: Spacing.md },
  title: { fontSize: Typography['2xl'], fontWeight: '800', color: Colors.gray900, letterSpacing: -0.5 },
  subtitle: { fontSize: Typography.base, color: Colors.gray500 },
  weekCard: { gap: Spacing.md },
  weekTitle: { fontSize: Typography.base, fontWeight: '700', color: Colors.gray900 },
  weekRow: { flexDirection: 'row', justifyContent: 'space-around' },
  section: { gap: Spacing.md },
  sectionTitle: { fontSize: Typography.md, fontWeight: '700', color: Colors.gray900 },
  emptyCard: { alignItems: 'center', gap: Spacing.sm, paddingVertical: Spacing['2xl'] },
  emptyEmoji: { fontSize: 36 },
  emptyTitle: { fontSize: Typography.base, fontWeight: '700', color: Colors.gray700 },
  emptyText: { fontSize: Typography.sm, color: Colors.gray400, textAlign: 'center' },
  insightCard: { gap: Spacing.md },
  insightDate: { fontSize: Typography.xs, color: Colors.gray400 },
  insightSummary: { fontSize: Typography.base, color: Colors.gray700, lineHeight: Typography.base * 1.5, fontWeight: '500' },
  insightSection: { gap: Spacing.xs },
  insightSectionTitle: { fontSize: Typography.sm, fontWeight: '700', color: Colors.gray800 },
  insightBullet: { fontSize: Typography.sm, color: Colors.gray600, lineHeight: Typography.sm * 1.5 },
  tipCard: { flexDirection: 'row', gap: Spacing.md, padding: Spacing.base, alignItems: 'flex-start' },
  tipEmoji: { fontSize: 24 },
  tipContent: { flex: 1, gap: 4 },
  tipTitle: { fontSize: Typography.sm, fontWeight: '700', color: Colors.gray800 },
  tipText: { fontSize: Typography.sm, color: Colors.gray500, lineHeight: Typography.sm * 1.5 },
});
