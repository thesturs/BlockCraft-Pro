# BlockCraft Pro v3.4.0 — Universal Theme & Master-Theme Compatibility Engine

Harden every BlockCraft Pro block, layout container, interactive overlay, and custom block against CSS bleed, layout collapse, clipping, and hydration issues across WordPress Block (FSE) themes, Master themes, Classic/WooCommerce themes, and major page builders—while exposing full native WordPress spacing, anchor, and custom CSS class controls everywhere.

---

## User Review & Critical Decisions

> [!IMPORTANT]
> The scope below incorporates all confirmed choices from your selections. Review the architectural decisions and confirm if you would like to proceed or adjust any detail before implementation begins.

- **Confirmed Decision 1 — Four Core Compatibility Pillars**: Includes (1) Block API v3 & FSE wrapper hardening, (2) stronger scoped CSS isolation against theme resets, (3) theme-native `alignwide` / `alignfull` and flex/grid safety, and (4) templates, synced patterns, tabs/modals body portals, and dynamic re-hydration.
- **Confirmed Decision 2 — Target Theme & Builder Matrix**: Explicitly hardened for **Block / FSE themes** (Twenty Twenty-Four, Twenty Twenty-Five, Ollie, Frost), **Master themes** (Astra, Kadence, GeneratePress, Blocksy), **Classic & WooCommerce themes** (OceanWP, Storefront, Avada), and **Page Builders** (Elementor, Divi, Bricks).
- **Confirmed Decision 3 — Native WordPress Block Controls**: Full native WordPress `spacing` (`margin` & `padding`), `anchor` (`#id` HTML Anchor), and `customClassName` (Additional CSS Class(es)) enabled and honored cleanly across all 73 built-in blocks, Custom Blocks, and the Mega Menu block.
- **Recommended Default — CSS Isolation Posture & Version Bump**: Defaults to **Balanced Isolation** (inherits active theme fonts and palette via `theme.json` tokens while strictly shielding layout, buttons, lists, tables, and interactive chrome), with an optional **Strict Isolation** toggle in **Settings → Theme Compatibility** (mirrored in Studio & WP Admin). Because this upgrades both the WordPress plugin runtime/stylesheets and Studio, both Studio and WordPress Plugin will bump to **v3.4.0**.

---

## 1. Overview & Core Concept

- **What It Does**: Eliminates the root causes of broken block layouts and visual regressions when moving BlockCraft Pro blocks between WordPress Block (FSE) themes, Classic Master themes, WooCommerce themes, and page builders. Every block outputs a single, spec-compliant root wrapper with zero sibling `<style>` clutter, shields its interactive UI chrome from aggressive theme resets, respects native `theme.json` widths and flex/grid constraints, teleports fixed modals/drawers/lightboxes out of clipped or transformed containers, and self-hydrates reliably inside FSE templates, synced patterns, tabs, modals, and AJAX/builder fragments.
- **Target Audience / Persona**: WordPress agencies, theme builders, and site owners deploying BlockCraft Pro across diverse client sites running FSE themes, Master themes, WooCommerce storefronts, or hybrid page-builder setups.
- **Key Value**: Drop any BlockCraft block, synced pattern, tab set, or modal into any theme or builder template and get predictable spacing, working `#anchor` links, crisp controls, zero horizontal scrollbars, and zero clipped overlays without writing theme-specific CSS hacks.

---

## 2. User Experience & Visual Design

### Key User Flows

1. **Gutenberg Editor (Native WordPress Controls + FSE Layout Harmony)**
   - Selecting any of the 73 built-in blocks, Custom Blocks, or Mega Menu exposes native WordPress **Styles → Dimensions (Margin & Padding)** and **Advanced → HTML Anchor & Additional CSS Class(es)** alongside BlockCraft's 3-tab Inspector.
   - Container blocks (*Wrapper*, *Row*, *Flex Container*) support native FSE `layout` inheritance (`contentSize`, `wideSize`, child flex/grid sizing) and `minHeight` so nested blocks align identically inside Twenty Twenty-Four, Twenty Twenty-Five, Ollie, and Frost.
   - Setting an HTML Anchor (`#pricing`) on interactive blocks (Tabs, Accordion, Carousel, Modal, Off-Canvas) preserves the user's anchor ID cleanly without colliding with internal ARIA control IDs.

