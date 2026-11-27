# Design Guide

## Purpose

This project is a merchant-facing product UI built in Next.js with a custom design layer on top of `shadcn/ui`, `Base UI`, and Tailwind v4 tokens. The current product has five main UX surfaces:

- Auth and merchant profile selection
- Merchant dashboard and home flows
- Payments, settlements, refunds, and transaction filtering
- Support flows, including FAQ, videos, tickets, and chat
- Pine AI conversational analytics

This document is the working design reference for contributors making UI changes in code or sending screens to Figma.

## Stack

- Framework: Next.js App Router
- Styling: Tailwind CSS v4 with CSS variables in [app/globals.css](/Users/amit/Documents/Pine%20one/Osmosis/osmosis/app/globals.css)
- Base component setup: `shadcn/ui` with `base-nova` style from [components.json](/Users/amit/Documents/Pine%20one/Osmosis/osmosis/components.json)
- Primitive interactions: `@base-ui/react`
- Icons: `lucide-react` and `@phosphor-icons/react`
- Theming: `next-themes`

## Repository Shape

The active git repo is the nested `osmosis` app. The parent folder also contains sibling experiments such as `next-app` and `osmosis-pineai`, but this design guide documents the `osmosis` repo.

Primary directories:

- `app`: Next.js App Router pages, route groups, layouts, and mock API endpoints
- `components/ui`: local shadcn/Base UI primitives used across the app
- `components/home`: merchant shell, sidebar, breadcrumbs, header, mobile navigation, and dashboard helpers
- `components/payments`: payments workspace, filters, transaction table, and detail dialogs
- `components/support`: support landing, FAQ browsing, chat, FAB, issue history, video library, and support-specific controls
- `components/pine-ai`: Pine AI entry, chat, history, scheduled tasks, task builder, and assistant management
- `lib/support`: support catalog construction, search, route-context mapping, mock device/ticket/chat storage, and support types
- `content/support`: source support markdown and decision-tree JSON used to generate the support catalog
- `public`: product logos, merchant avatars, Pine AI icons, support thumbnails, videos, and dashboard references
- `pine_one_agent_consumer_schema.json`: source task schema for Pine AI assistant templates

## Runtime Architecture

The root shell in `app/layout.tsx` is the main composition point. It loads fonts, injects the Figma HTML capture script, fetches the support catalog on the server, and wraps every route with:

- `ThemeProvider` for light/dark token switching
- `AuthFlowProvider` for local mock auth and route gating
- `SupportFab`, hydrated with the support product catalog
- `Toaster` for app-level feedback
- `AgentationOverlay` for the local agentation integration

Most routes use server components as thin wrappers, then hand interactive behavior to client components. This pattern keeps data loading close to the route while containing stateful UI in focused components:

- `app/support/page.tsx` loads `getSupportCatalog()` and renders `SupportExperience`
- `app/support/chat/page.tsx` loads the catalog and renders `SupportPineChatExperience`
- `app/support/search/page.tsx` loads the catalog and renders `SupportSearchPage`
- `app/support/videos/page.tsx` loads the catalog and renders `SupportVideosLibrary`
- `app/payments/page.tsx` renders `PaymentsExperience`
- `app/pine-ai/page.tsx` renders `PineAiExperience`

The shared merchant shell is repeated in the protected product routes: `MobileNavigationProvider`, `HomeSidebar`, and a full-height content section using `grid-cols-1 lg:grid-cols-[auto_minmax(0,1fr)]`.

## Route Map

