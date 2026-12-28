import type { FlavorId } from '../types/beverage';

interface FlavorBadgeProps {
  flavorId: FlavorId;
  color: string;
  className?: string;
}

/**
 * Original minimalist botanical icons representing the 4 authentic BIG CHILL ingredients:
 * coffee bean, matcha tea leaf, strawberry, and ube yam slice.
 */
export function FlavorBadge({ flavorId, color, className = 'w-5 h-5' }: FlavorBadgeProps) {
  switch (flavorId) {
    case 'espresso-wave':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <ellipse
            cx="12"
            cy="12"
            rx="7"
            ry="9.5"
            transform="rotate(24 12 12)"
            fill={color}
            fillOpacity="0.18"
            stroke={color}
            strokeWidth="2"
          />
          <path
            d="M15.4 4.2C13 8.5 11.4 10.6 12 12C12.6 13.4 11 15.6 8.6 19.8"
            stroke={color}
            strokeWidth="1.9"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'zen-matcha':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M19.5 4.5C11.5 4.5 5.5 9.5 4.5 19.5C14.5 18.5 19.5 12.5 19.5 4.5Z"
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
    case 'ruby-berry':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M12 21C8 19 5 14.5 5 10.5C5 7.8 7.5 6.5 12 6.5C16.5 6.5 19 7.8 19 10.5C19 14.5 16 19 12 21Z"
            fill={color}
            fillOpacity="0.22"
            stroke={color}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M8.5 6.2L12 3.8L15.5 6.2M12 6.5V3.5"
            stroke={color}
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="9.6" cy="11.2" r="0.95" fill={color} />
          <circle cx="14.4" cy="11.2" r="0.95" fill={color} />
          <circle cx="12" cy="13.8" r="0.95" fill={color} />
          <circle cx="10.4" cy="16.4" r="0.85" fill={color} />
          <circle cx="13.6" cy="16.4" r="0.85" fill={color} />
        </svg>
      );
    case 'velvet-ube':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <ellipse
            cx="12"
            cy="12"
            rx="9"
            ry="7"
            fill={color}
            fillOpacity="0.2"
            stroke={color}
            strokeWidth="2"
          />
          <ellipse cx="12" cy="12" rx="5.5" ry="4" stroke={color} strokeWidth="1.4" strokeOpacity="0.7" />
          <ellipse cx="12" cy="12" rx="2" ry="1.4" fill={color} />
        </svg>
      );
  }
}