2. **Live Frontend Rendering Across Any Theme or Builder**
   - **Theme-Shielded Visuals**: Buttons, tab triggers, accordion headers, lists, headings, images, SVGs, and pricing/comparison tables keep crisp spacing and contrast even inside aggressive Master/Builder CSS rules (Astra, Divi, Avada, Storefront, OceanWP).
   - **Clean Single-Root Markup**: Scoped block styles are collected and output cleanly via WordPress style queues rather than prepending a sibling `<style>` tag before the block element—preserving CSS Grid auto-placement, Flex gaps, and FSE `:first-child` / `.is-layout-constrained` selectors.
   - **Clip-Proof Modals, Drawers & Lightboxes**: Opening a Modal, Off-Canvas Drawer, Lightbox, or Overlay teleports its backdrop into a dedicated body-level portal so CSS `transform`, `filter`, or `overflow: hidden` on Divi sections, Elementor containers, Avada rows, or animated parents can never clip or trap it.
   - **Templates, Synced Patterns & Nested Interactive Blocks**: Blocks placed inside FSE header/footer template parts, repeated Synced Patterns (`wp:block`), WooCommerce/Storefront archives, Elementor popups, or hidden Tabs/Modals automatically enqueue their required CSS, deduplicate colliding ARIA IDs, and recalculate Slider/Breakout/Chart geometry the instant they become visible.

3. **Settings → Theme Compatibility Panel (Mirrored in Studio & WordPress Admin)**
   - **Zero-State / Active View**: Located inside **Settings & Modules** in both Studio and WordPress Admin as a flat, single-elevation configuration section with clean hairline dividers (`border-slate-200`) and zero static pill clutter.
   - **Auto-Detected Theme Summary (WordPress Admin)**: Displays the active theme name, detected theme family (Block FSE / Master Classic / WooCommerce / Builder), `theme.json` status, and active protections as crisp unboxed metadata separated by typographic middots (`·`) and monospace tabular metrics (`tabular-nums`).
   - **Safe Override Controls**:
     - Segmented mode switch: **Balanced (Inherit Theme Fonts & Colors + Shield Chrome)** vs. **Strict (Full Component Isolation)**
     - Toggles with `≥44px` touch targets: *Bridge `theme.json` Design Tokens*, *Body Portal for Modals, Drawers & Lightboxes*, *Protect Flex/Grid from `wpautop` & Builder Markup*, *Dynamic Re-Hydration for Synced Patterns, Tabs & AJAX*, and *Auto-Detect Sticky Header & Admin Bar Offset* (with optional manual pixel override).

### Visual Identity & Theme

- **Aesthetic Direction**: Utilitarian editorial admin interface matching the existing BlockCraft Pro Studio and WordPress Admin design language—flat single-elevation white surfaces on soft slate canvas, hairline `1px` borders, zero nested card-in-card clutter, zero decorative status dots, and zero static pill badges.
- **Color Palette & Mood**: Dominant neutral canvas (`#FFFFFF` / `#F8FAFC` — 60%), structural hairline surfaces and slate typography (`#0F172A`, `#475569`, `#E2E8F0` — 30%), primary blue interactive accent (`#2563EB` — 10%), with semantic green/amber states always paired with explicit text labels.
- **Typography & Hierarchy**: Preserves the studio's existing sans typography for section headers and controls paired with monospace tabular figures (`tabular-nums`) for pixel offsets, theme diagnostics, and CSS token previews.
- **Interactive Feedback & Motion**: Instant segmented control & toggle state feedback (`≤150ms` transitions), live toast confirmation on save in Studio and WordPress Admin, and strict `prefers-reduced-motion` compliance on all frontend transitions.

---

## 3. Key Product Decisions & Trade-Offs

- **Decision 1 — Eliminate Sibling `<style>` Injection Before Block Roots**
  - *Chosen Approach*: Replace inline `<style>` prepending in the block wrapper helper with a clean deduplicated WordPress style collector (`wp_add_inline_style` when before `wp_head` / single footer `<style>` collector for late-rendered FSE templates and synced patterns) and upgrade root-tag attribute merging from regex to WordPress's native `WP_HTML_Tag_Processor`.
  - *Why*: Prepending `<style>` before a block breaks CSS Grid auto-placement, FSE `.is-layout-constrained > :first-child` margins, and `wpautop` parsing; `WP_HTML_Tag_Processor` safely merges native `class`, `style`, and `id` (HTML Anchor) across all block HTML structures without regex fragility.
  - *Alternatives Considered*: Putting `<style>` inside the block root element (invalid HTML5 inside `<section>`/`<a>` and breaks `:first-child` child layouts).

- **Decision 2 — Scoped Defensive Theme Shield + Late Enqueue Priority**
  - *Chosen Approach*: Enqueue a lightweight, targeted Theme Shield layer after theme stylesheets (priority `25`, with optional Strict Isolation escalation) using `:where()` for low-specificity base normalization paired with protected selectors for interactive chrome (buttons, tab lists, accordion triggers, carousel arrows, tables, close icons) plus `theme.json` CSS variable bridging (`--wp--preset--color--*`, `--wp--preset--font-family--*`, `--wp--style--global--content-size`, `--wp--style--global--wide-size`).
  - *Why*: Master and Builder themes (Astra, Divi, Avada, Storefront, OceanWP, Elementor) frequently enqueue aggressive element resets after priority `10`. Bridging `theme.json` tokens while shielding chrome keeps blocks visually native to the site's brand without layout breakage.
  - *Alternatives Considered*: Shadow DOM isolation (breaks global styles, WordPress accessibility focus tools, and SEO/theme font inheritance) or blanket `!important` rules (makes user customization impossible).

