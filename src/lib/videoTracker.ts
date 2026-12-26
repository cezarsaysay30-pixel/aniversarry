export type VideoEventType =
  | 'started'
  | 'paused'
  | 'resumed'
  | 'progress'
  | 'completed'
  | 'replayed';

export interface VideoAnalyticsPayload {
  visitor_uuid: string;
  session_uuid: string;
  video_id: string;
  event_type: VideoEventType;
  playback_position: number;
  video_duration: number;
  completion_percentage: number;
  watched_seconds_delta: number;
}

export function sendVideoEvent(payload: VideoAnalyticsPayload): void {
  const body = JSON.stringify(payload);
  fetch('/api/videos/events', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body,
    keepalive: true,
  }).catch(() => {});
}

/**
 * Tracks active watch time (excluding paused intervals), deduplicates plays vs replays,
 * and reports clean progress milestones for an individual video viewing session.
 */
export class VideoPlaybackTracker {
  private visitorUuid: string;
  private sessionUuid: string;
  private videoId: string;
  private duration: number;

  private hasStartedOnce = false;
  private hasCompletedCurrentRun = false;
  private playStartedAtMs: number | null = null;
  private lastReportedMilestone = 0;

  constructor(
    visitorUuid: string,
    sessionUuid: string,
    videoId: string,
    duration: number
  ) {
    this.visitorUuid = visitorUuid;
    this.sessionUuid = sessionUuid;
    this.videoId = videoId;
    this.duration = duration;
  }

  public setDuration(duration: number): void {
    if (Number.isFinite(duration) && duration > 0) {
      this.duration = duration;
    }
  }

  private consumeActiveSeconds(): number {
    if (this.playStartedAtMs === null) return 0;
    const delta = (Date.now() - this.playStartedAtMs) / 1000;
    this.playStartedAtMs = Date.now();
    return Math.max(0, Math.min(delta, 300));
  }

  private computePct(position: number): number {
    if (this.duration <= 0) return 0;
    return Math.min(100, Math.max(0, (position / this.duration) * 100));
  }

  public onPlay(currentTime: number): void {
    if (this.playStartedAtMs !== null) return;
    this.playStartedAtMs = Date.now();

    let eventType: VideoEventType;
    if (!this.hasStartedOnce) {
      this.hasStartedOnce = true;
      eventType = 'started';
    } else if (this.hasCompletedCurrentRun || currentTime <= 1.0) {
      this.hasCompletedCurrentRun = false;
      this.lastReportedMilestone = 0;
      eventType = 'replayed';
    } else {
      eventType = 'resumed';
    }

    sendVideoEvent({
      visitor_uuid: this.visitorUuid,
      session_uuid: this.sessionUuid,
      video_id: this.videoId,
      event_type: eventType,
      playback_position: currentTime,
      video_duration: this.duration,
      completion_percentage: this.computePct(currentTime),
      watched_seconds_delta: 0,
    });
  }

  public onTimeUpdate(currentTime: number): void {
    if (this.playStartedAtMs === null || this.duration <= 0) return;
    const pct = this.computePct(currentTime);
    const milestone = Math.floor(pct / 25) * 25;
    if (milestone >= 25 && milestone < 100 && milestone > this.lastReportedMilestone) {
      this.lastReportedMilestone = milestone;
      const delta = this.consumeActiveSeconds();
      sendVideoEvent({
        visitor_uuid: this.visitorUuid,
        session_uuid: this.sessionUuid,
        video_id: this.videoId,
        event_type: 'progress',
        playback_position: currentTime,
        video_duration: this.duration,
        completion_percentage: pct,
        watched_seconds_delta: delta,
      });
    }
  }

  public onPause(currentTime: number): void {
    if (this.playStartedAtMs === null) return;
    const delta = this.consumeActiveSeconds();
    this.playStartedAtMs = null;

    sendVideoEvent({
      visitor_uuid: this.visitorUuid,
      session_uuid: this.sessionUuid,
      video_id: this.videoId,
      event_type: 'paused',
      playback_position: currentTime,
      video_duration: this.duration,
      completion_percentage: this.computePct(currentTime),
      watched_seconds_delta: delta,
    });
  }

  public onEnded(currentTime: number): void {
    const delta = this.consumeActiveSeconds();
    this.playStartedAtMs = null;
    this.hasCompletedCurrentRun = true;
    this.lastReportedMilestone = 100;

    sendVideoEvent({
      visitor_uuid: this.visitorUuid,
      session_uuid: this.sessionUuid,
      video_id: this.videoId,
      event_type: 'completed',
      playback_position: this.duration || currentTime,
      video_duration: this.duration || currentTime,
      completion_percentage: 100,
      watched_seconds_delta: delta,
    });
  }

  public flushOnClose(currentTime: number): void {
    if (this.playStartedAtMs !== null) {
      this.onPause(currentTime);
    }
  }
}
