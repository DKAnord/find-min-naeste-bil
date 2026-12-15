# Visuel Audit — Udseende, Typografi & Responsiv Finish

**Produkt:** Find Ronni's næste bil (`http://127.0.0.1:4173/`)  
**Auditor:** `audit-visual` (Scandinavian Senior Design Director · `impeccable`-standard)  
**Testede viewports:** Desktop `1440×900`, Laptop `1280×800`, Tablet `768×1024`, Mobil `390×844`  
**Testede tilstande:** Nul-kriterier velkomst, 8 aktive kriterier (alle 4 danske presets), `SmartCompromiseBanner` + `ParetoValueChart`, `CarMatchCard` inkl. "Kræver tilvalg"-opgørelse, `CarDetailModal`, `CompareDrawer` & `CompareModal` (3 biler), nul-match/låst tilstand, `MobileCriteriaDrawer`, sticky kompakt sub-header samt komplet SVG-silhuetgalleri.

---

## Samlet Score & Executive Verdict

### **Samlet vurdering: 6,8 / 10**

> **Dom:** Appen har et *genuint stærkt skandinavisk visuelt fundament* — farvepaletten (varm alabast `#F7F8F6` + nordisk gran `#14453D` + afdæmpet rav til kompromiser), Inter Variable med `tabular-nums`, de rene `CarMatchCard`-kort, `MatchScoreRing` og de blå "Kræver tilvalg"-opgørelser føles seriøse, rolige og troværdige.
>
> **Men lige nu føles oplevelsen ikke helt "ekstra lækker & fancy" hele vejen rundt.** På første besøg drukner brugeren i gentagne forklaringer og dobbelte skabelon-kort, så **ikke én eneste bil er synlig over folden** på `1440×900` eller `1280×800`. Samtidig rammes mobil (`390px`), tablet (`768px`) og `ParetoValueChart` af konkrete visuelle og ergonomiske fejl: sammenligningsmodalen viser kun én bil uden scroll-indikation på mobil, Pareto-grafen krymper tekst til ~4,5 px på telefon og tegner datapunkter oven i `"↖ Mest for pengene"`-teksten på desktop, og fast panoramaglastag er næsten usynligt på bil-silhuetterne.
>
> De gode nyheder: Fundamentet skal **ikke** bygges om. Med 1–2 fokuserede polish-runder på P0 og P1 kan appen løftes fra 6,8 til **9,0+ / 10**.

### Delscores (`impeccable`-dimensioner)

| Dimension | Score | Hovedfund |
|---|---:|---|
| Visuelt hierarki & luft | 6,5 / 10 | Stærke bilkort, men over-folden på velkomst og aktiv søgning er tung og gentagende (0 biler synlige). |
| Typografi & kontrast (WCAG AA) | 6,5 / 10 | Flot `tabular-nums`, men `3,7:1` søge-placeholder, `4,49:1` muted tekst på subtle-flader, 37× tekst `<11px` og manglende `text-wrap: balance/pretty`. |
| Responsivt design (4 viewports) | 6,0 / 10 | Ingen global x-overflow (`scrollWidth === clientWidth`), men `CompareModal` og `ParetoValueChart` fejler på `390px`, og `768px` har knuste kolonner og sidelæns pil. |
| Bespoke visuals (SVG & grafer) | 7,0 / 10 | `MatchScoreRing` og `SpecMeter` er klasse; `ParetoValueChart` har tekstkollision og tom bundrække; `CarSilhouette` mangler skarp skelnen på fast glastag samt stationcar vs. hatchback. |
| Helhedsindtryk & "Showroom-craft" | 7,8 / 10 | Farvesystem, materialitet og `CarMatchCard` rammer tonen rigtigt — men gentagelser ("Kræver tilvalg" 4× på samme kort) trækker oplevelsen mod "formular" frem for "showroom". |

---

## P0 — Kritisk (Skal fikses før deling med Ronni)

### P0-1. `CompareModal` er ubrugelig på mobil (`390px`) og afklippet på tablet (`768px`)
- **Filer:** `src/components/compare/CompareModal.tsx` (linje 297–395)
- **Viewports:** Mobil `390×844`, Tablet `768×1024`
- **Observation:**
  - Tabellen tvinger `min-w-[640px]` med en fast venstre kolonne på `w-52` (`208px`), som fylder **53 % af hele mobilskærmen**. Resultatet ved 390 px er, at **kun bil #1 (`Peugeot E-3008`) er synlig**, mens bil #2 og #3 er fuldstændig skjult ude til højre uden visuel scroll-skygge, swipe-indikator eller kolonne-tæller.
  - Første kolonne (`th`/`td` med kriterie- og spec-labels) er **ikke** `sticky left-0`, så når brugeren scroller til højre for at se bil #2 og #3, forsvinder alle række-overskrifterne.
  - På Tablet (`768×1024`) afskæres bil #3 (`Škoda Enyaq`), så kun en 20 px stribe stikker ind fra højre kant.
