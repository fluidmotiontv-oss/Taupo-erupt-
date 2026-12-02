import React, { useState } from 'react';
import { Volume2, CloudRain, Sparkles, Pause, Play, Square, Loader2, RotateCcw } from 'lucide-react';
import {
  PLANETARY_REFLECTIONS,
  COSMOLOGY_STAGES,
  PACIFIC_TRIANGLE_SYNTHESIS,
  NORTH_ISLAND_UPLIFT_SYNTHESIS,
  PlanetaryReflection,
  CosmologyStage,
} from '../data/observatoryData';
import { AudioEngineState, audioEngine } from '../utils/audioEngine';

interface Props {
  selectedPlanetId: string | null;
  activeStageId: string;
  redRainActive: boolean;
  audioState: AudioEngineState;
  onSelectPlanet: (planet: PlanetaryReflection) => void;
  onSelectStage: (stage: CosmologyStage, playAudio?: boolean) => void;
  onPauseAudio: () => void;
  onResumeAudio: () => void;
  onStopAudio: () => void;
  onPlayStageFallback: (stage: CosmologyStage) => void;
  onToggleRedRainAndArc: () => void;
}

export const PlanetaryLightEchoExplorer: React.FC<Props> = ({
  selectedPlanetId,
  activeStageId,
  redRainActive,
  audioState,
  onSelectPlanet,
  onSelectStage,
  onPauseAudio,
  onResumeAudio,
  onStopAudio,
  onPlayStageFallback,
  onToggleRedRainAndArc,
}) => {
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const currentStage =
    COSMOLOGY_STAGES.find((s) => s.id === activeStageId) ?? COSMOLOGY_STAGES[0];

  const isSynthActive = audioState.activeId === PACIFIC_TRIANGLE_SYNTHESIS.id;
  const synthLoading = isSynthActive && audioState.narrationStatus === 'loading';
  const synthPlaying = isSynthActive && audioState.narrationStatus === 'playing';
  const synthPaused = isSynthActive && audioState.narrationStatus === 'paused';
  const synthError = isSynthActive && audioState.narrationStatus === 'error';

  return (
    <>
      {/* Section 00: North Island Seafloor Uplift & Auckland Volcanic Field Synthesis */}
      <section
        id="north-island-uplift"
        aria-labelledby="north-island-uplift-heading"
        className="mx-auto max-w-[1360px] px-5 sm:px-8 py-16 border-t border-[#162033]"
      >
        <div className="rounded-2xl border border-[#302318] bg-[#120D0A] p-6 sm:p-10">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="max-w-3xl">
              <p className="font-mono text-xs uppercase tracking-widest text-[#D96B43]">
                Tectonic Seafloor Uplift & Volcanic Field Formation
              </p>
              <h2
                id="north-island-uplift-heading"
                className="mt-2 font-serif text-3xl sm:text-4xl font-medium text-[#F4EFE4]"
              >
                {NORTH_ISLAND_UPLIFT_SYNTHESIS.title}
              </h2>
              <p className="mt-2 text-xs font-mono text-[#E29D54]">
                {NORTH_ISLAND_UPLIFT_SYNTHESIS.subtitle}
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              {(() => {
                const isUpliftActive =
                  audioState.activeId === NORTH_ISLAND_UPLIFT_SYNTHESIS.id;
                const upliftLoading =
                  isUpliftActive && audioState.narrationStatus === 'loading';
                const upliftPlaying =
                  isUpliftActive && audioState.narrationStatus === 'playing';
                const upliftPaused =
                  isUpliftActive && audioState.narrationStatus === 'paused';
                const upliftError =
                  isUpliftActive && audioState.narrationStatus === 'error';

                return (
                  <>
                    <button
                      type="button"
                      disabled={upliftLoading}
                      onClick={() => {
                        if (upliftPlaying) onPauseAudio();
                        else if (upliftPaused) onResumeAudio();
                        else {
                          audioEngine.playRippleChime(392, 0.4, true);
                          audioEngine.playNarration({
                            id: NORTH_ISLAND_UPLIFT_SYNTHESIS.id,
                            title: NORTH_ISLAND_UPLIFT_SYNTHESIS.title,
                            text: NORTH_ISLAND_UPLIFT_SYNTHESIS.storyScript,
                            style: NORTH_ISLAND_UPLIFT_SYNTHESIS.voiceStyle,
                            voiceName: NORTH_ISLAND_UPLIFT_SYNTHESIS.voiceName,
                          });
                        }
                      }}
                      className="inline-flex items-center gap-2 rounded-lg bg-[#D96B43] px-4 py-2.5 text-xs font-semibold text-[#060911] transition-colors hover:bg-[#E47D57] disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {upliftLoading ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          <span>Preparing Audio</span>
                        </>
                      ) : upliftPlaying ? (
                        <>
                          <Pause className="h-3.5 w-3.5" />
                          <span>Pause Uplift Audio</span>
                        </>
                      ) : upliftPaused ? (
                        <>
                          <Play className="h-3.5 w-3.5" />
                          <span>Resume Uplift Audio</span>
                        </>
                      ) : (
                        <>
                          <Volume2 className="h-3.5 w-3.5" />
                          <span>Listen to Seafloor Uplift Story</span>
                        </>
                      )}
                    </button>

                    {upliftError && audioState.errorMessage && (
                      <div className="mt-3 rounded-lg border border-[#5B2E22] bg-[#1D100D] p-3 text-xs text-[#F2B8A6]">
                        <p>{audioState.errorMessage}</p>
                        <button
                          type="button"
                          onClick={() =>
                            audioEngine.playBrowserSpeechFallback({
                              id: NORTH_ISLAND_UPLIFT_SYNTHESIS.id,
                              title: NORTH_ISLAND_UPLIFT_SYNTHESIS.title,
                              text: NORTH_ISLAND_UPLIFT_SYNTHESIS.storyScript,
                            })
                          }
                          className="mt-2 inline-flex items-center gap-1.5 font-medium text-[#E9DFC8] underline underline-offset-4 hover:text-white cursor-pointer"
                        >
                          <RotateCcw className="h-3 w-3" />
                          <span>Read aloud with browser speech</span>
                        </button>
                      </div>
                    )}
                  </>
                );
              })()}
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-6 pt-6 border-t border-[#231710]">
            <div className="rounded-xl border border-[#231710] bg-[#0A0705] p-5">
              <div className="font-mono text-xs text-[#D96B43]">
                01 · Seafloor to Landmass
              </div>
              <h3 className="mt-1 font-serif text-xl font-medium text-[#F4EFE4]">
                Crustal Pull & East Cape Surge
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
                The North Island emerged directly from the ocean floor as
                tectonic compression wrenched the continental shelf upward
                toward the East Cape.
              </p>
            </div>

            <div className="rounded-xl border border-[#231710] bg-[#0A0705] p-5">
              <div className="font-mono text-xs text-[#E29D54]">
                02 · The Auckland Volcanic Field
              </div>
              <h3 className="mt-1 font-serif text-xl font-medium text-[#F4EFE4]">
                Seventy Cones Across the Isthmus
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
                As the crust ruptured, seventy volcanic scoria cones and tuff
                rings erupted across the Auckland inner harbor and isthmus in a
                blazing network of fire.
              </p>
            </div>

            <div className="rounded-xl border border-[#231710] bg-[#0A0705] p-5">
              <div className="font-mono text-xs text-[#67B7C9]">
                03 · Thermal Springs & Hot Beaches
              </div>
              <h3 className="mt-1 font-serif text-xl font-medium text-[#F4EFE4]">
                Parakai, Hot Water Beach & Cathedral Cove
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
                Deep geothermal veins fractured the coastal margins, creating
                natural mineral pools at Parakai, subterranean hot springs at
                Hot Water Beach, and majestic volcanic arches at Cathedral Cove.
              </p>
            </div>
          </div>

          <p className="mt-6 font-serif text-lg italic leading-relaxed text-[#E6E1D6]">
            “{NORTH_ISLAND_UPLIFT_SYNTHESIS.storyScript}”
          </p>
        </div>
      </section>

      {/* Section 0: Society Islands Impact & Polynesian Triangle Synthesis */}
      <section
        id="pacific-triangle"
        aria-labelledby="pacific-triangle-heading"
        className="mx-auto max-w-[1360px] px-5 sm:px-8 py-16 border-t border-[#162033]"
      >
        <div className="rounded-2xl border border-[#233554] bg-[#0A101D] p-6 sm:p-10">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="max-w-3xl">
              <p className="font-mono text-xs uppercase tracking-widest text-[#E29D54]">
                Mid-Pacific Impact & Polynesian Triangle Synthesis
              </p>
              <h2
                id="pacific-triangle-heading"
                className="mt-2 font-serif text-3xl sm:text-4xl font-medium text-[#F4EFE4]"
              >
                {PACIFIC_TRIANGLE_SYNTHESIS.title}
              </h2>
              <p className="mt-2 text-xs font-mono text-[#67B7C9]">
                {PACIFIC_TRIANGLE_SYNTHESIS.subtitle}
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                disabled={synthLoading}
                onClick={() => {
                  if (synthPlaying) onPauseAudio();
                  else if (synthPaused) onResumeAudio();
                  else {
                    audioEngine.playRippleChime(440, 0.5, true);
                    audioEngine.playNarration({
                      id: PACIFIC_TRIANGLE_SYNTHESIS.id,
                      title: PACIFIC_TRIANGLE_SYNTHESIS.title,
                      text: PACIFIC_TRIANGLE_SYNTHESIS.storyScript,
                      style: PACIFIC_TRIANGLE_SYNTHESIS.voiceStyle,
                      voiceName: PACIFIC_TRIANGLE_SYNTHESIS.voiceName,
                    });
                  }
                }}
                className="inline-flex items-center gap-2 rounded-lg bg-[#E9DFC8] px-4 py-2.5 text-xs font-semibold text-[#060911] transition-colors hover:bg-[#F5EEDD] disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {synthLoading ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Preparing Audio</span>
                  </>
                ) : synthPlaying ? (
                  <>
                    <Pause className="h-3.5 w-3.5" />
                    <span>Pause Synthesis Audio</span>
                  </>
                ) : synthPaused ? (
                  <>
                    <Play className="h-3.5 w-3.5" />
                    <span>Resume Synthesis Audio</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="h-3.5 w-3.5" />
                    <span>Listen to Synthesis</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-6 pt-6 border-t border-[#162033]">
            <div className="rounded-xl border border-[#192438] bg-[#070C17] p-5">
              <div className="font-mono text-xs text-[#E29D54]">
                01 · The Polynesian Triangle
              </div>
              <h3 className="mt-1 font-serif text-xl font-medium text-[#F4EFE4]">
                Society Islands Impact Epicenter
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
                Striking the exact center of the vast oceanic triangle formed
                by New Zealand (Aotearoa), Rapanui (Easter Island), and Hawaii—with
                Japan mirroring as the upside-down inverse triangle on the opposite
                side of the Earth.
              </p>
            </div>

            <div className="rounded-xl border border-[#192438] bg-[#070C17] p-5">
              <div className="font-mono text-xs text-[#67B7C9]">
                02 · Dual Eruptive Vents
              </div>
              <h3 className="mt-1 font-serif text-xl font-medium text-[#F4EFE4]">
                Taupō Caldera & Grand Canyon Rift
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
                Supercritical water bubbles bursting through the mantle forged
                the Taupō volcanic basin in New Zealand while simultaneously
                fracturing the crust into massive chasm rifts like the Grand
                Canyon.
              </p>
            </div>

            <div className="rounded-xl border border-[#192438] bg-[#070C17] p-5">
              <div className="font-mono text-xs text-[#D96B43]">
                03 · High-Vibration Liquefaction
              </div>
              <h3 className="mt-1 font-serif text-xl font-medium text-[#F4EFE4]">
                Planetary Mud Flood & Buried Ruins
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
                Extreme global seismic vibration liquefied soils worldwide,
                triggering titanic mud floods of water and stone that buried
                ancient megalithic structures half-submerged across continents.
              </p>
            </div>
          </div>

          <p className="mt-6 font-serif text-lg italic leading-relaxed text-[#E6E1D6]">
            “{PACIFIC_TRIANGLE_SYNTHESIS.storyScript}”
          </p>

          {synthError && audioState.errorMessage && (
            <div className="mt-4 rounded-lg border border-[#5B2E22] bg-[#1D100D] p-3 text-xs text-[#F2B8A6]">
              <p>{audioState.errorMessage}</p>
              <button
                type="button"
                onClick={() =>
                  audioEngine.playBrowserSpeechFallback({
                    id: PACIFIC_TRIANGLE_SYNTHESIS.id,
                    title: PACIFIC_TRIANGLE_SYNTHESIS.title,
                    text: PACIFIC_TRIANGLE_SYNTHESIS.storyScript,
                  })
                }
                className="mt-2 inline-flex items-center gap-1.5 font-medium text-[#E9DFC8] underline underline-offset-4 hover:text-white cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Read aloud with browser speech</span>
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Section A: Planetary Near-Reflections vs. Matariki Memory Horizon */}
      <section
        id="planetary-echo"
        aria-labelledby="planetary-echo-heading"
        className="mx-auto max-w-[1360px] px-5 sm:px-8 py-16 border-t border-[#162033]"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5">
            <p className="font-mono text-xs uppercase tracking-widest text-[#E29D54]">
              Optical Memory Latency
            </p>
            <h2
              id="planetary-echo-heading"
              className="mt-2 font-serif text-3xl sm:text-4xl font-medium text-[#F4EFE4]"
            >
              Why the Planets Are Reflections Closer Than the Next Return
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-slate-300">
              When light erupts from the Taupō basin, it travels outward as a
              single expanding memory. The planets sit inside our solar
              courtyard—bouncing that light back to the lake mirror in minutes
              or hours. Matariki, 444 light-years distant, will not return the
              same wave of memory for nearly nine centuries. On calm water, the
              planets therefore appear nearer to shore: early witnesses holding
              the same flash before the stars can answer.
            </p>

            {/* Interactive SVG Logarithmic Sightline Scale */}
            <div className="mt-6 rounded-xl border border-[#192438] bg-[#090F1B] p-5">
              <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-slate-400">
                <span>Taupō Basin (0 min)</span>
                <span>Logarithmic Return Sightline</span>
                <span>Matariki (888 yr)</span>
              </div>
              <svg
                viewBox="0 0 480 110"
                className="mt-3 w-full h-28"
                role="img"
                aria-label="Logarithmic light-return latency chart comparing planetary reflections in minutes against Matariki in centuries"
              >
                <line
                  x1="24"
                  y1="56"
                  x2="456"
                  y2="56"
                  stroke="#22314D"
                  strokeWidth="1.5"
                />
                {/* Taupo Origin */}
                <circle cx="24" cy="56" r="5" fill="#67B7C9" />
                <text
                  x="24"
                  y="82"
                  textAnchor="start"
                  fill="#94A3B8"
                  fontSize="9"
                  fontFamily="JetBrains Mono, monospace"
                >
                  TAUPŌ
                </text>

                {/* Planetary nodes */}
                {PLANETARY_REFLECTIONS.map((planet, idx) => {
                  const xPos = 82 + idx * 54;
                  const isSel = selectedPlanetId === planet.id;
                  return (
                    <g
                      key={planet.id}
                      onClick={() => onSelectPlanet(planet)}
                      className="cursor-pointer"
                    >
                      <line
                        x1={xPos}
                        y1={idx % 2 === 0 ? 32 : 56}
                        x2={xPos}
                        y2={idx % 2 === 0 ? 56 : 76}
                        stroke={isSel ? planet.hue : '#334666'}
                        strokeWidth="1"
                      />
                      <circle
                        cx={xPos}
                        cy="56"
                        r={isSel ? 6 : 4.2}
                        fill={planet.hue}
                      />
                      <text
                        x={xPos}
                        y={idx % 2 === 0 ? 24 : 92}
                        textAnchor="middle"
                        fill={isSel ? '#F4EFE4' : '#CBD5E1'}
                        fontSize="9.5"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {planet.teReoName}
                      </text>
                    </g>
                  );
                })}

                {/* Deep space break */}
                <line
                  x1="340"
                  y1="56"
                  x2="430"
                  y2="56"
                  stroke="#E9DFC8"
                  strokeWidth="1"
                  strokeDasharray="3 4"
                />

                {/* Matariki */}
                <circle cx="448" cy="56" r="5.5" fill="#E9DFC8" />
                <text
                  x="456"
                  y="82"
                  textAnchor="end"
                  fill="#E9DFC8"
                  fontSize="9"
                  fontFamily="JetBrains Mono, monospace"
                >
                  MATARIKI · 888 YR
                </text>
              </svg>
            </div>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {PLANETARY_REFLECTIONS.map((planet) => {
              const isSelected = selectedPlanetId === planet.id;
              return (
                <button
                  key={planet.id}
                  type="button"
                  onClick={() => onSelectPlanet(planet)}
                  className={`text-left rounded-xl border p-5 transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-[#E29D54]/70 bg-[#121622]'
                      : 'border-[#192438] bg-[#090F1B] hover:border-[#2C3E5E]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="inline-block h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: planet.hue }}
                        aria-hidden="true"
                      />
                      <span className="font-serif text-xl font-medium text-[#F4EFE4]">
                        {planet.teReoName}
                      </span>
                      <span className="text-xs text-slate-400">
                        · {planet.planetName}
                      </span>
                    </div>
                    <Volume2 className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  </div>

                  <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
                    {planet.echoRole}
                  </p>

                  <div className="mt-4 flex items-center justify-between border-t border-[#162033] pt-3 font-mono text-xs tabular-nums">
                    <span className="text-[#E29D54]">
                      Return: {planet.roundTripMinutes} min
                    </span>
                    <span className="text-slate-400">
                      {planet.distanceAu.toFixed(2)} AU
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section B: Pacific Impact -> Taupō Exit -> Iluru Ejection -> Red Rain */}
      <section
        id="taupo-iluru"
        aria-labelledby="taupo-iluru-heading"
        className="mx-auto max-w-[1360px] px-5 sm:px-8 py-16 border-t border-[#162033]"
      >
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-widest text-[#D96B43]">
              Speculative Geomythic Sequence
            </p>
            <h2
              id="taupo-iluru-heading"
              className="mt-2 font-serif text-3xl sm:text-4xl font-medium text-[#F4EFE4]"
            >
              Kermadec Trench Impact, Taupō Exit, Australian Red Dust & Red Rain
            </h2>
          </div>

          <button
            type="button"
            onClick={onToggleRedRainAndArc}
            className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              redRainActive
                ? 'border-[#D96B43] bg-[#D96B43]/15 text-[#F4B8A2]'
                : 'border-[#273652] bg-[#0B111E] text-slate-200 hover:border-[#D96B43]/60'
            }`}
          >
            <CloudRain className="h-3.5 w-3.5" />
            <span>
              {redRainActive
                ? 'Red Rain & Arc Active on Lake'
                : 'Project Red Rain & Arc onto Lake'}
            </span>
          </button>
        </div>

        {/* 4-Stage Horizontal Selector */}
        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {COSMOLOGY_STAGES.map((stage) => {
            const active = stage.id === currentStage.id;
            return (
              <button
                key={stage.id}
                type="button"
                onClick={() => onSelectStage(stage)}
                className={`text-left rounded-lg border px-4 py-3.5 transition-colors cursor-pointer ${
                  active
                    ? 'border-[#D96B43]/80 bg-[#14131B]'
                    : 'border-[#192438] bg-[#090F1B] hover:border-[#2C3E5E]'
                }`}
              >
                <div className="font-mono text-[11px] uppercase tracking-wider text-[#E29D54]">
                  {stage.indexLabel}
                </div>
                <div className="mt-1 font-serif text-lg font-medium text-[#F4EFE4]">
                  {stage.title}
                </div>
              </button>
            );
          })}
        </div>

        {/* Active Stage Exhibition Plate & Narrative */}
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch rounded-xl border border-[#1B263B] bg-[#0B111E] p-6 lg:p-8">
          <div className="lg:col-span-6 flex flex-col">
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg border border-[#1E2A40] bg-[#070B14]">
              {!brokenImages[currentStage.id] ? (
                <img
                  src={currentStage.imagePath}
                  alt={currentStage.imageCaption}
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setBrokenImages((prev) => ({
                      ...prev,
                      [currentStage.id]: true,
                    }))
                  }
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#0D1628] via-[#13131E] to-[#1F1210] p-6 text-center">
                  <Sparkles className="h-6 w-6 text-[#D96B43]" />
                  <p className="mt-3 font-serif text-xl text-[#F4EFE4]">
                    {currentStage.title}
                  </p>
                  <p className="mt-1 font-mono text-xs text-slate-400">
                    {currentStage.metricValue}
                  </p>
                </div>
              )}
            </div>
            <p className="mt-3 font-serif text-xs italic text-slate-400">
              {currentStage.imageCaption}
            </p>
          </div>

          <div className="lg:col-span-6 flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                <span className="font-mono uppercase tracking-wider text-[#D96B43]">
                  {currentStage.indexLabel}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {currentStage.epochNote}
                </span>
              </div>

              <h3 className="mt-2 font-serif text-3xl font-medium text-[#F4EFE4]">
                {currentStage.title}
              </h3>
              <p className="mt-1 text-sm text-slate-400">
                {currentStage.subtitle}
              </p>

              <p className="mt-5 text-base leading-relaxed text-slate-200">
                {currentStage.narrative}
              </p>

              <div className="mt-6 border-y border-[#1A2538] py-4">
                <div className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
                  {currentStage.metricLabel}
                </div>
                <div className="mt-1 font-mono text-lg font-medium tabular-nums text-[#E29D54]">
                  {currentStage.metricValue}
                </div>
              </div>

              <p className="mt-5 font-serif text-lg italic leading-relaxed text-[#E6E1D6]">
                “{currentStage.storyScript}”
              </p>
            </div>

            <div className="mt-6 pt-2">
              {(() => {
                const isStageAudio = audioState.activeId === currentStage.id;
                const stageLoading =
                  isStageAudio && audioState.narrationStatus === 'loading';
                const stagePlaying =
                  isStageAudio && audioState.narrationStatus === 'playing';
                const stagePaused =
                  isStageAudio && audioState.narrationStatus === 'paused';
                const stageError =
                  isStageAudio && audioState.narrationStatus === 'error';

                return (
                  <>
                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        disabled={stageLoading}
                        onClick={() => {
                          if (stagePlaying) onPauseAudio();
                          else if (stagePaused) onResumeAudio();
                          else onSelectStage(currentStage, true);
                        }}
                        className="inline-flex items-center gap-2 rounded-lg bg-[#D96B43] px-4 py-2 text-xs font-semibold text-[#060911] transition-colors hover:bg-[#E47D57] disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {stageLoading ? (
                          <>
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            <span>Generating Audio</span>
                          </>
                        ) : stagePlaying ? (
                          <>
                            <Pause className="h-3.5 w-3.5" />
                            <span>Pause {currentStage.indexLabel}</span>
                          </>
                        ) : stagePaused ? (
                          <>
                            <Play className="h-3.5 w-3.5" />
                            <span>Resume {currentStage.indexLabel}</span>
                          </>
                        ) : (
                          <>
                            <Volume2 className="h-3.5 w-3.5" />
                            <span>Listen to {currentStage.indexLabel}</span>
                          </>
                        )}
                      </button>

                      {(stagePlaying || stagePaused) && (
                        <button
                          type="button"
                          onClick={onStopAudio}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#273652] px-3 py-2 text-xs font-medium text-slate-300 transition-colors hover:border-slate-500 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Square className="h-3 w-3" />
                          <span>Stop</span>
                        </button>
                      )}
                    </div>

                    {stageError && audioState.errorMessage && (
                      <div className="mt-3 rounded-lg border border-[#5B2E22] bg-[#1D100D] p-3 text-xs text-[#F2B8A6]">
                        <p>{audioState.errorMessage}</p>
                        <button
                          type="button"
                          onClick={() => onPlayStageFallback(currentStage)}
                          className="mt-2 inline-flex items-center gap-1.5 font-medium text-[#E9DFC8] underline underline-offset-4 hover:text-white cursor-pointer"
                        >
                          <RotateCcw className="h-3 w-3" />
                          <span>Read aloud with browser speech</span>
                        </button>
                      </div>
                    )}
                  </>
                );
              })()}
            </div>
          </div>
        </div>
      </section>
    </>
  );
};
