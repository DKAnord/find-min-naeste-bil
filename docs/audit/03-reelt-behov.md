# Produkt- & Behovs-Audit: "Om den opfylder et reelt behov"

**Auditor:** Auditor #3 (`audit-product`) — Real-World Danish Car-Buyer Product & Need-Fulfillment Auditor  
**Projekt:** `Find Ronni's næste bil` (`/config/workspace/find-min-naeste-bil`)  
**Testet mod:** Live app på `http://127.0.0.1:4173/` (verificeret i headless Chromium) + fuld gennemkørsel af katalog (108 varianter) og match-/kompromismotor (`src/engine/matcher.ts`, `src/engine/compromise.ts`, `src/engine/searchSynonyms.ts`, `src/components/results/*`).  
**Dato:** 2026-12-15

---

## Samlet vurdering: **6,8 / 10** *(afrundet: **7 / 10**)*

> **Dom i én sætning:** Grundidéen — *afdækkende søgning med tilvalgs-gennemsigtighed og Pareto-kompromiser* — løser et **ægte, udækket behov** på det danske bilmarked (noget Bilbasen og Biltorvet ikke kan), og på de rigtige søgninger leverer appen reelle *"hold da op, det anede jeg ikke!"*-øjeblikke. Men **fem konkrete motor- og datafejl** (bl.a. pakke-dobbeltfakturering, nypris-tilvalg på brugte biler, standard-tilstanden `Ny + Brugt` der straffer de 17 nyeste 2025-modeller, prisinversioner på >200.000 kr. og urealistiske kompromisforslag som Peugeot E-208 til en børnefamilie) skader troværdigheden lige nu, så den endnu er en **stærk prototype/demo** frem for et **"det her SKAL du prøve!"-værktøj til kollegerne**.

### Katalogets overblik (baseline)
- **108 danske bilvarianter** på trim-niveau: `63 el`, `16 benzin`, `16 PHEV`, `9 hybrid`, `4 diesel`.
- **Karrosseri:** `58 SUV`, `18 hatchback`, `15 stationcar`, `8 bybil`, `6 sedan`, `3 MPV`.
- **Prisdækning:** `83` har både ny- og brugtpris · `17` er *kun ny* (herunder **Škoda Elroq**, **Kia EV3**, **Renault 5**, **Ford Capri**, **Cupra Tavascan**, **Peugeot E-5008**, **VW ID. Buzz Lang**, **BYD Sealion 7**) · `8` er *kun brugt*.
- **Nøgledækning:** `48` biler har åbent soltag (`2` standard, `46` tilvalg) · `46` har ≥3 ISOFIX · `6` har 7 sæder · `13` har ≥1.800 kg trækvægt · `23` brugte koster ≤200.000 kr.

---

## Persona-for-persona gennemgang (7 realistiske danske bilkøbere)

### Persona 1 — Ronni (Elbil med 8 konkrete ønsker)
**Søgeprofil:** `Elbil (Krav)`, `min. 500 km WLTP`, `åbent soltag`, `trækvægt min. 1.200 kg`, `varmepumpe`, `ratvarme`, `360°-kamera`, `el-bagklap`.

#### Resultater — Ny bil (`marketMode: 'new'`)
| # | Bilvariant | Effektiv pris | Match | Mangler / Tilvalg |
|---|---|---|---|---|
| 1 | **Peugeot E-3008 73 kWh GT** | **354.970 kr.** | 8/8 | Tilvalg: Soltag (+14.990), 360°-kamera (+9.990) |
| 2 | **Kia EV6 Long Range Upgrade (84 kWh)** | **374.997 kr.** | 8/8 | Tilvalg: Soltag (+9.999), 360°-kamera (+14.999) |
| 3 | **Volvo EX40 Single Motor ER Plus** | **398.400 kr.** | 8/8 | Tilvalg: Soltag (+13.500), 360°-kamera (+18.000) |
| 4 | **Škoda Enyaq 85x Sportline AWD** | **467.990 kr.** | 8/8 | Tilvalg: Soltag (+12.995) |
| 5 | **BMW i4 eDrive40 M Sport** | **494.800 kr.** | 8/8 | Tilvalg: Soltag (+15.900), ratvarme (+4.500), 360° (+14.500) |
| 6 | **Kia EV9 LR AWD Upgrade** | **564.998 kr.** | 8/8 | Tilvalg: Soltag (+14.999) |
| 7 | XPeng G6 Long Range RWD | 349.995 kr. | 7/8 (`near: 1`) | Kun fast panoramaglastag |
| 8 | BYD Sealion 7 Excellence AWD | 369.995 kr. | 7/8 (`near: 1`) | Kun fast panoramaglastag |
| 9 | **Polestar 4 Long Range Single Motor** | **500.000 kr.** | 7/8 (`near: 1`) | Kun fast glastag · +35.000 kr. tilvalg ratvarme |
| 10 | **Hyundai Kona Electric LR Essential** | **297.980 kr.** | 7/8 (`near: 0`) | Kun 750 kg træk · +42.985 kr. tilvalg (3 pakker) |

- **Smart Kompromis (ny bil):** *Hyundai Kona Electric LR Essential (7/8, 297.980 kr.) — spar 56.990 kr. (-16 %) ved at give slip på trækvægt mod Peugeot E-3008 (354.970 kr.).*
- **Smart Kompromis (standardtilstand `both`):** Benchmark bliver **brugt Kia EV6 (2025!) til 279.998 kr.** (basis 255.000 + **24.998 kr. nypris-tilvalg**!) mod **brugt Polestar 2 (247.000 kr., 7/8, -12 %, uden åbent soltag)**.

#### Kritisk vurdering af Persona 1
- **Hvad der giver "wow!":**
  - **Åbent soltag vs. fast glastag** fungerer fremragende: XPeng G6, BYD Sealion 7 og Polestar 4 bliver ærligt markeret med `"Har fast panoramaglastag (kan ikke åbnes)"` i stedet for at snyde Ronni.
  - **Tilvalgs-gennemsigtigheden** på Peugeot E-3008 (329.990 + 24.980 = 354.970 kr.) og Kia EV6 (349.999 + 24.998 = 374.997 kr.) er guld værd — det er præcis dét, en bilforhandler "glemmer" at nævne i annoncen.
