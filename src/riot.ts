// Riot has no public shop API. These are the endpoints the game client itself uses,
// as documented by the community at https://valapidocs.techchrism.me
export const AUTH_URL =
  'https://auth.riotgames.com/authorize?redirect_uri=https%3A%2F%2Fplayvalorant.com%2Fopt_in' +
  '&client_id=play-valorant-web-prod&response_type=token%20id_token&nonce=1&scope=account%20openid';
export const LOGOUT_URL = 'https://auth.riotgames.com/logout';

const VP = '85ad13f7-3d1b-5128-9eb2-7cd8ee0b5741';
const RADIANITE = 'e59aa87c-4cbf-517a-5983-6e81511be9b7';

export type Tokens = { access: string; id: string; expiresAt: number };

export type ShopSkin = {
  id: string;
  name: string;
  image: string | null;
  tier: string | null;
  price: number;
  fullPrice: number | null;
  discount: number | null;
};

export type Shop = {
  daily: ShopSkin[];
  dailyEndsAt: number;
  nightMarket: ShopSkin[];
  nightMarketEndsAt: number | null;
  bundles: { id: string; name: string; image: string | null; price: number; endsAt: number }[];
  wallet: { vp: number; radianite: number } | null;
};

type Offer = { OfferID: string; Cost: Record<string, number>; Rewards?: { ItemID: string }[] };
type RawBundle = {
  DataAssetID: string;
  Items: { DiscountedPrice: number }[];
  TotalDiscountedCost: Record<string, number> | null;
  DurationRemainingInSeconds: number;
};
export type RawStorefront = {
  FeaturedBundle?: { Bundles?: RawBundle[] };
  SkinsPanelLayout: {
    SingleItemStoreOffers: Offer[];
    SingleItemOffersRemainingDurationInSeconds: number;
  };
  BonusStore?: {
    BonusStoreOffers: { Offer: Offer; DiscountPercent: number; DiscountCosts: Record<string, number> }[];
    BonusStoreRemainingDurationInSeconds: number;
  };
};
export type SkinInfo = { name: string; image: string | null; tier: string | null };
type BundleInfo = { name: string; image: string | null };

export class SessionExpired extends Error {}

/** Reads the tokens from Riot's sign-in redirect. Any other address returns null. */
export function tokensFromUrl(raw: string, now = Date.now()): Tokens | null {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' || !/^(www\.)?playvalorant\.com$/.test(url.hostname)) return null;
  const params = new URLSearchParams(url.hash.replace(/^#/, ''));
  const access = params.get('access_token');
  const id = params.get('id_token');
  if (!access || !id) return null;
  return { access, id, expiresAt: now + (Number(params.get('expires_in')) || 3600) * 1000 };
}

/** North America, Latin America and Brazil share one server group. */
export const shardFor = (region: string) => (region === 'latam' || region === 'br' ? 'na' : region);

const vpPrice = (cost: Record<string, number>) => cost[VP] ?? Object.values(cost)[0] ?? 0;

export function parseShop(
  raw: RawStorefront,
  skins: Map<string, SkinInfo>,
  bundles: Map<string, BundleInfo>,
  wallet: Shop['wallet'],
  now = Date.now(),
): Shop {
  const after = (seconds: number) => now + seconds * 1000;
  const toSkin = (offer: Offer): ShopSkin => {
    const id = offer.Rewards?.[0]?.ItemID ?? offer.OfferID;
    const info = skins.get(id.toLowerCase());
    return {
      id: offer.OfferID,
      name: info?.name ?? 'Unrecognised skin',
      image: info?.image ?? null,
      tier: info?.tier ?? null,
      price: vpPrice(offer.Cost),
      fullPrice: null,
      discount: null,
    };
  };
  return {
    daily: raw.SkinsPanelLayout.SingleItemStoreOffers.map(toSkin),
    dailyEndsAt: after(raw.SkinsPanelLayout.SingleItemOffersRemainingDurationInSeconds),
    nightMarket: (raw.BonusStore?.BonusStoreOffers ?? []).map((bonus) => ({
      ...toSkin(bonus.Offer),
      price: vpPrice(bonus.DiscountCosts),
      fullPrice: vpPrice(bonus.Offer.Cost),
      discount: bonus.DiscountPercent,
    })),
    nightMarketEndsAt: raw.BonusStore ? after(raw.BonusStore.BonusStoreRemainingDurationInSeconds) : null,
    bundles: (raw.FeaturedBundle?.Bundles ?? []).map((b) => {
      const info = bundles.get(b.DataAssetID.toLowerCase());
      return {
        id: b.DataAssetID,
        name: info?.name ?? 'Featured bundle',
        image: info?.image ?? null,
        price: b.TotalDiscountedCost
          ? vpPrice(b.TotalDiscountedCost)
          : b.Items.reduce((sum, item) => sum + item.DiscountedPrice, 0),
        endsAt: after(b.DurationRemainingInSeconds),
      };
    }),
    wallet,
  };
}

async function getJson<T>(url: string, what: string, init: RequestInit = {}): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    let res: Response;
    try {
      res = await fetch(url, { ...init, signal: controller.signal });
    } catch {
      throw new Error(`Couldn't reach ${what}. Check your connection, then try again.`);
    }
    if (res.ok) return (await res.json()) as T;
    const body = await res.text();
    if (res.status === 401 || body.includes('BAD_CLAIMS')) {
      throw new SessionExpired('Riot ended this session. Sign in again to see your shop.');
    }
    if (body.includes('SCHEDULED_DOWNTIME')) {
      throw new Error('Valorant is down for maintenance. Try again once the servers are back.');
    }
    throw new Error(`${what} returned an error (${res.status}). Try again in a few minutes.`);
  } finally {
    clearTimeout(timer);
  }
}