- **Konkret anbefalet fix:**
  1. Gør label-kolonnen smallere og sticky på mobil/tablet (`sticky left-0 z-20 w-[124px] sm:w-44 bg-surface border-r border-border-subtle shadow-[4px_0_12px_-6px_rgba(20,27,25,0.12)]`), eller skift på `<640px` til en kompakt **2-kolonne sammenligningsvisning** med pill-vælger (`Viser 1–2 af 3 · Swipe →`) og tydelig horisontal gradient-fade i højre kant.
  2. På `768px`: sænk kort-padding og kolonnebredde (`min-w-0` med `table-fixed` på `md+`), så alle 3 biler kan ses samlet på en iPad i portræt uden klipning.

### P0-2. `ParetoValueChart` er ulæselig på mobil (`390px`) og har direkte tekst-/punktkollision på desktop
- **Filer:** `src/components/visuals/ParetoValueChart.tsx` (linje 36–40, 165–167, 202–211, 505–517, 622)
- **Viewports:** Alle 4 viewports (værst på Mobil `390×844` samt Desktop `1440×900` på Preset 2 & 3)
- **Observation:**
  1. **Desktop tekstkollision (Preset 2 *Langdistance-pendler* & Preset 3 *Rummelig familiebil med træk*):** Når der ikke er et smart kompromis (`!chartModel.thresholdX`), tegnes teksten **`↖ Mest for pengene`** ved `x = PAD.left + 10, y = PAD.top + 15`. Men de billigste `8/8`-biler ligger **altid øverst til venstre** (`y = PAD.top`), så de mørkegrønne punkter tegnes **direkte oven i teksten** (`↖ Mes●●●ge●ne`)!
  2. **Mobil ulæselighed (`390×844`):** SVG'en bruger et fast `viewBox="0 0 680 274"`, som nedskaleres til ~310 px bredde (`0,45×`). Alle akse- og badge-tekster (`10px`–`11px` i SVG-enheder) ender derfor på **4,5–5,0 CSS-pixels** — reelt ulæselige på en smartphone.
  3. **Mikroskopiske trykmål på mobil:** De interaktive datapunkter (`<g role="button">`) har `r=14` i SVG-koordinater, hvilket ved `0,45×` skalering kun giver **`12×12 px` trykflade** (fejler WCAG 2.5.8 minimum `24×24 px` og mobil-ergonomi `44×44 px`).
- **Konkret anbefalet fix:**
  1. Flyt `"↖ Mest for pengene"` **uden for plot-rektanglet** op i margen over plottet (`y = PAD.top - 9`, samme linje som `"Smart kompromis"`-labelen), så den aldrig kan kollidere med øverste datalinje.
  2. Tilføj indre top-/bund-padding i `toY` (fx `PLOT_INNER_PAD_Y = 18`), så øverste `8/8`-punkter ikke sidder klistret op ad den øverste kant.
  3. På mobil (`<640px`): brug enten et **dedikeret kompakt mobil-viewBox** (`viewBox="0 0 360 220"` med `fontSize="11"`–`12"` og `r={20}` hit-cirkler) eller sæt `showChart` til `false` som default på `<640px` med en ren `"Åbn pris-graf"`-knap, så grafen kun vises i et fuldbredde-/scrollbart lag med læsbar skrift.

### P0-3. Dobbelte, stablede primær-CTA'er på mobil & tablet i velkomsttilstanden
- **Filer:** `src/components/results/ResultsList.tsx` (linje 206–215) + `src/components/criteria/MobileCriteriaDrawer.tsx` (linje 71–101)
- **Viewports:** Mobil `390×844`, Tablet `768×1024`
- **Observation:**
  - På `390×844` lander knappen **`[Vælg kriterier]`** i velkomstkortet **12 px direkte oven over** den fastgjorte bund-CTA **`[Vælg dine krav | 108 biler]`**. To identiske mørkegrønne (`bg-spruce-700`) hovedknapper med samme `SlidersHorizontal`-ikon oven i hinanden ser ud som en layoutfejl og skaber visuel tvivl.
  - Samme dobbelte primærknap optræder på Tablet (`768×1024`), hvor den svævende bund-CTA samtidig delvist dækker bunden af preset-kortene.
