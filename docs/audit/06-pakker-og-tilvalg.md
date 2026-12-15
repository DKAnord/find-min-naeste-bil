# Audit #6: Pakker, Udstyrsniveauer (Trims) & Tilvalgs-navigation

**Auditor:** `audit-packages` (Forensic Package, Trim & Option-Navigation Auditor)  
**Projekt:** *Find Ronni's næste bil* (`/config/workspace/find-min-naeste-bil`)  
**Katalog revideret:** `108` bilvarianter (`63` EV i `src/data/cars/ev.ts`, `45` ICE/Hybrid i `src/data/cars/ice-hybrid.ts`) · `402` `optional`-udstyrsposter fordelt på `103` biler (`81` biler med ≥ 2 tilvalg) · `19` multi-trim modelfamilier  
**Reviderede filer:** `src/engine/matcher.ts`, `src/engine/compromise.ts`, `src/data/cars/ev.ts`, `src/data/cars/ice-hybrid.ts`, `src/data/criteria.ts`, `src/components/results/CarMatchCard.tsx`, `src/components/results/SmartCompromiseBanner.tsx`, `src/components/results/CarDetailModal.tsx`, `src/components/compare/CompareModal.tsx`, `src/components/visuals/ParetoValueChart.tsx`, `src/App.tsx`

---

## Samlet Dom & Score: **5 / 10**

> **Kort konklusion:** Appen har et imponerende stærkt fundament — **0 ud af 402** tilvalg mangler pris eller dansk note, **32 biler** deduplikeres korrekt på eksakt ens `noteDa`, og brugerfladen viser en forbilledligt gennemsigtig *"Basispris + tilvalg = samlet ca.-pris"*-opdeling på kort, detaljemodal og sammenligning.  
> **Men under motorhjelmen knækker pakke-navigationen på 5 kritiske P0-fejl**, som direkte fordrejer priser, dræber budget-egnede biler og fodrer *Smart Kompromis*-motoren med falske besparelser:
> 1. **Fantom-overpriser på +15.000 til +70.000 kr.** pga. skrøbelig streng-deduplikering (`noteDa.toLowerCase()`), hierarkiske pakker (BMW/Volvo/Hyundai) og **18 elbiler** der dobbelt-opkræves for soltag + glastag — samt en **klikrækkefølge-afhængig pris-bug** på Peugeot 308 SW!
> 2. **"Budget-fælden":** Når brugeren låser `maxPriceDkk` som **Skal have** (`mustHave: true`), tilføjer `matcher.ts` alligevel alle bløde tilvalgs-ønsker (`mustHave: false`) *før* budgettjekket — og **udrydder 9 ud af 53 budget-egnede biler** (inkl. Tesla Model Y RWD, Škoda Elroq 85, Renault Scenic 87) i stedet for at lade bilen bestå inden for budget uden de bløde tilvalg.
> 3. **Forældet `maxPriceDkk`-dom i same-car kompromiser:** `compromise.ts` gen-evaluerer aldrig `maxPriceDkk` efter fravalg af en pakke — så en bil, der falder ned *under* budgettet, stadig står som `❌ over budget` i detaljemodalen!
> 4. **Brugtbiler (`used` & `both`) får 100 % nyvogns-pakkepris oveni:** Op til **+45,6 %** kunstig prisoppustning — og en brugt Hyundai Kona EV ender dyrere end sin egen nybils-basispris!
> 5. **Koblede kriterier (`towWeightKg` uden `towbarFactory`):** `73 af 96` biler med trækvægt kræver tilkøb af krog (gns. `+12.488 kr.`), men selv appens egen preset *"Rummelig familiebil med træk"* udelader `towbarFactory` — og `21` ICE/hybrid-trækbiler mangler helt `towbarFactory` i kataloget.

---

## 1. Pakke-deduplikering & Dobbelt-opkrævning (P0 — Kritisk)

### Hvordan `matcher.ts` fungerer i dag
I `src/engine/matcher.ts` (linje 222–250) deduplikeres pakker udelukkende ved eksakt, case-insensitiv match på hele `noteDa`-strengen:

```ts
const normNote = rawNote.toLowerCase();
if (rawPrice > 0 && normNote.length > 0 && seenPaidBundles.has(normNote)) {
  // pris = 0 kr., noteDa = `${rawNote} (inkl. i valgt pakke)`
}
```

Det virker for **32 biler** med helt identiske strenge (f.eks. `skoda-elroq-60-2025` hvor `camera360`, `matrixLed` og `headUpDisplay` alle har `"Indgår i Advanced-pakke"`). Men det fejler massivt i **4 konkrete fejlkategorier**:

---

### Fejl 1A: Samme danske fabrikspakke — forskellig `noteDa`-formulering (Direkte dobbelt-/tredobbelt-opkrævning)

Nedenstående **16 biler** (6 EV + 10 ICE/Hybrid) opkræver brugeren **flere gange for samme pakke eller samme udstyrstrin-opgradering**, fordi `noteDa` har en lille beskrivende variation eller hierarkisk pakke-overlap:

