import type { Offering } from './domain';

export const offerings: Offering[] = [
  { id: 'logistics', name: 'IGNIVA Logistics Hub', category: 'Logistics', location: 'Calicut, Kerala',
    image: 'whirlpool-warehouse.webp', structure: 'token', valuation: 440_000_000, raise: 95_000_000,
    funded: 42_000_000, unitPrice: 10_000, minimum: 100_000, yieldBps: 875, frequency: 'Monthly',
    tenure: 48, lockIn: 18, description: 'A warehouse leasing scenario with multi-tenant logistics and distribution space.' },
  { id: 'hotel', name: 'IGNIVA Airport Hotel', category: 'Hospitality', location: 'Calicut Airport, Kerala',
    image: 'airport-hotel.webp', structure: 'llp', valuation: 320_000_000, raise: 60_000_000,
    funded: 21_000_000, unitPrice: 20_000, minimum: 200_000, yieldBps: 950, frequency: 'Quarterly',
    tenure: 72, lockIn: 36, description: 'A hotel operating scenario with room revenue and commercial facilities assumptions.' },
  { id: 'technology', name: 'IGNIVA Tech Island', category: 'Technology & Retail', location: 'Kochi, Kerala',
    image: 'tech-island-hero.webp', structure: 'llp', valuation: 900_000_000, raise: 180_000_000,
    funded: 52_000_000, unitPrice: 50_000, minimum: 500_000, yieldBps: 1100, frequency: 'Annual',
    tenure: 84, lockIn: 36, description: 'A development-stage campus scenario with workspace, retail and infrastructure assumptions.' },
];

const archived: Offering[] = [
  { id: 'trade', name: 'Harbour Exhibition Centre', category: 'Trade & Convention', location: 'Kochi, Kerala',
    image: 'cochin-convention.webp', structure: 'llp', valuation: 680_000_000, raise: 120_000_000,
    funded: 78_000_000, unitPrice: 25_000, minimum: 250_000, yieldBps: 1025, frequency: 'Quarterly',
    tenure: 60, lockIn: 24, description: 'A commercial venue scenario with exhibition, convention and event income assumptions.' },
  { id: 'data', name: 'Coastal Digital Infrastructure', category: 'Data Infrastructure', location: 'Kochi, Kerala',
    image: 'data-aerial.webp', structure: 'token', valuation: 1_200_000_000, raise: 200_000_000,
    funded: 124_000_000, unitPrice: 50_000, minimum: 500_000, yieldBps: 1075, frequency: 'Quarterly',
    tenure: 72, lockIn: 30, description: 'A data infrastructure scenario with capacity leasing, energy costs and equipment renewal assumptions.' },
];

export function findOffering(id: string) {
  const offer = [...offerings, ...archived].find(item => item.id === id);
  if (!offer) throw new Error('Offering unavailable.');
  return offer;
}
