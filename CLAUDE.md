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

All totals and Quebec taxes come from `getBreakdown` in `lib/pricing.ts`, used by the cart, Stripe and the saved order.

### Products and custom products

A `Product` is prefabricated and has limited stock. A `CustomProduct` is one `Material` plus one `Hardware`, priced as their sum by `customProductFactory`; it has no table. Use the type guards in `lib/productUtils.ts` to tell them apart.

### Pages and state

Server pages query Prisma directly and pass rows to client components, which load them into a Zustand `store.ts` in the same route folder. Mutations are server actions in `actions.ts` next to the route. The admin store updates optimistically, sends only the changed field, and rolls back if the action returns `false`.

### Auth

`proxy.ts` (Next.js middleware) only checks that a session cookie exists, so it is not a security boundary. Admins are the verified Google accounts in `ADMIN_EMAILS`. Admin server actions must call `isAdmin()` and admin pages that query the database must call `requireAdmin()` (`lib/auth.ts`). Client components read `user.isAdmin` from `useUserStore`, for display only.

Customers see orders placed while signed in, plus those whose `payer_email` matches their verified email. `payer_email` is always stored in lowercase and compared exactly: Prisma's `insensitive` mode treats `_` as a wildcard.

### i18n

Locales are `fr` (default) and `en`, always prefixed in the URL. Import `Link`, `useRouter`, `usePathname` and `redirect` from `@/i18n/navigation`, not from `next`, so the locale prefix is kept. Add UI strings to both `messages/fr.json` and `messages/en.json`.

### Images

Admin uploads are resized with sharp, stored in the `image` table, and served by `/api/images/[id]` with a permanent cache. Never change an existing image row: save a new one.