| # | Bil-ID (fil & linje) | Konfliktende tilvalg i kataloget | `matcher.ts` opkræver | Reel pakkepris | Fantom-overpris |
|---|---|---|---|---|---|
| 1 | **`polestar-4-lrsm-2025`** (`ev.ts:2140`) | `heatedSeatsRear`/`heatedSteeringWheel`/`threeZoneClimate`: `"Indgår i Plus-pakke"` (`+35.000`) · `matrixLed`: `"Pixel LED i Plus-pakke"` (`+35.000`) · `headUpDisplay`: `"HUD i Plus-pakke"` (`+35.000`) | **+105.000 kr.** (3×) | +35.000 kr. | **+70.000 kr.** |
| 2 | **`skoda-elroq-85-2025`** (`ev.ts:151`) | `camera360`/`matrixLed`: `"Indgår i Advanced-pakke"` (`+14.995`) · `headUpDisplay`: `"AR Head-up display i Advanced-pakke"` (`+14.995`) · `memorySeats`: `"El-førersæde i Advanced-pakke"` (`+14.995`) | **+44.985 kr.** (3×) | +14.995 kr. | **+29.990 kr.** |
| 3 | **`cupra-tavascan-endurance-2025`** (`ev.ts:2770`) | `camera360`/`matrixLed`: `"Indgår i Adrenaline-pakke"` (`+16.990`) · `headUpDisplay`: `"AR-HUD i Adrenaline-pakke"` (`+16.990`) · `panoramicFixedGlass`: `"Fast panoramaglastag i Adrenaline-pakke"` (`+12.990`) | **+46.970 kr.** (3×) | +16.990 kr. (1 pakke) | **+29.980 kr.** |
| 4 | **`skoda-enyaq-85-selection-2025`** (`ev.ts:286`) | `camera360`/`matrixLed`: `"Indgår i Advanced-pakke"` (`+15.995`) · `headUpDisplay`: `"AR Head-up display i Advanced-pakke"` (`+15.995`) | **+31.990 kr.** (2×) | +15.995 kr. | **+15.995 kr.** |
| 5 | **`polestar-2-lrsm-2025`** (`ev.ts:2075`) | **Pilot-pakke:** `adaptiveCruiseControl`: `"Indgår i Pilot-pakke"` (`+15.000`) + `laneCentering`: `"Pilot Assist i Pilot-pakke"` (`+15.000`). **Plus-pakke:** `panoramicFixedGlass` (`+25.000`) + `matrixLed`: `"Pixel LED i Pro/Plus-pakke"` (`+18.000`) | **+30.000 kr.** (Pilot) / **+43.000 kr.** (Plus) | +15.000 / +25.000 kr. | **+15.000 til +33.000 kr.** |
| 6 | **`volvo-ex40-er-plus-2025`** (`ev.ts:2009`) | `camera360`: `"Standard på Ultra"` (`+18.000`) · `matrixLed`: `"Pixel LED på Ultra"` (`+18.000`) · `sunroofOpenable`: `"Oplukkeligt panoramasoltag (Ultra/tilvalg)"` (`+13.500`) | **+49.500 kr.** (3×) | ~+18.000–30.000 kr. (Ultra-trin) | **+18.000 til +31.500 kr.** |
| 7 | **`kia-ev6-lr-upgrade-2025`** (`ev.ts:1477`) | `ventilatedSeats`: `"Indgår i GT-Line / Premium-pakke"` (`+14.999`) · `camera360`: `"Indgår i Assistentpakke"` (`+14.999`) · `headUpDisplay`: `"AR Head-up display som tilvalg"` (`+14.999`) — i DK indgår 360° + HUD + blindvinkel i samme teknologipakke/GT-Line-trin | **+44.997 kr.** (3×) | ~+14.999–29.998 kr. | **+14.999 til +29.998 kr.** |
| 8 | **`hyundai-kona-ev-lr-2025`** (`ev.ts:1680`) | **Trim-stige overlap:** `powerTailgate`: `"Indgår i Advanced-trim"` (`+12.995`) + `camera360`/`headUpDisplay`: `"Indgår i Ultimate-trim"` (`+19.995`) — Ultimate inkluderer allerede Advanced! | **+32.990 kr.** | +19.995 kr. | **+12.995 kr.** |
| 9 | **`hyundai-inster-lr-2025`** (`ev.ts:1620`) | `sunroofOpenable`: `"Oplukkeligt el-soltag på Advanced/Cross"` (`+8.995`) + `v2l`: `"230V V2L-udtag (Advanced)"` (`+5.995`) — begge kræver Advanced-trin | **+14.990 kr.** | Trin-opgradering + soltag | Overlap på trinpris |
| 10 | **`bmw-x1-xdrive25e-msport-2025`** (`ice-hybrid.ts:2323`) | **Hierarkiske pakker (2 grupper):** (a) `blindSpotMonitor` (`"Driving Assistant"` `+14.000`) + `adaptiveCruiseControl` (`"Driving Assistant Plus"` `+16.500`) + `laneCentering` (`"Driving Assistant Professional"` `+24.000`) — Professional indeholder Plus & basis! (b) `headUpDisplay` (`"Indgår i Innovation-pakke"` `+26.000`) indeholder i DK `Premium-pakke` (`+16.500`) + `Parking Assistant Plus` (`+16.500`)! | **+54.500 kr.** (ADAS) / **+59.000 kr.** (Tech) | +24.000 kr. / +26.000 kr. | **+30.500 til +63.500 kr.** |
| 11 | **`bmw-330e-touring-msport-2025`** (`ice-hybrid.ts:1122`) | `blindSpotMonitor`: `"Driving Assistant"` (`+15.000`) + `laneCentering`: `"Driving Assistant Professional"` (`+26.000`) — Professional indeholder Driving Assistant! | **+41.000 kr.** | +26.000 kr. | **+15.000 kr.** |
| 12 | **`volvo-v60-t6-recharge-plus-2024`** (`ice-hybrid.ts:1243`) | `camera360`: `"Standard på Ultimate/Ultra"` (`+12.000`) · `matrixLed`: `"Pixel LED på Ultra"` (`+14.000`) · `headUpDisplay`: `"Standard på Ultra"` (`+15.000`) — alle 3 er del af samme Ultra-trin | **+41.000 kr.** (3×) | ~+15.000–25.000 kr. (Ultra) | **+16.000 til +26.000 kr.** |
| 13 | **`volvo-xc60-t6-recharge-awd-plus-2025`** (`ice-hybrid.ts:2260`) | `sunroofOpenable`: `"El-panoramasoltag (standard i Ultra)"` (`+23.000`) · `ventilatedSeats`: `"Læder/ventilation i Ultra"` (`+25.000`) · `headUpDisplay`: `"Standard i Ultra"` (`+18.000`) — alle 3 er Ultra-standard | **+66.000 kr.** (3×) | ~+35.000–45.000 kr. (Ultra) | **+21.000 til +31.000 kr.** |
| 14 | **`mazda-cx-5-2-5-mhev-centreline-2026`** (`ice-hybrid.ts:2143`) | `sunroofOpenable`: `"El-soltag på Homura/Takumi"` (`+16.000`) + `camera360`: `"Standard fra Exclusive-Line/Homura"` (`+18.000`) — begge er i Homura-trinnet | **+34.000 kr.** | Homura-trin | **+16.000 kr.** |
| 15 | **`toyota-rav4-phev-awd-style-2025`** (`ice-hybrid.ts:1412`) | `ventilatedSeats`/`camera360`/`headUpDisplay`: `"Standard i Executive"` (`+28.000`, deduplikeres korrekt) + `sunroofOpenable`: `"El-panoramasoltag (Executive/tilvalg)"` (`+22.000`) | **+50.000 kr.** | Executive + evt. soltag | Risiko for dobbelt trim-opgradering |
| 16 | **`kia-sportage-1-6-phev-awd-upgrade-2024`** (`ice-hybrid.ts:1860`) | `ventilatedSeats`/`camera360`/`memorySeats`: `"Standard på GT-Line"` (`+15.000`, deduplikeres korrekt) + `sunroofOpenable`: `"El-panoramasoltag på GT-Line/tilvalg"` (`+18.000`) | **+33.000 kr.** | GT-Line + soltag | Risiko for dobbelt trim-opgradering |

> **Eksakt verificeret reproduktion (Polestar 4):**  
> Kriterier: `heatedSeatsRear`, `heatedSteeringWheel`, `threeZoneClimate`, `matrixLed`, `headUpDisplay` (alle 5 indgår i én dansk **Plus-pakke** til `+35.000 kr.`).  
> - Basispris: `465.000 kr.`  
> - Forventet `effectivePriceDkk`: **`500.000 kr.`** (`+35.000 kr.`)  
> - Faktisk `matcher.ts`-output: **`570.000 kr.`** (`+105.000 kr.` — **`+70.000 kr.` fantom-overpris!**)

> **Eksakt verificeret reproduktion (Škoda Elroq 85 Selection — forgifter Smart Kompromis!):**  
> Kriterier: `powerTailgate`, `camera360`, `matrixLed`, `headUpDisplay`, `memorySeats`, `towbarFactory`.  
> - `Elroq 60 Selection` deduplikeres korrekt (alle 3 har identisk `"Indgår i Advanced-pakke"`): `279.995 + 35.985 = 315.980 kr.` (`5/6`).  
> - `Elroq 85 Selection` **tredobbelt-opkræves** for `Advanced-pakke` (`14.995 × 3 = 44.985 kr.` + træk `10.995 kr.`): `319.995 + 55.980 = 375.975 kr.` (`6/6`), hvor den reelle pris er **`345.985 kr.`**.  
> - **Konsekvens i `compromise.ts`:** Motoren udråber et **falsk Smart Kompromis**: *"Spar 59.995 kr. (-16 %) med Elroq 60 Selection"* — selvom den reelle besparelse kun er **`30.005 kr.` (`-8,7 %`)**, hvilket er **UNDER** 10 %-grænsen!

