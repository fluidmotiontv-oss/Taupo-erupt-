import { useEffect, useState, useCallback, useRef } from 'react';
import { Volume2, VolumeX, Play, Pause, Loader2 } from 'lucide-react';
import {
  MAUNGA_STAR_NODES,
  COSMOLOGY_STAGES,
  FULL_TRUTH_NARRATION,
  NORTH_ISLAND_UPLIFT_SYNTHESIS,
  MaungaStarNode,
  PlanetaryReflection,
  CelestialFeature,
  CosmologyStage,
} from './data/observatoryData';
import {
  LakeObservatory3D,
  SelectedEntity,
  CameraPresetId,
} from './components/LakeObservatory3D';
import { StorytellingDossier } from './components/StorytellingDossier';
import {
  OpticalPhysicsExplainer,
  OpticalPrinciple,
} from './components/OpticalPhysicsExplainer';
import { MaungaIndexGrid } from './components/MaungaIndexGrid';
import { PlanetaryLightEchoExplorer } from './components/PlanetaryLightEchoExplorer';
import {
  audioEngine,
  AudioEngineState,
  NarrationRequest,
} from './utils/audioEngine';

function buildNarrationRequest(entity: SelectedEntity): NarrationRequest {
  if (entity.kind === 'maunga') {
    return {
      id: entity.item.id,
      title: `${entity.item.maungaName} · ${entity.item.starName}`,
      text: entity.item.storyScript,
      style: entity.item.voiceStyle,
      voiceName: entity.item.voiceName,
    };
  }
  if (entity.kind === 'planet') {
    return {
      id: entity.item.id,
      title: `${entity.item.teReoName} (${entity.item.planetName})`,
      text: entity.item.storyScript,
      style: 'Calm, poetic, unhurried astronomical storyteller',
      voiceName: entity.item.voiceName,
    };
  }
  return {
    id: entity.item.id,
    title: `${entity.item.teReoName} · ${entity.item.englishName}`,
    text: entity.item.storyScript,
    style: 'Luminous, unhurried Aotearoa sky storyteller',
    voiceName: entity.item.voiceName,
  };
}

