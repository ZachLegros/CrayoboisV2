# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Crayobois is a custom ecommerce site (handmade pens, Quebec) built with Next.js 16 App Router, Postgres via Prisma 7, Better Auth (Google sign-in), Stripe embedded checkout, and shadcn/ui. It must run at no cost: do not add paid services, and avoid features that only work on one host.

## Commands

Bun is the package manager and script runner. Environment variables are listed in `.env.example`.

- `bun dev`: deletes `.next/`, then starts the dev server with Turbopack
- `bun run build`: `prisma generate`, then `next build`
- `bun lint`: Biome lint, format and import sorting. It **writes fixes** across the whole repo. Husky runs the same check on staged files at commit.
- `bun typecheck`
- `bun run test`: all tests. Single test: `bun test tests/checkout.test.ts -t "restores stock"`. The checkout tests **erase the database** in `DATABASE_URL`, and refuse to run unless its host is `localhost`.
- `bun migrate`: `prisma migrate dev`, then `prisma generate`, against `.env.development.local`
- `bun seed`: adds a small sample catalog to an empty dev database
- `bun studio`: Prisma Studio on the dev database

`bun migrate:prod` uses `.env.production.local` and acts on the live database.

## Deployment

Commit and push straight to `main`, which deploys to production. Do not use the `staging` branch or open release pull requests: the site has no active users, so the extra step is not worth it.

## Architecture

Tailwind 4 is configured in `app/globals.css`; there is no `tailwind.config.js`. The Prisma connection used by migrations is in `prisma.config.ts`, the one used by the app in `lib/prisma.ts`.

### Checkout

Customers never need to sign in to pay. Stock, orders and their transactions live in `lib/checkout.ts`:

1. The cart lives in the browser: the `Cart` class (`app/[locale]/cart/cart-view.ts`) persists to localStorage and is exposed through the Zustand `useCartStore`. It re-syncs with the database at most once an hour, or when checkout reports `cart_out_of_sync`.
2. `POST /api/checkout_sessions` re-reads the cart from the database (`prepareCheckout`), creates the Stripe session, then saves a `CheckoutSession` and takes its products out of stock (`reserveCheckout`). Both expire after 30 minutes.
3. Leaving the page, or Stripe's `checkout.session.expired` webhook, restores the stock (`releaseCheckout`).
4. `checkout.session.completed` creates the order and decrements materials and hardware (`completeCheckout`).

Stripe can send an event more than once, so release and complete must stay idempotent.

`CheckoutSession` and `ClientOrder` store `products` and `custom_products` as JSON snapshots, not relations.

All totals come from `getBreakdown` in `lib/pricing.ts`, used by the cart, Stripe and the saved order. No taxes are charged; `tax` is only above 0 on older orders.

Prices and orders are always in CAD. Stripe's Adaptive Pricing converts to the customer's currency on the payment form. The site displays USD or EUR from the visitor's country (`lib/currency.ts`) at the Bank of Canada rate plus Stripe's margin, so it is an estimate: show catalog and cart prices with `useLocalPrice` or `LocalPrice`, orders and admin with `cad`. To try it locally, send an `x-vercel-ip-country: US` header.

### Products and custom products

A `Product` is prefabricated and has limited stock. A `CustomProduct` is one `Material` plus one `Hardware`, priced as their sum by `customProductFactory`; it has no table. Use the type guards in `lib/productUtils.ts` to tell them apart.

### Pens and wood grain

Custom products have no photo: `components/pen/Pen.tsx` shows the photo of the hardware with its wood replaced by the grain of the chosen one. It is used by the home page, the custom order page, the cart and the orders.

