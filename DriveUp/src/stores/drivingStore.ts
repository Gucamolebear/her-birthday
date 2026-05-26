import { create } from 'zustand';
import { supabase } from '../services/supabase';
import type { DrivingSession, LiveSession, DriveType, HoursProgress, TrackingPoint } from '../types';
import { getStateRequirement } from '../data/stateRequirements';

interface DrivingState {
  sessions: DrivingSession[];
  liveSession: LiveSession;
  pendingApprovals: DrivingSession[];
  hoursProgress: HoursProgress | null;
  isLoading: boolean;

  startTracking: () => void;
  stopTracking: () => Promise<DrivingSession | null>;
  addTrackingPoint: (point: TrackingPoint) => void;
  loadSessions: (teenId: string) => Promise<void>;
  logSession: (session: Partial<DrivingSession>) => Promise<DrivingSession>;
  updateSession: (id: string, updates: Partial<DrivingSession>) => Promise<void>;
  deleteSession: (id: string) => Promise<void>;
  requestApproval: (sessionId: string, parentId: string) => Promise<void>;
  loadProgress: (teenId: string, state: string) => Promise<void>;
  calculateXP: (session: Partial<DrivingSession>) => number;
}

const INITIAL_LIVE: LiveSession = {
  isTracking: false,
  currentSpeed: 0,
  totalDistance: 0,
  duration: 0,
  points: [],
  detectedDriveTypes: [],
};

export const useDrivingStore = create<DrivingState>((set, get) => ({
  sessions: [],
  liveSession: INITIAL_LIVE,
  pendingApprovals: [],
  hoursProgress: null,
  isLoading: false,

  startTracking: () => {
    set({
      liveSession: {
        ...INITIAL_LIVE,
        isTracking: true,
        startTime: new Date(),
      },
    });
  },

  addTrackingPoint: (point) => {
    const { liveSession } = get();
    if (!liveSession.isTracking) return;

    const points = [...liveSession.points, point];
    let distance = liveSession.totalDistance;

    if (points.length > 1) {
      const prev = points[points.length - 2];
      distance += haversineDistance(
        prev.latitude, prev.longitude,
        point.latitude, point.longitude,
      );
    }

    const detectedTypes = detectDriveTypes(point, liveSession.detectedDriveTypes);
    const duration = liveSession.startTime
      ? (Date.now() - liveSession.startTime.getTime()) / 1000 / 60
      : 0;

    set({
      liveSession: {
        ...liveSession,
        points,
        totalDistance: distance,
        currentSpeed: point.speed * 2.237, // m/s to mph
        detectedDriveTypes: detectedTypes,
        duration,
      },
    });
  },

  stopTracking: async () => {
    const { liveSession } = get();
    if (!liveSession.isTracking || !liveSession.startTime) return null;

    const endTime = new Date();
    const durationMinutes = (endTime.getTime() - liveSession.startTime.getTime()) / 1000 / 60;

    if (durationMinutes < 2) {
      set({ liveSession: INITIAL_LIVE });
      return null;
    }

    const avgSpeed = liveSession.points.length > 0
      ? liveSession.points.reduce((sum, p) => sum + p.speed, 0) / liveSession.points.length * 2.237
      : 0;

    const maxSpeed = Math.max(...liveSession.points.map(p => p.speed * 2.237), 0);
    const isNight = isNightTime(liveSession.startTime);

    const partial: Partial<DrivingSession> = {
      startTime: liveSession.startTime.toISOString(),
      endTime: endTime.toISOString(),
      durationMinutes,
      distanceMiles: liveSession.totalDistance,
      avgSpeedMph: avgSpeed,
      maxSpeedMph: maxSpeed,
      driveTypes: liveSession.detectedDriveTypes,
      isNight,
      isRain: liveSession.detectedDriveTypes.includes('rain'),
      isHighway: liveSession.detectedDriveTypes.includes('highway'),
      autoDetected: true,
    };

    set({ liveSession: INITIAL_LIVE });
    return partial as DrivingSession;
  },

  loadSessions: async (teenId) => {
    set({ isLoading: true });
    try {
      const { data } = await supabase
        .from('driving_sessions')
        .select('*')
        .eq('teen_id', teenId)
        .order('start_time', { ascending: false });

      if (data) {
        set({ sessions: data.map(mapSession) });
      }
    } finally {
      set({ isLoading: false });
    }
  },

  logSession: async (session) => {
    const xpEarned = get().calculateXP(session);
    const { data, error } = await supabase
      .from('driving_sessions')
      .insert({
        teen_id: session.teenId,
        start_time: session.startTime,
        end_time: session.endTime,
        duration_minutes: session.durationMinutes,
        distance_miles: session.distanceMiles,
        avg_speed_mph: session.avgSpeedMph,
        max_speed_mph: session.maxSpeedMph,
        drive_types: session.driveTypes ?? [],
        is_night: session.isNight ?? false,
        is_rain: session.isRain ?? false,
        is_highway: session.isHighway ?? false,
        notes: session.notes,
        supervisor_name: session.supervisorName,
        xp_earned: xpEarned,
        status: 'pending_approval',
        auto_detected: session.autoDetected ?? false,
      })
      .select()
      .single();

    if (error) throw error;

    const mapped = mapSession(data);
    set(state => ({ sessions: [mapped, ...state.sessions] }));
    return mapped;
  },

  updateSession: async (id, updates) => {
    const { error } = await supabase
      .from('driving_sessions')
      .update({
        notes: updates.notes,
        supervisor_name: updates.supervisorName,
        drive_types: updates.driveTypes,
        is_night: updates.isNight,
        is_rain: updates.isRain,
        is_highway: updates.isHighway,
      })
      .eq('id', id);

    if (error) throw error;

    set(state => ({
      sessions: state.sessions.map(s => s.id === id ? { ...s, ...updates } : s),
    }));
  },

  deleteSession: async (id) => {
    const { error } = await supabase.from('driving_sessions').delete().eq('id', id);
    if (error) throw error;
    set(state => ({ sessions: state.sessions.filter(s => s.id !== id) }));
  },

  requestApproval: async (sessionId, parentId) => {
    const { error } = await supabase.from('drive_approvals').insert({
      session_id: sessionId,
      parent_id: parentId,
      status: 'pending',
    });
    if (error) throw error;
  },

  loadProgress: async (teenId, state) => {
    const req = getStateRequirement(state);
    if (!req) return;

    const { data: sessions } = await supabase
      .from('driving_sessions')
      .select('*')
      .eq('teen_id', teenId)
      .eq('status', 'approved');

    if (!sessions) return;

    const totalMinutes = sessions.reduce((sum, s) => sum + s.duration_minutes, 0);
    const nightMinutes = sessions
      .filter(s => s.is_night)
      .reduce((sum, s) => sum + s.duration_minutes, 0);
    const rainMinutes = sessions
      .filter(s => s.is_rain)
      .reduce((sum, s) => sum + s.duration_minutes, 0);

    set({
      hoursProgress: {
        totalCompleted: totalMinutes / 60,
        totalRequired: req.totalHoursRequired,
        nightCompleted: nightMinutes / 60,
        nightRequired: req.nightHoursRequired,
        weatherCompleted: rainMinutes / 60,
        weatherRequired: req.weatherHoursRequired,
        sessionsCompleted: sessions.length,
        sessionsRequired: req.minimumSessions,
      },
    });
  },

  calculateXP: (session) => {
    let xp = 50; // base
    xp += Math.floor((session.durationMinutes ?? 0) / 5) * 10;
    xp += Math.floor((session.distanceMiles ?? 0) / 5) * 5;
    if (session.isNight) xp += 30;
    if (session.isRain) xp += 25;
    if (session.isHighway) xp += 20;
    return xp;
  },
}));

