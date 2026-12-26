import { useCallback, useEffect, useRef } from 'react';
import {
  endSessionBeacon,
  getOrCreateSessionUuid,
  startOrResumeSession,
  touchSessionActivity,
  trackVisitorEvent,
} from '../lib/analyticsClient';
import { setStoredInstagramUsername } from '../lib/visitorStorage';

const TRACKED_SECTIONS = [
  'home',
  'story',
  'memories',
  'movie',
  'letter',
  'reasons',
  'counter',
  'forever',
];

interface UseVisitorTrackingOptions {
  visitorUuid: string;
  enabled: boolean;
  observeSections: boolean;
  onSyncInstagramUsername?: (username: string | null) => void;
}

export function useVisitorTracking({
  visitorUuid,
  enabled,
  observeSections,
  onSyncInstagramUsername,
}: UseVisitorTrackingOptions) {
  const sessionRef = useRef<{ sessionUuid: string; startedAtMs: number } | null>(null);
  const viewedSectionsRef = useRef<Set<string>>(new Set());

  if (!sessionRef.current) {
    sessionRef.current = getOrCreateSessionUuid();
  }

  // Start / resume session once visitor has completed consent
  useEffect(() => {
    if (!enabled || !sessionRef.current) return;
    const { sessionUuid, startedAtMs } = sessionRef.current;

    startOrResumeSession(visitorUuid, sessionUuid).then((data) => {
      if (data?.visitor) {
        if (
          data.visitor.identification_status === 'identified' &&
          data.visitor.instagram_username
        ) {
          setStoredInstagramUsername(data.visitor.instagram_username);
          onSyncInstagramUsername?.(data.visitor.instagram_username);
        } else if (data.visitor.identification_status === 'disconnected') {
          setStoredInstagramUsername(null);
          onSyncInstagramUsername?.(null);
        }
      }
    });

    const flushSession = () => {
      const elapsedSec = (Date.now() - startedAtMs) / 1000;
      endSessionBeacon(sessionUuid, elapsedSec);
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flushSession();
      } else {
        touchSessionActivity();
      }
    };

    window.addEventListener('pagehide', flushSession);
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      window.removeEventListener('pagehide', flushSession);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [enabled, visitorUuid, onSyncInstagramUsername]);

  // Observe main sections once per session without affecting layout or animations
  useEffect(() => {
    if (!enabled || !observeSections || !sessionRef.current) return;
    const { sessionUuid } = sessionRef.current;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = entry.target.id;
          if (!id || viewedSectionsRef.current.has(id)) return;
          viewedSectionsRef.current.add(id);
          trackVisitorEvent(visitorUuid, sessionUuid, 'section_viewed', {
            section: id,
          });
        });
      },
      { threshold: 0.35 }
    );

    TRACKED_SECTIONS.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [enabled, observeSections, visitorUuid]);

  const track = useCallback(
    (
      eventType: string,
      metadata: Record<string, string | number | boolean | null> = {}
    ) => {
      if (!enabled || !sessionRef.current) return;
      trackVisitorEvent(
        visitorUuid,
        sessionRef.current.sessionUuid,
        eventType,
        metadata
      );
    },
    [enabled, visitorUuid]
  );

  return {
    sessionUuid: sessionRef.current.sessionUuid,
    track,
  };
}
