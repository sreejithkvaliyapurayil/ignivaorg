import type { Offering } from './domain';

type Photo = readonly [path: string, caption: string];

export interface CatalogOffering extends Offering {
  photos: readonly [Photo, Photo, Photo, Photo, ...Photo[]];
}

export const offerings: CatalogOffering[] = [
  { id: 'technology', name: 'IGNIVA Tech Island', category: 'Technology & Retail', location: 'Kochi, Kerala',
    image: 'tech-island-hero.webp', structure: 'llp', valuation: 1_500_000_000, raise: 300_000_000,
    photos: [
      ['tech-island-hero.webp', 'Proposed technology campus entrance · Visualisation'],
      ['workspace.webp', 'Proposed workspace · Visualisation'],
      ['showcase/ai-it-park-arena.webp', 'Proposed campus and play arena · Visualisation'],
      ['showcase/ai-it-park-waterfront-recreation.webp', 'Proposed waterfront recreation area · Visualisation'],
    ],
    funded: 102_000_000, unitPrice: 500_000, minimum: 500_000, yieldBps: 2000, yieldRange: [1600, 2400], frequency: 'Monthly',
    tenure: 36, lockIn: 36, description: 'A development-stage campus scenario with workspace, retail and infrastructure assumptions.' },
  { id: 'logistics', name: 'IGNIVA Logistics Hub', category: 'Logistics', location: 'Calicut, Kerala',
    image: 'https://www.ignivagroup.com/assets/showcase/myg.webp', structure: 'token', valuation: 440_000_000, raise: 95_000_000,
    photos: [
      ['showcase/myg.webp', 'myG warehouse at dusk · Visualisation'],
      ['showcase/whirlpool.webp', 'Whirlpool warehouse at golden hour · Visualisation'],
      ['showcase/logistics-rear-myg.webp', 'myG rear loading yard · Visualisation'],
      ['showcase/logistics-rear-whirlpool.webp', 'Whirlpool rear loading yard · Visualisation'],
    ],
    funded: 42_000_000, unitPrice: 10_000, minimum: 100_000, yieldBps: 1300, yieldRange: [1100, 1500], frequency: 'Monthly',
    tenure: 48, lockIn: 18, description: 'A warehouse leasing scenario with multi-tenant logistics and distribution space.' },
];

const archived: CatalogOffering[] = [
  { id: 'hotel', name: 'IGNIVA Airport Hotel', category: 'Hospitality', location: 'Calicut Airport, Kerala',
    image: 'airport-hotel.webp', structure: 'llp', valuation: 320_000_000, raise: 60_000_000,
    photos: [
      ['portfolio/hotel-entrance.webp', 'Hotel entrance · Property photo'],
      ['airport-hotel.webp', 'Hotel lobby'],
      ['showcase/airport-hotel-sunset.webp', 'Aerial view at sunset · Promotional artwork'],
      ['showcase/hotel.webp', 'Entrance and landscaping · Promotional artwork'],
    ],
    funded: 21_000_000, unitPrice: 20_000, minimum: 200_000, yieldBps: 950, frequency: 'Quarterly',
    tenure: 72, lockIn: 36, description: 'A hotel operating scenario with room revenue and commercial facilities assumptions.' },
  { id: 'trade', name: 'Harbour Exhibition Centre', category: 'Trade & Convention', location: 'Kochi, Kerala',
    image: 'cochin-convention.webp', structure: 'llp', valuation: 680_000_000, raise: 120_000_000,
    photos: [
      ['cochin-convention.webp', 'Exhibition centre and landscaped approach · Visualisation'],
      ['showcase/cochin-exhibition-panorama.webp', 'Panoramic exhibition centre frontage · Visualisation'],
      ['cochin-arena.webp', 'Open-air arena and stage · Visualisation'],
      ['cochin-canvas.webp', 'Aerial view of the event grounds · Visualisation'],
    ],
    funded: 78_000_000, unitPrice: 25_000, minimum: 250_000, yieldBps: 1025, frequency: 'Quarterly',
    tenure: 60, lockIn: 24, description: 'A commercial venue scenario with exhibition, convention and event income assumptions.' },
  { id: 'data', name: 'Coastal Digital Infrastructure', category: 'Data Infrastructure', location: 'Kochi, Kerala',
    image: 'data-aerial.webp', structure: 'token', valuation: 1_200_000_000, raise: 200_000_000,
    photos: [
      ['data-aerial.webp', 'Proposed data centre aerial view · Visualisation'],
      ['tech-island-hero.webp', 'Related Tech Island campus entrance · Visualisation'],
      ['showcase/ai-it-park-arena.webp', 'Related Tech Island campus and grounds · Visualisation'],
      ['workspace.webp', 'Related Tech Island workspace · Visualisation'],
    ],
    funded: 124_000_000, unitPrice: 50_000, minimum: 500_000, yieldBps: 1075, frequency: 'Quarterly',
    tenure: 72, lockIn: 30, description: 'A data infrastructure scenario with capacity leasing, energy costs and equipment renewal assumptions.' },
];

export function findOffering(id: string) {
  const offer = [...offerings, ...archived].find(item => item.id === id);
  if (!offer) throw new Error('Offering unavailable.');
  return offer;
}
