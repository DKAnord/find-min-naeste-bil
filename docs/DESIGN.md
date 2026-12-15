# Design System — Find Ronni's næste bil (Find Min Næste Bil)

**Surface Mode:** `Operate` + Bespoke Scandinavian Automotive Showroom finish
**Branding Config:** Central title defined in `src/config/appConfig.ts` (`DEFAULT_APP_TITLE = "Find Ronni's næste bil"`, easily switched to `"Find Min Næste Bil"` in 1 line, with optional `?navn=<Navn>` URL personalization).
**Design Ethos:** Nordic automotive showroom & personal-finance clarity — Polestar / Volvo Studio / Apple Car Configurator restraint paired with generous whitespace, high contrast, crisp data honesty, and bespoke interactive SVG craft (studio-lit car silhouettes, animated match-score rings, interactive Pareto price-vs-match chart). Zero cheap neon AI-slop.

---

## 1. Visual Direction & Color Tokens

Defined in `src/index.css` via Tailwind v4 `@theme`:

| Token | Hex | Role & Usage |
|---|---|---|
| `canvas` | `#F7F8F6` | Page background — subtle warm-cool Nordic stone paper |
| `surface` | `#FFFFFF` | Primary cards, sticky top bar, modals/drawers |
| `surface-subtle` | `#EFF2EE` | Sidebar backdrop, secondary pill containers, inactive segmented tabs |
| `surface-muted` | `#E6EBE5` | Hover backgrounds on subtle surfaces, compact spec tiles |
| `border-subtle` | `#E2E7E1` | Hairline structural dividers and card borders |
| `border-strong` | `#C8D1C7` | Active input borders, focusable outlines |
| `ink` | `#141B19` | Primary headings, prices, car names (~15.8:1 contrast on white) |
| `ink-secondary` | `#43524C` | Body copy, spec values, explanations (~8.2:1 on white) |
| `ink-muted` | `#62726B` | Units, footnotes, price notes, timestamps (~4.9:1 on white) |
| `spruce-700` | `#14453D` | Primary brand accent, primary CTAs, active tabs, selected states |
| `spruce-600` | `#1D5E53` | Hover state for primary buttons, focus rings |
| `spruce-50` | `#EDF5F2` | Selected filter tint, active preset tint |
| `met-bg` / `met-ink` | `#E9F4EE` / `#16593C` | Criterion fulfilled as standard (`met`) |
| `option-bg` / `option-ink` | `#ECF2F9` / `#1E4B7A` | Criterion fulfilled via paid optional package (`met_via_option`) |
| `amber-bg` / `amber-ink` / `amber-border` | `#FBF3E2` / `#844D0B` / `#E8CF9C` | Smart compromise callouts ("Spar X kr.") & near-miss indicators |
| `missed-bg` / `missed-ink` | `#F6ECEC` / `#8A2C2C` | Unmet criteria (`missed`) |

### Color Rules
- **Restrained by default:** `spruce-700` is reserved for primary actions, active selections, and the match score anchor. Never decorate headings or cards with gradients.
- **Honest compromise amber:** Warm Nordic amber (`amber-bg` / `amber-ink`) is used *only* for the Pareto compromise insights ("Kloge kompromiser") and near-miss badges, so users instantly recognize trade-off opportunities while scanning.
- **No one-sided accent bars:** Never put a thick colored stripe down the left edge of a rounded card. Use a full hairline border, surface tint, or leading icon badge instead.

---

## 2. Typography & Numerals

- **Single family:** Self-hosted `Inter Variable` (`@fontsource-variable/inter`) across all UI text, labels, headings, and numeric tables. Works 100% offline in PWA and future Capacitor builds.
- **Fixed `rem` scale** (Operate mode — tight 1.15–1.2 ratio, no bouncy fluid `clamp()`):
  - App title: `1.125rem` (`18px`), weight `600`, tracking `-0.02em`
  - Section heading: `1rem` (`16px`), weight `600`, tracking `-0.015em`
  - Car title (`Brand Model`): `1.0625rem` (`17px`), weight `600`, tracking `-0.015em`
  - Car trim & year subtitle: `0.875rem` (`14px`), weight `500`, `ink-secondary`
  - Price figure: `1.25rem` (`20px`), weight `600`, `tabular-nums`, tracking `-0.02em`
  - Body / detail copy: `0.875rem` (`14px`), line-height `1.5`, max-measure `65ch`
  - Spec label / badge: `0.75rem` (`12px`), weight `500`
