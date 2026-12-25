import { loadAssets, parseShop, type RawStorefront, type Shop } from './riot';

const offer = (id: string, vp: number) => ({ OfferID: id, Cost: { vp } });
const bonus = (id: string, vp: number, percent: number) => ({
  Offer: offer(id, vp),
  DiscountPercent: percent,
  DiscountCosts: { vp: Math.round(vp * (1 - percent / 100)) },
});

const raw: RawStorefront = {
  SkinsPanelLayout: {
    SingleItemStoreOffers: [
      offer('c9678d8c-4327-f397-b0ec-dca3c3d6fb15', 1775), // Prime Vandal
      offer('b3d3ff38-4202-20d8-2f41-c783477e5636', 2475), // Elderflame Vandal
      offer('48ce4a70-4207-623b-4739-bfb937812432', 4350), // Glitchpop Dagger
      offer('2b555f97-46bb-5949-3531-979f5bc817f0', 1775), // Ion Sheriff
    ],
    SingleItemOffersRemainingDurationInSeconds: 6 * 3600 + 12 * 60,
  },
  BonusStore: {
    BonusStoreOffers: [
      bonus('c00e786e-4e6f-0ef7-0ce3-32ba9918ba41', 1775, 32), // Oni Phantom
      bonus('7bfab387-4e97-d815-4488-c491e3a5520c', 1775, 18), // Reaver Operator
      bonus('ed8a1109-4e48-f077-636b-e98dd332bfcc', 1775, 41), // Sovereign Ghost
      bonus('851b390a-4852-66bd-8b72-4f96f0919710', 1775, 25), // Forsaken Vandal
      bonus('c7695ce7-4fc9-1c79-64b3-8c8f9e21571c', 1775, 36), // Prime Classic
      bonus('1969e379-40ae-b28a-6fb3-819873a24fb9', 1775, 14), // Origin Vandal
    ],
    BonusStoreRemainingDurationInSeconds: 9 * 86400,
  },
  FeaturedBundle: {
    Bundles: [
      {
        DataAssetID: '285ce9b7-4eff-19af-8370-7fb2e62b05c5',
        Items: [{ DiscountedPrice: 2340 }],
        TotalDiscountedCost: null,
        DurationRemainingInSeconds: 5 * 86400,
      },
    ],
  },
};

export async function sampleShop(): Promise<Shop> {
  const { skins, bundles } = await loadAssets();
  return parseShop(raw, skins, bundles, { vp: 2150, radianite: 80 });
}
