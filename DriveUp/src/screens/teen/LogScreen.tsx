import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  TextInput,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown } from 'react-native-reanimated';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { useDrivingStore } from '../../stores/drivingStore';
import { useGamificationStore } from '../../stores/gamificationStore';
import { useAuthStore } from '../../stores/authStore';
import { Colors, Typography, Spacing, Radius } from '../../design/theme';
import { format, formatDistanceToNow } from 'date-fns';
import type { DrivingSession, DriveType } from '../../types';

const DRIVE_TYPE_OPTIONS: { key: DriveType; label: string; emoji: string; color: string }[] = [
  { key: 'highway', label: 'Highway', emoji: '🛣️', color: Colors.highway },
  { key: 'city', label: 'City', emoji: '🏙️', color: Colors.city },
  { key: 'parking', label: 'Parking', emoji: '🅿️', color: Colors.success },
  { key: 'night', label: 'Night', emoji: '🌙', color: Colors.night },
  { key: 'rain', label: 'Rain', emoji: '🌧️', color: Colors.rain },
  { key: 'suburban', label: 'Suburban', emoji: '🏘️', color: Colors.accent },
];

type LogMode = 'list' | 'adding';

export default function LogScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuthStore();
  const { sessions, loadSessions, logSession, updateSession, deleteSession } = useDrivingStore();
  const { awardXP, updateStreak } = useGamificationStore();

  const [mode, setMode] = useState<LogMode>('list');
  const [selectedTypes, setSelectedTypes] = useState<DriveType[]>([]);
  const [startTime, setStartTime] = useState(new Date());
  const [endTime, setEndTime] = useState(new Date());
  const [supervisorName, setSupervisorName] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved'>('all');

  useEffect(() => {
    if (user) loadSessions(user.id);
  }, [user]);

  const toggleType = (type: DriveType) => {
    setSelectedTypes(prev =>
      prev.includes(type) ? prev.filter(t => t !== type) : [...prev, type],
    );
  };

  const handleSave = async () => {
    if (!user) return;
    if (endTime <= startTime) {
      Alert.alert('Invalid time', 'End time must be after start time');
      return;
    }

    setSaving(true);
    try {
      const durationMinutes = (endTime.getTime() - startTime.getTime()) / 1000 / 60;
      const isNight = selectedTypes.includes('night') || isNightTime(startTime);
      const isRain = selectedTypes.includes('rain');
      const isHighway = selectedTypes.includes('highway');

      const logged = await logSession({
        teenId: user.id,
        startTime: startTime.toISOString(),
        endTime: endTime.toISOString(),
        durationMinutes,
        distanceMiles: estimateDistance(durationMinutes, isHighway),
        avgSpeedMph: isHighway ? 60 : 30,
        maxSpeedMph: isHighway ? 75 : 45,
        driveTypes: selectedTypes,
        isNight,
        isRain,
        isHighway,
        supervisorName: supervisorName || undefined,
        notes: notes || undefined,
        autoDetected: false,
      });

      await awardXP(user.id, logged.xpEarned, 'Manual drive logged', 'driving');
      await updateStreak(user.id);

      setMode('list');
      resetForm();
    } catch {
      Alert.alert('Error', 'Failed to save drive. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const resetForm = () => {
    setSelectedTypes([]);
    setStartTime(new Date());
    setEndTime(new Date());
    setSupervisorName('');
    setNotes('');
  };

  const filteredSessions = sessions.filter(s => {
    if (filter === 'all') return true;
    if (filter === 'pending') return s.status === 'pending_approval';
    if (filter === 'approved') return s.status === 'approved';
    return true;
  });

  return (
    <View style={styles.container}>
      {mode === 'adding' ? (
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <ScrollView
            contentContainerStyle={[styles.formContent, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 32 }]}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.formHeader}>
              <TouchableOpacity onPress={() => { setMode('list'); resetForm(); }}>
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <Text style={styles.formTitle}>Log Drive</Text>
              <View style={{ width: 60 }} />
            </View>

            <Card style={styles.formCard}>
              {/* Time pickers */}
              <FormSection title="Start Time">
                <DateTimePicker
                  value={startTime}
                  mode="datetime"
                  onChange={(_, date) => date && setStartTime(date)}
                  style={styles.timePicker}
                />
              </FormSection>

              <View style={styles.divider} />

              <FormSection title="End Time">
                <DateTimePicker
                  value={endTime}
                  mode="datetime"
                  minimumDate={startTime}
                  onChange={(_, date) => date && setEndTime(date)}
                  style={styles.timePicker}
                />
              </FormSection>

              {/* Duration preview */}
              <View style={styles.durationPreview}>
                <Text style={styles.durationEmoji}>⏱️</Text>
                <Text style={styles.durationText}>
                  {formatDuration((endTime.getTime() - startTime.getTime()) / 1000 / 60)}
                </Text>
              </View>
            </Card>

            {/* Drive types */}
            <Card style={styles.typesCard}>
              <Text style={styles.sectionLabel}>Drive Types</Text>
              <Text style={styles.sectionHint}>Select all that apply</Text>
              <View style={styles.typesGrid}>
                {DRIVE_TYPE_OPTIONS.map(opt => {
                  const selected = selectedTypes.includes(opt.key);
                  return (
                    <TouchableOpacity
                      key={opt.key}
                      onPress={() => toggleType(opt.key)}
                      style={[
                        styles.typeChip,
                        selected && { backgroundColor: opt.color + '20', borderColor: opt.color },
                      ]}
                    >
                      <Text style={styles.typeEmoji}>{opt.emoji}</Text>
                      <Text style={[styles.typeLabel, selected && { color: opt.color }]}>
                        {opt.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </Card>

            {/* Supervisor */}
            <Card>
              <Text style={styles.sectionLabel}>Supervisor</Text>
              <TextInput
                style={styles.textField}
                placeholder="Parent / Guardian name"
                placeholderTextColor={Colors.gray400}
                value={supervisorName}
                onChangeText={setSupervisorName}
                autoCapitalize="words"
              />
            </Card>

            {/* Notes */}
            <Card>
              <Text style={styles.sectionLabel}>Notes (optional)</Text>
              <TextInput
                style={[styles.textField, styles.notesField]}
                placeholder="Any notes about this drive..."
                placeholderTextColor={Colors.gray400}
                value={notes}
                onChangeText={setNotes}
                multiline
                numberOfLines={3}
              />
            </Card>

            <Button
              label="Save Drive"
              onPress={handleSave}
              loading={saving}
              fullWidth
              size="lg"
            />
          </ScrollView>
        </KeyboardAvoidingView>
      ) : (
        <ScrollView
          style={styles.flex}
          contentContainerStyle={[styles.listContent, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 100 }]}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.listHeader}>
            <Text style={styles.listTitle}>Drive Log</Text>
            <Button
              label="+ Log Drive"
              onPress={() => setMode('adding')}
              size="sm"
            />
          </View>

          {/* Filter tabs */}
          <View style={styles.filterRow}>
            {(['all', 'pending', 'approved'] as const).map(f => (
              <TouchableOpacity
                key={f}
                onPress={() => setFilter(f)}
                style={[styles.filterChip, filter === f && styles.filterActive]}
              >
                <Text style={[styles.filterText, filter === f && styles.filterActiveText]}>
                  {f.charAt(0).toUpperCase() + f.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Sessions list */}
          {filteredSessions.length === 0 ? (
            <Card style={styles.emptyCard} bordered>
              <Text style={styles.emptyEmoji}>📋</Text>
              <Text style={styles.emptyTitle}>No drives here yet</Text>
              <Text style={styles.emptyText}>Log your first drive to start tracking progress!</Text>
            </Card>
          ) : (
            filteredSessions.map((session, i) => (
              <Animated.View key={session.id} entering={FadeInDown.delay(i * 40).springify()}>
                <SessionListCard session={session} />
              </Animated.View>
            ))
          )}
        </ScrollView>
      )}
    </View>
  );
}

function FormSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={fsStyles.container}>
      <Text style={fsStyles.title}>{title}</Text>
      {children}
    </View>
  );
}

function SessionListCard({ session }: { session: DrivingSession }) {
  const statusColors: Record<string, string> = {
    approved: Colors.success,
    pending_approval: Colors.warning,
    rejected: Colors.danger,
    pending_review: Colors.gray400,
  };
  const color = statusColors[session.status] ?? Colors.gray400;

  return (
    <Card style={slcStyles.card} onPress={() => {}}>
      <View style={slcStyles.header}>
        <Text style={slcStyles.date}>
          {format(new Date(session.startTime), 'EEE, MMM d')}
        </Text>
        <View style={[slcStyles.statusBadge, { backgroundColor: color + '20' }]}>
          <Text style={[slcStyles.statusText, { color }]}>
            {session.status.replace('_', ' ')}
          </Text>
        </View>
      </View>
      <View style={slcStyles.stats}>
        <StatPill emoji="⏱️" value={`${session.durationMinutes.toFixed(0)}m`} />
        <StatPill emoji="📍" value={`${session.distanceMiles.toFixed(1)}mi`} />
        <StatPill emoji="⭐" value={`+${session.xpEarned}XP`} />
        {session.isNight && <StatPill emoji="🌙" value="Night" />}
        {session.isHighway && <StatPill emoji="🛣️" value="Highway" />}
      </View>
      <Text style={slcStyles.time}>
        {format(new Date(session.startTime), 'h:mm a')} →{' '}
        {format(new Date(session.endTime), 'h:mm a')}
      </Text>
    </Card>
  );
}

function StatPill({ emoji, value }: { emoji: string; value: string }) {
  return (
    <View style={spStyles.pill}>
      <Text style={spStyles.emoji}>{emoji}</Text>
      <Text style={spStyles.value}>{value}</Text>
    </View>
  );
}

function isNightTime(date: Date): boolean {
  const h = date.getHours();
  return h < 6 || h >= 20;
}

function estimateDistance(minutes: number, isHighway: boolean): number {
  const avgSpeed = isHighway ? 60 : 25;
  return (minutes / 60) * avgSpeed;
}

function formatDuration(minutes: number): string {
  if (minutes <= 0) return '—';
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  if (h === 0) return `${m} min`;
  return `${h}h ${m}m`;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  flex: { flex: 1 },
  listContent: { paddingHorizontal: Spacing.base, gap: Spacing.md },
  listHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: Spacing.md },
  listTitle: { fontSize: Typography['2xl'], fontWeight: '800', color: Colors.gray900, letterSpacing: -0.5 },
  filterRow: { flexDirection: 'row', gap: Spacing.sm },
  filterChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.full,
    backgroundColor: Colors.white,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  filterActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  filterText: { fontSize: Typography.sm, fontWeight: '600', color: Colors.gray600 },
  filterActiveText: { color: Colors.white },
  emptyCard: { alignItems: 'center', gap: Spacing.sm, paddingVertical: Spacing['3xl'] },
  emptyEmoji: { fontSize: 36 },
  emptyTitle: { fontSize: Typography.base, fontWeight: '700', color: Colors.gray700 },
  emptyText: { fontSize: Typography.sm, color: Colors.gray400, textAlign: 'center' },
  formContent: { paddingHorizontal: Spacing.base, gap: Spacing.base },
  formHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.sm,
  },
  cancelText: { fontSize: Typography.base, color: Colors.danger, fontWeight: '600' },
  formTitle: { fontSize: Typography.base, fontWeight: '700', color: Colors.gray900 },
  formCard: { gap: Spacing.md },
  timePicker: { alignSelf: 'flex-start' },
  divider: { height: 1, backgroundColor: Colors.border },
  durationPreview: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.primarySoft,
    borderRadius: Radius.lg,
    padding: Spacing.md,
  },
  durationEmoji: { fontSize: 20 },
  durationText: { fontSize: Typography.base, fontWeight: '700', color: Colors.primary },
  typesCard: { gap: Spacing.md },
  sectionLabel: { fontSize: Typography.sm, fontWeight: '700', color: Colors.gray700 },
  sectionHint: { fontSize: Typography.xs, color: Colors.gray400, marginTop: -Spacing.sm },
  typesGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  typeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.full,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.white,
  },
  typeEmoji: { fontSize: 16 },
  typeLabel: { fontSize: Typography.sm, fontWeight: '600', color: Colors.gray600 },
  textField: {
    fontSize: Typography.base,
    color: Colors.gray900,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    backgroundColor: Colors.gray50,
    marginTop: Spacing.sm,
  },
  notesField: { minHeight: 80, textAlignVertical: 'top' },
});

const fsStyles = StyleSheet.create({
  container: { gap: Spacing.xs },
  title: { fontSize: Typography.sm, fontWeight: '600', color: Colors.gray600 },
});

const slcStyles = StyleSheet.create({
  card: { gap: Spacing.sm },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  date: { fontSize: Typography.base, fontWeight: '700', color: Colors.gray900 },
  statusBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 3,
    borderRadius: Radius.full,
  },
  statusText: { fontSize: Typography.xs, fontWeight: '600', textTransform: 'capitalize' },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  time: { fontSize: Typography.xs, color: Colors.gray400 },
});

const spStyles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: Colors.gray50,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 3,
    borderRadius: Radius.full,
  },
  emoji: { fontSize: 12 },
  value: { fontSize: Typography.xs, fontWeight: '600', color: Colors.gray700 },
});
