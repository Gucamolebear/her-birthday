import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  FadeIn,
  FadeOut,
  SlideInRight,
  SlideOutLeft,
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { useQuizStore } from '../../stores/quizStore';
import { useGamificationStore } from '../../stores/gamificationStore';
import { useAuthStore } from '../../stores/authStore';
import { Colors, Typography, Spacing, Radius } from '../../design/theme';
import type { QuestionCategory } from '../../types';

const { width } = Dimensions.get('window');

type QuizPhase = 'menu' | 'active' | 'result';

const CATEGORIES: { key: QuestionCategory; label: string; emoji: string; color: string }[] = [
  { key: 'signs', label: 'Road Signs', emoji: '🚦', color: Colors.danger },
  { key: 'rules', label: 'Rules', emoji: '📋', color: Colors.primary },
  { key: 'safety', label: 'Safety', emoji: '🦺', color: Colors.success },
  { key: 'right_of_way', label: 'Right of Way', emoji: '➡️', color: Colors.accent },
  { key: 'parking', label: 'Parking', emoji: '🅿️', color: Colors.night },
  { key: 'highway', label: 'Highway', emoji: '🛣️', color: Colors.highway },
  { key: 'alcohol', label: 'Alcohol & DUI', emoji: '🚫', color: Colors.danger },
  { key: 'emergencies', label: 'Emergencies', emoji: '🆘', color: Colors.warning },
  { key: 'speed_limits', label: 'Speed Limits', emoji: '⚡', color: Colors.success },
  { key: 'pedestrians', label: 'Pedestrians', emoji: '🚶', color: Colors.city },
];

