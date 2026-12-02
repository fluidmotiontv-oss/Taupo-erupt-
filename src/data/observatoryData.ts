export interface MaungaStarNode {
  id: string;
  starName: string;
  bayerName: string;
  maungaName: string;
  domain: string;
  elevationMeters: number;
  lat: number;
  lon: number;
  coordinates: string;
  magnitude: number;
  distanceLy: number;
  // Normalized canvas position (0..1) for stereo pan & legacy layout
  xRatio: number;
  // Normalized sky altitude (0..1 within sky region, lower number = higher in sky)
  starYRatio: number;
  // Normalized mountain summit height (0..1 within sky height from horizon)
  peakHeightRatio: number;
  // Pentatonic chime frequency in Hz
  chimeHz: number;
  voiceName: 'Kore' | 'Charon' | 'Zephyr' | 'Puck' | 'Fenrir';
  voiceStyle: string;
  summary: string;
  storyScript: string;
}

export interface PlanetaryReflection {
  id: string;
  teReoName: string;
  planetName: string;
  distanceAu: number;
  roundTripMinutes: number;
  echoRole: string;
  xRatio: number;
  // Closer to bottom of lake (foreground mirror) than the distant stars
  waterDepthRatio: number;
  hue: string;
  chimeHz: number;
  voiceName: 'Kore' | 'Charon' | 'Zephyr' | 'Puck' | 'Fenrir';
  storyScript: string;
}

export interface CelestialFeature {
  id: string;
  teReoName: string;
  englishName: string;
  subtitle: string;
  skySector: string;
  keyStars: string;
  xRatio: number;
  chimeHz: number;
  hue: string;
  voiceName: 'Kore' | 'Charon' | 'Zephyr' | 'Puck' | 'Fenrir';
  summary: string;
  storyScript: string;
}

export const CELESTIAL_FEATURES: CelestialFeature[] = [
  {
    id: 'milky-way-te-ikaroa',
    teReoName: 'Te Ika-roa · Te Mangōroa',
    englishName: 'The Milky Way Over Aotearoa',
    subtitle: 'Galactic River & Waka of Tamarereti',
    skySector: 'South Island → Central Plateau → Northland Arch',
    keyStars: 'Galactic Spine, Dark Rift & 850-Star River',
    xRatio: 0.45,
    chimeHz: 369.99,
    hue: '#89D6E6',
    voiceName: 'Charon',
    summary:
      'The Milky Way arches high across the length of Aotearoa New Zealand like the great celestial canoe Te Waka o Tamarereti, cradling Te Punga (the Southern Cross) in its southern stern and guiding the eye northward toward Tautoru and Matariki.',
    storyScript:
      'Look high above the length of Aotearoa, where the Milky Way—Te Ika-roa, the great fish of the sky, and Te Waka o Tamarereti—spans from the southern peaks across the central plateau. Inside this silver river rides Te Punga, the Southern Cross, serving as the canoe’s steady anchor while its current flows northward past Abu Toru and Matariki, holding every reflected light-beam inside one cosmic tide.',
  },
  {
    id: 'southern-cross-te-punga',
    teReoName: 'Te Punga · Māhutonga',
    englishName: 'The Southern Cross (Crux)',
    subtitle: 'Anchor of the Milky Way & Southern Sky Compass',
    skySector: 'Southern Milky Way Above Te Waipounamu',
    keyStars: 'Acrux · Mimosa · Gacrux · Imai · Ginan + Pointers',
    xRatio: 0.25,
    chimeHz: 329.63,
    hue: '#E9DFC8',
    voiceName: 'Kore',
    summary:
      'Anchored directly within the southern Milky Way above New Zealand, Te Punga—the Southern Cross—paired with the two Pointers marks true south and balances the northern rising of Matariki and Orion’s Belt.',
    storyScript:
      'Suspended inside the southern river of the Milky Way shines Te Punga, the Southern Cross, with warm amber Gacrux at its crown, blazing blue-white Acrux at its foot, and the twin Pointers trailing behind. In the waters below Aotearoa, Te Punga anchors the whole celestial mirror—holding south steady while Abu Toru and Matariki rise over the northern volcanoes.',
  },
  {
    id: 'abu-toru-orions-belt',
    teReoName: 'Abu Toru · Te Tautoru',
    englishName: 'The Path of Three · The Pot (Orion’s Belt)',
    subtitle: 'Three-Star Alignment & Southern Hemisphere Pot',
    skySector: 'Northern Sky Above Te Ika-a-Māui → Points to Matariki',
    keyStars: 'Alnitak · Alnilam · Mintaka · M42 Handle · Puanga',
    xRatio: 0.65,
    chimeHz: 493.88,
    hue: '#F3DFB6',
    voiceName: 'Zephyr',
    summary:
      'Known in Aotearoa as Tautoru—or Abu Toru, the Path of Three—Orion’s three luminous Belt stars form the base of The Pot, with the glowing Orion Nebula curving upward as its handle while the line of three points directly toward Matariki.',
    storyScript:
      'Turn northward above the volcanic plateau to find Abu Toru—Te Tautoru, the Path of Three—where Mintaka, Alnilam, and Alnitak march in an unbroken celestial line. Viewed from Aotearoa, those three belt stars form the gleaming rim of The Pot, with the misty Orion Nebula curving upward as its handle alongside bright Puanga. Follow the Path of Three straight across the dark sky, and its sightline leads directly into Matariki hovering above Lake Taupō.',
  },
];