---

### Fejl 1B: Klikrækkefølge-afhængig prissætning (Non-deterministisk pris-bug!)

**Rammer:** **`peugeot-308-sw-phev-180-allure-2024`** (`src/data/cars/ice-hybrid.ts:1066`)  
Her har to tilvalg **identisk `noteDa: "Standard på GT"`**, men **forskellig `optionPriceDkk`**:
- `heatedSteeringWheel`: `+5.000 kr.` · `"Standard på GT"`
- `matrixLed`: `+12.000 kr.` · `"Standard på GT"`

Fordi `matcher.ts` (L234–250) gemmer `seenPaidBundles.add(normNote)` på **første** forekomst i `state.criteria`-rækkefølgen og sætter efterfølgende til `0 kr.`:
- Hvis Ronni tilføjer **Ratvarme først**, derefter **Matrix LED**: `effectivePriceDkk = 244.000 kr.` (`+5.000 kr.` — Matrix LED bliver gratis!)
- Hvis Ronni tilføjer **Matrix LED først**, derefter **Ratvarme**: `effectivePriceDkk = 251.000 kr.` (`+12.000 kr.`)

**Den samme bil med præcis de samme kriterier koster 7.000 kr. forskelligt alt efter hvilken knap brugeren klikkede først!**  
*(Strukturelt bør samme `bundleId` altid opkræve `Math.max(...prices)` — eller bruge en samlet pakkepris uafhængig af rækkefølge.)*

---

### Fejl 1C: Systematisk dobbelt-opkrævning af Soltag + Glastag på **18 elbiler**

Hvis brugeren vælger både `sunroofOpenable` (*Åbent soltag*) og `panoramicFixedGlass` (*Glastag / panorama*), opkræves brugeren **2× soltagspris** (op til `+33.000 kr.` i stedet for `+16.500 kr.`) på alle **18 elbiler** i `ev.ts`, der eksplicit angiver begge felter som `optional` med forskellig `noteDa`:

1. `skoda-enyaq-60-selection-2025` (`+12.995` + `+12.995` = `+25.990 kr.`)
2. `skoda-enyaq-85-selection-2025` (`+12.995` + `+12.995` = `+25.990 kr.`)
3. `skoda-enyaq-85x-sportline-2025` (`+12.995` + `+12.995` = `+25.990 kr.`)
4. `kia-ev3-lr-prestige-2025` (`+6.999` + `+6.999` = `+13.998 kr.`)
5. `kia-ev3-lr-gt-line-2025` (`+6.999` + `+6.999` = `+13.998 kr.`)
6. `kia-ev6-lr-upgrade-2025` (`+9.999` + `+9.999` = `+19.998 kr.`)
7. `kia-ev9-awd-upgrade-7-2025` (`+14.999` + `+14.999` = `+29.998 kr.`)
8. `hyundai-inster-lr-2025` (`+8.995` + `+8.995` = `+17.990 kr.`)
9. `hyundai-kona-ev-lr-2025` (`+9.995` + `+9.995` = `+19.990 kr.`)
10. `volvo-ex40-er-plus-2025` (`+13.500` + `+13.500` = `+27.000 kr.`)
11. `peugeot-e2008-54-gt-2025` (`+11.990` + `+11.990` = `+23.980 kr.`)
12. `peugeot-e3008-73-gt-2025` (`+14.990` + `+14.990` = `+29.980 kr.`)
13. `peugeot-e5008-73-gt-7-2025` (`+14.990` + `+14.990` = `+29.980 kr.`)
14. `audi-q4-etron-45-sline-2025` (`+15.990` + `+15.990` = `+31.980 kr.`)
15. `bmw-ix1-edrive20-msport-2025` (`+14.500` + `+14.500` = `+29.000 kr.`)
16. `bmw-i4-edrive40-msport-2025` (`+15.900` + `+15.900` = `+31.800 kr.`)
17. `mercedes-eqa-250-plus-amg-2025` (`+16.500` + `+16.500` = `+33.000 kr.`)
18. `mercedes-eqb-250-plus-7-2025` (`+16.500` + `+16.500` = `+33.000 kr.`)

**Rodårsag i `matcher.ts` (L350–359):** Når både `panoramicFixedGlass` og `sunroofOpenable` er `optional` med samme pris, vælger `panoramicFixedGlass`-reglen `chosenKey = 'panoramicFixedGlass'` (`noteDa: "Via oplukkeligt panoramasoltag"`), mens `sunroofOpenable` vælger `chosenKey = 'sunroofOpenable'` (`noteDa: "Oplukkeligt panoramasoltag (tilvalg)"`). Da strengene afviger, fanges de ikke i `seenPaidBundles`. Ironisk nok virker deduplikeringen på ICE-bilerne (hvor `panoramicFixedGlass` er udeladt, så `matcher.ts` falder tilbage på samme `sunroofOpenable`-post) — men falder fra hinanden hvis `noteDa` mangler (`seenPaidBundles` deduplikeres heller ikke på `featureKey`!).

---

## 2. Basis-trim + Dyre Pakker vs. Højere Trim Standard ("Trim-fælden")

Alle **19 multi-trim modelfamilier** i kataloget blev stresstestet med 4–7 realistiske udstyrskrav:
`Škoda Elroq (3)`, `Škoda Enyaq (3)`, `VW ID.3 (2)`, `VW ID.4 (3)`, `VW ID.7 (2)`, `VW ID. Buzz (2)`, `Tesla Model 3 (2)`, `Tesla Model Y (2)`, `Kia EV3 (3)`, `Volvo EX30 (2)`, `Renault Scenic (2)`, `MG4 (3)`, `Toyota Corolla (2)`, `Škoda Octavia (2)`, `VW Golf (2)`, `VW Passat (2)`, `Toyota RAV4 (2)`, `VW Tiguan (2)`, `Škoda Kodiaq (2)`.

### Fundne Trim-inversioner (hvor basis-trim + pakker bliver DYRERE end højere trim)

1. **Škoda Elroq 50 Essential vs. Elroq 60 Selection** (krav: `varmepumpe`, `ratvarme`, `ACC`, `svingbart træk`):
   - **Elroq 50 Essential** (52 kWh, 375 km WLTP, 170 hk): `259.995 + 31.980 kr. (4 tilvalg)` = **`291.975 kr.`** (`4/4`)
   - **Elroq 60 Selection** (59 kWh, 428 km WLTP, 204 hk): `279.995 + 10.995 kr. (1 tilvalg)` = **`290.990 kr.`** (`4/4`)
   - ✅ **Rangeringen består testen:** `compareBestMatch` rangerer **Elroq 60 Selection FØR Elroq 50 Essential** (`290.990 < 291.975 kr.`), så brugeren får det bedre og billigere højere trim øverst!
