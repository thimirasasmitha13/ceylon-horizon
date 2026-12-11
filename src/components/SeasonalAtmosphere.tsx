import { useEffect, useMemo, useState } from 'react';
import {
  AnimationSpeed,
  OccasionDisplayMode,
  SpecialOccasionTheme,
} from '../config/specialOccasions';

export interface VisitorOccasionPreferences {
  animationsDisabled: boolean;
  effectsDisabled: boolean;
  musicMuted: boolean;
}

interface ParticleSpec {
  id: number;
  left: string;
  size: number;
  baseDuration: number;
  delay: string;
  top: string;
  variant: number;
}

const ALL_PARTICLES: ParticleSpec[] = [
  { id: 1, left: '4%', size: 6, baseDuration: 11, delay: '0s', top: '14%', variant: 0 },
  { id: 2, left: '10%', size: 5, baseDuration: 14, delay: '-3s', top: '34%', variant: 1 },
  { id: 3, left: '17%', size: 7, baseDuration: 10, delay: '-6s', top: '22%', variant: 2 },
  { id: 4, left: '24%', size: 5, baseDuration: 13, delay: '-2s', top: '60%', variant: 3 },
  { id: 5, left: '31%', size: 6, baseDuration: 12, delay: '-7s', top: '18%', variant: 0 },
  { id: 6, left: '38%', size: 8, baseDuration: 15, delay: '-4s', top: '42%', variant: 1 },
  { id: 7, left: '46%', size: 5, baseDuration: 11, delay: '-8s', top: '28%', variant: 2 },
  { id: 8, left: '53%', size: 7, baseDuration: 14, delay: '-1s', top: '68%', variant: 3 },
  { id: 9, left: '61%', size: 6, baseDuration: 12, delay: '-5s', top: '16%', variant: 0 },
  { id: 10, left: '68%', size: 5, baseDuration: 10, delay: '-9s', top: '52%', variant: 1 },
  { id: 11, left: '75%', size: 7, baseDuration: 13, delay: '-2.5s', top: '25%', variant: 2 },
  { id: 12, left: '82%', size: 6, baseDuration: 11.5, delay: '-6.5s', top: '44%', variant: 3 },
  { id: 13, left: '88%', size: 5, baseDuration: 12.5, delay: '-3.5s', top: '30%', variant: 0 },
  { id: 14, left: '94%', size: 6, baseDuration: 14.5, delay: '-7.5s', top: '58%', variant: 1 },
  { id: 15, left: '14%', size: 7, baseDuration: 13.5, delay: '-4.2s', top: '76%', variant: 2 },
  { id: 16, left: '42%', size: 6, baseDuration: 11.2, delay: '-8.4s', top: '80%', variant: 3 },
  { id: 17, left: '71%', size: 7, baseDuration: 12.8, delay: '-1.8s', top: '72%', variant: 0 },
  { id: 18, left: '58%', size: 5, baseDuration: 10.6, delay: '-5.8s', top: '36%', variant: 1 },
];

function getSpeedMultiplier(speed: AnimationSpeed): number {
  if (speed === 'slow') return 1.55;
  if (speed === 'festive') return 0.68;
  return 1;
}

