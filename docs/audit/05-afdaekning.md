# Audit #5: Afdækning & Markedsdækning — "Frit valg på alle hylder?"

**Revisor:** `audit-coverage` (Auditor #5)  
**Projekt:** Find Ronni's næste bil (`/config/workspace/find-min-naeste-bil`)  
**Auditerede filer:** `src/types/criteria.ts`, `src/data/criteria.ts`, `src/types/car.ts`, `src/data/cars/ev.ts`, `src/data/cars/ice-hybrid.ts`, `src/engine/searchSynonyms.ts`, `src/components/criteria/searchHelpers.ts`, `src/engine/matcher.ts`  
**Datagrundlag:** 108 bilvarianter (84 modeller, 24 mærker) · 51 kriterier · 4 presets · krydstjekket mod dansk nybils- og brugtstatistik (Mobility Denmark / Bilstatistik.dk / Nummerplade.net 2024–2026).

---

## Samlet vurdering & Score

| Delområde | Score | Kort begrundelse |
| --- | :---: | --- |
| **Kriterie-fuldstændighed** (51 kriterier) | **8,0 / 10** | Usædvanligt stærk dækning af tekniske/praktiske danske krav (inkl. `dc10to80Min`, `acChargeKw`, `lengthMm`, `roofLoadKg`, `fuelConsumptionKmL`, `monthlyOwnerTaxDkk` og særskilt `sunroofOpenable` vs. `panoramicFixedGlass`). Mangler dog **mærkevalg/fravalg (P0)**, ægte **3 autostole på 2. række**, **kablet vs. trådløs CarPlay**, eksponeret **batterigaranti**, **el-forbrug (Wh/km)** samt populære komfortønsker som opvarmet forrude, premium lyd og one-pedal. |
| **Dansk søge- & synonymdækning** | **6,0 / 10** | God kerneidé og stærk tal-parsing i UI (`"3 autostole"` → `3`), men ramt af **alvorlige substring-fejl** (`"køling"` → `Drivmiddel`, `"parkering"` → `Memory-sæder`, `"hurtigladning"` → `0–100 km/t` mens `Ladetid 10–80 %` misses, `"opvarmet forrude"` → `Head-up display`, `"one pedal"` → 3 tilfældige hits) samt **to divergerende søgemotorer** (`searchHelpers.ts` i UI vs. ubrugt `searchSynonyms.ts` i tests). |
| **Dansk bilmarkeds-dækning** (108 trims) | **7,5 / 10** | Rammer **19/20 af Danmarks mest solgte biler i 2025**, men falder til **15/20 i 2026** (mangler bl.a. Toyota C-HR, ny Mercedes CLA, Toyota Urban Cruiser, Mercedes GLB, BMW iX3 samt 2025-top-20-modellen Cupra Formentor). Stærke huller i **el-stationcars** (kun 2 trims, begge ID.7), **el ≥ 500.000 kr.** (kun 1 trim), **7-sæders med automatgear < 360.000 kr.** (0 trims) samt kraftig underrepræsentation af top-10 mærkerne **Audi (2), Mercedes (3), BMW (4) og Cupra (2)**. |
| **SAMLET SCORE** | **7,3 / 10** | **Meget stærkt v1-fundament**, men kræver mærke-filter, fikset ordgrænse-søgning og ~20–25 målrettede modeltilføjelser for oprigtigt at indfri løftet om *"frit valg på alle hylder"* i Danmark 2026. |

---

## 1. Kriterie-fuldstændighed (51 eksisterende kriterier vs. danske bilkøber-ønsker)

### 1.1 Status på specifikke nøglekrav (allerede bygget vs. huller)

En positiv overraskelse ved kodegennemgangen er, at flere af de mest efterspurgte tekniske felter **allerede er implementeret** som fulde kriterier i `src/data/criteria.ts` og `src/engine/matcher.ts`, men flere har vigtige begrænsninger i brug:

| Ønske / Behov | Status i kodebasen | Datadækning (`CarTrim`) | Vurdering & konkrete mangler |
| --- | --- | --- | --- |
| **Ladetid 10–80 % (min.)** | ✅ Implementeret (`dc10to80Min`, `popular: true`) | 68/108 (63/63 elbiler + 5 PHEV) | Stærkt kriterium med 15–45 min. og quick-picks 20/25/28/32. **Mangel:** Søgning på `"hurtigladning"` finder den **ikke** (kun `dcChargeKw` + `zeroToHundredSec`). |
| **Mærke-præference / fravalg** | ❌ **Mangler helt** | `brand` findes på 108/108 (24 mærker) | **Største hul i appen (P0).** Umuligt at vælge *"Kun VW/Škoda/Audi"* eller fravælge *"Ikke kinesiske mærker"* / *"Ikke Tesla"*. Ingen modelnavns-søgning i resultatlisten heller. |
| **Bilens længde / parkering** | ✅ Implementeret (`lengthMm`) | 108/108 | Vises i `mm` (`4.400 mm`) i stedet for mere naturlige meter (`4,40 m`), og søgning på `"4,4 m"` parser ikke til `4400`. Mangler evt. **bredde (`widthMm`)** til snævre garager/carporte. |
| **Brændstofforbrug (min. km/l)** | ✅ Implementeret (`fuelConsumptionKmL`) | 45/45 ikke-elbiler | Fungerer godt for ICE/hybrid/PHEV, men **elbiler mangler et modstykke** for strømforbrug (`Wh/km` / `km/kWh`), som varierer ~40 % mellem effektive og tunge elbiler. |
| **Månedlig grøn ejerafgift** | ✅ Implementeret (`monthlyOwnerTaxDkk`) | 108/108 | Veldokumenteret og velfungerende. |
| **Batterigaranti** | ⚠️ **Lagret, men IKKE eksponeret** | 84/108 (63/63 el, 16 PHEV, 5 hybrid) | Vises kun i `CarDetailModal`/`CompareModal`. Spænder reelt 7–10 år (MG 7 år, de fleste 8 år, Toyota 10 år). Søgning på `"batterigaranti"` leder fejlagtigt til `warrantyYears` (generel garanti). |
| **Taglast (tagboks/ski)** | ✅ Implementeret (`roofLoadKg`) | 108/108 (97 med > 0 kg) | Godt dækket (50–100 kg). |
| **AC-ladning 11 / 22 kW** | ✅ Implementeret (`acChargeKw`) | 79/108 (63/63 el; 5 stk. har 22 kW) | Fungerer, men slider har `min: 3.7, step: 1` (giver skæve trin som `4.7`, `5.7`), og `22 kW`-tilvalg på flere modeller (f.eks. Audi/BMW/Mercedes/Renault 5) er ikke altid modeleret som option. |
| **Apple CarPlay / Android Auto (kablet vs. trådløs)** | ⚠️ **Kun trådløs** (`wirelessCarPlayAndroidAuto`) | 94 standard, 11 `unavailable`, 3 mangler nøgle (MG4) | **Vigtigt hul (P1):** 7 biler i kataloget har *kablet* CarPlay/Android Auto (Hyundai Inster, i30, Tucson; Kia Ceed, Sportage; Volvo V60, XC60), mens 4 Tesla'er slet ikke har det, og 3 MG4 mangler nøglen helt. Købere kan ikke sige *"CarPlay (kablet er fint)"*. |
| **3 rigtige bagsæder / 3 autostole** | ⚠️ **Vildledende via `isofixCount`** | 46 trims har `isofixCount >= 3` | **Kritisk familie-fælde (P0/P1):** Søgning på `"3 autostole"` sætter `isofixCount = 3`, som matcher **12 små biler ≤ 4,35 m** (bl.a. **Renault 5, Peugeot E-208, VW Polo, Škoda Fabia, BYD Dolphin, VW ID.3**), fordi det 3. ISOFIX sidder på *passagersædet foran* — ikke som 3 pladser på bagsædet! |
| **Anhængertræk-type (svingbart vs. aftageligt) & cykelholder-krog** | ⚠️ **Uklart i `towbarFactory`** | 73 `optional`, 2 `standard`, 9 `unavailable`, 24 mangler nøgle | Kriteriet hedder *"Fabriksmonteret / svingbart træk"* (`shortLabelDa: 'Svingbart træk'`), men blander elektrisk svingbart og aftageligt forhandlertræk sammen. Derudover kan biler med `towWeightKg: 0` (som VW ID.3 og Cupra Born) faktisk godkendes til **cykelholder på krog** (55–75 kg kugletryk), men sorteres helt fra. |
| **One-pedal drive** | ❌ **Mangler** | Ikke i `CarTrim` | Vigtig skillelinje for danske elbilister (Tesla/Volvo/Polestar/Hyundai/Kia/Nissan har fuld stop-one-pedal; VW/Škoda/Audi MEB har ikke). |
| **Opvarmet forrude** | ❌ **Mangler** | Ikke i `CarTrim` | Meget efterspurgt i dansk vintervejr (standard/tilvalg hos VW, Škoda, Ford, Volvo m.fl.). |
| **Læder / vegansk indtræk / stof** | ❌ **Mangler** | Ikke i `CarTrim` | Både efterspurgt (læder/kunstlæder nemt at tørre af med børn) og fravalgt (mange foretrækker stof/Alcantara). |
| **Premium lydanlæg** | ❌ **Mangler** | Nævnes kun i `highlightsDa` | Flere bilkort nævner selv *"Premium lydanlæg"*, men køberen kan ikke filtrere på det. |
| **Privatleasing-egnethed** | ❌ **Mangler** | Ikke i `CarTrim` | 25–35 % af private nybiler i DK privatleases; relevant som v2-dimension (pris/md. eller leasing-venlighed). |

### 1.2 Yderligere oversete kriterier med høj relevans i Danmark
1. **Fysiske knapper til klima/lyd** *(P2)* — et af de hyppigste fravalgskriterier blandt danske bilkøbere i 2024–2026 (f.eks. Renault/Kia/Hyundai/Škoda vs. Tesla/Volvo EX30).
2. **El-forbrug / effektivitet (`whPerKm` eller `km/kWh`)** *(P1)* — fuldender driftsøkonomien for elbiler på lige fod med `fuelConsumptionKmL`.
3. **Batterikapacitet netto (`batteryNetKwh`)** *(P2)* — allerede lagret på 79/108 trims (63/63 elbiler), nem at eksponere til nørdede købere.
4. **Flad gulv/indstigning / hundevenlig læssekant** eller **skiluge / 40:20:40 splitbagsæde** *(P2)* — væsentligt for familier på skiferie og hundeejere.
5. **Indbygget Google Automotive / dansk ruteplanlægning med ladestop** *(P2)* — centralt for elbilister på langtur.
6. **Pris-interval (min. pris) eller brugtbil ældre end 3 år** *(P2)* — i dag findes kun `maxPriceDkk` og `priceUsed1To3YrDkk`, så 4–6 år gamle brugtbiler (100k–180k kr. familie-klassen) ikke er dækket.

---

## 2. Synonym- & søgemotor-audit (30+ danske hverdagsfraser)

### 2.1 Arkitekturfund: To forskellige søgemotorer i kodebasen
- **Live UI** (`src/components/criteria/CriterionSearchBar.tsx`) bruger **`searchCriteriaCatalog()`** fra `src/components/criteria/searchHelpers.ts`.
- **Unit-tests** (`src/engine/matcher.test.ts`) tester **`searchCriteria()`** fra `src/engine/searchSynonyms.ts`, som **ikke importeres af nogen UI-komponent**.
- Resultatet er, at UI-søgningens fejl og scoring-afvigelser ikke opdages af `npm test`.

### 2.2 Rodårsag til falske hits: Substring-match uden ordgrænse
I både `searchHelpers.ts` (linje 180: `qNorm.includes(synNorm)`) og `searchSynonyms.ts` (linje 76) matches korte 2–3-bogstavers synonymer **midt inde i andre ord**:
- `fuelType` har synonymet `"el"` (og `popular: true`) → matcher `"køling"` (`ko**el**ing`), `"cykelholder"` (`cyk**el**holder`), `"el-bagklap"`, `"elcykel"`.
- `memorySeats` har synonymet `"par"` → matcher `"parkering"` (`**par**kering`) med score 92!
- `zeroToHundredSec` har synonymet `"hurtig"` → matcher `"hurtigladning"` med score 92!
- `v2l` har `"camping"` → matcher `"campingvogn"`; `dcChargeKw` har `"ferie"` → matcher `"skiferie"`.
- I multi-token-fallback (`searchHelpers.ts` linje 222) matcher `"one"` inde i `"z**one**t"`, `"telef**one**n"` og `"reparati**one**r"`.

### 2.3 Testtabel: 30 danske hverdagsfraser mod live UI (`searchCriteriaCatalog`)

| # | Søgefrase | Live UI-resultat (Top 3 med score) | Vurdering | Problem / Anbefaling |
| :-: | --- | --- | :---: | --- |
| 1 | `"barnevogn"` | `trunkLiters` (112), `powerTailgate` (112) | ✅ | Rammer plet. |
| 2 | `"autostol"` | `isofixCount` (110) | ✅ | Rammer plet. |
| 3 | `"3 autostole"` | `isofixCount` (104, værdi=3) | ⚠️ | Smart tal-parsing, men matcher små biler (Polo/R5/E-208) med forreste ISOFIX. |
| 4 | `"cykelholder"` | `towbarFactory` (110), **`fuelType` (94)**, `trunkMaxLiters` (92) | ⚠️ | Falsk #2 (`"el"` i cykel). Bør i stedet vise `towWeightKg` + `roofLoadKg`. |
| 5 | `"tagboks"` | `roofLoadKg` (110) | ✅ | Rammer plet. |
| 6 | `"vinterdæk"` | `heatPump` (94), `heatedSeatsFront` (94), `heatedSteeringWheel` (94) | ⚠️ | Intet kriterium for dæk; vinter-substring giver dog relevante vinterkriterier. |
| 7 | `"4x4"` | `drivetrain` (110) | ✅ | Rammer plet (men sætter ikke `value=['awd']` eksplicit hvis allerede valgt). |
| 8 | `"automatgear"` | `automaticTransmission` (122) | ✅ | Rammer plet. |
| 9 | `"krog"` | `towWeightKg` (112), `towbarFactory` (110) | ✅ | Rammer plet. |
| 10 | `"trækkrog"` | `towWeightKg` (94), `towbarFactory` (92) | ✅ | Rammer plet. |
| 11 | `"soltag"` | `sunroofOpenable` (112), `panoramicFixedGlass` (52) | ✅ | Skelner forbilledligt mellem åbneligt og fast glas. |
| 12 | `"glastag"` | `panoramicFixedGlass` (120), `sunroofOpenable` (54) | ✅ | Rammer plet. |
| 13 | `"hurtigladning"` | `dcChargeKw` (100), **`zeroToHundredSec` (92)** | ❌ | **Falsk #2** (`"hurtig"` → 0–100) og **misser `dc10to80Min`** helt! |
| 14 | `"garage"` | `lengthMm` (110) | ✅ | Rammer plet. |
| 15 | `"økonomisk"` | `fuelConsumptionKmL` (110) | ⚠️ | Misser `maxPriceDkk`, `monthlyOwnerTaxDkk` og elbil-økonomi. |
| 16 | `"grøn afgift"` | `monthlyOwnerTaxDkk` (92) | ✅ | Rammer plet. |
| 17 | `"billig"` | `maxPriceDkk` (112) | ✅ | Rammer plet. |
| 18 | `"familiebil"` | `bodyType` (112), `euroNcapStars` (78) | ⚠️ | Bør også foreslå `trunkLiters` og `seats`. |
| 19 | `"kinesisk"` | *(0 hits)* | ❌ | Intet mærke-/oprindelsesfilter. |
| 20 | `"læder"` | **`ventilatedSeats` (92)** | ❌ | **Misvisende hit** — brugeren vil have lædersæder, ikke kun sædekøling. |
| 21 | `"musik"` | `wirelessCarPlayAndroidAuto` (54) | ⚠️ | Ingen lydanlæg-kriterium; svag match via beskrivelse. |
| 22 | `"lyd"` | `quietCabin` (92) | ⚠️ | Kun støjniveau — intet lydanlæg/højttaler-kriterium. |
| 23 | `"anlæg"` | **`threeZoneClimate` (84)** | ❌ | **Misvisende hit** (`klima**anlæg**`) ved søgning efter lydanlæg. |
| 24 | `"opvarmet forrude"` | **`headUpDisplay` (92)**, `heatedSteeringWheel` (59) | ❌ | **Direkte forkert** (`"forrude"` → HUD). |
| 25 | `"one pedal"` | **`warrantyYears` (59), `keylessEntry` (57), `threeZoneClimate` (57)** | ❌ | **Komplet støj** pga. `"one"`-substring i danske ord. |
| 26 | `"privatleasing"` | *(0 hits)* | ❌ | Ingen leasing-støtte eller forklarende empty-state. |
| 27 | `"mærke"` / `"skoda"` | *(0 hits)* | ❌ | **P0-hul:** Bruger der søger efter et bilmærke møder en blindgyde. |
| 28 | `"batterigaranti"` | `warrantyYears` (94) | ⚠️ | Viser bilens generelle fabriksgaranti i stedet for batterigaranti (f.eks. 3 år vs. 10 år på Toyota). |
| 29 | `"køling"` | **`fuelType` (94)**, `ventilatedSeats` (92), `appRemoteClimate` (52) | ❌ | **Komisk bug:** `"el"` i `ko**el**ing` gør at `Drivmiddel` slår `Sædekøling`! |
| 30 | `"parkering"` | `rearCamera` (112), `parkingSensors` (110), **`memorySeats` (92)** | ❌ | **Bug:** `"par"` i `**par**kering` ranker `Memory-sæder` over `360°-kamera` og `Maks. længde`! |

*(Ekstra fund: `"rækkevidde vinter"` viser ikke `realWorldRangeKm` i top 3; `"el-bagklap"` og `"elcykel"` får `fuelType` som #2; `"kablet carplay"` foreslår stadig `wirelessCarPlayAndroidAuto`.)*

**Opsummering af søgetest:** Ud af 30 hverdagsfraser rammer **13 rent (✅)**, **8 delvist/med forbehold (⚠️)** og **9 fejler direkte eller giver vildledende støj (❌)**.

---

## 3. Dansk bilmarkeds-dækning (108 trims vs. Danmark 2024–2026)

### 3.1 Krydstjek mod Danmarks Top-20 / Top-30 nybilsalg (2025 & 2026)

Data fra Mobility Denmark / Bilstatistik.dk / Nummerplade.net viser et rekordstærkt elbilmarked i Danmark (**68,5 % elbilandel i 2025**, stigende til **83–90 % i 2026**):

#### Top 20 i Danmark 2025 (19 af 20 dækket = **95 %**)
- ✅ **Dækket (19):** Škoda Elroq (#1), VW ID.4 (#2), Tesla Model Y (#3 — inkl. 2025-opdatering/Juniper), Škoda Enyaq (#4), VW ID.3 (#5), Audi Q4 e-tron (#6), VW ID. Buzz (#7), VW ID.7 (#8), Mercedes EQA (#9), Mercedes EQB (#10), Toyota Yaris (#11), VW T-Roc (#12), Kia EV3 (#13), BMW iX1 (#14), Renault 5 (#15), Toyota bZ4X (#16), XPeng G6 (#18), Renault Scenic (#19), Volvo EX40 (#20) — plus plads 21–29 (Citroën ë-C3, BMW X1, Hyundai Ioniq 5, Ford Explorer, Nissan Ariya, Toyota Aygo X, Audi A5, BMW 3-serie, Tesla Model 3).
- ❌ **Mangler i 2025 Top 30:**
  - **Cupra Formentor** (#17 i 2025, 2.731 stk. — PHEV/benzin)
  - **BMW i5 / i5 Touring** (#30 i 2025, 1.788 stk. — vigtig el-stationcar!)

#### Top 20 i Danmark 2026 (15 af 20 dækket = **75 %** — markant 2026-efterslæb!)
| 2026-placering | Model | Registreringer (DK 2026) | Status i kataloget |
| :-: | --- | --: | --- |
| #1 | Toyota bZ4X | 8.690 | ⚠️ Kun 1 trim (2025 FWD) — mangler 2026-opdatering & AWD |
| #7 | **Toyota C-HR** | 4.494 | ❌ **Mangler helt** (Hybrid / PHEV / ny C-HR+ el) |
| #13 | **Mercedes-Benz CLA** | 3.261 | ❌ **Mangler helt** (ny elektrisk CLA EQ, op til ~790 km WLTP) |
| #14 | **Toyota Urban Cruiser** | 3.241 | ❌ **Mangler helt** (ny kompakt el-SUV i prisstærkt segment) |
| #15 | **Mercedes-Benz GLB** | 3.156 | ❌ **Mangler helt** (ny elektrisk/hybrid GLB, 7-sæders-mulighed) |
| #16 | **BMW iX3** | 2.996 | ❌ **Mangler helt** (Neue Klasse el-SUV — enorm dansk efterspørgsel) |

*(Derudover har 97 af 108 trims `year: 2025` og kun 2 har `year: 2026`, så kataloget bærer præg af at være skåret medio 2025).*

### 3.2 Mærke-repræsentation vs. dansk Top-10 salg (2025)

| DK 2025 Mærke-rang | Mærke | Solgte biler DK 2025 | Trims i appen | Dækningsvurdering |
| :-: | --- | --: | :-: | --- |
| #1 | Volkswagen | 32.361 | 17 | ✅ Stærk (mangler ID.5, ID.7 Fastback/GTX) |
| #2 | Škoda | 21.090 | 11 | ✅ Stærk (mangler **Superb Combi**) |
| #3 | **Mercedes-Benz** | 15.876 | **3** | ❌ **Kraftigt underrepræsenteret** (mangler CLA, GLB, C-klasse, EQE) |
| #4 | **Audi** | 13.862 | **2** | ❌ **Kraftigt underrepræsenteret** (mangler Q6 e-tron, A6 e-tron, A3, Q3) |
| #5 | **BMW** | 13.646 | **4** | ⚠️ Underrepræsenteret (mangler **iX3**, **i5 Touring**, iX2) |
| #6 | Toyota | 10.395 | 8 | ⚠️ God bredde, men mangler **C-HR** og **Urban Cruiser** |
| #7 | Tesla | 9.603 | 4 | ✅ God (Model 3 & Model Y 2025-opdateret; dog mangler 7-sæders Y) |
| #8 | Renault | 9.511 | 4 | ⚠️ God EV-kerne, mangler **Renault 4 E-Tech** & Clio |
| #9 | **Cupra** | 8.505 | **2** | ❌ **Kraftigt underrepræsenteret** (mangler **Formentor** & Terramar) |
| #10 | Hyundai | 7.231 | 8 | ✅ Stærk (mangler evt. Ioniq 9) |

**Helt fraværende mærker i kataloget (0 trims):** **Opel** (Corsa, Astra/Astra ST, Frontera, Grandland), **Honda** (Jazz, HR-V), **Fiat** (500e, Grande Panda), **Smart** (#1, #3), **Zeekr** (X, 001, 7X), **Jeep** (Avenger), **Leapmotor** (#25 mærke i DK 2026 med 1.554 biler), **Deepal** (#30 i DK 2026).  
**Kun 1 trim i kataloget:** XPeng (mangler G9/P7+), Citroën (mangler ë-C3 Aircross 7s, ë-C4, C5 Aircross), MINI (mangler Cooper E/SE), Suzuki (mangler Vitara/S-Cross).

---

### 3.3 Dækningsmatricer (Prisbuckets × Drivmiddel × Karrosseri)

#### A. Prisbuckets — Nypris (`priceNewDkk`, n = 100) vs. Brugt 1–3 år (`priceUsed1To3YrDkk`, n = 91)

| Prisinterval (DKK) | Nye biler (total) | Fordeling (ny) | Brugte 1–3 år (total) | Fordeling (brugt) | Vurdering |
| --- | :-: | --- | :-: | --- | --- |
| **< 200.000** | **9** | 5 el, 3 benzin, 1 hybrid | **23** | 9 el, 10 benzin, 3 hybrid, 1 PHEV | ⚠️ Nypris < 200k er tynd (mangler BYD Dolphin Surf, Fiat Grande Panda, Opel Frontera/Corsa, Leapmotor T03). |
| **200.000–299.999** | **26** | 20 el, 5 benzin, 1 hybrid | **43** | 28 el, 5 hybrid, 5 benzin, 5 PHEV | ✅ Katalogets stærkeste zone ("sweet spot" for dansk elbilkøb). |
| **300.000–399.999** | **35** | 27 el, 4 hybrid, 3 benzin, 1 PHEV | **14** | 8 el, 3 PHEV, 2 diesel, 1 hybrid | ✅ Stærk ny-dækning, men tyndere brugt (mange 2025-modeller uden brugtpris endnu). |
| **400.000–499.999** | **16** | 10 el, 2 hybrid, 2 benzin, 1 diesel, 1 PHEV | **9** | 6 PHEV, 1 el, 1 benzin, 1 diesel | ⚠️ Kun 1 brugt elbil i 400–500k (Kia EV9). |
| **500.000+** | **14** | **1 el**, 9 PHEV, 3 diesel, 1 benzin | **2** | 1 diesel, 1 PHEV | ❌ **Kæmpe hul for premium elbiler!** Kun Kia EV9 repræsenterer el ≥ 500k. |

*(Bemærk: 17 nye modeller har `priceUsed1To3YrDkk: null`, mens 8 modeller kun sælges brugt (`priceNewDkk: null`).)*

#### B. Drivmiddel × Karrosseri-matrix (alle 108 trims)

| Drivmiddel | Bybil | Hatchback | Stationcar | SUV / Crossover | Sedan | MPV | Total |
| --- | :-: | :-: | :-: | :-: | :-: | :-: | :-: |
| **Elbil (`el`)** | 5 | 9 | **2** | **39** | 6 | 2 | **63** (58 %) |
| **Plug-in hybrid (`phev`)** | 0 | 1 | 5 | 10 | 0 | 0 | **16** (15 %) |
| **Hybrid (`hybrid`)** | 0 | 3 | 2 | 4 | 0 | 0 | **9** (8 %) |
| **Benzin (`benzin`)** | 3 | 5 | 4 | 3 | 0 | 1 | **16** (15 %) |
| **Diesel (`diesel`)** | 0 | 0 | 2 | 2 | 0 | 0 | **4** (4 %) |
| **TOTAL** | **8** | **18** | **15** | **58** (54 %) | **6** | **3** | **108** |

#### C. Kritiske segment-stresstests (hvor rammer køberen 0–2 resultater?)

| Køberscenarie | Antal trims i dag | Hvad der findes — og hvad der mangler |
| --- | :-: | --- |
| **El-stationcar (ny)** | **2** | Kun **VW ID.7 Tourer** (410k & 470k). **0 valg under 400k!** Mangler **Opel Astra Electric ST**, **Peugeot E-308 SW**, **BMW i5 Touring**, **Audi A6 e-tron Avant**, brugt **MG5**. |
| **Ny stationcar (alle drivmidler) < 400.000 kr.** | **1** | Kun **Toyota Corolla TS 1.8 Hybrid** (355k). Mangler budget-stationcars (Škoda Octavia ny basis/brugt, Opel Astra ST, Peugeot 308 SW, Kia Ceed SW). |
| **7-sæders bil (alle drivmidler)** | **6** | El: Peugeot E-5008 (360k), Mercedes EQB (420k), VW ID. Buzz Lang (450k), Kia EV9 (550k). Benzin: Dacia Jogger (251k, **kun manuelt gear!**). Diesel: Škoda Kodiaq (650k). **0 hybrid/PHEV 7-sæders** og **0 automatgear 7-sæders < 360k ny!** Mangler **Citroën ë-C3 Aircross 7s (~220k el)**, **Dacia Jogger Hybrid 140 (automatgear)**, **Mercedes GLB**, **Hyundai Ioniq 9**, **Volvo EX90**. |
| **Premium elbil ≥ 500.000 kr. ny** | **1** | Kun **Kia EV9**. Mangler **Audi Q6 e-tron**, **Audi A6 e-tron**, **BMW i5 / iX3**, **Mercedes EQE**, **Volvo EX90**, **Polestar 3**, **XPeng G9**, **Zeekr 001**. |
| **Kompakt SUV (≤ 4,50 m) med åbneligt soltag** | **12** | **Overraskende stærkt dækket!** 8 elbiler (BYD Atto 3 som standard; Kia EV3, Kona EV, E-2008, Volvo EX40, BMW iX1, Mercedes EQA som tilvalg) + T-Roc, Puma, Tucson, BMW X1. |
| **Elbil med ≥ 1.500 kg trækvægt** | **13** | Godt dækket (Model Y, EV6, EV9, Ioniq 5/6, EX30 Twin, EX40, Polestar 2/4, Sealion 7, XPeng G6, BMW i4). Mangler dog **Škoda Enyaq/Elroq/ID.4 AWD-opgraderinger** (1.200–1.400 kg) og **Audi Q6 e-tron (2.400 kg) / BMW iX3 (2.000 kg)** til campingvogn. |
| **Elbil med 22 kW AC-ladning** | **5** | Kun Renault Megane/Scenic, Volvo EX30 Ultra og Nissan Ariya. Mangler **Smart #1/#3**, **Renault 4**, samt 22 kW-tilvalg på Audi/BMW/Mercedes. |
| **Oprindelses-balance (Kina vs. Europa)** | 8 rene kinesiske + 7 Volvo/Polestar (Geely) + 1 MINI | Europa: 54 trims (50 %), Sydkorea: 16 (15 %), Japan: 13 (12 %), USA/Ford: 9 (8 %), Kina/Geely: 16 (15 %). God bredde, men kræver filter så køberen selv kan vælge til/fra. |

---

## 4. Prioriteret handlingsplan (P0 / P1 / P2)

### P0 — Skal fikses først (højeste effekt, v1.1 "quick wins")

1. **Tilføj `brand` (Mærke-valg) og `brandExclude` / oprindelses-presets i kriteriekataloget**
   - `CarTrim.brand` findes allerede på alle 108 trims (nul dataindtastning krævet for selve mærkelisten!).
   - Tilføj kriteriet **`brand`** (`enumMulti` med alle 24 mærker + hurtig-knapper som *"Europæiske mærker"*, *"Fravælg kinesiske mærker"*, *"VW/Škoda/Audi/Cupra"*) samt synonymer for hvert mærkenavn (`"skoda"`, `"vw"`, `"tesla"`, `"kinesisk"`, `"europæisk"`, `"tysk"`, `"japansk"`).
   - Overvej også en simpel fritekst-søgning på bilnavn i toppen af `ResultsList.tsx`, så brugere kan slå *"Elroq"* eller *"Superb"* op på 1 sekund.

2. **Fiks søgemotoren: Konsolidér til én motor + indfør ordgrænse-matching**
   - Afvikl dubleringen mellem `src/engine/searchSynonyms.ts` og `src/components/criteria/searchHelpers.ts` (lad UI importere én fælles motor som testes i `vitest`).
   - Erstat blind `qNorm.includes(synNorm)` med **ordgrænse-/token-matching** for synonymer under 4 tegn (`"el"`, `"par"`, `"app"`, `"ski"`, `"led"`, `"hud"`, `"one"`), så `"køling"` ikke længere slår `Sædekøling` med `Drivmiddel`, `"parkering"` ikke returnerer `Memory-sæder`, og `"one pedal"` ikke giver 3 tilfældige hits.
   - Ret specifikke synonym-huller:
     - Tilføj `"hurtigladning"`, `"lynladning"`, `"hurtiglader"` til `dc10to80Min` (og fjern substring-støj fra `"hurtig"` på `zeroToHundredSec`).
     - Tilføj `"økonomisk"` også til `maxPriceDkk` og `monthlyOwnerTaxDkk`.
     - Tilføj `"cykelholder"` til `towWeightKg` og `roofLoadKg`.
     - Fjern `"lædersæder"` fra `ventilatedSeats` (så `"læder"` ikke vildleder).
     - Få `"rækkevidde vinter"` til at prioritere `realWorldRangeKm` + `heatPump`.

3. **Adskil `3 autostole på bagsædet` fra samlet `isofixCount`**
   - Tilføj boolean-kriteriet **`threeRearChildSeats`** (*"Plads til 3 autostole på bagsædet"*) eller markér tydeligt i `isofixCount`-beskrivelsen/UI'et, hvornår 3. ISOFIX sidder på forsædet — så søgning på `"3 autostole"` ikke anbefaler en Renault 5 eller Peugeot E-208 til en trebarnsfamilie.

4. **Luk de 6 største 2025/2026 Top-20-huller i bilkataloget (høj volumen i DK)**
   - Tilføj først disse **6 højvolumens-modeller**:
     1. **Toyota C-HR** (#7 i DK 2026 — Hybrid & PHEV)
     2. **Mercedes-Benz CLA Electric** (#13 i DK 2026 — lang rækkevidde sedan/shooting brake)
     3. **Toyota Urban Cruiser** (#14 i DK 2026 — kompakt el-SUV)
     4. **BMW iX3 (Neue Klasse)** (#16 i DK 2026 — ny top-el-SUV)
     5. **Mercedes-Benz GLB (el/7-sæders)** (#15 i DK 2026)
     6. **Cupra Formentor** (#17 i DK 2025 — PHEV/benzin)
   - Opdatér samtidig **Toyota bZ4X** med 2026-facelift + AWD-trim.

---

### P1 — Høj værdi i v1.1 / v1.2 (lukker de største segment- og kriteriehuller)

5. **Eksponér `batteryWarrantyYears` som kriterium + tilføj `carPlayAndroidAuto` (inkl. kablet)**
   - `batteryWarrantyYears` er allerede befolket på 84/108 trims (63/63 elbiler) → ~15 minutters arbejde at eksponere som `minNumber` (7 / 8 / 10 år).
   - Tilføj `carPlayAndroidAuto` (*"Apple CarPlay / Android Auto (kablet el. trådløs)"*) eller lad trådløs opfylde generel CarPlay (ligesom `sunroofOpenable` allerede opfylder `panoramicFixedGlass` i `matcher.ts`!), og udfyld de 3 manglende MG4-trims.

6. **Luk de 4 kritiske segmenthuller i bilkataloget (~15–18 nye trims)**
   - **El-stationcars:** BMW i5 Touring (#30 i DK 2025), Audi A6 e-tron Avant, Opel Astra Electric Sports Tourer, Peugeot E-308 SW, brugt MG5 Electric.
   - **Overkommelige & store 7-sæders:** Citroën ë-C3 Aircross (7-sæders el ~220k), Dacia Jogger Hybrid 140 (automatgear!), Hyundai Ioniq 9, Volvo EX90.
   - **Premium EV'er ≥ 500k + underrepræsenterede top-5 mærker:** Audi Q6 e-tron, Audi A3/Q3, Mercedes EQE, Škoda Superb Combi (PHEV/benzin — dansk stationcar-ikon), VW ID.5, XPeng G9 / Zeekr X / 001.
   - **Budget-elbiler & mærkebredde:** BYD Dolphin Surf (~150k), BYD Seal U DM-i (PHEV), Renault 4 E-Tech, Kia EV4 / EV5, Mazda 6e, Opel Frontera Electric, Fiat Grande Panda, Smart #1 / #3, Suzuki Vitara.

7. **Forbedr tal-UX på `lengthMm`, `acChargeKw` og `towbarFactory`**
   - Vis `lengthMm` som `4,40 m` i UI og understøt `"4,4 m"` i søgefeltet.
   - Skift `acChargeKw` til diskrete trin (`3.7 / 7.4 / 11 / 22 kW`) i stedet for `step: 1`.
   - Præcisér på `towbarFactory` om trækket er *elektrisk svingbart* eller *aftageligt*, og overvej et felt/note for **cykelholder-godkendelse på 0 kg-biler** (VW ID.3, Cupra Born).

8. **Tilføj strømforbrug (`whPerKm` / `km/kWh`) for elbiler + opvarmet forrude (`heatedWindshield`)**
   - Giver elbiler et reelt driftsøkonomi-kriterium ved siden af `fuelConsumptionKmL`.
   - Løser det hyppige vinterønske *"opvarmet forrude"* (og fjerner falsk HUD-match).

---

### P2 — Stærke v2-udvidelser ("Næste niveau")

9. **Nye komfort- og elbil-kriterier:**
   - **One-pedal drive** (`onePedalDrive`, boolean) — med tydelig note om fuld opbremsning til stilstand.
   - **Premium lydanlæg** (`premiumAudio`, boolean — f.eks. Harman Kardon, Canton, Bose, B&O, Sonos).
   - **Indtræk / sædemateriale** (`upholstery`: stof / kunstlæder-vegansk / læder / Alcantara).
   - **Fysiske knapper til klima** (`physicalClimateButtons`, boolean) — høj dansk brugerværdi.
   - **Bilens bredde (`widthMm`)** til snævre garager og gamle danske carporte.

10. **Privatleasing & TCO-lag (Total Cost of Ownership):**
    - Estimeret månedlig udgift (strøm/brændstof + grøn ejerafgift + forsikringsklasse + service) samt indikator for attraktive **privatleasing-modeller** i Danmark.

11. **Udvidet brugtbil-horisont (3–6 år, 100.000–200.000 kr.):**
    - Mange danske familier kigger på 2020–2023-modeller (f.eks. brugt Kia Niro EV, Hyundai Kona EV 1. gen, VW e-Golf, Škoda Octavia/Superb 2021, Kia Ceed SW). En ekstra prisbasis (`3–6 år brugt`) vil åbne appen for budgetsegmentet under 175.000 kr.

12. **Graceful empty-state ved ikke-understøttede søgeord:**
    - Når en bruger søger på ord som `"privatleasing"`, `"vinterdæk"` eller `"farve"`, bør dropdown'en vise en hjælpsom dansk forklaring (f.eks. *"Privatleasing er endnu ikke et filter — brug Budget som rettesnor"*) frem for blot *"Ingen kriterier fundet"*.