export default function App() {
  const [selected, setSelected] = useState<SelectedEntity>({
    kind: 'maunga',
    item: MAUNGA_STAR_NODES[3], // Matariki / Maunga Tongariro
  });

  const [showSightlines, setShowSightlines] = useState(true);
  const [showPlanets, setShowPlanets] = useState(true);
  const [showCelestialSky, setShowCelestialSky] = useState(true);
  const [redRainActive, setRedRainActive] = useState(false);
  const [showTrajectoryArc, setShowTrajectoryArc] = useState(true);
  const [upliftActive, setUpliftActive] = useState(false);
  const [activePreset, setActivePreset] = useState<CameraPresetId>('mirror');
  const [activeStageId, setActiveStageId] = useState(COSMOLOGY_STAGES[0].id);

  const [audioState, setAudioState] = useState<AudioEngineState>({
    ambientEnabled: false,
    narrationStatus: 'idle',
    activeId: null,
    activeTitle: null,
    progress: 0,
    duration: 0,
    currentTime: 0,
    errorMessage: null,
    usingLocalFallback: false,
  });

  const tourTimersRef = useRef<number[]>([]);

  useEffect(() => {
    return audioEngine.subscribe(setAudioState);
  }, []);

  const clearTourChoreography = useCallback(() => {
    tourTimersRef.current.forEach((t) => window.clearTimeout(t));
    tourTimersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearTourChoreography();
  }, [clearTourChoreography]);

  const handleSelectEntity = useCallback(
    (entity: SelectedEntity, triggerAudio = true) => {
      clearTourChoreography();
      setUpliftActive(false);
      setSelected(entity);
      const chimeHz = entity.item.chimeHz;
      const xRatio = entity.item.xRatio;
      const isCrimson = entity.kind === 'planet';
      audioEngine.playRippleChime(chimeHz, xRatio, isCrimson);

      if (triggerAudio) {
        audioEngine.playNarration(buildNarrationRequest(entity));
      }
    },
    [clearTourChoreography]
  );

  const handleSelectMaungaFromGrid = useCallback(
    (node: MaungaStarNode) => {
      setActivePreset('cones');
      handleSelectEntity({ kind: 'maunga', item: node }, true);
      document
        .getElementById('lake-mirror')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    },
    [handleSelectEntity]
  );

  const handleSelectCelestial = useCallback(
    (feature: CelestialFeature) => {
      setShowCelestialSky(true);
      setActivePreset('celestial');
      handleSelectEntity({ kind: 'celestial', item: feature }, true);
      document
        .getElementById('lake-mirror')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    },
    [handleSelectEntity]
  );

  const handleSelectPlanet = useCallback(
    (planet: PlanetaryReflection) => {
      setShowPlanets(true);
      setActivePreset('beams');
      handleSelectEntity({ kind: 'planet', item: planet }, true);
      document
        .getElementById('lake-mirror')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    },
    [handleSelectEntity]
  );

  const handleSelectStage = useCallback(
    (stage: CosmologyStage) => {
      clearTourChoreography();
      setUpliftActive(false);
      setActiveStageId(stage.id);
      setShowTrajectoryArc(true);
      if (stage.triggersRedRain) {
        setRedRainActive(true);
        setShowPlanets(true);
      }
      setActivePreset('trajectory');

      audioEngine.playRippleChime(
        stage.triggersRedRain ? 440 : 392,
        0.55,
        Boolean(stage.triggersRedRain)
      );
      audioEngine.playNarration({
        id: stage.id,
        title: `${stage.indexLabel} · ${stage.title}`,
        text: stage.storyScript,
        style: 'Reverent, luminous museum storyteller with measured gravitas',
        voiceName: 'Charon',
      });
    },
    [clearTourChoreography]
  );

  const handleFocusPrinciple = useCallback(
    (principle: OpticalPrinciple) => {
      clearTourChoreography();
      setUpliftActive(false);
      setShowSightlines(true);
      setShowPlanets(true);
      if (principle.preset === 'cones') {
        setShowTrajectoryArc(true);
      }
      setActivePreset(principle.preset);
      audioEngine.playRippleChime(392, 0.5, false);
      audioEngine.playNarration({
        id: principle.id,
        title: principle.title,
        text: principle.storyScript,
        style: 'Clear, poetic, deeply resonant cosmological narrator',
        voiceName: 'Charon',
      });
      document
        .getElementById('lake-mirror')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    },
    [clearTourChoreography]
  );

  const handlePlayFullTruthTour = useCallback(() => {
    const isThis = audioState.activeId === FULL_TRUTH_NARRATION.id;
    if (isThis && audioState.narrationStatus === 'playing') {
      clearTourChoreography();
      audioEngine.pauseNarration();
      return;
    }
    if (isThis && audioState.narrationStatus === 'paused') {
      audioEngine.resumeNarration();
      return;
    }

    clearTourChoreography();
    setUpliftActive(false);
    setShowSightlines(true);
    setShowPlanets(true);
    setShowCelestialSky(true);
    setShowTrajectoryArc(true);
    setRedRainActive(false);
    setActivePreset('mirror');

    audioEngine.playRippleChime(392, 0.5, false);
    audioEngine.playNarration({
      id: FULL_TRUTH_NARRATION.id,
      title: FULL_TRUTH_NARRATION.title,
      text: FULL_TRUTH_NARRATION.storyScript,
      style: FULL_TRUTH_NARRATION.voiceStyle,
      voiceName: FULL_TRUTH_NARRATION.voiceName,
    });

    // Choreograph the 3D camera across the reflection, cones, NZ Milky Way/Tautoru sky, Iluru & beams
    tourTimersRef.current = [
      window.setTimeout(() => setActivePreset('celestial'), 9500),
      window.setTimeout(() => setActivePreset('cones'), 19000),
      window.setTimeout(() => {
        setActivePreset('trajectory');
        setRedRainActive(true);
      }, 29000),
      window.setTimeout(() => setActivePreset('beams'), 41000),
    ];
  }, [audioState.activeId, audioState.narrationStatus, clearTourChoreography]);

  const handleToggleRedRainAndArc = useCallback(() => {
    setRedRainActive((prev) => {
      const next = !prev;
      if (next) {
        setShowTrajectoryArc(true);
        setShowPlanets(true);
        setActivePreset('trajectory');
        audioEngine.playRippleChime(440, 0.5, true);
      }
      return next;
    });
  }, []);

  const handleToggleUplift = useCallback(() => {
    clearTourChoreography();
    if (upliftActive) {
      setUpliftActive(false);
      if (audioState.activeId === NORTH_ISLAND_UPLIFT_SYNTHESIS.id) {
        audioEngine.stopNarration();
      }
      return;
    }
    setUpliftActive(true);
    setActivePreset('cones');
    audioEngine.playRippleChime(392, 0.4, true);
    if (
      audioState.activeId === NORTH_ISLAND_UPLIFT_SYNTHESIS.id &&
      audioState.narrationStatus === 'paused'
    ) {
      audioEngine.resumeNarration();
    } else if (
      !(
        audioState.activeId === NORTH_ISLAND_UPLIFT_SYNTHESIS.id &&
        (audioState.narrationStatus === 'playing' ||
          audioState.narrationStatus === 'loading')
      )
    ) {
      audioEngine.playNarration({
        id: NORTH_ISLAND_UPLIFT_SYNTHESIS.id,
        title: NORTH_ISLAND_UPLIFT_SYNTHESIS.title,
        text: NORTH_ISLAND_UPLIFT_SYNTHESIS.storyScript,
        style: NORTH_ISLAND_UPLIFT_SYNTHESIS.voiceStyle,
        voiceName: NORTH_ISLAND_UPLIFT_SYNTHESIS.voiceName,
      });
    }
  }, [
    upliftActive,
    audioState.activeId,
    audioState.narrationStatus,
    clearTourChoreography,
  ]);

  const handleStartUpliftStory = useCallback(() => {
    clearTourChoreography();
    setUpliftActive(true);
    setActivePreset('cones');
    audioEngine.playRippleChime(392, 0.4, true);
    audioEngine.playNarration({
      id: NORTH_ISLAND_UPLIFT_SYNTHESIS.id,
      title: NORTH_ISLAND_UPLIFT_SYNTHESIS.title,
      text: NORTH_ISLAND_UPLIFT_SYNTHESIS.storyScript,
      style: NORTH_ISLAND_UPLIFT_SYNTHESIS.voiceStyle,
      voiceName: NORTH_ISLAND_UPLIFT_SYNTHESIS.voiceName,
    });
    document
      .getElementById('lake-mirror')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [clearTourChoreography]);

  const isNarrating = audioState.narrationStatus === 'playing';
  const isFullTourActive = audioState.activeId === FULL_TRUTH_NARRATION.id;
  const isFullTourLoading =
    isFullTourActive && audioState.narrationStatus === 'loading';
  const isFullTourPlaying =
    isFullTourActive && audioState.narrationStatus === 'playing';

  return (
    <div className="min-h-screen bg-[#060911] text-[#E8E6E1]">
      {/* Strictly 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-[#141E30] bg-[#060911]/95">
        <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-8 px-5 sm:px-8 py-4">
          <a
            href="#lake-mirror"
            className="font-serif text-xl sm:text-2xl font-medium tracking-tight text-[#F4EFE4] whitespace-nowrap shrink-0"
          >
            Te Whakaata o Matariki
          </a>

          <nav
            aria-label="Primary sections"
            className="hidden md:flex items-center gap-7 text-sm text-slate-300"
          >
            <a
              href="#lake-mirror"
              className="hover:text-[#F4EFE4] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              3D Observatory
            </a>
            <a
              href="#explanations"
              className="hover:text-[#F4EFE4] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Physics & Cones
            </a>
            <a
              href="#maunga-stars"
              className="hover:text-[#F4EFE4] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Maunga & Stars
            </a>
            <a
              href="#planetary-echo"
              className="hover:text-[#F4EFE4] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Planetary Echo
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => audioEngine.toggleAmbient()}
              className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                audioState.ambientEnabled
                  ? 'border-[#67B7C9]/70 bg-[#0F1E2B] text-[#BEE8F2]'
                  : 'border-[#25334D] bg-[#0B111E] text-slate-200 hover:border-slate-500'
              }`}
            >
              {audioState.ambientEnabled ? (
                <Volume2 className="h-3.5 w-3.5 text-[#67B7C9]" />
              ) : (
                <VolumeX className="h-3.5 w-3.5 text-slate-400" />
              )}
              <span>
                {audioState.ambientEnabled
                  ? 'Lake Soundscape On'
                  : 'Lake Soundscape Off'}
              </span>
            </button>
          </div>
        </div>
      </header>

      <main>
        {/* Hero Observatory & Interactive 3D Serene Lake Reflection Stage */}
        <section
          id="lake-mirror"
          className="mx-auto max-w-[1360px] px-5 sm:px-8 pt-8 pb-14"
        >
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-3xl">
              <h1 className="font-serif text-4xl sm:text-5xl font-medium leading-[1.08] tracking-tight text-[#F4EFE4]">
                3D Lake Reflections, Light Beams & Volcanic Cones
              </h1>
              <p className="mt-3 max-w-2xl text-sm sm:text-base leading-relaxed text-slate-300">
                Orbit a true-scale New Zealand and Tasman Sea map combining the
                Milky Way, the Southern Cross, and Tautoru—the three stars in
                The Pot of Orion’s Belt—above nine Maunga cones and Matariki,
                while Iluru rises from underground at Taupō across the Tasman to
                Australia.
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                disabled={isFullTourLoading}
                onClick={handlePlayFullTruthTour}
                className="inline-flex items-center gap-2 rounded-lg bg-[#E9DFC8] px-4 py-2.5 text-xs font-semibold text-[#060911] transition-colors hover:bg-[#F5EEDD] disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isFullTourLoading ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Preparing Guided Tour</span>
                  </>
                ) : isFullTourPlaying ? (
                  <>
                    <Pause className="h-3.5 w-3.5" />
                    <span>Pause Guided Tour</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" />
                    <span>Hear Complete 3D Explanation</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Primary Stage: 3D Observatory + Storytelling Dossier */}
          <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-8">
              <LakeObservatory3D
                selected={selected}
                onSelect={handleSelectEntity}
                showSightlines={showSightlines}
                onToggleSightlines={() => setShowSightlines((v) => !v)}
                showPlanets={showPlanets}
                onTogglePlanets={() => setShowPlanets((v) => !v)}
                showCelestialSky={showCelestialSky}
                onToggleCelestialSky={() => setShowCelestialSky((v) => !v)}
                redRainActive={redRainActive}
                onToggleRedRain={() => setRedRainActive((v) => !v)}
                showTrajectoryArc={showTrajectoryArc}
                onToggleTrajectoryArc={() => setShowTrajectoryArc((v) => !v)}
                activePreset={activePreset}
                onChangePreset={(p) => {
                  clearTourChoreography();
                  setActivePreset(p);
                }}
                isNarrating={isNarrating}
                activeNarrationId={audioState.activeId}
                narrationStatus={audioState.narrationStatus}
                narrationProgress={audioState.progress}
                upliftActive={upliftActive}
                onToggleUplift={handleToggleUplift}
              />
            </div>

            <div className="lg:col-span-4 flex">
              <StorytellingDossier
                selected={selected}
                audioState={audioState}
                onPlaySelected={() =>
                  audioEngine.playNarration(buildNarrationRequest(selected))
                }
                onPause={() => audioEngine.pauseNarration()}
                onResume={() => audioEngine.resumeNarration()}
                onStop={() => {
                  clearTourChoreography();
                  audioEngine.stopNarration();
                }}
                onPlayLocalFallback={() =>
                  audioEngine.playBrowserSpeechFallback(
                    buildNarrationRequest(selected)
                  )
                }
              />
            </div>
          </div>
        </section>

        {/* 3D Reflections, Light Beams & Volcanic Cones Explained */}
        <OpticalPhysicsExplainer
          audioState={audioState}
          onFocusPrinciple={handleFocusPrinciple}
          onPauseAudio={() => audioEngine.pauseNarration()}
          onResumeAudio={() => audioEngine.resumeNarration()}
          onPlayFallback={(principle) =>
            audioEngine.playBrowserSpeechFallback({
              id: principle.id,
              title: principle.title,
              text: principle.storyScript,
            })
          }
        />

        {/* Aotearoa Sky Canopy (Milky Way, Southern Cross, Tautoru) & 9 Maunga Index */}
        <MaungaIndexGrid
          selectedId={selected.item.id}
          activeNarrationId={audioState.activeId}
          isNarrating={isNarrating}
          onSelectMaunga={handleSelectMaungaFromGrid}
          onSelectCelestial={handleSelectCelestial}
        />

        {/* Planetary Near-Reflections & Taupō–Iluru–Red Rain Sequence */}
        <PlanetaryLightEchoExplorer
          selectedPlanetId={selected.kind === 'planet' ? selected.item.id : null}
          activeStageId={activeStageId}
          redRainActive={redRainActive}
          audioState={audioState}
          onSelectPlanet={handleSelectPlanet}
          onSelectStage={handleSelectStage}
          onPauseAudio={() => audioEngine.pauseNarration()}
          onResumeAudio={() => audioEngine.resumeNarration()}
          onStopAudio={() => audioEngine.stopNarration()}
          onPlayStageFallback={(stage) =>
            audioEngine.playBrowserSpeechFallback({
              id: stage.id,
              title: `${stage.indexLabel} · ${stage.title}`,
              text: stage.storyScript,
            })
          }
          onToggleRedRainAndArc={handleToggleRedRainAndArc}
          onStartUpliftStory={handleStartUpliftStory}
        />
      </main>

      <footer className="border-t border-[#141E30] bg-[#05080F] py-8">
        <div className="mx-auto flex max-w-[1360px] flex-col sm:flex-row items-start sm:items-center justify-between gap-4 px-5 sm:px-8 text-xs text-slate-400">
          <span className="font-serif text-base text-[#E9DFC8]">
            Te Whakaata o Matariki
          </span>
          <span>
            3D Lake Reflections · Volumetric Light Beams · Central North Island Volcanic Cones · Taupō–Iluru–Red Rain Observatory
          </span>
        </div>
      </footer>
    </div>
  );
}
