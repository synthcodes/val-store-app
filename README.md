# Daily Shop

An iPhone app that shows your Valorant daily shop, night market, featured bundle and balance.
Built with React, Tailwind CSS and shadcn/ui inside an Expo app.

## Install it on your iPhone (no PC needed afterwards)

1. Put this project in a GitHub repository.
2. On GitHub, open **Actions > Build iPhone app > Run workflow**. It publishes `DailyShop.ipa` under **Releases**.
3. Install SideStore on the iPhone, once, with a PC: https://docs.sidestore.io/docs/installation/install
4. On the iPhone, download `DailyShop.ipa` from Releases, then add it in SideStore under **My Apps > +**.

A free Apple ID signs apps for 7 days. Refresh in SideStore at least once a week to keep the app working.

## Try it without installing

Install **Expo Go**, run `npm start`, and scan the QR code. This route needs the PC running.

## How it works

- `src/AppUI.tsx` and `src/components/` are the screens: React, Tailwind and shadcn/ui, drawn in a web view.
- `App.tsx` and `src/RiotWebView.tsx` are the native side. You sign in on Riot's own page; the app never sees
  your password and doesn't save tokens. Riot's session cookie lets you skip signing in next time.
- `src/riot.ts` holds every Riot endpoint. Names and pictures come from valorant-api.com.

This is unofficial. Riot has no public shop API and doesn't approve shop checkers, so use it at your own risk.
A Valorant update can break it.

## Checks

`npm test`, `npm run lint` and `npx tsc --noEmit`
