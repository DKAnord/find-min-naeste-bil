# Audit #4 — Datakvalitet & Deep-Link Forensik (`04-datakvalitet.md`)

**Projekt:** Find Ronni's næste bil (`/config/workspace/find-min-naeste-bil`)  
**Scope:** Alle 108 bilvarianter (`src/data/cars/ev.ts`: 63 elbiler, `src/data/cars/ice-hybrid.ts`: 45 benzin/hybrid/PHEV/diesel) + eksterne søgelinks (`src/utils/deepLinks.ts`) + samspil med matching-motoren (`src/engine/matcher.ts`)  
**Metode:** Programmatisk konsistensforensik over alle 108 trims + live web-faktatjek mod danske importører, Motorstyrelsen, Euro NCAP, FDM, Bilbasen og Biltorvet (2025/2026-data).

---

## Samlet vurdering: **6,8 / 10**

Databasen er bemærkelsesværdigt stærk på en række svære danske markedsdetaljer — bl.a. Semler/Volvo/Renault/Peugeot/Mercedes/Fords 5-års **elbil**-garantier kontra 2-års ICE/PHEV-garantier, Euro NCAP 4-stjerners nuancer på Renault 5, Peugeot E-3008, Hyundai Inster/Kona og BMW i4, manglende varmepumpe på Kia EV3 Access, ståltag på Škoda Elroq samt Tesla Vision uden ultralydssensorer.

Scoren trækkes dog markant ned af **systemiske datafejl med direkte brugerpåvirkning** i filtrering, prisberegning og udgående links:
1. **3 store 7-personers elbiler (ID. Buzz Lang, Kia EV9, Peugeot E-5008) bruger 3.-række-bagagerum i stedet for VDA bag 2. række**, så de dumper helt almindelige familie-filtre (f.eks. `≥ 450 L`).
2. **21 ICE/hybrid/PHEV-biler med `towWeightKg > 0` mangler `towbarFactory`**, så de udelukkes ved valg af anhængertræk.
3. **Skjult dobbelt-/trippel-opkrævning på udstyrspakker i `ev.ts`**: Fordi `matcher.ts` deduplikerer pakker på *eksakt* `noteDa`-streng, opkræves bl.a. Škoda Elroq 85 Advanced-pakke op til **3× (+44.985 kr.)**, Polestar 4 Plus-pakke op til **3× (+105.000 kr.)** og alle 18 EV'er med oplukkeligt soltag **2× soltagspris**.
4. **Biltorvet- og Bilbasen-links i `deepLinks.ts` fejler på nøglemodeller**: `slugifySegment()` ødelægger punktummer i VW `ID.3`/`ID.4`/`ID.7` (`/vw/id-4` i stedet for `/vw/id.4`), tilføjer ikke-eksisterende karrosseri-suffixer (`/ford/focus-stationcar`, `/skoda/octavia-combi`, `/bmw/3-serie-touring`), sender Unicode `Škoda`/`Citroën ë-C3` og `Volkswagen` (hvor Bilbasen bruger `VW`) i fritekst, og `searchQueryOverrides` er udfyldt på **0 af 108 biler**.
5. **Konkrete faktuelle fejl/forældelser**: Polestar 2 & 4 står til 2 års garanti (opgraderet til **5 år** pr. 14. okt. 2025), Suzuki Swift står til 6 års garanti (**3 år** hos suzuki.dk) og er fejlkategoriseret som `hybrid` med manuelt gear, XPeng G6 blander 2024- og 2025-facelift-specs, Kia EV6 2025 mangler opgraderingen til 1.800 kg træk, og `ev.ts` bruger 2026-ejerafgift (`77 kr./md.`) mens `ice-hybrid.ts` bruger 2025-ejerafgift (`70 kr./md.`).

---

## Prioriteret handlingsplan (P0 / P1 / P2)

### P0 — Kritiske fejl (ødelægger filtrering, priser eller klikbare links)
1. **7-personers `trunkLiters` bryder VDA-kontrakten (`src/types/car.ts:120`):** `vw-id-buzz-lang-7-2025` (`306 L`), `kia-ev9-awd-upgrade-7-2025` (`333 L`) og `peugeot-e5008-73-gt-7-2025` (`348 L`) opgiver liter **bag 3. sæderække**, mens `mercedes-eqb-250-plus-7-2025` (`465 L`), `dacia-jogger-tce-110-expression-7s-2025` (`565 L`) og `skoda-kodiaq-2-0-tdi-4x4-7s-selection-2025` (`680 L`) opgiver liter **bag 2. sæderække**. Konsekvens: De tre største 7-personers elbiler bortfiltreres af ethvert bagagerumsfilter på `≥ 400 L`.
2. **Dobbelt-/trippel-opkrævning af udstyrspakker i `ev.ts` (samspil med `matcher.ts:231-250`):** Forskellige `noteDa`-strenge på samme tilvalgspakke slår `seenPaidBundles`-deduplikering fra. Rammer:
   - `skoda-elroq-85-2025`: Advanced-pakke (`+14.995 kr.`) har 3 forskellige strenge → op til **+44.985 kr.**
   - `polestar-4-lrsm-2025`: Plus-pakke (`+35.000 kr.`) har 3 forskellige strenge → op til **+105.000 kr.**
   - `polestar-2-lrsm-2025`: Pilot-pakke (`+15.000 kr.`) har 2 strenge → op til **+30.000 kr.**
   - `skoda-enyaq-85-selection-2025`, `cupra-tavascan-endurance-2025`, `volvo-ex40-er-plus-2025` → **2× pakkepris**.
   - **Alle 18 elbiler med `sunroofOpenable: optional` + `panoramicFixedGlass: optional`**: Forskellige `noteDa` giver **2× soltagspris** (op til +33.000 kr. på Mercedes EQA/EQB), selvom `matcher.ts:322-383` allerede lader `sunroofOpenable` opfylde `panoramicFixedGlass` automatisk!
