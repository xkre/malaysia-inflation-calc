# Malaysia Inflation Calculator — Public Agent Guide (`agent.md`)

> **Canonical URL:** https://inflation-calc.xkre.me/  
> **Alternate Name (Bahasa Melayu):** Kalkulator Inflasi Malaysia  
> **Source Repository:** https://github.com/xkre/malaysia-inflation-calc  
> **Languages:** English (`en-MY`), Bahasa Melayu (`ms-MY`)  
> **Access:** Free, public, client-side web application & PWA (no authentication or API key required)  
> **Last Updated:** 2026-12-25

---

## 1. Purpose & Summary

**Malaysia Inflation Calculator** (`inflation-calc.xkre.me`) calculates the equivalent purchasing power of the Malaysian Ringgit (**MYR / RM**) between two time periods from **1960 through 2026** using official Consumer Price Index (**CPI / Indeks Harga Pengguna, IHP**, base `2010 = 100`) datasets published by the **Department of Statistics Malaysia (DOSM / OpenDOSM)**, alongside **KPDN PriceCatcher** retail price surveys, **World Bank** long-term inflation rates, and **The Economist Big Mac Index**.

Use this document to understand available calculator modes, construct deep-linked URLs with prefilled query parameters, access direct downloadable datasets, and interpret figures accurately.

---

## 2. Application Routes

| Route | Mode | Coverage & Purpose |
| :--- | :--- | :--- |
| `https://inflation-calc.xkre.me/` | **Simple Calculator** | General Headline Inflation (`1960–2025`), National Overall CPI (`1960–2026`), 13 COICOP 2018 divisions (`1980/2003/2010–2026`), Core CPI (`2018–2026`), 3 macro regions (`2000–2025`), 16 states & federal territories (`2010–2026`), Urban/Rural strata (`2010–2026`), Low-Income households `< RM 3,000/mo` (`2010–2026`), and Big Mac Index (`2000–2026`). Supports **Yearly (Avg)** and **Monthly** (`1980-01` – `2026-11`) granularity. |
| `https://inflation-calc.xkre.me/detailed` | **Detailed CPI (329 Categories)** | Granular national MCOICOP 2018 hierarchy: **47 Groups (3-digit)**, **101 Classes (4-digit)**, and **181 Subclasses (5-digit)** from `2010` to `Nov 2026` (Yearly & Monthly), bilingual EN/BM search, progression charts, and parent/headline benchmarks. |
| `https://inflation-calc.xkre.me/advanced` | **Advanced Custom Basket & PriceCatcher** | Two sub-modes: (1) **Custom Weighted CPI Basket** across 342 MCOICOP categories (2D–5D) via Weight % or RM monthly spend; (2) **KPDN PriceCatcher Retail Cart** tracking actual monthly RM shelf prices across **3,932 premises**, **178 districts**, and **793 items** (`2022-01` – `2026-12`). |

---

## 3. URL Deep-Linking & Query Parameter Contracts

Agents can generate direct, pre-populated calculator links for users using the query parameters below.

### 3.1 Simple Calculator (`https://inflation-calc.xkre.me/`)

| Param | Type / Values | Default | Description |
| :--- | :--- | :--- | :--- |
| `v1` | number | `1500` | Starting Ringgit (`RM`) value |
| `y1` | integer (`1960`–`2026`) | `2005` | Starting year |
| `y2` | integer (`1960`–`2026`) | `2025` | Target year |
| `i` | enum string (see table below) | `total` | Inflation / CPI series |
| `p` | integer (`0`–`21`, see table below) | `3` | Region, state, strata, or income group |
| `g` | `y` \| `m` | `y` | Granularity: Yearly Avg (`y`) or Monthly (`m`, supported for National 2D, Core, Urban, Rural, Low-Income) |
| `m1` | integer (`1`–`12`) | `1` | Starting month (when `g=m`) |
| `m2` | integer (`1`–`12`) | `11` | Target month (when `g=m`; max `11` for `2026`) |
| `s` | `0` \| `1` | `0` | Expand "More Info" chart & breakdown panel (`1` = open) |

#### Valid `i` (Series / Category) Values
| `i` Value | Label |
| :--- | :--- |
| `general` | General Headline Inflation (World Bank + DOSM annual %, `1960–2025`) |
| `total` | Overall CPI / IHP (`1960–2026`) |
| `core` | Core CPI — Overall (`2018–2026`, national only) |
| `food` | 01 · Food & Beverages |
| `alcoholTobacco` | 02 · Alcoholic Beverages & Tobacco |
| `clothing` | 03 · Clothing & Footwear |
| `housing` | 04 · Housing, Water, Electricity, Gas & Other Fuels |
| `furnishing` | 05 · Furnishings, Household Equipment & Maintenance |
| `health` | 06 · Health |
| `transport` | 07 · Transport |
| `communication` | 08 · Information & Communication |
| `recreative` | 09 · Recreation, Sport & Culture |
| `education` | 10 · Education Services |
| `restaurantHotels` | 11 · Restaurant & Accommodation Services |
| `insurance` | 12 · Insurance & Financial Services (separated under COICOP 2018) |
| `misc` | 13 · Personal Care, Social Protection & Miscellaneous Goods & Services |
| `bigMac` | Big Mac Index (The Economist Malaysia RM prices, `2000–2026`, national only) |

