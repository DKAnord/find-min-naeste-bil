# Technical Specification — Find Min Næste Bil

**Project Root:** `/config/workspace/find-min-naeste-bil`
**Stack:** React 19 · TypeScript (strict) · Vite 6 · Tailwind CSS v4 · lucide-react · Vitest
**Target Surfaces:** Responsive Desktop & Mobile Web PWA, cleanly decoupled for future Capacitor (Android/iOS) wrapping.

---

## 1. Architecture & Layer Boundaries

```
src/
├── types/
│   ├── car.ts              # Canonical CarTrim, FeatureKey, FuelType, BodyType, labels
│   └── criteria.ts         # CriterionDefinition, SearchState, MatchResult, CompromiseSuggestion
├── data/
│   ├── criteria.ts         # 51 Danish criteria across 5 categories + 4 Danish presets
│   └── cars/
│       ├── index.ts        # CarDataProvider interface + StaticCarDataProvider + ALL_CARS
│       ├── ev.ts           # Curated Danish EV trims (45–50 trims)
│       └── ice-hybrid.ts   # Curated Danish Petrol/Hybrid/PHEV/Diesel trims (35–45 trims)
├── engine/
│   ├── matcher.ts          # Criterion evaluation, option pricing, sorting
│   ├── compromise.ts       # Pareto compromise engine ("7 af 8" vs "6 af 8 til >=10% lavere pris")
│   ├── searchSynonyms.ts   # Danish synonym/intent matching for criteria search bar
│   ├── urlCodec.ts         # Compact, resilient URL query-string encode/decode
│   ├── externalLinks.ts    # Bilbasen / Biltorvet / AutoUncle search URL builders
│   └── formatDa.ts         # Danish DKK, km, L, kg, and percentage formatters
├── components/
│   ├── criteria/           # CriteriaPanel, CriterionSearchInput, ActiveCriterionRow, PresetBar
│   ├── results/            # CarResultCard, CarDetailDrawer, CompromiseStrip, CarSilhouette
│   └── compare/            # CompareTray, CompareModal
├── App.tsx                 # Top-level state orchestration, URL sync, desktop/mobile layout
└── main.tsx                # React 19 mount
```

### Capacitor-Readiness Rules
- Zero runtime dependence on external CDNs (font self-hosted via `@fontsource-variable/inter`, icons via `lucide-react` + local SVGs).
- All car dataset reads flow through `CarDataProvider` (`src/data/cars/index.ts`), so local JSON can later be replaced by Capacitor SQLite or an API without changing `src/engine/*` or `src/components/*`.
- Safe-area CSS insets (`env(safe-area-inset-*)`) respected on sticky bars and mobile drawers.
- URL sharing uses `window.location` behind a small helper in `urlCodec.ts` with graceful fallback for non-HTTP Capacitor webviews (`capacitor://localhost`).

---

## 2. Market Mode & Base Price Resolution

Each `CarTrim` has `priceNewDkk: number | null` and `priceUsed1To3YrDkk: number | null` (at least one MUST be non-null).

Given `searchState.marketMode`:
- `'new'`: Car is eligible **only if** `car.priceNewDkk !== null`. `basePriceDkk = car.priceNewDkk`, `priceBasis = 'new'`.
- `'used'`: Car is eligible **only if** `car.priceUsed1To3YrDkk !== null`. `basePriceDkk = car.priceUsed1To3YrDkk`, `priceBasis = 'used'`.
- `'both'`: Car is eligible if either price is non-null.
  - To avoid comparing apples and oranges while honoring budget sensitivity, choose the **lowest available** price (`used` if both exist and `priceUsed1To3YrDkk < priceNewDkk`, otherwise whichever exists) AND tag `priceBasis` (`'used'` or `'new'`) explicitly on `MatchResult`.
  - Note: If `minYear` criterion is active and `car.year < minYear`, `minYear` evaluates as `'missed'` (it does not silently drop the car unless marked `mustHave`).

---

## 3. Criterion Evaluation & Option Pricing Rules

For each car and each `SelectedCriterion` in `searchState.criteria`:

### 3.1 Boolean / Feature Criteria (`criterion.type === 'boolean'`)
Let `value === true` (if a user ever sets `false`, invert or omit — UI only adds active `true` feature desires).
1. Look up `availability = car.features[criterion.featureKey]`.
2. **Special Rule for `panoramicFixedGlass` ("Glastag / panorama"):**
   - A buyer asking for a glass roof (`panoramicFixedGlass`) is ALSO satisfied if the car has an openable glass sunroof (`sunroofOpenable`).
   - Check both `car.features.panoramicFixedGlass` and `car.features.sunroofOpenable`:
     - If either is `'standard'` → `'met'` (`detailDa`: `'Standard'` or `'Standard (åbent soltag)'`).
     - Else if either is `'optional'` → pick the cheaper optional one → `'met_via_option'`.
     - Else → `'missed'`.
   - **Strict Rule for `sunroofOpenable` ("Soltag der kan åbnes"):**
     - Checks **ONLY** `car.features.sunroofOpenable`. A car with `panoramicFixedGlass: 'standard'` and `sunroofOpenable: 'unavailable'` (e.g., Tesla Model 3/Y, Polestar 2, Volvo EX30) MUST evaluate as `'missed'`, surfacing `sunroofOpenable.noteDa` (e.g. `'Kun fast glastag'`) in `detailDa`!
