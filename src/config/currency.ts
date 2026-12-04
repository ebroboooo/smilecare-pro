/**
 * Single place to switch the clinic currency.
 * Change DEFAULT_CURRENCY to 'EGP' (and bump DEMO_SEED_VERSION in mockRepository.ts)
 * to reseed the demo with Egyptian prices. Prices live in DEMO_PRICES below.
 */
export const DEFAULT_CURRENCY = 'SAR';

export const DEMO_PRICES: Record<string, Record<string, number>> = {
  SAR: { cleaning: 300, rootCanal: 1300, whitening: 900, implant: 250, ortho: 200, filling: 400, extraction: 300 },
  EGP: { cleaning: 500, rootCanal: 3500, whitening: 2200, implant: 400, ortho: 600, filling: 900, extraction: 700 },
};

export const demoPrice = (key: string): number =>
  (DEMO_PRICES[DEFAULT_CURRENCY] ?? DEMO_PRICES.SAR)[key];