export const FULL_TRUTH_NARRATION = {
  id: 'full-truth-explanation',
  title: 'The Light-Memory & Kermadec–Taupō Reflection Synthesis',
  voiceName: 'Charon' as const,
  voiceStyle: 'Luminous, unhurried, deeply resonant cosmological narrator',
  storyScript:
    'Look across the obsidian water of Lake Taupō, where sky and earth fold into a single optical mirror. Rising in their exact true positions on the North Island plateau stand nine volcanic cones, with the nine stars of Matariki superimposed directly overhead. Arching high above New Zealand sweeps the Milky Way—a celestial whirlpool resembling the edge of an abyssal vortex, mirrored by an inverted vortex of light below the lake surface, aligned with the incoming path from the east. Cradling the Southern Cross above the south while Abu Toru—the Path of Three in The Pot of Orion’s Belt—points across the northern sky straight to Matariki. When a watery celestial body struck the mid-Pacific Society Islands at the center of the Polynesian triangle, its shockwave plunged down the subduction rift and breached at Taupō in a column of blinding volcanic light, while high-frequency global vibration caused mass liquefaction and mud floods worldwide.',
};

export interface CosmologyStage {
  id: string;
  indexLabel: string;
  title: string;
  subtitle: string;
  epochNote: string;
  metricLabel: string;
  metricValue: string;
  imagePath: string;
  imageCaption: string;
  narrative: string;
  storyScript: string;
  triggersRedRain?: boolean;
}

