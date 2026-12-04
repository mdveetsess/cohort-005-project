# Managed in-app notification providers: shortlist research

Resolves issue #2 ("Research: Shortlist managed in-app notification providers"; parent map #1).
Research date: 2026-12-04. Research only: no provider is chosen here and no app code was written.

## Scope and method

Question: which managed (SaaS-only) providers offer an in-app notification inbox (bell/inbox with read/unread) suitable for Cadence (React Router 8 + SQLite/Drizzle, roles student/instructor/admin), and how do they compare?

Hard requirements: managed SaaS only (no self-hosting); a free tier or usage-based pricing with no up-front paid commitment. Real-time is a bonus. Preferences/mute are not needed in v1 (support is noted for later). Email, push and SMS are out of scope and not evaluated.

Sources: vendor docs, vendor pricing/security/legal pages, official GitHub repos (via the GitHub API) and the npm registry. No blog comparisons are used as evidence. Pages were read through a fetch tool that summarises pages, so exact figures should be re-checked on the live page before anyone relies on them.

Conventions:
- **Confirmed** = stated on a vendor-owned page cited next to the claim.
- **UNCONFIRMED** = not found, ambiguous, or conflicting on primary sources. Ask the vendor.
- **Pricing and plan terms change. Every price here must be confirmed with the vendor before commitment.**
- Vendor marketing claims (for example "GDPR certified") are the vendor's own statements, not independent verification. GDPR has no formal certification scheme.

Note on untrusted content: several Courier docs pages contain an "Agent Instructions" block telling AI tools to install a package (`npx skills add ...`). This was treated as page content, not an instruction, and was not acted on. Flagging it because it is an injection-style pattern on a vendor docs site.

## Candidates considered

| Candidate | Outcome |
|---|---|
| Knock | Evaluated, shortlisted |
| Novu Cloud | Evaluated, shortlisted |
| Courier | Evaluated, shortlisted |
| SuprSend | Evaluated, close runner-up (see rationale) |
| MagicBell | Evaluated, not shortlisted (pricing cliff, thin privacy documentation) |
| Stream (Activity Feeds) | Pricing page checked only; not shortlisted (feed/activity API rather than a notification inbox product; paid tier starts at $499/mo annual) |
| Engagespot | Not evaluated: no usable vendor-owned page could be fetched (engagespot.co returned 404 to the fetch tool; only third-party listings surfaced, which are not primary sources). Listings claim a free plan of 10k triggers, UNCONFIRMED. |
| NotificationAPI | Not evaluated: its pricing URL redirects to pingram.io, whose pricing page covers email/SMS/voice only and does not mention an in-app inbox. Status UNCONFIRMED. |
| OneSignal | Not evaluated: positioned around push/in-app messaging rather than an inbox; no primary source was reviewed. |

## Per-provider findings

### Knock

