import type { BeverageProduct } from '../types/beverage';
import bigChillLogoUrl from '../assets/big-chill-logo.png';

interface CanThumbnailProps {
  flavor: BeverageProduct;
  className?: string;
  opened?: boolean;
}

/**
 * Crisp inline SVG beverage can representation for buttons, cart drawer,
 * flavor cards, and WebGL-unavailable fallbacks — zero extra WebGL contexts.
 */
export function CanThumbnail({ flavor, className = 'w-10 h-auto', opened = false }: CanThumbnailProps) {
  const { palette, wordLeft, wordRight, id } = flavor;
  const gradId = `bc-can-${id}`;
  const metalId = `bc-metal-${id}`;

  return (
    <svg
      viewBox="0 0 88 156"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="88" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={palette.canAccent} stopOpacity="0.92" />
          <stop offset="20%" stopColor={palette.canPrimary} />
          <stop offset="50%" stopColor={palette.canSecondary} stopOpacity="0.9" />
          <stop offset="76%" stopColor={palette.canPrimary} />
          <stop offset="100%" stopColor={palette.canAccent} stopOpacity="0.95" />
        </linearGradient>
        <linearGradient id={metalId} x1="12" y1="0" x2="76" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#8C95A2" />
          <stop offset="32%" stopColor="#F5F7FA" />
          <stop offset="68%" stopColor="#D3D9E2" />
          <stop offset="100%" stopColor="#6F7785" />
        </linearGradient>
      </defs>

      {/* Pull tab indicator when opened */}
      {opened && (
        <path
          d="M42 7 L49 1 L55 6 L47 12 Z"
          fill="#E5E9F0"
          stroke="#6F7785"
          strokeWidth="1.2"
        />
      )}

      {/* Top rim */}
      <rect x="17" y="9" width="54" height="7" rx="3.5" fill={`url(#${metalId})`} />
      {/* Neck shoulder */}
      <path d="M18 16 H70 L78 28 H10 L18 16 Z" fill={`url(#${metalId})`} />
      {/* Body */}
      <rect x="10" y="27" width="68" height="113" rx="6" fill={palette.canSecondary} />
      {/* Wave lower fill */}
      <path
        d="M10 88 C26 78, 42 97, 58 86 C68 80, 74 82, 78 85 V134 C78 137.3 75.3 140 72 140 H16 C12.7 140 10 137.3 10 134 Z"
        fill={`url(#${gradId})`}
      />
      {/* Subtle cylindrical specular highlight */}
      <rect x="20" y="28" width="9" height="110" fill="#FFFFFF" opacity="0.32" />
      <rect x="65" y="28" width="6" height="110" fill="#000000" opacity="0.14" />

      {/* Embedded BIG CHILL crest */}
      <image
        href={bigChillLogoUrl}
        x="30"
        y="30"
        width="28"
        height="28"
        preserveAspectRatio="xMidYMid meet"
      />
      {/* Crisp wordmark */}
      <text
        x="44"
        y="69"
        textAnchor="middle"
        fill={palette.ink}
        fontSize="9.8"
        fontWeight="900"
        letterSpacing="-0.4"
        fontFamily="Bricolage Grotesque, Plus Jakarta Sans, sans-serif"
      >
        BIG CHILL
      </text>
      {/* Accent stripe */}
      <rect x="24" y="73.5" width="40" height="2.6" rx="1.3" fill={palette.canPrimary} />
      <text
        x="44"
        y="108"
        textAnchor="middle"
        fill={id === 'yuzu-coast' ? palette.ink : '#FFFFFF'}
        fontSize="10.5"
        fontWeight="800"
        fontFamily="Bricolage Grotesque, Plus Jakarta Sans, sans-serif"
      >
        {wordLeft}
      </text>
      <text
        x="44"
        y="120"
        textAnchor="middle"
        fill={id === 'yuzu-coast' ? palette.ink : '#FFFFFF'}
        fontSize="10.5"
        fontWeight="800"
        fontFamily="Bricolage Grotesque, Plus Jakarta Sans, sans-serif"
      >
        {wordRight}
      </text>

      {/* Droplet dots */}
      <circle cx="24" cy="76" r="2.2" fill="#FFFFFF" opacity="0.72" />
      <circle cx="62" cy="72" r="1.8" fill="#FFFFFF" opacity="0.65" />
      <circle cx="56" cy="96" r="2" fill="#FFFFFF" opacity="0.58" />
      <circle cx="28" cy="118" r="2.4" fill="#FFFFFF" opacity="0.52" />

      {/* Bottom chime */}
      <path d="M12 140 H76 L71 149 H17 L12 140 Z" fill={`url(#${metalId})`} />
    </svg>
  );
}