- **Decision 3 — Scrollbar-Safe Viewport Width (`--bc-vw`) & Flex/Grid Overflow Guard**
  - *Chosen Approach*: Replace `100vw` full-width/breakout geometry with a `ResizeObserver`-maintained `--bc-vw` CSS custom property measured from `document.documentElement.clientWidth`, enforce `min-width: 0; max-width: 100%` on flex/grid children, prefer `overflow-x: clip` over `overflow-x: hidden` where sticky children live, and compute `--bc-sticky-offset` from WP Admin Bar + detected fixed theme headers.
  - *Why*: `100vw` includes the vertical scrollbar width on Windows/Linux, causing horizontal scrollbars across classic Master themes; `min-width: 0` stops wide tables, long links, and carousels from blowing out Kadence/GeneratePress/Astra/Elementor columns.
  - *Alternatives Considered*: Relying solely on CSS `100vw` and theme-specific negative margin hacks (fails inside sidebars, scrollbars, and offset builder columns).

- **Decision 4 — Body Portal + Instance-Safe Dynamic Re-Hydration**
  - *Chosen Approach*: Teleport open Modals, Off-Canvas Drawers, Lightboxes, and Overlays into a body-level portal container (`#bc-portal-root`) with ref-counted scroll lock and focus restoration; assign idempotent hydration markers (`data-bc-hydrated`) + runtime duplicate-ID deduplication for repeated Synced Patterns; hook a throttled `MutationObserver`, tab/modal reveal events, and Elementor/Divi/Bricks/WooCommerce lifecycle events to re-hydrate and re-measure newly inserted or revealed blocks.
  - *Why*: Eliminates trapped `position: fixed` modals inside transformed Divi/Elementor/Avada sections, fixes broken Tabs/Accordions when the same Synced Pattern appears twice on a page, and prevents zero-width carousels/breakouts inside hidden tabs or AJAX-loaded templates.
  - *Alternatives Considered*: Leaving fixed panels inside the block DOM and running init once on `DOMContentLoaded` (breaks in builders, synced patterns, and tabs).

- **Decision 5 — Synced Pattern & FSE Template Conditional Asset Detection**
  - *Chosen Approach*: Extend the frontend performance CSS router to scan referenced Synced Patterns (`wp:block {"ref":...}`), active FSE Block Template content, and also trigger on-demand style enqueues whenever any BlockCraft block renders via `render_block`.
  - *Why*: Prevents unstyled flashes (FOUC) when BlockCraft blocks live exclusively inside FSE Header/Footer template parts, Synced Patterns, WooCommerce archives, or page-builder templates while preserving zero asset overhead on pages without BlockCraft blocks.
  - *Alternatives Considered*: Disabling conditional CSS loading globally (hurts Core Web Vitals on pages without blocks).

---

## 4. Technical Architecture & Data Strategy *(Technical Reference)*

### Architecture & Component Diagram

```text
┌────────────────────────────────────────────────────────────────────────────┐
│                   BlockCraft Pro Studio & WP Admin (v3.4.0)                │
│  ┌───────────────────────────────────┐  ┌───────────────────────────────┐  │
│  │ Settings & Modules View           │  │ Block Schema & Compiler Core  │  │
│  │ • Theme Compatibility Panel       │─▶│ • Block API v3 Supports       │  │
│  │   - Auto-Detected Theme & Family  │  │   (margin, padding, anchor,   │  │
│  │   - Balanced vs. Strict Isolation │  │    customClassName, layout)   │  │
│  │   - theme.json Token Bridge       │  │ • WP_HTML_Tag_Processor       │  │
│  │   - Portal / wpautop / Re-Hydrate │  │   Single-Root Wrapper Engine  │  │
│  │   - Sticky Header Offset          │  │ • Deduplicated Style Queue    │  │
│  └───────────────────────────────────┘  └──────────────┬────────────────┘  │
└────────────────────────────────────────────────────────┼───────────────────┘
                                                         ▼
┌────────────────────────────────────────────────────────────────────────────┐
│                    WordPress Live Runtime Compatibility Layer              │
│                                                                            │
│  ┌──────────────────────────┐   ┌───────────────────────────────────────┐  │
│  │ PHP Render & Asset Layer │   │ Scoped CSS Theme Shield (Priority 25) │  │
│  │ • Single-root wrapper    │   │ • theme.json variable bridge          │  │
│  │   (zero sibling <style>) │   │ • Button/Link/List/Table/Img shield   │  │
│  │ • Anchor-safe ID merging │   │ • Flex/Grid min-width:0 safety        │  │
│  │ • Synced Pattern & FSE   │   │ • alignwide/alignfull theme adapters  │  │
│  │   template CSS detection │   │   (FSE, Astra, Kadence, GP, Blocksy,  │  │
│  │ • wpautop cleanup guard  │   │    OceanWP, Storefront, Avada, Divi,  │  │
│  └────────────┬─────────────┘   │    Elementor, Bricks)                 │  │
│               │                 └───────────────────┬───────────────────┘  │
│               ▼                                     ▼                      │
│  ┌──────────────────────────────────────────────────────────────────────┐  │
│  │ Resilient Frontend JS Runtime                                        │  │
│  │ • #bc-portal-root body teleport for Modals, Drawers, Lightboxes      │  │
│  │ • Scrollbar-safe --bc-vw & --bc-sticky-offset geometry sync          │  │
│  │ • Duplicate-ID deduplicator for repeated Synced Patterns             │  │
│  │ • Idempotent re-hydration (Tabs/Modals/AJAX/Elementor/Divi/Bricks)   │  │
│  └──────────────────────────────────────────────────────────────────────┘  │
└────────────────────────────────────────────────────────────────────────────┘
```