export const MAUNGA_STAR_NODES: MaungaStarNode[] = [
  {
    id: 'hiwa-hauhungatahi',
    starName: 'Hiwa-i-te-rangi',
    bayerName: 'Celaeno',
    maungaName: 'Maunga Hauhungatahi',
    domain: 'Wishes, aspirations & distant horizon memory',
    elevationMeters: 1521,
    lat: -39.233,
    lon: 175.439,
    coordinates: '39.233° S, 175.439° E',
    magnitude: 5.46,
    distanceLy: 434,
    xRatio: 0.11,
    starYRatio: 0.30,
    peakHeightRatio: 0.42,
    chimeHz: 293.66, // D4
    voiceName: 'Zephyr',
    voiceStyle: 'Quiet, contemplative, gentle storytelling pace',
    summary:
      'Standing on the quiet western margin of the plateau, Hauhungatahi mirrors Hiwa-i-te-rangi—holding future intentions in still water.',
    storyScript:
      'Far to the west stands Maunga Hauhungatahi, mirrored in the quietest reach of the lake as Hiwa-i-te-rangi. Before the ash and crimson rain, this ridge watched clear evening light settle into the dark mirror. Here, people send their hopes across four hundred and thirty-four light-years, trusting the water to hold what has not yet returned.',
  },
  {
    id: 'pohutukawa-ruapehu',
    starName: 'Pōhutukawa',
    bayerName: 'Sterope',
    maungaName: 'Maunga Ruapehu',
    domain: 'Remembrance, ice memory & those carried into light',
    elevationMeters: 2797,
    lat: -39.281,
    lon: 175.564,
    coordinates: '39.281° S, 175.564° E',
    magnitude: 5.76,
    distanceLy: 430,
    xRatio: 0.21,
    starYRatio: 0.22,
    peakHeightRatio: 0.78,
    chimeHz: 329.63, // E4
    voiceName: 'Charon',
    voiceStyle: 'Deep, reverent, measured elder cadence',
    summary:
      'The highest snow-crowned summit holding Te Wai ā-moe crater lake, echoing Pōhutukawa’s vigil for memory carried skyward.',
    storyScript:
      'Rise to the ice crown of Maunga Ruapehu, where the warm crater lake Te Wai ā-moe steams beneath frozen ridges. In the lake reflection below, Ruapehu answers to Pōhutukawa—the star that binds us to ancestors and vanished eras. When the Pacific shockwave pierced the mantle, Ruapehu’s snowfields recorded the flash, holding both frost and fire inside one silver reflection.',
  },
  {
    id: 'tupuanuku-ngauruhoe',
    starName: 'Tupuānuku',
    bayerName: 'Pleione',
    maungaName: 'Maunga Ngāuruhoe',
    domain: 'Earth-grown sustenance & volcanic loam',
    elevationMeters: 2291,
    lat: -39.157,
    lon: 175.632,
    coordinates: '39.157° S, 175.632° E',
    magnitude: 5.09,
    distanceLy: 442,
    xRatio: 0.31,
    starYRatio: 0.38,
    peakHeightRatio: 0.66,
    chimeHz: 349.23, // F4
    voiceName: 'Kore',
    voiceStyle: 'Warm, grounded, rhythmic oral narrator',
    summary:
      'A sharp volcanic cone rooted in mineral-rich pumice, reflecting Tupuānuku and all sustenance nourished by volcanic earth.',
    storyScript:
      'Beside Ruapehu rises the steep symmetry of Ngāuruhoe, twin in reflection to Tupuānuku. Every root and fern that breaks through volcanic pumice drinks the iron and silica scattered by ancient eruptions. When crimson rain returned the sky’s mineral dust to the soil, Ngāuruhoe remembered how destruction turns slowly into nourishment.',
  },
  {
    id: 'matariki-tongariro',
    starName: 'Matariki',
    bayerName: 'Alcyone',
    maungaName: 'Maunga Tongariro',
    domain: 'The gathering eye, health & central massif',
    elevationMeters: 1978,
    lat: -39.108,
    lon: 175.643,
    coordinates: '39.108° S, 175.643° E',
    magnitude: 2.87,
    distanceLy: 444,
    xRatio: 0.42,
    starYRatio: 0.26,
    peakHeightRatio: 0.56,
    chimeHz: 392.0, // G4
    voiceName: 'Kore',
    voiceStyle: 'Luminous, steady, central ceremonial tone',
    summary:
      'The parent massif of emerald crater lakes, aligned with Alcyone—the brightest gathering eye at the center of the cluster.',
    storyScript:
      'At the heart of the plateau lies Maunga Tongariro, whose emerald lakes catch the central star Matariki like an open eye. Four hundred and forty-four light-years separate this summit from Alcyone, yet in still water they touch without distance. From here, the light released at the Taupō breach begins its long outward voyage—only to be answered first by the nearby planets.',
  },
  {
    id: 'waiti-pihanga',
    starName: 'Waitī',
    bayerName: 'Maia',
    maungaName: 'Maunga Pīhanga',
    domain: 'Freshwater rivers, springs & inland lakes',
    elevationMeters: 1325,
    lat: -39.041,
    lon: 175.769,
    coordinates: '39.041° S, 175.769° E',
    magnitude: 3.87,
    distanceLy: 383,
    xRatio: 0.52,
    starYRatio: 0.21,
    peakHeightRatio: 0.44,
    chimeHz: 440.0, // A4
    voiceName: 'Zephyr',
    voiceStyle: 'Fluid, clear, unhurried lakeside voice',
    summary:
      'Forested dome above Lake Rotoaira and the Tongariro headwaters, governing the freshwater currents of Waitī.',
    storyScript:
      'Softened by mist and ancient forest, Maunga Pīhanga looks down upon the clear headwaters that feed Lake Taupō. Its reflection belongs to Waitī, keeper of sweet mountain streams and subterranean aquifers. Every drop that falls into this basin carries a chemical signature of the stars and the red rain that once stained its creeks.',
  },
  {
    id: 'waita-kakaramea',
    starName: 'Waitā',
    bayerName: 'Taygeta',
    maungaName: 'Maunga Kakaramea',
    domain: 'Oceanic memory & geothermal mineral tides',
    elevationMeters: 1300,
    lat: -38.983,
    lon: 175.706,
    coordinates: '38.983° S, 175.706° E',
    magnitude: 4.30,
    distanceLy: 437,
    xRatio: 0.62,
    starYRatio: 0.34,
    peakHeightRatio: 0.40,
    chimeHz: 493.88, // B4
    voiceName: 'Charon',
    voiceStyle: 'Resonant, calm, deep oceanic cadence',
    summary:
      'Ochre-clay geothermal ridge linking the Kermadec Trench watery impact conduit to the inland lake mirror of Waitā.',
    storyScript:
      'Steaming red and ochre clays give Maunga Kakaramea its name, standing just south of the lake where geothermal vents breathe. In its reflection shines Waitā, star of the great ocean. Though inland by a hundred kilometres, Kakaramea remembers the watery body that struck the Kermadec Trench—driving ocean pressure down the subduction conduit beneath the crust until Taupō opened to the sky.',
  },
  {
    id: 'ururangi-pureora',
    starName: 'Ururangi',
    bayerName: 'Merope',
    maungaName: 'Maunga Pureora',
    domain: 'Winds of the sky & ripple cadence on water',
    elevationMeters: 1165,
    lat: -38.549,
    lon: 175.632,
    coordinates: '38.549° S, 175.632° E',
    magnitude: 4.18,
    distanceLy: 359,
    xRatio: 0.72,
    starYRatio: 0.27,
    peakHeightRatio: 0.36,
    chimeHz: 523.25, // C5
    voiceName: 'Zephyr',
    voiceStyle: 'Airy, lyrical, measured nocturnal storytelling',
    summary:
      'Western forest crest that governs the seasonal winds, deciding whether the lake holds a glass mirror or breaks into ripples.',
    storyScript:
      'To the northwest rises Maunga Pureora, guardian of high canopy winds and reflection of Ururangi. When Pureora breathes across the plateau, the mirror of Lake Taupō shivers, fracturing starlight into a thousand drifting ribbons. Only when Ururangi rests does the water settle flat enough to show the planets passing closer than the stars.',
  },
  {
    id: 'waipunarangi-titiraupenga',
    starName: 'Waipunarangi',
    bayerName: 'Electra',
    maungaName: 'Maunga Titiraupenga',
    domain: 'Sky-pooled rain & crimson aerosol fallout',
    elevationMeters: 1042,
    lat: -38.374,
    lon: 175.708,
    coordinates: '38.374° S, 175.708° E',
    magnitude: 3.70,
    distanceLy: 442,
    xRatio: 0.81,
    starYRatio: 0.40,
    peakHeightRatio: 0.34,
    chimeHz: 587.33, // D5
    voiceName: 'Kore',
    voiceStyle: 'Gentle, evocative, crystalline rain cadence',
    summary:
      'Rhyolitic pinnacle catching high-altitude Tasman clouds and the memory of red rain descending after the Iluru ejection.',
    storyScript:
      'Look north to the volcanic spire of Titiraupenga, paired in the water with Waipunarangi—the pool of rain suspended in the sky. After the eruption vaulted the red monolith Iluru westward across the sea, iron-rich dust hung high in the stratosphere. It was Waipunarangi that gathered those crimson droplets and returned them to Lake Taupō as red rain.',
  },
  {
    id: 'tupuarangi-tauhara',
    starName: 'Tupuārangi',
    bayerName: 'Atlas',
    maungaName: 'Maunga Tauhara',
    domain: 'Canopy heights, birdsong & eastern dawn light',
    elevationMeters: 1088,
    lat: -38.693,
    lon: 176.163,
    coordinates: '38.693° S, 176.163° E',
    magnitude: 3.63,
    distanceLy: 431,
    xRatio: 0.90,
    starYRatio: 0.24,
    peakHeightRatio: 0.46,
    chimeHz: 659.25, // E5
    voiceName: 'Puck',
    voiceStyle: 'Clear, expressive, attentive dawn storyteller',
    summary:
      'Solitary sentinel on the eastern shore of Lake Taupō, greeting the rising Matariki cluster and planetary dawn reflections.',
    storyScript:
      'Alone on the eastern shore of Lake Taupō stands Maunga Tauhara, twin of Tupuārangi in the canopy above. Each pre-dawn winter morning, Tauhara watches the Matariki cluster climb above the caldera rim. Long before light from those distant stars finishes its centuries-long circuit, Tauhara sees the inner planets flash back the same earthly memory across the bay.',
  },
];

