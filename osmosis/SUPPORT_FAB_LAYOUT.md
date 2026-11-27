# Support FAB Layout Reference

This file captures the current layout decisions for the Pine Labs ONE support FAB in [components/support/support-fab.tsx](./components/support/support-fab.tsx).

Use this as the baseline for future FAB-style support surfaces and lightweight floating help layouts.

## Intent

The support FAB should feel like a compact, product-native support window:

- fixed overall height
- static header
- scrollable body
- minimal visual noise
- tight icon/text alignment

It should not behave like a loose auto-height popover that changes size as content changes.

The FAB now has two content modes:

- launcher mode for search, popular topics, FAQs, and open-ticket continuation
- terminal chat mode for a complete guided `Terminal issues` journey inside the popup

## Container

- Desktop popup uses a fixed height, not content height.
- Mobile sheet also uses a fixed height with an internal scroll region.
- A light outer stroke is allowed on the popup window.

## Header

- Title is `Support`.
- Header has a light grey fill.
- No separator below the header.
- Header padding is:
  - left/right: `16px`
  - top/bottom: `20px`
- The title is intentionally compact, not hero-sized.
- No header icon.

## Body

- Body padding is `16px`.
- Search is the first element in the body.
- The internal content area scrolls; the outer FAB window should not resize while searching.
- When no search is active, the first content heading should be `Popular topics`.
- `View all` should live inline with that heading instead of as a separate footer card.
- Selecting `Terminal issues` from `Popular topics` should switch the FAB into a guided chat flow instead of navigating away immediately.

## Terminal Chat

- Terminal chat stays inside the FAB and reuses the same fixed popup container.
- The chat should feel guided and deterministic, not like a broad freeform assistant.
- Device selection happens inside the chat before diagnostics or escalation.
- Health check is user-triggered only.
- The chat must warn that the health check may temporarily slow the device before it runs.
- If the issue is unresolved, ticket creation should happen inline in the chat thread.
- Closing the FAB with `X` should preserve the current chat session for the current page session.

## Topic Rows

For topic-style rows such as `Terminal issues`:

- Title size should match the current compact list treatment:
  - `14px` text
  - `16px` line height
  - medium weight
- Icon should visually match the title line height.
- Gap between icon and title block should be `8px`.
- Icon is vertically aligned to the title line, not centered against the full text block.
- Avoid large icon containers or padded icon tiles unless there is a strong reason.
- Filled icons are preferred over outlined icons for this FAB list treatment.

## Visual Rules

- Prefer muted fills over heavy cards-within-cards styling.
- Keep whitespace tight and consistent.
- Avoid extra strokes, separators, or icon backgrounds unless they clarify hierarchy.
- Topic icons in the shortcut list should prefer filled glyphs for faster scanning.
- If a new support popup layout deviates from this pattern, update this file along with the UI.