3. Standard feature evaluation:
   - `status === 'standard'` → `'met'`, `detailDa = availability.noteDa ? \`Standard (${availability.noteDa})\` : 'Standard'`.
   - `status === 'optional'` → `'met_via_option'`, `optionPriceDkk = availability.optionPriceDkk ?? 0`, push an `AddedOption` to `addedOptions`, `detailDa = \`Tilvalg (+${formatDkk(optionPriceDkk)})\`` (+ `noteDa` if present).
   - `status === 'unavailable'` or omitted → `'missed'`, `detailDa = availability.noteDa ?? 'Ikke tilgængelig'`.

### 3.2 Option Package Deduplication & Effective Price
- `effectivePriceDkk = basePriceDkk + sum(addedOptions.map(o => o.priceDkk))`.
- Note on package overlap: If two selected optional features on the same car share the exact same non-empty `noteDa` mentioning a bundle (e.g. `"Indgår i Plus-pakke"`) AND the exact same `optionPriceDkk`, the engine MAY avoid double-counting or document clearly; simplest deterministic rule: each distinct `AddedOption` adds its `optionPriceDkk` unless an earlier `AddedOption` on the same car already has the exact same non-empty `noteDa` and `priceDkk > 0` (in which case the second one is added with `priceDkk: 0` and `noteDa: "${noteDa} (inkl. i valgt pakke)"`). That prevents double-charging a shared Danish "Vinterpakke" or "Plus-pakke"!
- **CRITICAL ORDERING:** Evaluate all non-price criteria **first** so `effectivePriceDkk` is known **before** evaluating `maxPriceDkk`! Thus `maxPriceDkk` checks `effectivePriceDkk <= target`, so a car whose base price is 340.000 kr. + 25.000 kr. sunroof package = 365.000 kr. honestly evaluates against a 350.000 kr. budget!

### 3.3 Numeric Criteria (`minNumber` / `maxNumber`)
Map criterion ID to `CarTrim` field:
- `wltpRangeKm` → `car.wltpRangeKm`
- `realWorldRangeKm` → `car.realWorldRangeKm`
- `dcChargeKw` → `car.dcChargeKw`
- `dc10to80Min` → `car.dc10to80Min`
- `acChargeKw` → `car.acChargeKw`
- `fuelConsumptionKmL` → `car.fuelConsumptionKmL`
- `seats` → `car.seats`
- `trunkLiters` → `car.trunkLiters`
- `trunkMaxLiters` → `car.trunkMaxLiters`
- `frunkLiters` → `car.frunkLiters`
- `isofixCount` → `car.isofixCount`
- `towWeightKg` → `car.towWeightKg`
- `roofLoadKg` → `car.roofLoadKg`
- `lengthMm` → `car.lengthMm`
- `powerHp` → `car.powerHp`
- `zeroToHundredSec` → `car.zeroToHundredSec`
- `euroNcapStars` → `car.euroNcapStars`
- `maxPriceDkk` → `effectivePriceDkk` (computed after options!)
- `warrantyYears` → `car.warrantyYears`
- `monthlyOwnerTaxDkk` → `car.monthlyOwnerTaxDkk`
- `minYear` → `car.year`

Evaluation rules:
- If the field on `car` is `undefined` or `null` (e.g., `wltpRangeKm` on a pure petrol car, or `fuelConsumptionKmL` on an EV): status = `'missed'`, `detailDa = 'Ikke relevant / ej oplyst'`.
- For `minNumber` (target `T`, actual `A`):
  - If `A >= T` → `'met'`.
  - Else compute tolerance `tol = nearMissToleranceAbs ?? (T * (nearMissTolerancePct ?? 0))`.
  - If `tol > 0 && A >= T - tol` → `'near_miss'` (e.g. 435 km when target is 450 km: `"435 km (15 km under krav)"`).
  - Else → `'missed'`.
- For `maxNumber` (target `T`, actual `A`):
  - If `A <= T` → `'met'`.
  - Else compute tolerance `tol = nearMissToleranceAbs ?? (T * (nearMissTolerancePct ?? 0))`.
  - If `tol > 0 && A <= T + tol` → `'near_miss'` (e.g. 365.000 kr. on a 350.000 kr. budget: `"365.000 kr. (+15.000 kr. over budget)"`).
  - Else → `'missed'`.

