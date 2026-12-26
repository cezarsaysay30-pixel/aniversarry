export interface DashboardResponse {
  kpis: {
    totalVisitors: number;
    uniqueVisitors: number;
    returningVisitors: number;
    newVisitors: number;
    identifiedVisitors: number;
    anonymousVisitors: number;
    totalSessions: number;
    totalVideoPlays: number;
    avgSessionDuration: number;
    totalWatchSeconds: number;
  };
  charts: {
    dailyVisitors: { date: string; visitors: number }[];
    videoEngagement: { video_id: string; plays: number; watchSeconds: number }[];
  };
}

export interface VisitorRow {
  id: string;
  visitor_uuid: string;
  instagram_user_id: string | null;
  instagram_username: string | null;
  identification_status: 'anonymous' | 'identified' | 'disconnected';
  consent_choice: string;
  first_visit_at: string;
  last_visit_at: string;
  last_activity_at: string;
  total_visits: number;
  sessions_count: number;
  video_plays: number;
  watch_time_seconds: number;
  visitor_status: 'new' | 'returning';
}

export interface VisitorDetailResponse {
  visitor: {
    id: string;
    visitor_uuid: string;
    instagram_user_id: string | null;
    instagram_username: string | null;
    identification_status: string;
    consent_choice: string;
    consent_timestamp: string | null;
    first_visit_at: string;
    last_visit_at: string;
    total_visits: number;
  };
  summary: {
    totalSessions: number;
    avgSessionDuration: number;
    totalVideoPlays: number;
    totalWatchSeconds: number;
  };
  instagramConnections: {
    instagram_user_id: string;
    instagram_username: string;
    connection_status: string;
    connected_at: string;
    disconnected_at: string | null;
    token_expiration_at: string | null;
  }[];
  videosWatched: {
    video_id: string;
    plays: number;
    replays: number;
    completed: number;
    watchSeconds: number;
    completionPercentage: number;
    lastWatchedAt: string;
  }[];
  recentEvents: {
    id: string;
    event_type: string;
    event_metadata: Record<string, unknown>;
    created_at: string;
  }[];
}

export interface VideoAnalyticsResponse {
  summary: {
    totalPlays: number;
    uniqueViewers: number;
    avgCompletionRate: number;
    totalWatchSeconds: number;
    mostWatched: string | null;
    mostReplayed: string | null;
    completedPlays: number;
    abandonedPlays: number;
  };
  videos: {
    video_id: string;
    duration: number;
    plays: number;
    replays: number;
    uniqueViewers: number;
    completedPlays: number;
    abandonedPlays: number;
    totalWatchSeconds: number;
    avgWatchSeconds: number;
    avgCompletion: number;
    viewers: {
      visitorId: string;
      label: string;
      isIdentified: boolean;
      plays: number;
      watchSeconds: number;
      maxCompletion: number;
      lastWatchedAt: string;
    }[];
  }[];
}

export interface SettingsResponse {
  settings: {
    consent_enabled?: boolean;
    consent_message?: string;
    session_inactivity_minutes?: number;
    data_retention_days?: number;
    video_tracking_enabled?: boolean;
  };
  integrationStatus: {
    supabaseConnected: boolean;
    metaAppConfigured: boolean;
    oauthRedirectConfigured: boolean;
    tokenEncryptionConfigured: boolean;
    activeInstagramConnections: number;
  };
}
