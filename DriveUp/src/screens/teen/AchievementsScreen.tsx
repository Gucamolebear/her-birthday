import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { Card } from '../../components/ui/Card';
import { useGamificationStore } from '../../stores/gamificationStore';
import { ACHIEVEMENTS } from '../../data/achievements';
import { Colors, Typography, Spacing, Radius } from '../../design/theme';
import type { Achievement } from '../../types';

const RARITY_COLORS = {
  common: Colors.gray400,
  rare: Colors.primary,
  epic: '#9333EA',
  legendary: Colors.xpGold,
};

const RARITY_BG = {
  common: Colors.gray100,
  rare: Colors.primarySoft,
  epic: '#F3E8FF',
  legendary: '#FEF9C3',
};

export default function AchievementsScreen() {
  const insets = useSafeAreaInsets();
  const { unlockedAchievements, skills, totalXP, level } = useGamificationStore();
  const [activeTab, setActiveTab] = useState<'achievements' | 'skills'>('achievements');

  const unlockedIds = new Set(unlockedAchievements.map(a => a.id));
  const allAchievements = ACHIEVEMENTS;

  const byRarity = {
    legendary: allAchievements.filter(a => a.rarity === 'legendary'),
    epic: allAchievements.filter(a => a.rarity === 'epic'),
    rare: allAchievements.filter(a => a.rarity === 'rare'),
    common: allAchievements.filter(a => a.rarity === 'common'),
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 100 }]}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <Animated.View entering={FadeInDown.delay(0).springify()} style={styles.header}>
        <Text style={styles.title}>Achievements</Text>
        <Text style={styles.subtitle}>
          {unlockedAchievements.length} / {ACHIEVEMENTS.length} unlocked
        </Text>
      </Animated.View>

      {/* Level card */}
      <Animated.View entering={FadeInDown.delay(80).springify()}>
        <LinearGradient
          colors={[Colors.primaryDark, Colors.primary]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.levelCard}
        >
          <View style={styles.levelLeft}>
            <Text style={styles.levelBadge}>{level.badge}</Text>
            <View>
              <Text style={styles.levelNum}>Level {level.level}</Text>
              <Text style={styles.levelTitle}>{level.title}</Text>
            </View>
          </View>
          <View style={styles.levelRight}>
            <Text style={styles.totalXP}>{totalXP.toLocaleString()} XP</Text>
            <Text style={styles.totalXPLabel}>Total earned</Text>
          </View>
        </LinearGradient>
      </Animated.View>

      {/* Tab switch */}
      <Animated.View entering={FadeInDown.delay(140).springify()} style={styles.tabBar}>
        {['achievements', 'skills'].map(tab => (
          <TouchableOpacity
            key={tab}
            onPress={() => setActiveTab(tab as typeof activeTab)}
            style={[styles.tab, activeTab === tab && styles.tabActive]}
          >
            <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>
              {tab === 'achievements' ? '🏆 Achievements' : '🎯 Skills'}
            </Text>
          </TouchableOpacity>
        ))}
      </Animated.View>

      {activeTab === 'achievements' ? (
        <>
          {(['legendary', 'epic', 'rare', 'common'] as const).map((rarity, ri) => (
            <Animated.View key={rarity} entering={FadeInDown.delay(200 + ri * 60).springify()} style={styles.raritySection}>
              <View style={styles.rarityHeader}>
                <View style={[styles.rarityDot, { backgroundColor: RARITY_COLORS[rarity] }]} />
                <Text style={[styles.rarityTitle, { color: RARITY_COLORS[rarity] }]}>
                  {rarity.charAt(0).toUpperCase() + rarity.slice(1)}
                </Text>
                <Text style={styles.rarityCount}>
                  {byRarity[rarity].filter(a => unlockedIds.has(a.id)).length}/{byRarity[rarity].length}
                </Text>
              </View>
              <View style={styles.achievementGrid}>
                {byRarity[rarity].map(achievement => (
                  <AchievementCard
                    key={achievement.id}
                    achievement={achievement}
                    unlocked={unlockedIds.has(achievement.id)}
                    rarity={rarity}
                  />
                ))}
              </View>
            </Animated.View>
          ))}
        </>
      ) : (
        <Animated.View entering={FadeInUp.delay(200).springify()} style={styles.skillsContent}>
          {skills.map((skill, i) => (
            <Animated.View key={skill.id} entering={FadeInDown.delay(i * 50).springify()}>
              <SkillRow skill={skill} />
            </Animated.View>
          ))}
        </Animated.View>
      )}
    </ScrollView>
  );
}

function AchievementCard({ achievement, unlocked, rarity }: { achievement: Achievement; unlocked: boolean; rarity: Achievement['rarity'] }) {
  return (
    <View style={[
      styles.achievementCard,
      { backgroundColor: unlocked ? RARITY_BG[rarity] : Colors.gray50 },
      !unlocked && styles.lockedCard,
    ]}>
      <Text style={[styles.achievementIcon, !unlocked && styles.lockedIcon]}>
        {unlocked ? achievement.icon : '🔒'}
      </Text>
      <Text style={[styles.achievementTitle, !unlocked && styles.lockedText]} numberOfLines={2}>
        {achievement.title}
      </Text>
      <Text style={[styles.achievementXP, { color: RARITY_COLORS[rarity] }]}>
        +{achievement.xpReward} XP
      </Text>
    </View>
  );
}