3. **21 biler i `ice-hybrid.ts` har `towWeightKg > 0` (450–1.500 kg), men udelader `towbarFactory`:** Da udeladte nøgler tolkes som `unavailable`, dumper bl.a. Toyota RAV4 PHEV (1.500 kg), Peugeot 308 SW PHEV (1.450 kg), Kia Sportage PHEV (1.350 kg), Hyundai Tucson PHEV (1.350 kg), Dacia Jogger (1.200 kg), Toyota Corolla TS og VW Polo kriteriet `Anhængertræk fra fabrik`.
4. **Biltorvet- og Bilbasen-deep-links fejler på populære modeller (`src/utils/deepLinks.ts`):** `0/108` biler har `searchQueryOverrides`. Biltorvet får 404-/forkerte slugs på bl.a. `/vw/id-3`, `/vw/id-4`, `/vw/id-7-tourer`, `/vw/id-buzz`, `/ford/focus-stationcar`, `/hyundai/i30-stationcar`, `/skoda/octavia-combi`, `/vw/passat-variant`, `/bmw/3-serie-touring`, `/mg/4-electric`, `/ford/explorer-ev`, `/ford/capri-ev`, og `?ny=true` er ikke verificeret som gyldigt Biltorvet-parameter. Bilbasen modtager `Volkswagen` (hedder `VW`), Unicode `Škoda`/`Citroën ë-C3`, og `Stationcar` (hedder `st.car`/`SW`).

### P1 — Væsentlige faktuelle fejl og tværfil-inkonsistenser
1. **Ejerafgift (`monthlyOwnerTaxDkk`) blander 2025- og 2026-satser:** Alle 63 EV'er i `ev.ts` bruger korrekt 2026-sats (`460 kr./halvår ≈ 77 kr./md.`), mens alle 15 benzin-PHEV'er i `ice-hybrid.ts` bruger forældet 2025-sats (`420 kr./halvår = 70 kr./md.`).
2. **Forkerte garantier (`warrantyYears`):**
   - `polestar-2-lrsm-2025` og `polestar-4-lrsm-2025`: står til **`2` år**, men Polestar Danmark indførte **5 år / 150.000 km** pr. 14. oktober 2025.
   - `suzuki-swift-1-2-hybrid-advance-2025`: står til **`6` år**, men Suzuki Danmark yder **3 år / 100.000 km** på Swift (6 år gælder kun udvalgte elbiler som e Vitara).
3. **`suzuki-swift-1-2-hybrid-advance-2025` taksonomi- og gearfejl:** Eneste `fuelType: 'hybrid'` med `automaticTransmission: optional` (+25.000 kr.). Swift 1.2 er en **12V mild-hybrid (MHEV)** med 5-trins manuelt gear — bør være `fuelType: 'benzin'` ligesom VW eTSI, Ford EcoBoost Hybrid og Mazda CX-5 MHEV. (Samme gælder `peugeot-208-hybrid-100-allure-2024`, som er 48V MHEV).
4. **`xpeng-g6-lr-rwd-2025` er en "Frankenstein"-blanding af 2024 og 2025 facelift:** Bruger 2025-faceliftets `80,8 kWh` LFP-batteri kombineret med 2024-modellens `570 km` WLTP, `280 kW` DC (`20 min.`) og `286 hk`. Den faktiske 2025 facelift har `80,8 kWh` / `451 kW` DC (`12 min.`) / `525 km` WLTP / `296 hk`, mens 2024-modellen har `84 kWh netto` (87,5 kWh brutto) / `280 kW` / `570 km`.
5. **ISOFIX-fejl og søskendemodstrid:**
   - `peugeot-e208-54-allure-2025` har `isofixCount: 3`, mens `peugeot-208-hybrid-100-allure-2024` har `isofixCount: 2`. Ifølge `peugeot.com` har Peugeot 208/E-208 **ikke** ISOFIX på forsædet → skal være **`2`**.
   - `bmw-ix1-edrive20-msport-2025` og `bmw-x1-xdrive25e-msport-2025` står til `isofixCount: 2`, men BMW X1/iX1 (U11) har **3 ISOFIX** inkl. passagersæde foran.
6. **Opdaterede 2025/2026 specifikationer og priser på højprofilerede elbiler:**
   - `kia-ev6-lr-upgrade-2025`: `towWeightKg` står til `1600`, men 2025 facelift 84 kWh LR er opgraderet til **`1.800 kg`**.
   - `vw-id4-pro-style-plus-2025`: `dcChargeKw` står til `135 kW` (MY24 RWD), mens opdateret 2025/2026 ID.4 Pro RWD understøtter **`175 kW`**.
   - `kia-ev3-sr-access-2025`: `euroNcapStars: 5`, men Euro NCAP 2025 gav **4 stjerner** som standard (5 stjerner kræver DriveWise Safety Pack).
   - `tesla-model-y-rwd-2025` (`339.990 kr.`, `500 km`) og `tesla-model-3-rwd-2025` (`299.990 kr.`) afspejler tidlige 2025-lanceringspriser; 2025/2026 danske priser er justeret ned til ca. **304.990 kr.** (Model Y Standard RWD, 525–534 km WLTP) og **269.990 kr.** (Model 3 RWD).
   - `vw-id-buzz-pro-5-2025` (`399.995 kr.`) vs. aktuelle danske startpriser fra ca. **349.995 kr.** (Life 79 kWh), og `skoda-elroq-50-2025` (`259.995 kr.`) er udfaset/erstattet af Elroq 60 Essence til `259.995 kr.` (Elroq 50 lancerede til `249.995 kr.`).

### P2 — Mindre uoverensstemmelser & kvalitetspolering
1. **`dataVerifiedDate`-mismatch:** Alle 63 biler i `ev.ts` har `'2026-03-15'`, mens alle 45 biler i `ice-hybrid.ts` har `'2026-12-15'`.
2. **Tesla bagagerumsmåling (ikke-VDA):** `tesla-model-y-*` står til `trunkLiters: 854` (Teslas måling til loft inkl. kælder), mens `CarTrim`-typen angiver *VDA bag 2. række under hattehylde* (hvor Enyaq 585 L og ID.4 543 L måles langt mere konservativt). Bør have en tydelig bemærkning eller VDA-justering, så Model Y ikke kunstigt vinder på bagagerumsliter.
3. **Skoda Enyaq 85x Sportline (`454.995 kr.`):** Ligger i toppen af det danske 2025-facelift-spænd (409.995–454.995 kr. afhængigt af udstyrspakke/kampagne).
4. **BYD Atto 3 (`byd-atto-3-design-2025`):** Data (`269.995 kr.`, `420 km`, `88 kW`, `750 kg`) er nøjagtige for 2024/2025-modellen (60,5 kWh), men i 2026 er **Atto 3 EVO** lanceret i Danmark (`279.995 kr.`, 470–510 km, 220 kW DC, 1.500 kg træk) — bør markeres tydeligt i `priceNoteDa` eller opdateres.
5. **Renault Scenic E-Tech AC-ladning (`22 kW`):** Korrekt på de danske 2024/2025-specifikationer med 22 kW standard/nordic, men nyere standardvarianter leveres delvist med 11 kW AC (22 kW som tilvalg).
6. **2027-varsel på ejerafgift:** Politisk udspil i slutningen af 2026 hæver bundsatsen til 650 kr./halvår (~108 kr./md.) fra 2027 — værd at have i `priceNoteDa` eller hjælpetekst.