- **Hvad der skurrer / virker misvisende:**
  1. **Ekstrem prisinversion på #9 vs. #10:** I nybil-visning slår **Polestar 4 til 500.000 kr.** (7/8, `near: 1`) både **Hyundai Kona (297.980 kr.)**, **Kia EV3 GT-Line (336.998 kr.)**, **Nissan Ariya (349.900 kr.)** og **Hyundai Ioniq 5/6 (~355.000 kr.)** — en **202.020 kr. dyrere bil** rangeret højere alene fordi fast glastag giver `nearMissCount = 1`! I `both`-mode er inversionen **253.000 kr.** (Polestar 4 500.000 kr. slår brugt Polestar 2 247.000 kr.).
  2. **4× gentagelse af det samme Kona-tip + vildledende kort-besparelse:** Live DOM-verifikation i Chromium bekræfter, at Kona-kompromiset vises i det store topbanner **og** gentages som *"Smart kompromis-tip"* på kort #1, #2 og #3. På #3 Volvo EX40 (398.400 kr.) står der *"Spar 100.420 kr. (-25 %) med Hyundai Kona — du undværer trækvægt"*, selvom Ronni allerede kunne spare **43.430 kr. uden at opgive noget** ved at vælge #1 Peugeot E-3008!
  3. **Mangler et 7/8 "uden soltag"-kompromis i nybil-mode:** Mange danskere vil hellere droppe soltag end anhængertræk. XPeng G6 (349.995 kr.) og Kia EV3 GT-Line (336.998 kr.) er begge under 10 % billigere end E-3008 (354.970 kr.), så Ronni ser slet ikke, at han kun sparer 5.000–18.000 kr. ved at droppe soltag — eller 45.000 kr. mod EV6!
  4. **Hyundai Kona som "tilvalgs-oppustet" kompromis:** Kona Essential (basis 254.995 kr.) får lagt **+42.985 kr.** i 3 separate tilvalgspakker oveni (soltag, 360°, el-bagklap) for at ramme 7/8 til 297.980 kr. — i Danmark køber man ikke en Essential med 3 løse pakker; man køber en **Advanced/Ultimate-variant**.

---

### Persona 2 — Børnefamilien med 3 børn / barnevogn
**Søgeprofil:** `Budget maks. 380.000 kr.`, `min. 500 L bagagerum`, `3× ISOFIX` (2A/2C) **eller** `7 sæder (Krav)` (2B), `bakkamera`, `sædevarme foran`, `adaptiv fartpilot`.

#### Resultater — 3× ISOFIX (`new` og `both`)
- **Ny bil (`mode=new`):** Stærk og realistisk top-8: #1 **Renault Scenic E-Tech 60 Techno** (284.990 kr., 6/6), #2 **Ford Capri EV Select** (294.990 kr.), #3 **VW ID.4 Pure+** (299.995 kr.), #4 **Škoda Enyaq 60** (309.995 kr.), #5 **Cupra Tavascan** (334.090 kr.), #6 **Scenic 87 Iconic** (339.990 kr.), #7 **Enyaq 85** (359.995 kr.), #8 **ID.4 Pro Style+** (359.995 kr.).
- **Smart Kompromis (3× ISOFIX, `new`):**
  - `maxDrop=1`: **Peugeot E-208 54 kWh Allure (208.980 kr., 5/6, -27 %)** — *"du undværer bagagerum"*!
  - `maxDrop=2`: **Toyota Aygo X 1.0 Play (167.490 kr., 4/6, -41 %)** — *"du undværer bagagerum og ISOFIX"*!
- **Resultater — 7 sæder (`seats!:7`, `mode=both`):**
  - **Ingen** af de 6 syvsæders biler opnår 6/6!
  - #1 **Mercedes-Benz EQB 250+ (used, 319.000 kr.)** — 5/6 (`near: 1`, 465 L bagagerum)
  - #2 **Dacia Jogger TCe 110 (used, 200.500 kr.)** — 5/6 (`near: 0`, mangler ACC)
  - #3 **Peugeot E-5008 GT (new, 359.990 kr.)** — 5/6 (`missed`, **348 L**)
  - #4 **Škoda Kodiaq 2.0 TDI 4×4 (used, 465.000 kr.)** — 5/6 (over budget)
  - #5 **VW ID. Buzz Lang Pro (new, 449.995 kr.)** — 4/6 (`missed`, **306 L**!)
  - #6 **Kia EV9 (used, 455.000 kr.)** — 4/6 (`missed`, **333 L**!)
  - **Smart Kompromis:** `0 forslag`!

#### Kritisk vurdering af Persona 2
- **Hvad der giver "wow!":** Top-8 på 3× ISOFIX i nybil-mode (Scenic, Capri, ID.4, Enyaq) er **spot-on** for en dansk børnefamilie. Man opdager lynhurtigt, at en ny familie-elbil med 500+ L og 3× ISOFIX starter ved 285.000 kr.
- **Hvor det går helt galt:**
  1. **Absurde kompromisforslag (troværdigheds-dræber!):** At foreslå en **Peugeot E-208 (309 L bybil)** eller en **Toyota Aygo X (231 L, 4 sæder!)** til en børnefamilie med barnevogn og 3 børn føles direkte tåbeligt. Samtidig sidder **Škoda Elroq 50 Essential (470 L — kun 30 L under kravet, fuld plads til dansk barnevogn!)** på plads #10 til 266.990 kr., men bliver valgt fra af kompromismotoren, fordi motoren kun ser på `savingsPct` og ikke skelner mellem 30 L mangel og 191 L mangel!
  2. **3× ISOFIX-fældeklap:** 14 små biler (bl.a. **Peugeot E-208**, **Renault 5**, **VW Polo**, **Škoda Fabia**, **BYD Dolphin**) står med `isofixCount: 3`, fordi de har 2 beslag bagi + 1 på passagersædet foran. En dansk børnefamilie med *3 børn* leder ofte efter 3 autostole **på bagsædet** (eller 3. sæderække) — ikke mor klemt ind på midtersædet bagi mens baby sidder foran!
  3. **Inkonsistent bagagerums-data på 7-sæders biler:** **VW ID. Buzz Lang** (1.340 L bag 2. række!) står med `trunkLiters: 306` (målt bag 3. række), mens **Dacia Jogger** (`565 L`), **Škoda Kodiaq** (`680 L`) og **Mercedes EQB** (`465 L`) er målt bag 2. række. Resultatet er, at Danmarks mest rummelige familiebus (**ID. Buzz Lang**) dumper på bagagerum mod en Dacia Jogger!
  4. **"Mest værdi for pengene"-sorteringen kollapser:** Skifter familien sortering til *"Mest værdi for pengene"*, bliver top-4: **#1 Peugeot E-208**, **#2 Toyota Aygo X**, **#3 BYD Dolphin**, **#4 Suzuki Swift** — fire minibiler uden barnevognsplads!