- **Konkret anbefalet fix:**
  - Fjern den redundante `Vælg kriterier`-knap fra velkomstkortet i `ResultsList.tsx:206-215` (den svævende bund-CTA fra `MobileCriteriaDrawer` er allerede altid synlig i tommelfingerzonen), **eller** skjul den svævende bund-CTA så længe brugeren er øverst på velkomstsektionen uden valgte kriterier.

---

## P1 — Høj effekt (Løfter oplevelsen markant mod "ekstra lækkert")

### P1-1. Tredobbelt gentagelse & nul biler synlige over folden i velkomsttilstanden
- **Filer:** `src/components/layout/HeaderHero.tsx` (linje 165–245), `src/components/criteria/CriteriaBuilder.tsx` (linje 141–169), `src/components/results/ResultsList.tsx` (linje 183–225)
- **Viewports:** Desktop `1440×900`, Laptop `1280×800`, Mobil `390×844`
- **Observation:**
  - På Desktop `1440×900` og `1280×800` forklares *"Afdækkende søgning — ikke bare et filter"* **tre gange på samme skærmbillede**: (1) i Hero-eyebrow + undertekst, (2) i grøn infoboks øverst i venstre sidebar (`Afdækkende søgning · Intet gemmes væk`), og (3) i højre velkomstkort (`AFDÆKKENDE SØGNING · IKKE BARE ET FILTER` + 3-linjers brødtekst på ~104 tegn/linje).
  - Endnu værre: Alle **4 Hurtigstart-presets vises to gange side om side** (4 kompakte kort i sidebaren + 4 store kort i højre spalte lige ved siden af!).
  - Konsekvens: **Ikke én eneste bil er synlig over folden** ved første besøg. På mobil (`390×844`) bruger selve Hero-sektionen ~360 px (43 % af skærmhøjden), bl.a. fordi sekundærhandlingen `"Del søgning"` får en hel 46 px fuldbredde-knap midt i toppen, og pill-badget `"AFDÆKKENDE SØGNING · IKKE BARE ET FILTER"` knækker over på 2 linjer inde i en `rounded-full`-pille.
- **Konkret anbefalet fix:**
  1. **Fjern duplikering:** Når `hasCriteria === false` på desktop (`lg+`), vis kun Hurtigstart-presets ét sted (gerne som en kompakt, horisontal 4-kort-række i toppen af hovedspalten) og **fjern** den permanente grønne infoboks øverst i sidebaren (konceptet står allerede i heroen — og en lille 1-linjes mikro-hint ved `Dine valgte krav` er rigeligt).
  2. **Slank velkomstkortet med ~40 %:** Kort, skarp overskrift (`text-wrap: balance`), maks. `65ch` bredde på teksten, og sørg for at **mindst 1–2 bilkort (`CarMatchCard`) kigger frem over folden** på `1440×900`, så brugeren straks mærker bil-showroom-stemningen.
  3. **Kompakt mobil-hero (`390px`):** Slå de to eyebrow-pills sammen til én enkelt diskret linje (`108 danske bilvarianter · Afdækkende søgning`), og flyt `"Del søgning"` til en kompakt ikon+tekst-knap i top-hjørnet eller i sticky-baren i stedet for en 46 px fuldbredde-blok. Skift `rounded-full` på velkomst-badge til `rounded-lg` (eller forkort teksten til `Afdækkende søgning`), så den aldrig knækker i to linjer.

### P1-2. Aktiv søgning skubber alle bilkort under folden + sidelæns pil & klemt layout på tablet/mobil i `SmartCompromiseBanner`
- **Filer:** `src/components/results/SmartCompromiseBanner.tsx` (linje 60, 170, 236–251, 319–384)
- **Viewports:** Alle 4 viewports (`1440×900`, `1280×800`, `768×1024`, `390×844`)
- **Observation:**
  1. **Fold-tryk (~920 px højde):** Når brugeren vælger fx *Familie-elbil*, er `SmartCompromiseBanner` + udvidet `ParetoValueChart` (`useState(true)` på linje 60) så høj, at **selve resultatlisten og bil #1 skubbes helt ned under folden** på både `1440×900` og `1280×800`.
  2. **Forkert pilretning på tablet & mobil (`768px` og `390px`):** Under `1024px` stables Benchmark-kortet og Smart Kompromis-kortet **vertikalt** over hinanden (`grid-cols-1 lg:grid-cols-[1fr_auto_1fr]`), men spare-pillen i midten viser stadig en **højrepil `→`** (`ArrowRight`) i stedet for en nedadgående pil `↓` (`ArrowDown` / `rotate-90 lg:rotate-0`).
  3. **Klemt tekstkolonne på Tablet `768×1024`:** I `"Du undværer:"`-boksen (linje 319) skifter layoutet allerede til `sm:flex-row` ved `640px`, mens de 3 handlingsknapper (`Se denne bil`, `Sammenlign de to`, `Fjern "Åbent soltag"`) er `shrink-0`. Det klemmer venstre tekstkolonne ned på ~200 px, så den gule near-miss-pill og forklaringen bryder over i 5 smalle linjer.
