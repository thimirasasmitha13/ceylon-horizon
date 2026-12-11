import { useState } from 'react';
import { Compass } from 'lucide-react';

interface SafeImageProps {
  src?: string;
  alt: string;
  className?: string;
  svgContourType?: 'highlands' | 'ocean';
  fallbackTitle?: string;
  fallbackSubtitle?: string;
}

function TopographicPlate({
  type,
  title,
  subtitle,
}: {
  type: 'highlands' | 'ocean';
  title?: string;
  subtitle?: string;
}) {
  return (
    <div className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-gradient-to-br from-[#0B1C3D] via-[#07132B] to-[#030917] p-8 text-slate-100">
      <svg
        aria-hidden="true"
        viewBox="0 0 600 450"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-45"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <linearGradient id="contourStroke" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#60A5FA" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#1E3A8A" stopOpacity="0.2" />
          </linearGradient>
        </defs>
        {type === 'highlands' ? (
          <g fill="none" stroke="url(#contourStroke)" strokeWidth="1.2">
            <path d="M-40 380 Q 140 240 280 300 T 640 220" />
            <path d="M-40 340 Q 150 200 290 260 T 640 180" />
            <path d="M-40 300 Q 160 160 300 220 T 640 140" />
            <path d="M-40 260 Q 170 120 310 180 T 640 100" />
            <path d="M-40 220 Q 180 80 320 140 T 640 60" />
            <circle cx="310" cy="180" r="46" strokeOpacity="0.45" />
            <circle cx="310" cy="180" r="88" strokeOpacity="0.25" />
          </g>
        ) : (
          <g fill="none" stroke="url(#contourStroke)" strokeWidth="1.2">
            <path d="M-40 130 C 120 90, 220 210, 360 150 C 480 100, 560 170, 640 120" />
            <path d="M-40 180 C 120 140, 220 260, 360 200 C 480 150, 560 220, 640 170" />
            <path d="M-40 230 C 120 190, 220 310, 360 250 C 480 200, 560 270, 640 220" />
            <path d="M-40 280 C 120 240, 220 360, 360 300 C 480 250, 560 320, 640 270" />
            <path d="M-40 330 C 120 290, 220 410, 360 350 C 480 300, 560 370, 640 320" />
            <circle cx="420" cy="210" r="54" strokeOpacity="0.35" />
          </g>
        )}
      </svg>
      <div className="relative z-10 flex items-center justify-between text-xs text-blue-200/75">
        <span className="font-mono tracking-wider">CEYLON TOPOGRAPHIC PLATE</span>
        <Compass className="h-4 w-4 text-blue-300/80" aria-hidden="true" />
      </div>
      <div className="relative z-10 max-w-sm">
        <p className="font-display text-3xl font-medium tracking-tight text-white">
          {title}
        </p>
        {subtitle && <p className="mt-2 text-sm text-blue-100/75">{subtitle}</p>}
      </div>
    </div>
  );
}

export function SafeImage({
  src,
  alt,
  className = '',
  svgContourType,
  fallbackTitle,
  fallbackSubtitle,
}: SafeImageProps) {
  const [hasError, setHasError] = useState(false);

  if (!src || hasError) {
    return (
      <TopographicPlate
        type={svgContourType ?? 'highlands'}
        title={fallbackTitle ?? alt}
        subtitle={fallbackSubtitle}
      />
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setHasError(true)}
      className={className}
    />
  );
}