### 3.4 Enum Multi Criteria (`enumMulti`)
- `fuelType` → `selectedValues.includes(car.fuelType)`
- `bodyType` → `selectedValues.includes(car.bodyType)`
- `drivetrain` → `selectedValues.includes(car.drivetrain)`
- Empty `selectedValues` array is treated as `'met'`. Non-empty: `'met'` if included, else `'missed'`.

### 3.5 Aggregate Match Score & Sorting
- `fulfilledCount` = count of `criterionResults` with `status === 'met' || status === 'met_via_option'`.
- `nearMissCount` = count of `criterionResults` with `status === 'near_miss'`.
- `passedMustHaves` = every `criterionResult` with `mustHave === true` has `status === 'met' || status === 'met_via_option'`.
- **Must-Have Filtering:** Results returned to the main ranked list MUST have `passedMustHaves === true`. (The engine can also return total unfiltered evaluations or "closest misses" when 0 cars pass all `mustHave` rules, so the UI can explain which `Krav` blocked the results.)
- **Default Sort (`'best_match'`):**
  1. `fulfilledCount` descending
  2. `nearMissCount` descending
  3. `effectivePriceDkk` ascending (cheapest best-matching car first!)
  4. `car.warrantyYears` descending (tie-breaker)
- Other sorts (`lowest_price`, `highest_range`, `largest_trunk`, `highest_tow`) sort by that metric first (for `passedMustHaves === true`), breaking ties by `fulfilledCount` desc then `effectivePriceDkk` asc.

---

## 4. Pareto Compromise Engine ("7 af 8" vs "6 af 8 til ≥10 % lavere pris")

This is the signature intelligence of **Find Min Næste Bil**.

### Inputs
- `allPassedMatches: MatchResult[]` (all eligible cars that satisfy `passedMustHaves === true`)
- `searchState` (`criteria`, `compromiseMinSavingsPct` default `10`, `maxCompromiseDrop` `1 | 2`)

### Algorithm
1. **Precondition:** Need at least `2` selected criteria (`totalCount >= 2`) and at least 1 eligible car (`allPassedMatches.length >= 1`).
2. **Identify the Reference Benchmark (`baseMatch`):**
   - Let `topFulfilled = max(m.fulfilledCount for m in allPassedMatches)`.
   - If `topFulfilled < 2`, no meaningful compromise exists — return `[]`.
   - Among cars with `m.fulfilledCount === topFulfilled`, pick the **cheapest** car (`min effectivePriceDkk`) as `baseMatch`.
     - *(Why cheapest at `topFulfilled`? Because if you can already get 7/8 for 360.000 kr., suggesting a 6/8 car for 350.000 kr. is NOT a real 10% saving — you compare against the cheapest way to achieve `topFulfilled`!)*
3. **Find Candidate Compromises:**
   - Consider every `alt` in `allPassedMatches` (excluding `baseMatch.car.id`) where:
     - `alt.fulfilledCount < topFulfilled` AND `alt.fulfilledCount >= topFulfilled - searchState.maxCompromiseDrop`
     - `alt.effectivePriceDkk < baseMatch.effectivePriceDkk`
   - Compute:
     - `savingsDkk = baseMatch.effectivePriceDkk - alt.effectivePriceDkk`
     - `savingsPct = (savingsDkk / baseMatch.effectivePriceDkk) * 100`
   - Filter: `savingsPct >= searchState.compromiseMinSavingsPct` (default `>= 10%`).
   - Identify `criteriaDropped`: the exact criterion IDs that `baseMatch` fulfilled (`met` / `met_via_option`) AND `alt` did NOT fulfill (`near_miss` / `missed`).
     - Also ensure `criteriaDropped.length >= 1 && criteriaDropped.length <= searchState.maxCompromiseDrop`.
     - Verify none of `criteriaDropped` is a `mustHave` criterion (already guaranteed since `alt.passedMustHaves === true`, double-checked defensively).
4. **Pareto Dominance Pruning:**
   - Discard any candidate `A` if another candidate `B` achieves `B.fulfilledCount >= A.fulfilledCount` AND `B.effectivePriceDkk <= A.effectivePriceDkk` (strictly better in at least one dimension) AND drops a subset of (or fewer) criteria.
   - Deduplicate by dropped-criteria signature (keep the cheapest / highest-value alternative per unique `criteriaDropped` set, so the user sees diverse trade-off choices — e.g. dropping `sunroofOpenable` vs dropping `towWeightKg` — rather than 3 trims all dropping the same feature).