### Data Model & State

- **Theme Compatibility Configuration** (stored inside Studio state & WordPress plugin settings, persisted cleanly across JSON backups, REST saves, and compiled plugin defaults):
  - `isolationMode`: `'balanced' | 'strict'` (default `'balanced'`)
  - `inheritThemeJsonTokens`: `boolean` (default `true`)
  - `enableBodyPortals`: `boolean` (default `true`)
  - `wpautopGuard`: `boolean` (default `true`)
  - `dynamicRehydration`: `boolean` (default `true`)
  - `themeAwareAlignment`: `boolean` (default `true`)
  - `stickyOffsetMode`: `'auto' | 'custom'` (default `'auto'`)
  - `stickyOffsetPx`: `number` (default `0`, clamped `0–200`)
- **Block Supports Matrix** (applied uniformly across all 73 built-in blocks, Custom Blocks, and Mega Menu):
  - `apiVersion: 3`, `anchor: true`, `customClassName: true`, `spacing: { margin: true, padding: true, blockGap (layout containers) }`, `align: ['wide', 'full']` (plus `'left' | 'center' | 'right'` on media blocks), and FSE `layout` + `dimensions.minHeight` on container blocks (*Wrapper*, *Row*, *Flex Container*).
- **WordPress Runtime Theme Detection Snapshot** (read-only diagnostic returned by WordPress Admin REST bootstrap):
  - Active theme name, parent/template slug, detected family (`block-fse`, `master-classic`, `woocommerce-classic`, `builder`, `standard`), `wp_theme_has_theme_json()` boolean, detected page builders (Elementor, Divi, Bricks), and active compatibility safeguards list.

### Interactive Component & State Mapping

- **Studio Settings → Theme Compatibility Panel**: Changing `isolationMode`, any safeguard toggle, or `stickyOffsetMode` / `stickyOffsetPx` immediately updates Studio state, persists to localStorage, and compiles directly into the exported WordPress plugin defaults and frontend CSS/JS bundle.
- **WordPress Admin Settings → Theme Compatibility Panel**: Renders live detected theme diagnostics on load; modifying any control marks settings dirty and saves via the authenticated WordPress REST API (`Ctrl/Cmd + S` or Save button), immediately updating live frontend behavior on the next page render without re-uploading the plugin.
- **Frontend Portal & Re-Hydration Lifecycle**:
  - Opening any Modal, Off-Canvas Drawer, Lightbox, or Overlay moves its backdrop into `#bc-portal-root` (when `enableBodyPortals` is active), locks body scroll via the shared ref counter, traps/restores keyboard focus (`Escape` / backdrop click), and cleans up cleanly on close.
  - Switching a Tab, opening a Modal, loading Elementor popups, or injecting AJAX/builder DOM nodes triggers scoped idempotent re-hydration (`window.BlockCraftReinit(rootNode)`), automatically recalculating Breakout geometry (`--bc-vw`), Slider widths, and Chart dimensions inside newly visible elements.

### Version & Documentation Sync

- Bump both **Studio Version** and **WordPress Plugin Version** to **v3.4.0** (keeping WordPress `Tested up to: 7.2` and `Requires at least: 6.7` / `PHP 8.1+`), increment `schemaVersion` with silent backward-compatible migration for existing saved configs, and update Portal Documentation & plugin `readme.txt` with the full v3.4.0 Theme Compatibility reference and changelog.