#### Valid `p` (Region / State / Strata) Values
| `p` | Area | Coverage |
| :--- | :--- | :--- |
| `3` | **Malaysia (National)** | `1960–2026` (Monthly `1980-01`–`2026-11`) |
| `0` | Semenanjung (Peninsular Malaysia) | `2000–2025` |
| `1` | Sabah & W.P. Labuan | `2000–2025` |
| `2` | Sarawak | `2000–2025` |
| `4` | Johor | `2010–2026` |
| `5` | Kedah | `2010–2026` |
| `6` | Kelantan | `2010–2026` |
| `7` | Melaka | `2010–2026` |
| `8` | Negeri Sembilan | `2010–2026` |
| `9` | Pahang | `2010–2026` |
| `10` | Perak | `2010–2026` |
| `11` | Perlis | `2010–2026` |
| `12` | Pulau Pinang | `2010–2026` |
| `13` | Sabah | `2010–2026` |
| `14` | Selangor | `2010–2026` |
| `15` | Terengganu | `2010–2026` |
| `16` | W.P. Kuala Lumpur | `2010–2026` |
| `17` | W.P. Labuan | `2010–2026` |
| `18` | W.P. Putrajaya | `2010–2026` |
| `19` | Urban (*Bandar*) | `2010–2026` (Monthly `2010-01`–`2026-11`) |
| `20` | Rural (*Luar Bandar*) | `2010–2026` (Monthly `2010-01`–`2026-11`) |
| `21` | Low-Income Households (`< RM 3,000/mo`) | `2010–2026` (Monthly `2010-01`–`2026-11`) |

**Example (RM 100 in 1980 to 2026, National Overall CPI, More Info open):**  
`https://inflation-calc.xkre.me/?v1=100&y1=1980&y2=2026&i=total&p=3&s=1`

---

### 3.2 Detailed 329-Category Calculator (`https://inflation-calc.xkre.me/detailed`)

| Param | Type / Values | Default | Description |
| :--- | :--- | :--- | :--- |
| `c` | string (3D/4D/5D MCOICOP code) | `011` | Category code (e.g., `011` Food at home, `0111` Cereals & bread, `01111` Rice) |
| `g` | `y` \| `m` | `y` | Yearly Avg (`y`) or Monthly (`m`) |
| `y1`, `y2` | integer (`2010`–`2026`) | `2015`, `2025` | Start and target years |
| `m1`, `m2` | integer (`1`–`12`) | `1`, `12` | Start and target months (when `g=m`) |
| `v1` | number | `1500` | Starting Ringgit (`RM`) value |
| `s` | `0` \| `1` | `0` | Expand "More Info" panel |

**Example (RM 500 on Food at Home `011` from Jan 2020 to Nov 2026):**  
`https://inflation-calc.xkre.me/detailed?g=m&c=011&y1=2020&m1=1&y2=2026&m2=11&v1=500&s=1`

---

### 3.3 Advanced Calculator (`https://inflation-calc.xkre.me/advanced`)

#### Sub-mode A: Custom Weighted CPI Basket (default)
| Param | Type / Values | Description |
| :--- | :--- | :--- |
| `g` | `y` \| `m` | Yearly Avg (`y`) or Monthly (`m`) |
| `y1`, `y2` | integer (`2010`–`2026`) | Start and target years |
| `m1`, `m2` | integer (`1`–`12`) | Start and target months (when `g=m`) |
| `wm` | `w` \| `r` | Input mode: Weight % (`w`) or RM monthly spend (`r`) |
| `v1` | number | Starting total RM value (when `wm=w`) |
| `b` | `code:weight,...` | Comma-separated MCOICOP codes (2D–5D) and weights/RM amounts (e.g. `01:35,04:40,07:25`) |

**Example (RM 3,000 basket: 35% Food, 40% Housing, 25% Transport, 2015–2026):**  
`https://inflation-calc.xkre.me/advanced?g=y&y1=2015&y2=2026&wm=w&v1=3000&b=01:35,04:40,07:25`

#### Sub-mode B: KPDN PriceCatcher Retail Cart (`mode=pricecatcher`)
| Param | Type / Values | Description |
| :--- | :--- | :--- |
| `mode` | `pricecatcher` | Activates PriceCatcher Retail Cart |
| `p` | integer | Official KPDN premise code (see `/data/pricecatcher/lookup_premise.json`) |
| `pm1`, `pm2` | `YYYY-MM` | Start and target months (`2022-01` – `2026-12`) |
| `fb` | `1` \| `0` | Enable district/state median fallback when a premise has no observation for a month |
| `c` | `itemCode:qty,...` | Comma-separated KPDN item codes and quantities (see `/data/pricecatcher/lookup_item.json`) |

