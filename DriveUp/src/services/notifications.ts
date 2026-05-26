import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import { supabase } from './supabase';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export const NotificationService = {
  async registerForPushNotifications(): Promise<string | null> {
    if (!Device.isDevice) return null;

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') return null;

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'DriveUp',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#5B4FE9',
      });

      await Notifications.setNotificationChannelAsync('approvals', {
        name: 'Drive Approvals',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#22C55E',
      });
    }

    const token = await Notifications.getExpoPushTokenAsync({
      projectId: 'your-eas-project-id',
    });
    return token.data;
  },

  async saveToken(userId: string, token: string): Promise<void> {
    await supabase.from('push_tokens').upsert({
      user_id: userId,
      token,
      platform: Platform.OS,
      updated_at: new Date().toISOString(),
    });
  },

  async schedulePracticeReminder(hour: number, minute: number): Promise<string> {
    await Notifications.cancelAllScheduledNotificationsAsync();

    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: '🚗 Time to practice!',
        body: "Don't break your streak — hop in the car for a quick session.",
        data: { type: 'practice_reminder' },
      },
      trigger: {
        hour,
        minute,
        repeats: true,
      } as Notifications.CalendarNotificationTrigger,
    });

    return id;
  },

  async scheduleWeeklyGoalReminder(): Promise<void> {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: '🎯 Weekly goal check-in',
        body: "You're almost at the end of the week — check your progress!",
        data: { type: 'weekly_goal' },
      },
      trigger: {
        weekday: 7, // Sunday
        hour: 18,
        minute: 0,
        repeats: true,
      } as Notifications.CalendarNotificationTrigger,
    });
  },

  async sendApprovalRequest(parentToken: string, sessionId: string, teenName: string): Promise<void> {
    await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        to: parentToken,
        title: `🚗 ${teenName} logged a drive`,
        body: 'Tap to review and approve their driving session.',
        data: { type: 'approval_request', sessionId },
        channelId: 'approvals',
      }),
    });
  },

  async sendApprovalResult(teenToken: string, approved: boolean, parentName: string): Promise<void> {
    await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        to: teenToken,
        title: approved ? '✅ Drive approved!' : '❌ Drive not approved',
        body: approved
          ? `${parentName} approved your driving session. Hours counted!`
          : `${parentName} didn't approve this session. Tap to see details.`,
        data: { type: 'approval_result', approved },
      }),
    });
  },

  async sendStreakAlert(token: string, streakDays: number): Promise<void> {
    await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        to: token,
        title: `🔥 ${streakDays}-day streak!`,
        body: 'Amazing consistency. Keep it up!',
        data: { type: 'streak' },
      }),
    });
  },

  async sendMilestoneAlert(token: string, milestone: string): Promise<void> {
    await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        to: token,
        title: '🎉 Milestone unlocked!',
        body: milestone,
        data: { type: 'milestone' },
      }),
    });
  },
};