- **Tabular numerals (`tabular-nums`)** are mandatory on all DKK prices, km ranges, trunk liters, tow weights, match fractions (`7 af 8`), and savings percentages (`-14 %`).
- **Danish number formatting:** Always use `da-DK` locale (`349.900 kr.`, `1.500 kg`, `5,8 sek.`).

---

## 3. Layout Architecture

### Top Header Bar (Sticky, `h-16`)
- Left: Brand mark (`/favicon.svg`) + dynamic heading from `getAppTitle()` (`Find Ronni's næste bil` by default, or `Find <Navn>s næste bil` via `?navn=`).
- Center/Right:
  - Market mode segmented control: **`Ny` | `Brugt (1–3 år)` | `Begge`** (single-click toggle).
  - Compact utility actions: **`Del søgning`** (copies URL with inline "Kopieret" confirmation), and **`Sammenlign (N)`** button when 1–3 cars are pinned.
- Subtle frosted surface (`bg-surface/90 backdrop-blur-md border-b border-border-subtle`) paired with `@design-director`'s bespoke `HeroBackdrop` in the showroom header.

### Desktop (`lg:` ≥ 1024px) — 2-Column Workspace
- Max container width: `1320px` (`max-w-[1320px] mx-auto px-6`).
- **Left Column (`380px` fixed sticky sidebar, `bg-surface` card or subtle rail):**
  1. **Search input ("Hvad er vigtigt for dig?")** with live Danish synonym matching (`hundebur`, `campingvogn`, `soltag`, `vinterpakke`, `500 km`).
  2. **Selected criteria stack:** Each active criterion shows:
     - Label + compact inline value editor (stepper / quick-pick pills / toggle / multi-select chips).
     - **`Krav` (must-have) vs `Ønske` (nice-to-have)** pill toggle — visually distinct (`spruce-700` solid for `Krav`, neutral subtle pill for `Ønske`).
     - Remove (`×`) button.
  3. **Categorized criteria browser (5 accordion sections):** Drivmiddel & Energi, Plads & Praktik, Komfort & Udstyr, Kørsel & Sikkerhed, Økonomi & Tryghed. Popular criteria surfaced cleanly when empty.
  4. **Compromise sensitivity footer:** Compact control for minimum savings (`10 %`, `15 %`, `20 %`) and max dropped criteria (`1` or `2`).
- **Right Column (`flex-1 min-w-0`):**
  1. **Empty / Quick-Start State** (when 0 criteria selected): Calm, editorial welcome explaining the tool in 2 sentences + 4 clickable Danish preset cards (`Familie-elbil`, `Langdistance-pendler`, `Rummelig familiebil med træk`, `Kompakt bybil på budget`) + live browse of all cars below.
  2. **Results Summary & Sort Toolbar:** Live count (`28 varianter matcher dine krav`), sort selector (`Bedste match`, `Laveste pris`, `Længste rækkevidde`, `Største bagagerum`, `Højeste trækvægt`), and active filter summary chips.
  3. **"Kloge kompromiser" Strip** (when Pareto compromises exist): Up to 3 calm amber-tinted cards placed *above* the main list (collapsible). Example copy:
     - *"Giv slip på **Åbent soltag** og spar **45.000 kr. (-12 %)** — **Skoda Elroq 85** opfylder 7 af 8 ønsker til 319.995 kr."*
     - Action button: **`Se denne bil`** (highlights/opens detail) or **`Fjern "Åbent soltag"`** (updates search live!).
  4. **Ranked Car Result List** (single column on tablet, 1–2 balanced cards on wide desktop — prefer full-width horizontal cards on `xl` for clean scannability of specs + criterion pills).

### Mobile (`< 1024px`) & Capacitor Readiness
- Respect `env(safe-area-inset-top)` and `env(safe-area-inset-bottom)` on sticky header, floating bottom bar, and slide-up drawer.
- **Sticky Bottom Action Bar:** Shows live result count + primary button **`Kriterier (N)`** which opens the **Slide-Up Filter Drawer** (`85dvh`, rounded top `20px`, backdrop blur-free dim scrim `bg-ink/35`, sticky "Vis N biler" footer button, Escape + backdrop tap to close).
- **Horizontal Quick-Preset Row** on empty state so mobile users can test a full search in one tap.
- **Minimum 44×44px tap targets** on all interactive controls.

---

## 4. Component Contracts