---

## 1. Live Web Fact-Check af 25 profilerede danske biler (2025/2026)

Nedenstående tabel dokumenterer direkte stikprøve-verifikation af de mest kendte elbiler, hybrider, plug-in hybrider og ICE-modeller på det danske marked.

| Car ID | Felt | Nuværende værdi | Verificeret dansk værdi (2025/2026) | Status | Kilde |
| :--- | :--- | :--- | :--- | :---: | :--- |
| `skoda-elroq-50-2025` | `priceNewDkk` / tilgængelighed | `259.995 kr.` | Lanceret til `249.995 kr.`; senere udfaset/erstattet af Elroq 60 Essence til `259.995 kr.` | ⚠️ Forældet | skoda-hjorring.dk, elbiil.dk |
| `skoda-elroq-60-2025` | `priceNewDkk` / `wltpRangeKm` / tag | `279.995 kr.`, `430 km`, ståltag (`U`/`U`) | Selection ca. `274.995 kr.`, `430–453 km`, **intet glastag/soltag i DK**, 5 år garanti | ✅/⚠️ Nær | elbiil.dk, skoda.dk, vagcars.dk |
| `skoda-elroq-85-2025` | `priceNewDkk` / `wltpRangeKm` / `dcChargeKw` / `towWeightKg` | `319.995 kr.`, `575 km`, `175 kW`, `1.000 kg` | Selection ca. `324.995 kr.`, `558–572 km`, `175 kW`, RWD `1.000 kg` (nyere/AWD højere), 5 år garanti | ✅ Nær | skoda.dk, elbiil.dk |
| `skoda-enyaq-85-selection-2025` | `priceNewDkk` / `wltpRangeKm` / `dcChargeKw` / `trunkLiters` | `359.995 kr.`, `577 km`, `135 kW`, `585 L`, 5 år | `354.995–359.995 kr.`, `575–579 km`, `135 kW` (RWD 77 kWh), `585 L`, 5 år/150.000 km | ✅ Verificeret | bilmo.dk, skoda.dk, ev-database.org |
| `skoda-enyaq-85x-sportline-2025` | `priceNewDkk` | `454.995 kr.` | 2025-facelift starter ca. `409.995–454.995 kr.` (højt sat ift. facelift-prisnedsættelse) | ⚠️ Højt | skoda-ringsted.dk, bilmo.dk |
| `tesla-model-y-rwd-2025` | `priceNewDkk` / `wltpRangeKm` / `trunkLiters` | `339.990 kr.`, `500 km`, `854 L`, 4 år | Standard RWD Juniper ca. **`304.990 kr.`**, **`525–534 km` WLTP**, `1.600 kg` træk, `854 L` (ikke-VDA til loft), 4 år/80.000 km | ❌ Forældet pris/WLTP | teslahenvisning.dk, bilmo.dk, tesla.com |
| `tesla-model-y-lr-awd-2025` | `priceNewDkk` / `wltpRangeKm` / `dcChargeKw` | `404.990 kr.`, `586 km`, `250 kW`, `1.600 kg` | `404.990 kr.`, `586–600 km`, `250 kW`, `1.600 kg`, fast glastag, varmepumpe std., 4 år | ✅ Verificeret | teslahenvisning.dk, nordania.dk, tesla.com |
| `tesla-model-3-rwd-2025` | `priceNewDkk` / `trunkLiters` / `frunkLiters` | `299.990 kr.`, `554 km`, `594 L` + `88 L` frunk | Ca. **`269.990 kr.`**, `513–572 km`, `594 L` bag + `88 L` frunk (`682 L` total), 4 år | ❌ Forældet pris | elbiil.dk, tesla.com, fdm.dk |
| `vw-id4-pro-style-plus-2025` | `dcChargeKw` / `priceNewDkk` / garanti | `135 kW`, `359.995 kr.`, 5 år | Opdateret 2025/2026 ID.4 Pro: **`175 kW` DC** (`135 kW` er MY24), `359.995–379.995 kr.`, 5 år/150.000 km | ❌ Forældet DC | volkswagen.dk, ev-database.org |
| `vw-id4-gtx-2025` | `priceNewDkk` / `dcChargeKw` / `towWeightKg` | `429.995 kr.`, `175 kW`, `1.200 kg`, 5 år | Fra ca. `420.000+ kr.`, `175 kW`, `1.200 kg`, 5 år garanti | ✅ Verificeret | volkswagen.dk, elbilguide.dk |
| `vw-id7-tourer-pro-plus-2025` & `style-s` | `priceNewDkk` / `wltpRangeKm` / `dcChargeKw` | `409.995`/`469.995 kr.`, `607`/`689 km`, `175`/`200 kW` | Pro `409.995–449.995 kr.` (`581–604 km`, `175 kW`), Pro S/Style S `466.995+ kr.` (`686–699 km`, `200 kW`), 5 år | ✅ Verificeret | vw-koge.dk, elbiil.dk, mynewsdesk.com |
| `vw-id-buzz-pro-5-2025` | `priceNewDkk` | `399.995 kr.` | Kort ID. Buzz Life 79 kWh fra ca. **`349.995 kr.`** (Pro/Style højere) | ⚠️ Højt | elbiil.dk, evberegn.dk |
| `vw-id-buzz-lang-7-2025` | `trunkLiters` / `priceNewDkk` | `306 L`, `449.995 kr.` | `306 L` er **bag 3. række** (bag 2. række: **`1.340 L`**); Life Lang fra `438.295 kr.` | ❌ Trunk-kontrakt | greencargear.dk, volkswagen.dk |
| `kia-ev3-sr-access-2025` | `heatPump` / `euroNcapStars` / `priceNewDkk` | `unavailable`, `5` stjerner, `249.999 kr.` | Access mangler varmepumpe (✅), pris `249.999 kr.` (✅), men **Euro NCAP = 4 stjerner** uden Safety Pack | ❌ Euro NCAP | kiamotors.dk, euroncap.com |
| `kia-ev3-lr-prestige-2025` & `gt-line` | `priceNewDkk` / `wltpRangeKm` / `dcChargeKw` / garanti | `289.999`/`329.999 kr.`, `603`/`583 km`, `128 kW`, 7 år | `289.999`/`329.999 kr.`, `604`/`583 km`, `128 kW`, `1.000 kg` træk, varmepumpe std., 7 år | ✅ Verificeret | jh-biler.dk, elbiil.dk, nkjaer.dk |
| `kia-ev6-lr-upgrade-2025` | `towWeightKg` / `wltpRangeKm` / `dcChargeKw` | `1.600 kg`, `582 km`, `258 kW`, `349.999 kr.`, 7 år | 2025 facelift 84 kWh LR: **`1.800 kg` træk**, `582 km`, `258 kW` (18 min), 7 år | ❌ Trækvægt | kia.com, meremobil.dk, jh-biler.dk |
| `hyundai-ioniq-5-lr-ultimate-2025` | `priceNewDkk` / `wltpRangeKm` / `dcChargeKw` / `towWeightKg` | `354.995 kr.`, `570 km`, `260 kW`, `1.600 kg`, 5 år | Ultimate ca. `354.995–379.995 kr.`, `570 km`, `240–260 kW` (18 min), `1.600 kg`, 5 år fri km | ✅ Verificeret | elbiil.dk, hyundai.dk |
| `volvo-ex30-er-plus-2025` & `twin-ultra` | `priceNewDkk` / `wltpRangeKm` / `warrantyYears` / `towWeightKg` | `294.900`/`369.900 kr.`, `476`/`450 km`, `5` år, `1.400`/`1.600 kg` | LR fra `269.900–299.900 kr.`, `476 km`, `153 kW`, `1.400`/`1.600 kg`, **5 år/200.000 km** (fra juli/aug 2025) | ✅ Verificeret | elbiil.dk, bilbasen.dk, volvocars.com |
| `polestar-2-lrsm-2025` | `warrantyYears` / `wltpRangeKm` / `dcChargeKw` | **`2` år**, `659 km`, `205 kW`, `399.000 kr.` | **`5` år / 150.000 km** fra 14. okt. 2025 (`2` år kun før okt. 2025); `659 km`, `205 kW` | ❌ Forældet garanti | polestar.com/dk |
| `renault-5-etech-52-techno-2025` | `priceNewDkk` / `wltpRangeKm` / `euroNcapStars` / garanti | `229.990 kr.`, `410 km`, `4` stjerner, `5` år | `229.990 kr.`, `410 km`, `100 kW`, `500 kg`, **4 stjerner** (2024), **5 år/150.000 km** DK | ✅ Verificeret | bn.dk, elbiil.dk, euroncap.com, hvilkenbil.dk |
| `renault-scenic-etech-87-iconic-2025` | `priceNewDkk` / `wltpRangeKm` / `acChargeKw` / garanti | `339.990 kr.`, `625 km`, `22 kW` AC, `5` år | Ca. `339.990–384.990 kr.`, `625 km`, `1.100 kg`, 5 stjerner, **5 år/150.000 km** (`22 kW` på visse/tidlige DK-trims, nyere ofte `11 kW`) | ✅/⚠️ AC-nuance | bn.dk, elbiil.dk, autohuset-vestergaard.dk |
| `peugeot-e3008-73-gt-2025` | `priceNewDkk` / `wltpRangeKm` / `towWeightKg` / `euroNcapStars` | `329.990 kr.`, `525 km`, `1.250 kg`, `4` stjerner, `5` år | Ca. `304.990–370.000 kr.`, `519–525 km`, `160 kW`, `1.250 kg`, **4 stjerner** (2025), **5 år/150.000 km** | ✅ Verificeret | peugeot.dk, bilmo.dk, euroncap.com, biltesteren.dk |
| `byd-atto-3-design-2025` | Spec-generation | `269.995 kr.`, `420 km`, `88 kW`, `750 kg`, opl. soltag, 6 år | Korrekt for 2024/2025 Atto 3 (60,5 kWh). Obs: 2026 **Atto 3 EVO** har `279.995 kr.`, 470–510 km, 220 kW, 1.500 kg | ⚠️ Ny EVO-gen | bydauto.dk, elbiil.dk |
| `byd-sealion-7-excellence-awd-2025` | `priceNewDkk` / `wltpRangeKm` / `dcChargeKw` / `towWeightKg` | `369.995 kr.`, `502 km`, `230 kW`, `1.500 kg`, fast glastag, 6 år | `369.995 kr.`, `502 km`, `230 kW`, `1.500 kg`, panoramaglastag std., 6 år/150.000 km | ✅ Verificeret | bydauto.dk, elbiil.dk |
| `xpeng-g6-lr-rwd-2025` | `batteryNetKwh` vs `wltpRangeKm` / `dcChargeKw` | `80,8 kWh` + `570 km` + `280 kW` (`20 min`) | **Blandet generation:** 2024 NCM = `84 kWh netto` / `570 km` / `280 kW` (20 min); 2025 Facelift LFP = `80,8 kWh` / `525 km` / **`451 kW` (12 min)** | ❌ Spec-mix | fdm.dk, xpeng.com, hessel.dk |
| `mg-mg4-standard-2025` / `luxury-64` / `xpower` | `priceNewDkk` / `acChargeKw` / `warrantyYears` | `189.999`/`219.999`/`249.999 kr.`, `6,6`/`11 kW` AC, `7` år | `189.999–249.999 kr.`, `500 kg` træk, `140 kW` DC på 64 kWh, 7 år/150.000 km | ✅ Verificeret | jh-biler.dk, mgmotors.dk, elbilguide.dk |
| `toyota-yaris-1-5-hybrid-active-2025` | `priceNewDkk` / `warrantyYears` / `towbarFactory` | `233.990 kr.`, `3` år (Relax 10 år), `towbarFactory` udeladt | `233.990 kr.`, 3 år fabriksgaranti + Relax op til 10 år/185.000 km; mangler `towbarFactory` (trods `450 kg`) | ✅/⚠️ Towbar | toyota.dk, bilskift.dk |
| `toyota-corolla-ts-1-8-hybrid-active-2025` | `priceNewDkk` / `warrantyYears` / `towbarFactory` | `354.990 kr.`, `3` år, `towbarFactory` udeladt | `354.990 kr.`, 3 år + Relax; mangler `towbarFactory` (trods `750 kg`) | ✅/⚠️ Towbar | toyota.dk |
| `skoda-octavia-combi-1-5-etsi-selection-dsg-2025` | `priceNewDkk` / `warrantyYears` | `424.995 kr.`, `2` år | Selection 150 hk ca. `405.000–430.000+ kr.`, **2 år** (Semler 5 år kun BEV) | ✅ Verificeret | skoda.dk |
| `vw-golf-1-5-etsi-style-dsg-2025` | `priceNewDkk` / `warrantyYears` | `369.995 kr.`, `2` år | Midt/høj 300.000 kr.-klasse, **2 år** fabriksgaranti (VW 5 år kun ID. BEV) | ✅ Verificeret | volkswagen.dk |
| `vw-passat-variant-ehybrid-style-2025` | `priceNewDkk` / `wltpRangeKm` / `monthlyOwnerTaxDkk` | `549.995 kr.`, `133 km`, `70 kr./md.`, `2` år | `529.995–634.995 kr.`, `124–134 km`, `1.800–2.000 kg`, 2 år; ejerafgift i 2026 er **`77 kr./md.`** | ⚠️ Tax 2025 | bilsammenligning.dk, volkswagen.dk |
| `vw-tiguan-ehybrid-style-2025` | `priceNewDkk` / `wltpRangeKm` / `monthlyOwnerTaxDkk` | `609.995 kr.`, `122 km`, `70 kr./md.`, `2` år | `544.995–704.995 kr.`, `117–122 km`, `1.800–2.000 kg`, 2 år; ejerafgift 2026 = **`77 kr./md.`** | ⚠️ Tax 2025 | bilsammenligning.dk, volkswagen.dk |
| `dacia-duster-hybrid-140-extreme-2025` | `priceNewDkk` / `towWeightKg` / `euroNcapStars` | `319.990 kr.`, `750 kg`, `3` stjerner, `3` år | `310.000–320.000 kr.`, **`750 kg`** (Hybrid 140 — bekræftet!), 3 stjerner, 3 år; mangler `towbarFactory` | ✅/⚠️ Towbar | fdm.dk, autozine.dk, dacia.dk |
| `dacia-jogger-tce-110-expression-7s-2025` | `euroNcapStars` / `towWeightKg` / `automaticTransmission` | `1` stjerne, `1.200 kg`, `unavailable`, `3` år | 1 stjerne Euro NCAP, manuel på TCe 110, 3 år; mangler `towbarFactory` | ✅/⚠️ Towbar | dacia.dk, euroncap.com |
| `ford-kuga-2-5-phev-stline-x-2025` | `priceNewDkk` / `wltpRangeKm` / `towWeightKg` / garanti | `369.990 kr.`, `68 km`, `2.100 kg`, `2` år, `70 kr./md.` | `315.000–370.000 kr.`, `64–69 km`, **`2.100 kg`**, 2 år (Ford 5 år kun BEV); ejerafgift 2026 = **`77 kr./md.`** | ⚠️ Tax 2025 | ford.dk, fdm.dk |
| `mazda-cx-60-2-5-phev-awd-homura-2025` | `priceNewDkk` / `wltpRangeKm` / `towWeightKg` / garanti | `619.900 kr.`, `63 km`, `2.500 kg`, `3` år, `70 kr./md.` | Fra `581.350 kr.` (Homura ~620k), `63–64 km`, `2.500 kg`, **3 år** på PHEV/ICE (6 år kun Mazda6e EV); ejerafgift 2026 = **`77 kr./md.`** | ⚠️ Tax 2025 | mazda.dk, no-jensen.dk |
| `bmw-330e-touring-msport-2025` | `priceNewDkk` / `wltpRangeKm` / `monthlyOwnerTaxDkk` | `935.000 kr.`, `91 km`, `70 kr./md.`, `2` år | Listepris DK starter faktisk omkring **`935.000 kr.`** (330e xDrive Touring pga. PHEV-afgift), `90–91 km`; ejerafgift 2026 = **`77 kr./md.`** | ✅/⚠️ Tax 2025 | leasio.dk, bmw.dk |

