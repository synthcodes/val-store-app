import RefreshCw from 'lucide-react/icons/refresh-cw';
import { useEffect, useState } from 'react';
import { Currency } from '@/components/currency';
import { NightMarketCard, SkinCard } from '@/components/skin-card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { timeLeft } from '@/lib/time';
import { cn } from '@/lib/utils';
import type { Shop } from '@/riot';

const DAY = 24 * 60 * 60 * 1000;

function useNow() {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

type Props = {
  shop: Shop;
  sample: boolean;
  busy: boolean;
  notice: string | null;
  onRefresh: () => void;
  onLeave: () => void;
};

export function ShopView({ shop, sample, busy, notice, onRefresh, onLeave }: Props) {
  const now = useNow();
  const left = Math.max(0, shop.dailyEndsAt - now);

  return (
    <>
      <div className="sticky top-0 z-20 flex items-center justify-between gap-3 bg-background/80 px-4 pt-[calc(var(--inset-top)+0.5rem)] pb-2 backdrop-blur-xl">
        {sample ? (
          <p className="text-sm text-muted-foreground">Sample shop, not your account</p>
        ) : shop.wallet ? (
          <div className="flex gap-4 text-base">
            <Currency amount={shop.wallet.vp} />
            <Currency amount={shop.wallet.radianite} kind="radianite" />
          </div>
        ) : (
          <span />
        )}
        <Button
          variant="secondary"
          className="size-11 rounded-full"
          aria-label="Refresh shop"
          disabled={busy}
          onClick={onRefresh}
        >
          <RefreshCw className={cn('size-5', busy && 'animate-spin motion-reduce:animate-none')} />
        </Button>
      </div>

      <main className="flex flex-col gap-10 px-4 pb-[calc(var(--inset-bottom)+1.5rem)]">
        {/* The daily skins fill the first screen, with a sliver of what follows showing. */}
        <section className="flex min-h-[calc(100dvh-var(--inset-top)-6rem)] flex-col gap-3">
          <header className="flex flex-col gap-3 pt-1 pb-2">
            <div className="flex items-baseline justify-between gap-3">
              <h1 className="font-heading text-3xl tracking-tight">Daily shop</h1>
              <p className="font-heading text-base text-primary-text tabular-nums">
                {left ? `${timeLeft(left)} left` : 'New skins are in'}
              </p>
            </div>
            <Progress value={(left / DAY) * 100} aria-label="Time left today" />
          </header>
          {notice && (
            <Alert>
              <AlertDescription className="text-base text-foreground">{notice}</AlertDescription>
            </Alert>
          )}
          {shop.daily.map((skin) => (
            <SkinCard key={skin.id} skin={skin} />
          ))}
        </section>

        {shop.nightMarket.length > 0 && shop.nightMarketEndsAt !== null && (
          <section className="flex flex-col gap-4">
            <header className="flex items-baseline justify-between gap-3">
              <h2 className="font-heading text-2xl tracking-tight">Night market</h2>
              <p className="text-base text-muted-foreground tabular-nums">
                {timeLeft(shop.nightMarketEndsAt - now)} left
              </p>
            </header>
            <div className="grid grid-cols-2 gap-3">
              {shop.nightMarket.map((skin) => (
                <NightMarketCard key={skin.id} skin={skin} />
              ))}
            </div>
          </section>
        )}

        {shop.bundles.length > 0 && (
          <section className="flex flex-col gap-4">
            <h2 className="font-heading text-2xl tracking-tight">Featured</h2>
            {shop.bundles.map((bundle) => (
              <Card key={bundle.id} className="relative aspect-[1.6] justify-end py-0">
                {bundle.image && (
                  <img src={bundle.image} alt="" className="absolute inset-0 size-full object-cover" />
                )}
                <div className="relative flex items-end justify-between gap-3 bg-linear-to-t from-black via-black/80 to-transparent p-4 pt-16">
                  <div>
                    <h3 className="font-heading text-xl">{bundle.name}</h3>
                    <p className="text-sm text-muted-foreground tabular-nums">
                      {timeLeft(bundle.endsAt - now)} left
                    </p>
                  </div>
                  <Currency amount={bundle.price} className="text-lg" />
                </div>
              </Card>
            ))}
          </section>
        )}

        <Button variant="secondary" className="h-12 text-base" disabled={busy && !sample} onClick={onLeave}>
          {sample ? 'Close sample' : 'Sign out'}
        </Button>
      </main>
    </>
  );
}
