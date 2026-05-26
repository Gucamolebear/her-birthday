// ─── User & Auth ────────────────────────────────────────────────────────────

export type UserRole = 'teen' | 'parent';

export interface User {
  id: string;
  email: string;
  role: UserRole;
  firstName: string;
  lastName: string;
  avatarUrl?: string;
  state: string;
  createdAt: string;
  updatedAt: string;
}

export interface TeenProfile {
  id: string;
  userId: string;
  permitDate?: string;
  targetLicenseDate?: string;
  parentIds: string[];
  currentLevel: number;
  totalXP: number;
  streakDays: number;
  lastActiveDate?: string;
  subscriptionTier: SubscriptionTier;
}

export interface ParentProfile {
  id: string;
  userId: string;
  teenIds: string[];
  notificationPreferences: NotificationPreferences;
}

export interface LinkedPair {
  parentId: string;
  teenId: string;
  linkCode: string;
  status: 'pending' | 'active';
  linkedAt: string;
}

// ─── Driving Session ─────────────────────────────────────────────────────────

export type DriveType = 'highway' | 'city' | 'parking' | 'night' | 'rain' | 'suburban' | 'rural';
export type SessionStatus = 'active' | 'pending_review' | 'pending_approval' | 'approved' | 'rejected';

export interface DrivingSession {
  id: string;
  teenId: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  distanceMiles: number;
  avgSpeedMph: number;
  maxSpeedMph: number;
  driveTypes: DriveType[];
  isNight: boolean;
  isRain: boolean;
  isHighway: boolean;
  startLocation?: GeoPoint;
  endLocation?: GeoPoint;
  routePolyline?: string;
  notes?: string;
  supervisorName?: string;
  xpEarned: number;
  status: SessionStatus;
  autoDetected: boolean;
  approvalId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface GeoPoint {
  latitude: number;
  longitude: number;
}

export interface TrackingPoint {
  latitude: number;
  longitude: number;
  timestamp: number;
  speed: number;
  altitude?: number;
  accuracy: number;
}

export interface LiveSession {
  isTracking: boolean;
  startTime?: Date;
  currentSpeed: number;
  totalDistance: number;
  duration: number;
  points: TrackingPoint[];
  detectedDriveTypes: DriveType[];
}

// ─── Approval ────────────────────────────────────────────────────────────────

export interface DriveApproval {
  id: string;
  sessionId: string;
  teenId: string;
  parentId: string;
  status: 'pending' | 'approved' | 'rejected';
  parentNote?: string;
  requestedAt: string;
  respondedAt?: string;
}

// ─── State Requirements ──────────────────────────────────────────────────────

export interface StateRequirement {
  stateCode: string;
  stateName: string;
  totalHoursRequired: number;
  nightHoursRequired: number;
  weatherHoursRequired: number;
  minimumSessions: number;
  permitAgeYears: number;
  licenseAgeYears: number;
  holdingPeriodMonths: number;
  supervisorMustBeAge: number;
  additionalNotes?: string[];
}

export interface HoursProgress {
  totalCompleted: number;
  totalRequired: number;
  nightCompleted: number;
  nightRequired: number;
  weatherCompleted: number;
  weatherRequired: number;
  sessionsCompleted: number;
  sessionsRequired: number;
}

// ─── Gamification ────────────────────────────────────────────────────────────

export type SkillCategory =
  | 'parking'
  | 'lane_changes'
  | 'highway'
  | 'defensive'
  | 'night_driving'
  | 'parallel_parking'
  | 'merging'
  | 'emergency'
  | 'city'
  | 'navigation';

export interface Skill {
  id: string;
  category: SkillCategory;
  name: string;
  description: string;
  level: number; // 0-5
  xpToNextLevel: number;
  currentXP: number;
  unlockedAt?: string;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  category: string;
  xpReward: number;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  unlockedAt?: string;
  progress?: number; // 0-1 for partial progress
  requirement: AchievementRequirement;
}

export interface AchievementRequirement {
  type: 'sessions' | 'hours' | 'streak' | 'skill_level' | 'quiz_score' | 'distance';
  value: number;
  category?: string;
}

export interface XPEvent {
  id: string;
  teenId: string;
  amount: number;
  reason: string;
  category: 'driving' | 'quiz' | 'streak' | 'achievement' | 'bonus';
  createdAt: string;
}

export interface LevelConfig {
  level: number;
  title: string;
  xpRequired: number;
  rewards: string[];
  badge: string;
}

export interface WeeklyGoal {
  id: string;
  teenId: string;
  weekStart: string;
  targetHours: number;
  completedHours: number;
  targetSessions: number;
  completedSessions: number;
  targetQuizzes: number;
  completedQuizzes: number;
  completed: boolean;
  xpBonus: number;
}

// ─── DMV Quiz ─────────────────────────────────────────────────────────────────

export type QuestionCategory =
  | 'signs'
  | 'rules'
  | 'safety'
  | 'parking'
  | 'highway'
  | 'alcohol'
  | 'emergencies'
  | 'right_of_way'
  | 'speed_limits'
  | 'pedestrians';

export type QuestionDifficulty = 'easy' | 'medium' | 'hard';

export interface QuizQuestion {
  id: string;
  stateCode: string | 'all';
  category: QuestionCategory;
  difficulty: QuestionDifficulty;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  imageUrl?: string;
}

export interface QuizSession {
  id: string;
  teenId: string;
  questions: QuizQuestion[];
  answers: (number | null)[];
  currentIndex: number;
  score: number;
  totalQuestions: number;
  timeLimit?: number;
  startedAt: string;
  completedAt?: string;
  xpEarned: number;
  isMockExam: boolean;
}

export interface QuizStats {
  totalAttempted: number;
  totalCorrect: number;
  byCategory: Record<QuestionCategory, { attempted: number; correct: number }>;
  weakCategories: QuestionCategory[];
  strongCategories: QuestionCategory[];
  bestScore: number;
  averageScore: number;
}

export interface Flashcard {
  id: string;
  front: string;
  back: string;
  category: QuestionCategory;
  imageUrl?: string;
  difficulty: QuestionDifficulty;
}

// ─── Subscription ────────────────────────────────────────────────────────────

export type SubscriptionTier = 'free' | 'premium';

export interface Subscription {
  id: string;
  userId: string;
  tier: SubscriptionTier;
  stripeCustomerId?: string;
  stripeSubscriptionId?: string;
  currentPeriodStart?: string;
  currentPeriodEnd?: string;
  cancelAtPeriodEnd: boolean;
  status: 'active' | 'canceled' | 'past_due' | 'trialing';
}

// ─── Notifications ────────────────────────────────────────────────────────────

export interface NotificationPreferences {
  practiceReminders: boolean;
  parentApprovals: boolean;
  goalStreaks: boolean;
  testPrepReminders: boolean;
  milestoneAlerts: boolean;
  reminderTime?: string; // HH:MM format
}

export interface PushNotification {
  id: string;
  userId: string;
  title: string;
  body: string;
  data?: Record<string, string>;
  sentAt: string;
  read: boolean;
}

// ─── AI Coach ────────────────────────────────────────────────────────────────

export interface CoachingInsight {
  id: string;
  sessionId: string;
  teenId: string;
  summary: string;
  highlights: string[];
  recommendations: string[];
  generatedAt: string;
}

// ─── Navigation ──────────────────────────────────────────────────────────────

export type RootStackParamList = {
  '(auth)': undefined;
  '(teen)': undefined;
  '(parent)': undefined;
};

export type AuthStackParamList = {
  welcome: undefined;
  login: undefined;
  signup: { role?: UserRole };
  'forgot-password': undefined;
  onboarding: { role: UserRole };
  'link-account': undefined;
};

export type TeenTabParamList = {
  home: undefined;
  drive: undefined;
  log: undefined;
  quiz: undefined;
  achievements: undefined;
};

export type ParentTabParamList = {
  dashboard: undefined;
  approvals: undefined;
  progress: undefined;
  insights: undefined;
};