---

### Persona 3 — Campingvogns-ejeren (høj trækvægt)
**Søgeprofil:** `Trækvægt min. 1.800 kg`, `Stationcar eller SUV (Krav)`, `automatgear`, `adaptiv fartpilot`, `el-bagklap`, `budget maks. 450.000 kr.`.

#### Resultater
- **Med `trækvægt 1.800 kg` som Krav (`mode=both`, 13 biler):**
  - #1 **Ford Kuga 2.5 PHEV ST-Line X** (used, 245.000 kr., 2.100 kg) — 6/6
  - #2 **Mazda CX-5 2.5 Benzin Aut.** (used, 265.000 kr., 2.000 kg) — 6/6
  - #3 **Volvo V60 T6 Recharge AWD** (used, 365.000 kr., 2.000 kg) — 6/6
  - #4 **VW Passat Variant 2.0 TDI Business** (used, 396.000 kr. inkl. +11.000 kr. nypris-el-bagklap) — 6/6
  - #5 **Mazda CX-60 PHEV AWD** (used, 415.000 kr., 2.500 kg) — 6/6
  - #6 **VW Passat Variant 1.5 eHybrid** (used, 425.000 kr.) — 6/6
  - #7 **Škoda Kodiaq PHEV** (used, 445.000 kr.) — 6/6
  - #8 **Kia EV9 LR AWD (el)** (used, 455.000 kr., 2.500 kg, +5.000 kr. over budget!) — 5/6 (`near: 1`)
  - **Smart Kompromis:** `0 forslag`!
- **Med `trækvægt 1.800 kg` som Ønske (`mode=new`, 66 biler):**
  - Kun **2 nye biler** opfylder 6/6: **Mazda CX-5 (368.000 kr.)** og **Ford Kuga PHEV (369.990 kr.)**.
  - **Smart Kompromis (`maxDrop=1`):** **Hyundai Kona Electric (267.990 kr., -27 %)** — *"du undværer trækvægt"* (Kona må kun trække **750 kg**!).

#### Kritisk vurdering af Persona 3
- **Hvad der giver "wow!":** Når trækvægt er sat som krav, styrer appen **fremragende og naturligt** brugeren hen til den virkelige danske campingvogns-virkelighed: **Ford Kuga PHEV** (Danmarks mest kendte camping-PHEV!), **Mazda CX-5**, **Volvo V60 Recharge**, **Passat TDI/eHybrid**, **Kodiaq** og den eneste store elbil i nærheden (**Kia EV9** til 455.000 kr., kun 5.000 kr. over budget). Det her føles autentisk dansk!
- **Hvor det halter:**
  1. **Blind for det rigtige 1.500–1.600 kg EV-kompromis:** Når trækvægt er et blødt ønske (3B), foreslår kompromismotoren en **750 kg Hyundai Kona** (-100.010 kr.) i stedet for at vise *"Kan du nøjes med en 1.500–1.600 kg campingvogn? Så åbner **Tesla Model Y (1.600 kg)**, **Kia EV6 (1.600 kg)**, **Hyundai Ioniq 5 (1.600 kg)** og **Volvo EX40 (1.500 kg)** sig op som rene elbiler!"* Det ville være et kæmpe "aha!"-øjeblik — i stedet ser brugeren en Kona med 750 kg cykelholder-træk.
  2. **0 kompromiser i 3A:** Når `towWeightKg >= 1800` er låst som `Krav`, er alle 7 top-biler allerede under 450k (startende ved 245.000 kr. for brugt Kuga), så ingen 5/6-bil kan være 10 % billigere end 245.000 kr.
  3. **Få el-alternativer i 1.800+ kg klassen:** Kataloget mangler f.eks. **BMW iX / iX3 / Audi Q6 e-tron / Polestar 3 / Volvo EX90 / VW ID.4 GTX (hvis opdateret) / Mercedes EQE SUV**, men i det mindste er **Kia EV9** med.

---

### Persona 4 — Ung / budgetbevidst pendler (brugt 1–3 år)
**Søgeprofil:** `MarketMode: 'used'`, `budget maks. 200.000 kr.`, `el / hybrid / benzin`, `Apple CarPlay`, `sædevarme foran`, `ratvarme`, `p-sensorer`.

#### Resultater (`mode=used`, 91 brugte varianter)
| # | Bilvariant (brugt 1–3 år) | Effektiv pris | Match | Bemærkning |
|---|---|---|---|---|
| 1 | **Hyundai i20 1.0 T-GDi Advanced DCT** | **178.000 kr.** | 6/6 | Alt standard — skarp pris! |
| 2 | **Volkswagen ID.3 Pro (59 kWh)** | **185.000 kr.** | 6/6 | Brugt elbil til 185k — stærk opdagelse! |
| 3 | **Cupra Born 59 kWh Impulse** | **195.000 kr.** | 6/6 | Sporty brugt elbil under 200k |
| 4 | **Renault Megane E-Tech EV60 Techno** | **199.000 kr.** | 6/6 | Veludstyret elbil under 200k |
| 5 | **Ford Puma 1.0 EcoBoost Hybrid Aut.** | **199.000 kr.** | 6/6 | Høj indstigning under 200k |
| 6 | **Škoda Fabia 1.0 TSI Selection DSG** | **199.500 kr.** | 6/6 | Basis 192k + **7.500 kr. nypris-tilvalg ratvarme!** |
| 7 | VW ID.4 Pure+ (52 kWh) | 205.000 kr. | 5/6 (`near: 1`) | +5.000 kr. over budget (spændende stretch!) |
| 8 | **Toyota Yaris 1.5 Hybrid Active** | **205.500 kr.** | 5/6 (`near: 1`) | Basis **185.000 kr.** + **20.500 kr. nypris-tilvalg!** |

