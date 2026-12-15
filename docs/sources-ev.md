# Danske Elbil-data — Kilder & Verifikationsnoter (`src/data/cars/ev.ts`)

Verificeret for dansk marked 2025/2026 (`dataVerifiedDate: 2026-12-15`). Alle nypriser er vejledende danske udsalgs-/kampagnepriser i DKK inkl. dansk registreringsafgift og levering.

## Dækning (69 elbil-varianter på tværs af 22 mærker)
- **Prisspænd (ny):** 145.990 kr. (Dacia Spring Extreme 65) → 564.990 kr. (Audi A6 e-tron Avant Performance)
- **Prisspænd (brugt 1–3 år):** 109.000 kr. → 465.000 kr. (48 varianter med realistisk 1–3 års dansk brugtpris; `null` på helt nye 2025/2026-modeller uden væsentligt 1–3 års brugtmarked endnu, fx Škoda Elroq, Kia EV3, Renault 5, Peugeot E-5008, Cupra Tavascan, Ford Capri, BYD Sealion 7, Polestar 4, MINI Aceman, Mercedes CLA EQ, Toyota Urban Cruiser, Audi Q6/A6 e-tron)
- **Karrosserityper:** Bybil (5), Hatchback (9), Stationcar (5: VW ID.7 Tourer x2, Peugeot E-308 SW, BMW i5 Touring, Audi A6 e-tron Avant), SUV (41), Sedan (7), MPV (2)
- **7-sæders elbiler:** VW ID. Buzz Lang Pro, Kia EV9 AWD Upgrade, Peugeot E-5008 GT, Mercedes-Benz EQB 250+ (7 sæder)
- **Multi-trim dybde til Pareto-kompromismotoren:** Skoda Elroq (50/60/85), Skoda Enyaq (60/85/85x), VW ID.3 (Pro/Style+), VW ID.4 (Pure+/Pro Style+/GTX), VW ID.7 Tourer (Pro+/Style S+), VW ID. Buzz (5/7 sæder), Tesla Model 3 (RWD/LR AWD), Tesla Model Y (RWD/LR AWD), Kia EV3 (Access/Prestige/GT-Line), Volvo EX30 (ER Plus/Twin Ultra), Renault Scenic E-Tech (60/87 kWh), MG4 (Standard/Luxury/XPOWER).

## Kritiske danske nøjagtighedspunkter
1. **Oplukkeligt soltag (`sunroofOpenable`) vs. fast glastag (`panoramicFixedGlass`):**
   - **Ægte oplukkeligt soltag (standard):** BYD Atto 3 Design, Nissan Ariya 87 Evolve.
   - **Ægte oplukkeligt soltag (tilvalg):** Škoda Enyaq, Audi Q4 e-tron, Kia EV3 (Prestige & GT-Line — IKKE Access), Kia EV6, Kia EV9, Hyundai Inster (Advanced/Cross), Hyundai Kona Electric, Volvo EX40, Peugeot E-2008/E-3008/E-5008, BMW iX1 (U11), BMW i4, Mercedes EQA/EQB.
   - **Kun FAST glastag (kan IKKE åbnes):** Tesla Model 3 & Model Y, VW ID.3, VW ID.4 (Sky View), VW ID.7 Tourer (Smart Glass), VW ID. Buzz Lang (Smart Glass), Hyundai Ioniq 5, Volvo EX30 Ultra, Polestar 2 & 4, Renault Scenic E-Tech (Solarbay), Cupra Born & Tavascan, Ford Explorer & Capri, BYD Dolphin / Seal / Sealion 7, XPeng G6, Toyota bZ4X, MINI Aceman.
2. **Danske fabriksgarantier 2025/2026:**
   - **7 år:** Kia (7 år/150.000 km), MG (7 år/150.000 km), XPeng (7 år/160.000 km).
   - **6 år:** BYD (6 år/150.000 km).
   - **5 år:** VW, Škoda, Audi, Cupra (Semler Gruppen indførte 5 år/150.000 km fra dec. 2024), Polestar (5 år/150.000 km fra okt. 2025), Renault (5 år/150.000 km på fabriksnye elbiler fra maj 2025), Hyundai (5 år uden km-begrænsning), Volvo (5 år/200.000 km), Peugeot & Citroën (5 år i DK fra 2025), Ford (5 år på elbiler), Mercedes-Benz (5 år elbil-kampagnegaranti).
   - **4 år:** Tesla (4 år/80.000 km).
   - **3 år:** Toyota (3 år fabriksgaranti + op til 10 år serviceaktiveret via Toyota Relax), Nissan, Dacia.
   - **2 år:** BMW, MINI.
3. **Vigtige praktiske faldgruber for danske købere:**
   - **0 kg anhængertræk:** VW ID.3 & Cupra Born (kun cykelholder), Peugeot E-208 & E-2008, BYD Dolphin, Hyundai Inster, Dacia Spring, samt **Mercedes EQB i 7-sæders opsætning** (træk udelukker 3. sæderække).
   - **Ingen Apple CarPlay / Android Auto:** Tesla Model 3 & Model Y.
   - **Varmepumpe er IKKE altid standard:** Mangler på Kia EV3 Access, MG4 Standard, Citroën ë-C3, Dacia Spring; er tilvalg på bl.a. Skoda Elroq 50 (+9.995 kr.), Ford Explorer/Capri (+9.990 kr.) og Polestar 2 (+12.000 kr.).
   - **3+ ISOFIX-beslag:** Alle MEB-modeller (Skoda Elroq/Enyaq, VW ID.3/ID.4/ID.7/ID. Buzz, Cupra Born/Tavascan, Audi Q4, Ford Explorer/Capri), Renault 5/Megane/Scenic, Peugeot E-208/E-2008, BYD Dolphin/Atto 3/Seal/Sealion 7, Volvo EX40, samt 4 ISOFIX på Kia EV9, VW ID. Buzz Lang (7 sæder) og Mercedes EQB (7 sæder).
   - **Grøn ejerafgift 2026:** 460 kr. halvårligt (`monthlyOwnerTaxDkk: 77`).

## Primære kilder
- Danske importørers prislister og konfiguratorer (`skoda.dk`, `volkswagen.dk`, `tesla.com/da_dk`, `kia.com/dk`, `hyundai.dk`, `volvocars.com/dk`, `polestar.com/dk`, `renault.dk`, `peugeot.dk`, `citroen.dk`, `dacia.dk`, `cupra.dk`, `ford.dk`, `mgmotors.dk`, `bydauto.dk`, `xpeng.com/dk`, `audi.dk`, `bmw.dk`, `mercedes-benz.dk`, `toyota.dk`, `nissan.dk`, `mini.dk`)
- Danske elbil- og prisoversigter (`elbiil.dk`, `bilmo.dk`, `elbilguide.dk`, `fdm.dk`, `hvilkenbil.dk`, `ev-database.org`, `bilbasen.dk`)
