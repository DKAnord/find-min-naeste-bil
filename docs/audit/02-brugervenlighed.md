# Usability-, Brugerflow- & Tilgængelighedsaudit ("Brugervenlighed")

**Produkt:** *Find Ronni's næste bil* (`/config/workspace/find-min-naeste-bil`)  
**Auditor:** `audit-ux-2` (Brugervenlighed, interaktion & A11y)  
**Testet live mod:** `http://127.0.0.1:4173/` i headless Chromium (Desktop `1440×900` og Mobil `390×844`) + kildekodegennemgang af `src/App.tsx`, `src/components/**`, `src/engine/urlCodec.ts` og `src/config/appConfig.ts`.  
**Dato:** 2026-12-15

---

## Samlet vurdering & Score

| Dimension | Score (1–10) | Kort dom |
|---|---:|---|
| Førstehåndsindtryk & mental model (0–10 sek.) | **7,5 / 10** | Konceptet *"afdækkende søgning"* er tydeligt og stærkt, men første bilkort ligger under folden (desktop `y=1005px`, mobil `y=1789px`) pga. dobbelte presets og tung top. |
| Søgning & kriterie-opbygning | **6,5 / 10** | Danske hverdagsord (`soltag`, `hundebur`, `campingvogn`, `varmepumpe`, `ratvarme`) virker stærkt, men den live kørende build tilføjer **forkert enum-valg** ved `benzin`/`diesel`/`bybil`/`forhjulstræk`, og `"500 km"` snapper til `510 km` / `500 L`. |
| Redigering, `Ønske` ↔ `Skal have` & nulstilling | **8,0 / 10** | 1-kliks lås og hurtigvalg er intuitive, men ny-tilføjede numeriske krav har en **dobbeltklik-bug** for at lukke igen. |
| Resultater, Smart Kompromis & Pareto-graf | **6,5 / 10** | Kompromis-kort, 10 %-slider og `"Sammenlign de to"` skaber ægte "aha!"-værdi, men klik på en Pareto-prik forbi `PAGE_SIZE=24` **scroller forkert og forsvinder fra DOM'en efter 3,6 sek.** |
| Favoritter, delbar URL, modaler & A11y | **6,5 / 10** | Delbar URL gendanner kriterier, marked, sammenligning, slider og `?navn=`, men mister `"Mest værdi for pengene"`-sortering. Modaler mangler focus trap/fokus-flyt, og 18 lukkede accordion-knapper er tabbare. |
| Mobil-ergonomi (`390×844`) | **7,0 / 10** | 0 px horisontal overflow og nul overlap mellem floating CTA og CompareDrawer! Men `CompareModal` mangler sticky label-kolonne, `SmartCompromiseBanner` er `1.242px` høj, og mange knapper er `23–30px`. |
| **Samlet Brugervenligheds-score** | **7,0 / 10** | **Stærkt kernekoncept og høj visuel ro — men 2 kritiske P0-interaktionsfejl og konkrete A11y/mobil-huller skal lukkes før deling med Ronni.** |

*(Note: I parallel Fase 3 har `@frontend-criteria` allerede rettet nogle af punkterne fra den live kørende preview-build på `:4173` — nedenfor er det markeret eksplicit, hvad der stadig er åbent i nuværende kildekode vs. delvist adresseret.)*

---

## Gennemgang opgave for opgave (som førstegangsbrugeren Ronni)

### Opgave 1 — De første 10 sekunder (kold landing)
- **Hvad der virker godt:**
  - Titlen *"Find Ronni's næste bil"* + undertitlen forklarer straks, at værktøjet viser både bedste match og billigere 4-af-5-alternativer.
  - Markedsvælgeren (`Ny bil` / `Let brugt (1–3 år)` / `Begge`) og `Del søgning` er lette at spotte i øverste højre hjørne.
  - 0 px horisontal overflow på både `1440×900` (`scrollWidth: 1425`) og `390×844` (`scrollWidth: 390`).