type AssetSkin = {
  displayName: string;
  displayIcon: string | null;
  contentTierUuid: string | null;
  chromas: { fullRender: string | null }[];
  levels: { uuid: string; displayIcon: string | null }[];
};
type Assets = { skins: Map<string, SkinInfo>; bundles: Map<string, BundleInfo>; version: string };

let assetsPromise: Promise<Assets> | null = null;

/** Names, pictures and rarities, from the fan-run valorant-api.com. Needs no account. */
export function loadAssets(): Promise<Assets> {
  assetsPromise ??= (async () => {
    const get = <T>(path: string) =>
      getJson<{ data: T }>(`https://valorant-api.com/v1/${path}`, 'the skin database').then((r) => r.data);
    const [skinList, bundleList, version] = await Promise.all([
      get<AssetSkin[]>('weapons/skins'),
      get<{ uuid: string; displayName: string; displayIcon: string | null }[]>('bundles'),
      get<{ riotClientVersion: string }>('version'),
    ]);
    const skins = new Map<string, SkinInfo>();
    for (const s of skinList) {
      const image = s.levels[0]?.displayIcon ?? s.displayIcon ?? s.chromas[0]?.fullRender ?? null;
      for (const level of s.levels) {
        skins.set(level.uuid, { name: s.displayName, image, tier: s.contentTierUuid });
      }
    }
    const bundles = new Map(bundleList.map((b) => [b.uuid, { name: b.displayName, image: b.displayIcon }]));
    return { skins, bundles, version: version.riotClientVersion };
  })().catch((e) => {
    assetsPromise = null;
    throw e;
  });
  return assetsPromise;
}

const clientPlatform = () =>
  btoa(
    JSON.stringify({
      platformType: 'PC',
      platformOS: 'Windows',
      platformOSVersion: '10.0.19042.1.256.64bit',
      platformChipset: 'Unknown',
    }),
  );

export async function fetchShop(tokens: Tokens): Promise<Shop> {
  const bearer = { Authorization: `Bearer ${tokens.access}` };
  const json = { ...bearer, 'Content-Type': 'application/json' };
  const [assets, entitlement, player, geo] = await Promise.all([
    loadAssets(),
    getJson<{ entitlements_token: string }>(
      'https://entitlements.auth.riotgames.com/api/token/v1',
      "Riot's sign-in service",
      {
        method: 'POST',
        headers: json,
        body: '{}',
      },
    ),
    getJson<{ sub: string }>('https://auth.riotgames.com/userinfo', "Riot's sign-in service", {
      headers: bearer,
    }),
    getJson<{ affinities: { live: string } }>(
      'https://riot-geo.pas.si.riotgames.com/pas/v1/product/valorant',
      "Riot's region service",
      { method: 'PUT', headers: json, body: JSON.stringify({ id_token: tokens.id }) },
    ),
  ]);
  const host = `https://pd.${shardFor(geo.affinities.live)}.a.pvp.net/store`;
  const headers = {
    ...json,
    'X-Riot-Entitlements-JWT': entitlement.entitlements_token,
    'X-Riot-ClientPlatform': clientPlatform(),
    'X-Riot-ClientVersion': assets.version,
  };
  const [raw, wallet] = await Promise.all([
    getJson<RawStorefront>(`${host}/v3/storefront/${player.sub}`, 'The Valorant shop', {
      method: 'POST',
      headers,
      body: '{}',
    }),
    // The shop is still useful without the balance, so a wallet failure only hides it.
    getJson<{ Balances: Record<string, number> }>(`${host}/v1/wallet/${player.sub}`, 'Your wallet', {
      headers,
    })
      .then((w) => ({ vp: w.Balances[VP] ?? 0, radianite: w.Balances[RADIANITE] ?? 0 }))
      .catch(() => null),
  ]);
  return parseShop(raw, assets.skins, assets.bundles, wallet);
}
