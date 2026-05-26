import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Alert,
  Dimensions,
  TouchableOpacity,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  FadeIn,
  FadeOut,
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { useDrivingStore } from '../../stores/drivingStore';
import { useGamificationStore } from '../../stores/gamificationStore';
import { useAuthStore } from '../../stores/authStore';
import { GPSTrackingService } from '../../services/gpsTracking';
import { AICoachService } from '../../services/aiCoach';
import { Colors, Typography, Spacing, Radius } from '../../design/theme';
import type { TrackingPoint } from '../../types';

const { width, height } = Dimensions.get('window');

type Phase = 'idle' | 'tracking' | 'confirming' | 'saving';

export default function DriveScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuthStore();
  const { liveSession, startTracking, stopTracking, addTrackingPoint, logSession } = useDrivingStore();
  const { awardXP, updateStreak, checkAchievements } = useGamificationStore();

  const [phase, setPhase] = useState<Phase>('idle');
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [savedSession, setSavedSession] = useState<Awaited<ReturnType<typeof stopTracking>>>(null);
  const [supervisorName, setSupervisorName] = useState('');
  const [notes, setNotes] = useState('');

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pulseAnim = useSharedValue(1);

  useEffect(() => {
    checkPermissions();
  }, []);

  useEffect(() => {
    if (liveSession.isTracking) {
      pulseAnim.value = withRepeat(
        withTiming(1.2, { duration: 1000, easing: Easing.inOut(Easing.sine) }),
        -1,
        true,
      );
      intervalRef.current = setInterval(() => {
        setElapsedSeconds(s => s + 1);
      }, 1000);
    } else {
      pulseAnim.value = withTiming(1);
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      setElapsedSeconds(0);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [liveSession.isTracking]);

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseAnim.value }],
    opacity: 1.4 - pulseAnim.value * 0.4,
  }));

  const checkPermissions = async () => {
    const granted = await GPSTrackingService.requestPermissions();
    setHasPermission(granted);
  };

  const handleStart = async () => {
    if (!hasPermission) {
      Alert.alert(
        'Location Permission Required',
        'DriveUp needs location access to track your drive. Please enable it in Settings.',
        [{ text: 'OK', onPress: checkPermissions }],
      );
      return;
    }

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    startTracking();
    setPhase('tracking');

    await GPSTrackingService.startForegroundTracking(
      (point: TrackingPoint) => addTrackingPoint(point),
    );
  };

  const handleStop = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Alert.alert(
      'End Drive Session?',
      'Are you sure you want to stop tracking?',
      [
        { text: 'Keep Driving', style: 'cancel' },
        { text: 'End Drive', style: 'destructive', onPress: doStop },
      ],
    );
  };

  const doStop = async () => {
    const session = await stopTracking();
    if (!session) {
      setPhase('idle');
      return;
    }
    setSavedSession(session);
    setPhase('confirming');
  };

  const handleConfirmSave = async () => {
    if (!savedSession || !user) return;
    setPhase('saving');
    try {
      const logged = await logSession({
        ...savedSession,
        teenId: user.id,
        supervisorName: supervisorName || undefined,
        notes: notes || undefined,
      });
      await awardXP(user.id, logged.xpEarned, 'Drive session logged', 'driving');
      await updateStreak(user.id);
      await checkAchievements(user.id);

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setPhase('idle');
      setSavedSession(null);
    } catch {
      Alert.alert('Error', 'Failed to save drive. Please try again.');
      setPhase('confirming');
    }
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // ─── Permission denied ────────────────────────────────────────────────────

  if (hasPermission === false) {
    return (
      <View style={[styles.container, styles.centered]}>
        <Text style={styles.permissionEmoji}>📍</Text>
        <Text style={styles.permissionTitle}>Location Required</Text>
        <Text style={styles.permissionText}>
          DriveUp needs location access to track your driving sessions.
        </Text>
        <Button label="Enable Location" onPress={checkPermissions} size="lg" />
      </View>
    );
  }

  // ─── Confirming screen ────────────────────────────────────────────────────

  if (phase === 'confirming' && savedSession) {
    return (
      <Animated.View entering={FadeIn} style={[styles.container, { paddingTop: insets.top }]}>
        <LinearGradient
          colors={[Colors.successSoft, Colors.white]}
          style={StyleSheet.absoluteFill}
        />
        <View style={[styles.confirmContent, { paddingBottom: insets.bottom + 32 }]}>
          <Text style={styles.confirmEmoji}>🏁</Text>
          <Text style={styles.confirmTitle}>Great drive!</Text>

          <Card style={styles.summaryCard}>
            <Text style={styles.summaryTitle}>Session Summary</Text>
            <View style={styles.summaryGrid}>
              <SummaryStat
                label="Duration"
                value={`${savedSession.durationMinutes?.toFixed(0) ?? 0} min`}
                emoji="⏱️"
              />
              <SummaryStat
                label="Distance"
                value={`${savedSession.distanceMiles?.toFixed(1) ?? 0} mi`}
                emoji="📍"
              />
              <SummaryStat
                label="Avg Speed"
                value={`${savedSession.avgSpeedMph?.toFixed(0) ?? 0} mph`}
                emoji="⚡"
              />
              <SummaryStat
                label="XP Earned"
                value={`+${savedSession.xpEarned ?? 0}`}
                emoji="⭐"
                highlight
              />
            </View>

            {savedSession.isNight && (
              <View style={styles.badgeRow}>
                <View style={styles.badge}><Text style={styles.badgeText}>🌙 Night Drive</Text></View>
              </View>
            )}
            {savedSession.isHighway && (
              <View style={styles.badgeRow}>
                <View style={styles.badge}><Text style={styles.badgeText}>🛣️ Highway</Text></View>
              </View>
            )}
          </Card>

          <View style={styles.confirmActions}>
            <Button
              label={phase === 'saving' ? 'Saving...' : 'Save Drive'}
              onPress={handleConfirmSave}
              loading={phase === 'saving'}
              fullWidth
              size="lg"
            />
            <Button
              label="Discard"
              onPress={() => { setSavedSession(null); setPhase('idle'); }}
              variant="ghost"
              fullWidth
            />
          </View>
        </View>
      </Animated.View>
    );
  }

  // ─── Main tracking screen ─────────────────────────────────────────────────

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <LinearGradient
        colors={liveSession.isTracking ? [Colors.primaryDark, Colors.primary, '#7C3AED'] : [Colors.background, Colors.white]}
        style={StyleSheet.absoluteFill}
      />

      <View style={[styles.trackingContent, { paddingBottom: insets.bottom + 32 }]}>
        {liveSession.isTracking ? (
          <Animated.View entering={FadeIn} style={styles.activeTracker}>
            {/* Live indicator */}
            <View style={styles.liveIndicator}>
              <Animated.View style={[styles.liveDot, pulseStyle]} />
              <Text style={styles.liveText}>TRACKING</Text>
            </View>

            {/* Timer */}
            <Text style={styles.timer}>{formatTime(elapsedSeconds)}</Text>
            <Text style={styles.timerLabel}>elapsed</Text>

            {/* Stats */}
            <View style={styles.liveStats}>
              <LiveStat
                value={liveSession.currentSpeed.toFixed(0)}
                unit="mph"
                label="Speed"
              />
              <View style={styles.statDivider} />
              <LiveStat
                value={liveSession.totalDistance.toFixed(1)}
                unit="mi"
                label="Distance"
              />
              <View style={styles.statDivider} />
              <LiveStat
                value={liveSession.detectedDriveTypes.length > 0
                  ? liveSession.detectedDriveTypes[liveSession.detectedDriveTypes.length - 1]
                  : 'city'}
                unit=""
                label="Mode"
              />
            </View>

            {/* Stop button */}
            <TouchableOpacity onPress={handleStop} style={styles.stopButton} activeOpacity={0.85}>
              <View style={styles.stopInner}>
                <View style={styles.stopSquare} />
              </View>
            </TouchableOpacity>
            <Text style={styles.stopHint}>Tap to end drive</Text>
          </Animated.View>
        ) : (
          <Animated.View entering={FadeIn} style={styles.idleContent}>
            <Text style={styles.idleEmoji}>🚗</Text>
            <Text style={styles.idleTitle}>Ready to drive?</Text>
            <Text style={styles.idleSubtitle}>
              Tap Start to begin automatic tracking. Your drive will be logged and sent to your parent for approval.
            </Text>

            <View style={styles.featureList}>
              {[
                { icon: '📍', text: 'GPS tracking' },
                { icon: '⚡', text: 'Auto speed detection' },
                { icon: '🌙', text: 'Night drive detection' },
                { icon: '🏆', text: 'XP rewards' },
              ].map(f => (
                <View key={f.text} style={styles.featureItem}>
                  <Text style={styles.featureIcon}>{f.icon}</Text>
                  <Text style={styles.featureText}>{f.text}</Text>
                </View>
              ))}
            </View>

            <Button
              label="Start Drive"
              onPress={handleStart}
              size="lg"
              fullWidth
              style={styles.startButton}
            />

            <Button
              label="Log drive manually"
              onPress={() => {}}
              variant="ghost"
              size="sm"
            />
          </Animated.View>
        )}
      </View>
    </View>
  );
}