---

## 2. Konsistens- og Edge-Case-forensik over alle 108 biler

### 2.1 Grøn ejerafgift / CO2-ejerafgift (`monthlyOwnerTaxDkk`) — 2025 vs. 2026-splittelse
Ifølge Motorstyrelsen / Skatteministeriet / FDM er bundsatsen for CO2-ejerafgift (0–58 g CO2/km, som omfatter alle elbiler og stort set alle benzin-PHEV'er):
- **2025:** `420 kr. / halvår` = **`70 kr./md.`**
- **2026:** `460 kr. / halvår` = **`76,67 ≈ 77 kr./md.`**

I datasættet er de to filer ude af sync:
- `src/data/cars/ev.ts`: Alle **63 elbiler** bruger `EV_TAX_MONTHLY_DKK = 77` (korrekt 2026-sats).
- `src/data/cars/ice-hybrid.ts`: Alle **15 benzin-PHEV'er** bruger `monthlyOwnerTaxDkk: 70` (forældet 2025-sats). Det får fejlagtigt en PHEV til at se *billigere* ud i ejerafgift end en elbil i direkte sammenligning! (`mercedes-glc-300de-4matic-amg-2025` ligger korrekt højere på `145 kr./md.` pga. diesel-udligningsafgift).

### 2.2 7-personers bagagerum (`trunkLiters`) — P0-kontraktbrud
`src/types/car.ts:120` definerer: `trunkLiters: /** Standard luggage volume in liters (VDA behind 2nd row). */`

| Car ID | Sæder | `trunkLiters` i data | Hvad tallet reelt måler | VDA bag 2. række (bør bruges) |
| :--- | :---: | :---: | :--- | :---: |
| `vw-id-buzz-lang-7-2025` | 7 | **`306 L`** | ❌ Bag 3. række | **~1.340 L** |
| `kia-ev9-awd-upgrade-7-2025` | 7 | **`333 L`** | ❌ Bag 3. række | **~828 L** |
| `peugeot-e5008-73-gt-7-2025` | 7 | **`348 L`** | ❌ Bag 3. række | **~748 L** |
| `mercedes-eqb-250-plus-7-2025` | 7 | `465 L` | ✅ Bag 2. række (110 L bag 3.) | 465 L |
| `dacia-jogger-tce-110-expression-7s-2025` | 7 | `565 L` | ✅ Bag 2. række (160 L bag 3.) | 565 L |
| `skoda-kodiaq-2-0-tdi-4x4-7s-selection-2025` | 7 | `680 L` | ✅ Bag 2. række (340 L bag 3.) | 680–845 L |

**Brugerkonsekvens:** Hvis Ronni vælger `7 sæder` + `Min. 450 L bagagerum`, falder VW ID. Buzz Lang, Kia EV9 og Peugeot E-5008 fuldstændig igennem, mens den langt mindre Mercedes EQB og Dacia Jogger består!

### 2.3 `towWeightKg > 0` uden `towbarFactory` — 21 ramte biler i `ice-hybrid.ts`
I `ev.ts` har alle elbiler med `towWeightKg > 0` angivet `towbarFactory` (`standard` eller `optional`). I `ice-hybrid.ts` er `towbarFactory` derimod **udeladt** (tolkes som `unavailable` af `matcher.ts`) på **21 biler** med godkendt trækvægt op til 1.500 kg:
- **PHEV/SUV'er med høj trækvægt:** `toyota-rav4-phev-awd-style-2025` (`1.500 kg`), `peugeot-308-sw-phev-180-allure-2024` (`1.450 kg`), `hyundai-i30-sw-1-5-tgdi-advanced-dct-2024` (`1.410 kg`), `kia-sportage-1-6-phev-awd-upgrade-2024` (`1.350 kg`), `hyundai-tucson-1-6-phev-awd-advanced-2024` (`1.350 kg`), `kia-ceed-sw-1-6-phev-upgrade-2023` (`1.300 kg`), `dacia-jogger-tce-110-expression-7s-2025` (`1.200 kg`), `peugeot-208-hybrid-100-allure-2024` (`1.200 kg`), `hyundai-i20-1-0-tgdi-advanced-dct-2025` (`1.110 kg`), `dacia-sandero-stepway-tce-90-expression-2025` (`1.100 kg`), `ford-focus-sw-1-0-ecoboost-stline-2024` (`1.100 kg`), `ford-puma-1-0-ecoboost-mhev-titanium-2025` (`1.100 kg`).
- **Øvrige 9 biler (450–1.000 kg):** `suzuki-swift-1-2-hybrid-advance-2025` (`1.000 kg`), `vw-polo-1-0-tsi-life-dsg-2024` (`1.000 kg`), `toyota-rav4-hybrid-active-2025` (`800 kg`), `toyota-corolla-ts-1-8-hybrid-active-2025` (`750 kg`), `toyota-corolla-ts-2-0-hybrid-style-2025` (`750 kg`), `toyota-yaris-cross-1-5-hybrid-style-2025` (`750 kg`), `dacia-duster-hybrid-140-extreme-2025` (`750 kg`), `nissan-qashqai-epower-nconnecta-2025` (`750 kg`), `toyota-yaris-1-5-hybrid-active-2025` (`450 kg`).

### 2.4 Pakke-dobbeltopkrævning i `ev.ts` (pga. `seenPaidBundles` i `matcher.ts:231-250`)
`matcher.ts` deduplikerer delte tilvalgspakker **udelukkende** når `noteDa.trim().toLowerCase()` er tegn-for-tegn identisk. Følgende pakker i `ev.ts` har inkonsistente strenge og bliver derfor **opkrævet 2–3 gange** i `effectivePriceDkk`:

| Car ID | Pakke / tilvalg | Pakkepris | Inkonsistente `noteDa`-strenge i `ev.ts` | Maks. fejlopkrævning |
| :--- | :--- | :---: | :--- | :---: |
| `polestar-4-lrsm-2025` | Plus-pakke | `+35.000 kr.` | `'Indgår i Plus-pakke'` vs `'Pixel LED i Plus-pakke'` vs `'HUD i Plus-pakke'` | **+105.000 kr.** (3×) |
| `skoda-elroq-85-2025` | Advanced-pakke | `+14.995 kr.` | `'Indgår i Advanced-pakke'` vs `'AR Head-up display i Advanced-pakke'` vs `'El-førersæde i Advanced-pakke'` | **+44.985 kr.** (3×) |
| `skoda-enyaq-85-selection-2025` | Advanced-pakke | `+15.995 kr.` | `'Indgår i Advanced-pakke'` vs `'AR Head-up display i Advanced-pakke'` | **+31.990 kr.** (2×) |
| `cupra-tavascan-endurance-2025` | Adrenaline-pakke | `+16.990 kr.` | `'Indgår i Adrenaline-pakke'` vs `'AR-HUD i Adrenaline-pakke'` | **+33.980 kr.** (2×) |
| `volvo-ex40-er-plus-2025` | Ultra-opgradering | `+18.000 kr.` | `'Standard på Ultra'` vs `'Pixel LED på Ultra'` | **+36.000 kr.** (2×) |
| `polestar-2-lrsm-2025` | Pilot-pakke | `+15.000 kr.` | `'Indgår i Pilot-pakke'` vs `'Pilot Assist i Pilot-pakke'` | **+30.000 kr.** (2×) |
| **18 EV'er med soltag** (`enyaq`, `ev3`, `ev6`, `ev9`, `inster`, `kona`, `ex40`, `e2008`, `e3008`, `e5008`, `q4`, `ix1`, `i4`, `eqa`, `eqb`) | Soltag + Glastag | `+6.999` til `+16.500 kr.` | `sunroofOpenable: 'Oplukkeligt ...'` vs `panoramicFixedGlass: 'Via oplukkeligt ...'` | **2× soltagspris** (op til `+33.000 kr.`) |

**Fix:** Fjern de redundante `panoramicFixedGlass: opt(...)`-duplikater på de 18 EV'er (da `matcher.ts:322-383` allerede lader `sunroofOpenable` opfylde `panoramicFixedGlass` automatisk — præcis som `ice-hybrid.ts` gør!), og ensret `noteDa` til præcis samme pakkenavn på delte pakker. (Desuden er Kia EV3 og BMW i4's lille forsæde-soltag ikke et rigtigt panoramaglastag.)

