import React from 'react';
import { Volume2 } from 'lucide-react';
import {
  MAUNGA_STAR_NODES,
  CELESTIAL_FEATURES,
  MaungaStarNode,
  CelestialFeature,
} from '../data/observatoryData';

interface Props {
  selectedId: string;
  activeNarrationId: string | null;
  isNarrating: boolean;
  onSelectMaunga: (node: MaungaStarNode) => void;
  onSelectCelestial: (feature: CelestialFeature) => void;
}

export const MaungaIndexGrid: React.FC<Props> = ({
  selectedId,
  activeNarrationId,
  isNarrating,
  onSelectMaunga,
  onSelectCelestial,
}) => {
  return (
    <section
      id="maunga-stars"
      aria-labelledby="maunga-index-heading"
      className="mx-auto max-w-[1360px] px-5 sm:px-8 py-16 border-t border-[#162033]"
    >
      {/* Overhead Aotearoa Sky Canopy: Milky Way, Southern Cross & Abu Toru (The Pot / Orion's Belt) */}
      <div className="mb-14">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-widest text-[#E29D54]">
              Overhead Sky Canopy · Combined Above Aotearoa
            </p>
            <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-medium text-[#F4EFE4]">
              Milky Way, Southern Cross & Abu Toru (The Pot)
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-slate-400">
            Above New Zealand, the Milky Way carries Te Punga (the Southern
            Cross) while Abu Toru—the Path of Three in The Pot of Orion’s
            Belt—points straight across the northern sky toward Matariki.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 lg:grid-cols-3 gap-5">
          {CELESTIAL_FEATURES.map((feat, idx) => {
            const isSelected = selectedId === feat.id;
            const isSpeaking = isNarrating && activeNarrationId === feat.id;

            return (
              <button
                key={feat.id}
                type="button"
                onClick={() => onSelectCelestial(feat)}
                className={`group text-left rounded-xl border p-5 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E29D54] ${
                  isSelected
                    ? 'border-[#E29D54]/70 bg-[#141724]'
                    : 'border-[#192438] bg-[#090F1B] hover:border-[#2C3E5E] hover:bg-[#0D1526]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="text-xs text-slate-400">
                    <span className="font-mono tabular-nums text-slate-500">
                      0{idx + 1}
                    </span>
                    <span className="mx-2" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-[#E9DFC8] font-medium">
                      {feat.englishName}
                    </span>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1 text-xs font-mono shrink-0 ${
                      isSpeaking
                        ? 'text-[#E29D54]'
                        : isSelected
                          ? 'text-[#F3DFB6]'
                          : 'text-slate-500 group-hover:text-slate-300'
                    }`}
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    <span>{isSpeaking ? 'Speaking' : 'Listen'}</span>
                  </span>
                </div>

                <h3 className="mt-2.5 font-serif text-2xl font-medium text-[#F4EFE4]">
                  {feat.teReoName}
                </h3>

                <p className="mt-2 text-sm leading-relaxed text-slate-300">
                  {feat.summary}
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-[#162033] pt-3 font-mono text-[11px] text-[#67B7C9]">
                  <span>{feat.keyStars}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-t border-[#162033] pt-14">
        <div className="max-w-2xl">
          <p className="font-mono text-xs uppercase tracking-widest text-[#67B7C9]">
            Nine Reflections · Central North Island
          </p>
          <h2
            id="maunga-index-heading"
            className="mt-2 font-serif text-3xl sm:text-4xl font-medium text-[#F4EFE4]"
          >
            Matariki Stars Mapped to the Sacred Maunga
          </h2>
        </div>
        <p className="max-w-md text-sm leading-relaxed text-slate-400">
          Each peak around the Taupō volcanic plateau answers one star of the
          Matariki cluster in the lake mirror. Select any peak to focus its
          sightline and hear its oral story.
        </p>
      </div>

      <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {MAUNGA_STAR_NODES.map((node, index) => {
          const isSelected = selectedId === node.id;
          const isSpeaking = isNarrating && activeNarrationId === node.id;

          return (
            <button
              key={node.id}
              type="button"
              onClick={() => onSelectMaunga(node)}
              className={`group text-left rounded-xl border p-5 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#67B7C9] ${
                isSelected
                  ? 'border-[#67B7C9]/60 bg-[#0E1729]'
                  : 'border-[#192438] bg-[#090F1B] hover:border-[#2C3E5E] hover:bg-[#0D1526]'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="text-xs text-slate-400">
                  <span className="font-mono tabular-nums text-slate-500">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span className="mx-2" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-[#E9DFC8] font-medium">
                    {node.starName}
                  </span>
                  <span className="mx-1.5" aria-hidden="true">
                    /
                  </span>
                  <span>{node.bayerName}</span>
                </div>

                <span
                  className={`inline-flex items-center gap-1 text-xs font-mono shrink-0 ${
                    isSpeaking
                      ? 'text-[#E29D54]'
                      : isSelected
                        ? 'text-[#67B7C9]'
                        : 'text-slate-500 group-hover:text-slate-300'
                  }`}
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  <span>{isSpeaking ? 'Speaking' : 'Listen'}</span>
                </span>
              </div>

              <h3 className="mt-2.5 font-serif text-2xl font-medium text-[#F4EFE4]">
                {node.maungaName}
              </h3>

              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                {node.summary}
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-[#162033] pt-3 font-mono text-[11px] tabular-nums text-slate-400">
                <span>{node.elevationMeters.toLocaleString()} m</span>
                <span aria-hidden="true">·</span>
                <span>{node.distanceLy} ly</span>
                <span aria-hidden="true">·</span>
                <span>{node.coordinates}</span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};
