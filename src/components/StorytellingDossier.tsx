import React from 'react';
import { Volume2, Pause, Play, Square, Loader2, RotateCcw } from 'lucide-react';
import { AudioEngineState } from '../utils/audioEngine';
import { SelectedEntity } from './LakeObservatory3D';

interface Props {
  selected: SelectedEntity;
  audioState: AudioEngineState;
  onPlaySelected: () => void;
  onPause: () => void;
  onResume: () => void;
  onStop: () => void;
  onPlayLocalFallback: () => void;
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export const StorytellingDossier: React.FC<Props> = ({
  selected,
  audioState,
  onPlaySelected,
  onPause,
  onResume,
  onStop,
  onPlayLocalFallback,
}) => {
  const isThisActive = audioState.activeId === selected.item.id;
  const isPlaying = isThisActive && audioState.narrationStatus === 'playing';
  const isPaused = isThisActive && audioState.narrationStatus === 'paused';
  const isLoading = isThisActive && audioState.narrationStatus === 'loading';
  const isError = isThisActive && audioState.narrationStatus === 'error';

  const isMaunga = selected.kind === 'maunga';
  const isPlanet = selected.kind === 'planet';

  const title = isMaunga
    ? selected.item.maungaName
    : isPlanet
      ? `${selected.item.teReoName} (${selected.item.planetName})`
      : selected.item.teReoName;

  const subtitle = isMaunga
    ? `${selected.item.starName} · ${selected.item.bayerName}`
    : isPlanet
      ? 'Planetary Near-Reflection · Inner Echo'
      : selected.item.englishName;

  const storyText = selected.item.storyScript;

  const handlePrimaryAudioAction = () => {
    if (isPlaying) {
      onPause();
    } else if (isPaused) {
      onResume();
    } else {
      onPlaySelected();
    }
  };

  return (
    <aside
      aria-label="Selected reflection dossier and storytelling audio"
      className="flex flex-col justify-between rounded-xl border border-[#1B263B] bg-[#0B111E] p-6 lg:p-7"
    >
      <div>
        {/* Quiet unboxed metadata header */}
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
          <span className="font-mono uppercase tracking-wider text-[#67B7C9]">
            {isMaunga
              ? 'Maunga & Star Pair'
              : isPlanet
                ? 'Near-Field Mirror'
                : 'Aotearoa Sky Canopy'}
          </span>
          <span aria-hidden="true">·</span>
          <span>{subtitle}</span>
        </div>

        <h2 className="mt-2 font-serif text-3xl font-medium tracking-tight text-[#F4EFE4]">
          {title}
        </h2>

        <p className="mt-2 text-sm leading-relaxed text-slate-300">
          {isMaunga
            ? selected.item.domain
            : isPlanet
              ? selected.item.echoRole
              : selected.item.summary}
        </p>

        {/* Precision Telemetry Grid */}
        <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 border-y border-[#1A2538] py-4">
          {isMaunga ? (
            <>
              <div>
                <dt className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                  Summit Elevation
                </dt>
                <dd className="mt-1 font-mono text-lg font-medium tabular-nums text-[#F4EFE4]">
                  {selected.item.elevationMeters.toLocaleString()}
                  <span className="ml-1 text-xs text-slate-400">m</span>
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                  Star Distance
                </dt>
                <dd className="mt-1 font-mono text-lg font-medium tabular-nums text-[#F4EFE4]">
                  {selected.item.distanceLy}
                  <span className="ml-1 text-xs text-slate-400">ly</span>
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                  Coordinates
                </dt>
                <dd className="mt-1 font-mono text-xs tabular-nums text-slate-300">
                  {selected.item.coordinates}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                  Apparent Mag
                </dt>
                <dd className="mt-1 font-mono text-xs tabular-nums text-slate-300">
                  +{selected.item.magnitude.toFixed(2)} V
                </dd>
              </div>
            </>
          ) : isPlanet ? (
            <>
              <div>
                <dt className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                  Two-Way Light Return
                </dt>
                <dd className="mt-1 font-mono text-lg font-medium tabular-nums text-[#E29D54]">
                  {selected.item.roundTripMinutes}
                  <span className="ml-1 text-xs text-slate-400">min</span>
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                  Solar Distance
                </dt>
                <dd className="mt-1 font-mono text-lg font-medium tabular-nums text-[#F4EFE4]">
                  {selected.item.distanceAu.toFixed(2)}
                  <span className="ml-1 text-xs text-slate-400">AU</span>
                </dd>
              </div>
              <div className="col-span-2">
                <dt className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                  Compared to Matariki Round-Trip
                </dt>
                <dd className="mt-1 font-mono text-xs tabular-nums text-slate-300">
                  Returns{' '}
                  {Math.round(
                    (888 * 365.25 * 24 * 60) / selected.item.roundTripMinutes
                  ).toLocaleString()}
                  × sooner than Alcyone (888 yr)
                </dd>
              </div>
            </>
          ) : (
            <>
              <div className="col-span-2">
                <dt className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                  Sky Sector Over Aotearoa
                </dt>
                <dd className="mt-1 font-mono text-sm font-medium text-[#F4EFE4]">
                  {selected.item.skySector}
                </dd>
              </div>
              <div className="col-span-2">
                <dt className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                  Primary Stars & Sightlines
                </dt>
                <dd className="mt-1 font-mono text-xs tabular-nums text-[#67B7C9]">
                  {selected.item.keyStars}
                </dd>
              </div>
            </>
          )}
        </dl>

        {/* Storytelling Transcript */}
        <div className="mt-5">
          <p className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
            Oral Storytelling Script
          </p>
          <p className="mt-2 font-serif text-lg italic leading-relaxed text-[#E6E1D6]">
            “{storyText}”
          </p>
        </div>
      </div>

      {/* Audio Playback Controls */}
      <div className="mt-6 border-t border-[#1A2538] pt-5">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handlePrimaryAudioAction}
            disabled={isLoading}
            className="inline-flex items-center gap-2 rounded-lg bg-[#E9DFC8] px-4 py-2 text-xs font-semibold text-[#060911] transition-colors hover:bg-[#F5EEDD] disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Generating Audio</span>
              </>
            ) : isPlaying ? (
              <>
                <Pause className="h-3.5 w-3.5" />
                <span>Pause Story</span>
              </>
            ) : isPaused ? (
              <>
                <Play className="h-3.5 w-3.5" />
                <span>Resume Story</span>
              </>
            ) : (
              <>
                <Volume2 className="h-3.5 w-3.5" />
                <span>Play Storytelling Audio</span>
              </>
            )}
          </button>