- **Smart Kompromis (`maxDrop=1`):**
  1. **Kia Picanto 1.0 Prestige (125.000 kr., 5/6, spar 53.000 kr. / -30 %)** — uden p-sensorer.
  2. **Peugeot E-208 54 kWh Allure (149.000 kr., 5/6, spar 29.000 kr. / -16 %)** — uden ratvarme.
- **`maxDrop=2`:** Tilføjer **Dacia Spring Extreme 65 (109.000 kr., 4/6, -39 %)** — uden sæde- og ratvarme.

#### Kritisk vurdering af Persona 4
- **Hvad der giver "wow!":** **Bedste persona i testen!** At en ung pendler med 200.000 kr. i budget straks opdager, at man kan få en let brugt **VW ID.3 Pro (185k)**, **Cupra Born (195k)** eller **Renault Megane E-Tech (199k)** med *alt* udstyr — eller spare 29.000 kr. på en **brugt Peugeot E-208 (149k)** ved blot at droppe ratvarme — er super værdifuldt og realistisk i dagens danske brugtmarked. Selv #7 **VW ID.4 Pure+ (205.000 kr., +5.000 kr. over budget)** som `near_miss` er en genial "stræk budgettet 5.000 kr."-indsigt!
- **Hvad der trækker troværdigheden ned:**
  1. **Fuld nypris på fabriks-tilvalg på brugte biler:** **Toyota Yaris 1.5 Hybrid Active** har en brugtpris på **185.000 kr.**, men motoren tillægger **+12.000 kr. (ratvarme) + 8.500 kr. (p-sensorer) = +20.500 kr.** i fabriks-nypris, så Yaris bliver skubbet **over 200.000 kr.-budgettet** og ryger ud når budget er `Krav`! Samme fejl rammer **Škoda Fabia** (+7.500 kr.), **Hyundai i10** (+7.000 kr.) og **Dacia Sandero** (+10.500 kr.). På brugtmarkedet bestiller man ikke nye pakker til fuld listepris — ekstraudstyr afskrives typisk 50–70 %.
  2. **Modelår `2025` på brugte "1–3 år gamle" biler:** Alle kort i `mode=used` viser `· 2025` (f.eks. `Hyundai i20 (2025) · Let brugt (1–3 år)`), fordi kataloget kun gemmer ét `year`-felt per trim. Det virker klodset, når en "1–3 år gammel" bil står som årgang 2025/2026!
  3. **Søgning på `"økonomisk"`:** En ung pendler der skriver `"økonomisk"` i søgefeltet får kun `fuelConsumptionKmL` (km/l) — et kriterium hvor *samtlige elbiler* dumper som `'missed' (Ikke relevant / ej oplyst)`!

---

### Persona 5 — Langdistance-pendler på motorvej (Jylland–København)
**Søgeprofil:** `Elbil (Krav)`, `min. 550 km WLTP`, `min. 150 kW DC`, `varmepumpe`, `batteriforvarmning`, `støjsvag kabine`, `Matrix LED`, `HUD`.

#### Resultater — Ny bil (`mode=new`)
| # | Bilvariant | Effektiv pris | Match | Bemærkning |
|---|---|---|---|---|
| 1 | **Volkswagen ID.3 Style+ (79 kWh)** | **314.895 kr.** | 8/8 | Alle 8 standard (605 km, 185 kW, IQ.LIGHT, AR-HUD, quietCabin) |
| 2 | **Škoda Elroq 85 Selection** | **349.985 kr.** | 8/8 | **FEJL:** Basis 319.995 + Matrix (+14.995) + HUD (+14.995) — **dobbeltfaktureret Advanced-pakke!** (Reel pris: ~334.990 kr.) |
| 3 | **Hyundai Ioniq 6 LR Advanced** | **354.990 kr.** | 8/8 | Tilvalg: HUD (+19.995) |
| 4 | **Hyundai Ioniq 5 LR Ultimate** | **354.995 kr.** | 8/8 | Alt standard |
| 5 | **Kia EV6 LR Upgrade (84 kWh)** | **364.998 kr.** | 8/8 | Tilvalg: HUD (+14.999) |
| 6 | **VW ID.7 Tourer Pro+ (77 kWh)** | **409.995 kr.** | 8/8 | Alt standard |
| 7 | **VW ID.7 Tourer Style S+ (86 kWh)** | **469.995 kr.** | 8/8 | Alt standard |
| 8 | **BMW i4 eDrive40 M Sport** | **479.400 kr.** | 8/8 | Tilvalg: HUD (+19.500) |
| 9 | **Polestar 4 LR Single Motor** | **535.000 kr.** | 8/8 | **FEJL:** Basis 465.000 + Matrix (+35.000) + HUD (+35.000) — **dobbeltfaktureret Plus-pakke!** (Reel pris: 500.000 kr.) |

- **Smart Kompromis (`maxDrop=1` OG `maxDrop=2`, både `new` og `both`):** **0 FORSLAG!**

