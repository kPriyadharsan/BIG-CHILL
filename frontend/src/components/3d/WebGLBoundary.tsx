import React from 'react';
import type { BeverageProduct } from '../../types/beverage';
import { CanThumbnail } from '../CanThumbnail';

interface FallbackProps {
  flavor: BeverageProduct;
  label?: string;
  compact?: boolean;
}

export function StaticCanFallback({ flavor, label, compact = false }: FallbackProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-3 w-full h-full select-none ${
        compact ? 'p-4' : 'p-8'
      }`}
    >
      <div className={compact ? 'w-28 bc-float-fallback' : 'w-44 sm:w-52 bc-float-fallback'}>
        <CanThumbnail flavor={flavor} className="w-full h-auto drop-shadow-2xl" />
      </div>
      {label && (
        <span
          className="font-mono-tech text-[11px] uppercase tracking-widest opacity-65 text-center"
          style={{ color: flavor.palette.ink }}
        >
          {label}
        </span>
      )}
    </div>
  );
}

interface BoundaryProps {
  fallback: React.ReactNode;
  children: React.ReactNode;
}

interface BoundaryState {
  hasError: boolean;
}

export class WebGLBoundary extends React.Component<BoundaryProps, BoundaryState> {
  constructor(props: BoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): BoundaryState {
    return { hasError: true };
  }

  componentDidCatch(): void {
    // Graceful silent fallback when WebGL context fails to initialize.
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}
