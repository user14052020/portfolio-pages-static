# maharram.ru GitHub Pages mirror

This folder is a static mirror of the current `https://maharram.ru/` frontend for GitHub Pages.

Included:

- live Next.js HTML for `/` and `/projects/{slug}/`;
- downloaded `_next` CSS/JS/font assets;
- downloaded `/media/uploads/...` project images and videos;
- static API shims under `api/v1/`;
- editable data copies under `data/`;
- `CNAME`, `.nojekyll`, `robots.txt`, `sitemap.xml`.

To refresh the mirror from the live site:

```powershell
python C:\dev\self\portfolio\pages-static\sync-live-mirror.py
```

Upload the contents of this folder to the repository root for GitHub Pages.

## Dental CRM Showcase

The home-page dental project uses `project-previews/dental-crm.js`, a native Web Component with isolated styles, local fonts and fictional sample data. It has no iframe, database calls or external runtime dependencies. The project description and demo URL still come from the existing project data.

The five scenes support automatic playback, manual navigation, order details and local filtering. Playback pauses when the component is outside the viewport or the document is hidden. Reduced-motion users get manual playback by default.

Canonical source assets are in `apps/frontend/public/project-previews/` in the parent portfolio source checkout; the React integration is in `apps/frontend/src/widgets/home-showcase/ui/DentalCrmPreview.tsx`. Keep these assets and this folder's `project-previews/` copy in sync when editing. No local application build is required to edit the preview.

The home-page HTML and its versioned Next.js page chunk contain the matching component mount. Other projects keep their existing gallery. Do not replace these artifacts with an older mirror.

Run the offline integrity checks with Node.js:

```powershell
node scripts/check-dental-preview.cjs
```

## Project Order And Primasoft Updater

The software carousel starts with Calls, Robot, HorecaVent, Primasoft Updater,
and Dental CRM, followed by the remaining stores in their existing order.
The updater intentionally belongs to this carousel (`project_type: web`) to
keep the requested position; its visible subtitle remains `1С` / `1C`.
The trading project's title is now `РОБОТ` / `ROBOT`; its slug is unchanged.
Initial server markup, Flight data, JSON catalogs and individual API records
must use the same project order. The hero skills include C++ immediately after C#.

The new `primasoft-updater` project uses `updater-1c-preview` and four animated
stages based on the client project's source and documentation: preflight
checks, selecting the next release, a database backup, and the background
C# agent's batch update. Inactive support and failed-backup scenarios stop
before any configuration change. Versions and files are illustrative; the
preview does not access a database, download a release or launch 1C.

Keep `updater-1c.js`, `updater-1c.css`, `updater-host.css` and the
`Updater1cPreview.tsx` wrapper synchronized with the canonical frontend.
The description and client website link stay above the diagram. Keyboard,
hover and tap selection, replay, reduced motion and offscreen playback
suspension follow the existing preview pattern. No application build is needed.

```powershell
node scripts/check-updater-preview.cjs
```

## Calls / LLM Showcase

All animated project previews share `project-previews/preview-styles.js`.
Shadow-root stylesheets are retained across renders. An inline paint gate keeps
content hidden and unfocusable until every required stylesheet has loaded, with
a bounded loading placeholder and an explicit retry state on network errors.
The loading placeholder uses JS-driven Web Animations for its spinner, dots,
indeterminate progress sweep and skeleton highlights. Animations stop on load,
error, unmount or backgrounding, and respect reduced-motion preferences.
This prevents unstyled, oversized SVG icons on cold loads and project changes.
Animation clocks start only after the styled content is visible.
Keep the shared helper synchronized with the canonical source assets.

Each animated preview starts with its collapsed project description and existing
demo or website link, above the diagrams and animated scenes. The Calls / LLM
preview has the same top description disclosure, without an invented demo link.

```powershell
node scripts/check-preview-styles.cjs
```

The `calls` home-page project uses `project-previews/calls-llm.js`. The animated flow follows the existing project diagram: telephony, LLM speech analysis, API transfer and an Arbis customer profile. Six analysis fields appear progressively before the new call is saved in the sample card. Three fictional conversations, stage selection, history, pause and replay are available locally without network calls or persistent writes.