export const PLANETARY_REFLECTIONS: PlanetaryReflection[] = [
  {
    id: 'kopu-venus',
    teReoName: 'Kōpū',
    planetName: 'Venus',
    distanceAu: 0.28,
    roundTripMinutes: 4.7,
    echoRole: 'Nearest cloud-mirror; returns the Taupō flash in under five minutes',
    xRatio: 0.27,
    waterDepthRatio: 0.72,
    hue: '#F3DFB6',
    chimeHz: 523.25,
    voiceName: 'Zephyr',
    storyScript:
      'Closer to the shore than any star shimmers Kōpū, the evening and morning brilliance of Venus. At less than three-tenths of an astronomical unit, its thick pale clouds bounce Earth’s volcanic light back in under five minutes. While Matariki’s light takes centuries to cross deep space, Kōpū keeps the memory of the Taupō flash almost within living breath.',
  },
  {
    id: 'whiro-mercury',
    teReoName: 'Whiro',
    planetName: 'Mercury',
    distanceAu: 0.61,
    roundTripMinutes: 10.1,
    echoRole: 'Solar-horizon echo Skimming the dawn waterline',
    xRatio: 0.40,
    waterDepthRatio: 0.80,
    hue: '#C8D6E5',
    chimeHz: 587.33,
    voiceName: 'Puck',
    storyScript:
      'Near the edge of solar twilight sits Whiro, Mercury, skimming the lower water reflection. Ten minutes is all light needs to strike its silicate plain and return to the lake surface. It holds the earliest, sharpest echo of the Pacific impact—returning the signal long before the outer sky has heard it.',
  },
  {
    id: 'matawhero-mars',
    teReoName: 'Matawhero',
    planetName: 'Mars',
    distanceAu: 0.52,
    roundTripMinutes: 8.6,
    echoRole: 'Iron-oxide twin resonating with Iluru red rock, Australian dust & red rain',
    xRatio: 0.56,
    waterDepthRatio: 0.68,
    hue: '#D96B43',
    chimeHz: 440.0,
    voiceName: 'Charon',
    storyScript:
      'Red-eyed Matawhero, Mars, burns low in the foreground water like a droplet of the red rain itself. Its iron-oxide desert answers the ejected red rock of Iluru and the vast red dust blanketing central Australia after the Kermadec–Taupō breach. Eight point six minutes of light-travel turn Matawhero into a near-field mirror of Earth’s red-rain memory.',
  },
  {
    id: 'parearau-jupiter',
    teReoName: 'Pareārau',
    planetName: 'Jupiter',
    distanceAu: 4.2,
    roundTripMinutes: 69.9,
    echoRole: 'Mid-system banded reflector holding a seventy-minute echo',
    xRatio: 0.73,
    waterDepthRatio: 0.58,
    hue: '#E2B478',
    chimeHz: 392.0,
    voiceName: 'Kore',
    storyScript:
      'Further out across the calm water lies Pareārau, Jupiter, wide and steady with banded storm light. Seventy minutes pass between the Taupō eruption flash leaving the caldera and its reflection returning from Jupiter’s ammonia clouds. It bridges human hours and cosmic centuries—closer than Matariki, yet patient enough to hold a whole tide.',
  },
  {
    id: 'whakau-saturn',
    teReoName: 'Whakau',
    planetName: 'Saturn',
    distanceAu: 8.52,
    roundTripMinutes: 141.7,
    echoRole: 'Outer ring-mirror; last planetary sentinel before stellar deep time',
    xRatio: 0.86,
    waterDepthRatio: 0.50,
    hue: '#D8C79E',
    chimeHz: 329.63,
    voiceName: 'Charon',
    storyScript:
      'At the outer edge of the planetary mirror floats Whakau, Saturn, whose ice rings catch pale golden light over two hours after it leaves Earth. Beyond Whakau, the lake deepens into centuries—four hundred and forty-four years to reach Matariki alone. Thus the planets sit closer to the shoreline, returning the same memory while the stars are still waiting to receive it.',
  },
];