// ─── Helpers ─────────────────────────────────────────────────────────────────

function mapSession(data: Record<string, unknown>): DrivingSession {
  return {
    id: data.id as string,
    teenId: data.teen_id as string,
    startTime: data.start_time as string,
    endTime: data.end_time as string,
    durationMinutes: data.duration_minutes as number,
    distanceMiles: data.distance_miles as number,
    avgSpeedMph: data.avg_speed_mph as number,
    maxSpeedMph: data.max_speed_mph as number,
    driveTypes: (data.drive_types as DriveType[]) ?? [],
    isNight: data.is_night as boolean,
    isRain: data.is_rain as boolean,
    isHighway: data.is_highway as boolean,
    notes: data.notes as string | undefined,
    supervisorName: data.supervisor_name as string | undefined,
    xpEarned: data.xp_earned as number,
    status: data.status as DrivingSession['status'],
    autoDetected: data.auto_detected as boolean,
    createdAt: data.created_at as string,
    updatedAt: data.updated_at as string,
  };
}

function haversineDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 3959; // Earth radius in miles
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function toRad(deg: number) { return deg * (Math.PI / 180); }

function isNightTime(date: Date): boolean {
  const hour = date.getHours();
  return hour < 6 || hour >= 20;
}

function detectDriveTypes(point: TrackingPoint, existing: DriveType[]): DriveType[] {
  const types = new Set(existing);
  const speedMph = point.speed * 2.237;
  if (speedMph > 55) types.add('highway');
  else if (speedMph > 20 && speedMph <= 55) types.add('city');
  return Array.from(types);
}