### 2.5 `automaticTransmission` og brændstof-taksonomi (`hybrid` vs `benzin`)
- **Elbiler (63/63):** 100 % har `automaticTransmission: standard` ✅.
- **PHEV'er (16/16):** 100 % har `automaticTransmission: standard` ✅.
- **Hybrider (8/9):** **1 FEJL** — `suzuki-swift-1-2-hybrid-advance-2025` har `fuelType: 'hybrid'` men `automaticTransmission: optional` (`+25.000 kr.`). Suzuki Swift 1.2 er en **12V mild-hybrid (MHEV)** med 5-trins manuelt gear som standard. I `ice-hybrid.ts` er andre MHEV'er (`vw-golf-1-5-etsi`, `skoda-octavia-1-5-etsi`, `ford-puma-mhev`, `ford-focus-ecoboost`, `mazda-cx-5-mhev`) klassificeret som `fuelType: 'benzin'`. Både `suzuki-swift-1-2-hybrid-advance-2025` (12V MHEV) og `peugeot-208-hybrid-100-allure-2024` (48V MHEV) bør ensrettes til `benzin`, så `hybrid` udelukkende repræsenterer ægte fuldhybrider (HEV med automatgear).

### 2.6 `isofixCount` (2 vs. 3/4 beslag)
- **Verificeret korrekt (stærkt arbejde):** Alle MEB-biler (Škoda Elroq/Enyaq, VW ID.3/ID.4/ID.7/ID. Buzz, Cupra Born/Tavascan, Ford Explorer/Capri, Audi Q4 e-tron), VW Polo/Golf/Passat/Tiguan, Škoda Fabia/Octavia/Kodiaq, Audi A5, Renault 5/Megane/Scenic, BYD Dolphin/Atto 3/Seal/Sealion 7 og Volvo EX40 har `isofixCount: 3` ✅. VW T-Roc (`2`) er også verificeret korrekt for danske standardmodeller ✅.
- **Fejl fundet:**
  - `peugeot-e208-54-allure-2025` har `isofixCount: 3`, mens søsterbilen `peugeot-208-hybrid-100-allure-2024` har `isofixCount: 2`. Ifølge `peugeot.com` har 208/E-208 **kun 2 ISOFIX** (bagsædet, ikke forsæde). (`peugeot-e2008-54-gt-2025` bør også dobbelttjekkes — står til `3`).
  - `bmw-ix1-edrive20-msport-2025` og `bmw-x1-xdrive25e-msport-2025` har `isofixCount: 2`, men BMW X1/iX1 (U11) har **3 ISOFIX** (inkl. forsæde-passagersæde som standard i Europa).