export const NORTH_ISLAND_UPLIFT_SYNTHESIS = {
  id: 'north-island-uplift-synthesis',
  title: 'Seafloor Crustal Uplift & The Auckland Volcanic Field',
  subtitle: 'North Island Rising From Seafloor · East Cape Surge · 70 Auckland Volcanic Cones · Parakai, Hot Water Beach & Cathedral Cove',
  voiceName: 'Charon' as const,
  voiceStyle: 'Evocative, majestic, deep geomythic narrator',
  summary:
    'The North Island of Aotearoa was once submerged ocean floor before crustal tectonic surge pulled the land upward toward the East Cape. As the crust stretched, seventy volcanic cones erupted across the Auckland isthmus while geothermal waters carved coastal thermal springs and golden bays like Parakai, Hot Water Beach, and Cathedral Cove.',
  storyScript:
    'Before mountains pierced the sky, the North Island of Aotearoa lay submerged beneath the ocean floor. Driven by immense tectonic pressure surging toward the East Cape, the continental crust was wrenched upward out of the sea in a titanic pulse of tectonic uplift. Across the Auckland isthmus, seventy volcanic cones popped up in clusters of fire and ash, while deep subterranean thermal veins broke through along the coast—giving birth to the natural hot water beaches of Hot Water Beach, Parakai, and the sculpted rock arches of Cathedral Cove.',
};