2. **VW Passat 2.0 TDI 150 Business vs. 1.5 eHybrid 204 Style** (krav: `soltag`, `el-bagklap`, `Matrix LED`, `træk`, `360°-kamera`):
   - **TDI Business**: `534.995 + 73.000 kr.` = **`607.995 kr.`** (`4/5`)
   - **eHybrid Style**: `549.995 + 57.000 kr.` = **`606.995 kr.`** (`5/5`)
   - ✅ **Rangeringen består testen:** Style (`5/5`, `606.995 kr.`) slår Business (`4/5`, `607.995 kr.`) på både kriterier og pris.
3. **Škoda Elroq 85 vs. Elroq 60 — KORRUMPERET af Fejl 1A:**
   - Som dokumenteret i Sektion 1 puster den tredobbelte `Advanced-pakke` Elroq 85 op til `375.975 kr.` (`+29.990 kr.` fantom-pris), hvilket får `SmartCompromiseBanner` til at anbefale **Elroq 60** som et falsk `-16 %` kompromis!
4. **Manglende "Trim-opgraderings-tip" (UX-mulighed):**
   - Når Elroq 50 Essential med 4 tilvalg koster `291.975 kr.` og ligger lige under Elroq 60 Selection (`290.990 kr.`), viser UI'en ingen advarsel på Elroq 50-kortet om at *"Et højere udstyrsniveau af samme model (Elroq 60 Selection) er billigere inkl. dine krav"*. Det samme gælder **Kia EV3 Prestige** (`321.991 kr.`, `4/6` med 4 tilvalg) vs. **Kia EV3 GT-Line** (`348.993 kr.`, `6/6` med kun 2 tilvalg — `27.002 kr.` forskel for `360°`, `HUD`, `V2L`, `el-bagklap` standard) og **Renault Scenic 60 Techno** (`320.470 kr.`, `4/5`) vs. **Scenic 87 Iconic** (`350.480 kr.`, `5/5` + 27 kWh større batteri!).

---

## 3. "Budget-fælden": `maxPriceDkk` vs. Bløde Tilvalg (P0 — Kritisk)

### Problemet i `src/engine/matcher.ts` (linje 669–710)
`evaluateCar()` kører i to helt stive faser:
- **Pass 1:** Evaluerer *alle* ikke-budget kriterier og lægger **samtlige** tilvalgspakker (`mustHave: true` OG `mustHave: false`) oven i `effectivePriceDkk`.
- **Pass 2:** Evaluerer `maxPriceDkk` mod den oppustede `effectivePriceDkk`.

**Det bryder fundamentalt med meningen af `Skal have` vs. `Ønske`!**

### Eksakt reproduktion på 108-bils kataloget

#### Repro 3A: `Budget ≤ 350.000 kr. (Skal have)` + `Åbent soltag (Ønske)`
- **`kia-ev6-lr-upgrade-2025`**: Basispris `349.999 kr.` (**passer i budget!**) + blødt ønske `sunroofOpenable` (`+9.999 kr.`) = `359.998 kr.` → **BLOKERET (`passedMustHaves = false`)** og fjernet helt fra resultaterne!

#### Repro 3B: `Budget ≤ 350.000 kr. (Skal have)` + 4 bløde ønsker (`Åbent soltag`, `Svingbart træk`, `360°-kamera`, `Head-up display`)
Ud af **53** biler med `basePriceDkk ≤ 350.000 kr.` **udryddes 9 populære biler fuldstændigt fra resultatlisten** (`passedMustHaves = false`), selvom de alle overholder Ronnis ufravigelige budget uden (eller med færre af) de bløde tilvalg:

| Bilvariant | Basispris (inden for 350k!) | Påtvungne bløde tilvalg | Oppustet pris | Resultat i dag | Korrekt adfærd |
|---|---|---|---|---|---|
| **Škoda Elroq 85 Selection** | `319.995 kr.` | `+40.985 kr.` (3 tilvalg*) | `360.980 kr.` | ❌ **Slettet!** | ✅ `345.985 kr.` (med korr. dedup, eller `334.990 kr.` uden træk) |
| **Peugeot E-3008 73 kWh GT** | `329.990 kr.` | `+35.970 kr.` (3 tilvalg) | `365.960 kr.` | ❌ **Slettet!** | ✅ `344.980 kr.` (med soltag ELLER 360°+træk = `350.970`→ vælg 360° `339.980 kr.`) |
| **Cupra Tavascan Endurance** | `334.090 kr.` | `+44.970 kr.` (3 tilvalg*) | `379.060 kr.` | ❌ **Slettet!** | ✅ `345.080 kr.` (med træk) |
| **Hyundai Ioniq 6 LR Advanced** | `334.995 kr.` | `+32.490 kr.` (3 tilvalg) | `367.485 kr.` | ❌ **Slettet!** | ✅ `347.490 kr.` (med træk) |
| **Renault Scenic 87 kWh Iconic** | `339.990 kr.` | `+10.490 kr.` (træk) | `350.480 kr.` | ❌ **Slettet pga. 480 kr.!** | ✅ `339.990 kr.` (4/5 uden træk) |
| **Tesla Model Y RWD (2025)** | `339.990 kr.` | `+10.500 kr.` (træk) | `350.490 kr.` | ❌ **Slettet pga. 490 kr.!** | ✅ `339.990 kr.` (uden træk) |
| **Nissan Ariya 87 kWh Evolve** | `349.900 kr.` | `+10.900 kr.` (træk) | `360.800 kr.` | ❌ **Slettet!** | ✅ `349.900 kr.` (har soltag+360°+HUD standard!) |
| **XPeng G6 Long Range RWD** | `349.995 kr.` | `+11.995 kr.` (træk) | `361.990 kr.` | ❌ **Slettet!** | ✅ `349.995 kr.` (har 360° standard!) |
| **Kia EV6 LR Upgrade (84 kWh)** | `349.999 kr.` | `+52.992 kr.` (4 tilvalg) | `402.991 kr.` | ❌ **Slettet!** | ✅ `349.999 kr.` (uden tilvalg) |

*\*Inkluderer ovenikøbet fantom-overpris fra Fejl 1A!*  
Bemærk særligt **Nissan Ariya 87 Evolve (`349.900 kr.`)**, **Tesla Model Y RWD (`339.990 kr.`)** og **Renault Scenic 87 Iconic (`339.990 kr.`)**: De slettes fra søgningen pga. hhv. **480 kr.**, **490 kr.** og et blødt træk-ønske, selvom Ronni netop havde markeret **Budget som låst krav** og **Træk som blødt ønske**!

#### Repro 3C: `compromise.ts` gen-evaluerer aldrig `maxPriceDkk` efter option-drop! (P0)
I `src/engine/compromise.ts` (linje 167–188) opdaterer `buildSameCarOptionDropAlternatives()` kun de fravalgte boolean-kriterier og lader `maxPriceDkk`-resultatet stå **uændret fra `baseMatch`**:

