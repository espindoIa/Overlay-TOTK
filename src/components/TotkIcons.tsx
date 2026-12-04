import React from 'react';

interface IconProps {
  className?: string;
}

/** Authentic Purah Pad / Sheikah-Zonai Eye Crest */
export const PurahPadCrest: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <path
      d="M4 16C7.5 10.5 11.8 8 16 8C20.2 8 24.5 10.5 28 16C24.5 21.5 20.2 24 16 24C11.8 24 7.5 21.5 4 16Z"
      stroke="#2dd4bf"
      strokeWidth="2"
      strokeLinejoin="round"
      fill="#0d1d23"
    />
    <circle cx="16" cy="16" r="4.5" stroke="#d4af37" strokeWidth="1.8" />
    <circle cx="16" cy="16" r="1.8" fill="#5eead4" />
    <path d="M16 3.5V6.5M10 5.5L11.5 7.8M22 5.5L20.5 7.8" stroke="#d4af37" strokeWidth="1.6" strokeLinecap="round" />
    <path d="M16 24.5L17.6 27.3A1.7 1.7 0 1 1 14.4 27.3L16 24.5Z" fill="#d4af37" />
  </svg>
);

/** Authentic Tears of the Kingdom Shrine Gate Arch Icon */
export const ShrineIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M12 2.5L18.5 10.5L16.5 20.5H7.5L5.5 10.5L12 2.5Z"
      stroke="#2dd4bf"
      strokeWidth="1.8"
      fill="#0d2228"
      strokeLinejoin="round"
    />
    <path
      d="M12 7.5L14.8 11.5L13.8 17.5H10.2L9.2 11.5L12 7.5Z"
      stroke="#5eead4"
      strokeWidth="1.3"
      fill="#2dd4bf"
      fillOpacity="0.22"
    />
    <circle cx="12" cy="13" r="1.4" fill="#d4af37" />
  </svg>
);

/** Authentic Depths Lightroot Glowing Emblem */
export const LightrootIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M12 3C8.8 6.5 7 9.8 7 13C7 16 9.2 18.2 12 18.2C14.8 18.2 17 16 17 13C17 9.8 15.2 6.5 12 3Z"
      stroke="#34d399"
      strokeWidth="1.8"
      fill="#0d241c"
    />
    <circle cx="12" cy="13" r="2.6" fill="#f3d16c" />
    <path d="M9.5 18.5L7 21.5M12 18.5V22M14.5 18.5L17 21.5" stroke="#a78bfa" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

/** Authentic Skyview Tower Silhouette */
export const SkyviewTowerIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path d="M12 2.5L15 7.5H9L12 2.5Z" fill="#38bdf8" />
    <path d="M9.5 7.5L7.5 21H16.5L14.5 7.5H9.5Z" stroke="#38bdf8" strokeWidth="1.7" fill="#0d1e2a" />
    <path d="M5 21H19" stroke="#d4af37" strokeWidth="1.6" strokeLinecap="round" />
    <circle cx="12" cy="13.5" r="1.5" fill="#5eead4" />
  </svg>
);

/** Authentic Faceted TotK Heart Container */
export const HeartIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M12 20.5L4.5 13C2.7 11.2 2.7 8.1 4.6 6.2C6.5 4.4 9.5 4.5 11.3 6.4L12 7.2L12.7 6.4C14.5 4.5 17.5 4.4 19.4 6.2C21.3 8.1 21.3 11.2 19.5 13L12 20.5Z"
      fill="#ef4444"
      stroke="#fca5a5"
      strokeWidth="1.3"
      strokeLinejoin="round"
    />
  </svg>
);

/** Authentic TotK Emerald Stamina Wheel */
export const StaminaWheelIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <circle cx="12" cy="12" r="8.5" stroke="#1e3a2e" strokeWidth="3.5" />
    <path
      d="M12 3.5A8.5 8.5 0 1 1 4.2 15.4"
      stroke="#22c55e"
      strokeWidth="3.5"
      strokeLinecap="round"
    />
    <circle cx="12" cy="12" r="3.5" fill="#0b1512" stroke="#86efac" strokeWidth="1.2" />
  </svg>
);

