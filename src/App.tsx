import { useEffect, useRef, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { anniversaryConfig } from './data/configuration';
import { media } from './data/memories';
import { milestonesData } from './data/milestones';
import { useAudioPlayer } from './hooks/useAudioPlayer';
import { useVisitorTracking } from './hooks/useVisitorTracking';
import {
  clearInstagramIdentity,
  getOrCreateVisitorUuid,
  getStoredConsent,
  getStoredInstagramUsername,
  setStoredConsent,
  setStoredInstagramUsername,
} from './lib/visitorStorage';
import { ConsentGate } from './components/ConsentGate';
import { OpeningLetter } from './components/OpeningLetter';
import { ScrollProgress } from './components/ScrollProgress';
import { Navigation } from './components/Navigation';
import { HeroSection } from './components/HeroSection';
import { StoryTimeline } from './components/StoryTimeline';
import { MemoryGallery } from './components/MemoryGallery';
import { VideoMemories } from './components/VideoMemories';
import { LoveLetter } from './components/LoveLetter';
import { ReasonsCards } from './components/ReasonsCards';
import { AnniversaryCounter } from './components/AnniversaryCounter';
import { FinalSurprise } from './components/FinalSurprise';
import { MusicPlayer } from './components/MusicPlayer';

export default function App() {
  const [visitorUuid] = useState<string>(() => getOrCreateVisitorUuid());
  const [oauthError, setOauthError] = useState<string | null>(null);
  const [instagramUsername, setInstagramUsername] = useState<string | null>(() =>
    getStoredInstagramUsername()
  );
  const [hasConsented, setHasConsented] = useState<boolean>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('ig_error')) return false;
    if (params.get('ig_connected') === '1') return true;
    return getStoredConsent() !== null;
  });
  const [hasEnteredSite, setHasEnteredSite] = useState(false);
  const wasMusicPlayingBeforeFilmRef = useRef(false);

  const audioPlayer = useAudioPlayer(media.backgroundMusic);

  const { sessionUuid, track } = useVisitorTracking({
    visitorUuid,
    enabled: hasConsented,
    observeSections: hasEnteredSite,
    onSyncInstagramUsername: setInstagramUsername,
  });

  // Process official Instagram OAuth callback redirect parameters cleanly once
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const connected = params.get('ig_connected');
    const igUser = params.get('ig_user');
    const igErr = params.get('ig_error');

    if (connected === '1' && igUser) {
      setStoredConsent('accepted');
      setStoredInstagramUsername(igUser);
      setInstagramUsername(igUser);
      setHasConsented(true);
      setOauthError(null);
      window.history.replaceState({}, '', window.location.pathname);
    } else if (igErr) {
      setOauthError(igErr);
      setHasConsented(false);
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, []);

  const handleChooseAnonymous = async () => {
    setStoredConsent('declined');
    setOauthError(null);
    setHasConsented(true);
    try {
      await fetch('/api/visitors/anonymous', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ visitor_uuid: visitorUuid }),
      });
    } catch {
      // Never block entry if analytics API is unreachable
    }
  };

  const handleDisconnectInstagram = async () => {
    clearInstagramIdentity();
    setInstagramUsername(null);
    try {
      await fetch('/api/instagram/disconnect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ visitor_uuid: visitorUuid }),
      });
    } catch {
      // ignore network error
    }
  };

  const handleOpenEnvelope = () => {
    audioPlayer.play();
    track('opening_letter_opened');
  };

  const handleEnterSite = () => {
    setHasEnteredSite(true);
    track('entered_main_site');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleFilmPlay = () => {
    if (audioPlayer.isPlaying) {
      wasMusicPlayingBeforeFilmRef.current = true;
      audioPlayer.pause();
    }
  };

  const handleFilmPauseOrEnd = () => {
    if (wasMusicPlayingBeforeFilmRef.current) {
      wasMusicPlayingBeforeFilmRef.current = false;
      audioPlayer.play();
    }
  };

  const handleReplayIntro = () => {
    setHasEnteredSite(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#FFF8F5] text-[#49343A]">
      {/* Phase 1: Optional Instagram Consent Gate (YES / NO only) */}
      <AnimatePresence>
        {!hasConsented && (
          <ConsentGate
            visitorUuid={visitorUuid}
            oauthError={oauthError}
            onChooseAnonymous={handleChooseAnonymous}
          />
        )}
      </AnimatePresence>

      {/* Opening Envelope Experience (100% preserved) */}
      <AnimatePresence>
        {hasConsented && !hasEnteredSite && (
          <OpeningLetter
            onOpenEnvelope={handleOpenEnvelope}
            onEnterSite={handleEnterSite}
          />
        )}
      </AnimatePresence>

      {/* Main Story Experience */}
      {hasEnteredSite && (
        <>
          <ScrollProgress />
          <Navigation />
          <main>
            <HeroSection
              imageSrc={media.hero.src}
              imageAlt={media.hero.alt}
              objectPosition={media.hero.objectPosition}
            />
            <StoryTimeline milestones={milestonesData} />
            <MemoryGallery photos={media.memories} />
            <VideoMemories
              visitorUuid={visitorUuid}
              sessionUuid={sessionUuid}
              onVideoPlay={handleFilmPlay}
              onVideoPauseOrEnd={handleFilmPauseOrEnd}
            />
            <LoveLetter />
            <ReasonsCards />
            <AnniversaryCounter />
            <FinalSurprise
              imageSrc={media.finalPhoto.src}
              imageAlt={media.finalPhoto.alt}
              objectPosition={media.finalPhoto.objectPosition}
            />
          </main>
          <footer className="bg-[#341B24] py-9 px-6 text-center">
            <p className="text-xs tracking-[0.22em] uppercase text-[#E8B9C4]/75">
              Made with love for {anniversaryConfig.girlfriendName} ♡
            </p>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-4">
              <button
                type="button"
                onClick={handleReplayIntro}
                className="text-[10px] uppercase tracking-[0.24em] text-[#FFF1E9]/45 underline-offset-4 transition-colors hover:text-[#F4DDE2] hover:underline cursor-pointer"
              >
                Replay opening letter
              </button>
              {instagramUsername && (
                <button
                  type="button"
                  onClick={handleDisconnectInstagram}
                  className="text-[10px] uppercase tracking-[0.24em] text-[#FFF1E9]/45 underline-offset-4 transition-colors hover:text-[#F4DDE2] hover:underline cursor-pointer"
                >
                  Disconnect @{instagramUsername}
                </button>
              )}
            </div>
          </footer>
        </>
      )}

      {/* Persistent Local Music Player — starts hidden as a tiny corner button */}
      <MusicPlayer player={audioPlayer} />
    </div>
  );
}
