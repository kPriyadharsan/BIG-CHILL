import type { FlavorId } from '../types/beverage';

interface FlavorBadgeProps {
  flavorId: FlavorId;
  color: string;
  className?: string;
}

/**
 * Original minimalist botanical emblems representing each BIG CHILL flavor.
 */
export function FlavorBadge({ flavorId, color, className = 'w-5 h-5' }: FlavorBadgeProps) {
  switch (flavorId) {
    case 'yuzu-coast':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="9" stroke={color} strokeWidth="2" />
          <circle cx="12" cy="12" r="2" fill={color} />
          <path d="M12 3V9M12 15V21M3 12H9M15 12H21" stroke={color} strokeWidth="1.6" strokeLinecap="round" />
          <path d="M5.6 5.6L9.9 9.9M14.1 14.1L18.4 18.4M18.4 5.6L14.1 9.9M9.9 14.1L5.6 18.4" stroke={color} strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      );
    case 'blood-orange':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M3.5 13C3.5 17.694 7.306 21.5 12 21.5C16.694 21.5 20.5 17.694 20.5 13H3.5Z"
            fill={color}
            fillOpacity="0.22"
            stroke={color}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M12 13V21M8.2 13L5.6 18M15.8 13L18.4 18" stroke={color} strokeWidth="1.5" strokeLinecap="round" />
          <path d="M11 8C11 5.5 13.5 3.5 16.5 3.5C16.5 6.5 14.5 9 12 9" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'glacier-mint':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M19.5 4.5C12 4.5 5.5 9.5 4.5 19.5C14.5 18.5 19.5 12 19.5 4.5Z"
            fill={color}
            fillOpacity="0.2"
            stroke={color}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M5 19L16 8" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
          <path d="M10 14L10 9.5M10 14L14.5 14" stroke={color} strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
    case 'midnight-fig':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M12 3.5C13.5 6.5 18.5 9.5 18.5 14.5C18.5 18.366 15.59 21 12 21C8.41 21 5.5 18.366 5.5 14.5C5.5 9.5 10.5 6.5 12 3.5Z"
            fill={color}
            fillOpacity="0.22"
            stroke={color}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="10.2" cy="14.5" r="1" fill={color} />
          <circle cx="13.8" cy="14.5" r="1" fill={color} />
          <circle cx="12" cy="17.2" r="1" fill={color} />
          <circle cx="12" cy="12" r="0.9" fill={color} />
        </svg>
      );
  }
}