| Area | Component | Responsibility & Required Props |
|---|---|---|
| `src/components/criteria/` | `CriteriaPanel` | Desktop sidebar + mobile drawer body. Receives `searchState`, `onChange`, `onReset`, `matchedCount`. Contains search bar, active criteria list with `Krav`/`Ønske` toggles, 5 category accordions, and compromise settings. |
| `src/components/criteria/` | `PresetBar` | Renders `DANISH_PRESETS` as calm selectable cards with 1-click apply. |
| `src/components/results/` | `CompromiseStrip` | Renders `CompromiseSuggestion[]` with clear "X af Y → (X-1) af Y" framing, DKK & % savings, exact dropped criterion pill(s), and actions to inspect the car or drop the criterion. |
| `src/components/results/` | `CarResultCard` | Renders a `MatchResult`: geometric `CarSilhouette` SVG tinted with `imageAccentColor`, `Brand Model` + `Trim (Year)`, fuel badge, effective DKK price (with `+X kr. tilvalg` breakdown when `addedOptions.length > 0`, and `Ny` / `Brugt 1–3 år` basis label), `fulfilledCount af totalCount` badge, 4 key spec cells (range/km/l, trunk L, tow kg, warranty), inline expandable criterion breakdown (`met` / `met_via_option` / `near_miss` / `missed`), "Sammenlign" checkbox, and "Se detaljer" trigger. |
| `src/components/results/` | `CarDetailDrawer` | Slide-over / modal detail view for a single `MatchResult`: full technical specs, complete criterion-by-criterion verdict with option notes, `highlightsDa`, price basis disclaimer (`priceNoteDa` + `dataVerifiedDate`), and external Danish search deep links (Bilbasen, Biltorvet, AutoUncle) built with `searchQueryOverrides`. |
| `src/components/visuals/` | `CarSilhouette`, `MatchScoreRing`, `ParetoValueChart`, `SpecMeter`, `HeroBackdrop` | Owned exclusively by `@design-director`: bespoke Scandinavian showroom SVG silhouettes (with sunroof/glass roof & fuel glow accents), animated match progress ring (`7/8`), interactive Pris-vs-Kriterier Pareto scatter/frontier chart, spec meters, and subtle architectural hero backdrop. |
| `src/components/compare/` | `CompareTray` & `CompareModal` | Floating bottom tray when 1–3 cars are pinned; side-by-side comparison table highlighting row differences, effective prices (with options), and each selected criterion's status across the 2–3 cars. |

---

## 5. Craft & Anti-Slop Guardrails

1. **Zero cheap neon AI-slop:** No glowing neon purple/cyan gradients, no rainbow gradient text, no cluttered marketing cards. Every visual flourish (`HeroBackdrop`, `CarSilhouette`, `MatchScoreRing`, `ParetoValueChart`) must earn its place through automotive clarity or Pareto decision insight.
2. **No emojis as UI icons.** Use `lucide-react` icons at consistent `1.75px` stroke width (`size={16}` / `size={18}`), plus `@design-director`'s bespoke geometric SVG components in `src/components/visuals/*`.
3. **Disciplined elevation:** Cards use hairline borders (`border-border-subtle`) with subtle studio depth shadows (`shadow-card`) on hover/focus — never harsh offset shadows or one-sided accent stripes.
4. **Every interactive state complete:** Default, hover, `:focus-visible`, active, disabled, and empty states (including a helpful "Ingen biler opfylder alle dine krav" state that names which `Krav` are most restrictive and offers one-click relaxation).
5. **Fluid, respectful motion:** Crisp spring/ease-out transitions (`150–250ms`) on drawers, score rings, and chart tooltips; fully disabled under `prefers-reduced-motion`.

---

## 6. Visual Craft & Motion System (`src/components/visuals/*`)

Owned exclusively by `@design-director`. Every visual component is built to deliver a calm, tactile **Scandinavian Automotive Showroom** aesthetic (Polestar Studio / Volvo Studio / Apple Car Configurator restraint) with zero external runtime assets and zero decorative AI-slop.

