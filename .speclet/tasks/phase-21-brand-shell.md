# Phase 21: Frame, sidebar, fonts, page headers

**Status:** code done 2026-12-22, not committed.
**Reference:** the merchant panel (`shipguard-merchant.wenexus.xyz`).

## Rules

- Brand colours and the title font are the `brand-*` and `font-display` tokens in `src/index.css`.
  They dress what we draw ourselves; `s-*` components keep Shopify's colours.
- `font-display` is for titles and big numbers only.
- A page shows its title once, in the top bar. Sidebar pages get it from `layout/nav-items.ts`;
  every other page passes `title` (and `back`, `badge`, `actions`) to `Page`.
- Pages use `Page` for their margins, not `s-page`.

## Tasks

- [x] 21.1 Brand tokens, Space Grotesk, green frame around a rounded page panel
- [x] 21.2 Sidebar: groups, one icon per page, collapse button, phone drawer
- [x] 21.3 Remove the sidebar's Profile and Logout links (they went nowhere; logout is in the top bar)
- [x] 21.4 Page title, back link and buttons in the top bar on every page
- [ ] 21.5 Dashboard banner
- [ ] 21.6 Empty and loading states
- [x] 21.7 Login page: brand form, slider about the admin tools (`src/auth/login-showcase.tsx`)