| Route                       | Purpose                                                               | Main implementation                                                                |
| --------------------------- | --------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `/auth`                     | Redirects to login                                                    | `app/auth/page.tsx`                                                                |
| `/auth/login`               | Email/password, OTP entry, Google/Microsoft mock SSO                  | `app/auth/login/page.tsx`                                                          |
| `/auth/signup`              | Mock merchant account creation                                        | `app/auth/signup/page.tsx`                                                         |
| `/auth/otp`                 | Six-digit OTP verification flow                                       | `app/auth/otp/page.tsx`                                                            |
| `/auth/role-selector`       | Merchant profile selection after auth                                 | `app/auth/role-selector/page.tsx`                                                  |
| `/auth/login1`              | Alternate standalone login screen                                     | `app/auth/login1/page.tsx`                                                         |
| `/`                         | Merchant dashboard home                                               | `app/page.tsx`                                                                     |
| `/payments`                 | Transactions, settlements, and refunds workspace                      | `app/payments/page.tsx`, `components/payments/payments-experience.tsx`             |
| `/support`                  | Browse-first support home with routed FAQ/topic context               | `app/support/page.tsx`, `components/support/support-experience.tsx`                |
| `/support/chat`             | Full-page support chat                                                | `app/support/chat/page.tsx`, `components/support/support-pine-chat-experience.tsx` |
| `/support/issues`           | Ticket history, filters, pagination, and detail dialog                | `app/support/issues/page.tsx`, `components/support/support-issues-library.tsx`     |
| `/support/search`           | Unified FAQ, video, and issue search                                  | `app/support/search/page.tsx`, `components/support/support-search-page.tsx`        |
| `/support/videos`           | Support video library                                                 | `app/support/videos/page.tsx`, `components/support/support-videos-library.tsx`     |
| `/pine-ai`                  | Pine AI entry, chat, assistant tasks, and scheduled-task detail views | `app/pine-ai/page.tsx`, `components/pine-ai/pine-ai-experience.tsx`                |
| `/component`, `/components` | Component/demo surfaces used during development                       | `app/component/page.tsx`, `app/components/page.tsx`                                |

## Data and State Model

This repo is currently demo-backed. There is no external database connection in the app.

Auth state:

- `AuthFlowProvider` stores mock auth state in `localStorage` under `osmosis.auth-flow.v1`.
- It gates protected routes, redirects unauthenticated users to `/auth/login`, and redirects authenticated users without a selected merchant to `/auth/role-selector`.
- Development preview bypasses are allowed for component/demo routes and dashboard query-state previews.

Support data:

- `getSupportCatalog()` reads `content/support/pine_support_decision_tree.json` and builds normalized products, topics, articles, and videos.
- Offline device products are generated for Touch, Go, Duo, Mini, and VoicePod; service products include UPI, Pine Checkout, and Training Requests when matching decision-tree nodes exist.
- `lib/support/search.ts` powers FAQ/topic search with context-aware product ranking.
- `lib/support/navigation.ts` maps route/FAB query params into canonical support products, topics, FAQs, entity context, and ticket references.
- `lib/support/mock-server.ts` uses `globalThis` stores for banner state, seeded tickets, seeded chats, diagnostics, and ticket updates.

Support API routes:

- `GET/POST/PATCH /api/support/tickets` lists, creates, and updates mock support tickets.
- `GET/POST /api/support/chats` lists and upserts support chat records.
- `POST /api/support/health-check` runs deterministic mock device diagnostics.
- `GET/POST /api/support/banner` reads and writes per-merchant support banner state.
- `GET /api/device-image?model=...` serves device images from the parent `Assets/Device` folder.

Pine AI state:

- `PineAiExperience` keeps demo chat history, scheduled reports, and user-created task instructions in `localStorage`.
- The storage keys are `pine-ai-history-v1`, `pine-ai-scheduled-reports-v1`, and `pine-ai-my-tasks-v1`.
- Assistant task templates are derived from `pine_one_agent_consumer_schema.json`.
- Query params drive internal Pine AI views such as chat, task builder, assistant tasks, and scheduled-task detail views.

## Product Surfaces

### Auth

Auth is intentionally lightweight and mock-only. Keep it fast, merchant-focused, and form-led.

- Use a centered `Card` with compact copy, clear validation, and one primary submit action.
- Email/password, OTP, and SSO all lead to merchant profile selection.
- The role selector should stay operational: business name, merchant ID, device count, and a clear continuation affordance.

### Merchant Dashboard

The dashboard is the primary operational overview.

- Use `HomeSidebar`, `MerchantShellHeader`, and `PageBreadcrumbs` for shell consistency.
- Overview cards support success, empty, and error states through query-controlled preview params in development.
- Cards are dense but readable: amount, supporting metrics, short transaction rows, and low-noise status badges.
- Pinned reports, product ticker, and app promotion sit below the overview and should not compete with operational metrics.

### Payments

Payments is a full-height workspace rather than a dashboard card.

- Tabs split Transactions, Settlements, and Refunds.
- Transactions include search, date/time filtering, status filters, merchant/device filters, advanced filter dialog, pagination, and row-level operational detail.
- Reuse `DateAndTimeSelector`, `Tabs`, `Select`, `Checkbox`, `InputGroup`, and `Card` instead of adding screen-local primitives.