- **Konkret anbefalet fix:**
  1. Start `ParetoValueChart` som **kollapset som standard** (`useState(false)`) — eller gør den til en kompakt fane i `SmartCompromiseBanner` — så bil #1 (`Bedste match`) altid er synlig med det samme på `1440×900`.
  2. Rotér `ArrowRight` med `rotate-90 lg:rotate-0` (eller vis `ArrowDown` under `lg`) i spare-broen.
  3. Skift `"Du undværer:"`-boksen fra `sm:flex-row` til `xl:flex-row` (eller stack knapperne pænt under teksten på `<1024px`), så forklaringen får fuld bredde på tablet.

### P1-3. WCAG AA-kontrastfejl, underdimensioneret tekst (`<11px`) og for små trykmål (`<24px` / `<44px`)
- **Filer:** `src/index.css` (linje 21), `src/components/criteria/CriterionSearchBar.tsx` (linje 139, 170), `src/components/criteria/ActiveCriteriaList.tsx` (linje 139, 164, 206, 228), `src/components/criteria/PresetBar.tsx` (linje 172), `src/components/criteria/CategoryShelf.tsx` (linje 131, 187), `src/components/criteria/CompromiseSettings.tsx` (linje 101), `src/components/results/CarMatchCard.tsx` (linje 267, 284, 289), `src/components/results/SmartCompromiseBanner.tsx` (linje 228, 309, 394), `src/components/layout/HeaderHero.tsx` (linje 275, 317, 357)
- **Viewports:** Alle viewports (målt med både `impeccable detect` og live computed-style audit)
- **Observation:**
  1. **WCAG AA kontrastfejl (`3,7:1`, krav `4,5:1`):** Søgefeltets placeholder (`placeholder:text-ink-muted/85` i `CriterionSearchBar.tsx:139`) renderer som `#7A8781` på `#FFFFFF`.
  2. **WCAG AA kontrastfejl (`4,49:1`, krav `4,5:1`):** Token `--color-ink-muted` (`#62726B`) oven på `--color-surface-subtle` (`#EFF2EE`) rammer lige under grænsen på over 20 elementer (inaktive preset-badges `8 krav`, deaktiveret `Sammenlign`, sekundære chips).
  3. **37 forekomster af funktionel tekst under `11px`-gulvet (`10px` / `10.5px`):** Bl.a. `Intet gemmes væk`, `8 krav`, `Min. 450 km`, `5 %–25 %`, `Bedste match`, `Kræver tilvalg`, `AWD`, `frasorterer 94`, `Krav`-badges i modaler. Flere hjælpetekster i sidebaren bruger desuden `11px` til hele sætninger (anbefalet min. `12px`–`13px`).
  4. **For små klik-/trykmål på mobil (`390px`):**
     - `SmartCompromiseBanner`: `Find i listen →`, `Se bilen` og `Skjul interaktiv Pris vs. Kriterier-graf` måler kun **`16 px` i højden** (under WCAG 2.5.8 `24px`-krav!).
     - `CriterionSearchBar`: Prøv-chips (`soltag`, `hundebur`, osv.) måler **`23 px`** i højden.
     - `HeaderHero` sticky bar: `[8 krav]`-knappen måler **`26 px`** i højden (`Favoritter`/`Sammenlign` er `36 px`).
     - `ActiveCriteriaList`: `Ønske`/`Skal have`, `X`, `-` og `+` måler **`28 px`** (`h-7`) inde i `MobileCriteriaDrawer`.
- **Konkret anbefalet fix:**
  1. Mørkn `--color-ink-muted` i `src/index.css` fra `#62726B` til **`#54645D`** (giver `5,3:1` på `#EFF2EE` og `6,1:1` på `#FFFFFF`) og fjern `/85` opacity på søge-placeholderen (`placeholder:text-ink-muted`).
  2. Hæv al funktionel tekst fra `text-[10px]` / `text-[10.5px]` til minimum `text-[11px]` (og brødtekst/forklaringer i sidebaren fra `11px` til `12px`).
  3. Giv tekstknapper i `SmartCompromiseBanner` (`Find i listen →`, `Se bilen`, graf-toggle) `min-h-[36px] px-2 -mx-2`, øg mobile stepper-/lås-/fjern-knapper i `ActiveCriteriaList` til `min-h-[36px]` (eller `min-h-[40px]` på `<lg`), og giv sticky-barens `[8 krav]`-knap `min-h-[36px]`.

