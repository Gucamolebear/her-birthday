import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { Platform } from 'react-native';
import type { TrackingPoint } from '../types';

export const BACKGROUND_TRACKING_TASK = 'DRIVEUP_BACKGROUND_TRACKING';
const MIN_DRIVING_SPEED_MPH = 8;
const MIN_TRACKING_DURATION_MS = 2 * 60 * 1000; // 2 minutes

type TrackingCallback = (point: TrackingPoint) => void;
type DriveDetectedCallback = () => void;

let trackingCallback: TrackingCallback | null = null;
let driveDetectedCallback: DriveDetectedCallback | null = null;
let speedBuffer: number[] = [];
let trackingStartTime: number | null = null;

export const GPSTrackingService = {
  async requestPermissions(): Promise<boolean> {
    const { status: foreground } = await Location.requestForegroundPermissionsAsync();
    if (foreground !== 'granted') return false;

    if (Platform.OS !== 'web') {
      const { status: background } = await Location.requestBackgroundPermissionsAsync();
      return background === 'granted';
    }

    return true;
  },

  async startForegroundTracking(
    onPoint: TrackingCallback,
    onDriveDetected?: DriveDetectedCallback,
  ): Promise<void> {
    trackingCallback = onPoint;
    driveDetectedCallback = onDriveDetected ?? null;

    await Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.BestForNavigation,
        timeInterval: 2000,
        distanceInterval: 10,
      },
      (location) => {
        const point: TrackingPoint = {
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
          timestamp: location.timestamp,
          speed: Math.max(0, location.coords.speed ?? 0),
          altitude: location.coords.altitude ?? undefined,
          accuracy: location.coords.accuracy ?? 0,
        };

        trackingCallback?.(point);
        monitorAutoDetection(point);
      },
    );
  },

  async startBackgroundTracking(): Promise<void> {
    const isRegistered = await TaskManager.isTaskRegisteredAsync(BACKGROUND_TRACKING_TASK);
    if (!isRegistered) return;

    await Location.startLocationUpdatesAsync(BACKGROUND_TRACKING_TASK, {
      accuracy: Location.Accuracy.Balanced,
      timeInterval: 10000,
      distanceInterval: 50,
      showsBackgroundLocationIndicator: true,
      foregroundService: {
        notificationTitle: 'DriveUp is tracking your drive',
        notificationBody: 'Tap to open app',
        notificationColor: '#5B4FE9',
      },
    });
  },

  async stopBackgroundTracking(): Promise<void> {
    const isRegistered = await TaskManager.isTaskRegisteredAsync(BACKGROUND_TRACKING_TASK);
    if (isRegistered) {
      await Location.stopLocationUpdatesAsync(BACKGROUND_TRACKING_TASK);
    }
  },

  async getCurrentLocation(): Promise<Location.LocationObject | null> {
    try {
      return await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
    } catch {
      return null;
    }
  },

  calculateDistance(points: TrackingPoint[]): number {
    if (points.length < 2) return 0;
    let total = 0;
    for (let i = 1; i < points.length; i++) {
      total += haversine(
        points[i - 1].latitude, points[i - 1].longitude,
        points[i].latitude, points[i].longitude,
      );
    }
    return total;
  },

  isDriving(speedMph: number): boolean {
    return speedMph >= MIN_DRIVING_SPEED_MPH;
  },
};

function monitorAutoDetection(point: TrackingPoint) {
  const speedMph = point.speed * 2.237;
  speedBuffer.push(speedMph);
  if (speedBuffer.length > 10) speedBuffer.shift();

  const avgSpeed = speedBuffer.reduce((a, b) => a + b, 0) / speedBuffer.length;

  if (avgSpeed >= MIN_DRIVING_SPEED_MPH) {
    if (!trackingStartTime) {
      trackingStartTime = Date.now();
    } else if (Date.now() - trackingStartTime >= MIN_TRACKING_DURATION_MS) {
      driveDetectedCallback?.();
      trackingStartTime = null;
      speedBuffer = [];
    }
  } else {
    trackingStartTime = null;
  }
}

function haversine(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 3959;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
    Math.cos((lat2 * Math.PI) / 180) *
    Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// Background task definition — must be at module level
if (Platform.OS !== 'web') {
  TaskManager.defineTask(BACKGROUND_TRACKING_TASK, ({ data, error }: TaskManager.TaskManagerTaskBody<{ locations?: Location.LocationObject[] }>) => {
    if (error) {
      console.warn('Background tracking error:', error);
      return;
    }
    const locations = data?.locations ?? [];
    for (const location of locations) {
      const point: TrackingPoint = {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        timestamp: location.timestamp,
        speed: Math.max(0, location.coords.speed ?? 0),
        accuracy: location.coords.accuracy ?? 0,
      };
      trackingCallback?.(point);
    }
  });
}