### Support

Support is browse-first with chat escalation available from multiple entry points.

- The support home prioritizes product/topic discovery, quick help, videos, and recent tickets.
- Route context can preselect products, topics, FAQ articles, device IDs, entity types, entity states, and ticket references.
- The floating support FAB reads the current path/search params and offers contextual shortcuts, terminal troubleshooting, ticket forms, ticket status, and chat history.
- Full-page support chat and inline panel chat share the same support catalog, diagnostic model, and ticket creation API.

### Pine AI

Pine AI is a merchant analytics assistant and task automation surface.

- The default entry offers direct chat and AI assistants as separate choices.
- Chat uses seeded demo outcomes, streaming-style response delays, feedback, copy actions, follow-up suggestions, and archived history.
- Assistant tasks are schema-driven from `pine_one_agent_consumer_schema.json` and can become scheduled reports.
- Scheduled-task detail views show run history and should read like operational output, not marketing content.

## Design Principles

- Keep interfaces calm, spacious, and task-first.
- Use color sparingly. Primary green should signal action, not decorate every surface.
- Default to soft neutral canvases with white cards and subtle ring-based separation.
- Favor concise, operational copy over marketing copy.
- Keep chat experiences lightweight and inline rather than over-framed.
- Preserve the existing visual language unless a screen is explicitly being redesigned.

## Typography

Typography is defined at the app shell in [app/layout.tsx](/Users/amit/Documents/Pine%20one/Osmosis/osmosis/app/layout.tsx).

- Sans: `Inter`
- Serif: `Sentient`
- Heading utility font: `Geist`
- Mono: `Geist Mono`
- Devanagari: `Anek Devanagari`

Usage guidance:

- Default UI text should use the sans stack.
- Serif is for emphasis or editorial moments, not dense product UI.
- Headings usually use `font-heading` with medium or semibold weight.
- Body copy should stay compact: `text-sm` and `text-base` are the default working sizes.
- Subtext, helper text, card descriptions, field descriptions, and secondary copy should use the default shadcn/Tailwind line height. Prefer `text-sm text-muted-foreground` or `text-xs text-muted-foreground`; use `FieldDescription` when the copy belongs to a form field.
- Do not add `leading-6` or other loose line-height utilities to subtext. Reserve explicit larger leading for long-form body copy or rich text where readability requires it.
- If subtext spacing feels wrong, adjust the container gap or margin (`gap-1`, `gap-2`, `mt-1`) instead of changing line height or using negative margins.

Core type tokens from [app/globals.css](/Users/amit/Documents/Pine%20one/Osmosis/osmosis/app/globals.css):

- `text-xs`: 12px
- `text-sm`: 14px
- `text-base`: 16px
- `text-lg`: 18px
- `text-xl`: 20px
- `text-2xl`: 24px
- `text-3xl`: 30px
- `text-4xl`: 36px

## Color System

The app uses semantic CSS variables rather than hardcoded Tailwind palette names for core surfaces.

Primary tokens:

- `--background`: main app canvas
- `--foreground`: default text
- `--card`: white surface
- `--muted`: soft panel and secondary canvas
- `--border`: low-contrast stroke
- `--input`: input stroke/fill support
- `--primary`: Pine green
- `--secondary`: soft green support tone

Important notes:

- Most page backgrounds use `bg-background` or `bg-muted/35`.
- Cards typically rely on white fill plus `ring-1 ring-foreground/10` instead of heavy borders.
- Support video previews and some AI accents use soft tinted fills rather than saturated blocks.
- Dark mode support exists through the token system; new colors should be added semantically, not inline.

## Radius and Surface Language

The project uses multiple radii, but a few are dominant:

- `rounded-lg`: default button radius
- `rounded-xl`: default card radius
- `rounded-[16px]`: medium custom utility for special read-only or utility containers
- `rounded-[18px]`: common message bubble radius
- `rounded-3xl` or `rounded-[28px]`: prompt input shell and high-pill containers

Current component defaults:

- Buttons in [components/ui/button.tsx](/Users/amit/Documents/Pine%20one/Osmosis/osmosis/components/ui/button.tsx) default to `rounded-lg`
- Cards in [components/ui/card.tsx](/Users/amit/Documents/Pine%20one/Osmosis/osmosis/components/ui/card.tsx) use `rounded-xl`
- Prompt containers in [components/ui/prompt-input.tsx](/Users/amit/Documents/Pine%20one/Osmosis/osmosis/components/ui/prompt-input.tsx) use `rounded-3xl`