- **Hvad der skaber friktion:**
  - **Første bilkort er under folden på både Desktop og Mobil:** På `1440×900` starter første bilkort ved `y = 1005px` (`firstCardVisibleAboveFold: false`), og på `390×844` starter det først ved `y = 1789px`.
  - **Dobbelte presets & dobbelt forklaring:** På desktop vises alle 4 hurtigstart-presets *både* i venstre sidebar (`aside`, `y=559px`) *og* igen i stort grid i hovedkolonnen (`y=508px`), og *"Afdækkende søgning"* forklares tre steder samtidig. *(Delvist adresseret i Fase 3 af `@frontend-criteria` / `@frontend-results`.)*
  - **Dansk genitiv-inkonsistens:** Default-titlen i `src/config/appConfig.ts` er `"Find Ronni's næste bil"` (engelsk apostrof), mens `?navn=Ronni` genererer `"Find Ronnis næste bil"` (korrekt dansk genitiv uden apostrof).

---

### Opgave 2 — Søgning & kriterier med danske hverdagsord
Live-testet i søgefeltet (`CriterionSearchBar`) på 24 almindelige danske søgeord:

| Søgeord | Topresultat i live build (`:4173`) | Vurdering |
|---|---|---|
| `soltag` | `Soltag der kan åbnes` + `Glastag / panorama` | **Fremragende** — forklarer straks forskellen på åbent soltag vs. fast glastag. |
| `træk` | `Trækvægt (min.)`, `Trækhjul`, `Svingbart træk` | **Godt** — alle relevante valg øverst. |
| `hundebur`, `barnevogn` | `Bagagerum (min.)` (og `El-bagklap` på `barnevogn`) | **Fremragende** — hverdagsdansk oversættes direkte til liter/udstyr. |
| `campingvogn` | `Trækvægt (min.)`, `V2L (230V)` | **Fremragende**. |
| `varmepumpe`, `ratvarme`, `bakkamera`, `billig`, `head-up`, `adaptiv fartpilot` | Præcist #1-match med 1 klik | **Fremragende**. |
| `7 sæder` | `Antal sæder (min.)` med badge `Min. 7 sæder` | **Godt** (dog vises støj-forslag #2 `Bagagerum` og #3 `Sædevarme foran`). |
| `500 km` | #1 `WLTP-rækkevidde (Min. 500 km)`, #2 `Realistisk rækkevidde (Min. 510 km)`, #3 `Bagagerum (Min. 500 L)` | **Fejl:** `Realistisk rækkevidde` snapper `500` til **`510 km`** (pga. `min: 50, step: 20` → `50 + 23*20 = 510`), og `Bagagerum` foreslår `Min. 500 L` trods enheden `km`. |
| `300.000 kr` | #1 `Maks. pris (300.000 kr.)`, #2 `Trækvægt`, #3 `Svingbart træk` | **Støj:** `"kr"` ramte substring `"krog"` i live build (ordgrænser løst i Fase 3). |
| `benzin`, `diesel`, `bybil`, `forhjulstræk`, `stationcar` | Finder rigtigt kriterium, men Enter tilføjer **forkert værdi**! | **P0-fejl i live build:** `"benzin"` → tilføjer `Elbil` (`?c=fuelType:el`)! `"diesel"` → `Elbil`! `"bybil"` → `Stationcar + SUV`! `"forhjulstræk"` → `Firehjulstræk (AWD)`! |
| `skoda` | `0 resultater` i live build | *(Nyt `brand`-kriterium + `parseSuggestedEnumValue` tilføjet i Fase 1/3, men se P0-note nedenfor om aliaser som `phev`, `awd`, `4x4`, `suv`, `el`.)* |

---

### Opgave 3 — Redigering, `Ønske` ↔ `Skal have`, fjern & nulstil
- **Hvad der virker godt:**
  - Tryk `Enter` på `"500 km"` tilføjer `WLTP-rækkevidde` med værdien `500`, synkroniserer straks URL til `?c=wltpRangeKm:500`, og udvider panelet så man kan finjustere.
  - Stepper (`-` / `+`) opdaterede straks fra `500` → `525 km`.
  - 1-kliks lås `Ønske` → `Skal have` opdaterede straks til `?c=wltpRangeKm!:525` og viste `"30 bilvarianter matcher dine krav"`.
  - Fjern enkelt krav (`×`) og `Nulstil alle` virker rent og rydder query string til `""`.
- **Fundet bug (stadig åben i nuværende kildekode!):**
  - **Dobbeltklik-bug på lukning af ny-tilføjet numerisk kriterium (`ActiveCriteriaList.tsx`):** Når et numerisk kriterium netop er tilføjet, er det åbent via fallback `expandedIds[id] ?? id === lastAddedId` (`aria-expanded="true"`). Første klik på headeren kalder `setExpandedIds(prev => ({ ...prev, [id]: !prev[id] }))`, hvor `!undefined === true` — så **panelet forbliver åbent efter 1. klik** (`afterFirstCollapseClick: "true"`), og lukker først ved 2. klik (`afterSecondCollapseClick: "false"`).

---

### Opgave 4 — Resultater, Smart Kompromis & Pareto-graf
Testet live med preset *Familie-elbil* (8 kriterier) og ved at låse `Skal have` op (108 biler i listen > `PAGE_SIZE=24`):
- **Hvad der virker godt:**
  - `SmartCompromiseBanner` viser krystalklart: *"Opfylder 7 af 8 kriterier (du undværer åbent soltag) — men er 13 % billigere med Tesla Model 3 RWD (Highland) (spar 44.990 kr.)"*.
  - Træk i `10 %`-slideren opdaterer kompromiserne øjeblikkeligt: ved `5 %` dukker 2 kompromis-faner op (`Uden åbent soltag -13 %`, `Uden wltp-rækkevidde -6 %`); ved `20 %` skjules banneret pænt og en `"Pris-graf"`-knap dukker op i værktøjslinjen.
  - `"Sammenlign de to"` åbner `CompareModal` direkte med de 2 biler side om side (og `Escape` lukker den).
  - `"Fjern 'Åbent soltag'"` fjerner kravet i ét klik (8 → 7 krav).
- **Kritiske fund:**
  1. **P0 — Klik på Pareto-prik forbi `PAGE_SIZE=24` fejler med dobbelt-bug (`App.tsx` + `ResultsList.tsx`):**
     - Live-testet på `Tesla Model 3 RWD (Highland)` (uden for top 24 ved sortering på trækvægt):
       - Liste udvides midlertidigt fra `24` → `50` kort, men `window.requestAnimationFrame` i `App.tsx` skyder for tidligt (`scrollImmediatelyAfter: 107`, `inViewportAfterClick: false`).
       - **Endnu værre:** Efter **3,6 sekunder** nulstiller `highlightTimerRef` `highlightedCarId` til `null`. Fordi `ResultsList.tsx` kun beregner `effectiveLimit` midlertidigt ud fra `highlightedIndex`, **skrumper listen tilbage til `24` kort og sletter den bil, Ronni lige stod og kiggede på, ud af DOM'en** (`cardsAfter4s: 24`, `stillInDomAfter4s: false`)!
  2. **P2 — Ingen fortryd-mulighed ved `"Fjern 'Åbent soltag'"`:** Klikket fjerner straks kravet og genberegner hele listen uden en `"Fortryd"`-toast.
  3. **P2 — Små bogstaver på akronymer i kompromis-fane:** Ved `5 %`-slider viste fanen `"Uden wltp-rækkevidde -6 %"` (småt `wltp` pga. `.toLowerCase()` i `SmartCompromiseBanner.tsx` linje 154). *(Planlagt rettet i Fase 3.)*

---

### Opgave 5 — Favoritter, delbar URL, modaler & tastatur/A11y
Testet live ved at konfigurere `?navn=Ronni` + `Ny bil` + `14 %` kompromis-slider + 2 sammenligningsbiler + `Mest værdi for pengene`-sortering, klikke `Del søgning` og indlæse URL'en i en **helt ny fane**:
- **Hvad der virker godt:**
  - `Del søgning` kopierer link og viser tydelig toast (`role="status"`).
  - I en frisk fane gendannes `?navn=Ronni`, `m=new` (`Ny bil`), `cp=14` (`14 %`), `c=...` (kriterier + `!`-låse) og `cmp=...` (2 biler i `CompareDrawer`) **100 % pålideligt**.
  - Både `Escape`-tast og klik på mørk backdrop lukker `CarDetailModal`, `CompareModal` og `MobileCriteriaDrawer`.
- **Fundne mangler (alle stadig åbne i nuværende kildekode):**
  1. **`"Mest værdi for pengene"`-sortering (`best_value`) går tabt i delte links:** I `ResultsList.tsx` (linje 114) gemmes `useValueSort` kun i lokal komponent-state og aldrig i `searchState.sortBy` / `urlCodec.ts`. Ved genindlæsning i ny fane faldt sorteringen tilbage til `best_match` (`sortValue: "best_match"`).
  2. **Ingen fokus-håndtering eller focus trap i modaler/drawers:** Live målt når `CarDetailModal` åbnes: `focusInsideDetail: false` (`activeElement` er `BODY`). Samme i `MobileCriteriaDrawer` (`focusInsideDrawer: false`) og `CompareModal`. Tastaturbrugere kan tabbe bag om modalen, og ved lukning flyttes fokus ikke tilbage til trigger-knappen.
  3. **18 usynlige knapper i lukkede accordions kan fokuseres med Tab:** `.showroom-accordion[data-open="false"]` i `CategoryShelf.tsx` og `ActiveCriteriaList.tsx` skjuler kun visuelt via `grid-template-rows: 0fr` + `overflow: hidden` — uden `inert` eller `visibility: hidden` (`hiddenAccordionFocusableCount: 18`).
  4. **Dobbelt DOM-ID (`id="compromise-min-savings"`) på mobil:** Når `MobileCriteriaDrawer` åbnes, findes der 2 elementer med `id="compromise-min-savings"` (fordi desktop `<aside className="hidden lg:block">` fortsat er mounted).
  5. **Manglende synlig fokusring & combobox ARIA:** `CriterionSearchBar` (`role="combobox"`) mangler `aria-activedescendant` + unikke `id`s på `role="option"`, og både søge-input og sort-`<select>` bruger `focus:outline-none`, som slår den globale `:focus-visible`-ring i `src/index.css` fra.
  6. **Inkonsistent favorit-tæller ved markedsskift:** `HeaderHero.tsx` tæller `activeFavoritesInMode` (kun favoritter der findes i valgt marked), mens `ResultsList.tsx` linje 264 viser `favoriteIds.size` (alle favoritter på tværs af markeder).
  7. **Tablist-semantik & skip-link:** `SmartCompromiseBanner` har `role="tablist"`/`role="tab"` uden `aria-controls`, `role="tabpanel"` eller `ArrowLeft`/`ArrowRight`-tastaturstyring. Appen mangler også et skip-link (`Hop til resultater`).

---

### Opgave 6 — Mobil-ergonomi (`390×844`)
- **Hvad der virker godt:**
  - **Ingen overlap mellem CompareDrawer og floating filter-CTA!** `App.tsx` gemmer desktop-`CompareDrawer` med `hidden lg:block` og integrerer i stedet en kompakt `Scale`-knap (`60×44px`) direkte ved siden af `"Vælg dine krav"` (`276×44px`) i `MobileCriteriaDrawer`'s flydende bundlinje (`compareDrawerVisibleOnMobile: false`).
  - `MobileCriteriaDrawer` åbner/lukker glat, viser opdateret antal (`"Vis 108 matchende biler"`) i den store `48px` bund-CTA, og har **0 px horisontal overflow** både før og efter valg af preset.
- **Fundne ergonomiske problemer:**
  1. **`CompareModal` på 390px har ingen sticky label-kolonne (`CompareModal.tsx`):** Tabellen er `672px` bred i en `388px` container (`needsHorizontalScroll: true`), første kolonne har `position: static` og scroller væk, og brugeren får ingen visuel indikator om at man kan swipe sidelæns.
  2. **For små trykmål (< 40–44px):** Live målt i `MobileCriteriaDrawer` / `ActiveCriteriaList`: `44` knapper under `40px` højde (f.eks. `Ønske`/`Skal have` `28px`, `Fjern ×` `28×28px`, enum-piller `27px`, `Prøv:`-forslag `23px`, `Vis alle X i kategorien` `17px`, sticky bar `Alle biler` `26px`). På bilkort er handlingsknapperne `36px` høje. *(Delvist forbedret i Fase 3 — bl.a. steppere øget til `36×36px`, men `Ønske`, `×`, quick-picks og `Prøv:`-piller bør op på min. `36–40px` på `<lg`.)*
  3. **`SmartCompromiseBanner` er `1.242px` høj på 390px mobil:** Med aktivt preset skubbes bilkort #1 helt ned til `y = 1866px` — primært fordi `ParetoValueChart` er åben som standard på mobil (hvor SVG'en klemmes ned til `290×117px` og hover-tooltips ikke fungerer naturligt ved touch-tap).
  4. **Dobbelt `"Nulstil"`-knap i `MobileCriteriaDrawer`:** Både drawer-headeren (`Nulstil`) og `ActiveCriteriaList` (`Nulstil alle`) viste nulstil-knapper. *(Allerede rettet i Fase 3 med `hideResetButton={true}`.)*

---

## Prioriteret handlingsplan (P0 / P1 / P2)

### P0 — Skal rettes før udgivelse til Ronni

1. **Bevar udvidet `visibleLimit` & fix scroll-timing ved klik på Pareto-prik forbi `PAGE_SIZE=24`**
   - **Filer:** `src/components/results/ResultsList.tsx` (linje 115, 170–176) og `src/App.tsx` (linje 299–321).
   - **Problem:** Når brugeren klikker en bil på plads #25+ i Pareto-grafen, scroller `requestAnimationFrame` før kortet er renderet, og efter `3.600 ms` sletter `setHighlightedCarId(null)` kortet fra DOM'en igen!
   - **Løsning:** Tilføj en `useEffect` i `ResultsList.tsx`: når `highlightedIndex >= visibleLimit`, kald `setVisibleLimit((prev) => Math.max(prev, highlightedIndex + 4))` så kortet **forbliver synligt permanent**, og flyt `scrollIntoView({ behavior: 'smooth', block: 'center' })` ind i en `useEffect` i `ResultsList.tsx` der udløses efter `visibleMatches` indeholder `highlightedCarId` (evt. med dobbelt `requestAnimationFrame` eller `scroll-margin-top: 76px` på `<article id="car-card-...">` så den sticky sub-header ikke dækker toppen af kortet!).

2. **Sikre korrekt enum-forudfyldning for ALLE hverdagsord i søgefeltet (`benzin`, `diesel`, `bybil`, `forhjulstræk`, `phev`, `awd`, `suv`)**
   - **Fil:** `src/components/criteria/searchHelpers.ts` (linje 136–160).
   - **Problem:** I live build (`:4173`) tilføjer søgning på `"benzin"` eller `"diesel"` `Drivmiddel: Elbil`, `"bybil"` tilføjer `SUV + Stationcar`, og `"forhjulstræk"` tilføjer `AWD`. I Fase 3 tilføjede `@frontend-criteria` `parseSuggestedEnumValue`, som løser præfikser på `opt.labelDa` (`benzin`, `diesel`, `stationcar`, `bybil`, `forhjulstræk`), **men** almindelige aliaser som `"phev"`, `"plug-in"`, `"el"`, `"awd"`, `"4x4"`, `"crossover"`, `"fwd"`, `"rwd"` rammer stadig ikke `optNorm.startsWith(normQuery)` og vil derfor falde tilbage på default!
   - **Løsning:** Udvid `parseSuggestedEnumValue` med en lille alias-map for `fuelType`, `bodyType` og `drivetrain` (f.eks. `el`/`elbil` → `'el'`, `phev`/`plug in` → `'phev'`, `awd`/`4x4`/`4wd` → `'awd'`, `fwd` → `'fwd'`, `rwd` → `'rwd'`, `crossover` → `'suv'`) + tjek `opt.value === normQuery`, og vis tydelig badge i dropdown'en (f.eks. `+ Benzin` i stedet for `+ Tilføj`).

---

### P1 — Høj værdi for brugeroplevelse, A11y & mobil

3. **Fix dobbeltklik-bug ved lukning af ny-tilføjede numeriske kriterier**
   - **Fil:** `src/components/criteria/ActiveCriteriaList.tsx` (linje 372–374 og 419–428).
   - **Løsning:** Skift `toggleExpand(id, currentExpanded)` til `setExpandedIds((prev) => ({ ...prev, [id]: !currentExpanded }))` (hvor `currentExpanded = expandedIds[id] ?? id === lastAddedId`).

4. **Fix numerisk enheds-validering & `500 km` → `510 km` afrunding i søgeforslag**
   - **Filer:** `src/components/criteria/searchHelpers.ts` (linje 94–122, 195) og `src/data/criteria.ts` (linje 94–99).
   - **Løsning:**
     - I `src/data/criteria.ts`: Sæt `realWorldRangeKm.numberConfig.min` til `60` (eller `40`) ved `step: 20`, så runde tal som `400 km` og `500 km` ikke snapper til `410`/`510 km`.
     - I `searchHelpers.ts`: Hvis brugerens query indeholder en eksplicit enhed (`km`, `kg`, `l`/`liter`, `kr`, `min`, `kw`, `sæder`, `år`), må `parseSuggestedNumericValue` kun returnere en foreslået værdi for kriterier med matchende enhed (så `"500 km"` aldrig foreslår `Bagagerum: Min. 500 L`).

5. **Gør `"Mest værdi for pengene"` (`best_value`) til en ægte `SortOption` i `urlCodec.ts`**
   - **Filer:** `src/types/criteria.ts`, `src/engine/urlCodec.ts` (linje 13–19), `src/components/results/ResultsList.tsx` (linje 114–137).
   - **Løsning:** Flyt `'best_value'` ind i `SortOption` og `VALID_SORT_OPTIONS` så `Del søgning` bevarer brugerens valgte sortering 100 % i nye faner.

6. **Tilføj rigtig fokus-håndtering & focus trap i alle 3 dialogs + `inert` på lukkede accordions**
   - **Filer:** `src/components/results/CarDetailModal.tsx`, `src/components/compare/CompareModal.tsx`, `src/components/criteria/MobileCriteriaDrawer.tsx`, `src/components/criteria/CategoryShelf.tsx`, `src/components/criteria/ActiveCriteriaList.tsx`.
   - **Løsning:**
     - Gem `previousActiveElement` ved åbning af modal/drawer, flyt fokus til luk-knappen eller modal-container (`tabIndex={-1}`) ved åbning, fang `Tab`/`Shift+Tab` inde i dialogen, og gendan fokus ved lukning.
     - Sæt `inert={!isOpen}` (eller `visibility: hidden` via CSS på `.showroom-accordion[data-open='false'] > .showroom-accordion-inner`) så de 18+ skjulte knapper ikke fanges i tastaturets Tab-rækkefølge.

7. **Eliminér duplikeret DOM-ID i `CompromiseSettings` + synlig fokusring & combobox ARIA**
   - **Filer:** `src/components/criteria/CompromiseSettings.tsx` (linje 76/86), `src/components/criteria/CriterionSearchBar.tsx` (linje 122–140, 205), `src/components/results/ResultsList.tsx` (linje 292–296).
   - **Løsning:**
     - Brug `const sliderId = useId()` i `CompromiseSettings.tsx` i stedet for hardkodet `id="compromise-min-savings"`.
     - Tilføj `id={`${listboxId}-opt-${idx}`}` på hvert `role="option"` og `aria-activedescendant={showDropdown && matches[highlightedIndex] ? `${listboxId}-opt-${highlightedIndex}` : undefined}` på combobox-`<input>`.
     - Erstat `focus:outline-none` på søge-input og sort-`<select>` med en tydelig `focus-visible:ring-2 focus-visible:ring-[#0F766E]/40`.

8. **Mobil-ergonomi på `CompareModal`, `SmartCompromiseBanner` og trykmål**
   - **Filer:** `src/components/compare/CompareModal.tsx`, `src/components/results/SmartCompromiseBanner.tsx`, `src/components/criteria/ActiveCriteriaList.tsx`, `src/components/criteria/CriterionSearchBar.tsx`.
   - **Løsning:**
     - `CompareModal`: Gør første kolonne smal (`w-32 sm:w-52`) og `sticky left-0 z-10 bg-surface shadow-[2px_0_6px_rgba(0,0,0,0.04)]` (eller kort-baseret visning under `640px`), så rækkelabels ikke scroller væk på 390px mobil.
     - `SmartCompromiseBanner`: Luk `ParetoValueChart` som default på `<768px` (1-klik `"Vis pris-graf"`), så bilkort #1 rykker op med ~200px på mobil og touch-brugere ikke rammer et klemt `290×117px` scatter-plot.
     - Øg mobile trykmål på `Ønske`/`Skal have`, `×` (fjern), `Prøv:`-forslag og `"Vis alle X i kategorien"` til min. `36–40px` højde under `lg`.

9. **Ensret favorit-tælleren mellem `HeaderHero` og `ResultsList`**
   - **Filer:** `src/App.tsx` (linje 340–346, 410), `src/components/results/ResultsList.tsx` (linje 248–266).
   - **Løsning:** Send `activeFavoritesCount` (eller beregn `matches.filter(m => favoriteIds.has(m.car.id)).length`) til `ResultsList`, så knapperne i sticky header og resultat-toolbar altid viser samme tal ved skift mellem `Ny bil` og `Let brugt`.

---

### P2 — Finpudsning & ekstra tryghed

10. **Fortryd-toast (`Fortryd`) efter `"Fjern '<kriterium>'"` i `SmartCompromiseBanner`**
    - **Filer:** `src/App.tsx` (`handleDropCriteria`), `src/components/results/SmartCompromiseBanner.tsx`.
    - **Løsning:** Vis en diskret 5-sekunders bund-toast: `"Fjernede Åbent soltag · [Fortryd]"`, så Ronni trygt kan afprøve kompromiser frem og tilbage uden frygt for at miste sin opsætning.
11. **Ret dansk genitiv-inkonsistens i `appConfig.ts`**
    - **Fil:** `src/config/appConfig.ts` (linje 7).
    - **Løsning:** Skift `DEFAULT_APP_TITLE` fra `"Find Ronni's næste bil"` til `"Find Ronnis næste bil"` (korrekt dansk retskrivning og 100 % konsistent med `?navn=Ronni`).
12. **Fuldfør `role="tablist"`-tastaturstyring i `SmartCompromiseBanner` + tilføj skip-link**
    - **Filer:** `src/components/results/SmartCompromiseBanner.tsx` (linje 130–166), `src/App.tsx` (linje 349–369).
    - **Løsning:** Tilføj `ArrowLeft`/`ArrowRight`-navigation samt `aria-controls` + `role="tabpanel"` på kompromis-visningen, og indsæt et `<a href="#results-main" className="sr-only focus:not-sr-only ...">Hop til bilresultater</a>` øverst i `App.tsx`.
13. **Mobil touch-venlighed i `ParetoValueChart`**
    - **Fil:** `src/components/visuals/ParetoValueChart.tsx` (linje 636–656).
    - **Løsning:** På touch-enheder (`pointer: coarse`): første tap viser bilens tooltip med `"Gå til bilen →"`-knap, andet tap (eller klik på knappen) ruller ned til kortet — så man faktisk kan aflæse bilerne i grafen på mobil uden straks at blive rullet væk.
