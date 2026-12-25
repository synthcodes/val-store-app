import { cn } from '@/lib/utils';

const icon = (id: string) => `https://media.valorant-api.com/currencies/${id}/displayicon.png`;
const currencies = {
  vp: { name: 'VP', src: icon('85ad13f7-3d1b-5128-9eb2-7cd8ee0b5741') },
  radianite: { name: 'Radianite', src: icon('e59aa87c-4cbf-517a-5983-6e81511be9b7') },
};

type Props = { amount: number; kind?: keyof typeof currencies; className?: string };

/** An amount with the game's own currency icon. */
export function Currency({ amount, kind = 'vp', className }: Props) {
  const { name, src } = currencies[kind];
  return (
    <span className={cn('inline-flex items-center gap-1.5 font-heading tabular-nums', className)}>
      <img src={src} alt={name} className="size-[1.15em] shrink-0" />
      {amount.toLocaleString('en-US')}
    </span>
  );
}