function LiveStat({ value, unit, label }: { value: string; unit: string; label: string }) {
  return (
    <View style={liveStyles.stat}>
      <Text style={liveStyles.value}>
        {value}
        {unit && <Text style={liveStyles.unit}>{unit}</Text>}
      </Text>
      <Text style={liveStyles.label}>{label}</Text>
    </View>
  );
}

function SummaryStat({ label, value, emoji, highlight }: { label: string; value: string; emoji: string; highlight?: boolean }) {
  return (
    <View style={summaryStyles.stat}>
      <Text style={summaryStyles.emoji}>{emoji}</Text>
      <Text style={[summaryStyles.value, highlight && summaryStyles.highlight]}>{value}</Text>
      <Text style={summaryStyles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { justifyContent: 'center', alignItems: 'center', gap: Spacing.base, padding: Spacing['2xl'] },
  permissionEmoji: { fontSize: 48 },
  permissionTitle: { fontSize: Typography.xl, fontWeight: '700', color: Colors.gray900 },
  permissionText: { fontSize: Typography.base, color: Colors.gray500, textAlign: 'center' },
  trackingContent: {
    flex: 1,
    padding: Spacing['2xl'],
    justifyContent: 'center',
  },
  activeTracker: {
    alignItems: 'center',
    gap: Spacing.lg,
  },
  liveIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.full,
  },
  liveDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.success,
  },
  liveText: {
    color: Colors.white,
    fontSize: Typography.sm,
    fontWeight: '700',
    letterSpacing: 1.5,
  },
  timer: {
    fontSize: 72,
    fontWeight: '800',
    color: Colors.white,
    letterSpacing: -2,
  },
  timerLabel: {
    fontSize: Typography.sm,
    color: 'rgba(255,255,255,0.6)',
    fontWeight: '500',
    marginTop: -Spacing.lg,
  },
  liveStats: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: Radius.xl,
    padding: Spacing.base,
    gap: Spacing.base,
    alignItems: 'center',
  },
  statDivider: {
    width: 1,
    height: 32,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  stopButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.xl,
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.4)',
  },
  stopInner: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.danger,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stopSquare: {
    width: 24,
    height: 24,
    borderRadius: 4,
    backgroundColor: Colors.white,
  },
  stopHint: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: Typography.sm,
  },
  idleContent: {
    alignItems: 'center',
    gap: Spacing.base,
  },
  idleEmoji: { fontSize: 64 },
  idleTitle: {
    fontSize: Typography['2xl'],
    fontWeight: '800',
    color: Colors.gray900,
    letterSpacing: -0.5,
  },
  idleSubtitle: {
    fontSize: Typography.base,
    color: Colors.gray500,
    textAlign: 'center',
    lineHeight: Typography.base * 1.6,
  },
  featureList: {
    width: '100%',
    backgroundColor: Colors.white,
    borderRadius: Radius.xl,
    padding: Spacing.base,
    gap: Spacing.md,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  featureIcon: { fontSize: 20 },
  featureText: { fontSize: Typography.sm, color: Colors.gray700, fontWeight: '500' },
  startButton: { marginTop: Spacing.md },
  confirmContent: {
    flex: 1,
    padding: Spacing['2xl'],
    justifyContent: 'center',
    alignItems: 'center',
    gap: Spacing.xl,
  },
  confirmEmoji: { fontSize: 64 },
  confirmTitle: {
    fontSize: Typography['2xl'],
    fontWeight: '800',
    color: Colors.gray900,
    letterSpacing: -0.5,
  },
  summaryCard: { width: '100%', gap: Spacing.base },
  summaryTitle: { fontSize: Typography.md, fontWeight: '700', color: Colors.gray800 },
  summaryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.md },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  badge: {
    backgroundColor: Colors.primarySoft,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: Radius.full,
  },
  badgeText: { fontSize: Typography.sm, color: Colors.primary, fontWeight: '600' },
  confirmActions: { width: '100%', gap: Spacing.md },
});

const liveStyles = StyleSheet.create({
  stat: { flex: 1, alignItems: 'center', gap: 2 },
  value: { fontSize: Typography.xl, fontWeight: '700', color: Colors.white },
  unit: { fontSize: Typography.sm, fontWeight: '400' },
  label: { fontSize: Typography.xs, color: 'rgba(255,255,255,0.6)' },
});

const summaryStyles = StyleSheet.create({
  stat: { width: '45%', alignItems: 'center', gap: Spacing.xs },
  emoji: { fontSize: 24 },
  value: { fontSize: Typography.lg, fontWeight: '700', color: Colors.gray900 },
  highlight: { color: Colors.xpGold },
  label: { fontSize: Typography.xs, color: Colors.gray500 },
});
