import type { CSSProperties } from 'react';
import { Currency } from '@/components/currency';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { ShopSkin } from '@/riot';

// The game's own rarity colours.
const tiers: Record<string, { name: string; color: string }> = {
  '12683d76-48d7-84a3-4e09-6985794f0445': { name: 'Select', color: '#5a9fe2' },
  '0cebb8be-46d7-c12a-d306-e9907bfc5a25': { name: 'Deluxe', color: '#00b8a3' },
  '60bca009-4182-7998-dee7-b8a2558dc369': { name: 'Premium', color: '#d1548d' },
  'e046854e-406c-37f4-6607-19a9ba8426fc': { name: 'Exclusive', color: '#f5955b' },
  '411e4a55-4e59-7757-41f0-86a53f101bb5': { name: 'Ultra', color: '#fad663' },
};

function look(skin: ShopSkin) {
  const tier = skin.tier ? tiers[skin.tier] : undefined;
  return { tier, style: { '--tier': tier?.color ?? '#71717a' } as CSSProperties };
}

function TierIcon({ skin }: { skin: ShopSkin }) {
  const { tier } = look(skin);
  if (!tier) return null;
  return (
    <img
      src={`https://media.valorant-api.com/contenttiers/${skin.tier}/displayicon.png`}
      alt={`${tier.name} edition`}
      className="size-5 shrink-0"
    />
  );
}

/** Full-width card for a daily skin: the weapon sits large over a glow in its rarity colour. */
export function SkinCard({ skin }: { skin: ShopSkin }) {
  return (
    <Card
      style={look(skin).style}
      className="relative min-h-36 flex-1 justify-between bg-[radial-gradient(ellipse_75%_130%_at_78%_55%,color-mix(in_oklab,var(--tier)_42%,transparent),transparent)]"
    >
      <CardHeader className="relative z-10">
        <CardTitle className="flex items-center gap-2 font-heading text-lg">
          <TierIcon skin={skin} />
          {skin.name}
        </CardTitle>
      </CardHeader>
      {skin.image && (
        <img
          src={skin.image}
          alt=""
          className="absolute top-1/2 right-4 h-[58%] w-[64%] -translate-y-[38%] object-contain object-right drop-shadow-[0_10px_14px_rgb(0_0_0/0.55)]"
        />
      )}
      <CardContent className="relative">
        <Currency amount={skin.price} className="text-lg" />
      </CardContent>
    </Card>
  );
}

/** Half-width card for a discounted night market skin. */
export function NightMarketCard({ skin }: { skin: ShopSkin }) {
  return (
    <Card
      size="sm"
      style={look(skin).style}
      className="relative justify-between bg-[radial-gradient(ellipse_90%_70%_at_50%_30%,color-mix(in_oklab,var(--tier)_38%,transparent),transparent)]"
    >
      <Badge className="absolute top-2 right-2 z-10 h-6 font-heading text-xs tabular-nums">
        -{skin.discount}%
      </Badge>
      <div className="mt-6 h-20 px-3">
        {skin.image && (
          <img
            src={skin.image}
            alt=""
            className="size-full object-contain drop-shadow-[0_8px_10px_rgb(0_0_0/0.55)]"
          />
        )}
      </div>
      <CardContent className="flex flex-col gap-1">
        <CardTitle className="font-heading text-sm group-data-[size=sm]/card:text-sm">{skin.name}</CardTitle>
        <div className="flex flex-wrap items-center gap-x-2">
          <Currency amount={skin.price} className="text-base" />
          {skin.fullPrice !== null && (
            <s className="text-sm text-muted-foreground tabular-nums">
              {skin.fullPrice.toLocaleString('en-US')}
            </s>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