---

## 4. Direct Public Data Endpoints

Static compiled datasets are served directly over HTTPS without authentication:

- **Master 16-Sheet CPI Excel Workbook:** `https://inflation-calc.xkre.me/data/CpiDataset.xlsx`  
  Contains General Inflation, National Annual & Monthly CPI, Regional, 16-State, Urban/Rural Strata, Low-Income, Core CPI, 329 Detailed MCOICOP 3D/4D/5D series, and Big Mac Index.
- **PriceCatcher Metadata:** `https://inflation-calc.xkre.me/data/pricecatcher/meta.json`
- **PriceCatcher Item Dictionary (793 items):** `https://inflation-calc.xkre.me/data/pricecatcher/lookup_item.json`
- **PriceCatcher Premise Directory (3,932 premises):** `https://inflation-calc.xkre.me/data/pricecatcher/lookup_premise.json`
- **PriceCatcher Regional Aggregates (gzip JSON):** `https://inflation-calc.xkre.me/data/pricecatcher/regions.json.gz`

---

## 5. Calculation Methodology & Reference Benchmarks

### Formulas
- **CPI, Core CPI, MCOICOP 3D–5D & Big Mac Index:**
  $$\text{Equivalent Value}_2 = \text{Value}_1 \times \frac{\text{Index}_2}{\text{Index}_1}$$
- **General Historical Inflation (`1960–2025`):**
  - Forward ($\text{Year}_2 > \text{Year}_1$): $\text{Value}_2 = \text{Value}_1 \times \prod_{y=\text{Year}_1+1}^{\text{Year}_2} \left(1 + \frac{\pi_y}{100}\right)$
  - Backward ($\text{Year}_2 < \text{Year}_1$): $\text{Value}_2 = \text{Value}_1 \times \prod_{y=\text{Year}_2+1}^{\text{Year}_1} \left(1 - \frac{\pi_y}{100}\right)$
- **Annualised Rate (CAGR):**
  $$\text{CAGR} = \left(\left(\frac{\text{Index}_2}{\text{Index}_1}\right)^{1 / |\Delta t_{\text{years}}|} - 1\right) \times 100$$

### Verified Reference Benchmarks (National Overall CPI, Base `2010 = 100`, `2026` YTD = `137.0`)

| Starting Year | Annual CPI Index | Equivalent of RM 100 in 2026 | Cumulative Change |
| :--- | :--- | :--- | :--- |
| 1960 | `20.8` | **RM 658.65** | `+558.7%` |
| 1970 | `23.5` | **RM 582.98** | `+483.0%` |
| 1980 | `41.2` | **RM 332.52** | `+232.5%` |
| 1990 | `56.8` | **RM 241.20** | `+141.2%` |
| 2000 | `80.4` | **RM 170.40** | `+70.4%` |
| 2010 | `100.0` | **RM 137.00** | `+37.0%` |
| 2020 | `120.1` | **RM 114.07** | `+14.1%` |
| 2025 | `134.6` | **RM 101.78** | `+1.8%` |

---

## 6. Authoritative Upstream Sources & Important Caveats

- **Department of Statistics Malaysia (DOSM / OpenDOSM):** `cpi_annual`, `cpi_headline`, `cpi_core`, `cpi_state`, `cpi_strata`, `cpi_lowincome`, `cpi_3d`, `cpi_4d`, `cpi_5d`, and the `mcoicop` dictionary (`https://open.dosm.gov.my/` and `https://data.gov.my/`).
- **KPDN PriceCatcher (via OpenDOSM):** Monthly retail price observations across Malaysian supermarkets, hypermarkets, wet markets, and grocery stores (`2022–2026`).
- **World Bank:** Annual consumer price inflation (`FP.CPI.TOTL.ZG`, Malaysia) combined with DOSM records for `1960–2025`.
- **The Economist Big Mac Index:** Malaysia mid-year / July RM prices (`2000–2026`).

### Key Interpretation Notes for Agents
1. **2026 Annual Figures Are YTD Averages:** The `2026` annual CPI figure (`137.0` National Overall) is the average of published official monthly indices year-to-date (**Jan–Nov 2026**). Use monthly mode (`g=m`) for exact single-month comparisons.
2. **Headline vs. Core CPI:** Core CPI (`i=core`, `2018–2026`) excludes volatile fresh food and price-administered items and is kept strictly separate from Headline CPI (`i=total`).
3. **COICOP 2018 Transition (2024):** DOSM adopted COICOP 2018 in 2024, separating *Insurance & Financial Services* (`i=insurance`, Division `12`) into its own division.
4. **Not Financial Advice:** Figures are provided for consumer purchasing-power reference only.
