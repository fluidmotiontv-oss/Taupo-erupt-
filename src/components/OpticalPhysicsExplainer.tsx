import React from 'react';
import { Volume2, Pause, Play, Loader2, RotateCcw } from 'lucide-react';
import { AudioEngineState } from '../utils/audioEngine';
import { CameraPresetId } from './LakeObservatory3D';

export interface OpticalPrinciple {
  id: string;
  indexLabel: string;
  title: string;
  formulaLabel: string;
  formulaValue: string;
  preset: CameraPresetId;
  summary: string;
  storyScript: string;
}

export const OPTICAL_PRINCIPLES: OpticalPrinciple[] = [
  {
    id: 'explain-3d-reflection',
    indexLabel: '01 · Optical Plane',
    title: '3D Lake Mirror & Near-Shore Depth',
    formulaLabel: 'Law of Reflection',
    formulaValue: 'θᵢ = θᵣ across y = 0',
    preset: 'mirror',
    summary:
      'When wind rests across Lake Taupō, the water behaves as a horizontal optical mirror. Distant Matariki stars reflect deep toward the far volcanic horizon, while closer solar-system planets cast their returning light steeply onto the foreground shoreline.',
    storyScript:
      'Observe the calm water plane at zero elevation. Every angle of starlight or planetary glow striking the lake reflects upward at the exact same angle toward your eye. Because the inner planets orbit just minutes away in light-time, their reflections sit close to the shoreline—foreground witnesses shimmering inside the same water that holds the distant stars.',
  },
  {
    id: 'explain-light-beams',
    indexLabel: '02 · Light-Memory Return',
    title: 'Volumetric Beams & Planetary Echoes',
    formulaLabel: 'Memory Latency Ratio',
    formulaValue: '4.7 min (Kōpū) vs. 888 yr (Matariki)',
    preset: 'beams',
    summary:
      'Trace the twin light paths rising from the Taupō caldera: bright amber-gold beams rebound off the five inner planets within minutes to hours, while the silver-ivory beams climbing to Matariki will take nearly nine centuries to return the same volcanic flash.',
    storyScript:
      'Follow the volumetric light beams rising out of the Taupō caldera. As the eruption flash expands into space, Venus catches and returns that memory in under five minutes, Mars in under nine, and Saturn in just over two hours. Meanwhile, the beam rising toward Matariki must travel four hundred and forty-four years before it even arrives. That is why the planets are the reflections closer to Earth than the next return of the stars.',
  },
  {
    id: 'explain-volcanic-cones',
    indexLabel: '03 · Volcanic Sightlines',
    title: 'True NZ Volcano Positions & Kermadec Conduit',
    formulaLabel: 'To-Scale Pacific → Tasman Arc',
    formulaValue: 'Kermadec Trench → Taupō → Uluru (4,360 km)',
    preset: 'cones',
    summary:
      'All nine Central North Island cones sit at their real New Zealand map coordinates, with the Matariki stars superimposed directly overhead. Below Taupō, the Kermadec Trench conduit drives the Iluru monolith up out of the ground and across the to-scale Tasman Sea to Australia.',
    storyScript:
      'Look down across the true New Zealand coastline. Each sculpted volcanic cone stands at its real geographic coordinates, with its paired Matariki star superimposed directly above the crater. Beneath Lake Taupō, the Kermadec Trench subduction conduit drives the Iluru monolith up out of the earth and vaults it across the full to-scale breadth of the Tasman Sea to scatter red rock and dust across Australia before returning as red rain.',
  },
];

interface Props {
  audioState: AudioEngineState;
  onFocusPrinciple: (principle: OpticalPrinciple) => void;
  onPauseAudio: () => void;
  onResumeAudio: () => void;
  onPlayFallback: (principle: OpticalPrinciple) => void;
}

export const OpticalPhysicsExplainer: React.FC<Props> = ({
  audioState,
  onFocusPrinciple,
  onPauseAudio,
  onResumeAudio,
  onPlayFallback,
}) => {
  return (
    <section
      id="explanations"
      aria-labelledby="explanations-heading"
      className="mx-auto max-w-[1360px] px-5 sm:px-8 py-14 border-t border-[#162033]"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="max-w-2xl">
          <p className="font-mono text-xs uppercase tracking-widest text-[#67B7C9]">
            Spatial & Physical Principles
          </p>
          <h2
            id="explanations-heading"
            className="mt-2 font-serif text-3xl sm:text-4xl font-medium text-[#F4EFE4]"
          >
            How the 3D Reflections, Light Beams & Volcanic Cones Work Together
          </h2>
        </div>
        <p className="max-w-md text-sm leading-relaxed text-slate-400">
          Select any principle below to glide the 3D observatory camera directly
          into position and hear its spoken explanation.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-3 gap-6">
        {OPTICAL_PRINCIPLES.map((item) => {
          const isActive = audioState.activeId === item.id;
          const isLoading = isActive && audioState.narrationStatus === 'loading';
          const isPlaying = isActive && audioState.narrationStatus === 'playing';
          const isPaused = isActive && audioState.narrationStatus === 'paused';
          const isError = isActive && audioState.narrationStatus === 'error';

          return (
            <article
              key={item.id}
              className="flex flex-col justify-between rounded-xl border border-[#192438] bg-[#090F1B] p-6"
            >
              <div>
                <div className="font-mono text-xs uppercase tracking-wider text-[#E29D54]">
                  {item.indexLabel}
                </div>
                <h3 className="mt-2 font-serif text-2xl font-medium text-[#F4EFE4]">
                  {item.title}
                </h3>

                <div className="mt-4 border-y border-[#162033] py-3">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                    {item.formulaLabel}
                  </div>
                  <div className="mt-0.5 font-mono text-sm font-medium tabular-nums text-[#67B7C9]">
                    {item.formulaValue}
                  </div>
                </div>

                <p className="mt-4 text-sm leading-relaxed text-slate-300">
                  {item.summary}
                </p>
              </div>

              <div className="mt-6 pt-2">
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => {
                    if (isPlaying) onPauseAudio();
                    else if (isPaused) onResumeAudio();
                    else onFocusPrinciple(item);
                  }}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#293B5C] bg-[#0E1729] px-4 py-2 text-xs font-medium text-[#F4EFE4] transition-colors hover:border-[#67B7C9] hover:text-white disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Generating Explanation</span>
                    </>
                  ) : isPlaying ? (
                    <>
                      <Pause className="h-3.5 w-3.5 text-[#E29D54]" />
                      <span>Pause Explanation</span>
                    </>
                  ) : isPaused ? (
                    <>
                      <Play className="h-3.5 w-3.5 text-[#67B7C9]" />
                      <span>Resume Explanation</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="h-3.5 w-3.5 text-[#67B7C9]" />
                      <span>Focus 3D & Listen</span>
                    </>
                  )}
                </button>

                {isError && audioState.errorMessage && (
                  <div className="mt-3 rounded-lg border border-[#5B2E22] bg-[#1D100D] p-2.5 text-xs text-[#F2B8A6]">
                    <p>{audioState.errorMessage}</p>
                    <button
                      type="button"
                      onClick={() => onPlayFallback(item)}
                      className="mt-1.5 inline-flex items-center gap-1.5 font-medium text-[#E9DFC8] underline underline-offset-4 cursor-pointer"
                    >
                      <RotateCcw className="h-3 w-3" />
                      <span>Read aloud locally</span>
                    </button>
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
