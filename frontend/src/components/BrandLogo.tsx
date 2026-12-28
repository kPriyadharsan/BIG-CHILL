import bigChillLogoUrl from '../assets/big-chill-logo.png';

interface BrandLogoProps {
  className?: string;
  alt?: string;
}

export function BrandLogo({ className = 'w-9 h-9', alt = 'BIG CHILL logo' }: BrandLogoProps) {
  return (
    <img
      src={bigChillLogoUrl}
      alt={alt}
      className={`object-contain select-none shrink-0 ${className}`}
      draggable={false}
    />
  );
}