- **Verificeret reproduktion (`suzuki-swift-1-2-hybrid-advance-2025`):**
  - Kriterier (alle bløde): `Budget ≤ 195.000 kr.`, `Automatgear`, `Sædevarme foran`, `Bakkamera`.
  - `baseMatch`: `184.990 + 25.000 = 209.990 kr.` (`3/4`, `maxPriceDkk: missed "209.990 kr. (+14.990 kr. over budget)"`).
  - Same-car kompromis fravælger `automaticTransmission` (`-25.000 kr.`):
    - `alternativeMatch.effectivePriceDkk` = **`184.990 kr.`** (NU **10.010 kr. UNDER budget!!**)
    - Men `alternativeMatch.criterionResults` fastholder: `status: 'missed', detailDa: '209.990 kr. (+14.990 kr. over budget)'`!
    - Og `alternativeMatch.fulfilledCount` rapporteres som **`2/4`** i stedet for **`3/4`**!
  - Når brugeren klikker **"Se denne bil"**, viser `CarDetailModal` både **`ca. 184.990 kr.`** øverst OG **`❌ 209.990 kr. (+14.990 kr. over budget)`** i kriterielisten lige nedenunder!

---

## 4. Brugtbils-tilstand (`used` & `both`) + Nyvogns `optionPriceDkk` (P0 — Høj)

### Hvad der sker i dag
`matcher.ts` (L659–693) tager `priceUsed1To3YrDkk` (brugtpris efter 1–3 års værditab) og lægger **100 % af nyvognens `optionPriceDkk`** direkte oveni — helt uden afskrivning og uden nogen advarsel i UI'en.

- **Omfang:** `86 ud af 91` brugt-egnede biler har `optional`-udstyrsposter.
- **Virkeligheden på det danske brugtmarked (Bilbasen / Biltorvet):**
  1. Man kan *ikke* "tilkøbe" et fabrikssoltag eller en `Innovation-pakke` til nypris på en 2 år gammel brugt bil — man leder efter et brugt eksemplar, der allerede har pakken monteret.
  2. Ekstraudstyr afskrives typisk **hurtigere** end basisbilen på 1–3 år (ofte kun **35–55 % restværdi** af nyvogns-pakkeprisen; anhængertræk eftermonteret holder dog ~70–85 % værdi).

### Verificerede ekstrem-eksempler i `marketMode: 'used'` og `'both'`

**A. Realistisk brugt-søgning med kun 3 tilvalg (`Åbent soltag` + `Svingbart træk` + `360°-kamera`):**
| Bil | Brugt basispris | Tillagt nyvogns-tilvalg | Samlet "brugtpris" | Merpris i % af brugtpris |
|---|---|---|---|---|
| **VW Golf 1.5 eTSI Style DSG** | `245.000 kr.` | `+49.000 kr.` | **`294.000 kr.`** | **+20,0 %** |
| **Hyundai Kona EV LR Essential** | `215.000 kr.` | `+41.485 kr.` | **`256.485 kr.`** | **+19,3 %** (**dyrere end ny basispris `254.995 kr.`!**) |
| **VW Golf GTE PHEV 272** | `269.000 kr.` | `+49.000 kr.` | **`318.000 kr.`** | **+18,2 %** |
| **Mazda CX-5 Centre-Line** | `265.000 kr.` | `+48.000 kr.` | **`313.000 kr.`** | **+18,1 %** |
| **Škoda Enyaq 60 Selection** | `225.000 kr.` | `+39.985 kr.` | **`264.985 kr.`** | **+17,8 %** |
| **Škoda Octavia Combi 1.5 eTSI** | `295.000 kr.` | `+50.000 kr.` | **`345.000 kr.`** | **+16,9 %** |

**B. Fuld udstyrs-søgning i `used`-tilstand (værste forvrængninger):**
- **`bmw-x1-xdrive25e-msport-2025`**: Brugt `395.000 kr.` + `+180.000 kr.` nyvogns-tilvalg (**+45,6 %!**) = `575.000 kr.` (nypris `619.900 kr.`)
- **`bmw-ix1-edrive20-msport-2025`**: Brugt `299.000 kr.` + `+93.000 kr.` (**+31,1 %!**) = **`392.000 kr.`** (**22.100 kr. DYRERE end nybilens basispris `369.900 kr.`!**)
- **`skoda-octavia-combi-1-5-etsi-selection-dsg-2025`**: Brugt `295.000 kr.` + `+110.500 kr.` (**+37,5 %!**) = `405.500 kr.` (nypris `424.995 kr.`)

**C. Skjult fejl i `marketMode: 'both'`:**  
`resolveMarketPrice()` vælger blindt `used` så snart `priceUsed1To3YrDkk < priceNewDkk`, uden at tage højde for tilvalg, og lægger derefter fulde nyvogns-optioner oveni — så f.eks. **`hyundai-kona-ev-lr-2025`** i `both`-tilstand med 3 tilvalg står som *"Let brugt (1–3 år): ca. 256.485 kr."*, altså over sin egen nypris på `254.995 kr.`!

---

## 5. Same-Car Drop-Option Kompromiser & UI-transparens (P1 — Høj)