export default function QuizScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuthStore();
  const { currentSession, stats, startPracticeQuiz, startMockExam, answerQuestion, nextQuestion, finishQuiz, resetSession, loadStats } = useQuizStore();
  const { awardXP } = useGamificationStore();

  const [phase, setPhase] = useState<QuizPhase>('menu');
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [showAnswer, setShowAnswer] = useState(false);
  const [finalScore, setFinalScore] = useState(0);
  const [xpEarned, setXPEarned] = useState(0);

  useEffect(() => {
    if (user) loadStats(user.id);
  }, [user]);

  useEffect(() => {
    if (currentSession && phase !== 'active') setPhase('active');
  }, [currentSession]);

  const handleSelectAnswer = async (index: number) => {
    if (showAnswer || !currentSession) return;

    const correct = index === currentSession.questions[currentSession.currentIndex].correctIndex;
    setSelectedAnswer(index);
    setShowAnswer(true);
    answerQuestion(index);

    if (correct) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  };

  const handleNext = () => {
    if (!currentSession) return;
    const isLast = currentSession.currentIndex >= currentSession.totalQuestions - 1;

    setSelectedAnswer(null);
    setShowAnswer(false);

    if (isLast) {
      handleFinish();
    } else {
      nextQuestion();
    }
  };

  const handleFinish = async () => {
    if (!currentSession || !user) return;
    const { xpEarned: xp, score } = await finishQuiz(user.id);
    await awardXP(user.id, xp, 'Quiz completed', 'quiz');
    setFinalScore(score);
    setXPEarned(xp);
    setPhase('result');
  };

  const handleRestart = () => {
    resetSession();
    setPhase('menu');
    setSelectedAnswer(null);
    setShowAnswer(false);
  };

  // ─── Menu ────────────────────────────────────────────────────────────────

  if (phase === 'menu') {
    return (
      <ScrollView
        style={styles.container}
        contentContainerStyle={[styles.menuContent, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 100 }]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.menuTitle}>DMV Prep</Text>
        <Text style={styles.menuSubtitle}>Practice makes perfect 📚</Text>

        {stats && (
          <Card style={styles.statsCard}>
            <View style={styles.statsRow}>
              <StatItem label="Quizzes" value={String(stats.totalAttempted)} emoji="📝" />
              <StatItem label="Best Score" value={`${stats.bestScore.toFixed(0)}%`} emoji="🏆" />
              <StatItem label="Avg Score" value={`${stats.averageScore.toFixed(0)}%`} emoji="📊" />
            </View>
          </Card>
        )}

        {/* Mock Exam CTA */}
        <TouchableOpacity
          onPress={() => { if (user) startMockExam(user.id, user.state); }}
          activeOpacity={0.85}
        >
          <LinearGradient
            colors={[Colors.primaryDark, Colors.primary]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.mockExamCard}
          >
            <View>
              <Text style={styles.mockExamLabel}>MOCK EXAM</Text>
              <Text style={styles.mockExamTitle}>Full DMV Practice Test</Text>
              <Text style={styles.mockExamDesc}>25 questions · 30 min · All categories</Text>
            </View>
            <Text style={styles.mockExamEmoji}>📋</Text>
          </LinearGradient>
        </TouchableOpacity>

        {/* Category Grid */}
        <Text style={styles.sectionTitle}>Practice by Category</Text>
        <View style={styles.categoryGrid}>
          {CATEGORIES.map(cat => (
            <TouchableOpacity
              key={cat.key}
              style={styles.categoryCard}
              onPress={() => { if (user) startPracticeQuiz(user.id, cat.key, 10); }}
              activeOpacity={0.8}
            >
              <View style={[styles.categoryIcon, { backgroundColor: `${cat.color}18` }]}>
                <Text style={styles.categoryEmoji}>{cat.emoji}</Text>
              </View>
              <Text style={styles.categoryLabel}>{cat.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    );
  }

  // ─── Result ──────────────────────────────────────────────────────────────

  if (phase === 'result') {
    const passed = finalScore >= 70;
    return (
      <Animated.View entering={FadeIn} style={[styles.container, styles.resultContainer, { paddingTop: insets.top, paddingBottom: insets.bottom + 32 }]}>
        <LinearGradient
          colors={passed ? [Colors.successSoft, Colors.white] : [Colors.dangerSoft, Colors.white]}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.resultContent}>
          <Text style={styles.resultEmoji}>{passed ? '🎉' : '📚'}</Text>
          <Text style={styles.resultTitle}>{passed ? 'Nicely done!' : 'Keep studying!'}</Text>
          <Text style={styles.resultScore} numberOfLines={1}>
            {finalScore.toFixed(0)}%
          </Text>
          <Text style={styles.resultPassed} style={{ color: passed ? Colors.success : Colors.danger }}>
            {passed ? 'Passed' : 'Not quite — keep practicing!'}
          </Text>

          <Card style={styles.resultStats}>
            <View style={styles.statsRow}>
              <StatItem label="Correct" value={`${currentSession?.score ?? 0}`} emoji="✅" />
              <StatItem label="Wrong" value={`${(currentSession?.totalQuestions ?? 0) - (currentSession?.score ?? 0)}`} emoji="❌" />
              <StatItem label="XP Earned" value={`+${xpEarned}`} emoji="⭐" />
            </View>
          </Card>

          <View style={styles.resultActions}>
            <Button label="Practice Again" onPress={handleRestart} fullWidth size="lg" />
            <Button
              label="Back to Menu"
              onPress={() => { resetSession(); setPhase('menu'); }}
              variant="outline"
              fullWidth
            />
          </View>
        </View>
      </Animated.View>
    );
  }

  // ─── Active Quiz ─────────────────────────────────────────────────────────

  if (!currentSession) return null;

  const question = currentSession.questions[currentSession.currentIndex];
  const progress = (currentSession.currentIndex + 1) / currentSession.totalQuestions;
  const isLast = currentSession.currentIndex >= currentSession.totalQuestions - 1;

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Progress bar */}
      <View style={styles.progressBar}>
        <Animated.View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
      </View>

      <ScrollView
        style={styles.flex}
        contentContainerStyle={[styles.quizContent, { paddingBottom: insets.bottom + 100 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Counter */}
        <View style={styles.quizHeader}>
          <Text style={styles.quizCounter}>
            {currentSession.currentIndex + 1} / {currentSession.totalQuestions}
          </Text>
          <View style={[styles.difficultyBadge, { backgroundColor: difficultyColor(question.difficulty) + '20' }]}>
            <Text style={[styles.difficultyText, { color: difficultyColor(question.difficulty) }]}>
              {question.difficulty.toUpperCase()}
            </Text>
          </View>
        </View>

        {/* Category chip */}
        <View style={styles.categoryChip}>
          <Text style={styles.categoryChipText}>
            {CATEGORIES.find(c => c.key === question.category)?.emoji} {' '}
            {CATEGORIES.find(c => c.key === question.category)?.label ?? question.category}
          </Text>
        </View>

        {/* Question */}
        <Animated.View key={currentSession.currentIndex} entering={SlideInRight} exiting={SlideOutLeft}>
          <Text style={styles.questionText}>{question.question}</Text>
        </Animated.View>

        {/* Options */}
        <View style={styles.options}>
          {question.options.map((option, i) => {
            const isSelected = selectedAnswer === i;
            const isCorrect = i === question.correctIndex;
            let optionStyle = styles.option;
            let labelStyle = styles.optionText;

            if (showAnswer) {
              if (isCorrect) {
                optionStyle = { ...optionStyle, ...styles.optionCorrect } as typeof optionStyle;
                labelStyle = { ...labelStyle, ...styles.optionCorrectText } as typeof labelStyle;
              } else if (isSelected && !isCorrect) {
                optionStyle = { ...optionStyle, ...styles.optionWrong } as typeof optionStyle;
                labelStyle = { ...labelStyle, ...styles.optionWrongText } as typeof labelStyle;
              }
            } else if (isSelected) {
              optionStyle = { ...optionStyle, ...styles.optionSelected } as typeof optionStyle;
            }

            return (
              <TouchableOpacity
                key={i}
                onPress={() => handleSelectAnswer(i)}
                disabled={showAnswer}
                style={optionStyle}
                activeOpacity={0.8}
              >
                <View style={styles.optionLetter}>
                  <Text style={styles.optionLetterText}>
                    {String.fromCharCode(65 + i)}
                  </Text>
                </View>
                <Text style={[styles.optionText, labelStyle]} numberOfLines={3}>
                  {option}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Explanation */}
        {showAnswer && (
          <Animated.View entering={FadeIn} style={styles.explanation}>
            <Text style={styles.explanationTitle}>
              {selectedAnswer === question.correctIndex ? '✅ Correct!' : '❌ Not quite'}
            </Text>
            <Text style={styles.explanationText}>{question.explanation}</Text>
          </Animated.View>
        )}

        {/* Next button */}
        {showAnswer && (
          <Animated.View entering={FadeIn} style={styles.nextAction}>
            <Button
              label={isLast ? 'See Results' : 'Next Question →'}
              onPress={handleNext}
              fullWidth
              size="lg"
            />
          </Animated.View>
        )}
      </ScrollView>
    </View>
  );
}

function StatItem({ label, value, emoji }: { label: string; value: string; emoji: string }) {
  return (
    <View style={{ alignItems: 'center', gap: 4 }}>
      <Text style={{ fontSize: 20 }}>{emoji}</Text>
      <Text style={{ fontSize: Typography.lg, fontWeight: '700', color: Colors.gray900 }}>{value}</Text>
      <Text style={{ fontSize: Typography.xs, color: Colors.gray500 }}>{label}</Text>
    </View>
  );
}

function difficultyColor(d: string) {
  if (d === 'easy') return Colors.success;
  if (d === 'medium') return Colors.warning;
  return Colors.danger;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  flex: { flex: 1 },
  menuContent: {
    paddingHorizontal: Spacing.base,
    gap: Spacing.base,
  },
  menuTitle: {
    fontSize: Typography['2xl'],
    fontWeight: '800',
    color: Colors.gray900,
    letterSpacing: -0.5,
  },
  menuSubtitle: {
    fontSize: Typography.base,
    color: Colors.gray500,
    marginTop: -Spacing.sm,
  },
  statsCard: { padding: Spacing.base },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  mockExamCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: Radius['2xl'],
    padding: Spacing.xl,
  },
  mockExamLabel: {
    fontSize: Typography.xs,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.7)',
    letterSpacing: 1.5,
    marginBottom: Spacing.xs,
  },
  mockExamTitle: {
    fontSize: Typography.lg,
    fontWeight: '800',
    color: Colors.white,
    letterSpacing: -0.3,
  },
  mockExamDesc: {
    fontSize: Typography.sm,
    color: 'rgba(255,255,255,0.7)',
    marginTop: Spacing.xs,
  },
  mockExamEmoji: { fontSize: 48 },
  sectionTitle: {
    fontSize: Typography.md,
    fontWeight: '700',
    color: Colors.gray900,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
  },
  categoryCard: {
    width: '47%',
    backgroundColor: Colors.white,
    borderRadius: Radius.xl,
    padding: Spacing.base,
    alignItems: 'center',
    gap: Spacing.sm,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  categoryIcon: {
    width: 52,
    height: 52,
    borderRadius: Radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryEmoji: { fontSize: 26 },
  categoryLabel: {
    fontSize: Typography.sm,
    fontWeight: '600',
    color: Colors.gray700,
    textAlign: 'center',
  },
  progressBar: {
    height: 4,
    backgroundColor: Colors.gray100,
  },
  progressFill: {
    height: '100%',
    backgroundColor: Colors.primary,
    borderRadius: Radius.full,
  },
  quizContent: {
    paddingHorizontal: Spacing.base,
    paddingTop: Spacing.base,
    gap: Spacing.base,
  },
  quizHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  quizCounter: {
    fontSize: Typography.sm,
    fontWeight: '600',
    color: Colors.gray500,
  },
  difficultyBadge: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: Radius.full,
  },
  difficultyText: {
    fontSize: Typography.xs,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  categoryChip: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.primarySoft,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: Radius.full,
  },
  categoryChipText: {
    fontSize: Typography.sm,
    color: Colors.primary,
    fontWeight: '600',
  },
  questionText: {
    fontSize: Typography.lg,
    fontWeight: '700',
    color: Colors.gray900,
    lineHeight: Typography.lg * 1.4,
  },
  options: { gap: Spacing.sm },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.white,
    borderRadius: Radius.xl,
    padding: Spacing.base,
    borderWidth: 2,
    borderColor: Colors.border,
  },
  optionSelected: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primarySoft,
  },
  optionCorrect: {
    borderColor: Colors.success,
    backgroundColor: Colors.successSoft,
  },
  optionWrong: {
    borderColor: Colors.danger,
    backgroundColor: Colors.dangerSoft,
  },
  optionLetter: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.gray100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionLetterText: {
    fontSize: Typography.sm,
    fontWeight: '700',
    color: Colors.gray700,
  },
  optionText: {
    flex: 1,
    fontSize: Typography.base,
    color: Colors.gray800,
    lineHeight: Typography.base * 1.4,
  },
  optionCorrectText: { color: Colors.success, fontWeight: '600' },
  optionWrongText: { color: Colors.danger, fontWeight: '600' },
  explanation: {
    backgroundColor: Colors.primarySoft,
    borderRadius: Radius.xl,
    padding: Spacing.base,
    gap: Spacing.sm,
    borderLeftWidth: 3,
    borderLeftColor: Colors.primary,
  },
  explanationTitle: {
    fontSize: Typography.base,
    fontWeight: '700',
    color: Colors.gray900,
  },
  explanationText: {
    fontSize: Typography.sm,
    color: Colors.gray700,
    lineHeight: Typography.sm * 1.6,
  },
  nextAction: { marginTop: Spacing.sm },
  resultContainer: { flex: 1 },
  resultContent: {
    flex: 1,
    padding: Spacing['2xl'],
    justifyContent: 'center',
    alignItems: 'center',
    gap: Spacing.lg,
  },
  resultEmoji: { fontSize: 64 },
  resultTitle: {
    fontSize: Typography['2xl'],
    fontWeight: '800',
    color: Colors.gray900,
  },
  resultScore: {
    fontSize: 80,
    fontWeight: '800',
    color: Colors.primary,
    letterSpacing: -3,
  },
  resultPassed: {
    fontSize: Typography.base,
    fontWeight: '600',
  },
  resultStats: { width: '100%', padding: Spacing.base },
  resultActions: { width: '100%', gap: Spacing.md },
});