### P1-4. Informationsstøj på `CarMatchCard`: "Kræver tilvalg" gentages 4× + duplikeret kompromis-tip på Kort #1
- **Filer:** `src/components/results/CarMatchCard.tsx` (linje 288–293, 328–332, 392–446, 450–473, 555–593) + `src/components/results/ResultsList.tsx` (linje 422–428)
- **Viewports:** Desktop `1440×900`, Laptop `1280×800`, Mobil `390×844`
- **Observation:**
  - På fx `Peugeot E-3008` (Kort #1 i *Familie-elbil*) fortælles det samme tilvalg (`+14.990 kr. åbent soltag`) **fire gange på ét kort**: (1) pill `+ Kræver tilvalg` over modelnavnet (som skubber de 4 header-badges ud på 2 rækker), (2) blå pill `inkl. +14.990 kr. åbent soltag` under prisen, (3) en hel 4-linjers blå boks `Kræver tilvalg for at opfylde dine krav (1)`, og (4) den blå kriterie-pill `+ Åbent soltag +14.990 kr.`.
  - Samtidig gentager det orange `Smart kompromis-tip`-bånd i bunden af Kort #1 **ordret** det samme forslag (`Spar 44.990 kr. (-13 %) med Tesla Model 3...`), som allerede fylder hele `SmartCompromiseBanner` umiddelbart ovenover!
  - `impeccable detect` flagger desuden `nested-cards` (4 indre ramme-bokse inde i hvert bilkort: silhuet-boks, spec-strip, tilvalgs-boks og kompromis-strip), som giver unødig visuel støj.
- **Konkret anbefalet fix:**
  1. **Slank tilvalgs-visningen på kortet:** Fjern den ekstra `+ Kræver tilvalg`-badge i badge-rækken over titlen (den står allerede skarpt ved prisen og i opgørelsen). Vis kun den fulde blå opgørelsesboks (eller gør den til en ren 1-linjers ekspanderbar linje uden tung dobbeltrammekasse) når der er `≥2` tilvalg, eller fjern den blå duplikat-pill under prisen når opgørelsesboksen er synlig.
  2. **Undgå dobbelt kompromis-tip på Kort #1:** Skjul `cardCompromise` på Kort #1 når `SmartCompromiseBanner` allerede viser det identiske `(baseCarId, altCarId)`-forslag lige ovenfor.
  3. **Flad kort-hierarkiet lidt ud:** Erstat den hårde indre border på spec-strippen (`border border-border-subtle/80`) med en blødere tonal baggrundsflade (`bg-canvas/80`) eller tynd top-/bund-divider, så kortet opleves mere roligt og arkitektonisk.

### P1-5. Afklippede/trunkerede labels i sidebaren og i `CarDetailModal`-headeren på mobil
- **Filer:** `src/components/criteria/PresetBar.tsx` (linje 181), `src/components/criteria/ActiveCriteriaList.tsx` (linje 102–107), `src/components/results/CarDetailModal.tsx` (linje 195–205)
- **Viewports:** Desktop `1440×900` / `1280×800` (380px sidebar), Mobil `390×844`
- **Observation:**
  - I den 380 px brede sidebar trunkeres flere centrale kriterie- og skabelonnavne meningsforstyrrende:
    - **`Rummelig familiebil me...`** (PresetBar compact)
    - **`WLTP-række...`** `Min. 450 km` (ActiveCriteriaList)
    - **`Ladetid 10–...`** `Maks. 28 min.` (ActiveCriteriaList)
    - **`Maks. l...`** `Maks. 4.200 mm` (ActiveCriteriaList — ser ud som "Maks. liter"!)
  - I `CarDetailModal` på mobil `390×844` trunkeres selve overskriften til **`Peugeot E-3008 73 k...`**, fordi trim-navnet står inline på samme linje som modelnavnet ved siden af 3 knapper (`Heart`, `Scale`, `X`), og eyebrow-linjen ovenover gentager mærkenavnet (`Peugeot · 2025 · Elbil · SUV / Crossover`) og knækker `"Crossover"` ned på en ensom 2. linje.
- **Konkret anbefalet fix:**
  1. I `ActiveCriteriaList`: giv numeriske kriterier et to-linjers venstre-layout (label fuldt ud på linje 1, værdi-badge `Min. 450 km` lige under på linje 2) eller forkort `shortLabelDa` målrettet (`Rækkevidde`, `Ladetid`, `Længde`), så ingen aktiv kriterietitel nogensinde får `...`.
  2. I `PresetBar` compact: tillad `line-clamp-2` (eller kort titel `"Familiebil med træk"`) i stedet for `line-clamp-1`.
  3. I `CarDetailModal` header: fjern det duplikerede `{car.brand} ·` fra eyebrow-linjen (det står jo i `h2`), og sæt `{car.trim}` på sin egen sub-linje (`text-xs text-ink-secondary`) under `Peugeot E-3008`, så både model og variant kan læses fuldt ud på `390px`.

---

## P2 — Finpudsning (De sidste 20 % til ægte skandinavisk særklasse)

### P2-1. `CarSilhouette` SVG-forfining: fast panoramaglastag er næsten usynligt, og Stationcar ≈ Hatchback
- **Filer:** `src/components/visuals/CarSilhouette.tsx` (linje 101–136, 468–527) + `src/components/compare/CompareModal.tsx` (linje 310–391)
- **Viewports:** Alle viewports (vurderet i både `sm` 112px, `md` 176px og `lg` 256px)
- **Observation:**
  - **Styrker:** `SUV`, `Sedan`, `Fastback`, `MPV` og `Bybil` har virkelig skarpe proportioner, flotte 5-egers turbinefælge, lygtedetaljer og en elegant studiogulv-refleksion.
  - **Svaghed 1 — Fast panoramaglastag vs. almindeligt tag:** Ved `md` (`176px`) og `sm` (`112px`) er det faste panoramaglastag (`stroke="#9EC4CE" strokeWidth="1" strokeOpacity="0.65"` på `y=30.4`) **praktisk talt usynligt** sammenlignet med et almindeligt lakeret tag (fx `Peugeot E-208` vs `Dacia Spring`).
  - **Svaghed 2 — Åbent soltag (tilvalg) ligner tagbøjle:** På SUV/Stationcar har bilen allerede `roofRailPath` tæt på taglinjen; kombineret med `strokeDasharray="4 2.5"` på det vippede soltag ser et valgfrit soltag let ud som en tagbøjle/skiboks i stedet for glas.
  - **Svaghed 3 — Stationcar vs. Hatchback:** `Kia Ceed SW` (Stationcar) og `Suzuki Swift` (Hatchback) ser ved almindelig kortstørrelse næsten ens ud — Hatchback-profilen har for lang bagende og mangler den stejlere, kompakte C-stolpe og kortere akselafstand, der adskiller en hatchback fra en lang stationcar.
  - **Svaghed 4 — Manglende silhuetter i `CompareModal`:** Sammenligningsmodalen har overhovedet ingen `CarSilhouette`-visninger, og venstre øverste hjørne (`MODEL & MATCH`) er et stort tomt hvidt felt (~220×210 px).
- **Konkret anbefalet fix:**
  1. Gør fast panoramaglastag visuelt aflæseligt med en mørk blank glas-bue (tykkere `strokeWidth="3.5"` + tydeligere diagonal lysrefleks langs hele tagets flade) og skjul/dæmp `roofRailPath` direkte under det vippede soltag, så det åbne soltag står rent med klar lysåbning under glasset.
  2. Gør `hatchback`-silhuetten tydeligt mere kompakt (kortere bagoverhæng, mere skrå C-stolpe, tættere akselafstand) og stræk `stationcar`-taglinjen + D-rude 8–10 px længere bagud, så de to karrosserityper er øjeblikkeligt genkendelige.
  3. Indsæt `<CarSilhouette {...extractCarVisualProps(match.car)} size="sm" />` øverst i hvert bil-kort i `CompareModal`s `thead`.

### P2-2. `ParetoValueChart` spilder 50 % vertikal højde på tomme rækker & klumper punkter sammen
- **Filer:** `src/components/visuals/ParetoValueChart.tsx` (linje 162–168, 198–211, 543–566)
- **Viewports:** Desktop `1440×900`, Laptop `1280×800`
- **Observation:**
  - På Preset 1 (*Familie-elbil*), Preset 2 (*Langdistance-pendler*) og Preset 3 (*Rummelig familiebil med træk*) indeholder de plottede biler kun `8/8` og `7/8`, men `minY = Math.max(0, Math.min(minFulfilledRaw, maxFulfilled - 2))` tvinger en **helt tom `6/8`-række** med, som efterlader hele nederste halvdel af diagrammet tomt!
  - Samtidig bruger `bucketKey` kun en 8 px spand, så 10+ biler på `8/8` eller `7/8` (fx i Preset 2 & 3) klumper sammen til en overlappende perlekæde, og på Preset 1 strejfer kompromis-badget `-13 % · -45 t.kr.` selve `8/8`-gitterlinjen og basis-punktet.
- **Konkret anbefalet fix:**
  - Sæt `minY = Math.max(0, minFulfilledRaw)` (eller kun `-1` hvis alle punkter ligger på præcis samme Y-værdi) kombineret med `PLOT_INNER_PAD_Y = 22`, så hele plot-højden udnyttes til de faktiske dataniveauer.
  - Brug en simpel kollisions-spredning (fx vertikal mikro-jitter ±6 px inden for samme kriterie-bånd når `|x1 - x2| < 12`) så overlappende biler ved samme pris er klikbare enkeltvis.
  - Beregn kompromis-badge-offset dynamisk over/under kurven så den holder min. `14 px` afstand til basis-punktet.

### P2-3. Inkonsistent layout på `Garanti (DK)`-meter i `CarMatchCard` (benzin-/diesel-biler)
- **Filer:** `src/components/results/CarMatchCard.tsx` (linje 363–380)
- **Viewports:** Alle viewports (set tydeligt på `Kia Picanto` i Preset 4 *Kompakt bybil på budget*)
- **Observation:**
  - De 3 rigtige `SpecMeter`-komponenter (`RangeMeter`, `TrunkMeter`, `TowMeter`) bruger `compact`-layoutet med label øverst til venstre og værdi lige under til venstre.
  - Fallback-meteren for ikke-elbiler (`Garanti (DK)`) er håndkodet med `flex justify-between`, så `"7 år"` ryger helt ud til **højre** på samme linje som `"Garanti (DK)"` — det bryder rytmen i den 4-spaltede spec-bjælke.
- **Konkret anbefalet fix:**
  - Brug `<SpecMeter label="Garanti (DK)" valueText={`${car.warrantyYears} år`} ratio={car.warrantyYears / 7} compact />` i stedet for den håndskrevne `<div>`, så alle 4 felter deler præcis samme typografi og basislinje.

### P2-4. Mindre UI-dubletter, overflødige kontroller & CSS-detaljer
- **Filer & linjer:**
  1. **Dobbelt `"Nulstil"` i mobilskuffen** (`src/components/criteria/MobileCriteriaDrawer.tsx:138-147` + `src/components/criteria/ActiveCriteriaList.tsx:296-305`): Når mobilskuffen er åben, vises både `Nulstil` i topbaren og `Nulstil alle` lige nedenunder. Skjul `onResetAll` inde i `MobileCriteriaDrawer` (eller fjern topbar-dublen).
  2. **Sortér-dropdown ved 0 resultater** (`src/components/results/ResultsList.tsx:289-303`): Når `displayedMatches.length === 0`, vises `Bedste match`-sorteringen stadig — skjul den når der er `< 2` resultater.
  3. **Falsk knap-affordance i desktop sticky-bar** (`src/components/layout/HeaderHero.tsx:271-288`): `[8 krav (2 skal have)]` har `lg:pointer-events-none`, men beholder samme hvide pille-ramme som klikbare knapper (`Favoritter`, `Sammenlign`, `Del`). Gør den til en flad/rammeløs metadata-tekst på `lg+`, så kun klikbare elementer ligner knapper.
  4. **Hero-wireframe bag knapper + permanent `will-change`** (`src/components/visuals/HeroBackdrop.tsx:118`, `src/components/visuals/visuals.css:38-41`): Wireframe-bilen i heroens højre side ligger delvist gemt bag `Ny bil / Let brugt / Begge` + `Del søgning`, så kun hjulene stikker ud under knapperne. Skub den en anelse mod midt-højre eller hæv den over knapperne i desktop-kompositionen — og fjern permanent `will-change: transform, opacity` fra `.showroom-sweep-beam` (eller kør lys-sweep én gang ved indlæsning i stedet for uendelig GPU-lag-allokering).
  5. **Typografisk finpudsning & `prefers-reduced-motion`** (`src/index.css:77-86`, `src/config/appConfig.ts:7`):
     - Tilføj `h1, h2, h3 { text-wrap: balance; }` og `p { text-wrap: pretty; }` (fjerner de 15+ enlige straggler-ord som `"kompromiser"`, `"herunder."` og `"garanti"` målt af `impeccable detect`).
     - Begræns velkomst-brødteksten i `ResultsList.tsx:194` til `max-w-[65ch]` (i dag ~104 tegn/linje).
     - Fjern den globale `0.01ms !important`-regel i `src/index.css:77-86` (komponenterne i `showroom.css` og `visuals.css` håndterer allerede `prefers-reduced-motion` mere elegant uden at dræbe nyttig feedback).
     - Overvej dansk ejefald uden apostrof i `appConfig.ts:7`: `"Find Ronnis næste bil"` (så default matcher funktionens egen `?navn=Ronni`-logik på linje 43!).

---

## Hvad der allerede fungerer fremragende (Bevar dette!)

1. **Farvesystem & materialitet (`src/index.css`):** Alabast-lærredet `#F7F8F6`, hvide kort, hårfine `#E2E7E1`-kanter og nordisk gran `#14453D` rammer en sjældent rolig, redaktionel skandinavisk bil-æstetik — helt fri for "billig bilportal"-støj.
2. **Ingen utilsigtet horisontal side-scroll:** `documentElement.scrollWidth === clientWidth` holder `0 px` overflow på alle 4 viewports (`1440`, `1280`, `768`, `390`).
3. **Pris- og datagennemsigtighed:** `tabular-nums` er konsekvent brugt på alle DKK-priser, km, liter og match-brøker. De blå tilvalgsopgørelser (`Basispris + tilvalg = samlet ca.-pris`) er ærlige og lette at afkode.
4. **Nul-match genopretning (`ResultsList.tsx`):** Når låste `Skal have`-krav giver 0 resultater, er de ravfarvede 1-kliks oplåsningsknapper med præcis effekt (`Gør "Sæder" til ønske · frasorterer 94`) samt "Tættest på"-kortene en forbilledlig brugeroplevelse.
5. **Mobil-skuffen (`MobileCriteriaDrawer.tsx`):** Slide-up-arket med nordisk custom range-slider, hurtigvalg-chips (`350 L / 450 L / 520 L / 600 L`) og fast bund-CTA (`Vis 30 matchende biler`) føles hurtigt og taktilt.
6. **Sticky sub-header på desktop-scroll:** Når heroen scroller væk, glider mærke, kriterie-status, favoritter, sammenlign og `Del` ind i en ren frosted-glass bjælke (`showroom-glass`), der flugter præcist (`15 px` luft) over den sticky kriterie-sidebar.

---

## Prioriteret handlingsplan (Hurtige gevinster først)

| Prioritet | Opgave | Filer | Estimeret effekt |
|---|---|---|---|
| **P0** | Gør `CompareModal` mobil-/tablet-venlig (sticky label-kolonne, scroll-fade, 3-kolonne pasning på 768px) | `CompareModal.tsx` | Løser brudt mobil-sammenligning |
| **P0** | Fix `ParetoValueChart` tekstkollision (`↖ Mest for pengene`) + mobil-skalering / kollaps på `<640px` | `ParetoValueChart.tsx`, `SmartCompromiseBanner.tsx` | Løser synlig graf-bug + ulæselig mobilgraf |
| **P0** | Fjern dobbelt grøn primærknap på mobil/tablet velkomst | `ResultsList.tsx` | Renser mobil førstehåndsindtryk |
| **P1** | Fjern duplikerede presets + 3× gentaget forklaring + slank mobil-hero, så biler ses over folden | `HeaderHero.tsx`, `CriteriaBuilder.tsx`, `ResultsList.tsx` | Størst løft til "ekstra lækkert"-følelsen |
| **P1** | Fix `--color-ink-muted` til `#54645D`, fjern placeholder `/85`, løft `<11px` tekst & `<24px` klikmål | `index.css`, `CriterionSearchBar.tsx`, `SmartCompromiseBanner.tsx`, `ActiveCriteriaList.tsx` | Fuld WCAG AA-compliance |
| **P1** | Fix sidelæns pil (`rotate-90 lg:rotate-0`), 768px knust tekstkolonne og skjul graf som default | `SmartCompromiseBanner.tsx` | Viser bil #1 over folden + ren tablet-visning |
| **P1** | Fjern 4× tilvalgs-gentagelse på `CarMatchCard` + stop label-trunkering i sidebar & `CarDetailModal` | `CarMatchCard.tsx`, `ActiveCriteriaList.tsx`, `CarDetailModal.tsx` | Roligere kort og fuld læsbarhed |
| **P2** | Skærp `CarSilhouette` (fast glastag, Hatchback vs. Stationcar), tilføj silhuet i `CompareModal`, fix `Garanti (DK)`-meter & `text-wrap: balance/pretty` | `CarSilhouette.tsx`, `CompareModal.tsx`, `CarMatchCard.tsx`, `index.css` | Showroom-finish i særklasse |