          {(isPlaying || isPaused) && (
            <button
              type="button"
              onClick={onStop}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#273652] px-3 py-2 text-xs font-medium text-slate-300 transition-colors hover:border-slate-500 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Square className="h-3 w-3" />
              <span>Stop</span>
            </button>
          )}
        </div>

        {/* Real Progress Scrubber */}
        {isThisActive && !isError && (
          <div className="mt-3.5">
            <div className="h-1 w-full overflow-hidden rounded-full bg-[#172236]">
              <div
                className="h-full bg-[#67B7C9] transition-[width] duration-150"
                style={{ width: `${Math.round(audioState.progress * 100)}%` }}
              />
            </div>
            <div className="mt-1.5 flex items-center justify-between font-mono text-[11px] tabular-nums text-slate-400">
              <span>
                {audioState.usingLocalFallback
                  ? 'Browser voice synthesis'
                  : `Voice: ${selected.item.voiceName}`}
              </span>
              {audioState.duration > 0 && (
                <span>
                  {formatTime(audioState.currentTime)} /{' '}
                  {formatTime(audioState.duration)}
                </span>
              )}
            </div>
          </div>
        )}

        {/* Explicit API error notice + optional local voice fallback */}
        {isError && audioState.errorMessage && (
          <div className="mt-3.5 rounded-lg border border-[#5B2E22] bg-[#1D100D] p-3 text-xs text-[#F2B8A6]">
            <p>{audioState.errorMessage}</p>
            <button
              type="button"
              onClick={onPlayLocalFallback}
              className="mt-2 inline-flex items-center gap-1.5 font-medium text-[#E9DFC8] underline underline-offset-4 hover:text-white cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Read aloud with browser speech</span>
            </button>
          </div>
        )}
      </div>
    </aside>
  );
};