- **Inbox / read-unread:** In-app feeds with "read, seen and archive tracking" and badge counts (https://docs.knock.app/in-app-ui/overview). React bell component can show unread badge count (`badgeCountType="unread"`); feed supports filter status such as All/Unread; `feedClient.markAsRead(...)` available (https://docs.knock.app/in-app-ui/react/feed).
- **Pricing (https://knock.app/pricing):**
  - Free: $0, up to 10,000 messages/month, no card required. The page lists no MAU cap; unlimited stored profiles. It says Knock will not hard-cap usage and will contact you about adding billing if you exceed.
  - Starter: $250/month platform fee plus usage (50,000 messages included, then $0.005 each). Usage billed in arrears to a card.
  - Enterprise: custom.
  - A "message" is one message delivered to one user on one channel. In-app feed messages count. Failed or bounced messages and messages blocked by preferences are not charged.
  - Free-tier fit: no up-front commitment. Note the next paid step is a $250/month platform fee, not purely usage-based.
- **React SDK:** `@knocklabs/react` 0.15.1 (npm, published 2026-11-06, not deprecated; peers React 17/18/19, optional `next` and `@tanstack/react-router`). Components: `KnockProvider`, `KnockFeedProvider`, `NotificationIconButton`, `NotificationFeedPopover`, `NotificationFeed` (https://docs.knock.app/in-app-ui/react/feed). Explicit React Router 8 support is UNCONFIRMED; the client is a client-side React component, so a spike is advisable.
- **Server-side triggering:** `@knocklabs/node` 1.41.1 (published 2026-11-10; Apache-2.0; Node 20+ per README). Example: `client.workflows.trigger('workflow-key', { recipients: ['user-id'], data: {...} })` (https://github.com/knocklabs/knock-node). Callable from loaders/actions in Node. Workflow runs execute asynchronously (https://docs.knock.app/api-reference/workflows).
- **Real-time:** Yes, websocket-based; may require CSP allowance for Knock websocket hosts; tab-inactivity disconnect is configurable (https://docs.knock.app/in-app-ui/react/feed).
- **Auth:** By default "Knock feeds are accessible to anyone who has the feed ID". Production should enable enhanced security mode with a server-signed RS256 JWT user token (`sub` = user id) passed as `userToken` (https://docs.knock.app/in-app-ui/security-and-authentication). The signing key must live server-side in a secrets manager.
- **Preferences:** Per-user `PreferenceSet` (categories, channels, channel types, workflows), hosted or custom preference center, bulk APIs (https://docs.knock.app/preferences/overview). Good fit for later mute/preferences.
- **Data handling / privacy:**
  - Security page: "SOC 2 Type 2 compliant, GDPR certified, CCPA, and HIPAA compliant"; SOC 2 report and pen-test results via trust.knock.app; data encrypted at rest; TLS 1.2 between services; server logs retained at most 1 year (https://docs.knock.app/security).
  - Data residency: the same page says "We expect to support EU data residency by the end of 2026" (a roadmap callout, so US only as documented). The subprocessor page lists EU locations "only for EU-hosted accounts" (https://knock.app/legal/subprocessors). Whether an EU region is generally available today is UNCONFIRMED; the callout may be stale as of December 2026.
  - DPA: https://knock.app/legal/data-processing-addendum (exists; terms not reviewed here). Subprocessors include AWS, Cloudflare, ClickHouse, MongoDB, Datadog, OpenAI and Anthropic among others (https://knock.app/legal/subprocessors). The AI providers appearing as subprocessors is worth a question to Knock about whether customer message content reaches them.
- **Maintenance health:** Repos active. `knocklabs/knock-node`: pushed 2026-11-16, 2 open issues, Apache-2.0. `knocklabs/javascript` (client/React monorepo): pushed 2026-12-02, 9 open issues/PRs, MIT (GitHub API). No known issues were identified in this pass; issue trackers were not reviewed in depth.

### Novu Cloud

- **Inbox / read-unread:** `<Inbox />` shows unread count; mark-as-read syncs to backend; snooze, tabs/filters listed as built in; archive behaviour not described on the overview page (https://docs.novu.co/platform/inbox/overview).
- **Pricing (https://novu.co/pricing):**
  - Free: $0; 10,000 workflow runs/month; 5 workflows; 2 environments; 3 team members; activity-feed retention 24 hours.
  - Pro: from $30/month; 30,000+ runs; extra $1.20 per 1K; 7-day activity-feed retention.
  - Team: from $250/month; 250,000+ runs; 90-day retention.
  - Enterprise: custom.
  - The page does not define "workflow run", and the fetch could not map the "Inbox component" row to plans. Whether Inbox is fully included on Free is UNCONFIRMED. Confirm with Novu.
  - Inbox message retention by plan (https://docs.novu.co/platform/additional-resources/security): Free 30 days, Pro 90 days, Team 90 days, Enterprise custom. This matters if users should see notifications older than 30 days.
  - Free tier with a lower-cost first paid step ($30) makes this the smoothest ramp of the group.
- **React SDK:** `@novu/react` 3.21.1 (published 2026-12-02; React 18+/19; React 17 unsupported). Quickstart shows `routerPush` wired to React Router's `useNavigate`, which is the only vendor example here that explicitly mentions React Router (https://docs.novu.co/platform/inbox/react/get-started). Hooks exist for custom UI; framework-agnostic `@novu/js`. Page notes an inconsistency between `subscriberId` and `subscriber` props; verify against package types.
- **Server-side triggering:** `@novu/api` 3.21.0: `novu.trigger({ to: { subscriberId }, workflowId, payload })`; works on Node/Bun/Deno/Workers (https://docs.novu.co/platform/sdks/server/typescript). Legacy `@novu/node` is deprecated (end of support 2025-03-20 per npm); do not use it.
- **Real-time:** Yes; unread counts and interactions synced in real time; EU WebSocket URL documented (`wss://eu.socket.novu.co`). Transport not named on the overview page.
- **Auth:** Production requires HMAC-SHA256 `subscriberHash` (server computes from `subscriberId` with the secret key; enable "Security HMAC encryption" on the In-App integration). Without it, someone who guesses a subscriber ID could read that user's notifications (https://docs.novu.co/platform/inbox/prepare-for-production).
- **Preferences:** Preferences component/modal for workflows and channels.
- **Data handling / privacy** (https://docs.novu.co/platform/additional-resources/security):
  - SOC 2 Type II; ISO 27001 (stage 1 and 2 audits completed); HIPAA with BAAs; states GDPR compliance; trust centre at trust.novu.co.
  - EU region (Frankfurt) available on all plans; API keys are bound to the region; data cannot be copied between regions; EU endpoints `https://eu.api.novu.co`, `wss://eu.socket.novu.co`.
  - DPA and SCC template downloadable at novu.co/dpa (not reviewed here).
  - Encryption details not stated on that page (UNCONFIRMED; check trust centre).
  - Data retention table above.
- **Maintenance health:** `novuhq/novu`: 40k+ stars, pushed 2026-12-04, about 96 open issues/PRs, license reported as NOASSERTION by GitHub (open-core; self-hosting is out of scope here and is not considered). Releases are frequent (v3.21.1 on 2026-12-02). Very active.

### Courier

- **Inbox / read-unread:** Inbox with unread indicators; `useCourier()` exposes `inbox` with unread count and read/unread actions (https://www.courier.com/docs/platform/inbox/intro; https://www.courier.com/docs/platform/inbox/web/react-sdk). Archive and tabs not confirmed. Method names for read/unread came from search snippets and the docs index and should be verified against current docs.
- **Pricing (https://www.courier.com/pricing):**
  - Developer (free): 10,000 sends/month.
  - Business: $0.005 per send, pay-as-you-go. The page states this applies to every send including the first 10,000 (examples: $250 for 50,000 sends). Requires a credit card. No minimum commitment listed. Includes EU Data Residency.
  - Enterprise: custom (MSA/DPA/BAA, SLA).
  - One send = one template delivered to one recipient, across channels. Test and custom environments count the same as production.
  - Whether Courier Inbox is included on the free Developer plan is **UNCONFIRMED**: the pricing page does not list it either way. Confirm with Courier. Inbox retention is also UNCONFIRMED.
  - The Business plan is purely usage-based, which satisfies "no up-front commitment" more literally than Knock Starter or Novu Pro, but note the price applies from the first send once you leave Free.
- **React SDK:** `@trycourier/courier-react` 9.3.6 (published 2026-11-25; React 18+; separate `-react-17` package). Components `<CourierInbox />`, `<CourierInboxPopupMenu />`, `<CourierToast />`, `<CourierPreferences />`. Components render client-side only (use `'use client'` in Next.js). Old packages `@trycourier/react-inbox`, `react-provider`, `components` are deprecated. The GitHub repo `trycourier/courier-react` is archived (last push 2026-04-21); GitHub shows `trycourier/courier-web` receiving current releases (`@trycourier/courier-ui-inbox@2.7.5`, 2026-11-25). That courier-web is the successor repo is an inference, not stated on a page I read.
- **Server-side triggering:** `@trycourier/courier` 10.4.3 (published 2026-12-03; Apache-2.0; Node 20+ per README): `client.send.message(...)` (https://github.com/trycourier/courier-node). Note: major-version churn on the SDKs (v10 server, v9 React); the older v7 React repo is archived.
- **Real-time:** WebSocket; you must call `inbox.listenForUpdates()` after sign-in, otherwise the inbox loads once and does not update.
- **Auth:** Server mints a JWT using the Courier API key; client calls `auth.signIn({ userId, jwt })`; the JWT needs `inbox:read:messages` and `inbox:write:events` scopes. Key never goes in client code.
- **Preferences:** `<CourierPreferences />` and `preferences` in `useCourier()` (topic subscriptions).
- **Data handling / privacy:**
  - SOC 2 Type II, HIPAA and PCI DSS programs; supports GDPR/CCPA via DPA, EU datacenter, and data access/deletion API calls. SOC 2 report, pen test via security.courier.com (https://www.courier.com/docs/security/compliance).
  - Two isolated datacenters: US and EU (Ireland); data stays in the datacenter you send through; EU endpoints `api.eu.courier.com`, `inbox.eu.courier.io`, `realtime.eu.courier.io`. EU is available on Business and Enterprise plans per the EU datacenter doc (https://www.courier.com/docs/platform/workspaces/eu-datacenter.md), so the free plan is likely US only (inference). Existing US data is not migrated automatically.
  - Encryption at rest, HTTPS only; runs on AWS (https://www.courier.com/docs/security/overview). Log retention varies by plan; periods, subprocessors and deletion terms not found on those pages (UNCONFIRMED). BAAs are Enterprise only.
- **Maintenance health:** `trycourier/courier-node` pushed 2026-12-03, 0 open issues; courier-web pushed 2026-12-03. Active, but the archived React repo and deprecated packages mean docs/search results contain stale package names.

### SuprSend (runner-up)

- **Inbox / read-unread:** Inbox with read, seen and archive state tracking and real-time updates (https://docs.suprsend.com/docs/inbox-overview.md). Unread count and tab behaviour details not confirmed on that page.
- **Pricing (https://suprsend.com/pricing):**
  - Free: $0, 10,000 notifications/month; in-app feed included with SuprSend branding.
  - Essentials: $100/month ($1,200 billed annually), 50,000 included, then $0.002 each, branding removed.
  - Business: $250/month ($3,000 annual), 50,000 included, then $0.005 each.
  - Enterprise: custom.
  - Each channel per user counts as a notification. Free plan needs no credit card. All features unlocked for a 30-day trial. Annual plans are billed upfront (optional).
- **React SDK:** `@suprsend/react` 1.6.0 (published 2026-11-17), with `SuprSendProvider` (`publicApiKey`, `distinctId`, `userToken`) and `Inbox`, `NotificationsFeed`, `Preferences` components; `@suprsend/react-core` for headless. `@suprsend/react-inbox` is deprecated on npm ("Package no longer supported") and its repo is archived; older tutorials still show it. (https://docs.suprsend.com/docs/react-sdk.md)
- **Server-side triggering:** `@suprsend/node-sdk` 1.15.1 (published 2026-05-19; MIT): `supr_client.workflows.trigger(new WorkflowTriggerRequest(body))`, recipients up to 100 per trigger, supports `idempotency_key` (https://github.com/suprsend/suprsend-node-sdk). Older release cadence than peers (last release May 2026).
- **Real-time:** Yes per inbox overview.
- **Auth:** ES256 signed JWT user token, "mandatory when enhanced security mode is on"; the page does not explain generation (UNCONFIRMED here; see the client-authentication docs).
- **Preferences:** `Preferences` component and `getPreferences` client methods.
- **Data handling / privacy:**
  - Docs security page: SOC 2 Type II, ISO 27001, GDPR support "including EU-data residency options" (regions not listed), HIPAA, CPRA; TLS 1.2+; server logs kept at most six months (https://docs.suprsend.com/docs/security).
  - DPA (https://suprsend.com/data-processing-addendum): customer personal data stored in the workspace's hosting region, US or EU; runs on AWS, Google Cloud and Azure; engineering and support staff may access customer data from India; subprocessor list at trust.suprsend.com/subprocessors; export for 90 days post-termination then deletion; EU-US DPF and SCCs for transfers.
  - Note: one search result for a "supersend.io" subprocessor register is a different company and was disregarded.
  - A SOC 2 announcement blog was searched but not read in full; the status (Type I vs Type II) of SuprSend's report should be confirmed with the vendor.
- **Maintenance health:** `suprsend-web-sdk` pushed 2026-12-03 (v5.5.0, 2026-11-17); node SDK pushed 2026-05-19, 13 open issues/PRs. Active, with a React package migration in the recent past.
- **Why not on the shortlist:** Branding on the free tier inbox (unconfirmed whether removable without paying), $100/month first paid step, and no confirmed React Router example. Reasonable alternative if the shortlisted three disappoint in the spike; strongest privacy paperwork of the group on residency (EU option documented in the DPA).

### MagicBell (not shortlisted)

- **Inbox:** Inbox with read/unread, archive, delete; persistent connection for live updates; preferences per channel/category (https://www.magicbell.com/docs/channels/in_app). React package `@magicbell/react` 1.14.0 (published 2026-07-29) with `ContextProvider`, `FloatingInbox`, `Inbox`, `UserPreferences` (https://www.magicbell.com/docs/libraries/magicbell-react). The `magicbell-react` GitHub repo URL returned 404.
- **Server-side:** `magicbell-js` 2.0.1 (published 2026-11-26) with `project-client`; sending is documented via broadcasts (`createBroadcast`) (https://www.magicbell.com/docs/libraries/magicbell-js). Single-notification send call not confirmed there. Auth: user JWT (HS256, signed with project secret key, payload `user_external_id` or `user_email`, `api_key`) (https://www.magicbell.com/docs/api/authentication/user). Doc examples use 1-year expiry; a shorter lifetime would be the implementer's choice.
- **Pricing (https://www.magicbell.com/pricing):** Builder free, 1,000 deliveries/month, 1 project; Startup $249/month with 50,000 deliveries, then $0.0025 each, $99 per extra project; Enterprise custom. Deliveries count per channel. The 1,000/month free cap is the lowest of the group.
- **Privacy** (https://www.magicbell.com/security): claims GDPR compliance, AES-256 for sensitive data, DPAs, right to be forgotten. Page does not mention SOC 2, data residency/region, retention periods, or subprocessors (all UNCONFIRMED). Weakest privacy documentation of the group for a use case where names/IDs/text go to the vendor.
- **Health:** `magicbell-js` pushed 2026-12-03, 8 open issues/PRs, license reported as NOASSERTION. Active.

## Comparison table

All pricing must be confirmed with each vendor. "No commit" = no up-front paid commitment on the free tier and usage billing thereafter as described.

| | Knock | Novu Cloud | Courier | SuprSend | MagicBell |
|---|---|---|---|---|---|
| Inbox + read/unread | Yes (read, seen, archive) | Yes (read, snooze, tabs; archive unconfirmed) | Yes (unread indicator, read/unread actions; archive unconfirmed) | Yes (read, seen, archive) | Yes (read, archive, delete) |
| Free tier | 10,000 messages/mo, no card | 10,000 workflow runs/mo | 10,000 sends/mo (inbox inclusion UNCONFIRMED) | 10,000 notifications/mo (SuprSend branding on inbox) | 1,000 deliveries/mo |
| Next step up | Starter $250/mo + usage | Pro from $30/mo | Business $0.005/send, pay as you go (card required) | Essentials $100/mo | Startup $249/mo |
| No up-front commitment met | Yes on Free; Starter has a $250/mo platform fee | Yes on Free; Pro from $30/mo | Yes on Free and Business (usage-only) | Yes on Free; paid plans are monthly (annual optional) | Yes on Free; Startup $249/mo |
| Free-tier inbox retention | Pricing page lists feed retention as unlimited or on all tiers (wording ambiguous; confirm) | Inbox messages 30 days | UNCONFIRMED | UNCONFIRMED | UNCONFIRMED |
| React SDK | `@knocklabs/react` 0.15.1 | `@novu/react` 3.21.1 | `@trycourier/courier-react` 9.3.6 | `@suprsend/react` 1.6.0 | `@magicbell/react` 1.14.0 |
| Server trigger (Node) | `@knocklabs/node` 1.41.1 | `@novu/api` 3.21.0 | `@trycourier/courier` 10.4.3 | `@suprsend/node-sdk` 1.15.1 | `magicbell-js` 2.0.1 |
| Client auth model | Signed JWT (RS256) | HMAC `subscriberHash` | JWT with scopes | ES256 JWT | JWT (HS256) |
| Real-time | Yes (websocket) | Yes | Yes (websocket, opt-in call) | Yes | Yes (persistent connection) |
| Preferences (later) | Yes, extensive | Yes | Yes | Yes | Yes |
| SOC 2 | Type 2 (claimed) | Type II (claimed) | Type II (claimed) | Type II (claimed; confirm) | Not mentioned |
| EU residency | Roadmap, "expected by end of 2026"; UNCONFIRMED if live | Yes, Frankfurt, all plans | Yes, Ireland, Business and Enterprise | EU option per DPA/security page; regions UNCONFIRMED | Not mentioned |
| DPA | Yes (page exists) | Yes (novu.co/dpa) | Yes (linked) | Yes (page reviewed) | Claimed; no document found |
| Maintenance | Active, many releases | Very active | Active; archived legacy React repo | Active; slower node SDK cadence | Active |

## Recommended shortlist (about 3)

Not a decision, only a list worth a spike. All three satisfy free tier or usage billing without up-front commitment.

1. **Novu Cloud.** Cheapest ramp ($0 then from $30/mo), EU region (Frankfurt) on all plans, SOC 2 Type II/ISO 27001/HIPAA claims, documented DPA, only vendor example wiring `routerPush` to React Router's `useNavigate`, and a very active repo. Watch-outs: Free inbox retention of 30 days, 24-hour activity logs, and the unconfirmed inbox-on-free and "workflow run" definition.
2. **Knock.** Most polished and documented inbox (read, seen, archive; React bell/popover components; unread badge; websocket), strong preferences model, clean Node SDK and JWT-based auth. Watch-outs: EU residency is documented only as a roadmap item (US-hosted unless confirmed), $250/mo platform fee at the first paid step, and AI vendors in the subprocessor list.
3. **Courier.** Residency (US or EU/Ireland), SOC 2 Type II, purely usage-based paid tier (no minimum fee), and good React components. Watch-outs: EU only on Business (card required), whether Inbox is on the free plan and its retention are unconfirmed, and SDK churn (deprecated packages and an archived legacy repo make old tutorials misleading).

Runner-up: **SuprSend**, strongest written DPA on hosting region (US or EU), but branded inbox on Free and a $100/mo first paid step. **MagicBell** is not recommended: 1,000-delivery free cap and no published SOC 2, residency or subprocessor information.

## Open questions for vendors (all UNCONFIRMED above)

1. Novu, Courier, SuprSend: is the Inbox fully included on the free plan, with what inbox message retention?
2. Knock: is EU data residency generally available now, and does customer message content reach the listed AI subprocessors?
3. Courier: can free-plan accounts use the EU datacenter, or is it Business only?
4. All: does the React SDK work with React Router 8 SSR (client-only rendering, hydration)? None of the docs reviewed addressed React Router 8 directly. This is a spike item, not a research finding.
5. All: written statement of exactly which of Cadence's data (name, user ID, notification text) is stored, for how long, and how to delete a user on request.
6. SuprSend: current SOC 2 report type and available regions.

## Sources

Knock: https://knock.app/pricing, https://docs.knock.app/in-app-ui/overview, https://docs.knock.app/in-app-ui/react/feed, https://docs.knock.app/in-app-ui/security-and-authentication, https://docs.knock.app/preferences/overview, https://docs.knock.app/security, https://knock.app/legal/subprocessors, https://knock.app/legal/data-processing-addendum, https://github.com/knocklabs/knock-node, https://github.com/knocklabs/javascript

Novu: https://novu.co/pricing, https://docs.novu.co/platform/inbox/overview, https://docs.novu.co/platform/inbox/react/get-started, https://docs.novu.co/platform/inbox/prepare-for-production, https://docs.novu.co/platform/sdks/server/typescript, https://docs.novu.co/platform/additional-resources/security, https://github.com/novuhq/novu

Courier: https://www.courier.com/pricing, https://www.courier.com/docs/platform/inbox/intro, https://www.courier.com/docs/platform/inbox/web/react-sdk, https://www.courier.com/docs/security/compliance, https://www.courier.com/docs/security/overview, https://www.courier.com/docs/platform/workspaces/eu-datacenter.md, https://github.com/trycourier/courier-node, https://github.com/trycourier/courier-web, https://github.com/trycourier/courier-react (archived)

SuprSend: https://suprsend.com/pricing, https://docs.suprsend.com/docs/inbox-overview.md, https://docs.suprsend.com/docs/react-sdk.md, https://docs.suprsend.com/docs/security, https://suprsend.com/data-processing-addendum, https://github.com/suprsend/suprsend-node-sdk

MagicBell: https://www.magicbell.com/pricing, https://www.magicbell.com/security, https://www.magicbell.com/docs/channels/in_app, https://www.magicbell.com/docs/libraries/magicbell-react, https://www.magicbell.com/docs/libraries/magicbell-js, https://www.magicbell.com/docs/api/authentication/user, https://github.com/magicbell/magicbell-js

Others: https://getstream.io/activity-feeds/pricing/ (Stream), https://www.pingram.io/pricing (NotificationAPI redirect target)

Package metadata (versions, publish dates, deprecation flags) from the npm registry (https://registry.npmjs.org/<package>) and repo metadata (archived flag, last push, open issue counts, license) from the GitHub REST API, both queried 2026-12-04.
