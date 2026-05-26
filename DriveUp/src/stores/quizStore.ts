import { create } from 'zustand';
import { supabase } from '../services/supabase';
import type { QuizSession, QuizQuestion, QuizStats, QuestionCategory } from '../types';
import { getRandomQuestions, getMockExamQuestions } from '../data/quizQuestions';

interface QuizState {
  currentSession: QuizSession | null;
  stats: QuizStats | null;
  isLoading: boolean;

  startPracticeQuiz: (teenId: string, category?: QuestionCategory, count?: number) => void;
  startMockExam: (teenId: string, stateCode?: string) => void;
  answerQuestion: (answerIndex: number) => void;
  nextQuestion: () => void;
  finishQuiz: (teenId: string) => Promise<{ xpEarned: number; score: number }>;
  loadStats: (teenId: string) => Promise<void>;
  resetSession: () => void;
}

export const useQuizStore = create<QuizState>((set, get) => ({
  currentSession: null,
  stats: null,
  isLoading: false,

  startPracticeQuiz: (teenId, category, count = 10) => {
    const questions = getRandomQuestions(count);
    set({
      currentSession: {
        id: generateId(),
        teenId,
        questions,
        answers: new Array(questions.length).fill(null),
        currentIndex: 0,
        score: 0,
        totalQuestions: questions.length,
        startedAt: new Date().toISOString(),
        xpEarned: 0,
        isMockExam: false,
      },
    });
  },

  startMockExam: (teenId, stateCode = 'all') => {
    const questions = getMockExamQuestions(stateCode);
    set({
      currentSession: {
        id: generateId(),
        teenId,
        questions,
        answers: new Array(questions.length).fill(null),
        currentIndex: 0,
        score: 0,
        totalQuestions: questions.length,
        timeLimit: 30 * 60, // 30 minutes in seconds
        startedAt: new Date().toISOString(),
        xpEarned: 0,
        isMockExam: true,
      },
    });
  },

  answerQuestion: (answerIndex) => {
    const { currentSession } = get();
    if (!currentSession) return;

    const { currentIndex, questions, answers } = currentSession;
    const isCorrect = answerIndex === questions[currentIndex].correctIndex;

    const newAnswers = [...answers];
    newAnswers[currentIndex] = answerIndex;

    set({
      currentSession: {
        ...currentSession,
        answers: newAnswers,
        score: currentSession.score + (isCorrect ? 1 : 0),
      },
    });
  },

  nextQuestion: () => {
    const { currentSession } = get();
    if (!currentSession) return;
    set({
      currentSession: {
        ...currentSession,
        currentIndex: Math.min(currentSession.currentIndex + 1, currentSession.totalQuestions - 1),
      },
    });
  },

  finishQuiz: async (teenId) => {
    const { currentSession } = get();
    if (!currentSession) return { xpEarned: 0, score: 0 };

    const scorePercent = (currentSession.score / currentSession.totalQuestions) * 100;
    const xpEarned = calculateQuizXP(currentSession.score, currentSession.totalQuestions, currentSession.isMockExam);

    const completedSession = {
      ...currentSession,
      completedAt: new Date().toISOString(),
      xpEarned,
    };

    await supabase.from('quiz_sessions').insert({
      id: currentSession.id,
      teen_id: teenId,
      question_ids: currentSession.questions.map(q => q.id),
      answers: currentSession.answers,
      score: currentSession.score,
      total_questions: currentSession.totalQuestions,
      is_mock_exam: currentSession.isMockExam,
      started_at: currentSession.startedAt,
      completed_at: completedSession.completedAt,
      xp_earned: xpEarned,
    });

    // Update category stats
    const categoryUpdates: Record<string, { correct: number; total: number }> = {};
    currentSession.questions.forEach((q, i) => {
      if (!categoryUpdates[q.category]) {
        categoryUpdates[q.category] = { correct: 0, total: 0 };
      }
      categoryUpdates[q.category].total++;
      if (currentSession.answers[i] === q.correctIndex) {
        categoryUpdates[q.category].correct++;
      }
    });

    set({ currentSession: completedSession });
    return { xpEarned, score: scorePercent };
  },

  loadStats: async (teenId) => {
    const { data: sessions } = await supabase
      .from('quiz_sessions')
      .select('*')
      .eq('teen_id', teenId);

    if (!sessions || sessions.length === 0) {
      set({
        stats: {
          totalAttempted: 0,
          totalCorrect: 0,
          byCategory: {} as QuizStats['byCategory'],
          weakCategories: [],
          strongCategories: [],
          bestScore: 0,
          averageScore: 0,
        },
      });
      return;
    }

    const totalAttempted = sessions.reduce((sum, s) => sum + s.total_questions, 0);
    const totalCorrect = sessions.reduce((sum, s) => sum + s.score, 0);
    const scores = sessions.map(s => (s.score / s.total_questions) * 100);
    const bestScore = Math.max(...scores);
    const averageScore = scores.reduce((a, b) => a + b, 0) / scores.length;

    set({
      stats: {
        totalAttempted,
        totalCorrect,
        byCategory: {} as QuizStats['byCategory'],
        weakCategories: [],
        strongCategories: [],
        bestScore,
        averageScore,
      },
    });
  },

  resetSession: () => set({ currentSession: null }),
}));

function calculateQuizXP(score: number, total: number, isMockExam: boolean): number {
  const percent = score / total;
  const base = isMockExam ? 100 : 30;
  const bonus = percent >= 0.9 ? 50 : percent >= 0.7 ? 20 : 0;
  return Math.floor(base * percent + bonus);
}

function generateId(): string {
  return Math.random().toString(36).substring(2) + Date.now().toString(36);
}
