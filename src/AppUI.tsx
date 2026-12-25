'use dom';

import './global.css';

import { Geist_400Regular } from '@expo-google-fonts/geist/400Regular';
import { Geist_600SemiBold } from '@expo-google-fonts/geist/600SemiBold';
import { useFonts } from 'expo-font';
import type { CSSProperties } from 'react';
import { ShopView } from '@/components/shop-view';
import { Skeleton } from '@/components/ui/skeleton';
import { WelcomeView } from '@/components/welcome-view';
import type { Shop } from '@/riot';

type Props = {
  shop: Shop | null;
  sample: boolean;
  busy: boolean;
  notice: string | null;
  canSignIn: boolean;
  insetTop: number;
  insetBottom: number;
  onSignIn: () => Promise<void>;
  onSample: () => Promise<void>;
  onRefresh: () => Promise<void>;
  onLeave: () => Promise<void>;
  dom?: import('expo/dom').DOMProps;
};

/**
 * Everything the user sees except Riot's own sign-in page: React, Tailwind and shadcn/ui,
 * drawn in a web view. It only receives shop data; the Riot tokens stay on the native side.
 */
export default function AppUI({
  shop,
  busy,
  insetTop,
  insetBottom,
  onSignIn,
  onSample,
  onRefresh,
  onLeave,
  ...rest
}: Props) {
  useFonts({ Geist: Geist_400Regular, 'Geist SemiBold': Geist_600SemiBold });
  const insets = {
    '--inset-top': `${insetTop}px`,
    '--inset-bottom': `${insetBottom}px`,
  } as CSSProperties;

  return (
    <div style={insets} className="h-dvh overflow-x-hidden overflow-y-auto bg-background select-none">
      {shop ? (
        <ShopView
          shop={shop}
          sample={rest.sample}
          busy={busy}
          notice={rest.notice}
          onRefresh={() => void onRefresh()}
          onLeave={() => void onLeave()}
        />
      ) : busy ? (
        <div
          role="status"
          aria-label="Loading the shop"
          className="flex h-dvh flex-col gap-3 px-4 pt-[calc(var(--inset-top)+4rem)] pb-[calc(var(--inset-bottom)+1rem)]"
        >
          <Skeleton className="h-12 w-3/5" />
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="flex-1 rounded-xl" />
          ))}
        </div>
      ) : (
        <WelcomeView
          canSignIn={rest.canSignIn}
          notice={rest.notice}
          onSignIn={() => void onSignIn()}
          onSample={() => void onSample()}
        />
      )}
    </div>
  );
}