export const PACIFIC_TRIANGLE_SYNTHESIS = {
  id: 'pacific-triangle-synthesis',
  title: 'The Society Islands Impact & Polynesian Triangle Synthesis',
  subtitle: 'Mid-Pacific Water Planet Impact · NZ, Rapanui & Hawaii Triangle · Japan Antipode · Taupō & Grand Canyon Vents · Mud Flood Liquefaction',
  voiceName: 'Charon' as const,
  voiceStyle: 'Deep, resonant, unhurried geomythic narrator',
  summary:
    'A small water planet striking the mid-Pacific Society Islands at the exact center of the Polynesian triangle (New Zealand, Rapanui, Hawaii)—with Japan as the antipodal inverse triangle. The impact fractured the corners of the triangle, bursting forth in dual vents at Taupō and the Grand Canyon, while high-frequency global vibration caused mass liquefaction and buried buildings in a planetary mud flood.',
  storyScript:
    'Consider a small watery celestial body plunging into the mid-Pacific at the Society Islands—the exact center of the great Polynesian triangle formed by Aotearoa New Zealand, Rapanui, and Hawaii, with Japan mirroring as the upside-down antipodal triangle across the globe. That impact fractured the corner islands and sent massive supercritical water bubbles plunging through the mantle: one exploding upward through the Taupō caldera, and another carving out the massive chasm of the Grand Canyon. As the planetary crust vibrated at immense frequencies, liquefaction liquefied surface soils worldwide, burying ancient stone structures in a titanic mud flood of stone and water.',
};

