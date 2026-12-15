# Design System V2 — Awwwards Carbon Showroom ("Find Ronni's næste bil")

> **Creative Shift (V1 → V2):** Farvel til "pæn bank/beige-stil" — goddag til et **modigt, kinetisk, Awwwards-inspireret moderne bil-showroom** (tænk *Porsche Experience / Polestar Digital Studio / Linear / Apple Car Configurator* med dyb **Carbon/Obsidian-kontrast**, glødende **Ember-orange** spare-highlights, **Electric Emerald** topmatch-accents, ikonisk **Burnout-dæklogo med flammer** og et skarpt farvekodet **mini-ikon på hvert eneste krav og tilvalg**).

---

## 1. Signatur-identitet & Brand Mark

### Flammende Hjulspand-logo (`BurnoutLogo` + `public/favicon.svg`)
- **Komponent:** `import { BurnoutLogo } from '../visuals'`
- **Motivet:** Performance-bildæk med udskåret mønster, 5-egers split titanium-fælg, glødende ember-bremsekaliber, opvarmede asfalt-hjulspandspor, subtil røg og stiliserede 3-lags flammer (`#FF3D00 → #FF5A1F → #F59E0B → #FEF08A`) der skyder ud fra bagenden af hjulspandet.
- **Hover-kinetik:** Ved hover på logoet (eller parent `.group`) spinner 5-egers fælgen glidende (`720ms linear`) mens flammerne blusser let op og gnisterne pulserer — 100 % pauseret under `prefers-reduced-motion: reduce`.
- **Placering:**
  - `HeaderHero.tsx` (hoved-hero): `<BurnoutLogo variant="mark" size="lg" animated />` direkte til venstre for `<h1>Find Ronni's næste bil</h1>`.
  - Sticky kompakt topbar ved scroll: `<BurnoutLogo variant="badge" size="sm" animated={false} />`.
  - Browser-fane / PWA: `public/favicon.svg` (allerede opdateret til det matchende Obsidian + Burnout-emblem!).

---

## 2. V2 Farve- & Kontrastsystem ("Obsidian & Ember Showroom")

Designet skaber **dramatisk, energisk dybde** ved at sætte mørke **Carbon/Obsidian-scener** (Hero + Smart Kompromis Bento-showcase + Pareto Telemetry) op imod knivskarpe, luftige **Alabaster/Porcelain-kort** med tydelig 3D-dybde og farvekodede mikro-ikoner.

| Rolle | Token / Hex | Brug i V2 |
|---|---|---|
| **Obsidian Stage** | `#0B0F14` → `#121923` | Hero-backdrop, Smart Kompromis Bento-kort, `ParetoValueChart` (`theme="obsidian"`), Compare-header |
| **Obsidian Surface** | `#141C27` / `rgba(255,255,255,0.05)` | Glassmorphic indre kort i hero & Smart Kompromis Bento |
| **Obsidian Border** | `rgba(255, 255, 255, 0.10)` | Skarp 1px lys-kant på mørke paneler + ember/emerald top-hairline |
| **Showroom Canvas** | `#F3F5F8` | Køligere, skarpere showroom-gulv (erstatter varm beige `#F7F8F6`) så hvide bilkort popper |
| **Showroom Card** | `#FFFFFF` | Bilkort & kriteriesidebar med subtil kant `#E2E8F0`, hover-løft og lysende border-glow |
| **Ember Accent** | `#FF5A1F` (glow) / `#EA580C` (text-light) / `#FF854F` (text-dark) | **Smart Kompromis / Spar X kr.**, Burnout-flammer, trækvægt/vinterpakke-ikoner, primær opmærksomhed |
| **Molten Amber** | `#F59E0B` / `#FBBF24` | Sekundær spare-glød, nær-ved (`near_miss`), lynladning, soltag |
| **Electric Emerald** | `#10B981` (dark) / `#059669` (light) | **100 % match**, Pareto værdi-front, Elbil-studiebelysning, opfyldte krav |
| **Deep Teal / Spruce** | `#0F766E` / `#14B8A6` | Stærke matches (`≥ 75 %`), sekundære handlinger, aktive filter-knapper |
| **Cobalt / Violet** | `#0284C7` / `#6366F1` | Plads/praktik-ikoner (sky/cobalt) og kørsel/sikkerhed-ikoner (violet/indigo) |

---

## 3. Ekspressiv Typografi

- **Display-overskrifter (`h1`, Bento-tal, DKK-priser, MatchScoreRing):**
  - Anbefalet font-opgradering (hvis `@architect` installerer pakken i næste runde): `npm install @fontsource-variable/space-grotesk` (alternativt `@fontsource-variable/plus-jakarta-sans` eller `Inter Variable` med `font-bold tracking-[-0.03em]`).
  - CSS-variabel i `src/index.css`:
    ```css
    --font-display: "Space Grotesk Variable", "Inter Variable", system-ui, sans-serif;
    ```
  - **Hero `<h1>`:** `2.125rem` (`34px`) på desktop / `1.625rem` (`26px`) på mobil, `font-bold`, `tracking-[-0.03em]`, ren hvid (`#FFFFFF`) på Obsidian Hero.
  - **Priser & sparebeløb:** Altid `font-bold tabular-nums tracking-[-0.025em]` — store, modige tal (`319.995 kr.`, `-45.000 kr.`).