The source assets and React wrapper follow the same locations as the dental preview, named `calls-*` and `CallsLlmPreview.tsx`. The project description and Python/PHP stack are unchanged. Existing galleries and the dental preview are preserved.

```powershell
node scripts/check-calls-preview.cjs
```

## Work Schedule / CRM Showcase

The `work-schedule-crm` project uses the native `shifts-crm-preview` component. It recreates six screenshot views: crew schedule, employee directory, site search, vacations, yearly archive and activity log. Tabs, crew selection, filtering, personal employee access, sample leave and CSV exports work with fictional local data. Playback pauses offscreen, in hidden tabs and for reduced-motion preferences.

The demo link is `https://shifts.maharram.ru/`. Source assets are in `apps/frontend/public/project-previews/shifts-*` with `ShiftsCrmPreview.tsx` as the React wrapper. Existing project galleries are retained on the project detail page. No application build is required for this static update.

```powershell
node scripts/check-shifts-preview.cjs
```

## Eicom / Radio Components Showcase

The `radio-components` project uses `eicom-shop-preview`. Nine connected feature tabs select animated explanations on hover, focus or tap: product 360, reward points, delivery, partner APIs, query optimization, bug fixes, CRM synchronization, an AI assistant and the customer account. Playback loops the selected feature and pauses offscreen or in a hidden document; reduced-motion users get completed diagrams and manual playback.

The 360 viewer uses 24 distinct photographs from `https://eicom.ru/product/D2D-1000/`, stored locally in `project-previews/eicom-assets/spin-d2d-1000/`. It supports automatic rotation, pointer dragging, an angle slider and step controls. No external viewer, iframe or runtime request is required. The assistant demonstrates product selection, specification questions, checkout guidance and order status with fictional local conversations. No AI call or order submission takes place.

The previous whole-site page tour is replaced with focused improvement diagrams, following the TM Electronics showcase. The account is one compact preview of orders, reward points, promo codes and BOM matching, not a separate navigation system. Keep `eicom-shop.js`, `eicom-shop.css`, `eicom-improvements.js` and `eicom-improvements.css` synchronized with `apps/frontend/public/project-previews/`. No application build is required.

```powershell
node scripts/check-eicom-preview.cjs
```

## Payments / 1C Showcase

The `buh-payments-auto` home-page project uses `payments-1c-preview` instead of
the screenshot gallery. Four connected task blocks reveal matching rules,
batch document autofill, processing statuses, and the log with duplicate-edit
protection. Hover, focus, tap, keyboard navigation and playback controls work
locally. Initial playback tours the tasks; manual selection loops one task.

The sample rule matcher drives every scene consistently. Three fictional
payments match saved rules, one is skipped with a reason, and an already
processed document remains unchanged. Sample selection and status filters are
interactive. No real bank, database, API or financial transaction is involved.
Original project descriptions and four screenshots remain in the project data
and the standalone detail page.

Keep `payments-1c.js`, `payments-1c.css`, `payments-host.css` and the
`Payments1cPreview.tsx` React wrapper synchronized with the canonical frontend.
The shared stylesheet paint gate prevents unstyled content, and playback stops
offscreen or in hidden documents. Reduced motion defaults to completed scenes
with manual navigation. No local application build is required.

```powershell
node scripts/check-payments-preview.cjs
```

## Receipts / 1C Showcase

The `buh-self-employed-receipt` home-page project uses `receipts-1c-preview`
instead of the screenshot gallery. Four connected blocks demonstrate source
settings, a background task, attachment to a payment register, and the result
log. The scenes are based on the project description and its two screenshots:
receipt folder or log file, search period, date tolerance, file name formats,
last processed log change, missing-receipt warnings and task completion.

Fictional files and registers share one matching model. Changing the search
period or date tolerance updates attachments, counters and log results.
Hover, keyboard focus, tap, sample selection, log filters and playback controls
are supported. Playback pauses offscreen, when the document is hidden, or until
styles load. Reduced motion defaults to completed scenes with manual controls.
There is no real file access or financial operation. Original descriptions and
screenshots remain in the data and standalone project page.

Keep `receipts-1c.js`, `receipts-1c.css`, `receipts-host.css` and the
`Receipts1cPreview.tsx` wrapper synchronized with the canonical frontend.
No local application build is required.