#### Kritisk vurdering af Persona 5
- **Svar på audit-spørgsmålet (*"Afslører appen et 7/8 eller 6/8 kompromis der sparer 40.000+ kr.?"*):** **NEJ — slet ikke i det store topbanner!**
- **Hvorfor det fejler her (3 årsager):**
  1. **En enkelt billig hatchback "låser" hele kompromismotoren:** Fordi **VW ID.3 Style+ (79 kWh)** rammer 8/8 til **314.895 kr.** (ny) / **235.000 kr.** (brugt), måler `findTopCompromises` *udelukkende* mod 314.895 kr. En 7/8-bil skal derfor koste **≤ 283.405 kr.** for at nå -10 %. Derfor falder **Škoda Elroq 60 (294.990 kr., 7/8)** og **Tesla Model 3 RWD (299.990 kr., 7/8, mangler kun HUD!)** *helt* ud af topbanneret! Først når brugeren manuelt sænker slideren til 5 %, dukker Elroq 60 op (-6,3 %).
  2. **Per-kort kompromiser viser dog potentialet:** På kort #2 (Elroq 85) og #3 (Ioniq 6) viser kort-tippet faktisk *"Spar 54.995–60.000 kr. med Škoda Elroq 60 (7/8, uden 550 km WLTP)"* — men det er kun synligt hvis brugeren kigger på kort #2–#3, ikke i topbanneret, og på kort #4–#9 (f.eks. ID.7 Tourer til 409.995 kr.!) vises **slet intet** kort-tip, fordi `App.tsx` begrænser `cardCompromiseMap` til `slice(0, 3)`!
  3. **Alvorlig pakke-dobbeltfakturering rammer både Elroq 85 og Polestar 4:**
     - **Škoda Elroq 85:** `matrixLed` (`"Indgår i Advanced-pakke"`, 14.995 kr.) + `headUpDisplay` (`"AR Head-up display i Advanced-pakke"`, 14.995 kr.) bliver lagt sammen til **+29.990 kr.**, fordi `matcher.ts` kun deduplikerer på *identisk* `noteDa`-streng!
     - **Polestar 4:** `matrixLed` (`"Pixel LED i Plus-pakke"`, 35.000 kr.) + `headUpDisplay` (`"HUD i Plus-pakke"`, 35.000 kr.) bliver **+70.000 kr.** i stedet for én Plus-pakke til 35.000 kr.!
  4. **Prisinversion i 7/8-laget:** **VW ID.4 GTX (429.995 kr., 7/8, `near: 1` pga. 135 kW DC)** slår både **Škoda Elroq 60 (294.990 kr., 7/8)** og **Tesla Model 3 RWD (299.990 kr., 7/8)** — over **130.000 kr. dyrere** bil rangeret højere!
  5. **Spørgsmålstegn ved data-kalibrering:** At en kompakt **VW ID.3** får `quietCabin: standard` på linje med **VW ID.7 Tourer**, **BMW i4** og **Polestar 4** gør, at en kompakt hatchback slår alle egentlige motorvejs-cruisere 8/8.

---

### Persona 6 — "4 af 5 til 20.000 kr. billigere" (Daniels eksplicitte eksempel)
**Søgeprofil:** `Elbil (Krav)`, `min. 450 km WLTP`, `trækvægt min. 1.000 kg`, `varmepumpe`, `ratvarme` (`mode=new`).

#### Resultater
- **Billigste 5/5-bil:** **Kia EV3 Long Range Prestige** — **289.999 kr.** (fulgt af **Volvo EX30 ER Plus** 294.900 kr., **Tesla Model 3 RWD** 299.990 kr., **Ford Capri** 304.980 kr., **Škoda Elroq 85** 319.995 kr. — **i alt 34 biler opnår 5/5!**).
- **Alle 5 billigere 4/5-biler i kataloget:**

| Placering i listen | Bilvariant (4/5) | Pris | Besparelse mod billigste 5/5 | Mangler |
|---|---|---|---|---|
| **#39** *(skjult under "Vis flere"!)* | **Hyundai Kona Electric LR Essential** | 254.995 kr. | **-35.004 kr. (-12,1 %)** | Trækvægt (750 kg — 250 kg under) |
| **#35** *(skjult under "Vis flere"!)* | **Renault Megane E-Tech EV60 Techno** | 259.990 kr. | **-30.009 kr. (-10,3 %)** | Trækvægt (**900 kg — kun 100 kg under!** `near_miss`) |
| **#40** *(skjult under "Vis flere"!)* | **Škoda Elroq 50 Essential** | 273.985 kr. | **-16.014 kr. (-5,5 %)** | WLTP (375 km — 75 km under) |
| **#36** *(skjult under "Vis flere"!)* | **Škoda Elroq 60 Selection** | 279.995 kr. | **-10.004 kr. (-3,4 %)** | WLTP (**430 km — kun 20 km under!** `near_miss`) |
| **#37** *(skjult under "Vis flere"!)* | **Renault Scenic E-Tech 60 Techno** | 284.990 kr. | **-5.009 kr. (-1,7 %)** | WLTP (**430 km — kun 20 km under!** `near_miss`) |

