import { Droplets, Leaf, Snowflake } from 'lucide-react';
import type { BeverageProduct } from '../types/beverage';
import { BrandLogo } from '../components/BrandLogo';

interface BrandStorySectionProps {
  activeFlavor: BeverageProduct;
}

const PILLARS = [
  {
    icon: Droplets,
    title: 'Cold-pressed fruit, never concentrate',
    body: 'We juice peak-season citrus, peel whole ginger, and steep garden mint cold to keep every aromatic oil vivid and crisp.',
  },
  {
    icon: Snowflake,
    title: 'Canned near freezing',
    body: 'Filling at 2°C locks tight micro-bubbles into triple-filtered alpine water — delivering that unmistakable first crack.',
  },
  {
    icon: Leaf,
    title: 'Minimal ingredients, maximum chill',
    body: 'No artificial sweeteners, no dyes, and 15–35 calories per tall 330 ml recyclable aluminum can.',
  },
];

const METRICS = [
  { value: '2°C', label: 'Fill Temperature' },
  { value: '0g', label: 'Refined Sugar' },
  { value: '330ml', label: 'Sleek Aluminum' },
  { value: '100%', label: 'Recyclable Can' },
];

export function BrandStorySection({ activeFlavor }: BrandStorySectionProps) {
  const { palette } = activeFlavor;

  return (
    <section
      id="story"
      className="relative py-24 sm:py-32 overflow-hidden"
      aria-labelledby="story-heading"
    >
      {/* Editorial kinetic marquee ribbon */}
      <div
        className="w-full py-4 border-y mb-20 overflow-hidden select-none"
        style={{
          borderColor: `${palette.ink}18`,
          backgroundColor: `${palette.wordmark}14`,
        }}
        aria-hidden="true"
      >
        <div className="bc-marquee-track flex items-center gap-12 font-display font-extrabold text-2xl sm:text-3xl tracking-[-0.03em] uppercase">
          {Array.from({ length: 8 }, (_, idx) => (
            <span key={idx} className="flex items-center gap-12 whitespace-nowrap">
              <span>Cold-Pressed Botanical Fizz</span>
              <span
                className="inline-block w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: palette.wordmark }}
              />
              <span>Zero Junk Refreshment</span>
              <span
                className="inline-block w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: palette.wordmark }}
              />
            </span>
          ))}
        </div>
      </div>

      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
          <div data-bc-reveal className="lg:col-span-6 space-y-6">
            <div className="flex items-center gap-3">
              <BrandLogo className="w-11 h-11 drop-shadow-sm" />
              <p className="font-mono-tech text-[11px] uppercase tracking-[0.22em] opacity-60">
                Our Story · Built For Real Refreshment
              </p>
            </div>
            <h2
              id="story-heading"
              className="font-display font-extrabold text-4xl sm:text-6xl tracking-[-0.04em] leading-[0.95]"
            >
              Soda grew up.
              <br />
              It didn&apos;t get boring.
            </h2>
          </div>

          <div data-bc-reveal className="lg:col-span-6 space-y-5 text-base sm:text-lg leading-relaxed opacity-85 lg:pt-8">
            <p>
              BIG CHILL started with a blunt frustration: most cold drinks forced a choice between syrupy sugar bombs and flavorless sparkling water. We wanted the electric joy of cracking a cold can — sharpened with real pressed fruit, whole botanicals, and brisk alpine carbonation.
            </p>
            <p>
              Every recipe is steeped cold in small batches, paired with natural sea minerals, and sealed into sleek matte-touch aluminum so it stays loud, crisp, and unapologetically refreshing from first pop to last sip.
            </p>
          </div>
        </div>

        {/* Metrics band */}
        <div
          data-bc-reveal
          className="grid grid-cols-2 lg:grid-cols-4 gap-6 py-12 my-14 border-y"
          style={{ borderColor: `${palette.ink}14` }}
        >
          {METRICS.map((m) => (
            <div key={m.label}>
              <p
                className="font-display font-extrabold text-4xl sm:text-5xl tracking-[-0.04em]"
                style={{ color: palette.wordmark }}
              >
                {m.value}
              </p>
              <p className="font-mono-tech text-[11px] uppercase tracking-[0.16em] opacity-65 mt-2">
                {m.label}
              </p>
            </div>
          ))}
        </div>

        {/* Craft pillars */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
          {PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.title}
                data-bc-reveal
                className="p-7 rounded-[28px] border space-y-4"
                style={{
                  borderColor: `${palette.ink}12`,
                  backgroundColor: 'rgba(255,255,255,0.55)',
                }}
              >
                <div
                  className="w-11 h-11 rounded-2xl flex items-center justify-center"
                  style={{
                    backgroundColor: `${palette.wordmark}20`,
                    color: palette.ink,
                  }}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-display font-bold text-xl tracking-[-0.02em]">
                  {pillar.title}
                </h3>
                <p className="text-sm leading-relaxed opacity-75">{pillar.body}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
