import type { Achievement } from '../types';

export const ACHIEVEMENTS: Achievement[] = [
  // First Steps
  {
    id: 'first_drive',
    title: 'First Drive',
    description: 'Log your very first driving session',
    icon: '🚗',
    category: 'milestone',
    xpReward: 100,
    rarity: 'common',
    requirement: { type: 'sessions', value: 1 },
  },
  {
    id: 'first_quiz',
    title: 'Quiz Rookie',
    description: 'Complete your first DMV practice quiz',
    icon: '📝',
    category: 'quiz',
    xpReward: 50,
    rarity: 'common',
    requirement: { type: 'quiz_score', value: 1 },
  },

  // Hours milestones
  {
    id: 'hours_5',
    title: 'Getting Started',
    description: 'Log 5 hours of practice driving',
    icon: '⏱️',
    category: 'hours',
    xpReward: 150,
    rarity: 'common',
    requirement: { type: 'hours', value: 5 },
  },
  {
    id: 'hours_10',
    title: 'Double Digits',
    description: 'Log 10 hours of practice driving',
    icon: '🔟',
    category: 'hours',
    xpReward: 200,
    rarity: 'common',
    requirement: { type: 'hours', value: 10 },
  },
  {
    id: 'hours_25',
    title: 'Quarter Century',
    description: 'Log 25 hours of practice driving',
    icon: '⚡',
    category: 'hours',
    xpReward: 350,
    rarity: 'rare',
    requirement: { type: 'hours', value: 25 },
  },
  {
    id: 'hours_50',
    title: 'Halfway Hero',
    description: 'Log 50 hours of practice driving',
    icon: '🏅',
    category: 'hours',
    xpReward: 500,
    rarity: 'rare',
    requirement: { type: 'hours', value: 50 },
  },
  {
    id: 'hours_100',
    title: 'Century Club',
    description: 'Log 100 hours of practice driving',
    icon: '💯',
    category: 'hours',
    xpReward: 1000,
    rarity: 'epic',
    requirement: { type: 'hours', value: 100 },
  },

  // Streaks
  {
    id: 'streak_3',
    title: 'On a Roll',
    description: 'Practice 3 days in a row',
    icon: '🔥',
    category: 'streak',
    xpReward: 75,
    rarity: 'common',
    requirement: { type: 'streak', value: 3 },
  },
  {
    id: 'streak_7',
    title: 'Week Warrior',
    description: 'Practice 7 days in a row',
    icon: '💪',
    category: 'streak',
    xpReward: 200,
    rarity: 'rare',
    requirement: { type: 'streak', value: 7 },
  },
  {
    id: 'streak_30',
    title: 'Dedicated Driver',
    description: 'Practice 30 days in a row',
    icon: '🌟',
    category: 'streak',
    xpReward: 750,
    rarity: 'epic',
    requirement: { type: 'streak', value: 30 },
  },

  // Night Driving
  {
    id: 'night_first',
    title: 'Night Owl',
    description: 'Complete your first night driving session',
    icon: '🌙',
    category: 'night',
    xpReward: 150,
    rarity: 'common',
    requirement: { type: 'hours', value: 1, category: 'night' },
  },
  {
    id: 'night_5',
    title: 'Darkness Tamed',
    description: 'Log 5 hours of night driving',
    icon: '🌌',
    category: 'night',
    xpReward: 300,
    rarity: 'rare',
    requirement: { type: 'hours', value: 5, category: 'night' },
  },

  // Highway
  {
    id: 'highway_first',
    title: 'Highway Bound',
    description: 'Complete your first highway driving session',
    icon: '🛣️',
    category: 'highway',
    xpReward: 150,
    rarity: 'common',
    requirement: { type: 'hours', value: 1, category: 'highway' },
  },
  {
    id: 'highway_100miles',
    title: 'Road Runner',
    description: 'Drive 100 miles on the highway',
    icon: '🚀',
    category: 'highway',
    xpReward: 400,
    rarity: 'rare',
    requirement: { type: 'distance', value: 100, category: 'highway' },
  },

  // Quiz
  {
    id: 'quiz_perfect',
    title: 'Perfect Score',
    description: 'Score 100% on a practice quiz',
    icon: '🎯',
    category: 'quiz',
    xpReward: 250,
    rarity: 'rare',
    requirement: { type: 'quiz_score', value: 100 },
  },
  {
    id: 'quiz_master',
    title: 'DMV Master',
    description: 'Complete 50 practice quizzes',
    icon: '🏆',
    category: 'quiz',
    xpReward: 500,
    rarity: 'epic',
    requirement: { type: 'quiz_score', value: 50 },
  },

  // Distance
  {
    id: 'distance_500',
    title: 'Explorer',
    description: 'Drive a total of 500 miles',
    icon: '🗺️',
    category: 'distance',
    xpReward: 400,
    rarity: 'rare',
    requirement: { type: 'distance', value: 500 },
  },
  {
    id: 'distance_1000',
    title: 'Road Warrior',
    description: 'Drive a total of 1,000 miles',
    icon: '🏁',
    category: 'distance',
    xpReward: 750,
    rarity: 'epic',
    requirement: { type: 'distance', value: 1000 },
  },

  // Legendary
  {
    id: 'license_ready',
    title: 'License Ready',
    description: 'Complete all required practice hours for your state',
    icon: '🎓',
    category: 'milestone',
    xpReward: 2000,
    rarity: 'legendary',
    requirement: { type: 'hours', value: 1, category: 'state_complete' },
  },
];

export const LEVEL_CONFIG = [
  { level: 1, title: 'Permit Rookie', xpRequired: 0, badge: '🐣' },
  { level: 2, title: 'Parking Lot Pro', xpRequired: 500, badge: '🚗' },
  { level: 3, title: 'Neighborhood Navigator', xpRequired: 1200, badge: '🗺️' },
  { level: 4, title: 'Street Smart', xpRequired: 2500, badge: '⚡' },
  { level: 5, title: 'City Driver', xpRequired: 4500, badge: '🏙️' },
  { level: 6, title: 'Highway Cruiser', xpRequired: 7000, badge: '🛣️' },
  { level: 7, title: 'Road Captain', xpRequired: 10000, badge: '🧭' },
  { level: 8, title: 'Night Rider', xpRequired: 14000, badge: '🌙' },
  { level: 9, title: 'All-Weather Driver', xpRequired: 19000, badge: '🌧️' },
  { level: 10, title: 'License Legend', xpRequired: 25000, badge: '🏆' },
];

export function getLevelForXP(xp: number): typeof LEVEL_CONFIG[0] {
  let current = LEVEL_CONFIG[0];
  for (const lvl of LEVEL_CONFIG) {
    if (xp >= lvl.xpRequired) current = lvl;
    else break;
  }
  return current;
}

export function getXPToNextLevel(xp: number): { current: number; required: number; percent: number } {
  const currentLvl = getLevelForXP(xp);
  const nextLvl = LEVEL_CONFIG.find(l => l.level === currentLvl.level + 1);
  if (!nextLvl) return { current: xp - currentLvl.xpRequired, required: 0, percent: 1 };
  const current = xp - currentLvl.xpRequired;
  const required = nextLvl.xpRequired - currentLvl.xpRequired;
  return { current, required, percent: current / required };
}