### 2.7 Euro NCAP, `realWorldRangeKm`, søskendetrims og øvrige mangler
- **Euro NCAP:** Generelt meget høj præcision (bl.a. Renault 5 = 4, Peugeot E-3008/E-5008 = 4, Hyundai Inster/Kona = 4, BMW i4 = 4, Dacia Duster = 3, Dacia Jogger/Spring = 1, Citroën ë-C3 = `null` da kun testet under 2026 *Small, Affordable Cars* uden traditionelle stjerner). **Én fejl:** `kia-ev3-sr-access-2025` står til `5` stjerner, men Euro NCAP 2025 gav **4 stjerner** for standardudstyret (5 stjerner kræver DriveWise Safety Pack).
- **`realWorldRangeKm` realisme:** Alle 63 elbiler ligger konsistent på **78–85 %** af WLTP (ingen urealistiske outliers), og alle 16 PHEV'er ligger fornuftigt på **71–80 %** af WLTP.
- **Søskendetrims:** Ingen udstyrsregressioner mellem billigere og dyrere trims af samme model.
- **Enkelte manglende basisfeatures på EV:** `mg-mg4-standard-2025` har `rearCamera` udeladt (korrekt: Standard-trimmet mangler bakkamera og sædevarme i DK!), og alle 3 MG4-varianter har `wirelessCarPlayAndroidAuto` udeladt (korrekt: MG4 har kun kablet CarPlay/Android Auto — bør dog markeres eksplicit med `no('Kun kablet Apple CarPlay / Android Auto')` ligesom `hyundai-inster-lr-2025`).
- **`dataVerifiedDate` & `priceNoteDa`:** Alle 108 biler har en klar og læsbar `priceNoteDa`, men `dataVerifiedDate` er `'2026-03-15'` i `ev.ts` og `'2026-12-15'` i `ice-hybrid.ts`.