- The hardware cutouts are in `public/hardware`, named after `Hardware.name` and `Hardware.color`, with the outline of the wood in `components/pen/cutouts.json`. Hardware without a cutout, such as a new or renamed one, shows its plain photo instead.
- `/api/images/[id]/grain/[tile]` makes a tile of grain from a material's photo (`lib/grain.ts`, pixel work in `lib/grain-tile.ts`). It flattens the two visible faces of the blank and joins them into a tile that wraps exactly once around a pen at real scale, then sharpens it and draws fine fibers, because the photos are soft. It expects a blank lying diagonally on a white background, like the existing photos. Any other cutout, such as the recycled wood logo, becomes plain light brown wood.
- A tile takes up to 2 seconds to make, so no visitor should wait for one: `next build` makes those of every material (it needs `DATABASE_URL`), and `prepareGrain` makes those of a new photo when an admin saves it. Keep the route static: do not read the query or headers in it.
- Use `getGrainUrl(image, "small")` for thumbnails. The tiles are cached permanently, by browsers and in the Next.js data cache: when changing how the grain is rendered, change `GRAIN_VERSION` in `components/pen/grain.ts`.

### Design

Colors are tokens in `app/globals.css`. The site is light only (no dark mode, no `next-themes`, no `dark:` classes): one warm paper ground, cream cards, walnut ink, and cedar (`ring`) for accent, focus and links. `font-display` (Besley) is for titles and names, Hanken Grotesk for everything else. Use the `shell` utility for page width and the shared `panel`, `kicker`, `texture-grain` utilities for surfaces and labels.

The home hero and the custom order bench show a Three.js pen stage (`components/three/PenStage.tsx`), drag to turn. It is loaded lazily on the client and falls back to the SVG `Pen` when WebGL is unavailable, when motion is reduced, in small cards (`mode="svg"`), or when the hardware has no 3D model. Keep the `PenStage` props contract when editing it.

The 3D models are written by hand in `components/three/kits.ts`: turned profiles, clips and metals of each hardware, in pixels of its cutout. `geometry.ts` builds them and `pen-scene.ts` lights them. The fountain pens, razors and coffee scoop have no model and use their photo. New hardware needs an entry in `KITS` to appear in 3D.

Keep pages calm: no scroll reveals, no small labels above titles, and `LatheRings` only on the dark panels and empty states, never behind a pen. Product photos are square: do not crop them, or the pens are cut. `app/globals.css` collapses animations for visitors who prefer reduced motion.

### Pages and state

Server pages query Prisma directly and pass rows to client components. The orders and admin pages load them into a Zustand `store.ts` in the same route folder; the catalog pages keep them as props, with selections in local state. Mutations are server actions in `actions.ts` next to the route. The admin store updates optimistically, sends only the changed field, and rolls back if the action returns `false`.

### Auth

`proxy.ts` (Next.js middleware) only checks that a session cookie exists, so it is not a security boundary. Admins are the verified Google accounts in `ADMIN_EMAILS`. Admin server actions must call `isAdmin()` and admin pages that query the database must call `requireAdmin()` (`lib/auth.ts`). Client components read `user.isAdmin` from `useUserStore`, for display only.

Customers see orders placed while signed in, plus those whose `payer_email` matches their verified email. `payer_email` is always stored in lowercase and compared exactly: Prisma's `insensitive` mode treats `_` as a wildcard.

### i18n

Locales are `fr` (default) and `en`, always prefixed in the URL. Import `Link`, `useRouter`, `usePathname` and `redirect` from `@/i18n/navigation`, not from `next`, so the locale prefix is kept. Add UI strings to both `messages/fr.json` and `messages/en.json`.

Materials and hardware are stored in French, and those names are also keys (cutouts, 3D models, filters, swatches). `lib/catalog-names.ts` translates them for display only: add the English of each new wood, model or finish there, or it shows in French.

### Images

Admin uploads are resized with sharp, stored in the `image` table, and served by `/api/images/[id]` with a permanent cache. Never change an existing image row: save a new one. Next.js image optimization is off, because hosts meter it.

Wood and hardware photos are 1024 pixels wide, but most were upscaled from 256: do not show them larger than about 500.