Use these rules:

- Do not invent one-off radii unless the screen already depends on one.
- Prefer `rounded-xl` for cards and panels.
- Prefer the existing prompt radius for AI/chat composers.
- Use borderless or ring-based surfaces before adding visible strokes.

## Layout Patterns

The core app shell is a two-column merchant layout:

- Sidebar on the left
- Main content on the right

This pattern is visible in:

- [app/page.tsx](/Users/amit/Documents/Pine%20one/Osmosis/osmosis/app/page.tsx)
- [app/support/page.tsx](/Users/amit/Documents/Pine%20one/Osmosis/osmosis/app/support/page.tsx)
- [app/pine-ai/page.tsx](/Users/amit/Documents/Pine%20one/Osmosis/osmosis/app/pine-ai/page.tsx)

Common shell rules:

- `grid-cols-1 lg:grid-cols-[auto_minmax(0,1fr)]`
- Sidebar remains a stable structural anchor
- Content area uses `min-w-0` consistently to prevent overflow bugs
- Background transitions are subtle and already wired into the shell

Spacing guidance:

- Section spacing often uses `space-y-4`, `space-y-6`, or `space-y-8`
- Outer page padding is intentionally screen-specific
- When adjusting spacing, preserve rhythm within a surface before changing global shell padding

## Component Conventions

### Cards

Cards are the default way to group information. Use [components/ui/card.tsx](/Users/amit/Documents/Pine%20one/Osmosis/osmosis/components/ui/card.tsx) unless a screen intentionally uses a flatter composition.

Pattern:

- Header for title and actions
- Content for lists, metrics, forms, or state content
- Footer only when the surface needs a clear separated action zone

### Buttons

Use existing variants:

- `default` for primary actions
- `outline` for secondary actions
- `ghost` for low-emphasis actions
- `link` for inline navigational affordances

Avoid:

- Creating new button shapes for one screen
- Mixing multiple strong primary CTAs inside one small surface

### Inputs

There are two input patterns:

- Standard form inputs in `components/ui/input.tsx`
- Chat composer pattern in [components/ui/prompt-input.tsx](/Users/amit/Documents/Pine%20one/Osmosis/osmosis/components/ui/prompt-input.tsx)

Use the prompt input only for conversational interfaces.

## Chat Patterns

Both Support chat and Pine AI share the same local chat primitives:

- [components/ui/chat-container.tsx](/Users/amit/Documents/Pine%20one/Osmosis/osmosis/components/ui/chat-container.tsx)
- [components/ui/message.tsx](/Users/amit/Documents/Pine%20one/Osmosis/osmosis/components/ui/message.tsx)
- [components/ui/prompt-input.tsx](/Users/amit/Documents/Pine%20one/Osmosis/osmosis/components/ui/prompt-input.tsx)
- [components/prompt-kit/loader.tsx](/Users/amit/Documents/Pine%20one/Osmosis/osmosis/components/prompt-kit/loader.tsx)

Product-level chat implementations:

- Support chat: [components/support/support-chat-surface.tsx](/Users/amit/Documents/Pine%20one/Osmosis/osmosis/components/support/support-chat-surface.tsx)
- Pine AI: [components/pine-ai/pine-ai-experience.tsx](/Users/amit/Documents/Pine%20one/Osmosis/osmosis/components/pine-ai/pine-ai-experience.tsx)

Chat behavior standards:

- The composer is part of the page, not a floating separate product.
- Follow-up chips should appear only after a response is complete.
- Loaders should appear inline in the message stream.
- Feedback should be lightweight and contextual.
- Read-only history states should clearly disable reply and feedback without blocking copy.

## Support Surface Rules

The support experience is browse-first, not chat-first.

Main patterns:

- Search hero
- Topic grid
- FAQ listing/detail views
- Video previews and library pages
- Right-side chat panel or mobile L1 chat page

Implementation anchors:

- [components/support/support-experience.tsx](/Users/amit/Documents/Pine%20one/Osmosis/osmosis/components/support/support-experience.tsx)
- [components/support/support-videos-library.tsx](/Users/amit/Documents/Pine%20one/Osmosis/osmosis/components/support/support-videos-library.tsx)
- [app/support/chat/page.tsx](/Users/amit/Documents/Pine%20one/Osmosis/osmosis/app/support/chat/page.tsx)
- [app/support/videos/page.tsx](/Users/amit/Documents/Pine%20one/Osmosis/osmosis/app/support/videos/page.tsx)