/** Authentic Zonai Energy Cell Vial */
export const ZonaiBatteryIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <rect x="7" y="4.5" width="10" height="15.5" rx="2.5" stroke="#d4af37" strokeWidth="1.7" fill="#0d1c18" />
    <path d="M9.5 2.5H14.5" stroke="#d4af37" strokeWidth="2" strokeLinecap="round" />
    <rect x="9" y="8" width="6" height="9.5" rx="1" fill="#2dd4bf" />
    <path d="M7 11.5H17M7 15H17" stroke="#0b1114" strokeWidth="1.2" />
  </svg>
);

/** Authentic Faceted Hylian Rupee */
export const RupeeIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M12 2.5L18.5 7.8V16.2L12 21.5L5.5 16.2V7.8L12 2.5Z"
      fill="#10b981"
      stroke="#a7f3d0"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    <path d="M12 5.5L15.5 8.8V15.2L12 18.5L8.5 15.2V8.8L12 5.5Z" fill="#34d399" fillOpacity="0.45" />
  </svg>
);

/** Authentic Korok Leaf Mask Silhouette */
export const KorokLeafIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M12 3C7.5 4.2 5 8.5 5.5 13.8C6 18.2 9.2 20.5 12 20.5C14.8 20.5 18 18.2 18.5 13.8C19 8.5 16.5 4.2 12 3Z"
      fill="#65a30d"
      stroke="#d9f99d"
      strokeWidth="1.4"
    />
    <circle cx="9.6" cy="12" r="1.2" fill="#0b1114" />
    <circle cx="14.4" cy="11.2" r="1.2" fill="#0b1114" />
    <circle cx="12" cy="15.4" r="1" fill="#0b1114" />
  </svg>
);

/** Subtle Golden Zonai Filigree Corner Frame Header with Official TotK Artwork Background */
interface TotkModuleBannerProps {
  title: string;
  subtitle: string;
  artSrc: string;
  artPosition?: string;
  icon?: React.ReactNode;
  actions?: React.ReactNode;
}

export const TotkModuleBanner: React.FC<TotkModuleBannerProps> = ({
  title,
  subtitle,
  artSrc,
  artPosition = 'center 30%',
  icon,
  actions,
}) => (
  <div className="relative overflow-hidden border-b border-[#2b3f47] shrink-0 bg-[#0b1316]">
    {/* Official Tears of the Kingdom Artwork Backdrop */}
    <img
      src={artSrc}
      alt=""
      aria-hidden="true"
      loading="eager"
      style={{ objectPosition: artPosition }}
      className="absolute inset-0 w-full h-full object-cover opacity-40 pointer-events-none select-none"
    />
    {/* Atmospheric Obsidian-Zonai Scrim guaranteeing AAA text legibility */}
    <div
      aria-hidden="true"
      className="absolute inset-0 bg-gradient-to-r from-[#0a1114]/95 via-[#0b1418]/82 to-[#0a1114]/52 pointer-events-none"
    />
    {/* Subtle Golden Zonai Bottom Hairline Accent */}
    <div
      aria-hidden="true"
      className="absolute inset-x-0 bottom-0 h-[1px] bg-gradient-to-r from-transparent via-[#d4af37]/50 to-transparent pointer-events-none"
    />

    <div className="relative z-10 px-4 md:px-6 py-3.5 md:py-4 flex flex-wrap items-center justify-between gap-3 md:gap-4">
      <div className="flex items-start gap-3 min-w-0">
        {icon && (
          <div className="mt-0.5 p-1.5 rounded bg-[#0d1c21]/90 border border-[#d4af37]/40 shrink-0 hidden sm:flex items-center justify-center">
            {icon}
          </div>
        )}
        <div className="min-w-0">
          <h1 className="font-display text-base md:text-lg font-bold text-[#f3efe2] tracking-wide leading-tight">
            {title}
          </h1>
          <p className="text-xs text-[#a9c2cc] mt-0.5 max-w-2xl leading-relaxed">
            {subtitle}
          </p>
        </div>
      </div>

      {actions && <div className="flex flex-wrap items-center gap-2 max-w-full">{actions}</div>}
    </div>
  </div>
);