5. **Rank & Format Top Suggestions (max 3–4):**
   - Sort remaining Pareto-optimal compromises by:
     1. Fewer `criteriaDropped.length` first (prefer dropping 1 wish over 2)
     2. Higher `savingsPct` descending
     3. Higher `alt.fulfilledCount` descending
   - Generate crisp, natural Danish `explanationDa`:
     - Single drop: `"Giv slip på ${label} og spar ${formatDkk(savingsDkk)} (-${Math.round(savingsPct)} %) med ${carName} (${alt.fulfilledCount} af ${alt.totalCount} ønsker)."`
     - Two drops: `"Giv slip på ${label1} og ${label2} og spar ${formatDkk(savingsDkk)} (-${Math.round(savingsPct)} %) med ${carName} (${alt.fulfilledCount} af ${alt.totalCount} ønsker)."`

### Edge-Case Bonus: Same-Model Trim Step-Down
Because cars are modeled at **trim level** (e.g., Kia EV3 GT-Line vs Long Range, Skoda Elroq 85 vs 60, VW ID.4 Pro vs Pure), the Pareto engine naturally discovers both **cross-brand savings** AND **same-model trim step-downs** (e.g. stepping down one trim saves 45.000 kr. by dropping `sunroofOpenable` or `headUpDisplay`)!

---

## 5. URL-Sharing Codec Specification (`src/engine/urlCodec.ts`)

Goal: Shareable, bookmarkable, human-readable query strings that survive reloads and stay short for SMS/Slack/Teams sharing.

### Query Parameters
- `m`: `MarketMode` (`new` | `used` | `both`) — omitted if default (`both`).
- `s`: `SortOption` (`best_match` | `lowest_price` | `highest_range` | `largest_trunk` | `highest_tow`) — omitted if default (`best_match`).
- `cp`: `compromiseMinSavingsPct` integer (e.g. `15`) — omitted if default (`10`).
- `cd`: `maxCompromiseDrop` (`1` | `2`) — omitted if default (`1`).
- `c`: Comma-separated list of compact criterion tokens:
  - Format: `<criterionId>[!]:<encodedValue>`
  - `!` immediately after `<criterionId>` denotes `mustHave: true`.
  - Encoded values:
    - `boolean`: omitted `:1` or explicit `1` (e.g. `heatPump` or `sunroofOpenable!`)
    - `minNumber` / `maxNumber`: number (e.g. `wltpRangeKm:450`, `trunkLiters!:500`, `maxPriceDkk:350000`)
    - `enumMulti`: pipe-separated values (e.g. `fuelType!:el|phev`, `bodyType:suv|stationcar`)
- `cmp`: Optional comma-separated car IDs currently pinned for comparison (max 3), e.g. `cmp=skoda-elroq-85-2025,kia-ev3-lr-2025`.

### Example URL
`?m=new&c=fuelType!:el,trunkLiters!:470,wltpRangeKm:450,heatPump,sunroofOpenable`

### Resilience Rules
- Unknown `criterionId`s or malformed numeric values are silently ignored on decode (never crash).
- Duplicate `criterionId`s keep the last valid occurrence.
- Invalid `marketMode` / `sortBy` fall back to `DEFAULT_SEARCH_STATE`.
- `encodeSearchState(state, compareIds?)` returns `''` when state equals defaults and no cars are compared.

---

## 6. File Ownership Table (Swarm Coordination)

| Owner | Files / Directories | Must NOT Touch |
|---|---|---|
| `@architect` | Project config (`package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `public/*`), `src/config/appConfig.ts`, `src/index.css`, `src/types/*`, `src/data/criteria.ts`, `src/data/cars/index.ts`, `docs/DESIGN.md`, `docs/SPEC.md` | `src/data/cars/ev.ts`, `src/data/cars/ice-hybrid.ts`, `src/engine/*`, `src/components/*` (after initial stubs) |
| `@design-director` | `src/components/visuals/*`, Visual Craft & Motion section in `docs/DESIGN.md` | `src/types/*`, `src/data/*`, `src/engine/*` |
| `@data-ev` | `src/data/cars/ev.ts`, optional `docs/sources-ev.md` | `src/types/*`, `src/data/criteria.ts`, `src/data/cars/ice-hybrid.ts`, `src/engine/*`, `src/components/*` |
| `@data-ice-hybrid` | `src/data/cars/ice-hybrid.ts`, optional `docs/sources-ice-hybrid.md` | `src/types/*`, `src/data/criteria.ts`, `src/data/cars/ev.ts`, `src/engine/*`, `src/components/*` |
| Engine worker | `src/engine/*` + unit tests (`src/engine/*.test.ts`) | `src/data/cars/ev.ts`, `src/data/cars/ice-hybrid.ts`, `src/components/*` |
| UI workers | `src/components/criteria/*`, `src/components/results/*`, `src/components/compare/*`, `src/App.tsx` | `src/data/cars/ev.ts`, `src/data/cars/ice-hybrid.ts`, `src/types/*`, `src/components/visuals/*` |