Design rules for support:

- Keep informational content obvious before escalation flows.
- Topic cards should stay operational and short.
- Video previews should feel lighter than FAQ cards.
- Chat should feel embedded in support, not like a separate app.

## Pine AI Rules

Pine AI is a focused conversational analytics surface.

Implementation anchors:

- [app/pine-ai/page.tsx](/Users/amit/Documents/Pine%20one/Osmosis/osmosis/app/pine-ai/page.tsx)
- [components/pine-ai/pine-ai-experience.tsx](/Users/amit/Documents/Pine%20one/Osmosis/osmosis/components/pine-ai/pine-ai-experience.tsx)

Current behavior:

- Always starts in a fresh new-chat state for a new session
- History rail is closed by default
- Older chats are read-only
- Responses use inline wave loading before completion
- Follow-up prompts are staged into view after response completion

Design rules for Pine AI:

- Default state should feel centered and calm
- The composer is the main CTA
- Suggestions should be concise and insight-led
- Feedback and copy actions should stay visually low-noise

## Motion and Interaction

Motion in this project should be restrained.

Preferred patterns:

- Small opacity and translate transitions
- Staggered reveal for follow-up chips and secondary actions
- Inline state changes over full-screen loading states

Avoid:

- Large scale animations
- Aggressive spring motion for enterprise surfaces
- Unnecessary hover effects on every element

## Figma Workflow

This repo already includes the Figma HTML capture script in [app/layout.tsx](/Users/amit/Documents/Pine%20one/Osmosis/osmosis/app/layout.tsx), which enables fast page capture into Figma.

Recommended workflow:

1. Capture the screen when you need a fast visual baseline in Figma.
2. Rebuild important screens as editable component-based layouts if they need long-term design ownership.
3. Keep code as the source of truth for current shipped UI states.

Use raw capture for:

- Quick sharing
- State snapshots
- Reviewing exact in-code layouts

Use a rebuilt Figma screen for:

- Design system alignment
- Long-lived product design files
- Cleaner editable layouts

## Contributor Rules

- Reuse existing semantic tokens before introducing new colors or spacing values.
- Reuse local UI primitives before building new wrappers.
- Match the shell and surface language of the page you are editing.
- Prefer one strong visual decision per section.
- When changing layout, verify desktop and mobile behavior.
- If a UI change is likely to be sent to Figma, keep the DOM structure and surface hierarchy clean.

## File Map

Useful files when working on design:

- Tokens and theme: [app/globals.css](/Users/amit/Documents/Pine%20one/Osmosis/osmosis/app/globals.css)
- Root app shell: [app/layout.tsx](/Users/amit/Documents/Pine%20one/Osmosis/osmosis/app/layout.tsx)
- Home page: [app/page.tsx](/Users/amit/Documents/Pine%20one/Osmosis/osmosis/app/page.tsx)
- Support page: [app/support/page.tsx](/Users/amit/Documents/Pine%20one/Osmosis/osmosis/app/support/page.tsx)
- Pine AI page: [app/pine-ai/page.tsx](/Users/amit/Documents/Pine%20one/Osmosis/osmosis/app/pine-ai/page.tsx)
- Core button: [components/ui/button.tsx](/Users/amit/Documents/Pine%20one/Osmosis/osmosis/components/ui/button.tsx)
- Core card: [components/ui/card.tsx](/Users/amit/Documents/Pine%20one/Osmosis/osmosis/components/ui/card.tsx)
- Chat primitives: [components/ui/chat-container.tsx](/Users/amit/Documents/Pine%20one/Osmosis/osmosis/components/ui/chat-container.tsx), [components/ui/message.tsx](/Users/amit/Documents/Pine%20one/Osmosis/osmosis/components/ui/message.tsx), [components/ui/prompt-input.tsx](/Users/amit/Documents/Pine%20one/Osmosis/osmosis/components/ui/prompt-input.tsx)

## Open Gaps

This file documents the current system, not a final design system spec. Likely future additions:

- Explicit dark theme guidance
- Data visualization rules
- Responsive spacing matrix
- Motion tokens
- Figma component parity checklist