export const COSMOLOGY_STAGES: CosmologyStage[] = [
  {
    id: 'stage-pacific-impact',
    indexLabel: 'Phase 01',
    title: 'Watery Body Impact at the Kermadec Trench',
    subtitle: 'Subduction Shock & Initial Light Release',
    epochNote: 'T + 0.00 s · Kermadec Trench (30.5° S, 177.2° W)',
    metricLabel: 'Impact Energy Conduit',
    metricValue: 'Kermadec Trench → Taupō Volcanic Arc',
    imagePath: '/src/assets/images/pacific_watery_impact_1796166052424.jpg',
    imageCaption: 'Plate I — Hydrated celestial body entering the Kermadec Trench in the southwest Pacific.',
    narrative:
      'A dense, water-bearing celestial body plunges directly from the east—off the coast of Napier and Hawke’s Bay—into the oceanic trench, flashing abyssal seawater into supercritical steam and driving a hydraulic shockwave westward along the subduction conduit toward Taupō, while the impact flash escapes skyward toward the planets.',
    storyScript:
      'In the first phase, a watery celestial body plunges in from the east, striking the ocean trench off the coast of Napier and Hawke’s Bay. Its kinetic shock drives superheated water westward along the deep subduction conduit directly toward the Taupō volcanic plateau, while the flare of impact escapes skyward—carrying the memory of water meeting stone toward the waiting planets.',
  },
  {
    id: 'stage-taupo-exit',
    indexLabel: 'Phase 02',
    title: 'Taupō Caldera Exit & Luminous Eruption',
    subtitle: 'Kermadec Pressure Breaches the Central Plateau',
    epochNote: 'T + 14 min · 38.80° S, 175.90° E',
    metricLabel: 'Caldera Mirror Aperture',
    metricValue: '616 km² Volcanic Basin',
    imagePath: '/src/assets/images/taupo_iluru_ejection_1796166052373.jpg',
    imageCaption: 'Plate II — Taupō caldera acting as an incandescent pressure-release lens.',
    narrative:
      'Channelled southwest from the Kermadec Trench along deep crustal fractures, the pressurized plume erupts violently through the Taupō caldera. The nine surrounding Maunga stand around the luminous column like sighting stones, reflecting the flare against the inner planetary clouds.',
    storyScript:
      'Focused southwest from the Kermadec Trench beneath the Central North Island, the pressure exits at Taupō. The caldera opens as a luminous volcanic lens ringed by Ruapehu, Tongariro, and Tauhara. Before that light even reaches Saturn, Venus and Mars are already reflecting the eruption back into the rising lake waters.',
  },
  {
    id: 'stage-iluru-ejection',
    indexLabel: 'Phase 03',
    title: 'Iluru Ejection & Red Dust Over Australia',
    subtitle: 'Ballistic Westward Arc & Iron-Oxide Fallout',
    epochNote: 'T + 42 min · Trajectory 2,940 km WNW',
    metricLabel: 'Continental Fallout',
    metricValue: 'Iluru Monolith + Australian Red Dust',
    imagePath: '/src/assets/images/taupo_iluru_ejection_1796166052373.jpg',
    imageCaption: 'Plate III — Westward ballistic arc of Iluru and red rock dust settling across central Australia.',
    narrative:
      'In this speculative geomythic trajectory, the Kermadec–Taupō eruption vaults a colossal core of iron-bearing red rock—Iluru—cleanly westward across the Tasman Sea, while vast plumes of pulverized hematite and red dust settle across the Australian interior, giving the continent its enduring crimson floor.',
    storyScript:
      'Carried upward on the tilted throat of the eruption, the red rock heart—Iluru—clears the Tasman horizon in a high ballistic arc. Behind it trails an immense veil of oxidized iron dust, settling over Australia as red rock and crimson desert sand—a continental witness to the Kermadec impact.',
  },
  {
    id: 'stage-red-rain',
    indexLabel: 'Phase 04',
    title: 'Red Rain & Near-Planetary Return',
    subtitle: 'Iron-Oxide Fallout Meets the Planetary Mirror',
    epochNote: 'T + 142 min → 888 yr Horizon',
    metricLabel: 'Planetary vs. Stellar Return',
    metricValue: '4.7 min (Kōpū) vs. 888 yr (Matariki)',
    imagePath: '/src/assets/images/red_rain_reflection_1796166053731.jpg',
    imageCaption: 'Plate IV — Crimson mineral rain breaking the obsidian mirror of Lake Taupō.',
    narrative:
      'Suspended iron-oxide dust from the Australian fallout plume circles the high stratosphere and condenses into red rain over the refilling Taupō basin. As crimson droplets ripple the calm water, the nearby planets return the memory of the event in minutes—centuries before Matariki’s 888-year light circuit.',
    storyScript:
      'Finally, the sky cools and red rain begins to fall—iron-oxide dust returning through Waipunarangi onto the dark mirror of Lake Taupō. Look into the ripples: Venus, Mars, Jupiter, and Saturn shine closer to the shore because their reflected light returns the same Kermadec and Taupō memory in minutes, long before Matariki’s distant stars can send that light back to Earth.',
    triggersRedRain: true,
  },
];