- **Brødtekst & kontroller:** `Inter Variable` (skarp, høj-kontrast scanbarhed i Operate-mode).

---

## 4. Komponent-opgradering (Handlingsplan til `@frontend-criteria` & `@frontend-results`)

### A. `HeaderHero.tsx` (`@frontend-criteria`)
1. Brug `<HeroBackdrop variant="showroom" theme="obsidian">` (nu default!) — skift hero-teksten til høj-kontrast mørk-scene styling:
   - Logo: `<BurnoutLogo variant="mark" size="lg" animated />` ved siden af `<h1 className="text-white ...">{resolvedTitle}</h1>`.
   - Undertitel: `text-slate-300` (bevar "afdækkende søgning"-USP'en!).
   - Badges i hero: glassmorphic mørke pills (`bg-white/8 border-white/15 text-slate-200` + lille `#FF5A1F` / `#10B981` live-dot).
   - **Market Mode segmented control:** Dark glass pill-bar (`bg-white/8 border-white/15 backdrop-blur-md`) med aktiv tab i skarp `bg-white text-[#0B0F14] font-semibold` (eller `#10B981`/`#FF5A1F`) så den popper sindssygt flot på Obsidian!
   - **"Del søgning"-knap:** `bg-[#FF5A1F] hover:bg-[#EA580C] text-white` eller crisp dark glass med ember-kant (`border-[#FF5A1F]/45 bg-[#FF5A1F]/15 text-white hover:bg-[#FF5A1F]/25`).
2. **Sticky kompakt sub-header ved scroll:** Mørk frosted glass (`bg-[#0B0F14]/90 backdrop-blur-md border-b border-white/10 text-white`) med `<BurnoutLogo variant="badge" size="sm" animated={false} />` så hele top-oplevelsen hænger sammen som ét Awwwards-design!

### B. `CriterionIcon` overalt (`@frontend-criteria` & `@frontend-results`)
`import { CriterionIcon, CategoryIcon } from '../visuals'`
- **I `CategoryShelf.tsx` (kategorier):** Brug `<CategoryIcon category={cat.id} size={15} withBadge />` i alle 5 kategori-headers, og `<CriterionIcon criterionId={c.id} size={14} withBadge />` foran HVERT enkelt af de 51+ krav i listen!
- **I `CriterionSearchBar.tsx` (søgeforslag):** Vis `<CriterionIcon criterionId={c.id} size={14} withBadge />` til venstre for hvert søgeresultat — så `soltag`, `træk`, `varmepumpe`, `360°-kamera`, `bagagerum` genkendes på 50 millisekunder!
- **I `ActiveCriteriaList.tsx` (valgte krav-chips):** Vis `<CriterionIcon criterionId={item.criterionId} size={13} tone={item.mustHave ? 'current' : 'auto'} />` i hver aktiv chip.
- **I `CarMatchCard.tsx` & `CarDetailModal.tsx`:**
  - Vis `<CriterionIcon criterionId={res.criterionId} size={13} />` i hver kriterie-pill (`met`, `met_via_option`, `near_miss`, `missed`).
  - **VIGTIGT — i `"Kræver tilvalg"`-boksen:** Vis `<CriterionIcon criterionId={opt.criterionId} size={14} withBadge />` ud for HVERT tilvalg (f.eks. åbent soltag-ikon + `+15.000 kr.`, træk-ikon + `+9.990 kr.`)!
- **I `SmartCompromiseBanner.tsx`:** Vis `<CriterionIcon criterionId={droppedId} size={13} tone="dark" />` i "Du undværer"-chipsene!

### C. Dramatisk Bento "Kloge Kompromiser"-Showcase (`SmartCompromiseBanner.tsx` — `@frontend-results`)
- Skift banneret fra flad lys amber-boks til et **dramatisk mørkt Obsidian Bento-kort**:
  - Container: `rounded-[20px] border border-white/12 bg-gradient-to-br from-[#0B0F14] via-[#111824] to-[#161E2C] text-white shadow-[0_20px_50px_rgba(11,15,20,0.22)]` med en tynd ember-top-accent (`border-t` eller 1px gradient-linje `#FF5A1F → #F59E0B → #10B981`).
  - **Venstre Bento-modul (Benchmark — Billigste X/Y):** Glas-panel (`bg-white/[0.04] border-white/10`) med `<CarSilhouette {...extractCarVisualProps(base.car)} theme="dark" size="sm" />` og `<MatchScoreRing fulfilled={...} total={...} surface="dark" size="sm" />`.
  - **Højre Bento-modul (Smart Kompromis — Spar X kr.):** Ember-tinted glas-panel (`bg-[#FF5A1F]/[0.10] border-[#FF5A1F]/35`) med stor ember spare-badge (`Spar 56.990 kr. · -16 %`), `<CarSilhouette theme="dark" />`, `<MatchScoreRing variant="compromise" surface="dark" />`, og `<CriterionIcon tone="dark" />` på de udeladte ønsker!
  - **Nederst i Bento-showcasen:** `<ParetoValueChart theme="obsidian" ... />` (nu default!) integreres sømløst i samme mørke cockpit-univers!

### D. Luftige, Taktile Showroom-bilkort (`CarMatchCard.tsx` — `@frontend-results`)
- Hvide, knivskarpe kort på `#F3F5F8` showroom-gulv (`bg-white rounded-[18px] border border-slate-200/90 shadow-[0_2px_10px_rgba(15,23,42,0.04)]`).
- **3D Showroom Hover:** `transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-[0_14px_34px_rgba(15,23,42,0.09)]` (kombineret med `group`, så `CarSilhouette` automatisk løfter sig subtilt inde i kortet!).
- **Bil-scene (Showroom Pedestal):** Læg `<CarSilhouette {...extractCarVisualProps(car)} size="md" interactive />` i en subtil lys showroom-ramme (`rounded-[14px] bg-gradient-to-b from-[#F8FAFC] to-[#EEF2F6] border border-slate-200/60 px-3 py-2`) så bilsilhuettens studiebelysning og gulvrefleksion virkelig træder frem!
- **Afdækkende besparelseslinje på kortet:** Når en bil er billigere end billigste top-match (`Opfylder 4 af 5 · 20.000 kr. billigere...`), brug varm ember-tint (`bg-[#FFF7ED] border-[#FDBA74]/70 text-[#9A3412]`) ved kompromis-tærskel og frisk emerald-tint (`bg-[#ECFDF5] border-[#A7F3D0] text-[#065F46]`) ved tæt alternativ.

---

## 5. Visuals API-ændringer i V2 (100 % bagudkompatibel)

Alle eksisterende props virker uændret — V2 tilføjer nye komponenter og valgfrie `theme`/`surface`-props:

| Komponent | Nye V2-muligheder |
|---|---|
| `BurnoutLogo` *(NY)* | `variant?: 'mark' \| 'badge'`, `size?: 'sm' \| 'md' \| 'lg' \| 'xl'`, `animated?: boolean`, `label?: string` |
| `CriterionIcon` *(NY)* | `criterionId: KnownCriterionIconId \| string` (58+ mapper inkl. 12 custom bil-SVGs), `size?: number`, `withBadge?: boolean`, `tone?: 'auto' \| 'current' \| 'light' \| 'dark'` |
| `CategoryIcon` *(NY)* | `category: CriterionCategory`, `size?: number`, `withBadge?: boolean`, `tone?: 'auto' \| 'current' \| 'light' \| 'dark'` |
| `HeroBackdrop` & `ShowroomHero` | `theme?: 'obsidian' \| 'light'` (default `'obsidian'`); `ShowroomHero` viser `BurnoutLogo` direkte ved H1 |
| `ParetoValueChart` | `theme?: 'obsidian' \| 'light'` (default `'obsidian'`), electric emerald frontier + ember kompromis-zone, 0 overlappende/afskårne labels |
| `CarSilhouette` | `theme?: 'light' \| 'dark'` (default `'light'`), skarpere studiebelysning + bremsekaliber-accent i fælgene |
| `MatchScoreRing` | `surface?: 'light' \| 'dark'` (default `'light'`), electric emerald + ember-orange instrument-farver |
| `SpecMeter` (+ `Range/Charge/Trunk/Tow`) | `surface?: 'light' \| 'dark'`, nye `ember`- og gradient-bjælker; bevarer 2-linjers `compact` layout til 390px mobil |

---

## 6. Guardrails (Awwwards uden støj)
- **Kontrast først:** Alle mørke Obsidian-overflader bruger minimum `#CBD5E1` / `#FFFFFF` til brødtekst og `#94A3B8` kun til sekundære metadata (`≥ 4.5:1` på `#0B0F14`).
- **Ingen billig neon-kaos:** Ember (`#FF5A1F`) reserveres til **logoets ild + Smart Kompromis / besparelser**; Emerald (`#10B981`) reserveres til **topmatch + el-energi + værdifront**.
- **Fuld `prefers-reduced-motion`:** Hjulspand, flamme-flicker, lysstråle, ring-animation og kort-løft slås rent fra ved `reduce`.
- **Mobil-sikkerhed (390px):** `SpecMeter` forbliver 2-linjers i `compact`-mode, `ParetoValueChart` holder alle labels inden for viewBox, og `BurnoutLogo` skalerer skarpt ned til `size="sm"`.
