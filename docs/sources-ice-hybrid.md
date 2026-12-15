# Research Notes & Danish Market Sources — Petrol, Hybrid, PHEV & Diesel (`ice-hybrid.ts`)

**Verified Date:** 2026-12-15  
**Dataset:** `src/data/cars/ice-hybrid.ts` — **45 trims** (`benzin`: 16, `hybrid`: 9, `phev`: 16, `diesel`: 4).

## Key Danish Market Realities Reflected (2025/2026)

1. **Registration Tax (`registreringsafgift`) & Used-Market Dominance:**
   - Several traditional Danish family ICE/PHEV favorites (e.g., **Kia Ceed SW PHEV**, **Hyundai i30 SW**, **Ford Focus SW**, **Peugeot 208 Hybrid / 308 SW PHEV**, **Kia Sportage PHEV**, **Hyundai Tucson PHEV**, **Volvo V60 T6 Recharge**) are largely discontinued or phased out of factory ordering in Denmark in favor of EVs, while remaining high-volume staples on the 1–3 year Danish used market. These are accurately modeled with `priceNewDkk: null` and realistic `priceUsed1To3YrDkk` + explanatory `priceNoteDa`.
   - Premium PHEVs & diesels (**BMW 330e Touring**, **VW Tiguan 2.0 TDI 4MOTION**, **Mercedes-Benz GLC 300 de**) carry steep Danish new list prices (600k–935k DKK) due to Danish registration tax, making their 1–3 year used market prices dramatically lower and an essential part of comparisons.

2. **Danish Factory Warranties (ICE/PHEV vs. EV Distinction):**
   - **VW / Škoda / Audi (Semler Gruppen):** The 5-year / 150,000 km extended warranty applies **only to pure EVs** in Denmark; ICE, PHEV, and Diesel models carry **2 years** factory warranty.
   - **Ford:** 5-year warranty in DK applies only to pure EVs; ICE/PHEV models carry **2 years** standard warranty.
   - **Kia:** **7 years** / 150,000 km (major used-car advantage).
   - **Suzuki:** Up to **6 years** / 150,000 km in Denmark (3 yr factory + 3 yr Danish extension with authorized service).
   - **Hyundai:** **5 years** unlimited mileage.
   - **Toyota:** **3 years** factory warranty + **Toyota Relax** service-activated warranty up to 10 years / 185,000 km (noted in highlights; `warrantyYears: 3` reflects base factory warranty).
   - **Mazda / Dacia / Nissan:** **3 years** / 100,000 km on conventional ICE/Hybrid/PHEV models.

3. **Modern Long-Range PHEV Specs (2024–2026 Generation):**
   - **VW MQB evo PHEVs** (Golf GTE, Passat eHybrid, Tiguan eHybrid, Škoda Kodiaq iV): 19.7 kWh net battery (25.7 kWh gross), 122–133 km WLTP electric range, 11 kW 3-phase AC + **50 kW DC fast charging** (10–80% ~25 min), 1,700–1,800 kg tow weight.
   - **Mercedes-Benz GLC 300 de (X254):** ~24.8 kWh net (31.2 kWh gross), 125 km WLTP electric range, 11 kW AC + **60 kW DC** (~20 min), 2,000 kg tow weight.
   - **BMW 330e Touring LCI2 (2025):** 19.5 kWh usable battery, ~91 km WLTP, 11 kW AC, 1,500 kg tow weight.
   - **Ford Kuga PHEV (2024/2025 facelift):** Upgraded tow weight to **2,100 kg** (up from 1,500 kg on pre-facelift used models).
   - **Mazda CX-60 PHEV:** Class-leading **2,500 kg** braked tow weight.

4. **Sunroof (`sunroofOpenable`) vs. Fixed Glass (`panoramicFixedGlass`):**
   - Strictly separated per `docs/SPEC.md`. Models with fixed-only glass roofs (**Audi A5 Avant**, **Nissan Qashqai**, **Toyota Yaris Cross**, **Škoda Fabia**, **Peugeot 208**) explicitly mark `sunroofOpenable: { status: 'unavailable', noteDa: ... }`.

## Primary Verification Sources
- Danish importer price lists & specs: `toyota.dk`, `volkswagen.dk`, `skoda.dk`, `audi.dk`, `kia.com/dk`, `hyundai.dk`, `suzuki.dk`, `dacia.dk`, `ford.dk`, `mazda.dk`, `bmw.dk`, `volvocars.dk`, `nissan.dk`
- Danish market / used-price & test references: `fdm.dk`, `bilbasen.dk`, `biltorvet.dk`, `autouncle.dk`, `leasio.dk`, `euroncap.com`, `semlermobility.dk`
