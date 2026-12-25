import test from 'node:test';
import assert from 'node:assert/strict';
import { parseShop, shardFor, tokensFromUrl } from '../src/riot.ts';
import { timeLeft } from '../src/lib/time.ts';

const VP = '85ad13f7-3d1b-5128-9eb2-7cd8ee0b5741';
const front = (extra = {}) => ({
  SkinsPanelLayout: {
    SingleItemStoreOffers: [{ OfferID: 'offer', Cost: { [VP]: 1775 }, Rewards: [{ ItemID: 'ABC' }] }],
    SingleItemOffersRemainingDurationInSeconds: 60,
  },
  ...extra,
});
const skins = new Map([['abc', { name: 'Prime Vandal', image: 'x.png', tier: 't' }]]);

test('reads tokens from the Riot redirect', () => {
  const t = tokensFromUrl('https://playvalorant.com/opt_in#access_token=a.b&id_token=c.d&expires_in=3600', 0);
  assert.deepEqual(t, { access: 'a.b', id: 'c.d', expiresAt: 3600000 });
  assert.ok(tokensFromUrl('https://playvalorant.com/en-us/opt_in/#access_token=a&id_token=b'));
});
test('ignores tokens on any other site', () => {
  for (const u of [
    'https://evil.com/#access_token=a&id_token=b',
    'https://playvalorant.com.evil.com/#access_token=a&id_token=b',
    'http://playvalorant.com/#access_token=a&id_token=b',
    'https://playvalorant.com/opt_in',
    'nonsense',
  ]) assert.equal(tokensFromUrl(u), null, u);
});
test('maps regions to server groups', () => {
  assert.deepEqual(['na', 'latam', 'br', 'eu', 'ap', 'kr'].map(shardFor), ['na', 'na', 'na', 'eu', 'ap', 'kr']);
});
test('parses daily skins without a night market', () => {
  const s = parseShop(front(), skins, new Map(), null, 0);
  assert.equal(s.daily[0].name, 'Prime Vandal');
  assert.equal(s.daily[0].price, 1775);
  assert.equal(s.dailyEndsAt, 60000);
  assert.deepEqual([s.nightMarket, s.bundles], [[], []]);
});
test('keeps a skin the database does not know yet', () => {
  const s = parseShop(front(), new Map(), new Map(), null, 0);
  assert.equal(s.daily[0].name, 'Unrecognised skin');
  assert.equal(s.daily[0].price, 1775);
});
test('parses night market and bundle prices', () => {
  const s = parseShop(front({
    BonusStore: {
      BonusStoreOffers: [{ Offer: { OfferID: 'abc', Cost: { [VP]: 1775 } }, DiscountPercent: 32, DiscountCosts: { [VP]: 1207 } }],
      BonusStoreRemainingDurationInSeconds: 10,
    },
    FeaturedBundle: { Bundles: [{ DataAssetID: 'B', Items: [{ DiscountedPrice: 319 }, { DiscountedPrice: 218 }], TotalDiscountedCost: null, DurationRemainingInSeconds: 5 }] },
  }), skins, new Map([['b', { name: 'Prime', image: null }]]), null, 0);
  assert.deepEqual([s.nightMarket[0].price, s.nightMarket[0].fullPrice, s.nightMarket[0].discount], [1207, 1775, 32]);
  assert.deepEqual([s.bundles[0].name, s.bundles[0].price], ['Prime', 537]);
});
test('shows the two largest units of time left', () => {
  assert.deepEqual([90061000, 22320000, 65000, 9000, -5].map(timeLeft), ['1d 1h', '6h 12m', '1m 5s', '9s', '0s']);
});