---

## 3. Deep-Link URL-audit (`src/utils/deepLinks.ts`)

En gennemgang af `src/utils/deepLinks.ts` kombineret med generering af URL'er for alle 108 biler afslører, at **`searchQueryOverrides` er udfyldt på 0 af 108 biler**, hvilket eksponerer flere kritiske URL-konstruktionsfejl.

### 3.1 Bilbasen (`buildBilbasenUrl`, linje 85–106)
Genereret skabelon: `https://www.bilbasen.dk/brugt/bil?includeengroscvr=false&free=<brand>+<model>[&yearfrom=...]`

| Observation | Status | Konkret eksempel fra datasættet | Problem / Brugerpåvirkning |
| :--- | :---: | :--- | :--- |
| Query-parametre `includeengroscvr=false`, `free=`, `yearfrom=` | ✅ Gyldige | `https://www.bilbasen.dk/brugt/bil?includeengroscvr=false&free=Tesla+Model+Y&yearfrom=2024` | Parametrene matcher Bilbasens reelle søge-API. |
| Mærkenavn `Volkswagen` i stedet for `VW` | ❌ P1 | `...?free=Volkswagen+ID.4`, `...?free=Volkswagen+Passat+Variant` | Bilbasen indekserer Volkswagen-annoncer under **`VW`**. Fritekstsøgning på `"Volkswagen ID.4"` misser hovedparten af annoncerne (rammer 15 VW-trims). |
| Diakritiske tegn i `free=` (`Škoda`, `Citroën ë-C3`) | ⚠️ P1 | `...?free=%C5%A0koda+Elroq`, `...?free=Citro%C3%ABn+%C3%AB-C3` | Caron (`Š`) og diaeresis (`ë`) i `free=` risikerer færre/nul hits sammenlignet med `Skoda Elroq` og `Citroen e-C3` (rammer 11 Škoda/Citroën-trims). |
| Dansk/uformel modeltekst i `free=` | ❌ P1 | `...?free=BMW+3-serie+Touring`, `...?free=Hyundai+i30+Stationcar`, `...?free=Ford+Focus+Stationcar`, `...?free=MG+4+Electric`, `...?free=Ford+Explorer+EV`, `...?free=Ford+Capri+EV` | Bilbasen-annoncer bruger **`BMW 330e`**, **`Hyundai i30`** (karrosseri hedder `st.car`/stationcar-filter, ikke i modelnavnet), **`Ford Focus`**, **`MG4`**, **`Ford Explorer`** og **`Ford Capri`**. Fritekst på `Stationcar` eller `4 Electric` giver tomme eller stærkt indsnævrede resultater! |
| `marketMode === 'new'` sender til `/brugt/bil` | ⚠️ P2 | `.../brugt/bil?includeengroscvr=false&free=Kia+EV3&yearfrom=2024` | Bilbasen har ikke et separat fabriksny-filter på `/brugt/bil` — bør i det mindste bruge `yearfrom=2025` for nyere 2025/2026-biler eller oplyse i UI at linket viser "Nyere/demo på Bilbasen". |

