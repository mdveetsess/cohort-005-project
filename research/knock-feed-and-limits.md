# Knock feed, template and retention limits: research

Resolves issue #9 ("Research: Knock feed, template and retention limits"; parent map #1).
Research date: 2026-12-04. Research only: no code written, no Knock API calls made, no keys or `.env` read. Knock is already chosen; this is not a provider decision.

## Method and conventions

Sources are Knock's public docs (`docs.knock.app`, fetched as the `.md` versions of doc pages) and `knock.app/pricing`. One item (list-endpoint `status`/`archived` values) is corroborated only by Knock's own public SDK source (`knocklabs/javascript`), because the list endpoint reference page does not list the values; this is flagged where used. Pages were read through a fetch tool that summarises pages, so exact figures and wording should be re-checked on the live page before anyone relies on them.

- **Confirmed** = stated on a Knock-owned page cited next to the claim.
- **UNCONFIRMED** = not found, ambiguous, or the page explicitly leaves it open. Ask Knock (support@knock.app is the contact given on the plans page) or test in the Development environment.
- Pricing and plan terms change. Confirm with Knock before commitment.

## 1. Feed item shape and the server-side feed API

Confirmed:

- Feeds are "a specialized form of messages that are designed purely for in-app rendering". The feed returns a list of FeedItems, each pointing to a delivered message. Endpoints: `GET /v1/users/{user_id}/feeds/{id}` (list items; `id` is the channel id) and `GET /v1/users/{user_id}/feeds/{id}/settings`. Source: https://docs.knock.app/api-reference/users/feeds/.md and https://docs.knock.app/api-reference/users/feeds/list_items.md
- Response top-level keys: `entries`, `meta`, `page_info`, `vars`. `meta` (`FeedMetadata`) has `total_count`, `unread_count`, `unseen_count`. `page_info` has `after`, `before`, `page_size`. Source: list_items page above.
- FeedItem fields in the API reference example: `__typename`, `id`, `inserted_at`, `updated_at`, `activities`, `actors` (array of users), `blocks` (each with `content`, `name`, `rendered`, `type`), `data` (object), `source` (`categories`, `key`, `version_id`), `tenant`, `total_activities`, `total_actors`. Source: list_items page above.
- Block shape: all four of `content`, `name`, `rendered` (HTML) and `type` are strings; the example uses name `body`, type `markdown`. Source: https://docs.knock.app/api-reference/messages/schemas/message_in_app_feed_content_block.md
- Status timestamps on a FeedItem (from Knock's SDK source, not a docs page): `read_at`, `seen_at`, `interacted_at`, `link_clicked_at`, `archived_at` (each `string | null`), plus `inserted_at`. Source: https://github.com/knocklabs/javascript (`packages/client/src/clients/feed/interfaces.ts`). The message-status docs independently name `seen_at`, `read_at`, `interacted_at`, `archived_at` and `link_clicked_at`: https://docs.knock.app/send-notifications/message-statuses.md
- The workflow trigger `data` is available to the template under `data` and surfaces on the item: "Custom properties ... are sent as the data payload in the workflow trigger" (https://docs.knock.app/in-app-ui/feeds/overview.md); "Data from the workflow run scope passes through to each feed item's `data`" (https://docs.knock.app/in-app-ui/api-overview.md).
- The actor passed on the trigger is linked to the feed message ("Links the actor to any in-app feed messages"). Source: https://docs.knock.app/send-notifications/triggering-workflows/api.md
- `mode` query parameter: `compact` or `rich`, default `rich`. Compact removes `activities` and `total_activities`, strips nested arrays/objects from `data`, and limits `actors` to at most one. Source: list_items page. `exclude` can drop fields (up to 3 levels deep).
- Feed items are immutable once generated: "its content and other metadata can't be changed once Knock generates it". To replace one, archive it and trigger the workflow again. Source: https://docs.knock.app/in-app-ui/feeds/overview.md
- If the user is not yet identified in Knock, an empty feed is returned. Source: list_items page.
- Server-side feed reads and auth, in the docs: the list_items page says only "When making this call from a client-side environment, use your publishable key along with a user token" and gives no server-side auth text. The authentication page says API calls take "your API key ... as a Bearer token using the `Authorization` header" (https://docs.knock.app/api-reference/overview/authentication.md). The rate-limit page scopes limits "with a public or private API key" by environment, and with a signed user token by environment and user (https://docs.knock.app/api-reference/overview/rate-limits.md). Security page: secret key for the backend, public key for the client; with enhanced security the public key also needs a signed (RS256, `sub` claim) user token (https://docs.knock.app/in-app-ui/security-and-authentication.md).

UNCONFIRMED:

- That the secret key may call the feed list endpoint. No docs page says so explicitly. (Issue #8 records that this was verified live in Development; that is project evidence, not Knock documentation.)
- Whether `FeedItem.id` equals the message id used by the message-status endpoints (`/v1/messages/{message_id}/...`). The concepts page does not address it (https://docs.knock.app/concepts/messages.md). Needs a test in Development.
- Whether `actor.name` exists. The template `actor` variable is "a serialized `Recipient`" with only custom properties beyond the standard ones (https://docs.knock.app/template-editor/variables.md). The map decision is that Knock gets the user id only, so there is no name on the recipient record; the actor display name should therefore travel in the trigger `data` (for example a `data` key), not rely on `actor.name`. How an actor id with no identified user behaves is unconfirmed.

## 2. Read, seen, archived, unread count, All/Unread

Confirmed:

- Engagement statuses are seen, read, interacted and archived, and "mutually inclusive": a message can have zero, one or several. Source: https://docs.knock.app/send-notifications/message-statuses.md
  - **seen** (`seen_at`): "retrieved for display in the recipient's in-app feed at least once"; Knock "only implicitly manages this status for the in-app feed channel".
  - **read** (`read_at`): "opened and read by the recipient at least once"; implicit for in-app only when using the React feed provider SDK.
  - **interacted** (`interacted_at`): for in-app, the recipient explicitly clicked the notification cell.
  - **archived** (`archived_at`): archived by the recipient.
- Seen vs read: seen "doesn't indicate the recipient has explicitly interacted with the message itself" (same page). Feeds guide: seen means the feed rendered it; read means the user clicked the item or used "mark all as read"; "By default, the badge counts `unseen` messages. Opening the feed marks them `seen` and resets the count." Source: https://docs.knock.app/integrations/in-app/feeds.md
- If you build your own feed UI with a Knock SDK you must manage read yourself: "manually marking messages as read" (and open tracking is implicit only with `KnockFeedProvider`). Source: https://docs.knock.app/send-notifications/tracking.md. So explicit read with viewing not marking read is supported; the app decides when to call the read endpoint.
- Message status endpoints (rate limit tier 2 unless noted):
  - `PUT /v1/messages/{message_id}/read`: marks read (https://docs.knock.app/api-reference/messages/mark_as_read.md)
  - `DELETE /v1/messages/{message_id}/read`: marks unread, "reverses the `read` state" (https://docs.knock.app/api-reference/messages/mark_as_unread.md; the example shows `read_at: null`, but the page does not state it in words)
  - `PUT /v1/messages/{message_id}/seen`: seen (https://docs.knock.app/api-reference/messages/mark_as_seen.md)
  - `PUT /v1/messages/{message_id}/archived`: archive (https://docs.knock.app/api-reference/messages/archive.md)
  - `POST /v1/messages/batch/read` with `message_ids` array, tier 3, no maximum stated (https://docs.knock.app/api-reference/messages/batch/mark_as_read.md and https://docs.knock.app/api-reference/messages/batch/schemas/batch_messages_status_request.md)
- Unread count: `meta.unread_count` (also `unseen_count`, `total_count`) is returned by the feed list endpoint (list_items page). "Feeds provide read, unread, and seen counts for badges" (https://docs.knock.app/in-app-ui/feeds-vs-guides.md).
- Filtering by status: feeds "can be filtered by status (unread, read, seen, archived)" (feeds-vs-guides page). The list_items reference lists a `status` query parameter but gives no values; the SDK source types it as `"unread" | "read" | "unseen" | "seen" | "all"` and `archived` as `"include" | "exclude" | "only"` defaulting to `exclude` (https://github.com/knocklabs/javascript, `interfaces.ts`). Docs state archived messages are excluded by default (https://docs.knock.app/in-app-ui/api-overview.md) and `archived: only` retrieves them (https://docs.knock.app/integrations/in-app/feeds.md).
- Filters "apply to all feed results, including real-time updates and badge counts" (https://docs.knock.app/in-app-ui/feeds/filtering-in-app-feeds.md). Other filters: `source` (single workflow key only; multiple not supported), `tenant`/`has_tenant`, `trigger_data` (AND logic, top-level keys, exact match including type).

UNCONFIRMED:

- Whether a server-side `GET` of the feed list marks items seen. The docs define seen as "retrieved for display in the in-app feed" and say Knock implicitly manages it for in-app, without saying whether an API list call counts. Cadence does not depend on seen (it uses read), but the sidebar pill must use unread, not unseen. Test in Development.
- Whether `meta.unread_count` stays the full unread total when the list is filtered with `status=unread`/`read`/`all`. The filtering page says filters apply to badge counts but only discusses tenant/source/trigger_data. Safest plan: confirm in Development; if counts follow the status filter, fetch the sidebar count with `status=all` (or no status) and `page_size` small, and read `meta.unread_count`.
- A single per-user "mark all as read" server endpoint. The JS `FeedClient.markAllAsRead` exists and is "deferred" (https://docs.knock.app/in-app-ui/javascript/sdk/feed-client.md), but it is a client SDK method. Server-side options found: the batch read endpoint with message ids (no max stated) or the channel bulk update (`POST /v1/channels/{channel_id}/messages/bulk/{action}`, filterable by `recipient_ids`, only `archive`/`unarchive` given as example actions; https://docs.knock.app/api-reference/channels/bulk/update_message_status.md). Not needed for the Inbox page as chosen unless a "mark all read" control is added.

## 3. Pagination and grouping by day

Confirmed:

- Items are returned "in reverse chronological order" and cannot be pinned or reordered (https://docs.knock.app/in-app-ui/feeds/overview.md).
- Cursor pagination: `after` and `before` cursors, `page_size` (default 50, no maximum stated), `page_info` with `after`, `before`, `page_size`. Date filters `inserted_at.gt/.gte/.lt/.lte` are also available. Source: list_items page.
- Every item carries `inserted_at`, so grouping by day is done in the app from the timestamps (the API does no grouping). Timezone of the day boundary is an app decision; the API gives the raw timestamp (format not shown beyond the example).

UNCONFIRMED:

- Maximum `page_size`. Not stated.
- Whether the `status=unread` tab paginates with the same cursors (expected, same endpoint, but not stated in words).

## 4. Templates and deep links

Confirmed:

- The in-app feed template has three attributes: `markdown_body` (required), `action_url` ("The URL to navigate to when the in-app feed is tapped"; may be omitted for multi-action templates), and `action_buttons` (each with `action` and `label`). Source: https://docs.knock.app/mapi-reference/templates/schemas/in_app_feed_template.md
- Three variants: Standard (content with an optional action URL), Single-action (one primary button), Multi-action (primary and secondary buttons). The action URL is enabled by toggling "include click action" on the template; it can be static or dynamic using a Liquid variable. Source: https://docs.knock.app/integrations/in-app/feeds.md
- Template variables available: `data` (the complete trigger data), `recipient`, `actor` (may be null), `tenant`, `vars`, plus others. Source: https://docs.knock.app/template-editor/variables.md. So an app route such as `/instructor/{courseId}/students` can be built from `data` keys (for example ids) in a Liquid action URL, or the app can ignore the action URL and build the link itself from `data` ids at render time (the app reads the feed server-side, so it controls rendering).
- Action URLs are not wrapped as trackable links: with Knock link tracking on, a link in the body issues `link_clicked`, "Action URLs aren't wrapped in a trackable link" (feeds page above). Link tracking defaults to OFF on a new channel (https://docs.knock.app/send-notifications/tracking.md).
- Trigger limits: `data` payload max 10MB; up to 1000 recipients per trigger; strings over 1024 bytes are truncated in logs only; idempotency key honoured for 24 hours; no bulk-trigger endpoint. Source: https://docs.knock.app/send-notifications/triggering-workflows/api.md. Trigger endpoint `POST /v1/workflows/{key}/trigger` is rate limit tier 5 and runs asynchronously (https://docs.knock.app/api-reference/workflows/trigger.md).
- Rate limit tiers are 1, 5, 60, 200 and 1,000 requests per second; the page's tier-to-figure mapping was garbled in the fetch, so the per-tier mapping is unconfirmed. Per-endpoint tiers above: feed list 2, status updates 2, batch read 3, trigger 5. Limits are scoped per environment (and per user when a signed user token is used). Over the limit returns `429`. Source: https://docs.knock.app/api-reference/overview/rate-limits.md

UNCONFIRMED:

- Template size, number-of-templates, number-of-workflows and body-length limits. No docs page found states any (searched the templates, variables, feeds and trigger pages; a dedicated limits page returned 404). Treat as no stated limit and ask Knock if it matters; six short templates are very unlikely to be near any limit.
- The exact field or block name under which `action_url` appears in the returned `blocks` of a feed item. The template schema defines `action_url`, but the list_items example and block schema pages do not name it. Test in Development, or build the link from `data` ids.
- Whether `data` keys with nested objects survive in `rich` mode vs `compact` for our payload (confirmed in docs only that compact strips nested arrays/objects). Use `rich` (the default) or keep payload keys flat.

## 5. Retention (Free plan)

Confirmed:

- Plan-based retention: Enterprise 90 days; "All other plans" 30 days. It covers message logs (message contents, events, delivery logs, activities), audit logs, webhook delivery logs, source event logs and workflow run logs. API logs are 30 days on every plan. Custom retention is not supported. Source: https://docs.knock.app/manage-your-account/data-retention.md
- The docs page does not name the Free plan, but the pricing page lists Free log retention as "30-day retention" (vs 90-day Enterprise) and shows Feed retention as "Unlimited" and feeds per recipient "Unlimited" on Free. Source: https://knock.app/pricing
- In-app feed items: "In-app feed notifications are available indefinitely." After message log data expires you can still fetch the `FeedItem` via the feed endpoint and still update status via the message status endpoints (the message just cannot be viewed in the Dashboard). Source: data-retention page above. The channel bulk update page adds: "For in-app channels, messages can be updated indefinitely" (bulk update page above).
- Free plan, from the pricing page: $0/month, no credit card, up to 10,000 messages sent per month, unlimited team members, unlimited isolated environments, Feed API included. No hard cap on messages: Knock contacts you about a billing method if you exceed. Starter is $250/month plus usage (50,000 messages then $0.005 each), 30-day log retention. Source: https://knock.app/pricing

UNCONFIRMED:

- Whether the "available indefinitely" statement means a user's feed shows items older than 30 days on the Free plan. The data-retention page says feed notifications remain available and fetchable but does not spell out per-plan feed item expiry or that users see old items in their feed; the pricing page's "Unlimited" feed retention supports it. Confirm with Knock support.
- What counts as a "message" for the 10,000 monthly allowance (assumed one per recipient per in-app step; not defined on the pages read). This matters for "new course published", which fans out to every active learner of the instructor. Confirm with Knock. The billing docs page returned 404.
- Whether the Free plan's retention text on the pricing page could change; it is marketing copy and should be re-checked before launch (map already lists the retention window in the pre-launch checklist).

## 6. What this means for the catalogue and the Inbox page

Nothing found forces a change to the six Notification types, the "full Inbox page" decision, or All/Unread tabs. Items to carry into the spec:

1. **Explicit read, view does not mark read: supported.** Knock does not mark read for a custom feed unless the app calls it. The app calls `PUT /v1/messages/{message_id}/read` (and `DELETE` for unread). Seen is a separate status and is not the Inbox's read state; do not use `unseen_count` for the sidebar pill.
2. **Unread count pill: supported** via `meta.unread_count` on the feed list response. Verify in Development that it stays the true unread total (not affected by an `unread`/`read` list filter and not by archived items), and whether it needs its own small request (`page_size` small) per page load.
3. **All/Unread tabs: supported** via the `status` filter (values are from SDK source, not a docs page: confirm `unread` and `all` against the live API reference). `archived` defaults to exclude, so nothing archived appears. Cadence has no archive UI in v1.
4. **Pagination: supported.** Cursor (`after`) plus `page_size` (default 50, no stated max). The Inbox page needs "load more" or paging by cursor; fine for a server loader.
5. **Group by day:** done in the app from `inserted_at`; decide the timezone rule (server vs user timezone) in the spec.
6. **Deep links:** two options: `action_url` Liquid variable in the template, or (recommended for least coupling) carry only ids in `data` and have the app build the route when rendering. Either works with the privacy decision (ids, course title, actor display name only). Put the actor display name in `data`, not on the Knock user record. Notifications cannot be edited after generation, so a copy or link change affects only newly created items. Old items keep their old `data` and `action_url`; build links from ids in the app if you want route changes to apply retroactively.
7. **Retention (Free):** logs are 30 days; feed items are documented as available indefinitely and still updatable. No change to the Inbox is forced, but this rests on a single docs statement plus the pricing page and should be confirmed with Knock (support@knock.app per the plans page).
8. **Volume risk:** the 10,000/month Free allowance and unclear "message" definition matter most for the new-course-published fan-out. No hard cap, but exceeding it leads to billing contact; first paid step is $250/month.
9. **Test in Development before spec is final (cheap, resolves most UNCONFIRMED items):** FeedItem `id` vs message id; where `action_url` appears in `blocks`; whether a server list call changes `seen_at`; `unread_count` under filters; secret-key access to the feed list (issue #8 says this already worked live); actor id with no profile.