export function SeasonalAtmosphere({
  theme,
  displayMode,
  enabled,
  visitorPrefs,
}: {
  theme: SpecialOccasionTheme;
  displayMode: OccasionDisplayMode;
  enabled: boolean;
  visitorPrefs: VisitorOccasionPreferences;
}) {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(max-width: 767px)');
    const sync = () => setIsMobile(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const showParticles = useMemo(() => {
    if (!enabled || theme.id === 'default' || theme.sceneKind === 'none') return false;
    if (visitorPrefs.effectsDisabled || visitorPrefs.animationsDisabled) return false;
    if (!theme.effects.particlesEnabled) return false;
    return isMobile
      ? theme.responsive.mobileAnimationsEnabled
      : theme.responsive.desktopParticles;
  }, [enabled, theme, visitorPrefs, isMobile]);

  const showDecorations = useMemo(() => {
    if (!enabled || theme.id === 'default' || theme.sceneKind === 'none') return false;
    if (visitorPrefs.effectsDisabled) return false;
    if (!theme.effects.cornerDecorationsEnabled) return false;
    return isMobile
      ? theme.responsive.mobileDecorationsEnabled
      : theme.responsive.desktopDecorations;
  }, [enabled, theme, visitorPrefs, isMobile]);

  if (!enabled || theme.id === 'default' || theme.sceneKind === 'none' || visitorPrefs.effectsDisabled) {
    return null;
  }

  const speedFactor = getSpeedMultiplier(theme.effects.animationSpeed);
  const intensityScale = Math.max(0.15, Math.min(1, (theme.effects.intensityPercent || 75) / 100));
  const modeMultiplier = displayMode === 'full' ? 1 : 0.6;
  const particleCount = showParticles
    ? Math.max(4, Math.round(ALL_PARTICLES.length * intensityScale * (isMobile ? 0.5 : 1) * modeMultiplier))
    : 0;
  const visibleParticles = ALL_PARTICLES.slice(0, particleCount);
  const animPaused = visitorPrefs.animationsDisabled;
  const decorOpacity = Number((0.28 + intensityScale * 0.42) * modeMultiplier).toFixed(2);
  const scene = theme.sceneKind;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-20 overflow-hidden select-none"
    >
      {/* Top & Radial Harmonized Atmospheric Glow */}
      <div
        className="absolute inset-x-0 top-0 h-80 transition-opacity duration-500"
        style={{
          opacity: displayMode === 'full' ? 0.95 : 0.55,
          background: `radial-gradient(ellipse 80% 65% at 50% 0%, ${theme.palette.glowPrimary}, transparent 75%)`,
        }}
      />

      {displayMode === 'full' && (
        <div
          className="absolute inset-x-0 bottom-0 h-72"
          style={{
            background: `radial-gradient(ellipse 85% 65% at 50% 100%, ${theme.palette.glowSecondary}, transparent 78%)`,
          }}
        />
      )}

      {/* Custom Uploaded Decoration Image Overlay if provided */}
      {showDecorations && theme.customDecorationImageUrl && (
        <img
          src={theme.customDecorationImageUrl}
          alt=""
          referrerPolicy="no-referrer"
          className="absolute top-20 right-4 h-36 w-36 rounded-2xl object-contain opacity-65 sm:right-8 sm:h-48 sm:w-48"
          style={{
            opacity: Number(decorOpacity),
            animation: animPaused ? 'none' : `occasion-float ${6 * speedFactor}s ease-in-out infinite`,
          }}
        />
      )}

      {/* ===================================================================== */}
      {/* SCENE DECORATIONS (Desktop & Mobile Responsive Artwork)               */}
      {/* ===================================================================== */}
      {showDecorations && (
        <div style={{ opacity: decorOpacity }} className="absolute inset-0">
          {/* 1. CHRISTMAS WONDERLAND: Fairy lights, Flying Santa Sleigh + Reindeer, Trees, Bells, Snow Globe, Gifts */}
          {scene === 'christmas_wonderland' && (
            <>
              {/* Glowing string lights along top edge */}
              <svg viewBox="0 0 1200 58" preserveAspectRatio="none" className="absolute inset-x-0 top-0 h-14 w-full">
                <path
                  d="M0 10 Q 150 42 300 12 T 600 14 T 900 12 T 1200 10"
                  fill="none"
                  stroke="rgba(253, 224, 71, 0.35)"
                  strokeWidth="1.5"
                />
                {[80, 180, 290, 410, 520, 630, 740, 860, 970, 1090].map((cx, i) => (
                  <circle
                    key={cx}
                    cx={cx}
                    cy={i % 2 === 0 ? 25 : 17}
                    r="4.5"
                    fill={i % 3 === 0 ? '#FDE047' : i % 3 === 1 ? '#FB7185' : '#34D399'}
                  />
                ))}
              </svg>

              {/* Animated Flying Santa Sleigh + Reindeer across upper twilight */}
              {!animPaused && (
                <div
                  className="absolute top-24 left-0 w-56 text-amber-100/80 sm:top-28 sm:w-72"
                  style={{
                    animation: `occasion-sleigh ${26 * speedFactor}s linear infinite`,
                  }}
                >
                  <svg viewBox="0 0 320 75" fill="none" className="w-full">
                    {/* Reindeer lead + antler silhouettes */}
                    <path
                      d="M255 38c6-5 15-4 20 2l12-8-3-9m5 9l7-6m-22 14l-6 14m14-14l4 14M208 42c6-5 14-4 19 2l11-8-2-8m4 8l6-5m-20 13l-5 13m12-13l4 13"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                    {/* Reins */}
                    <path d="M122 46 Q 185 36 270 40" stroke="rgba(253,224,71,0.55)" strokeWidth="1" strokeDasharray="3 3" />
                    {/* Santa Sleigh & silhouette */}
                    <path
                      d="M42 54c18 8 54 8 76-2M52 50c-6-10 4-22 18-22h34c8 0 12 8 10 18H52Z"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      fill="rgba(220, 38, 38, 0.25)"
                    />
                    {/* Santa hat & gifts sack */}
                    <circle cx="88" cy="24" r="6" fill="currentColor" />
                    <path d="M56 32c-2-8 10-12 16-4" fill="rgba(251, 191, 36, 0.35)" />
                  </svg>
                </div>
              )}

              {/* Pine tree & gift boxes corner */}
              <svg viewBox="0 0 220 220" className="absolute bottom-6 left-4 h-40 w-40 text-emerald-200/50 sm:h-52 sm:w-52" fill="none">
                <polygon points="80,26 42,88 118,88" stroke="currentColor" strokeWidth="1.5" fill="rgba(16,185,129,0.08)" />
                <polygon points="80,62 30,132 130,132" stroke="currentColor" strokeWidth="1.5" fill="rgba(16,185,129,0.08)" />
                <polygon points="80,104 20,178 140,178" stroke="currentColor" strokeWidth="1.5" fill="rgba(16,185,129,0.08)" />
                <rect x="72" y="178" width="16" height="22" stroke="currentColor" strokeWidth="1.3" />
                {/* Star */}
                <path d="M80 12l3 8h8l-6 5 2 8-7-5-7 5 2-8-6-5h8Z" fill="#FDE047" />
                {/* Gift boxes */}
                <rect x="148" y="156" width="38" height="36" rx="4" stroke="#FBBF24" strokeWidth="1.5" fill="rgba(220,38,38,0.16)" />
                <path d="M167 156v36M148 174h38" stroke="#FBBF24" strokeWidth="1.3" />
              </svg>

              {/* Bells & Snow Globe corner right */}
              <svg viewBox="0 0 180 180" className="absolute top-24 right-6 h-32 w-32 text-amber-200/55 sm:h-40 sm:w-40" fill="none">
                <circle cx="115" cy="95" r="44" stroke="currentColor" strokeWidth="1.4" fill="rgba(255,255,255,0.03)" />
                <path d="M86 144h58l-6 12H92Z" stroke="currentColor" strokeWidth="1.4" />
                <polygon points="115,68 96,104 134,104" stroke="#6EE7B7" strokeWidth="1.3" />
                <path d="M46 42c-8 10-8 24-12 34h28c-4-10-4-24-12-34Z" stroke="#FBBF24" strokeWidth="1.5" />
                <circle cx="48" cy="80" r="3" fill="#FBBF24" />
              </svg>
            </>
          )}

          {/* 2. NEW YEAR FIREWORKS: Bursting rockets & champagne gold filigree */}
          {scene === 'new_year_fireworks' && (
            <>
              <svg
                viewBox="0 0 240 240"
                className="absolute top-20 right-6 h-48 w-48 text-amber-300/65"
                fill="none"
                style={{
                  animation: animPaused ? 'none' : `occasion-firework ${4.2 * speedFactor}s ease-out infinite`,
                }}
              >
                {Array.from({ length: 16 }).map((_, idx) => {
                  const angle = (idx * 22.5 * Math.PI) / 180;
                  const x2 = 120 + Math.cos(angle) * 84;
                  const y2 = 120 + Math.sin(angle) * 84;
                  return (
                    <line
                      key={idx}
                      x1="120"
                      y1="120"
                      x2={x2}
                      y2={y2}
                      stroke="currentColor"
                      strokeDasharray="4 6"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                    />
                  );
                })}
                <circle cx="120" cy="120" r="10" fill="#FDE68A" />
              </svg>
              <svg
                viewBox="0 0 200 200"
                className="absolute top-36 left-8 h-36 w-36 text-yellow-200/45"
                fill="none"
                style={{
                  animation: animPaused ? 'none' : `occasion-firework ${5.2 * speedFactor}s ease-out 1.4s infinite`,
                }}
              >
                {Array.from({ length: 12 }).map((_, idx) => {
                  const angle = (idx * 30 * Math.PI) / 180;
                  const x2 = 100 + Math.cos(angle) * 68;
                  const y2 = 100 + Math.sin(angle) * 68;
                  return (
                    <line
                      key={idx}
                      x1="100"
                      y1="100"
                      x2={x2}
                      y2={y2}
                      stroke="currentColor"
                      strokeDasharray="2 7"
                      strokeWidth="1.4"
                    />
                  );
                })}
              </svg>
            </>
          )}

          {/* 3. ESALA PERAHERA (SRI LANKAN ROYAL SHOWCASE): Temple arch, drummers, dancers, tuskers & pandam embers */}
          {scene === 'esala_perahera' && (
            <>
              {/* Ornate Kandyan Makara Temple Arch framing right sky */}
              <svg viewBox="0 0 220 220" className="absolute top-20 right-4 h-44 w-44 text-amber-300/55 sm:right-8 sm:h-52 sm:w-52" fill="none">
                <path d="M40 190c0-68 30-118 70-138 40 20 70 70 70 138" stroke="currentColor" strokeWidth="1.6" />
                <path d="M58 190c0-52 22-92 52-110 30 18 52 58 52 110" stroke="currentColor" strokeDasharray="3 5" strokeWidth="1.2" />
                {/* Ceremonial brass oil flame */}
                <path d="M110 18c10 16 12 28 0 38-12-10-10-22 0-38Z" fill="rgba(251, 191, 36, 0.35)" stroke="currentColor" strokeWidth="1.5" />
                <path d="M88 190h44" stroke="currentColor" strokeWidth="2" />
              </svg>

              {/* Dignified Kandyan Perahera Procession Frieze along bottom horizon (Drummer, Ves Dancer, Decorated Tusker) */}
              <svg
                viewBox="0 0 900 120"
                className="absolute inset-x-0 bottom-0 h-24 w-full text-amber-200/45 sm:h-28"
                preserveAspectRatio="xMidYMax meet"
                fill="none"
              >
                {/* Ground temple terrace line */}
                <line x1="40" y1="108" x2="860" y2="108" stroke="currentColor" strokeWidth="1" strokeDasharray="6 6" />
                {/* Kandyan Getabera Drummer silhouette */}
                <g transform="translate(150, 32)">
                  <circle cx="24" cy="14" r="6" stroke="currentColor" strokeWidth="1.5" />
                  <path d="M24 20v26l-10 28M24 46l10 28M16 32l24 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                  <ellipse cx="38" cy="40" rx="14" ry="7" stroke="#FBBF24" strokeWidth="1.5" />
                </g>
                {/* Kandyan Ves Dancer headdress silhouette */}
                <g transform="translate(260, 26)">
                  <path d="M14 14l10-10 10 10" stroke="#FBBF24" strokeWidth="1.5" />
                  <circle cx="24" cy="20" r="6" stroke="currentColor" strokeWidth="1.5" />
                  <path d="M24 26l-8 22 16 0-8-22ZM16 48l-6 30M32 48l6 30M10 30l-8-8M38 30l8-8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </g>
                {/* Ceremonial Decorated Tusker Elephant carrying Golden Ransivi-ge */}
                <g transform="translate(390, 18)">
                  {/* Howdah pavilion */}
                  <polygon points="48,22 72,6 96,22" stroke="#FBBF24" strokeWidth="1.5" fill="rgba(251,191,36,0.16)" />
                  <rect x="52" y="22" width="40" height="16" stroke="#FBBF24" strokeWidth="1.3" />
                  {/* Elephant body & caparisoned blanket */}
                  <path
                    d="M32 42c16-10 68-10 82 6 8 10 6 24-2 42h-12V68H82v22H70V68H48v22H36V58c-8 4-14 12-10 26-8-4-12-18-6-32 3-6 7-8 12-10Z"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    fill="rgba(251,191,36,0.08)"
                  />
                  {/* Curved Ivory Tusks */}
                  <path d="M22 60c-10 6-14 14-8 22" stroke="#FEF3C7" strokeWidth="1.8" strokeLinecap="round" />
                </g>
                {/* Torchbearer Pandam */}
                <g transform="translate(560, 34)">
                  <line x1="16" y1="22" x2="16" y2="74" stroke="currentColor" strokeWidth="1.6" />
                  <path d="M16 4c7 10 8 16 0 22-8-6-7-12 0-22Z" fill="rgba(249,115,22,0.55)" stroke="#FBBF24" strokeWidth="1.2" />
                </g>
              </svg>
            </>
          )}

          {/* 4. VESAK & POSON: Respectful Glowing Octagonal Vesak Lanterns, Pandol Halo & Mihintale Stupa */}
          {(scene === 'vesak_lanterns' || scene === 'poson_mihintale') && (
            <>
              <svg
                viewBox="0 0 180 240"
                className="absolute top-20 right-6 h-48 w-36 text-amber-200/60"
                fill="none"
                style={{
                  animation: animPaused ? 'none' : `occasion-sway ${7 * speedFactor}s ease-in-out infinite`,
                }}
              >
                <line x1="90" y1="0" x2="90" y2="30" stroke="currentColor" strokeWidth="1.2" />
                <polygon points="90,30 132,62 132,114 90,146 48,114 48,62" stroke="currentColor" strokeWidth="1.5" fill="rgba(251,191,36,0.08)" />
                <polygon points="90,46 116,69 116,107 90,130 64,107 64,69" stroke="currentColor" strokeWidth="1" />
                <path d="M68 146l-10 56M90 146v64M112 146l10 56" stroke="currentColor" strokeWidth="1" />
              </svg>

              {scene === 'poson_mihintale' && (
                <svg viewBox="0 0 280 120" className="absolute bottom-6 left-6 h-28 w-64 text-indigo-200/45" fill="none">
                  <path d="M10 112 Q 90 54 140 80 T 270 112" stroke="currentColor" strokeWidth="1.4" />
                  <path d="M110 74a30 30 0 0 1 60 0Z" fill="rgba(253,230,138,0.12)" stroke="#FDE68A" strokeWidth="1.4" />
                  <line x1="140" y1="24" x2="140" y2="44" stroke="#FDE68A" strokeWidth="1.6" />
                </svg>
              )}
            </>
          )}

          {/* 5. AVURUDU / THAI PONGAL / DIWALI: Traditional Surya, Kolam, Diyas & Clay Pongal Pot */}
          {(scene === 'avurudu_heritage' ||
            scene === 'thai_pongal_harvest' ||
            scene === 'srilanka_deepavali' ||
            scene === 'diwali_lights') && (
            <>
              <svg viewBox="0 0 200 200" className="absolute top-20 right-6 h-40 w-40 text-amber-300/55" fill="none">
                <circle cx="100" cy="100" r="34" stroke="currentColor" strokeWidth="1.5" />
                <circle cx="100" cy="100" r="60" stroke="currentColor" strokeDasharray="3 6" strokeWidth="1.2" />
                {Array.from({ length: 12 }).map((_, i) => {
                  const rad = (i * 30 * Math.PI) / 180;
                  return (
                    <line
                      key={i}
                      x1={100 + Math.cos(rad) * 40}
                      y1={100 + Math.sin(rad) * 40}
                      x2={100 + Math.cos(rad) * 76}
                      y2={100 + Math.sin(rad) * 76}
                      stroke="currentColor"
                      strokeWidth="1.3"
                    />
                  );
                })}
              </svg>
              {/* Oil lamp or Pongal Pot bottom-left */}
              <svg viewBox="0 0 160 150" className="absolute bottom-6 left-6 h-32 w-32 text-amber-300/55" fill="none">
                <path d="M80 22c10 18 14 28 0 40-14-12-10-22 0-40Z" fill="rgba(251,191,36,0.38)" stroke="currentColor" strokeWidth="1.4" />
                <path d="M32 76c18 32 78 32 96 0-24 10-72 10-96 0Z" stroke="currentColor" strokeWidth="1.5" fill="rgba(245,158,11,0.12)" />
                <path d="M48 112h64" stroke="currentColor" strokeWidth="1.5" />
              </svg>
            </>
          )}

          {/* 6. THAI PUSAM DEVOTION: Sacred Saffron Bronze Lamp & Peacock Arch */}
          {scene === 'thai_pusam_devotion' && (
            <svg viewBox="0 0 200 200" className="absolute top-24 right-8 h-36 w-36 text-amber-300/55" fill="none">
              <path d="M40 150c12-56 108-56 120 0" stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 4" />
              <line x1="100" y1="30" x2="100" y2="150" stroke="currentColor" strokeWidth="1.8" />
              <path d="M100 30l-10 18h20Z" fill="rgba(251,191,36,0.45)" stroke="currentColor" strokeWidth="1.3" />
              <path d="M72 150h56" stroke="currentColor" strokeWidth="2" />
            </svg>
          )}

          {/* 7. HALLOWEEN SPOOKY: Flying bats, pumpkins, spiderweb & fog */}
          {scene === 'halloween_spooky' && (
            <>
              {/* Upper Corner Spiderweb */}
              <svg viewBox="0 0 180 180" className="absolute top-16 left-0 h-36 w-36 text-slate-300/35" fill="none">
                <path d="M0 0L160 40M0 0L120 120M0 0L40 160M0 50 Q 32 45 50 0M0 100 Q 65 88 100 0M0 145 Q 96 125 145 0" stroke="currentColor" strokeWidth="1" />
              </svg>
              {/* Animated Bats */}
              {!animPaused && (
                <div
                  className="absolute top-28 left-0 w-44 text-orange-200/70"
                  style={{ animation: `occasion-sleigh ${22 * speedFactor}s linear infinite` }}
                >
                  <svg viewBox="0 0 160 60" fill="currentColor">
                    <path d="M35 28c-12-12-26-8-32 2 10-2 16 2 20 8 5-4 10-4 12 0 4-6 10-10 20-8-6-10-20-14-32-2ZM115 18c-8-8-18-5-22 2 7-2 11 1 14 6 3-3 7-3 8 0 3-5 7-8 14-6-4-7-14-10-22-2Z" />
                  </svg>
                </div>
              )}
              {/* Glowing Pumpkins bottom right */}
              <svg viewBox="0 0 160 120" className="absolute bottom-6 right-8 h-28 w-36 text-orange-400/65" fill="none">
                <ellipse cx="80" cy="72" rx="46" ry="30" stroke="currentColor" strokeWidth="1.6" fill="rgba(249,115,22,0.14)" />
                <path d="M80 42c-2-10 4-16 10-16" stroke="#34D399" strokeWidth="2" strokeLinecap="round" />
                <polygon points="62,64 70,58 72,68" fill="#FDE047" />
                <polygon points="98,64 90,58 88,68" fill="#FDE047" />
                <path d="M62 82q18 10 36 0" stroke="#FDE047" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </>
          )}

          {/* 8. VALENTINES & MOTHERS DAY: Roses & Heart Garlands */}
          {(scene === 'valentines_romance' || scene === 'mothers_floral') && (
            <svg viewBox="0 0 180 180" className="absolute top-24 right-8 h-36 w-36 text-rose-300/60" fill="none">
              <path
                d="M90 132s-48-28-48-64a26 26 0 0 1 48-14 26 26 0 0 1 48 14c0 36-48 64-48 64Z"
                stroke="currentColor"
                strokeWidth="1.6"
                fill="rgba(244,63,94,0.12)"
              />
              <path d="M52 146c22-10 54-10 76 0" stroke="currentColor" strokeWidth="1.2" strokeDasharray="3 4" />
            </svg>
          )}

          {/* 9. CHINESE NEW YEAR: Auspicious Flowing Dragon & Crimson Lanterns */}
          {scene === 'chinese_dragon' && (
            <>
              <svg
                viewBox="0 0 180 220"
                className="absolute top-20 right-6 h-44 w-36 text-red-400/75"
                fill="none"
                style={{ animation: animPaused ? 'none' : `occasion-sway ${6 * speedFactor}s ease-in-out infinite` }}
              >
                <line x1="90" y1="0" x2="90" y2="28" stroke="#FBBF24" strokeWidth="1.5" />
                <ellipse cx="90" cy="84" rx="46" ry="52" stroke="#FBBF24" strokeWidth="1.8" fill="rgba(220,38,38,0.34)" />
                <rect x="70" y="28" width="40" height="8" rx="3" fill="#FBBF24" />
                <rect x="70" y="134" width="40" height="8" rx="3" fill="#FBBF24" />
                <path d="M78 142v46M90 142v56M102 142v46" stroke="#FBBF24" strokeWidth="1.2" />
              </svg>
              {!animPaused && (
                <div
                  className="absolute top-32 left-0 w-72 text-amber-300/65"
                  style={{ animation: `occasion-sleigh ${28 * speedFactor}s linear infinite` }}
                >
                  <svg viewBox="0 0 280 70" fill="none">
                    <path
                      d="M14 40c24-22 48 22 72 0s48-22 72 0 48 22 76-4c10-6 18-4 24 4"
                      stroke="currentColor"
                      strokeWidth="3"
                      strokeLinecap="round"
                    />
                    <circle cx="256" cy="36" r="5" fill="#F87171" />
                  </svg>
                </div>
              )}
            </>
          )}

          {/* 10. SUMMER TROPICAL / EARTH DAY / SPRING / EASTER: Botanical & Tropical Artwork */}
          {(scene === 'summer_tropical' ||
            scene === 'earth_sanctuary' ||
            scene === 'spring_blossoms' ||
            scene === 'easter_meadow' ||
            scene === 'thanksgiving_harvest' ||
            scene === 'autumn_foliage') && (
            <svg viewBox="0 0 220 220" className="absolute top-20 right-4 h-44 w-44 text-white/40" fill="none">
              <path
                d="M170 190c-12-54-6-96 14-142M184 48c-38-12-72 4-96 28M184 48c-32-26-74-26-108-4M184 48c20-16 32-12 36 8"
                stroke={theme.palette.textHighlightHex}
                strokeWidth="1.6"
                strokeLinecap="round"
              />
              {scene === 'easter_meadow' && (
                <ellipse cx="90" cy="145" rx="22" ry="30" stroke={theme.palette.textHighlightHex} strokeWidth="1.6" fill="rgba(255,255,255,0.06)" />
              )}
            </svg>
          )}

          {/* 11. CARNIVAL / BIRTHDAY / GRADUATION / BLACK FRIDAY / CYBER MONDAY / WINTER / FATHERS */}
          {(scene === 'carnival_parade' ||
            scene === 'birthday_celebration' ||
            scene === 'graduation_honors' ||
            scene === 'black_friday_luxe' ||
            scene === 'cyber_monday_tech' ||
            scene === 'winter_crystals' ||
            scene === 'fathers_heritage') && (
            <svg viewBox="0 0 200 200" className="absolute top-24 right-8 h-36 w-36" style={{ color: theme.palette.textHighlightHex }} fill="none">
              {scene === 'winter_crystals' ? (
                <path d="M100 20v160M20 100h160M44 44l112 112M156 44L44 156" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              ) : scene === 'cyber_monday_tech' ? (
                <>
                  <rect x="40" y="40" width="120" height="120" rx="16" stroke="currentColor" strokeDasharray="6 6" strokeWidth="1.4" />
                  <circle cx="100" cy="100" r="34" stroke="currentColor" strokeWidth="1.6" />
                </>
              ) : scene === 'graduation_honors' ? (
                <>
                  <polygon points="100,48 164,78 100,108 36,78" stroke="currentColor" strokeWidth="1.6" fill="rgba(251,191,36,0.12)" />
                  <path d="M64 92v28c0 12 72 12 72 0V92M164 78v44" stroke="currentColor" strokeWidth="1.5" />
                </>
              ) : scene === 'fathers_heritage' ? (
                <>
                  <circle cx="100" cy="100" r="56" stroke="currentColor" strokeWidth="1.4" />
                  <polygon points="100,48 112,92 152,100 112,108 100,152 88,108 48,100 88,92" stroke="currentColor" strokeWidth="1.4" />
                </>
              ) : (
                <>
                  <ellipse cx="76" cy="74" rx="22" ry="28" stroke="currentColor" strokeWidth="1.6" fill="rgba(255,255,255,0.06)" />
                  <ellipse cx="122" cy="90" rx="20" ry="26" stroke="currentColor" strokeWidth="1.6" fill="rgba(255,255,255,0.06)" />
                  <path d="M76 102c-4 20 8 34 4 54M122 116c4 18-8 32-4 48" stroke="currentColor" strokeWidth="1.2" />
                </>
              )}
            </svg>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* GPU-COMPOSITED PARTICLES                                              */}
      {/* ===================================================================== */}
      {visibleParticles.map((p) => {
        const dur = `${(p.baseDuration * speedFactor).toFixed(1)}s`;
        const isSnow = scene === 'christmas_wonderland' || scene === 'winter_crystals';
        const isPetalsOrLeaves =
          scene === 'spring_blossoms' ||
          scene === 'autumn_foliage' ||
          scene === 'thanksgiving_harvest' ||
          scene === 'earth_sanctuary' ||
          scene === 'easter_meadow';
        const isTwinkle =
          scene === 'new_year_fireworks' ||
          scene === 'summer_tropical' ||
          scene === 'black_friday_luxe' ||
          scene === 'cyber_monday_tech' ||
          scene === 'fathers_heritage';
        const isHeart = scene === 'valentines_romance' || scene === 'mothers_floral';
        const isConfetti =
          scene === 'carnival_parade' ||
          scene === 'birthday_celebration' ||
          scene === 'graduation_honors';

        if (isSnow) {
          return (
            <span
              key={p.id}
              className="absolute top-0 rounded-full bg-white/85 shadow-[0_0_8px_rgba(255,255,255,0.55)]"
              style={{
                left: p.left,
                top: animPaused ? p.top : 0,
                width: `${p.size}px`,
                height: `${p.size}px`,
                animation: animPaused ? 'none' : `season-fall ${dur} linear ${p.delay} infinite`,
              }}
            />
          );
        }

        if (isHeart) {
          return (
            <span
              key={p.id}
              className="absolute text-rose-300/70"
              style={{
                left: p.left,
                top: animPaused ? p.top : 0,
                fontSize: `${p.size + 8}px`,
                animation: animPaused ? 'none' : `season-rise ${dur} linear ${p.delay} infinite`,
              }}
            >
              ♥
            </span>
          );
        }

        if (isPetalsOrLeaves || isConfetti) {
          const paletteList =
            scene === 'spring_blossoms'
              ? ['#F9A8D4', '#FBCFE8', '#FDF2F8']
              : scene === 'autumn_foliage' || scene === 'thanksgiving_harvest'
                ? ['#F97316', '#FBBF24', '#DC2626']
                : scene === 'earth_sanctuary'
                  ? ['#34D399', '#6EE7B7', '#A7F3D0']
                  : ['#FBBF24', '#EC4899', '#38BDF8', '#A78BFA'];
          const bg = paletteList[p.variant % paletteList.length];
          return (
            <span
              key={p.id}
              className="absolute top-0"
              style={{
                left: p.left,
                top: animPaused ? p.top : 0,
                width: `${p.size + 4}px`,
                height: `${isConfetti ? p.size + 1 : p.size + 5}px`,
                borderRadius: isConfetti ? '2px' : '9999px 0 9999px 0',
                backgroundColor: bg,
                opacity: 0.78,
                animation: animPaused ? 'none' : `occasion-petal-fall ${dur} linear ${p.delay} infinite`,
              }}
            />
          );
        }

        if (isTwinkle) {
          return (
            <span
              key={p.id}
              className="absolute rounded-full"
              style={{
                left: p.left,
                top: p.top,
                width: `${p.size}px`,
                height: `${p.size}px`,
                backgroundColor: theme.palette.textHighlightHex,
                boxShadow: `0 0 12px ${theme.palette.textHighlightHex}`,
                animation: animPaused
                  ? 'none'
                  : `season-twinkle ${(p.baseDuration * 0.42 * speedFactor).toFixed(1)}s ease-in-out ${p.delay} infinite`,
              }}
            />
          );
        }

        // Default gentle floating festival lights (Vesak, Perahera, Diwali, Avurudu, Chinese New Year, Halloween wisps)
        return (
          <span
            key={p.id}
            className="absolute top-0 rounded-full"
            style={{
              left: p.left,
              top: animPaused ? p.top : 0,
              width: `${p.size + 1}px`,
              height: `${p.size + 1}px`,
              backgroundColor: theme.palette.textHighlightHex,
              boxShadow: `0 0 12px ${theme.palette.textHighlightHex}`,
              animation: animPaused ? 'none' : `season-rise ${dur} linear ${p.delay} infinite`,
            }}
          />
        );
      })}
    </div>
  );
}