### 3.2 Biltorvet (`buildBiltorvetUrl`, linje 111–136)
Genereret skabelon: `https://www.biltorvet.dk/<brandSlug>/<modelSlug>[?ny=true]`

Verifikation mod faktiske Biltorvet-URL'er (`biltorvet.dk/skoda/enyaq`, `biltorvet.dk/skoda/octavia`, `biltorvet.dk/vw/golf`, `biltorvet.dk/vw/id.3`) viser, at **rodstien `/<mærke>/<model>` faktisk findes for standardmodeller**, men at `slugifySegment()` og de udvidede modelnavne bryder en stor del af kataloget:

| Fejlkategori | Antal berørte biler | Genereret (ødelagt) URL | Forventet reel Biltorvet-URL / løsning |
| :--- | :---: | :--- | :--- |
| **VW `ID.`-punktummer fjernes af `slugifySegment()`** | 9 trims | `/vw/id-3`, `/vw/id-4`, `/vw/id-7-tourer`, `/vw/id-buzz` | Biltorvet bruger punktum: **`/vw/id.3`**, `/vw/id.4`, `/vw/id.7`, `/vw/id.-buzz` (ikke bindestreg!). |
| **Karrosseri-suffix i `model` giver 404** | 13 trims | `/skoda/octavia-combi`, `/vw/passat-variant`, `/toyota/corolla-touring-sports`, `/hyundai/i30-stationcar`, `/ford/focus-stationcar`, `/bmw/3-serie-touring`, `/audi/a5-avant`, `/kia/ceed-sw`, `/peugeot/308-sw` | Biltorvet bruger basismodel-slugs som **`/skoda/octavia`**, `/vw/passat`, `/toyota/corolla`, `/hyundai/i30`, `/ford/focus`, `/bmw/330e` (eller `/bmw/3-serie`), `/audi/a5`, `/kia/ceed`, `/peugeot/308`. |
| **Drivlinje-/marketing-suffix i `model`** | 10 trims | `/ford/explorer-ev`, `/ford/capri-ev`, `/mg/4-electric`, `/hyundai/kona-electric`, `/renault/5-e-tech`, `/renault/megane-e-tech`, `/renault/scenic-e-tech`, `/dacia/sandero-stepway` | Flere af disse indekseres som `/ford/explorer`, `/ford/capri`, `/mg/mg4` (eller `/mg/4`), `/hyundai/kona`, `/renault/5`, `/renault/megane`, `/renault/scenic`, `/dacia/sandero`. |
| **Uverificeret `?ny=true`-parameter** | Alle 108 i `new`-mode | `https://www.biltorvet.dk/skoda/elroq?ny=true` | Biltorvets faktiske søgeside bruger `/bil?...` (f.eks. `braendstof=el`, `maxpris=...`), ikke dokumenteret `?ny=true` på landingssider — risikerer at blive ignoreret eller afvist. |

### 3.3 Anbefalede rettelser til `deepLinks.ts` og `searchQueryOverrides`
1. **Normalisér Bilbasen-fritekst (`buildBilbasenUrl`):**
   - Map `Volkswagen` → `VW`, `Škoda` → `Skoda`, `Citroën` → `Citroen`, `ë-C3` → `e-C3`.
   - Fjern/erstat ikke-Bilbasen-ord i `searchQueryOverrides.bilbasen` for `BMW 330e`, `MG4`, `Ford Explorer`, `Ford Capri`, `Hyundai i30`, `Ford Focus`, `Skoda Octavia`, `VW Passat`, `Toyota Corolla`, `Kia Ceed`, `Peugeot 308`.
   - Alternativt (endnu bedre): Brug Bilbasens kanoniske sti `/brugt/bil/<mærke>/<model>` med fallback til `?free=` via `searchQueryOverrides`.
2. **Udfyld `searchQueryOverrides.biltorvet`** (eller tilføj en model-slug-map i `deepLinks.ts`) for VW `ID.*` (`vw/id.3`, `vw/id.4`, `vw/id.7`, `vw/id.-buzz`), stationcars (`skoda/octavia`, `vw/passat`, `toyota/corolla`, `ford/focus`, `hyundai/i30`, `bmw/330e`, `audi/a5`, `kia/ceed`, `peugeot/308`) og `EV`/`Electric`/`E-Tech`-modellerne.
3. **Fjern `?ny=true`** fra `buildBiltorvetUrl`, indtil det er verificeret mod Biltorvets live-router i browser (Biltorvet blokerer headless HTTP-probes med 403 WAF, så parameteret bør verificeres manuelt i rigtig browser).