- **Hvad der vises i live browser (verificeret i Chromium):**
  - Topbanneret (`SmartCompromiseBanner`) viser **1 forslag**: *Hyundai Kona Electric LR Essential — spar 35.004 kr. (-12 %) ved at droppe trækvægt*.
  - I selve resultatlisten er **alle 24 synlige kort** (`PAGE_SIZE = 24`) 5/5-biler op til ~400.000+ kr. — **hverken Kona (#39), Megane (#35) eller Elroq 50/60 (#36/#40) optræder i de første 24 kort!**
  - I **`ParetoValueChart`** (som har `maxPoints = 24` og fylder op fra toppen af `validMatches`) optræder **kun Kona** blandt de fem 4/5-biler — **Megane, Elroq 50, Elroq 60 og Scenic 60 mangler helt fra grafen!**
  - Hvis brugeren sænker kompromis-slideren til 5 %, dukker også **Škoda Elroq 50 (-16.014 kr. / -5,5 %, uden 450 km WLTP)** op som fane #2 i topbanneret — et klassisk *"4 af 5 til 16–35.000 kr. billigere"*-scenarie!

#### Kritisk vurdering af Persona 6
- **Hvad der virker rigtig godt:** Topbanneret *rammer* rent faktisk Daniels kernecase med det samme: **Kia EV3 (5/5, 289.999 kr.) vs. Hyundai Kona Electric (4/5, 254.995 kr. — spar 35.004 kr.)**. Med soltag som 5. kriterium (6C) virker det lige så skarpt (EV3 296.998 kr. vs. Kona 264.990 kr., spar 32.008 kr.).
- **Hvor "afdækkende søgning" falder igennem i praksis:**
  1. **Alle 4/5-kortene og deres flotte `exploratorySavings`-linjer er begravet under "Vis flere"-knappen (plads #35–#40):** Brugeren skal scrolle forbi **34 fuldmatch-biler** (inkl. luksusbiler til 500.000–700.000 kr.!) og trykke *"Vis flere"* før en eneste 4/5-bil viser sig i listen!
  2. **Renault Megane E-Tech (900 kg træk = `near_miss`, -30.009 kr.)** bliver skjult bag Kona (750 kg, -35.004 kr.), selvom Megane kun mangler 100 kg — og endda er borte fra både topbanner, første side og Pareto-grafen!
  3. **10 %-grænsen i krone-perspektiv:** På en bil til 300.000 kr. er 10 % = **30.000 kr.** Hvis en 4/5-bil sparer **20.000–25.000 kr.** (Daniels bogstavelige eksempel: *"20.000 kr. billigere"* = 6,7 % af 300.000 kr.), bliver den **filtreret helt væk** af standardgrænsen på 10 %!

---

### Persona 7 — Benzin/Hybrid-skeptikeren (vil IKKE have elbil endnu)
**Søgeprofil:** `Benzin eller Hybrid (Krav)`, `Stationcar (Krav)`, `min. 500 L bagagerum`, `automatgear`, `ratvarme`, `åbent soltag`.

#### Resultater
- **Ny bil (`mode=new`) — kun 4 biler i hele kataloget matcher!**
  1. **Toyota Corolla Touring Sports 2.0 Hybrid 196 Style** — **429.980 kr.** (basis 409.990 + soltag 19.990) | 6/6
  2. **Škoda Octavia Combi 1.5 eTSI 150 Selection DSG** — **445.995 kr.** (basis 424.995 + soltag 21.000) | 6/6
  3. **Toyota Corolla Touring Sports 1.8 Hybrid 140 Active** — **354.990 kr.** | 5/6 (mangler soltag)
  4. **Audi A5 Avant 2.0 TFSI S line** — **651.990 kr.** | 4/6 (`near: 1`, 476 L bagagerum + kun fast glastag)
  - **Smart Kompromis (ny bil):** **Toyota Corolla 1.8 Hybrid Active (354.990 kr., 5/6) — spar 74.990 kr. (-17 %)** ved at gå ét udstyrstrin ned på *samme model* og droppe åbent soltag!
- **Standard (`mode=both`) — kun 6 biler i alt (alle vises som brugt!):**
  - #1 **Ford Focus Stationcar 1.0 EcoBoost Hybrid ST-Line** (2024, used, **234.000 kr.** inkl. +15.000 kr. nypris-soltag!) | 6/6
  - #2 **Škoda Octavia Combi** (used, **316.000 kr.** inkl. +21.000 kr. nypris-soltag!) | 6/6
  - #3 **Toyota Corolla 2.0 Hybrid Style** (used, **317.990 kr.** inkl. +19.990 kr. nypris-soltag!) | 6/6
  - #4 **Hyundai i30 Stationcar 1.5 T-GDi Advanced DCT** (2024, used, **199.000 kr.**) | 5/6 (mangler soltag)
  - **Smart Kompromis (`both`):** **Hyundai i30 Stationcar (199.000 kr., 5/6) — spar 35.000 kr. (-15 %)** mod Ford Focus Stationcar!

#### Kritisk vurdering af Persona 7
- **Hvad der giver "wow!":**
  - **Samme-model trim step-down på Toyota Corolla (ny bil):** At se, at man sparer hele **74.990 kr. (-17 %)** ved at vælge **Corolla 1.8 Active** fremfor **Corolla 2.0 Style + soltag** er et af de mest overbevisende og håndgribelige resultater i hele testen!
  - I `both`-mode er **Ford Focus Stationcar vs. Hyundai i30 Stationcar (-35.000 kr.)** også et super genkendeligt dansk valg.
- **Hvor appen er mærkbart svagere uden for elbiler:**
  1. **Tyndt udvalg for nye benzin-/hybrid-stationcars (kun 4 varianter!):** En dansk familie der fravælger elbil og søger ny stationcar savner straks **VW Golf Variant**, **Kia Ceed SW (benzin)**, **Škoda Superb Combi**, **Peugeot 308 SW (benzin/hybrid)**, **Suzuki Swace** og **Hyundai i30 (ny)** — de findes enten slet ikke i kataloget eller kun som brugt/PHEV.
  2. **UX-fælde i søgefeltet:** Skriver en skeptiker `"ikke elbil"` i søgefeltet, foreslår appen `Drivmiddel` — men klikker man på det, tilføjer den `defaultValue: ['el']` (**Elbil**!), altså det *modsatte* af brugerens intention!
  3. **Samme nypris-tilvalgs-fejl på brugt stationcar:** Brugt Ford Focus (2024) får lagt +15.000 kr. til soltag oveni brugtprisen; brugt Octavia Combi får +21.000 kr. oveni!

---

## Ekstra fund på tværs af hele appen (presets & systematik)

1. **3 ud af 4 indbyggede presets viser 0 Smarte Kompromiser som standard!**
   - `Familie-elbil` (`mode=new`): **1 kompromis** — foreslår **Tesla Model 3 sedan** (-13 %, 44.990 kr.) til et *barnevogns-preset* fordi `bodyType` ikke er sat (sedan-bagagerumsåbning er notorisk upraktisk til dansk barnevogn, selv med 594 L totalvolumen!).
   - `Langdistance-pendler` (`mode=both`): **0 kompromiser!**
   - `Rummelig familiebil med træk` (`mode=both`): **0 kompromiser!**
   - `Kompakt bybil på budget` (`mode=both`): **0 kompromiser** ved `maxDrop=1`!
   - Når selve appens *flagskibs-presets* på forsiden ikke engang udløser signatur-featuren *"Kloge kompromiser"*, taber man straks "wow"-effekten hos nye brugere.

2. **Pakke-dobbeltfakturering er systematisk i kataloget:**
   - Automatisk scanning på tværs af alle 108 biler fandt **35 potentielle dobbeltfakturerings-grupper** (hvor flere tilvalg på samme bil har samme pakkepris men let forskellig `noteDa`). Konkrete verificerede fejl: **Škoda Elroq 85** (+29.990 kr. i stedet for +14.995 kr. for Advanced-pakke), **Škoda Enyaq 85** (+31.990 kr.), **Polestar 4** (+70.000–105.000 kr. for én Plus-pakke på 35.000 kr.), **Cupra Tavascan** (+33.980 kr. for Adrenaline-pakke), **Polestar 2** (+30.000 kr. for Pilot-pakke), **Volvo EX40** (+36.000 kr. for Ultra-trinnet).

3. **Same-car option-drop (`buildSameCarOptionDropAlternatives`) udløstes 0 gange i alle 7 personas:**
   - Årsag: Et enkelt tilvalg (f.eks. soltag til 10.000–16.000 kr.) udgør kun **3–5 %** af en bil på 350.000 kr., så det når næsten aldrig 10 %-grænsen! (Og hvis brugeren sætter grænsen ned til 5 %, bliver det ofte udkonkurreret af en anden bil).

4. **Søge-synonymer med skæve træf:**
   - `"3 børn"` matcher `threeZoneClimate` (3-zonet klima!) som #1 før `isofixCount` og finder slet ikke `seats` (7 sæder) — hvorimod `"tre børn"` rammer `seats` og `isofixCount`.
   - `"økonomisk"` rammer kun `fuelConsumptionKmL` (ekskluderer alle elbiler).
   - `"ikke elbil"` → klik tilføjer `Elbil`!

---

## Prioriteret forbedringsplan (P0 / P1 / P2)

### P0 — Kritiske rettelser (nødvendige for troværdighed og før deling med kolleger)

1. **P0.1 — Indfør eksplicit `packageId` på `FeatureAvailability` (eliminér pakke-dobbeltfakturering)**
   - **Problem:** `matcher.ts` deduplikerer pakker på eksakt strengmatch af `noteDa`, hvilket dobbelt- og tredobbelt-fakturerer f.eks. Škoda Elroq 85 (+14.995 kr. ekstra), Škoda Enyaq 85, Polestar 4 (+35.000–70.000 kr. ekstra!), Polestar 2 og Cupra Tavascan.
   - **Løsning:** Tilføj `packageId?: string` (f.eks. `'advanced-pakke'`, `'plus-pakke'`, `'pilot-pakke'`) på `FeatureAvailability` og deduplikér på `packageId` (med fallback til normaliseret pakkenavn).

2. **P0.2 — Ret `best_match`-sorteringen så `nearMissCount` aldrig skaber >100.000 kr. prisinversioner**
   - **Problem:** `compareBestMatch` sorterer `fulfilledCount DESC -> nearMissCount DESC -> effectivePriceDkk ASC`. Det får en **Polestar 4 til 500.000 kr.** (7/8, `near: 1`) til at slå en **Hyundai Kona til 297.980 kr.** og **Polestar 2 til 247.000 kr.** (7/8, `near: 0`).
   - **Løsning:** Brug en vægtet/begrænset bonus for `near_miss` i stedet for leksikografisk dominans — f.eks. at `near_miss` kun slår en billigere bil inden for et rimeligt prisbånd (f.eks. +10–15 % pris), eller sorter inden for samme `fulfilledCount` efter pris med `near_miss` som tydelig badge og tie-breaker ved pris inden for 15.000–25.000 kr. (samt særbehandling så `sunroofOpenable` `near_miss` på fast glastag ikke vægtes højere end 200.000 kr. i besparelse!).

3. **P0.3 — Løs `marketMode: 'both'` og nypris-tilvalg på brugte biler**
   - **Problem:** (a) Standardtilstanden `both` viser 83 biler til brugtpris og tvinger de 17 nyeste 2025-modeller (Elroq, EV3, Capri, Renault 5 m.fl.) til nypris, så de ser kunstigt 80–115k dyrere ud. (b) I `used`/`both` lægges **100 % fabriks-nypris** på tilvalg oveni brugte biler (86 af 91 brugte biler), f.eks. +20.500 kr. på en brugt Toyota Yaris!
   - **Løsning:**
     - Overvej **`Ny bil` som default** eller vis i `both`-mode **både** ny- og brugt-kort / tydelig separat sektion, og tillad *aldrig* et Smart Kompromis at sammenligne en ny basisbil med en brugt alternativbil uden eksplicit advarsel (eller hold kompromiser inden for samme `priceBasis`).
     - Når `priceBasis === 'used'`, skal tilvalgsprisen afskrives realistisk (f.eks. `~35–40 %` af `optionPriceDkk` med klar tekst: *"Estimeret brugt-merpris for udstyr (+X kr.) — afhænger af udbud på Bilbasen"*), og vis årgang som f.eks. `2022–2024 (brugt)` i stedet for `2025 · Let brugt (1–3 år)`.

4. **P0.4 — Gør kompromismotoren "gap-bevidst" for numeriske kernekrav (stop Peugeot E-208 til børnefamilier!)**
   - **Problem:** Når `compromise.ts` deduplikerer på `criteriaDropped` (`['trunkLiters']` eller `['towWeightKg']`), vælger den den absolut billigste bil uanset hvor katastrofalt langt fra kravet den er — derfor vinder **Peugeot E-208 (309 L)** over **Škoda Elroq (470 L)**, og **Hyundai Kona (750 kg)** over **Renault Megane (900 kg)** / **Tesla Model Y (1.600 kg)**.
   - **Løsning:** Ved numeriske kompromiser (`trunkLiters`, `towWeightKg`, `wltpRangeKm`, `seats`, `isofixCount`):
     - Prioritér `near_miss`-kandidater (eller små procentvise afvigelser, f.eks. ≤20–25 % under kravet) **før** ekstreme afvigelser (>35 % under kravet).
     - Vis altid det faktiske tal direkte i kompromis-forklaringen: *"du nøjes med 470 L bagagerum i stedet for 500 L"* i stedet for bare *"du undværer bagagerum"*!
     - Indfør gerne en "fornufts-grænse": foreslå ikke en bil med <60 % af ønsket bagagerum eller <55 % af ønsket trækvægt som et "smart" kompromis på det kriterium.

---

### P1 — Høj-effekt produktforbedringer (fra "god demo" til "must-share værktøj")

5. **P1.1 — Tilføj DKK-tærskel + "Næste trin ned"-sektion så "4 af 5 til 20.000 kr. billigere" ALTID er synlig**
   - **Problem:** (a) 10 %-grænsen er 30.000–40.000 kr. på en typisk dansk bil — så et 20.000 kr. kompromis falder udenfor. (b) Når 25–35 biler rammer 5/5 (Persona 6), bliver alle 4/5-biler begravet på side 2 (#35–#40) og ude af `ParetoValueChart`. (c) I Persona 5 blokeres hele banneret af én billig hatchback (`VW ID.3`), og 3 af 4 presets har 0 kompromiser!
   - **Løsning:**
     - Brug en kombineret tærskel: f.eks. **`≥ 8 % ELLER ≥ 20.000 kr.`** (justerbar), så 20.000 kr. reelle besparelser altid fanges!
     - Sørg for at `ParetoValueChart` **altid** inkluderer de billigste biler fra *hvert* opfyldelseslag (`top`, `top-1`, `top-2`) — ikke kun top 24 af `best_match`!
     - Tilføj en kompakt fane/filter-pill over listen: **"Alle matches (63)" | "Bedste match (34)" | "Billigere kompromiser (5)"**, så en bruger med ét klik ser alle 4/5-bilerne der er billigere end billigste 5/5!
     - Fjern duplikeringen af *"Smart kompromis-tip"* på kort #1–#3 når det blot gentager topbanneret — brug i stedet kort-tippet *kun* til **samme-model trim step-downs** eller **fravalg af tilvalgspakke på netop den bil** (f.eks. *"Uden soltag på denne Kia EV6 sparer du 9.999 kr."*).

6. **P1.2 — Ret 7-sæders bagagerumsdata & opdel `3× ISOFIX` tydeligt**
   - **Problem:** 7-sæders biler blander bagagerum bag 3. række (`ID. Buzz Lang 306 L`, `EV9 333 L`, `E-5008 348 L`) med bag 2. række (`Jogger 565 L`, `Kodiaq 680 L`). Og `isofixCount >= 3` inkluderer bybiler (Peugeot E-208, Renault 5, VW Polo) pga. passagersædet foran.
   - **Løsning:** Standardisér `trunkLiters` til **VDA bag 2. sæderække** (som `types/car.ts` linje 120 faktisk allerede specificerer: *"VDA behind 2nd row"*!) for alle biler, og tilføj evt. en note om volumen bag 3. række. Overvej desuden et særskilt kriterium eller klar note for **"3 autostole på bagsædet / bredt bagsæde"** vs. 3× ISOFIX inkl. forsæde.

7. **P1.3 — Ret "Mest værdi for pengene"-sorteringen**
   - **Problem:** `fulfilledCount / (price / 100k)` favoriserer altid mikrobiler (Aygo X, E-208, Swift) uanset hvor mange kernekrav de dumper.
   - **Løsning:** Brug en konveks score som straffer manglende kriterier hårdere — f.eks. `(fulfilledRatio ^ 2.5) / (price / 100k)` eller filtrér værdi-sorteringen til biler med mindst `topFulfilled - 2` (eller ≥ 75 % af `topFulfilled`).

8. **P1.4 — Gennemgå og kalibrér de 4 indbyggede presets**
   - Test at samtlige 4 presets på forsiden leverer **mindst 1–2 skarpe, troværdige Smarte Kompromiser** på standardindstillinger, og sæt `bodyType: ['suv', 'stationcar', 'mpv']` på *"Familie-elbil"* så en Tesla Model 3 sedan ikke anbefales som barnevogns-kompromis.

---

### P2 — Katalog- og UX-polering (næste niveau)

9. **P2.1 — Udvid benzin/hybrid-stationcar-udvalget (nye biler)**
   - Tilføj 4–6 populære danske ikke-elbiler i stationcar/familie-segmentet: f.eks. **VW Golf Variant 1.5 eTSI**, **Škoda Superb Combi**, **Kia Ceed SW (benzin)**, **Hyundai i30 Stationcar (ny)**, **Peugeot 308 SW Hybrid** og **Toyota Corolla Cross / RAV4 Hybrid**, så benzin/hybrid-skeptikere får et lige så stærkt oplevet udvalg som elbil-købere.

10. **P2.2 — Smarte søge-forbedringer for dansk hverdagssprog**
    - Tilføj `"3 børn"` / `"3 autostole"` som eksplicit synonym på både `seats` og `isofixCount` (og fjern false-positive match på `threeZoneClimate` via tallet `3`).
    - Håndtér negativ/udvælgende søgning i søgefeltet: skriver man `"ikke elbil"` eller `"benzin"` eller `"stationcar"`, bør forslaget pre-udfylde de matchende `enumOptions` (f.eks. `benzin|hybrid|phev|diesel` ved `"ikke elbil"`, `['stationcar']` ved `"stationcar"`), i stedet for altid at indsætte `defaultValue` (`['el']` / `['suv', 'stationcar']`)!
    - Lad `"økonomisk"` matche både `maxPriceDkk`, `monthlyOwnerTaxDkk` og `fuelConsumptionKmL` (med klar note om elbiler).

11. **P2.3 — Tillad kompromiser med "byttehandel" (swap) + vis hvad man FÅR**
    - I `compromise.ts` kan en bil der sparer 20 % og har `topFulfilled - 1` blive ekskluderet ved `maxDrop = 1`, hvis den dropper 2 af `baseMatch`'s kriterier men til gengæld **opfylder 1 kriterium som `baseMatch` manglede**. Ved at understøtte swap-kompromiser (*"Du undværer X og Y, men FÅR Z — og sparer 45.000 kr."*) øges dækningen i komplekse 8-kriteriers søgninger.

---

## Konklusion

**"Find Ronni's næste bil" rammer en ægte nerve:** Danske bilkøbere drukner i trim-navne, uigennemsigtige udstyrspakker og strenge filtre på Bilbasen, der skjuler oplagte alternativer. Kataloget (108 varianter), soltag-vs.-glastag-logikken, tilvalgs-opgørelsen og selve Pareto-tanken er **stærkt produktarbejde**.

Hvis de **4 P0-punkter** (pakke-`packageId`, rimelig `nearMiss`-vægtning, ren `new`/`used`-prissætning med afskrevne brugttilvalg og gap-bevidste kompromiser) samt **P1.1** (20.000 kr.-tærskel + synlig adgang til billigere `N-1`-biler uden at scrolle forbi 34 luksusbiler) implementeres, hopper produktet øjeblikkeligt fra **6,8/10** op i **9/10-klassen** — et værktøj man oprigtigt har lyst til at sende videre til både Ronni og resten af kontoret.
