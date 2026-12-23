Status: In progress (code done; test email states not checked)

## Phase 17: Polaris web components: notification settings

> Source: `plans/03-polaris-web-components.md` (§5, §6). Needs Phases 12–13. The landing page was done in 13.8.

## Tasks

- [x] **17.1 Stores with problems** — `problems.tsx`: `Page`, `Tabs`, search field, banners, `EmptyState`, skeleton. Keep the plain `<table>`.
- [x] **17.2 Sender stats** — `stats.tsx`: `Page`, cards, icons, banner, skeleton.
- [x] **17.3 Store page** — `store-settings.tsx`: `Page`, banners, badges, skeleton. It uses the store picker from 13.5.
- [x] **17.4 Support cards** — `support/verdict-card.tsx`, `support/support-message.tsx`, `support/email-delivery-card.tsx`: cards, icons, text, `Collapsible`, links, copy button. Keep the icon-and-tone pairs for each verdict. Copy text in `support-copy.ts` doesn't change.
- [ ] **17.5 Test email card** — `test-email-card.tsx`: email field, button, result banner. Done: sending, success and failure states show.
  - Converted, and the form shows correctly. The sending, success and failure states are not checked, because that sends a real email.
- [x] **17.6 Sender settings card** — `sender-settings-card.tsx`:
  - `Tabs`, `ChoiceList`, read-only fields and selects → kit
  - `DataTable` (DNS records) → `STable`; long values must wrap or scroll, not get cut off
  - `AccountConnection` → an `SSection` with avatar, name and status text
- [x] **17.7 Email templates card** — `email-templates/email-templates-card.tsx`: list, badges, thumbnails, skeleton.
- [x] **17.8 Template modal** — `email-templates/template-modal.tsx`, `template-code-view.tsx`: kit `Modal` in the largest size (`large-100`), `Layout` → a Tailwind grid that stacks on narrow screens. Done:
  - the preview iframe still grows to the email's height. It is measured on load, so check it when the modal has just opened
  - code view keeps its CodeMirror styles (plan §6.5)
  - switching Preview and Code several times works
- [x] **17.9 Verify** — `pnpm build`, no new lint problems. Check a store on the default sender, one with its own SMTP, one with Google, and one with a problem.
  - Only a default-sender store exists on this backend. The other three were checked with fake read responses in the browser.
