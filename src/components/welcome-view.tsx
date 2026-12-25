import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';

const skin = (id: string) => `https://media.valorant-api.com/weaponskinlevels/${id}/displayicon.png`;

type Props = { canSignIn: boolean; notice: string | null; onSignIn: () => void; onSample: () => void };

export function WelcomeView({ canSignIn, notice, onSignIn, onSample }: Props) {
  return (
    <main className="flex min-h-dvh flex-col overflow-hidden bg-[radial-gradient(ellipse_110%_50%_at_50%_24%,color-mix(in_oklab,var(--primary)_55%,transparent),transparent)] pt-(--inset-top) pb-(--inset-bottom)">
      <div aria-hidden className="relative min-h-48 flex-1">
        <img
          src={skin('b3d3ff38-4202-20d8-2f41-c783477e5636')}
          alt=""
          className="absolute top-1/2 left-1/2 w-[94%] max-w-none -translate-x-1/2 -translate-y-1/2 -rotate-12 drop-shadow-[0_24px_28px_rgb(0_0_0/0.6)]"
        />
      </div>
      <div className="flex flex-col gap-3 px-5 pb-5">
        <h1 className="font-heading text-4xl tracking-tight text-balance">See today&apos;s Valorant shop</h1>
        <p className="text-base text-muted-foreground">
          You sign in on Riot&apos;s own page, and this app never sees your password. Tick &quot;Stay signed
          in&quot; there to skip it next time.
        </p>
        <p className="text-sm text-muted-foreground">
          This is an unofficial app. Riot doesn&apos;t approve shop checkers, so using one is at your own
          risk.
        </p>
        {notice && (
          <Alert>
            <AlertDescription className="text-base text-foreground">{notice}</AlertDescription>
          </Alert>
        )}
        <div className="flex flex-col gap-2 pt-3">
          {canSignIn && (
            <Button className="h-13 rounded-xl font-heading text-base" onClick={onSignIn}>
              Sign in with Riot
            </Button>
          )}
          <Button
            variant={canSignIn ? 'secondary' : 'default'}
            className="h-13 rounded-xl font-heading text-base"
            onClick={onSample}
          >
            View a sample shop
          </Button>
        </div>
      </div>
    </main>
  );
}