```powershell
node scripts/check-receipts-preview.cjs
```

## Contracts / 1C Showcase

The `buh-contracts-templates` home-page project uses `contracts-1c-preview`
instead of screenshots. Four linked blocks show the tabular editor replacing
plain text, structured templates and parameters, a specification populated
from an invoice, and additional DOCX layouts in the contract print menu.
The scenes follow the existing description and two original 1C screenshots.

Fictional invoices drive consistent customer details, items, totals and Word
previews. Heading formatting, two template layouts, parameter highlighting,
invoice selection, keyboard navigation and playback controls are interactive.
Hover, focus or tap selects the explanatory scene. Playback pauses offscreen,
in hidden tabs and while styles load; reduced motion shows the completed state.
The Word view is an animation, not a real document download or 1C integration.
Original descriptions and screenshots remain on the standalone project page.

Keep `contracts-1c.js`, `contracts-1c.css`, `contracts-icons.js`,
`contracts-host.css` and `Contracts1cPreview.tsx` synchronized with the canonical
frontend. The shared diagram and full-width presentation styles are versioned.
No local application build is required.

```powershell
node scripts/check-contracts-preview.cjs
```

## Batches / 1C Showcase

The `partiya-1c` home-page project replaces the gallery with four connected
task blocks: batch passports and documents, expiry dates and FEFO, stock and
reservations, and traceability with permitted CRM data. The scenes follow the
description and all six original 1C screenshots. Original media remains on the
standalone project page.

A single fictional dataset drives production dates, remaining shelf life,
warehouse balances, FEFO allocation, invoice reservations, shipments and CRM
projections. Expired stock and other reservations are excluded from allocation;
insufficient stock cannot produce a completed shipment. Warehouse and invoice
quantity controls, document selection, keyboard navigation and playback work
locally. The CRM view contains only permitted document metadata, not the audit
log. No real 1C or CRM API is called. Playback pauses offscreen, in hidden tabs
and during style loading; reduced motion displays the completed scene.

Keep `party-1c.js`, `party-1c.css`, `party-host.css` and `Party1cPreview.tsx`
synchronized with the canonical frontend. No local application build is needed.

```powershell
node scripts/check-party-preview.cjs
```

## Furniture / 1C Support Showcase

The `furniture` project uses `furniture-1c-preview`. Five connected task blocks
select animated explanations on hover, keyboard focus or tap: exchange with
the Bitrix store, Google Sheets, order-closing automation, a delivery service
and Yandex Maps inside 1C. The project describes support for the client's
existing system, not development from scratch.

Scenes use fictional local orders, a schematic map and the existing furniture
store screenshot. No real orders, maps, delivery or exchange APIs are called.
The description disclosure and "Visit website" link to `https://imodern.ru/`
remain above the task map. The website URL is editable through `live_url` in project JSON.
Playback pauses offscreen and in hidden tabs, and respects reduced motion.

Keep `furniture-1c.js`, `furniture-1c.css` and `furniture-host.css` synchronized
with `apps/frontend/public/project-previews/`. The source React wrapper is
`Furniture1cPreview.tsx`. No local application build is needed.

```powershell
node scripts/check-furniture-preview.cjs
```

## Paints / 1C Support Showcase

The `paints` project reuses the five-task 1C support component with
`project="paints"`. Its header, store screenshot, product catalog, sample orders
and delivery contents belong to the paint retailer; the furniture profile is
unchanged. Hover, focus or tap selects the detailed animated explanation below.
The work covers Bitrix, Google Sheets, order-closing automation, delivery and
Yandex Maps. No live API requests or database writes are made.

The versioned shared module (`furniture-1c.js?v=6`) prevents the new mount from
using a cached furniture-only implementation. The description disclosure stays
at the top alongside a "Visit website" link to `https://vertical.ru/`.
`check-furniture-preview.cjs` validates both
project profiles and the corresponding static data.

## Shared Diagram Heading

All seven web-project previews and the Payments, Receipts, Contracts and Batches 1C previews display "What was delivered" ("Что было сделано")
above their task blocks. `project-diagram.js` and `project-diagram.css` render
the shared distribution line and downward arrows, matching each preview's
palette, column count and responsive breakpoints. Project actions and description
disclosures remain above it; the existing lower connectors are unchanged.
The shared stylesheet participates in the preview's loading gate.

