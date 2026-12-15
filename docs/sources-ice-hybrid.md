# Research Notes & Danish Market Sources — Petrol, Hybrid, PHEV & Diesel (`ice-hybrid.ts`)

**Verified Date:** 2026-12-15  
**Dataset:** `src/data/cars/ice-hybrid.ts` — **51 trims** (`benzin`: 19, `hybrid`: 9, `phev`: 19, `diesel`: 4).

## Phase 2 Audit Fixes & Expansion Applied

1. **Package & Bundle Deduplication (`bundleId` & `includesBundles`):**
   - Every `optional` feature across all 51 trims carries an explicit `bundleId` (and `includesBundles` for hierarchical packages: BMW `driving-assist-pro` ⊃ `driving-assist-plus` ⊃ `driving-assist`, BMW `innovation-pakke` ⊃ `premium-pakke` + `parking-assist-plus`, Mazda CX-5 `homura-trim` ⊃ `exclusive-line`).
   - Fixed the click-order pricing bug on `peugeot-308-sw-phev-180-allure-2024` (`gt-trim` unified at `+15.000 kr.`), and unified Ultra/Executive/GT-Line trim upgrades on Volvo V60/XC60, Toyota RAV4/C-HR, and Kia Sportage.
2. **Complete Towbar Coverage (`towbarFactory`):**
   - Added realistic Danish `towbarFactory` (`optional` + DKK price + note) to all 21 previously omitted towable trims — 100% of trims with `towWeightKg > 0` now declare `towbarFactory`.
3. **2026 Danish Tax, Warranty, Taxonomy & ISOFIX Accuracy:**
   - Synchronized all petrol-PHEVs to the 2026 Danish minimum CO₂ owner tax (`460 kr./halvår ≈ 77 kr./md.`), matching `ev.ts`.
   - Corrected `suzuki-swift-1-2-hybrid-advance-2025` to `warrantyYears: 3` (Suzuki DK standard on Swift; 6 yr applies to EVs) and `fuelType: 'benzin'` (12V mild-hybrid with 5-speed manual); harmonized `peugeot-208-hybrid-100-allure-2024` (48V MHEV) to `fuelType: 'benzin'` so `hybrid` strictly denotes full self-charging hybrids with automatic transmission.
   - Corrected `bmw-x1-xdrive25e-msport-2025` to `isofixCount: 3` (U11 front passenger ISOFIX standard in Europe).
   - Added explicit LFA-without-ACC `noteDa` on `hyundai-i10`, `hyundai-i20`, and `kia-picanto`.
   - Added `searchQueryOverrides` (`bilbasen` & `biltorvet`) for VW, Škoda, Dacia Sandero Stepway, Toyota Corolla/C-HR, BMW 330e, Audi A5, Kia Ceed, Hyundai i30, Ford Focus, and Peugeot 308.
4. **Top-2025/2026 Danish Expansion (+6 trims, existing brands):**
   - **Toyota C-HR 1.8 Hybrid 140 Active** (`357.990 kr.`) & **2.0 Plug-in Hybrid 223 Style** (`419.990 kr.`)
   - **Cupra Formentor 1.5 e-Hybrid 204 DSG** (`459.990 kr.`, 119 km WLTP, 50 kW DC, 1.700 kg tow)
   - **Škoda Superb Combi 1.5 TSI iV PHEV 204 Selection** (`479.995 kr.`, 133 km WLTP, 50 kW DC, 1.800 kg tow) & **1.5 eTSI 150 Selection DSG** (`484.995 kr.`, 690 L trunk)
   - **Dacia Jogger Hybrid 140 Extreme (7 sæder)** (`299.990 kr.`, Denmark's most affordable new 7-seater with automatic transmission)

## Primary Verification Sources
- Danish importer price lists & specs: `toyota.dk`, `volkswagen.dk`, `skoda.dk`, `audi.dk`, `cupradanmark.dk`, `kia.com/dk`, `hyundai.dk`, `suzuki.dk`, `dacia.dk`, `ford.dk`, `mazda.dk`, `bmw.dk`, `volvocars.dk`, `nissan.dk`
- Danish market / tax / test references: Motorstyrelsen 2026 CO₂-ejerafgift (`460 kr./halvår`), `fdm.dk`, `bilbasen.dk`, `biltorvet.dk`, `autouncle.dk`, `leasio.dk`, `euroncap.com`, `semlermobility.dk`