### 5.1 Same-car fravalg er reelt "død kode" ved standard 10 %-grænse
`compromise.ts` indeholder flot kode til `buildSameCarOptionDropAlternatives()`, men ved standardgrænsen `compromiseMinSavingsPct = 10` og `maxCompromiseDrop = 1`:
- **Nybiler (`new`):** Kun **1 ud af 375 enkelttilvalg (`0,3 %`)** er ≥ 10 % af bilens samlede pris — udelukkende `suzuki-swift-1-2-hybrid-advance-2025.automaticTransmission` (`+25.000 / 209.990 = 11,9 %`)!
- **Brugte (`used`):** Kun **4 ud af 337 enkelttilvalg (`1,2 %`)** når ≥ 10 % — og samtlige 4 er automatgear på mikrobiler (`Aygo X`, `i10`, `Swift`, `Sandero Stepway`)!
- **Resultat på tværs af 10 realistiske multi-tilvalgssøgninger** (inkl. Ronni's elbil-søgning, 7-sæders elbil, brugt stationcar, Polestar-søgning, 3 indbyggede presets og brugt SUV med `maxDrop=2`):
  - **Same-car kompromiser trigget: `0 / 10`**!
  - Selv når brugeren vil fravælge en `15.000–25.000 kr.` pakke (f.eks. soltag `+14.990 kr.` eller `Advanced-pakke` `+15.995 kr.` på en `350.000 kr.` bil = `4–7 %` besparelse), undertrykkes det altid af 10 %-tærsklen.

### 5.2 UI-fejl i `"Kræver tilvalg"` & Same-Car kompromis-visning

| # | Komponent & linje | Konkret fejl | Bruger-konsekvens |
|---|---|---|---|
| 1 | `CarMatchCard.tsx:562–580` | `cardCompromise`-striben tjekker **ikke** `isSameCarOptionDrop` (`alternativeMatch.car.id === match.car.id`). | På Suzuki Swift-kortet vises: *"Smart kompromis-tip: Spar 25.000 kr. (-12 %) **med Suzuki Swift 1.2 Mild-Hybrid Advance** (3 af 4) — du undværer automatgear."* — lyder som en anden bil med samme navn i stedet for *"ved at fravælge tilvalget"*! |
| 2 | `SmartCompromiseBanner.tsx:279` | `{isSameCarOptionDrop ? ' · uden tilvalg' : ''}` | Hvis en bil har 3 tilvalg og kun fravælger 1, står der misvisende **"· uden tilvalg"**, selvom 2 dyre tilvalg stadig er inkluderet i prisen! |
| 3 | `SmartCompromiseBanner.tsx:154` & `CarMatchCard.tsx:579` | Bruger rå `.toLowerCase()` i stedet for akronym-bevarende hjælper (som `compromise.ts:28` ellers har!). | Ødelægger danske akronymer: `"Uden wltp-rækkevidde"`, `"du undværer v2l / 230v"`, `"du undværer isofix"`, `"du undværer ac-ladning"`. |
| 4 | `CarMatchCard.tsx:162–165, 328–332, 398` | Tæller `match.addedOptions.length` (antal kriterier), ikke antal betalte pakker. | Når 3 kriterier deler 1 `Advanced-pakke` (`+14.995 + 0 + 0`), står der `inkl. +14.995 kr. 3 tilvalg` og `Kræver tilvalg for at opfylde dine krav (3)` — ser ud som 3 separate køb i stedet for **1 pakke (dækker 3 krav)**. |
| 5 | `CarMatchCard.tsx:96–112` (`CriterionPill`) | Når en pakke-deduplikeret feature har `optionPriceDkk === 0`, viser pillen `Matrix LED (tilvalg)` — helt uden at nævne at den er **inkl. i valgt pakke** (`0 kr.`). | Brugeren kan tro prisen mangler eller kommer oveni. |
| 6 | `CarMatchCard.tsx:421` & `CompareModal.tsx:361` | `<dt className="min-w-0 truncate">` klipper pakkenavnet ved lange danske noter på mobil/smalle kort (f.eks. `+ 360°-kamera (Indgår i Advanced-pakke (inkl. i valgt...`). | Brugeren kan ikke læse hvilken pakke der deles. |
| 7 | `CarMatchCard.tsx:433` & `CarDetailModal.tsx:383` | `opt.priceDkk > 0 ? +formatDkk(...) : 'Inkl. i pakke'` — antager at `priceDkk === 0` altid skyldes pakke-deduplikering. | Hvis en fremtidig datapost har `optionPriceDkk: undefined/0`, lyver UI'en og kalder den `"Inkl. i pakke"`. |
| 8 | `App.tsx:195–204` (`resolvedDetailMatch`) | Når man åbner en same-car kompromis-forhåndsvisning i `CarDetailModal`, bevares det syntetiske objekt via `live.effectivePriceDkk !== activeDetailMatch.effectivePriceDkk`, men modalen har ingen tydelig banner-markering af at brugeren ser en *"forhåndsvisning uden valgt tilvalg"*. | Risiko for forvirring når man lukker/sammenligner med listen. |

---

## 6. Koblede & Sammensatte Kriterier (`towWeightKg` ↔ `towbarFactory` m.fl.) (P0/P1)

### 6.1 Trækvægt (`towWeightKg`) uden anhængertræk (`towbarFactory`) — Den skjulte 12.500 kr.-regning!
Katalog-optælling over samtlige **96 biler med `towWeightKg > 0`**:
- **`towbarFactory: 'standard'`:** Kun **2 biler** (`vw-id4-pro-style-plus-2025` og `vw-id4-gtx-2025`)!
- **`towbarFactory: 'optional'`:** **73 biler** — gennemsnitspris **`+12.488 kr.`** (spænd `7.990–19.500 kr.`).
- **`towbarFactory` helt UDELADT (`unavailable`) trods `towWeightKg > 0`:** **21 biler** (alle i `ice-hybrid.ts`!):
  - Heriblandt tunge trækdyr som **`toyota-rav4-phev-awd-style-2025` (`1.500 kg`)**, **`peugeot-308-sw-phev-180-allure-2024` (`1.450 kg`)**, **`hyundai-i30-sw-1-5-tgdi-advanced-dct-2024` (`1.410 kg`)**, **`kia-sportage-1-6-phev-awd-upgrade-2024` (`1.350 kg`)**, **`hyundai-tucson-1-6-phev-awd-advanced-2024` (`1.350 kg`)**, **`kia-ceed-sw-1-6-phev-upgrade-2023` (`1.300 kg`)**, **`dacia-jogger-tce-110-expression-7s-2025` (`1.200 kg`)**, **`peugeot-208-hybrid-100-allure-2024` (`1.200 kg`)**, samt 13 andre (Yaris, i20, Swift, Polo, Sandero Stepway, Corolla 1.8/2.0, Focus SW, Yaris Cross, RAV4 Hybrid, Duster, Puma, Qashqai).

**Konsekvens i praksis:**
1. I `src/data/criteria.ts` er `towWeightKg` markeret `popular: true`, mens `towbarFactory` **ikke** er `popular` — og selv appens egne presets **`Familie-elbil`** (L845) og **`Rummelig familiebil med træk`** (L875) sætter kun `towWeightKg`, IKKE `towbarFactory`!
2. Dermed vises f.eks. **`peugeot-e3008-73-gt-2025`** som #1 i *Familie-elbil* til `344.980 kr.` med `Trækvægt: 1.250 kg ✅`, selvom bilen ved levering **ikke har anhængertræk monteret** (koster `+10.990 kr.` ekstra) — mens **`vw-id4-pro-style-plus-2025`** straffes i prissammenligningen, fordi VW har inkluderet svingbart træk i sin basispris!
3. Omvendt, hvis Ronni faktisk sætter kryds i `towbarFactory`, **dumpes alle 21 ICE/hybrid-biler** inkl. RAV4 PHEV (`1.500 kg`), Sportage PHEV (`1.350 kg`) og Tucson PHEV (`1.350 kg`), som selvfølgelig kan fås med træk i Danmark!

### 6.2 Øvrige koblede kriterier (tjekket på alle 108 biler)
- **`towWeightKg === 0` vs. `towbarFactory`:** ✅ `0` modsigelser.
- **`camera360` vs. `rearCamera`:** ✅ `0` biler med `360°` uden `rearCamera`, `0` dobbelt-opkrævninger.
- **`heatedSeatsRear` vs. `heatedSeatsFront`:** ✅ `0` modsigelser.
- **`sunroofOpenable` vs. `panoramicFixedGlass`:** ❌ `18` EV-dobbelt-opkrævninger (se Fejl 1C).
- **`laneCentering` vs. `adaptiveCruiseControl`:**
  - ❌ **2 dobbelt-opkrævninger:** `polestar-2-lrsm-2025` (`Pilot-pakke`, `+15k + 15k`) og `bmw-x1-xdrive25e-msport-2025` (`Driving Assistant Plus` `+16,5k` + `Professional` `+24k`).
  - ⚠️ **3 ADAS-anomalier i `ice-hybrid.ts`:** `hyundai-i10-1-0-essential-2025`, `kia-picanto-1-0-prestige-2025` og `hyundai-i20-1-0-tgdi-advanced-dct-2025` har `laneCentering: 'standard'` (LFA vognbaneassistent), mens `adaptiveCruiseControl` er udeladt/tilvalg — teknisk muligt hos Hyundai/Kia (LFA uden ACC), men bør præciseres i `noteDa` så brugeren ikke tror den har fuld motorvejs-Travel Assist.

---

## 7. Konkret Handlingsplan (`P0` / `P1` / `P2`) pr. Rolle

### `@engine-dev` (`src/types/car.ts`, `src/types/criteria.ts`, `src/engine/matcher.ts`, `src/engine/compromise.ts`)

- **[P0-1] Indfør eksplicit `bundleId` + `includesBundles?: string[]` på `FeatureAvailability`:**
  - Udvid `FeatureAvailability` i `src/types/car.ts` med `bundleId?: string` (f.eks. `'advanced-pakke'`, `'plus-pakke'`, `'sunroof'`, `'driving-assist-pro'`) og valgfrit `includesBundles?: string[]` (til hierarkiske pakker som BMW `driving-assist-pro` → inkluderer `driving-assist-plus` og `driving-assist`, eller Hyundai `ultimate-trim` → inkluderer `advanced-trim`).
  - **Ordreuafhængig prissætning:** Saml først alle påkrævede `optional`-features, resolver pakke-hierarki (fjern underpakker hvis overpakke er valgt), gruppér pr. `bundleId` (fallback: `featureKey` hvis intet `bundleId` — så samme `featureKey` som `sunroofOpenable` aldrig kan dobbelt-opkræves!), og brug `Math.max(...prices)` for hver pakke (løser Peugeot 308 SW klikrækkefølge-buggen).
  - Tilføj eksplicit `includedInBundle?: boolean` / `bundleNameDa?: string` på `AddedOption`, så UI ikke skal gætte ud fra `priceDkk === 0`.

- **[P0-2] Løs "Budget-fælden" i `evaluateCar()` (`src/engine/matcher.ts`):**
  - Når `maxPriceDkk` er valgt som **`mustHave: true`**:
    1. Læg kun **`mustHave: true`**-tilvalgspakker på `basePriceDkk` først. Hvis `basePrice + mustHaveOptions > maxPriceDkk`, fejler bilen retmæssigt `maxPriceDkk`.
    2. For **`mustHave: false`**-tilvalgspakker: tilføj kun den optimale delmængde af bløde pakker, der **holder `effectivePriceDkk <= maxPriceDkk`** (simpel 0/1-knapsack over pakkegrupper — der er maks. ~8 pakker pr. bil, så eksakt løsning tager < 0,05 ms — maksimér antal opfyldte bløde kriterier, tie-break lavest pris!).
    3. Frasorterede bløde tilvalg markeres med `status: 'missed'` og tydelig `detailDa: 'Tilvalg (+10.500 kr.) udeladt for at holde budgettet på 350.000 kr.'`.
  - Resultat: Alle 9 fejlagtigt slettede biler (Elroq 85, Model Y RWD, Scenic 87, Ariya 87 m.fl.) består nu budgetkravet og vises ærligt med `k-1` opfyldte kriterier!

- **[P0-3] Gen-evaluér `maxPriceDkk` i `buildSameCarOptionDropAlternatives()` (`src/engine/compromise.ts`):**
  - Når `newEffectivePrice` beregnes efter option-drop, skal `maxPriceDkk`-kriteriet (hvis valgt) gen-evalueres med `evaluateNumericCriterion(..., newEffectivePrice, remainingOptions.length)`!
  - Hvis `maxPriceDkk` derved skifter fra `missed`/`near_miss` til `met`, skal `fulfilledCount` opdateres korrekt (og hvis det giver *samme* `fulfilledCount` til lavere pris inden for budget, bør motoren overveje om base-konfigurationen overhovedet skulle have valgt den pakke når budget var blødt ønske).

- **[P0-4] Brugtbils-afskrivning af `optionPriceDkk` i `used` & `both` (`src/engine/matcher.ts`):**
  - Når `priceBasis === 'used'`, pålæg en realistisk dansk brugt-faktor (f.eks. **`0.5`** for fabriksmonterede komfort-/teknikpakker og **`0.75`** for `towbarFactory`, afrundet til nærmeste `500 kr.`), og eksponér `isEstimatedUsedOptionPrice: boolean` på `AddedOption` / `OptionPricingBreakdown`.
  - I `marketMode: 'both'`: sammenlign `effectiveNewPrice` vs. `effectiveUsedPrice` (ikke kun basispriser!), så en brugt bil med dyre tilvalg aldrig vises dyrere end nybilen.

- **[P1-5] Sænk eller gør tærsklen klogere for same-car pakke-fravalg (`src/engine/compromise.ts`):**
  - Ved `10 %` triggere kun `0,3 %` af nybils-tilvalg. Overvej en dedikeret same-car regel (f.eks. `savingsDkk >= 10_000` ELLER `savingsPct >= Math.min(minSavingsPct, 5)`), så Ronni faktisk får besked når han kan spare `15.000–25.000 kr.` ved at droppe soltag eller `Advanced-pakke` på samme bil!

- **[P1-6] Koblet trækvægt ↔ anhængertræk-advarsel/håndtering:**
  - Når `towWeightKg` er valgt uden `towbarFactory` og bilen har `towbarFactory: { status: 'optional' }`, tilføj enten en tydelig bemærkning på `towWeightKg`-resultatet (`"1.250 kg (anhængertræk er tilvalg: +10.990 kr.)"`) eller tilbyd en eksplicit toggle *"Medregn pris for anhængertræk automatisk ved trækvægt-krav"*.

---

### `@data-ev` (`src/data/cars/ev.ts`)

- **[P0-1] Ret `noteDa` + tilføj `bundleId` på de 8 dobbelt-opkrævede EV-modeller:**
  - `skoda-elroq-85-2025` (L151): Ensret `camera360`, `matrixLed`, `headUpDisplay`, `memorySeats` til fælles `bundleId: 'advanced-pakke'` (og ensartet `noteDa: 'Indgår i Advanced-pakke'`, `+14.995 kr.`).
  - `skoda-enyaq-85-selection-2025` (L286): Ensret `headUpDisplay` med `camera360`/`matrixLed` under `bundleId: 'advanced-pakke'` (`+15.995 kr.`).
  - `polestar-4-lrsm-2025` (L2140): Saml alle 5 features (`heatedSeatsRear`, `heatedSteeringWheel`, `threeZoneClimate`, `matrixLed`, `headUpDisplay`) under `bundleId: 'plus-pakke'` (`+35.000 kr.`).
  - `polestar-2-lrsm-2025` (L2075): Saml `adaptiveCruiseControl` + `laneCentering` under `bundleId: 'pilot-pakke'` (`+15.000 kr.`), og afklar `panoramicFixedGlass` / `matrixLed` (`plus-pakke` vs. `pro-pakke`).
  - `cupra-tavascan-endurance-2025` (L2770): Saml `panoramicFixedGlass`, `camera360`, `matrixLed`, `headUpDisplay` under `bundleId: 'adrenaline-pakke'` med én ensartet dansk pakkepris.
  - `volvo-ex40-er-plus-2025` (L2009): Saml `camera360`, `matrixLed` og `sunroofOpenable` under fælles `bundleId: 'ultra-trim'` (eller præcisér hvis soltag er særskilt tilvalg på Plus).
  - `kia-ev6-lr-upgrade-2025` (L1477): Verificér og gruppér `camera360`, `headUpDisplay`, `ventilatedSeats` i de faktiske danske 2025 Kia EV6-pakker (`Upgrade`/`GT-Line`).
  - `hyundai-kona-ev-lr-2025` (L1680) & `hyundai-inster-lr-2025` (L1620): Brug `bundleId` + `includesBundles: ['advanced-trim']` på `ultimate-trim` så `powerTailgate` ikke betales oveni Ultimate.

- **[P0-2] Fix alle 18 elbiler med dobbelt-opkrævet `sunroofOpenable` + `panoramicFixedGlass`:**
  - På de 18 oplistede EV-modeller (`enyaq-60/85/85x`, `ev3-prestige/gt-line`, `ev6`, `ev9`, `inster`, `kona`, `ex40`, `e2008`, `e3008`, `e5008`, `q4`, `ix1`, `i4`, `eqa`, `eqb`): giv begge felter samme `bundleId: 'panoramasoltag'` (eller fjern det redundante `panoramicFixedGlass`-felt, så `matcher.ts` falder rent tilbage på `sunroofOpenable` ligesom i `ice-hybrid.ts`).

---

### `@data-ice-hybrid` (`src/data/cars/ice-hybrid.ts` & `src/data/criteria.ts`)

- **[P0-1] Ret ordre-afhængig pris-bug & pakke-overlap på 8 ICE/Hybrid-modeller:**
  - **`peugeot-308-sw-phev-180-allure-2024`** (L1066): Giv `heatedSteeringWheel` (`+5.000`) og `matrixLed` (`+12.000`) ensartet `bundleId: 'gt-trim'` med samme trin-pris (eller adskil dem hvis de faktisk kan købes enkeltvis).
  - **`bmw-x1-xdrive25e-msport-2025`** (L2323) & **`bmw-330e-touring-msport-2025`** (L1122): Modellér pakke-hierarki med `bundleId` + `includesBundles` (`driving-assist-pro` ⊃ `driving-assist-plus` ⊃ `driving-assist`, og `innovation-pakke` ⊃ `premium-pakke` + `parking-assist-plus`).
  - **`volvo-v60-t6-recharge-plus-2024`** (L1243) & **`volvo-xc60-t6-recharge-awd-plus-2025`** (L2260): Saml Ultra-udstyret (`camera360`, `matrixLed`, `headUpDisplay`, `sunroofOpenable`, `ventilatedSeats`) under fælles `bundleId: 'ultra-trim'` med én realistisk Ultra-merpris.
  - **`mazda-cx-5-2-5-mhev-centreline-2026`** (L2143): Sæt `homura-trim` med `includesBundles: ['exclusive-line']`.
  - **`toyota-rav4-phev-awd-style-2025`** (L1412) & **`kia-sportage-1-6-phev-awd-upgrade-2024`** (L1860): Afklar om `sunroofOpenable` indgår i hhv. `executive-trim` / `gt-line-trim` eller er særskilt tilvalg.

- **[P0-2] Tilføj manglende `towbarFactory` på de 21 ICE/Hybrid-biler med `towWeightKg > 0`:**
  - Alle 21 biler i Sektion 6.1 (især `toyota-rav4-phev-awd-style-2025` 1.500 kg, `peugeot-308-sw-phev` 1.450 kg, `hyundai-i30-sw` 1.410 kg, `kia-sportage-phev` 1.350 kg, `hyundai-tucson-phev` 1.350 kg, `kia-ceed-sw-phev` 1.300 kg, `dacia-jogger` 1.200 kg m.fl.) skal have `towbarFactory: { status: 'optional', optionPriceDkk: ..., noteDa: '...' }` så de ikke fejlagtigt dumpes ved træk-søgning.
  - Overvej desuden at tilføje `{ criterionId: 'towbarFactory', value: true, mustHave: false }` til preset **`familiebil-med-traek`** i `src/data/criteria.ts` (L868–882).

- **[P2-3] Præcisér LFA uden ACC på 3 mikrobiler:** Tilføj `noteDa: 'Aktiv vognbaneassistent (LFA) uden adaptiv fartpilot'` på `hyundai-i10`, `hyundai-i20` og `kia-picanto`.

---

### `@frontend-results` (`CarMatchCard.tsx`, `SmartCompromiseBanner.tsx`, `CarDetailModal.tsx`, `CompareModal.tsx`)

- **[P0-1] Vis tydelig brugtbils-disclaimer ved tilvalg i `used`-tilstand:**
  - Når `match.priceBasis === 'used'` og `match.addedOptions.length > 0`, skriv f.eks. *"Estimeret merpris for brugt eksemplar med dette udstyr (~50 % af nypris — tjek konkret annonce på Bilbasen)"* i stedet for at få det til at ligne en fabriksbestilling.

- **[P1-2] Ret same-car kompromis-tekst i `CarMatchCard.tsx` og `SmartCompromiseBanner.tsx`:**
  - I `CarMatchCard.tsx` (L562–580): Tjek `const isSameCar = cardCompromise.alternativeMatch.car.id === match.car.id`. Hvis `true`, brug `cardCompromise.explanationDa` (*"Fravælg tilvalget ... på denne bil og spar ..."*) i stedet for *"med [samme bilnavn]"*.
  - I `SmartCompromiseBanner.tsx` (L279): Erstat hardcoded `' · uden tilvalg'` med `· uden ${formatDroppedListDa(criteriaDropped)}`, så brugeren ikke vildledes når bilen stadig beholder andre tilvalg.
  - Udskift rå `.toLowerCase()` i `SmartCompromiseBanner.tsx:154` og `CarMatchCard.tsx:579` med delt akronym-bevarende `formatCriterionDropLabelDa` (bevar `WLTP`, `HUD`, `V2L`, `ISOFIX`, `AC`, `DC`, `Euro NCAP`).

- **[P1-3] Gruppér delte pakker i `"Kræver tilvalg"`-boksen og på `CriterionPill`:**
  - Vis antal **pakker** (ikke antal enkelt-kriterier) i overskriften, f.eks. *"Kræver 1 udstyrspakke (dækker 3 krav)"*, og fjern `truncate` (brug `break-words` / 2 linjer) på pakkelinjer i `CarMatchCard.tsx:421` så hele pakkenavnet kan læses på mobil.
  - På `CriterionPill` (L96–112): Når `opt.includedInBundle` er sand, vis `Matrix LED (inkl. i pakke)` i stedet for `Matrix LED (tilvalg)`.
  - Brug eksplicit `opt.includedInBundle` i stedet for `opt.priceDkk === 0` til at vælge `"Inkl. i pakke"`-etiketten.

- **[P2-4] "Højere trim er billigere"-tip i multi-trim familier:**
  - Når en basis-trim + tilvalg har `effectivePriceDkk >=` en højere trim i samme modelfamilie med `>=` samme `fulfilledCount` (f.eks. Elroq 50 Essential `291.975 kr.` vs. Elroq 60 Selection `290.990 kr.`), vis et lille sparetips-badge på basis-kortet: *"Tip: Elroq 60 Selection er billigere inkl. dine valgte krav"*.

- **[P2-5] Tilføj "Forhåndsvisning uden tilvalg"-banner i `CarDetailModal.tsx`:**
  - Når brugeren åbner en same-car option-drop kompromis-bil via *"Se denne bil"*, vis en tydelig amber-strip øverst i modalen med knappen *"Anvend dette kompromis (fjern valgt ønske)"*.
