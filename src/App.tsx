import { useRef, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { anniversaryConfig } from './data/configuration';
import { media } from './data/memories';
import { milestonesData } from './data/milestones';
import { useAudioPlayer } from './hooks/useAudioPlayer';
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
  const [hasEnteredSite, setHasEnteredSite] = useState(false);
  const wasMusicPlayingBeforeFilmRef = useRef(false);

  const audioPlayer = useAudioPlayer(media.backgroundMusic);

  const handleOpenEnvelope = () => {
    audioPlayer.play();
  };

  const handleEnterSite = () => {
    setHasEnteredSite(true);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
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
      {/* Opening Envelope Experience */}
      <AnimatePresence>
        {!hasEnteredSite && (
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
            <button
              type="button"
              onClick={handleReplayIntro}
              className="mt-3 text-[10px] uppercase tracking-[0.24em] text-[#FFF1E9]/45 underline-offset-4 transition-colors hover:text-[#F4DDE2] hover:underline cursor-pointer"
            >
              Replay opening letter
            </button>
          </footer>
        </>
      )}

      {/* Persistent Local Music Player — starts hidden as a tiny corner button */}
      <MusicPlayer player={audioPlayer} />
    </div>
  );
}