function SkillRow({ skill }: { skill: import('../../types').Skill }) {
  const skillEmojis: Record<string, string> = {
    parking: '🅿️',
    lane_changes: '↔️',
    highway: '🛣️',
    defensive: '🛡️',
    night_driving: '🌙',
    parallel_parking: '🚗',
    merging: '🔀',
    emergency: '🆘',
    city: '🏙️',
    navigation: '🧭',
  };

  const pct = skill.level >= 5 ? 1 : skill.currentXP / skill.xpToNextLevel;

  return (
    <Card style={skillStyles.row} padded={false}>
      <View style={skillStyles.content}>
        <View style={skillStyles.left}>
          <View style={[skillStyles.icon, { backgroundColor: Colors.primarySoft }]}>
            <Text style={skillStyles.emoji}>{skillEmojis[skill.category] ?? '⭐'}</Text>
          </View>
          <View style={skillStyles.info}>
            <Text style={skillStyles.name}>{skill.name}</Text>
            <Text style={skillStyles.desc}>{skill.description}</Text>
          </View>
        </View>
        <View style={skillStyles.levelBadge}>
          <Text style={skillStyles.levelText}>Lv.{skill.level}</Text>
        </View>
      </View>

      {/* XP bar */}
      <View style={skillStyles.xpBarWrapper}>
        <View style={skillStyles.xpTrack}>
          <View style={[skillStyles.xpFill, { width: `${pct * 100}%` }]} />
        </View>
        {skill.level < 5 && (
          <Text style={skillStyles.xpLabel}>
            {skill.currentXP}/{skill.xpToNextLevel} XP
          </Text>
        )}
        {skill.level >= 5 && (
          <Text style={[skillStyles.xpLabel, { color: Colors.xpGold }]}>MAX</Text>
        )}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { paddingHorizontal: Spacing.base, gap: Spacing.base },
  header: { paddingVertical: Spacing.md },
  title: {
    fontSize: Typography['2xl'],
    fontWeight: '800',
    color: Colors.gray900,
    letterSpacing: -0.5,
  },
  subtitle: { fontSize: Typography.base, color: Colors.gray500 },
  levelCard: {
    borderRadius: Radius['2xl'],
    padding: Spacing.xl,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  levelLeft: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  levelBadge: { fontSize: 36 },
  levelNum: { fontSize: Typography.lg, fontWeight: '800', color: Colors.white },
  levelTitle: { fontSize: Typography.sm, color: 'rgba(255,255,255,0.7)' },
  levelRight: { alignItems: 'flex-end' },
  totalXP: { fontSize: Typography.xl, fontWeight: '800', color: Colors.white },
  totalXPLabel: { fontSize: Typography.xs, color: 'rgba(255,255,255,0.6)' },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: Colors.white,
    borderRadius: Radius.xl,
    padding: 4,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  tab: {
    flex: 1,
    paddingVertical: Spacing.sm,
    alignItems: 'center',
    borderRadius: Radius.lg,
  },
  tabActive: { backgroundColor: Colors.primary },
  tabText: { fontSize: Typography.sm, fontWeight: '600', color: Colors.gray500 },
  tabTextActive: { color: Colors.white },
  raritySection: { gap: Spacing.md },
  rarityHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  rarityDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  rarityTitle: {
    fontSize: Typography.base,
    fontWeight: '700',
    flex: 1,
  },
  rarityCount: {
    fontSize: Typography.sm,
    color: Colors.gray400,
    fontWeight: '500',
  },
  achievementGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
  },
  achievementCard: {
    width: '30.5%',
    alignItems: 'center',
    borderRadius: Radius.xl,
    padding: Spacing.md,
    gap: Spacing.xs,
    minHeight: 110,
    justifyContent: 'center',
  },
  lockedCard: {
    opacity: 0.5,
  },
  achievementIcon: { fontSize: 28 },
  lockedIcon: { opacity: 0.5 },
  achievementTitle: {
    fontSize: Typography.xs,
    fontWeight: '600',
    color: Colors.gray700,
    textAlign: 'center',
  },
  lockedText: { color: Colors.gray400 },
  achievementXP: {
    fontSize: Typography.xs,
    fontWeight: '700',
  },
  skillsContent: { gap: Spacing.md },
});

const skillStyles = StyleSheet.create({
  row: {
    overflow: 'hidden',
    borderRadius: Radius.xl,
    gap: 0,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.base,
    paddingBottom: Spacing.md,
  },
  left: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  icon: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: { fontSize: 22 },
  info: { gap: 2 },
  name: { fontSize: Typography.base, fontWeight: '700', color: Colors.gray900 },
  desc: { fontSize: Typography.xs, color: Colors.gray500 },
  levelBadge: {
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: Radius.full,
  },
  levelText: { fontSize: Typography.xs, fontWeight: '700', color: Colors.white },
  xpBarWrapper: {
    paddingHorizontal: Spacing.base,
    paddingBottom: Spacing.base,
    gap: 4,
  },
  xpTrack: {
    height: 6,
    backgroundColor: Colors.gray100,
    borderRadius: Radius.full,
    overflow: 'hidden',
  },
  xpFill: {
    height: '100%',
    backgroundColor: Colors.primary,
    borderRadius: Radius.full,
  },
  xpLabel: {
    fontSize: Typography.xs,
    color: Colors.gray400,
    fontWeight: '500',
  },
});
