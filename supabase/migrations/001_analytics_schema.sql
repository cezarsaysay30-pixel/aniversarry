-- ============================================================================
-- ONE YEAR WITH NAZZY — VISITOR IDENTIFICATION & PRIVATE ANALYTICS SCHEMA
-- Target: Supabase PostgreSQL
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- Trigger helper for updated_at timestamps
-- ----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- TABLE 1: visitors
-- ----------------------------------------------------------------------------
create table if not exists public.visitors (
  id uuid primary key default gen_random_uuid(),
  visitor_uuid uuid not null unique,
  instagram_user_id text,
  instagram_username text,
  identification_status text not null default 'anonymous'
    check (identification_status in ('anonymous', 'identified', 'disconnected')),
  consent_choice text not null default 'pending'
    check (consent_choice in ('pending', 'accepted', 'declined', 'withdrawn')),
  consent_timestamp timestamptz,
  first_visit_at timestamptz not null default now(),
  last_visit_at timestamptz not null default now(),
  total_visits integer not null default 1 check (total_visits >= 0),
  total_sessions integer not null default 0 check (total_sessions >= 0),
  last_activity_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_visitors_instagram_user_id on public.visitors (instagram_user_id);
create index if not exists idx_visitors_instagram_username on public.visitors (lower(instagram_username));
create index if not exists idx_visitors_identification_status on public.visitors (identification_status);
create index if not exists idx_visitors_last_activity_at on public.visitors (last_activity_at desc);

drop trigger if exists trg_visitors_updated_at on public.visitors;
create trigger trg_visitors_updated_at
  before update on public.visitors
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- TABLE 2: sessions
-- ----------------------------------------------------------------------------
create table if not exists public.sessions (
  id uuid primary key default gen_random_uuid(),
  visitor_id uuid not null references public.visitors(id) on delete cascade,
  session_uuid uuid not null unique,
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  duration_seconds integer not null default 0 check (duration_seconds >= 0),
  last_activity_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists idx_sessions_visitor_id on public.sessions (visitor_id);
create index if not exists idx_sessions_started_at on public.sessions (started_at desc);

-- ----------------------------------------------------------------------------
-- TABLE 3: visitor_events
-- ----------------------------------------------------------------------------
create table if not exists public.visitor_events (
  id uuid primary key default gen_random_uuid(),
  visitor_id uuid not null references public.visitors(id) on delete cascade,
  session_id uuid references public.sessions(id) on delete set null,
  event_type text not null,
  event_metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_visitor_events_visitor_id on public.visitor_events (visitor_id);
create index if not exists idx_visitor_events_session_id on public.visitor_events (session_id);
create index if not exists idx_visitor_events_event_type on public.visitor_events (event_type);
create index if not exists idx_visitor_events_created_at on public.visitor_events (created_at desc);

-- ----------------------------------------------------------------------------
-- TABLE 4: video_analytics
-- ----------------------------------------------------------------------------
create table if not exists public.video_analytics (
  id uuid primary key default gen_random_uuid(),
  visitor_id uuid not null references public.visitors(id) on delete cascade,
  session_id uuid references public.sessions(id) on delete set null,
  video_id text not null,
  event_type text not null
    check (event_type in ('started', 'paused', 'resumed', 'progress', 'completed', 'replayed')),
  playback_position numeric(10, 2) not null default 0 check (playback_position >= 0),
  video_duration numeric(10, 2) not null default 0 check (video_duration >= 0),
  completion_percentage numeric(5, 2) not null default 0 check (completion_percentage >= 0 and completion_percentage <= 100),
  watched_seconds_delta numeric(10, 2) not null default 0 check (watched_seconds_delta >= 0),
  created_at timestamptz not null default now()
);

create index if not exists idx_video_analytics_visitor_id on public.video_analytics (visitor_id);
create index if not exists idx_video_analytics_video_id on public.video_analytics (video_id);
create index if not exists idx_video_analytics_event_type on public.video_analytics (event_type);
create index if not exists idx_video_analytics_created_at on public.video_analytics (created_at desc);

-- ----------------------------------------------------------------------------
-- TABLE 5: consent_records
-- ----------------------------------------------------------------------------
create table if not exists public.consent_records (
  id uuid primary key default gen_random_uuid(),
  visitor_id uuid not null references public.visitors(id) on delete cascade,
  consent_type text not null default 'instagram_identification',
  consent_value text not null check (consent_value in ('accepted', 'declined', 'withdrawn')),
  consent_timestamp timestamptz not null default now(),
  withdrawn_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_consent_records_visitor_id on public.consent_records (visitor_id);
create index if not exists idx_consent_records_timestamp on public.consent_records (consent_timestamp desc);

-- ----------------------------------------------------------------------------
-- TABLE 6: instagram_connections
-- Note: encrypted_access_token is strictly server-side (AES-256-GCM) and never returned to clients.
-- ----------------------------------------------------------------------------
create table if not exists public.instagram_connections (
  id uuid primary key default gen_random_uuid(),
  visitor_id uuid not null references public.visitors(id) on delete cascade,
  instagram_user_id text not null,
  instagram_username text not null,
  connection_status text not null default 'connected'
    check (connection_status in ('connected', 'disconnected', 'expired', 'revoked')),
  connected_at timestamptz not null default now(),
  disconnected_at timestamptz,
  token_expiration_at timestamptz,
  encrypted_access_token text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (visitor_id, instagram_user_id)
);

create index if not exists idx_ig_connections_visitor_id on public.instagram_connections (visitor_id);
create index if not exists idx_ig_connections_ig_user_id on public.instagram_connections (instagram_user_id);
create index if not exists idx_ig_connections_status on public.instagram_connections (connection_status);

drop trigger if exists trg_ig_connections_updated_at on public.instagram_connections;
create trigger trg_ig_connections_updated_at
  before update on public.instagram_connections
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- SUPPORT TABLE: oauth_states (Serverless CSRF state validation for Instagram OAuth)
-- ----------------------------------------------------------------------------
create table if not exists public.oauth_states (
  state text primary key,
  visitor_uuid uuid not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);

create index if not exists idx_oauth_states_expires_at on public.oauth_states (expires_at);

-- ----------------------------------------------------------------------------
-- SUPPORT TABLE: app_settings (Private Admin Settings)
-- ----------------------------------------------------------------------------
create table if not exists public.app_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

insert into public.app_settings (key, value)
values
  ('consent_enabled', 'true'::jsonb),
  ('consent_message', '"Would you like to share your Instagram identity with us? It''s completely optional. You can continue anonymously if you prefer."'::jsonb),
  ('session_inactivity_minutes', '30'::jsonb),
  ('data_retention_days', '365'::jsonb),
  ('video_tracking_enabled', 'true'::jsonb)
on conflict (key) do nothing;

-- ----------------------------------------------------------------------------
-- ROW LEVEL SECURITY (RLS)
-- Strict deny-by-default for anon/authenticated browser clients.
-- All public ingestion and admin queries run exclusively via server-side API
-- routes using the Supabase Service Role key (which bypasses RLS safely).
-- ----------------------------------------------------------------------------
alter table public.visitors enable row level security;
alter table public.sessions enable row level security;
alter table public.visitor_events enable row level security;
alter table public.video_analytics enable row level security;
alter table public.consent_records enable row level security;
alter table public.instagram_connections enable row level security;
alter table public.oauth_states enable row level security;
alter table public.app_settings enable row level security;

-- Explicitly revoke direct anon access to all tables
revoke all on public.visitors from anon;
revoke all on public.sessions from anon;
revoke all on public.visitor_events from anon;
revoke all on public.video_analytics from anon;
revoke all on public.consent_records from anon;
revoke all on public.instagram_connections from anon;
revoke all on public.oauth_states from anon;
revoke all on public.app_settings from anon;
