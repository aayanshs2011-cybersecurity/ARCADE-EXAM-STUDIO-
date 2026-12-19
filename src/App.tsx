import { useCallback, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import {
  LanguageOfLoveScene,
  type TimelineSnapshot,
} from './components/LanguageOfLoveScene';
import { TOTAL_LANGUAGES, TOTAL_SENTENCES } from './data/languages117';
import { ambientAudio } from './utils/ambientAudio';

export default function App() {
  const [soundEnabled, setSoundEnabled] = useState(false);

  const [snapshot, setSnapshot] = useState<TimelineSnapshot>({
    time: 0,
    phase: 'bud',
    sentenceCount: 0,
    languageCount: 12,
    showQuote: false,
  });

  const handleSnapshot = useCallback((snap: TimelineSnapshot) => {
    setSnapshot(snap);
  }, []);

  const handleToggleSound = () => {
    const next = !soundEnabled;
    if (next) {
      ambientAudio.start();
    } else {
      ambientAudio.stop();
    }
    setSoundEnabled(next);
  };

  return (
    <div className="flex h-[100dvh] w-full flex-col overflow-hidden bg-[#040207] text-[#f8f0f4]">
      {/* Thin Top Window Chrome */}
      <header className="relative z-20 flex h-9 shrink-0 items-center justify-between border-b border-white/[0.08] bg-[#07060a] px-3 sm:px-4">
        <div className="flex items-center gap-1.5" aria-hidden="true">
          <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]/75" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]/75" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]/75" />
        </div>

        <p className="truncate font-mono text-[11px] tracking-[0.04em] text-[#cfc5d6] sm:text-xs">
          Language_of_Love · React · Three.js
        </p>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleToggleSound}
            aria-label={soundEnabled ? 'Mute sound' : 'Unmute sound'}
            aria-pressed={soundEnabled}
            className={`flex h-6 w-6 items-center justify-center rounded transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#f7bad2] ${
              soundEnabled ? 'text-[#f7bad2]' : 'text-[#9b90a6] hover:text-[#f8f0f4]'
            }`}
          >
            {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
          </button>
        </div>
      </header>

      {/* Full-Screen Unobstructed 3D WebGL Rose Viewport */}
      <main className="relative min-h-0 flex-1 overflow-hidden bg-[#040207]">
        <LanguageOfLoveScene
          isPlaying={true}
          seekRequest={null}
          onSnapshot={handleSnapshot}
        />

        {/* Top-Left Live Assembly Counters */}
        <div className="pointer-events-none absolute left-4 top-4 z-10 flex flex-col gap-3 sm:left-6 sm:top-5">
          <div>
            <p className="font-mono text-[10px] tracking-[0.14em] lowercase text-[#9c8ea6]">
              sentences
            </p>
            <p className="font-mono text-xl font-medium leading-tight tabular-nums text-[#fff5f9] sm:text-2xl">
              {snapshot.sentenceCount.toLocaleString()}
              <span className="ml-1.5 text-xs font-normal text-[#8e8099]">
                / {TOTAL_SENTENCES.toLocaleString()}
              </span>
            </p>
          </div>
          <div>
            <p className="font-mono text-[10px] tracking-[0.14em] lowercase text-[#9c8ea6]">
              languages
            </p>
            <p className="font-mono text-lg font-medium leading-tight tabular-nums text-[#fff5f9] sm:text-xl">
              {snapshot.languageCount}
              <span className="ml-1.5 text-xs font-normal text-[#8e8099]">
                / {TOTAL_LANGUAGES}
              </span>
            </p>
          </div>
        </div>

        {/* Poetic Quote appearing at full bloom */}
        <div
          className={`pointer-events-none absolute inset-x-0 bottom-7 z-10 flex flex-col items-center px-6 text-center transition-all duration-1000 ease-out sm:bottom-10 ${
            snapshot.showQuote
              ? 'translate-y-0 opacity-100'
              : 'translate-y-3 opacity-0'
          }`}
        >
          <p className="max-w-lg font-serif text-lg font-light italic leading-relaxed text-[#fff5f8] [text-shadow:0_2px_22px_rgba(4,2,8,0.95)] sm:text-2xl">
            Love has no language,
            <br />
            yet every language knows how to express it.
          </p>
        </div>

        {/* Subtle interactive drag hint */}
        <p
          className={`pointer-events-none absolute right-4 top-4 z-10 font-mono text-[10px] text-[#9b8ea6]/70 transition-opacity duration-700 sm:right-6 sm:top-5 ${
            snapshot.time > 3 && !snapshot.showQuote ? 'opacity-100' : 'opacity-0'
          }`}
        >
          drag to rotate · scroll to zoom
        </p>
      </main>
    </div>
  );
}
