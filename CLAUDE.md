# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Crayobois is a custom ecommerce site (handmade pens, Quebec) built with Next.js 14 App Router, Postgres on Supabase via Prisma, Stripe embedded checkout, and shadcn/ui.

## Commands

Bun is the package manager and script runner.

- `bun dev`: deletes `.next/`, then starts the dev server with Turbopack
- `bun run build`: `prisma generate`, then `next build`
- `bun lint`: Biome lint, format and import sorting. It **writes fixes** across the whole repo. Husky runs the same check on staged files at commit.
- `bunx tsc --noEmit`: type check (there is no script for it)
- `bun migrate`: `prisma migrate dev` against `.env.development.local`, then re-applies the SQL triggers
- `bun seed-triggers`: re-applies the triggers only
- `bun studio`: Prisma Studio on the dev database

There is no test suite.

`bun seed` and `bun seed:prod` **delete all products, components, checkout sessions, shipping methods and client orders** before inserting. `seed:prod` asks you to type the database host first. They read `data/*.json`, which is gitignored. All `*:prod` scripts use `.env.production.local` and act on the live database.

## Architecture

### Business logic in database triggers

`lib/seedTriggers.ts` defines Postgres triggers that are not in the Prisma schema or migrations. Application code relies on them:

- Inserting a `cartItem` checks that enough stock exists and decrements `product.quantity`. Deleting a `checkoutSession` restores it.
- Completed checkout sessions, and products in any checkout session, cannot be deleted.
- A new `auth.users` row creates a `profile` row. Deleting a profile deletes the auth user.
- Deleting a `cartCustomItem` deletes its `customProduct`.

### Checkout flow

1. The cart lives in the browser: the `Cart` class (`app/[locale]/cart/cart-view.ts`) persists to localStorage and is exposed through the Zustand `useCartStore`. It re-syncs with the database at most once an hour.
2. `POST /api/checkout_sessions` re-reads every item from the database and rejects the cart if it is out of sync. It then creates the Stripe session and a `CheckoutSession` row, which reserves product stock through the triggers. Both expire after 30 minutes.
3. Leaving the checkout page calls `DELETE /api/checkout_sessions`, which only expires the Stripe session. The database row is deleted, and stock released, when Stripe sends `checkout.session.expired` to `/api/webhook`.
4. `checkout.session.completed` creates the `ClientOrder` and decrements material and hardware quantities.

Orders store `products` and `custom_products` as JSON snapshots, not relations.

Quebec taxes (TPS 5%, TVQ 9.975%) are computed in `lib/utils.ts` and sent to Stripe as line items. Cart display, Stripe line items and order creation each compute totals separately, so pricing changes must cover `cart-view.ts`, `app/api/utils.ts` and `app/api/webhook/createOrder.ts`. The free shipping rule is shared: `isShippingFree` in `cart/utils.ts`.

### Products and custom products

A `Product` is prefabricated and has limited stock. A `CustomProduct` is one `Material` plus one `Hardware`, priced as their sum and built client-side by `customProductFactory`. Use the type guards in `lib/productUtils.ts` to tell them apart.

### Pages and state

Server pages query Prisma directly and pass rows to client components, which load them into a Zustand `store.ts` in the same route folder. Mutations are server actions in `actions.ts` next to the route. The admin store updates optimistically and rolls back if the action returns `false`.

### Auth

Supabase email OTP. `middleware.ts` combines next-intl routing with the guards for `/admin`, `/orders` and `/login`. The admin role is `app_metadata.role` on the Supabase user, not `Profile.role`, and never `user_metadata`, which users can edit themselves. It is granted by SQL on `auth.users.raw_app_meta_data`. Admin server actions must call `isAdmin()` and admin pages that query the database must call `requireAdmin()` (`lib/auth.ts`) instead of relying on the middleware. Use `hasAdminRole` (`lib/roles.ts`) in client components.

### i18n

Locales are `fr` (default) and `en`, always prefixed in the URL. Import `Link`, `useRouter`, `usePathname` and `redirect` from `@/i18n/navigation`, not from `next`, so the locale prefix is kept. Add UI strings to both `messages/fr.json` and `messages/en.json`.

### Images

Admin uploads are resized with sharp and stored in Supabase Storage (`uploadImage` in `app/[locale]/admin/actions.ts`). Storage only accepts writes from the service role, so uploads use `SERVICE_ROLE_KEY` after an `isAdmin()` check. A new Supabase project's hostname must be added to `images.remotePatterns` in `next.config.js`.