Preview module URLs are versioned to avoid cached versions without the shared controls.
Keep both shared assets and all preview modules synchronized with the canonical
frontend public directory. Run `node scripts/check-diagram-preview.cjs` alongside
the existing checks. No local application build is required.

The description disclosure uses one shared summary, with a left-hand chevron
that rotates when opened. Furniture and Paints no longer display the separate
support label. TM Electronics, Furniture and Paints apply their backgrounds to
the enclosing full-width project section, not just its inner article.

## CRM Agent Workflows

Dental and HorecaVent show `crm-agent-workflow` only on a dedicated AI stage:
before Production in Dental, and after the dedicated File server stage in HorecaVent. Five clickable or
hoverable stages switch the main view; the regular CRM is hidden and paused
while the AI stage is open. Leaving it disconnects the agent component and its
timers. Four connected steps show input, draft preparation,
verification and human approval. Dental demonstrates missing case information
and conflicting shades; HorecaVent demonstrates a missing after-work photo.
Adding evidence resumes verification without regenerating the draft. Playback
stops for missing information and again for the administrator or manager's
explicit confirmation. The examples never contact an AI service or send reports.

Both projects list Ollama, Qwen3 and Open WebUI. Keep `crm-agents.js` and
`crm-agents.css` synchronized with the canonical frontend assets. The two parent
modules use versions 9 (Dental) and 11 (HorecaVent); the shared module uses version 3 and its stylesheet uses version 2.
Both load `crm-stages.css?v=1` through the readiness gate and diagram helper
version 5 with a five-column override; older diagram callers keep their defaults.
Descriptions and technology lists must match the JSON APIs, detail pages and
the initial React Flight payload. `node scripts/check-crm-agents-preview.cjs`
checks both workflows, resume behavior, manual approval, localization and parity.
`node scripts/check-crm-stages-preview.cjs` checks conditional visibility,
stage order, cleanup and restoration of the ordinary CRM view.

Both projects show knowledge-based task comments through Open WebUI RAG and
Qwen3 generation through Ollama. Dental uses laboratory requirements and
production-stage instructions; HorecaVent uses task and site context.
HorecaVent also illustrates a file server organized by site: workers, managers
and clients see only materials associated with their own sites and scope.
The role selector filters fictional local materials; it is not a real access API.

## Trading Robot / Windows

`trading-robot` is the second project in the upper software carousel, after
Calls / LLM and before HorecaVent, with the title `РОБОТ` / `ROBOT`.
It presents the ongoing C#/.NET 10/WPF/SQLite
project with Finam gRPC and Alfa PRO WebSocket adapters. Four animated scenes
show broker adapters, a limit-order grid, confirmed fills/cancellation/rebuilding,
and state reconciliation with manual-pause priority. Values and accounts are
fictional; the preview has no broker connection or trading side effects.
No executable, private source, real account history or credentials are published.

Keep `trading-robot.js`, `trading-robot.css`, `trading-host.css`, the React wrapper
and the canonical palette synchronized. The preview imports diagram helper
version 4; existing imports remain compatible with version 3. Shared
presentation CSS uses version 6 to retain full-width layout for the new element.
Run `node scripts/check-trading-preview.cjs` with the other preview checks.

HorecaVent has five stages: Google Sheets → CRM → File server → Knowledge base → Tasks and reports. The knowledge base stage shows the RAG task preparation workflow separately from report processing. The file server has a separate interactive access-role demo.

Project previews retain their natural height. The taller CRM story panels are constrained to a stable 600 px viewport with internal scrolling. HorecaVent Knowledge base includes a four-step local RAG example (HV-204 task → relevant documents → model context → CRM instruction), with manual controls, autoplay, reduced-motion support and offscreen/hidden-tab pausing.

Dental CRM has six story stages: Order → Knowledge base → AI agents → Production → Updates → Control. The Knowledge base stage animates a fictional DL-1052 design task, retrieves lab procedure § 2.1 and DEMO-N clinic notes, and prepares a technician comment for administrator review. AI order drafting and validation remain in their separate stage. All six panels retain the shared 600 px viewport; the preview uses its natural height.