### Motion Thesis
- **Focal moment:** The live Pareto decision loop — toggling a criterion smoothly sweeps each `MatchScoreRing` gauge arc (`640ms cubic-bezier(0.16, 1, 0.3, 1)`), updates the `SpecMeter` bars (`520ms`), and redraws the `ParetoValueChart` frontier + Smart Kompromis callout.
- **Showroom atmosphere:** `HeroBackdrop` runs a single slow, GPU-composited overhead studio daylight sweep (`16s`, `transform: translate3d` + `opacity`) across a calibrated drafting floor grid.
- **Hover discipline:** Card hover micro-elevation (`CarSilhouette` `.showroom-car-stage`, `260ms`) shifts only the inner SVG elevation layer (`translate3d(2px, -1.5px, 0)`) so pointer hit targets never flicker or slide away.
- **Reduced motion (`prefers-reduced-motion: reduce`):** Defined in `src/components/visuals/visuals.css` and queried in `MatchScoreRing`: stops the daylight sweep and sweet-spot pulse halo, disables mount arc sweeps and spatial shifts, while keeping crisp color/state clarity intact.

### Showroom Visual Component API

1. **`CarSilhouette` + `extractCarVisualProps(car)`** (`src/components/visuals/CarSilhouette.tsx`)
   - Studio-lit 280×112 vector elevations for all 7 `BodySilhouette` profiles (`suv`, `stationcar`, `hatchback`, `sedan`, `fastback`, `mpv`, `bybil`).
   - Metallic studio paint gradient derived safely from `car.imageAccentColor`, acoustic cabin glazing, 5-spoke turbine alloy wheels, subtle ground contact shadow, and fuel-type floor light reflection (Nordic emerald for `el`, amber-gold for `phev`/`hybrid`, slate-blue for `benzin`/`diesel`).
   - **Roof visual encoding:** `hasOpenableSunroof` draws a visibly tilted/vented glass sunroof panel (dashed highlight when `sunroofOptional`); `hasPanoramicGlass` draws a flush tinted glass roof arch.
   - Props: `{ silhouette, fuelType, accentColor?, hasOpenableSunroof?, hasPanoramicGlass?, sunroofOptional?, size?: 'sm'|'md'|'lg'|'fluid', selected?, interactive?, label?, className? }`.

2. **`MatchScoreRing`** (`src/components/visuals/MatchScoreRing.tsx`)
   - Animated SVG precision gauge ring (`fulfilled / total`) with calibrated perimeter ticks when `total` is `2..12`, optional `nearMiss` amber continuation arc, and `tabular-nums` center readout.
   - Semantic colors: Emerald (`100%`), Deep Spruce (`>= 75%`), Warm Amber (`50–74%` or `variant="compromise"`), Muted Slate (`< 50%` or `0`).
   - Props: `{ fulfilled, total, nearMiss?, size?: 'sm'|'md'|'lg', variant?: 'default'|'compromise', showCaption?, animateOnMount?, className? }`.

3. **`ParetoValueChart`** (`src/components/visuals/ParetoValueChart.tsx`)
   - Interactive **Pris vs. opfyldte kriterier** SVG scatter & Pareto efficiency frontier chart plotting up to `maxPoints` (default `24`) matches while always retaining the base benchmark and all `compromises` alternatives.
   - Visually highlights the **"Smart kompromis (-X %)"** savings band, draws a curved Bézier callout arrow with DKK & % savings pill from `baseMatch` to top `alternativeMatch`, and offers edge-aware hover/keyboard tooltips + click-to-jump (`onSelectCar(carId)`).
   - Props: `{ matches, compromises?, selectedCarId?, onSelectCar?, compromiseMinSavingsPct?, maxPoints?, title?, className? }`.

4. **`SpecMeter`, `RangeMeter`, `ChargeMeter`, `TrunkMeter`, `TowMeter`** (`src/components/visuals/SpecMeter.tsx`)
   - Precision micro-visual spec bars (`tabular-nums`, Danish locale formatting): dual-layer WLTP + realistic range bar (`RangeMeter`, with `km/l` ICE fallback), 5-segment DC charging power gauge + `10–80 %` time (`ChargeMeter`), proportional luggage capacity bar + max/frunk context (`TrunkMeter`), and towing bar (`TowMeter`).

5. **`HeroBackdrop` & `ShowroomHero`** (`src/components/visuals/HeroBackdrop.tsx`)
   - Calibrated Scandinavian automotive studio backdrop for `"Find Ronni's næste bil"` — alabaster-to-stone cyclorama, radial-masked studio drafting grid, softbox daylight sweep, and subtle desktop elevation wireframe watermark.
   - Use `<ShowroomHero title={getAppTitle()} subtitle={APP_CONFIG.SUBTITLE_DA} rightSlot={...} metaSlot={...} />` for the complete showroom header band (with zero eyebrow clutter above the H1), or `<HeroBackdrop standalone variant="compact" />` inside any custom header.
