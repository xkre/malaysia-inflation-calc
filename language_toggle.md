# Plan: Bilingual Language Toggle (English `EN` / Bahasa Melayu `BM`)

> **Status:** Implemented  
> **Target App:** Malaysia Inflation Calculator (`malaysia-inflation-calc`)  
> **Scope:** Full UI localization across Simple (`/`), Detailed (`/detailed`), and Advanced (`/advanced` — Custom CPI Basket & KPDN PriceCatcher Cart), plus SEO metadata, FAQ, charts, status notifications, and exports (PNG receipt & CSV).

---

## 1. Goals & Design Principles

1. **Match the Dark / Light Mode Toggle Pattern:**
   - Place a compact segmented `EN | BM` button group in [`MainHeader.vue`](file:///d:/sources/malaysia-inflation-calc/src/components/MainHeader.vue) immediately next to the existing Light / Dark mode toggle, sharing the exact same Tailwind border, active blue tint, hover, dark-mode, and accessibility (`role="group"`, `aria-pressed`, `aria-label`, `title`) conventions.
   - Mirror [`src/state/themeState.ts`](file:///d:/sources/malaysia-inflation-calc/src/state/themeState.ts) with a new `src/state/localeState.ts` (`localStorage` persistence + browser language fallback + `index.html` pre-mount script to set `<html lang="...">` immediately).
2. **Zero New Runtime Dependencies & Preserved Code Splitting:**
   - Keep the PWA bundle lean (only `vue` and `vue-router` at runtime) by using a small, strictly typed TypeScript i18n module (`src/i18n/`) instead of pulling in `vue-i18n`.
   - Split translation dictionaries by route (`common` + `simple` in the base chunk; `detailed` lazy-loaded inside `/detailed`; `advanced` lazy-loaded inside `/advanced`) so Simple (`/`) loads zero Detailed/Advanced strings.
3. **100% App Coverage with Official Malaysian Terminology:**
   - Translate every visible label, heading, placeholder, tooltip, `aria-label`, chart readout, empty/error state, FAQ, data-source citation, preset, toast message, and generated export (PNG receipt / CSV).
   - Use standard Malaysian *Bahasa Melayu baku* aligned with **DOSM / Jabatan Perangkaan Malaysia** official terminology (*Indeks Harga Pengguna (IHP)*, *Bahagian / Kumpulan / Kelas / Subkelas*, *mata peratus (mp)*, DBP/DOSM month abbreviations `Mac`, `Mei`, `Ogo`, `Okt`, `Dis`).
   - Leverage the official DOSM bilingual names (`descEn` / `descBm`) **already bundled** in [`mcoicopTree.json`](file:///d:/sources/malaysia-inflation-calc/src/assets/data/detailed/mcoicopTree.json) for all 13 Divisions and 329 3D/4D/5D categories.
4. **URL & Analytics Stability:**
   - Store locale preference in `localStorage` (`locale`), not in calculator query parameters (`?y1=...`), so existing shareable URLs and QR codes remain compact and backwards-compatible.
   - Keep Matomo event category/action/name identifiers in English so historical analytics do not fragment across languages, and add a new `trackEvent('Locale', 'Switch Language', nextLocale)` event mirroring `trackEvent('Theme', 'Switch Theme', mode)`.

---

## 2. UI / UX Specification: Header Language Toggle

### Placement & Layout (`src/components/MainHeader.vue`)
In the top-right header action bar, sit the `EN | BM` toggle between the GitHub icon and the Light / Dark mode toggle:

```text
[ Logo ]                         [ GitHub ]   [ EN | BM ]   [ ☀ | ☾ ]
```

- Container spacing: `flex items-center space-x-2.5 sm:space-x-4` (compact gap on narrow 320px–375px mobile viewports so all controls fit cleanly on one row without wrapping).
- Both buttons use identical segmented-control classes to the theme toggle:
  - Wrapper: `<div class="flex" role="group" :aria-label="t('header.languageGroup')">`
  - Left button (`EN`): `border py-1 px-2.5 text-xs font-semibold leading-5 rounded-l-md transition-colors` (`h-[30px]` visual alignment with the 20px icon + `py-1` theme buttons).
  - Right button (`BM`): `border py-1 px-2.5 text-xs font-semibold leading-5 rounded-r-md -ml-px transition-colors`.
  - Active state: `z-10 border-blue-500 bg-blue-50 text-blue-500 dark:border-blue-400 dark:bg-blue-900/40 dark:text-blue-300`.
  - Inactive state: `border-gray-300 text-gray-600 hover:border-blue-500 hover:bg-blue-50 dark:border-gray-700 dark:text-gray-400 dark:hover:border-blue-400 dark:hover:bg-blue-900/30 dark:hover:text-blue-300`.
  - Accessibility: `:aria-pressed="locale === 'en'"` / `:aria-pressed="locale === 'ms'"`, `title="English"` / `title="Bahasa Melayu"`, `aria-label="English"` / `aria-label="Bahasa Melayu"`.

---

## 3. State, Persistence & Document Metadata (`localeState.ts`)

### 3.1 `src/state/localeState.ts` (Mirroring `src/state/themeState.ts`)
- **Type:** `export type Locale = 'en' | 'ms'` (ISO 639-1 `'ms'` aligns with HTML `lang="ms"`, `Intl` `'ms-MY'`, OpenGraph `'ms_MY'`, and browser `navigator.language`; toggle UI renders `EN` and `BM`).
- **Storage Key:** `const STORAGE_KEY = 'locale'`
- **Resolution Precedence:**
  1. `localStorage.getItem('locale')` if `'en'` or `'ms'`.
  2. Browser preference fallback: `navigator.language?.toLowerCase().startsWith('ms') ? 'ms' : 'en'`.
  3. Default fallback: `'en'`.
- **DOM Side Effect (`applyLocaleToDom`):**
  - Sets `document.documentElement.lang = mode` (`'en'` or `'ms'`).
- **Pre-Mount Initialization:**
  - Call `initLocale()` in [`src/main.ts`](file:///d:/sources/malaysia-inflation-calc/src/main.ts) right next to `initTheme()`.
  - Add a tiny inline IIFE in [`index.html`](file:///d:/sources/malaysia-inflation-calc/index.html) right beside the existing theme script to set `<html lang="ms">` before first paint when stored/detected.

### 3.2 Dynamic Document & Meta Tag Updates (`src/router.ts`)
- Refactor the `router.afterEach` metadata logic into a shared helper `applyRouteSeoMeta(routeName, currentLocale)` that updates:
  - `document.title`
  - `meta[name="description"]`, `meta[itemprop="description"]`
  - `meta[itemprop="name"]`
  - `meta[property="og:title"]`, `meta[property="og:description"]`, `meta[property="og:locale"]` (`en_MY` ↔ `ms_MY`), `meta[property="og:site_name"]`
  - `meta[name="twitter:title"]`, `meta[name="twitter:description"]`
- Invoke `applyRouteSeoMeta` on both `router.afterEach` and `watch(locale, ...)` so switching between `EN` and `BM` immediately updates the browser tab title and metadata.
- **Node / Build-Time Safety ([`src/seo/routeSeoContent.ts`](file:///d:/sources/malaysia-inflation-calc/src/seo/routeSeoContent.ts)):** Because [`vite.config.ts`](file:///d:/sources/malaysia-inflation-calc/vite.config.ts) imports `routeSeoContent.ts` directly in Node at build time, `routeSeoContent.ts` must remain **pure data and pure functions** (`ROUTE_SEO_BY_LOCALE` + `getRouteSeoConfig(routeName, locale = 'en')`) with **zero imports** of `localeState.ts`, Vue reactivity, or `window`/`document`. Keep `ROUTE_SEO` exported as an alias for `ROUTE_SEO_BY_LOCALE.en` so the Vite plugin continues to work unchanged.
- **Static Build-Time Assets Intentionally Kept in English:** The following build-time artifacts are generated before client hydration and remain English-only:
  - Static prerendered SEO fallback body and `<noscript>` warning (`Please enable JavaScript to use the interactive inflation calculator controls and charts.`) in [`vite.config.ts`](file:///d:/sources/malaysia-inflation-calc/vite.config.ts) (preserving the existing BM FAQ and `alternateName: 'Kalkulator Inflasi Malaysia'` in JSON-LD).
  - Static `manifest.webmanifest` `name` and `description` in [`vite.config.ts`](file:///d:/sources/malaysia-inflation-calc/vite.config.ts).
  - Initial `<title>` / `<meta>` defaults in [`index.html`](file:///d:/sources/malaysia-inflation-calc/index.html) (immediately updated on mount and on toggle via `applyRouteSeoMeta`).

---

## 4. Typed i18n Architecture (`src/i18n/`)

### 4.1 Directory Structure
```text
src/
├── state/
│   └── localeState.ts         # Reactive `locale` ref, `setLocale()`, `initLocale()`
└── i18n/
    ├── index.ts               # Generic typed `createTranslator()`, `useI18n()`, date/month/bilingual helpers
    ├── common.ts              # Header, SectionTabs, ReloadPrompt, AboutFaq, DataSource, Months, Spans, Chart
    ├── simple.ts              # Simple Calculator, 17 InflationTypes, 22 MalaysiaParts, CpiInfo, InflationInfo
    ├── detailed.ts            # Lazy chunk: McoicopPicker, DetailedCalculator, DetailedCpiInfo
    └── advanced.ts            # Lazy chunk: AdvancedCalculatorView, CustomBasket, SaveShareBar, PriceCatcher, Exports
```

### 4.2 Compile-Time Safety & Interpolation
Each dictionary module defines `const en = { ... } as const` and enforces `const ms: Record<keyof typeof en, string> = { ... }`.
- If any key is added to `en` without a matching `ms` translation (or has a typo), `vue-tsc --noEmit` fails immediately.
- Interpolation helper supports `{param}` placeholders, e.g.:
  ```ts
  t('simple.dataAvailableRange', { min: 2010, max: 2026 })
  // EN: "Data available for selected region/group: 2010 - 2026"
  // BM: "Data tersedia bagi wilayah/kumpulan dipilih: 2010 - 2026"
  ```
- Pluralization helper handles EN singular/plural (`year`/`years`, `month`/`months`, `item`/`items`, `result`/`results`, `match`/`matches`, `basket`/`baskets`), while BM naturally uses invariant nouns (`tahun`, `bulan`, `item`, `keputusan`, `padanan`, `bakul`).

### 4.3 Shared Localization Helpers (`src/i18n/index.ts`)
| Helper | EN Behaviour | BM (`ms`) Behaviour |
| :--- | :--- | :--- |
| `getMonthNames(loc)` | `['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']` | `['Jan','Feb','Mac','Apr','Mei','Jun','Jul','Ogo','Sep','Okt','Nov','Dis']` |
| `formatPeriodShort(year, month, loc)` | `Oct 2026` | `Okt 2026` |
| `formatTickMonth(year, month, loc)` | `Oct '26` | `Okt '26` |
| `formatShortDate(iso, loc)` | `toLocaleDateString('en-MY', ...)` → `17 Dec 2026` | `toLocaleDateString('ms-MY', ...)` → `17 Dis 2026` |
| `pickCategoryText(node, loc)` | `{ primary: node.descEn, secondary: distinct ? node.descBm : '' }` | `{ primary: node.descBm, secondary: distinct ? node.descEn : '' }` |
| `formatSpan(years, months, loc)` | `Same month`, `5 mos`, `1 yr`, `2y 4m`, `10 yrs` | `Bulan sama`, `5 bln`, `1 thn`, `2t 4b`, `10 thn` |
| `formatSignedPp(val, loc)` | `+1.4 pp` | `+1.4 mp` |

---

## 5. Bilingual Data & Service Integration Notes

1. **MCOICOP 2018 Hierarchy (`mcoicopTree.json` — 13 Divisions + 329 3D/4D/5D Nodes):**
   - Already contains official DOSM `descEn` and `descBm`.
   - Switching to `BM` swaps primary/secondary display across [`McoicopPicker.vue`](file:///d:/sources/malaysia-inflation-calc/src/components/Detailed/McoicopPicker.vue), [`DetailedCalculator.vue`](file:///d:/sources/malaysia-inflation-calc/src/components/Detailed/DetailedCalculator.vue), [`DetailedCpiInfo.vue`](file:///d:/sources/malaysia-inflation-calc/src/components/Info/DetailedCpiInfo.vue), [`BasketCategoryAdder.vue`](file:///d:/sources/malaysia-inflation-calc/src/components/Advanced/BasketCategoryAdder.vue), [`CustomBasketCalculator.vue`](file:///d:/sources/malaysia-inflation-calc/src/components/Advanced/CustomBasketCalculator.vue), [`BasketBreakdownTable.vue`](file:///d:/sources/malaysia-inflation-calc/src/components/Advanced/BasketBreakdownTable.vue), [`BasketProgressionChart.vue`](file:///d:/sources/malaysia-inflation-calc/src/components/Advanced/BasketProgressionChart.vue), and PNG receipts.
   - Bilingual search continues to match **code + English + BM** in both locales; ranking prioritizes startsWith/includes in the active locale first.
2. **Static Constants & Reactive Label Lookup:**
   - Module-scope constants that currently freeze English strings at import time **must** be replaced with translation keys or reactive locale-aware getters so toggling `EN ↔ BM` updates all dropdowns, badges, pills, and tooltips immediately without a page reload:
     - `SIMPLE_MONTH_NAMES` ([`inflationService.ts`](file:///d:/sources/malaysia-inflation-calc/src/services/inflationService.ts))
     - `MONTH_NAMES`, `LEVEL_LABELS`, `LEVEL_LONG_LABELS` ([`detailedInflationService.ts`](file:///d:/sources/malaysia-inflation-calc/src/services/detailedInflationService.ts))
     - `ADVANCED_LEVEL_LABELS`, `BASKET_PRESETS` ([`advancedBasketService.ts`](file:///d:/sources/malaysia-inflation-calc/src/services/advancedBasketService.ts))
     - `PRICE_CATCHER_PRESETS` ([`priceCatcherService.ts`](file:///d:/sources/malaysia-inflation-calc/src/services/priceCatcherService.ts))
3. **Reactive Chart Labels & Month Formatting:**
   - [`getMonthlyCPISeries`](file:///d:/sources/malaysia-inflation-calc/src/services/inflationService.ts), [`getDetailedMonthlySeries`](file:///d:/sources/malaysia-inflation-calc/src/services/detailedInflationService.ts), [`calculateBasketResult`](file:///d:/sources/malaysia-inflation-calc/src/services/advancedBasketService.ts), and [`calculatePriceCatcherCart`](file:///d:/sources/malaysia-inflation-calc/src/services/priceCatcherService.ts) currently bake English month names into `point.label` and `point.tickLabel`.
   - Pass `locale.value` (or read reactive `locale.value` inside the helper) so Vue `computed` properties automatically re-render chart X-axis ticks and hover readouts (`May '24` ↔ `Mei '24`, `Oct 2026` ↔ `Okt 2026`) when toggling languages.
4. **Typed Error Codes in Services:**
   - Replace raw English throw/error strings across **all** throw sites in [`inflationService.ts`](file:///d:/sources/malaysia-inflation-calc/src/services/inflationService.ts) (`'No Data'`, `'No data'`, `'Error'`, `'Error: Malaysia Part selection'`) in lockstep with the `catch` handler in [`Calculator.vue`](file:///d:/sources/malaysia-inflation-calc/src/components/Calculator.vue), as well as load/parse error strings in [`priceCatcherService.ts`](file:///d:/sources/malaysia-inflation-calc/src/services/priceCatcherService.ts) and [`basketPersistenceService.ts`](file:///d:/sources/malaysia-inflation-calc/src/services/basketPersistenceService.ts), with typed error keys (`'no-data'`, `'load-error'`, `'invalid-part'`, `'lookup-load-failed'`, `'gzip-unsupported'`, `'shard-load-failed'`, `'unrecognized-format'`, `'no-valid-baskets'`, `'invalid-json'`) translated at render time.
5. **KPDN PriceCatcher Raw Catalog Data:**
   - Premise names (`p.n`), addresses (`p.a`), districts (`p.d`), states (`p.s`), item names (`item.n`), and units (`item.u`) come from official KPDN OpenDOSM records (already in BM/proper nouns) and remain unchanged.
   - Internal `regionLabel` (`'West MY' | 'East MY'`) will be stored as `'west' | 'east'` (or mapped at render time): `West MY` ↔ `Semenanjung`, `East MY` ↔ `Sabah & Sarawak`.
   - The 12 KPDN premise types (`p.t`) and 8 item groups (`item.g`) keep their raw KPDN strings as `<option :value>` / filter keys (so URL/state logic is untouched); display labels can remain official KPDN names (already BM) with optional EN display mapping if desired later.
6. **Exports & Saved Basket Names (`basketPersistenceService.ts`):**
   - Pass active `locale` to `generateCpiReceiptPng`, `generatePriceCatcherReceiptPng`, `buildCpiBreakdownCsv`, `buildPriceCatcherCsv`, and `suggestDefaultBasketName` so exported PNG receipts, CSV headers, and newly suggested basket names match the active language.
   - Note: Once saved to `localStorage`, user basket names (including default names like `My CPI Basket (2026-12-18)` or `Bakul IHP Saya (2026-12-18)`) are stored as plain user text and intentionally remain in the language they were created in when toggling locales later.

---

## 6. Complete App Translation Inventory (EN ↔ BM)

### 6.1 Global Shell, Header, Navigation & PWA Prompt

#### [`src/components/MainHeader.vue`](file:///d:/sources/malaysia-inflation-calc/src/components/MainHeader.vue)
| Key / Context | English (`en`) | Bahasa Melayu (`ms`) |
| :--- | :--- | :--- |
| Logo `alt` | Malaysia Inflation Calculator | Kalkulator Inflasi Malaysia |
| GitHub `aria-label` | GitHub repository | Repositori GitHub |
| Language group `aria-label` | Language | Bahasa |
| Language EN button (`text` / `title`) | `EN` / English | `EN` / Bahasa Inggeris |
| Language BM button (`text` / `title`) | `BM` / Bahasa Melayu | `BM` / Bahasa Melayu |
| Theme group `aria-label` | Color theme | Tema warna |
| Light mode (`aria-label` / `title`) | Light mode | Mod cerah |
| Dark mode (`aria-label` / `title`) | Dark mode | Mod gelap |

#### [`src/components/SectionTabs.vue`](file:///d:/sources/malaysia-inflation-calc/src/components/SectionTabs.vue)
| Key / Context | English (`en`) | Bahasa Melayu (`ms`) |
| :--- | :--- | :--- |
| Nav `aria-label` | Calculator sections | Bahagian kalkulator |
| Tab 1 (`/`) | Simple | Ringkas |
| Tab 2 (`/detailed`) | Detailed | Terperinci |
| Tab 3 (`/advanced`) | Advanced | Lanjutan |

#### [`src/components/ReloadPrompt.vue`](file:///d:/sources/malaysia-inflation-calc/src/components/ReloadPrompt.vue)
| Key / Context | English (`en`) | Bahasa Melayu (`ms`) |
| :--- | :--- | :--- |
| Alert message | New version available. Reload to get the latest data and updates. | Versi baharu tersedia. Muat semula untuk mendapatkan data terkini. |
| Primary button | Reload | Muat Semula |
| Secondary button | Dismiss | Tutup |

#### [`src/components/DetailedInfo.vue`](file:///d:/sources/malaysia-inflation-calc/src/components/DetailedInfo.vue)
| Key / Context | English (`en`) | Bahasa Melayu (`ms`) |
| :--- | :--- | :--- |
| Toggle collapsed | More Info | Maklumat Lanjut |
| Toggle expanded | Hide Info | Tutup Maklumat |

#### Shared Month Abbreviations & Time Units
| Context | English (`en`) | Bahasa Melayu (`ms`) |
| :--- | :--- | :--- |
| Months (1–12) | `Jan`, `Feb`, `Mar`, `Apr`, `May`, `Jun`, `Jul`, `Aug`, `Sep`, `Oct`, `Nov`, `Dec` | `Jan`, `Feb`, `Mac`, `Apr`, `Mei`, `Jun`, `Jul`, `Ogo`, `Sep`, `Okt`, `Nov`, `Dis` |
| YTD inline badge | `(Jan–{month} YTD)` | `(Jan–{month} YTD)` |
| YTD avg subtext (Simple) | `Jan–{month} avg` | `Purata Jan–{month}` |
| YTD avg subtext (Detailed) | `Jan–{month} YTD avg` | `Purata YTD Jan–{month}` |
| Per-year suffix | `/ yr` | `/ thn` |
| Same year / Same month | `Same year` / `Same month` | `Tahun sama` / `Bulan sama` |
| Short spans | `{n} yr` / `{n} yrs`, `{n} mo` / `{n} mos`, `{y}y {m}m` | `{n} thn`, `{n} bln`, `{y}t {m}b` |
| Full spans | `{n} year` / `{n} years`, `{n} month` / `{n} months` | `{n} tahun`, `{n} bulan` |
| Percentage points unit | `pp` | `mp` |

---

### 6.2 Route Headings, SEO Metadata, Feature Highlights & FAQs

#### [`src/seo/routeSeoContent.ts`](file:///d:/sources/malaysia-inflation-calc/src/seo/routeSeoContent.ts) & [`src/components/AboutFaq.vue`](file:///d:/sources/malaysia-inflation-calc/src/components/AboutFaq.vue)

##### Route 1: Simple (`/`)
| Field | English (`en`) | Bahasa Melayu (`ms`) |
| :--- | :--- | :--- |
| `title` | Malaysia Inflation Calculator (1960–2026) \| MYR CPI & Purchasing Power | Kalkulator Inflasi Malaysia (1960–2026) \| IHP MYR & Kuasa Beli |
| `description` | Calculate the equivalent purchasing power of the Malaysian Ringgit (MYR) from 1960 to 2026 using official DOSM Consumer Price Index (CPI / IHP) data by division, state, urban/rural strata, low-income group, Core CPI, and Big Mac Index. | Kira nilai kuasa beli setara Ringgit Malaysia (MYR) dari 1960 hingga 2026 menggunakan data rasmi Indeks Harga Pengguna (IHP / CPI) DOSM mengikut bahagian, negeri, strata bandar/luar bandar, golongan berpendapatan rendah, IHP Teras, dan Indeks Big Mac. |
| `h1` | Malaysia Inflation Calculator | Kalkulator Inflasi Malaysia |
| `intro` | Calculate the equivalent purchasing power of the Ringgit (MYR) between two time periods (1960–2026) using official Department of Statistics Malaysia (DOSM) CPI data across national, regional, 16 states, urban/rural strata, low-income households, Core CPI, and the Big Mac Index. | Kira nilai kuasa beli setara Ringgit Malaysia (MYR) antara dua tempoh masa (1960–2026) menggunakan data rasmi IHP Jabatan Perangkaan Malaysia (DOSM) merangkumi peringkat kebangsaan, wilayah, 16 negeri, strata bandar/luar bandar, isi rumah berpendapatan rendah, IHP Teras, dan Indeks Big Mac. |
| `guideHeading` | About & Frequently Asked Questions | Mengenai & Soalan Lazim |
| `guideIntro` | Reference benchmarks and methodology behind Malaysia Ringgit purchasing power and Consumer Price Index (CPI / IHP) calculations. | Penanda aras rujukan dan metodologi di sebalik pengiraan kuasa beli Ringgit Malaysia serta Indeks Harga Pengguna (IHP / CPI). |
| FAQ 1 Q | How is Malaysian inflation calculated? | Bagaimanakah inflasi Malaysia dikira? |
| FAQ 1 A | For Consumer Price Index (CPI / Indeks Harga Pengguna, base 2010 = 100), Core CPI, and Big Mac Index modes, equivalent purchasing power is calculated using the relative index ratio: Equivalent Value = Original Value × (CPI in Target Period / CPI in Starting Period). For General Headline Inflation (1960–2025), annual percentage inflation rates are compounded year by year. | Bagi mod Indeks Harga Pengguna (IHP / CPI, asas 2010 = 100), IHP Teras, dan Indeks Big Mac, kuasa beli setara dikira menggunakan nisbah indeks relatif: Nilai Setara = Nilai Asal × (IHP Tempoh Sasaran / IHP Tempoh Mula). Bagi Inflasi Umum (1960–2025), kadar peratusan inflasi tahunan dikompaun dari tahun ke tahun. |
| FAQ 2 Q | What is the difference between Simple, Detailed (329 categories), and Advanced calculators? | Apakah perbezaan antara kalkulator Ringkas, Terperinci (329 kategori), dan Lanjutan? |
| FAQ 2 A | The Simple calculator covers General Headline Inflation (1960–2025), Headline & Core CPI, 13 COICOP 2018 divisions across Malaysia, 3 macro regions, Urban & Rural strata, Low-Income households (< RM 3,000/month), all 16 states & federal territories, plus The Economist Big Mac Index (2000–2026). The Detailed calculator drills down into all 329 granular MCOICOP 2018 categories (47 groups, 101 classes, and 181 subclasses) with yearly and monthly granularity. The Advanced calculator lets you build custom weighted CPI baskets or track actual KPDN PriceCatcher retail prices by premise and item. | Kalkulator Ringkas merangkumi Inflasi Umum (1960–2025), IHP Keseluruhan & IHP Teras, 13 bahagian COICOP 2018 di seluruh Malaysia, 3 wilayah utama, strata Bandar & Luar Bandar, isi rumah Berpendapatan Rendah (< RM 3,000/bulan), kesemua 16 negeri & wilayah persekutuan, serta Indeks Big Mac The Economist (2000–2026). Kalkulator Terperinci memperincikan kesemua 329 kategori MCOICOP 2018 (47 kumpulan, 101 kelas, dan 181 subkelas) secara tahunan dan bulanan. Kalkulator Lanjutan membolehkan anda membina bakul IHP berwajaran tersuai atau menjejak harga runcit sebenar PriceCatcher KPDN mengikut premis dan barangan. |
| FAQ 3 Q | Why do some states, strata, or categories have different available years? | Mengapakah sesetengah negeri, strata, atau kategori mempunyai julat tahun yang berbeza? |
| FAQ 3 A | Historical coverage follows official Department of Statistics Malaysia (DOSM) releases: National Overall CPI begins in 1960, major expenditure divisions begin in 1980 or 2003, macro regional series start in 2000, 16-state, Urban/Rural strata, Low-Income (< RM 3,000), and 3-digit to 5-digit MCOICOP datasets begin in 2010, and Core CPI begins in 2018. In 2024, DOSM also adopted the COICOP 2018 standard, separating Insurance & Financial Services into its own division. | Liputan sejarah mengikut penerbitan rasmi Jabatan Perangkaan Malaysia (DOSM): IHP Keseluruhan Kebangsaan bermula pada 1960, bahagian perbelanjaan utama bermula pada 1980 atau 2003, siri wilayah makro bermula pada 2000, data 16 negeri, strata Bandar/Luar Bandar, Berpendapatan Rendah (< RM 3,000), serta MCOICOP 3 hingga 5 digit bermula pada 2010, manakala IHP Teras bermula pada 2018. Pada tahun 2024, DOSM turut mengguna pakai piawaian COICOP 2018 yang mengasingkan Insurans & Perkhidmatan Kewangan sebagai bahagian tersendiri. |
| FAQ 4 Q | Where does the data come from and how often is it updated? | Dari manakah sumber data diperoleh dan sekerap manakah ia dikemas kini? |
| FAQ 4 A | Official CPI and PriceCatcher datasets are sourced directly from OpenDOSM and the Department of Statistics Malaysia (Jabatan Perangkaan Malaysia) monthly and annual publications, alongside KPDN retail price surveys. Long-term headline inflation incorporates World Bank records, and Big Mac Index prices come from The Economist's official Malaysia releases. Datasets are updated as new official releases are published. | Set data rasmi IHP dan PriceCatcher diperoleh daripada OpenDOSM serta penerbitan bulanan dan tahunan Jabatan Perangkaan Malaysia (DOSM), di samping tinjauan harga runcit KPDN. Inflasi umum jangka panjang menggabungkan rekod Bank Dunia, manakala harga Indeks Big Mac diperoleh daripada terbitan rasmi Malaysia oleh The Economist. Set data dikemas kini setiap kali penerbitan rasmi baharu dikeluarkan. |
| FAQ 5 Q | Apa itu Kalkulator Inflasi Malaysia dan Indeks Harga Pengguna (IHP)? *(kept as bilingual FAQ in EN mode)* | Apakah itu Kalkulator Inflasi Malaysia dan Indeks Harga Pengguna (IHP)? |
| FAQ 5 A | Kalkulator Inflasi Malaysia ini membantu anda mengira perubahan kuasa beli Ringgit Malaysia (RM / MYR) antara dua tempoh masa berdasarkan data rasmi Indeks Harga Pengguna (IHP / CPI) daripada Jabatan Perangkaan Malaysia (DOSM)... | *(Same BM answer)* |

##### Route 2: Detailed (`/detailed`)
| Field | English (`en`) | Bahasa Melayu (`ms`) |
| :--- | :--- | :--- |
| `title` | Detailed Malaysia CPI Calculator (329 Categories) \| Malaysia Inflation Calculator | Kalkulator IHP Terperinci Malaysia (329 Kategori) \| Kalkulator Inflasi Malaysia |
| `description` | Compare Malaysian Ringgit (MYR) purchasing power across 329 granular MCOICOP 2018 CPI groups, classes, and subclasses (yearly & monthly, 2010–2026) using official DOSM data. | Bandingkan kuasa beli Ringgit Malaysia (MYR) merentasi 329 kumpulan, kelas, dan subkelas IHP MCOICOP 2018 (tahunan & bulanan, 2010–2026) menggunakan data rasmi DOSM. |
| `h1` | Detailed Malaysia CPI Calculator | Kalkulator IHP Terperinci Malaysia |
| `intro` | Compare Malaysian Ringgit (MYR) purchasing power across all 329 granular MCOICOP 2018 categories—47 groups, 101 classes, and 181 subclasses—with yearly averages and monthly DOSM CPI data from 2010 to 2026. | Bandingkan kuasa beli Ringgit Malaysia (MYR) merentasi kesemua 329 kategori terperinci MCOICOP 2018—47 kumpulan, 101 kelas, dan 181 subkelas—dengan purata tahunan dan data IHP bulanan DOSM dari 2010 hingga 2026. |
| `guideHeading` | About the 329-Category MCOICOP CPI Calculator | Mengenai Kalkulator IHP 329 Kategori MCOICOP |
| `guideIntro` | Explore item-level Malaysian inflation trends beyond broad expenditure divisions using official OpenDOSM 3-digit, 4-digit, and 5-digit MCOICOP 2018 datasets. | Terokai trend inflasi Malaysia pada peringkat barangan melangkaui bahagian perbelanjaan umum menggunakan set data rasmi OpenDOSM MCOICOP 2018 3-digit, 4-digit, dan 5-digit. |
| Highlight 1 Title | 3-Tier MCOICOP 2018 Hierarchy | Hierarki 3 Peringkat MCOICOP 2018 |
| Highlight 1 Desc | Browse or search 47 Groups (3-digit), 101 Classes (4-digit), and 181 Subclasses (5-digit) covering specific items from rice, chicken, and electricity to childcare, tuition, and vehicle maintenance. | Layari atau cari 47 Kumpulan (3-digit), 101 Kelas (4-digit), dan 181 Subkelas (5-digit) merangkumi barangan khusus daripada beras, ayam, dan elektrik hinggalah penjagaan kanak-kanak, tuisyen, dan penyelenggaraan kenderaan. |
| Highlight 2 Title | Yearly Average & Exact Monthly Modes | Mod Purata Tahunan & Bulanan Tepat |
| Highlight 2 Desc | Switch between annual CPI averages (2010–2026) and exact month-to-month comparisons (Jan 2010 – Oct 2026) to inspect seasonal price swings and short-term inflation spikes. | Tukar antara purata IHP tahunan (2010–2026) dan perbandingan bulan ke bulan tepat (Jan 2010 – Okt 2026) untuk melihat perubahan harga bermusim dan lonjakan inflasi jangka pendek. |
| Highlight 3 Title | Bilingual EN / BM Search & Benchmarking | Carian Dwibahasa EN / BM & Penanda Aras |
| Highlight 3 Desc | Search any category by code, English name, or Bahasa Melayu name, and compare its cumulative growth and annualised CAGR against its parent category and National Overall CPI. | Cari mana-mana kategori mengikut kod, nama Bahasa Inggeris, atau nama Bahasa Melayu, serta bandingkan pertumbuhan kumulatif dan kadar tahunan (CAGR) dengan kategori induk dan IHP Keseluruhan Kebangsaan. |
| FAQ 1 Q | What are 3-digit, 4-digit, and 5-digit MCOICOP categories? | Apakah kategori MCOICOP 3-digit, 4-digit, dan 5-digit? |
| FAQ 1 A | MCOICOP (Malaysia Classification of Individual Consumption According to Purpose) organizes the national CPI basket into nested tiers: 2-digit Divisions (13 broad categories), 3-digit Groups (47 sub-groups such as Food or Electricity & Gas), 4-digit Classes (101 mid-level categories), and 5-digit Subclasses (181 specific item groups such as Rice, Fresh Meat, or Outpatient Services). | MCOICOP (*Malaysia Classification of Individual Consumption According to Purpose*) menyusun bakul IHP kebangsaan kepada peringkat bertingkat: Bahagian 2-digit (13 kategori umum), Kumpulan 3-digit (47 subkumpulan seperti Makanan atau Elektrik & Gas), Kelas 4-digit (101 kategori pertengahan), dan Subkelas 5-digit (181 kumpulan barangan khusus seperti Bijirin, Daging Segar, atau Perkhidmatan Pesakit Luar). |
| FAQ 2 Q | Why do some MCOICOP subclasses only start after 2010? | Mengapakah sesetengah subkelas MCOICOP hanya bermula selepas 2010? |
| FAQ 2 A | Certain newly introduced or reclassified goods and services—such as specific digital services, streaming, or newly separated COICOP 2018 insurance and financial subcategories—were added by DOSM in later basket updates (for example 2016 or 2024). When a selected period falls outside a category’s published range, the calculator displays its exact valid date range with a one-click adjustment button. | Sesetengah barangan dan perkhidmatan baharu atau yang dikelaskan semula—seperti perkhidmatan digital, penstriman, atau subkategori insurans dan kewangan COICOP 2018 yang baru diasingkan—telah ditambah oleh DOSM dalam kemas kini bakul kemudian (contohnya 2016 atau 2024). Apabila tempoh dipilih berada di luar julat penerbitan kategori tersebut, kalkulator akan memaparkan julat tarikh sah sebenar dengan butang pelarasan satu klik. |
| FAQ 3 Q | How is the 2026 annual CPI figure calculated before the year ends? | Bagaimanakah angka IHP tahunan 2026 dikira sebelum tahun berakhir? |
| FAQ 3 A | For an in-progress calendar year like 2026, the Yearly (Avg) mode averages all published official monthly DOSM indices available year-to-date (Jan–Oct 2026). Switch to Monthly mode to compare exact individual months. | Bagi tahun kalendar yang masih berjalan seperti 2026, mod Tahunan (Purata) mempuratakan semua indeks bulanan rasmi DOSM yang tersedia setakat tahun ini (Jan–Okt 2026). Tukar kepada mod Bulanan untuk membandingkan bulan individu secara tepat. |

##### Route 3: Advanced (`/advanced`)
| Field | English (`en`) | Bahasa Melayu (`ms`) |
| :--- | :--- | :--- |
| `title` | Advanced Custom CPI Basket & PriceCatcher Calculator \| Malaysia Inflation Calculator | Kalkulator Lanjutan Bakul IHP Tersuai & PriceCatcher \| Kalkulator Inflasi Malaysia |
| `description` | Build a custom weighted Malaysian CPI basket across 342 MCOICOP 2018 categories (2D–5D, yearly & monthly) to measure your personal Ringgit inflation rate, or track real KPDN PriceCatcher retail prices (2022–2026). | Bina bakul IHP Malaysia berwajaran tersuai merentasi 342 kategori MCOICOP 2018 (2D–5D, tahunan & bulanan) untuk mengukur kadar inflasi peribadi anda, atau jejak harga runcit sebenar PriceCatcher KPDN (2022–2026). |
| `h1` | Advanced Custom CPI Basket & PriceCatcher | Bakul IHP Tersuai & PriceCatcher Lanjutan |
| `intro` | Build a custom weighted Malaysian CPI basket across 342 MCOICOP 2018 categories (2D–5D) to measure your personal Ringgit inflation rate, or track actual KPDN PriceCatcher retail prices by premise and item (2022–2026). | Bina bakul IHP Malaysia berwajaran tersuai merentasi 342 kategori MCOICOP 2018 (2D–5D) untuk mengukur kadar inflasi Ringgit peribadi anda, atau jejak harga runcit sebenar PriceCatcher KPDN mengikut premis dan barangan (2022–2026). |
| `guideHeading` | About Custom CPI Baskets & KPDN PriceCatcher Cart | Mengenai Bakul IHP Tersuai & Troli PriceCatcher KPDN |
| `guideIntro` | Official headline CPI reflects an average Malaysian household. The Advanced calculator lets you model your own spending mix or compare real retail shelf prices across Malaysia. | IHP keseluruhan rasmi mencerminkan purata isi rumah Malaysia. Kalkulator Lanjutan membolehkan anda memodelkan corak perbelanjaan sendiri atau membandingkan harga runcit sebenar di seluruh Malaysia. |
| Highlight 1 Title | Personal Weighted CPI Basket (342 Categories) | Bakul IHP Berwajaran Peribadi (342 Kategori) |
| Highlight 1 Desc | Combine any 2-digit divisions and 3D–5D MCOICOP categories using either percentage weights or exact RM monthly spend, start from Malaysian household presets, and compare your personal inflation against Headline CPI. | Gabungkan mana-mana bahagian 2-digit dan kategori MCOICOP 3D–5D menggunakan wajaran peratusan atau perbelanjaan bulanan RM sebenar, mulakan daripada pratetap isi rumah Malaysia, dan bandingkan inflasi peribadi anda dengan IHP Keseluruhan. |
| Highlight 2 Title | KPDN PriceCatcher Retail Cart (2022–2026) | Troli Runcit PriceCatcher KPDN (2022–2026) |
| Highlight 2 Desc | Select real surveyed supermarkets, hypermarkets, wet markets, and grocery premises across Malaysian states and districts to track actual monthly RM prices for everyday essentials. | Pilih pasar raya, pasar raya besar, pasar basah, dan premis runcit sebenar yang ditinjau merentasi negeri dan daerah di Malaysia untuk menjejak harga bulanan RM sebenar bagi keperluan harian. |
| Highlight 3 Title | Save, Load & Share Custom Baskets | Simpan, Muat & Kongsi Bakul Tersuai |
| Highlight 3 Desc | Save named baskets locally in your browser or generate a shareable URL and QR code so others can open your exact custom basket or PriceCatcher cart immediately. | Simpan bakul bernama secara tempatan dalam pelayar anda atau jana pautan boleh kongsi dan kod QR supaya orang lain dapat membuka bakul tersuai atau troli PriceCatcher anda serta-merta. |
| FAQ 1 Q | How is a custom weighted CPI basket inflation rate calculated? | Bagaimanakah kadar inflasi bakul IHP berwajaran tersuai dikira? |
| FAQ 1 A | Each item in your basket is weighted by its share of starting-period expenditure (either directly via Weight % or derived from your RM spend inputs). For each category, the calculator scales its allocation by (CPI in Target Period / CPI in Starting Period) and sums the re-priced components to derive your personal equivalent total, cumulative inflation percentage, and annualised CAGR. | Setiap item dalam bakul anda diberi wajaran mengikut bahagian perbelanjaan tempoh mula (sama ada terus melalui Wajaran % atau diterbitkan daripada input perbelanjaan RM anda). Bagi setiap kategori, kalkulator menskalakan peruntukannya dengan (IHP Tempoh Sasaran / IHP Tempoh Mula) dan menjumlahkan komponen yang dinilai semula untuk menghasilkan jumlah setara peribadi, peratusan inflasi kumulatif, dan kadar tahunan (CAGR). |
| FAQ 2 Q | What is KPDN PriceCatcher data and how does it differ from DOSM CPI? | Apakah data PriceCatcher KPDN dan bagaimana ia berbeza daripada IHP DOSM? |
| FAQ 2 A | DOSM CPI measures weighted index changes relative to a 2010 = 100 baseline across the whole economy. PriceCatcher—collected by Malaysia’s Ministry of Domestic Trade and Cost of Living (KPDN) and published on OpenDOSM—records actual ringgit (RM) retail prices of specific packaged and fresh items at individual surveyed stores from 2022 to 2026. | IHP DOSM mengukur perubahan indeks berwajaran berbanding tahun asas 2010 = 100 merentasi seluruh ekonomi. PriceCatcher—dikumpul oleh Kementerian Perdagangan Dalam Negeri dan Kos Sara Hidup (KPDN) dan diterbitkan di OpenDOSM—merekodkan harga runcit sebenar dalam ringgit (RM) bagi barangan berbungkus, segar, dan makanan siap masak khusus di premis tinjauan individu dari 2022 hingga 2026. |
| FAQ 3 Q | What does the fallback option in PriceCatcher Cart do? | Apakah fungsi pilihan pelarasan sandaran dalam Troli PriceCatcher? |
| FAQ 3 A | Not every physical store is surveyed for every single item in every month. When district/state fallback is enabled, if your chosen premise has no recorded observation for an item in a specific month, the calculator uses the nearest available district or state median price for that item and clearly flags fallback items. | Bukan semua premis fizikal ditinjau bagi setiap item pada setiap bulan. Apabila sandaran daerah/negeri diaktifkan, jika premis pilihan anda tiada rekod bagi sesuatu item pada bulan tertentu, kalkulator menggunakan purata bulan berhampiran atau harga median daerah/negeri/wilayah yang ada dan menunjukkan tanda nilai anggaran telah digunakan. |

##### [`src/components/AboutFaq.vue`](file:///d:/sources/malaysia-inflation-calc/src/components/AboutFaq.vue) Static UI Labels
| Context | English (`en`) | Bahasa Melayu (`ms`) |
| :--- | :--- | :--- |
| Benchmark heading | Quick Reference: Equivalent Value of RM100 in {year} | Rujukan Pantas: Nilai Setara RM100 pada {year} |
| Benchmark intro | Shows how much RM100 from a past year is equivalent to in {year}, based on official DOSM National Overall CPI (base 2010 = 100). Click any row to load it in the calculator. | Berapa nilai setara RM100 dari tahun terdahulu pada tahun {year}, berdasarkan IHP Keseluruhan Kebangsaan rasmi DOSM (asas 2010 = 100). Klik mana-mana baris untuk isikan dalam kalkulator. |
| Table col 1 | From Year | Dari Tahun |
| Table col 2 | Equivalent in {year} | Setara pada {year} |
| Table col 3 | Cumulative | Kumulatif |
| Table col 4 | Action | Tindakan |
| Action link | Calculate | Kira |
| FAQ heading | Frequently Asked Questions | Soalan Lazim |
| Cross-links nav `aria-label` | Explore other calculator modes | Terokai mod kalkulator lain |
| Cross-links prefix | Explore other tools: | Terokai alat lain: |
| Cross-link Simple | Simple CPI & State Calculator (1960–2026) | Kalkulator IHP Ringkas & Negeri (1960–2026) |
| Cross-link Detailed | Detailed 329-Category MCOICOP Calculator | Kalkulator Terperinci 329 Kategori MCOICOP |
| Cross-link Advanced | Advanced Custom CPI Basket & PriceCatcher Cart | Bakul IHP Tersuai Lanjutan & Troli PriceCatcher |

---

### 6.3 Data Sources Footer ([`src/components/DataSource.vue`](file:///d:/sources/malaysia-inflation-calc/src/components/DataSource.vue))

| Context | English (`en`) | Bahasa Melayu (`ms`) |
| :--- | :--- | :--- |
| Heading | Data sources: | Sumber data: |
| `cpi_3d` link & desc | `CPI by 3-Digit Group (cpi_3d) \| data.gov.my` — 47 groups (2010 - 2026) | `IHP mengikut Kumpulan 3-Digit (cpi_3d) \| data.gov.my` — 47 kumpulan (2010 - 2026) |
| `cpi_4d` link & desc | `CPI by 4-Digit Class (cpi_4d) \| data.gov.my` — 101 classes (2010 - 2026) | `IHP mengikut Kelas 4-Digit (cpi_4d) \| data.gov.my` — 101 kelas (2010 - 2026) |
| `cpi_5d` link & desc | `CPI by 5-Digit Subclass (cpi_5d) \| data.gov.my` — 181 subclasses (2010 - 2026) | `IHP mengikut Subkelas 5-Digit (cpi_5d) \| data.gov.my` — 181 subkelas (2010 - 2026) |
| `cpi_headline` (Detailed/Adv) | `Monthly CPI by Division (cpi_headline) \| data.gov.my` — National Overall benchmark (2010 - 2026) | `IHP Bulanan mengikut Bahagian (cpi_headline) \| data.gov.my` — Penanda aras Keseluruhan Kebangsaan (2010 - 2026) |
| `mcoicop.csv` | `MCOICOP 2018 Classification Dictionary \| OpenDOSM` — 343 categories (EN / BM) | `Kamus Pengelasan MCOICOP 2018 \| OpenDOSM` — 343 kategori (EN / BM) |
| Publications (Detailed/Adv) | `Consumer Price Index Publications \| OpenDOSM` — Official monthly press releases & bulletins | `Penerbitan Indeks Harga Pengguna \| OpenDOSM` — Siaran akhbar & buletin bulanan rasmi |
| PriceCatcher transactions | `PriceCatcher: Transactional Records \| OpenDOSM & KPDN` — Monthly pre-aggregated retail prices by premise & item (2022 - 2026) | `PriceCatcher: Rekod Transaksi \| OpenDOSM & KPDN` — Harga runcit pra-agregat bulanan mengikut premis & barangan (2022 - 2026) |
| PriceCatcher lookups | `PriceCatcher Premise & Item Lookups \| OpenDOSM` — Surveyed Malaysian retail premises and item catalog | `Rujukan Premis & Barangan PriceCatcher \| OpenDOSM` — Direktori premis runcit dan katalog barangan tinjauan Malaysia |
| World Bank (General) | `data.worldbank.org` (1960 - 2025) | `data.worldbank.org` (1960 - 2025) |
| `cpi_annual` (General) | `Annual CPI by Division (2-digit) \| OpenDOSM` (1960 - 2025) | `IHP Tahunan mengikut Bahagian (2-digit) \| OpenDOSM` (1960 - 2025) |
| Publications (General) | `Consumer Price Index Publications \| OpenDOSM` (Official reports & bulletins) | `Penerbitan Indeks Harga Pengguna \| OpenDOSM` (Laporan & buletin rasmi) |
| `cpi_core` | `Monthly Core CPI by Division (cpi_core) \| data.gov.my` — National Core CPI excluding volatile fresh food & administered prices (2018 - 2026) | `IHP Teras Bulanan mengikut Bahagian (cpi_core) \| data.gov.my` — IHP Teras Kebangsaan tidak termasuk makanan segar tidak menentu & harga ditadbir (2018 - 2026) |
| Publications (Core) | `Consumer Price Index Publications \| OpenDOSM` — Official monthly press releases & Core CPI tables | `Penerbitan Indeks Harga Pengguna \| OpenDOSM` — Siaran akhbar bulanan rasmi & jadual IHP Teras |
| Big Mac | `The Economist — Big Mac Index (GitHub)` — Malaysia mid-year / July prices (2000 - 2026) | `The Economist — Indeks Big Mac (GitHub)` — Harga pertengahan tahun / Julai Malaysia (2000 - 2026) |
| `cpi_strata` | `Monthly CPI by Strata & Division (cpi_strata) \| data.gov.my` — Urban (Bandar) & Rural (Luar Bandar) across 13 divisions (2010 - 2026) | `IHP Bulanan mengikut Strata & Bahagian (cpi_strata) \| data.gov.my` — Bandar & Luar Bandar merentasi 13 bahagian (2010 - 2026) |
| `cpi_lowincome` | `Monthly CPI for Low-Income Households (cpi_lowincome) \| data.gov.my` — Households earning < RM 3,000/month across 13 divisions (2010 - 2026) | `IHP Bulanan Isi Rumah Berpendapatan Rendah (cpi_lowincome) \| data.gov.my` — Isi rumah berpendapatan < RM 3,000/bulan merentasi 13 bahagian (2010 - 2026) |
| `cpi_headline` (Simple) | `Monthly CPI by Division (cpi_headline) \| data.gov.my` — National Monthly Headline CPI & 13 COICOP divisions (1980 - 2026) | `IHP Bulanan mengikut Bahagian (cpi_headline) \| data.gov.my` — IHP Keseluruhan Bulanan Kebangsaan & 13 bahagian COICOP (1980 - 2026) |
| `cpi_annual` (Simple) | `Annual CPI by Division (2-digit) \| OpenDOSM` — National Headline & 13 COICOP categories (1960 - 2025) | `IHP Tahunan mengikut Bahagian (2-digit) \| OpenDOSM` — IHP Keseluruhan Kebangsaan & 13 kategori COICOP (1960 - 2025) |
| `cpi_state` | `Monthly CPI by State & Division (2-digit) \| OpenDOSM` — 16 Malaysian States & Federal Territories (2010 - 2026) | `IHP Bulanan mengikut Negeri & Bahagian (2-digit) \| OpenDOSM` — 16 Negeri & Wilayah Persekutuan Malaysia (2010 - 2026) |
| Publications (Simple) | `Consumer Price Index Publications \| OpenDOSM` — Official monthly press releases, bulletins & annual summaries | `Penerbitan Indeks Harga Pengguna \| OpenDOSM` — Siaran akhbar bulanan rasmi, buletin & ringkasan tahunan |
| `CpiDataset.xlsx` | `Downloadable CpiDataset.xlsx` — Compiled 16-sheet Excel workbook containing all datasets used in this calculator (General Inflation, National Annual & Monthly, Regional, 16-State, Strata, Low-Income, Core CPI, 329 Detailed MCOICOP series, and Big Mac Index) | `Muat Turun CpiDataset.xlsx` — Buku kerja Excel 16 helaian yang menghimpunkan semua set data kalkulator ini (Inflasi Umum, Tahunan & Bulanan Kebangsaan, Wilayah, 16 Negeri, Strata, Berpendapatan Rendah, IHP Teras, 329 siri MCOICOP Terperinci, dan Indeks Big Mac) |
| Note | Note: Official Consumer Price Index (CPI) datasets published by the Department of Statistics Malaysia (DOSM / Jabatan Perangkaan Malaysia). | Nota: Set data rasmi Indeks Harga Pengguna (IHP) diterbitkan oleh Jabatan Perangkaan Malaysia (DOSM). |
| Disclaimer | Disclaimer: This is not financial advice. Data are provided for consumer purchasing power reference. | Penafian: Ini bukan nasihat kewangan. Data disediakan untuk rujukan kuasa beli pengguna sahaja. |

---

### 6.4 Simple Calculator & Info Panels

#### [`src/components/Calculator.vue`](file:///d:/sources/malaysia-inflation-calc/src/components/Calculator.vue)
| Context | English (`en`) | Bahasa Melayu (`ms`) |
| :--- | :--- | :--- |
| Type label | Type | Jenis |
| `General` | GI · General Inflation (1960 - 2025) | IU · Inflasi Umum (1960 - 2025) |
| `TotalCPI` | 00 · Overall CPI (1960 - 2026) | 00 · IHP Keseluruhan (1960 - 2026) |
| `CoreCPI` | CO · Core CPI — Overall (2018 - 2026) | IT · IHP Teras — Keseluruhan (2018 - 2026) |
| `Food` | 01 · Food (1980 - 2026) | 01 · Makanan & Minuman (1980 - 2026) |
| `AlcoholTobacco` | 02 · Alcoholic Beverages and Tobacco (1980 - 2026) | 02 · Minuman Alkohol & Tembakau (1980 - 2026) |
| `Clothing` | 03 · Clothing and Footwear (1980 - 2026) | 03 · Pakaian & Kasut (1980 - 2026) |
| `Housing` | 04 · Housing, Water, Electricity, Gas and Other Fuels (1980 - 2026) | 04 · Perumahan, Air, Elektrik, Gas & Bahan Api Lain (1980 - 2026) |
| `Furnishing` | 05 · Furnishings, Households Equipment and Routine Household Maintenance (1980 - 2026) | 05 · Hiasan, Perkakasan & Penyelenggaraan Isi Rumah (1980 - 2026) |
| `Health` | 06 · Health (1980 - 2026) | 06 · Kesihatan (1980 - 2026) |
| `Transport` | 07 · Transport (1980 - 2026) | 07 · Pengangkutan (1980 - 2026) |
| `Communication` | 08 · Communication (2003 - 2026) | 08 · Maklumat & Komunikasi (2003 - 2026) |
| `Recreative` | 09 · Recreation Services and Culture (1980 - 2026) | 09 · Rekreasi, Sukan & Kebudayaan (1980 - 2026) |
| `Education` | 10 · Education (2003 - 2026) | 10 · Pendidikan (2003 - 2026) |
| `RestaurantHotels` | 11 · Restaurants and Hotels (2003 - 2026) | 11 · Restoran & Perkhidmatan Penginapan (2003 - 2026) |
| `Insurance` | 12 · Insurance & Financial Services (2010 - 2026) | 12 · Insurans & Perkhidmatan Kewangan (2010 - 2026) |
| `Misc` | 13 · Miscellaneous Goods and Services (2003 - 2026) | 13 · Penjagaan Diri, Perlindungan Sosial & Pelbagai Barangan & Perkhidmatan (2003 - 2026) |
| `BigMac` | BM · Big Mac Index (2000 - 2026) | Indeks Big Mac (2000 - 2026) *(omit `BM ·` prefix in BM to avoid confusion with Bahasa Melayu)* |
| Part label | Region / State / Group | Wilayah / Negeri / Kumpulan |
| Optgroup 1 | National & Macro Regions | Kebangsaan & Wilayah Utama |
| Optgroup 2 | By Strata & Income Group | Mengikut Strata & Kumpulan Pendapatan |
| Optgroup 3 | States & Federal Territories | Negeri & Wilayah Persekutuan |
| `Malaysia` | Malaysia (National) | Malaysia (Kebangsaan) |
| `Semenanjung` | Semenanjung (Peninsular Malaysia) | Semenanjung Malaysia |
| `SabahLabuan` | Sabah & Labuan | Sabah & W.P. Labuan |
| `Sarawak` (macro) | Sarawak | Sarawak |
| `Urban` | Urban (Bandar) | Bandar |
| `Rural` | Rural (Luar Bandar) | Luar Bandar |
| `LowIncome` | Low-Income (< RM 3,000/mo) | Berpendapatan Rendah (< RM 3,000/bln) |
| `Sabah` (state) | Sabah (State) | Sabah (Negeri) |
| `Sarawak` (state) | Sarawak (State) | Sarawak (Negeri) |
| Other 14 States & FTs | Johor, Kedah, Kelantan, Melaka, Negeri Sembilan, Pahang, Perak, Perlis, Pulau Pinang, Selangor, Terengganu, W.P. Kuala Lumpur, W.P. Labuan, W.P. Putrajaya | *(Proper names — identical in BM)* |
| Yearly availability hint | Data available for selected region/group: {min} - {max} | Data tersedia bagi wilayah/kumpulan dipilih: {min} - {max} |
| Monthly availability hint | Monthly data available: {min} - {max} | Data bulanan tersedia: {min} - {max} |
| Period mode label | Period Mode | Mod Tempoh |
| Granularity `aria-label` | Period granularity | Kekerapan tempoh |
| Granularity buttons | Yearly (Avg) / Monthly | Tahunan (Purata) / Bulanan |
| Value label | Value | Nilai |
| Start period label / prefix | In / Year | Pada / Tahun |
| Month/Year `aria-label` | Start month / Start year / Target month / Target year | Bulan mula / Tahun mula / Bulan sasaran / Tahun sasaran |
| Out-of-range (Monthly) | Monthly data for this selection is available from {min} to {max}. | Data bulanan bagi pilihan ini tersedia dari {min} hingga {max}. |
| Out-of-range (Yearly) | Data for this selection is available from {min} to {max}. | Data bagi pilihan ini tersedia dari {min} hingga {max}. |
| Recovery buttons | Set start to {v} / Set target to {v} / Adjust to {min} – {max} | Tetapkan mula ke {v} / Tetapkan sasaran ke {v} / Laraskan ke {min} – {max} |
| Result card top / bottom | is equivalent to / in | bersamaan dengan / pada |
| Retry button | Retry loading monthly data | Cuba muat semula data bulanan |
| Status values | Loading... / Load Error / No Data / Error | Memuatkan... / Ralat Muatan / Tiada Data / Ralat |

#### [`src/components/Info/CpiInfo.vue`](file:///d:/sources/malaysia-inflation-calc/src/components/Info/CpiInfo.vue)
| Context | English (`en`) | Bahasa Melayu (`ms`) |
| :--- | :--- | :--- |
| Loading state | Loading monthly data... | Memuatkan data bulanan... |
| KPI labels | `{period} CPI` / `{period} Core CPI` / `{period} Big Mac Price` | `IHP {period}` / `IHP Teras {period}` / `Harga Big Mac {period}` |
| Chart metric label | `CPI` / `Core CPI` / `Big Mac` | `IHP` / `IHP Teras` / `Big Mac` |
| Total change label | Total Change | Jumlah Perubahan |
| Core CPI note | Core CPI (Indeks Teras, 2010 = 100) excludes volatile fresh food and price-administered items (e.g. fuel & utility tariffs) to track underlying inflation. | IHP Teras (Indeks Teras, 2010 = 100) mengecualikan makanan segar yang mudah rosak dan barangan harga ditadbir (cth. bahan api & tarif utiliti) bagi mengukur inflasi asas. |
| Low-Income note | Low-Income CPI (2010 = 100) reflects expenditure weights of Malaysian households earning below RM 3,000/month. | IHP Berpendapatan Rendah (2010 = 100) mencerminkan wajaran perbelanjaan isi rumah Malaysia berpendapatan di bawah RM 3,000/bulan. |
| Strata note | Strata CPI (2010 = 100) separates official DOSM price indices for Urban (Bandar) and Rural (Luar Bandar) households. | IHP Strata (2010 = 100) memisahkan indeks harga rasmi DOSM bagi isi rumah Bandar dan Luar Bandar. |
| Empty state | No data available for the selected period. | Tiada data tersedia bagi tempoh yang dipilih. |

#### [`src/components/Info/InflationInfo.vue`](file:///d:/sources/malaysia-inflation-calc/src/components/Info/InflationInfo.vue)
| Context | English (`en`) | Bahasa Melayu (`ms`) |
| :--- | :--- | :--- |
| KPI 1 | Period | Tempoh |
| KPI 2 | Cumulative Change | Perubahan Kumulatif |
| KPI 3 | Avg. Annual Rate | Kadar Purata Tahunan |
| Chart metric / Table col 2 | Inflation | Inflasi |
| Table col 1 | Year | Tahun |
| Table col 3 | Equivalent Value | Nilai Setara |
| Empty state | No data available for the selected year range. | Tiada data tersedia bagi julat tahun yang dipilih. |

#### [`src/components/Info/InflationLineChart.vue`](file:///d:/sources/malaysia-inflation-calc/src/components/Info/InflationLineChart.vue)
| Context | English (`en`) | Bahasa Melayu (`ms`) |
| :--- | :--- | :--- |
| Header title | Value Progression | Perkembangan Nilai |
| Single-period fallback | Select two different periods to view progression over time. | Pilih dua tempoh yang berbeza untuk melihat perkembangan mengikut masa. |
| SVG `aria-label` | Equivalent RM progression from {from} to {to} | Perkembangan nilai setara RM dari {from} hingga {to} |

---

### 6.5 Detailed Calculator (`/detailed`)

#### [`src/components/Detailed/McoicopPicker.vue`](file:///d:/sources/malaysia-inflation-calc/src/components/Detailed/McoicopPicker.vue)
| Context | English (`en`) | Bahasa Melayu (`ms`) |
| :--- | :--- | :--- |
| Search label | Search Category | Cari Kategori |
| Search placeholder | Search English, BM, or code (e.g. Petrol, Roti, 07222)... | Cari Bahasa Melayu, Inggeris, atau kod (cth. Petrol, Roti, 07222)... |
| Clear `aria-label` | Clear search | Padam carian |
| Level pills | `All ({n})`, `Group · 3D ({n})`, `Class · 4D ({n})`, `Subclass · 5D ({n})` | `Semua ({n})`, `Kumpulan · 3D ({n})`, `Kelas · 4D ({n})`, `Subkelas · 5D ({n})` |
| Level badges (short) | `Group · 3D`, `Class · 4D`, `Subclass · 5D` | `Kumpulan · 3D`, `Kelas · 4D`, `Subkelas · 5D` |
| Level badges (long) | `Group (3-Digit)`, `Class (4-Digit)`, `Subclass (5-Digit)` | `Kumpulan (3-Digit)`, `Kelas (4-Digit)`, `Subkelas (5-Digit)` |
| No results | No matching MCOICOP categories found. | Tiada kategori MCOICOP yang sepadan ditemui. |
| Start-year badge | From {year} | Dari {year} |
| Footer count | Showing {n} result / Showing {n} results | Menunjukkan {n} keputusan |
| Close button | Close | Tutup |
| Division label | Division (Filter) | Bahagian (Penapis) |
| Group label | Group (3-Digit) | Kumpulan (3-Digit) |
| Class label | Class (4-Digit) · Optional | Kelas (4-Digit) · Pilihan |
| Subclass label | Subclass (5-Digit) · Optional | Subkelas (5-Digit) · Pilihan |
| Class default option | All in Group {code} (use 3-digit Group) | Semua dalam Kumpulan {code} (guna Kumpulan 3-digit) |
| Subclass default option | All in Class {code} (use 4-digit Class) | Semua dalam Kelas {code} (guna Kelas 4-digit) |
| Passthrough note (Group) | No finer breakdown available under this Group. | Tiada pecahan lebih terperinci tersedia di bawah Kumpulan ini. |
| Passthrough note (Class) | No finer breakdown available under this Class. | Tiada pecahan lebih terperinci tersedia di bawah Kelas ini. |
| Banner code / scope | Code {code} / Malaysia (National) | Kod {code} / Malaysia (Kebangsaan) |
| Availability text | Data available: {range} | Data tersedia: {range} |

#### [`src/components/Detailed/DetailedCalculator.vue`](file:///d:/sources/malaysia-inflation-calc/src/components/Detailed/DetailedCalculator.vue) & [`src/components/Info/DetailedCpiInfo.vue`](file:///d:/sources/malaysia-inflation-calc/src/components/Info/DetailedCpiInfo.vue)
| Context | English (`en`) | Bahasa Melayu (`ms`) |
| :--- | :--- | :--- |
| Monthly error text | Failed to load monthly data | Gagal memuatkan data bulanan |
| Out-of-range (Yearly) | Data for {name} ({code}) is available for {range}. | Data bagi {name} ({code}) tersedia untuk {range}. |
| Out-of-range (Monthly) | Data for {name} ({code}) is available from {range}. | Data bagi {name} ({code}) tersedia dari {range}. |
| Recovery buttons | Set start to {v} / Clamp to available range | Tetapkan mula ke {v} / Laraskan ke julat tersedia |
| Benchmark line | Benchmark — {label}: {pct} over the same period. | Penanda aras — {label}: {pct} bagi tempoh yang sama. |
| Benchmark labels | `Overall CPI (Malaysia)`, `{name} (Class {code})`, `{name} (Group {code})` | `IHP Keseluruhan (Malaysia)`, `{name} (Kelas {code})`, `{name} (Kumpulan {code})` |
| *(All other labels shared with `Calculator.vue` & `CpiInfo.vue`)* | `Period Mode`, `Yearly (Avg)`, `Monthly`, `Value`, `In`, `Year`, `is equivalent to`, `in`, `Total Change`, `CPI`, etc. | `Mod Tempoh`, `Tahunan (Purata)`, `Bulanan`, `Nilai`, `Pada`, `Tahun`, `bersamaan dengan`, `pada`, `Jumlah Perubahan`, `IHP`, dsb. |

---

### 6.6 Advanced Calculator — Custom CPI Basket (`/advanced`)

#### [`src/views/AdvancedCalculatorView.vue`](file:///d:/sources/malaysia-inflation-calc/src/views/AdvancedCalculatorView.vue)
| Context | English (`en`) | Bahasa Melayu (`ms`) |
| :--- | :--- | :--- |
| Tablist `aria-label` | Advanced calculator modes | Mod kalkulator lanjutan |
| Sub-mode 1 | Custom CPI Basket | Bakul IHP Tersuai |
| Sub-mode 2 | PriceCatcher Cart | Troli PriceCatcher |
| Subtitle (CPI Basket) | Mix any 2D–5D categories · National Malaysia | Gabung mana-mana kategori 2D–5D · Kebangsaan Malaysia |
| Subtitle (PriceCatcher) | Real KPDN premise prices · Monthly (2022–2026) | Harga sebenar premis KPDN · Bulanan (2022–2026) |
| Shared banner | Viewing shared basket: {title} / Dismiss | Memaparkan bakul dikongsi: {title} / Tutup |

#### [`src/components/Advanced/CustomBasketCalculator.vue`](file:///d:/sources/malaysia-inflation-calc/src/components/Advanced/CustomBasketCalculator.vue) & Presets ([`advancedBasketService.ts`](file:///d:/sources/malaysia-inflation-calc/src/services/advancedBasketService.ts))
| Context | English (`en`) | Bahasa Melayu (`ms`) |
| :--- | :--- | :--- |
| Presets heading | Quick Basket Presets (National Malaysia · 2D–5D) | Pratetap Bakul Pantas (Kebangsaan Malaysia · 2D–5D) |
| Clear all | Clear all | Kosongkan semua |
| Preset `dosm-2024` (label / title) | `DOSM 2024 Basket` / All 13 COICOP 2018 divisions using official HES 2022 national CPI weights (100%). | `Bakul DOSM 2024` / Kesemua 13 bahagian COICOP 2018 menggunakan wajaran IHP kebangsaan rasmi HES 2022 (100%). |
| Preset `urban-renter` | `Urban Renter` / Typical single city worker: rent, eating out, groceries, petrol, utilities, internet. | `Penyewa Bandar` / Pekerja bujang di bandar: sewa rumah, makan di luar, barangan runcit, petrol, utiliti, internet. |
| Preset `family-household` | `Family Household` / Balanced household budget: groceries, housing, utilities, transport, healthcare & education. | `Isi Rumah Keluarga` / Bajet keluarga seimbang: barangan runcit, perumahan, utiliti, pengangkutan, kesihatan & pendidikan. |
| Preset `food-commute` | `Daily Essentials` / Focused everyday spend on home groceries, eating out, petrol, and electricity. | `Keperluan Harian` / Perbelanjaan harian tertumpu kepada barangan runcit, makan di luar, petrol, dan elektrik. |
| Mode toggles | `Period`, `Weights`, `Weight input mode`, `Total RM + %`, `RM per Category` | `Tempoh`, `Wajaran`, `Mod input wajaran`, `Jumlah RM + %`, `RM setiap Kategori` |
| Total input labels | `Total Basket Value` / `Total Basket Value (Sum of Rows)` | `Jumlah Nilai Bakul` / `Jumlah Nilai Bakul (Hasil Tambah Baris)` |
| Start period label | `From` / `Year` | `Dari` / `Tahun` |
| Card heading / range | `Basket Categories ({n})` / `Valid data range:` | `Kategori Bakul ({n})` / `Julat data sah:` |
| Helper buttons | `Normalize to 100%` / `Equal Split` | `Normalkan ke 100%` / `Bahagi Sama Rata` |
| Empty state | `Your custom basket is empty` / Search above to add any of the 342 MCOICOP categories, or pick a quick preset. | `Bakul tersuai anda kosong` / Cari di atas untuk menambah mana-mana 342 kategori MCOICOP, atau pilih pratetap pantas. |
| Row badges & tooltips | `From {year}`, `Overlap with {codes}`, `Included inside parent category {codes}` | `Dari {year}`, `Bertindih dengan {codes}`, `Terkandung dalam kategori induk {codes}` |
| Row control `aria-label`/`title` | `Weight slider for {name}`, `RM amount for {name}`, `Weight for {name}`, `Remove {name}`, `Remove category` | `Peluncur wajaran untuk {name}`, `Jumlah RM untuk {name}`, `Wajaran untuk {name}`, `Buang {name}`, `Buang kategori` |
| Weight footer | `Total Weight: {sum}%`, `(auto-normalized to 100% in calculation)`, `— enter at least one positive weight`, `Total Initial Spend: RM {sum}`, `Rebased Laspeyres Basket · National Malaysia CPI` | `Jumlah Wajaran: {sum}%`, `(dinormalkan secara automatik ke 100% dalam pengiraan)`, `— masukkan sekurang-kurangnya satu wajaran positif`, `Jumlah Perbelanjaan Awal: RM {sum}`, `Bakul Laspeyres Berasas Semula · IHP Kebangsaan Malaysia` |
| Out-of-range notice | `Selected period is outside this basket's common data range of {range}{lim}.` / `...common monthly range of {range}{lim}.` / `(limited by {code} {name})` / `Clamp to valid range` | `Tempoh dipilih berada di luar julat data bersama bakul ini iaitu {range}{lim}.` / `...julat bulanan bersama iaitu {range}{lim}.` / `(dihadkan oleh {code} {name})` / `Laraskan ke julat sah` |
| Hero headline | `your custom basket is equivalent to` / `Add categories to calculate` / `Enter positive weights` | `bakul tersuai anda bersamaan dengan` / `Tambah kategori untuk mengira` / `Masukkan wajaran positif` |
| KPI 1 | `Personal Inflation` | `Inflasi Peribadi` |
| KPI 2 | `Cost Difference` / `Basket Index: 100.0 → {val}` | `Perbezaan Kos` / `Indeks Bakul: 100.0 → {val}` |
| KPI 3 | `vs Official Overall CPI` / `Official: {pct} (RM {val})` | `berbanding IHP Keseluruhan Rasmi` / `Rasmi: {pct} (RM {val})` |

#### [`src/components/Advanced/BasketCategoryAdder.vue`](file:///d:/sources/malaysia-inflation-calc/src/components/Advanced/BasketCategoryAdder.vue)
| Context | English (`en`) | Bahasa Melayu (`ms`) |
| :--- | :--- | :--- |
| Placeholder | Add category — search English, BM, or code (e.g. Petrol, Rent, Beras, 01)... | Tambah kategori — cari Bahasa Melayu, Inggeris, atau kod (cth. Petrol, Sewa, Beras, 01)... |
| Level pills | `All ({n})`, `2D Divisions ({n})`, `3D Groups ({n})`, `4D Classes ({n})`, `5D Subclasses ({n})` | `Semua ({n})`, `Bahagian 2D ({n})`, `Kumpulan 3D ({n})`, `Kelas 4D ({n})`, `Subkelas 5D ({n})` |
| Row action chips | `In basket` / `+ Add` | `Dalam bakul` / `+ Tambah` |
| 2D parent path | Main COICOP 2018 Division | Bahagian Utama COICOP 2018 |
| Footer text | `Showing {n} matches` / `Showing 13 main Divisions — type to search all 342 categories` / `Showing {n} categories` / `Done` | `Menunjukkan {n} padanan` / `Menunjukkan 13 Bahagian utama — taip untuk cari semua 342 kategori` / `Menunjukkan {n} kategori` / `Selesai` |

#### [`src/components/Advanced/BasketBreakdownTable.vue`](file:///d:/sources/malaysia-inflation-calc/src/components/Advanced/BasketBreakdownTable.vue)
| Context | English (`en`) | Bahasa Melayu (`ms`) |
| :--- | :--- | :--- |
| Heading | Category Breakdown & Inflation Drivers | Pecahan Kategori & Pemacu Inflasi |
| Subtitle | How each category contributed to your basket change from {p1} to {p2} | Sumbangan setiap kategori terhadap perubahan bakul anda dari {p1} hingga {p2} |
| Sort label / `aria-label` | Sort: / Sort breakdown table | Susun: / Susun jadual pecahan |
| Sort options | `Highest driver (pp)`, `Highest % change`, `Largest weight`, `Largest end RM`, `Basket order` | `Pemacu tertinggi (mp)`, `Perubahan % tertinggi`, `Wajaran terbesar`, `Nilai akhir RM terbesar`, `Susunan bakul` |
| Table headers | `Category`, `Share`, `{p1}`, `{p2}`, `Change`, `Driver` | `Kategori`, `Bahagian`, `{p1}`, `{p2}`, `Perubahan`, `Pemacu` |
| Row subtext | `CPI {cpi1} → {cpi2}` | `IHP {cpi1} → {cpi2}` |
| Footer total | `Total Custom Basket` | `Jumlah Bakul Tersuai` |

#### [`src/components/Advanced/BasketProgressionChart.vue`](file:///d:/sources/malaysia-inflation-calc/src/components/Advanced/BasketProgressionChart.vue)
| Context | English (`en`) | Bahasa Melayu (`ms`) |
| :--- | :--- | :--- |
| Header / Benchmark checkbox | `Value Progression` / `Official CPI` | `Perkembangan Nilai` / `IHP Rasmi` |
| View toggle (`aria-label` / buttons) | `Chart view` / `Basket vs CPI` / `By Category` | `Paparan carta` / `Bakul vs IHP` / `Mengikut Kategori` |
| Active readout | `(Index {val})` / `Official CPI: RM {val}` | `(Indeks {val})` / `IHP Rasmi: RM {val}` |
| Single-period fallback | Select two different periods to view basket progression over time. | Pilih dua tempoh yang berbeza untuk melihat perkembangan bakul mengikut masa. |
| SVG `aria-label` | Custom basket RM progression from {from} to {to} | Perkembangan RM bakul tersuai dari {from} hingga {to} |
| Stacked "Other" bucket | `Other ({n} categories)` | `Lain-lain ({n} kategori)` |

---

### 6.7 Save, Load, Share & Export Toolbar ([`BasketSaveShareBar.vue`](file:///d:/sources/malaysia-inflation-calc/src/components/Advanced/BasketSaveShareBar.vue) & [`basketPersistenceService.ts`](file:///d:/sources/malaysia-inflation-calc/src/services/basketPersistenceService.ts))

| Context | English (`en`) | Bahasa Melayu (`ms`) |
| :--- | :--- | :--- |
| Toolbar buttons | `Save`, `Saved`, `Share & Export`, `Copy Link`, `Copied!` | `Simpan`, `Disimpan`, `Kongsi & Eksport`, `Salin Pautan`, `Disalin!` |
| Save panel title | `Save Current CPI Basket` / `Save Current PriceCatcher Cart` | `Simpan Bakul IHP Semasa` / `Simpan Troli PriceCatcher Semasa` |
| Save input placeholder | Name your basket (e.g. Monthly KL Family Budget)... | Namakan bakul anda (cth. Bajet Bulanan Keluarga KL)... |
| Save actions | `Save New`, `Update "{name}"`, `Close` | `Simpan Baharu`, `Kemas Kini "{name}"`, `Tutup` |
| Save offline note | Saved locally in this browser (works offline in PWA). Use Export JSON to back up across devices. | Disimpan secara tempatan dalam pelayar ini (berfungsi luar talian dalam PWA). Gunakan Eksport JSON untuk sandaran merentasi peranti. |
| Saved panel header | `Saved Baskets ({n})` / Stored offline in this browser · Load, rename, share, or export as JSON | `Bakul Disimpan ({n})` / Disimpan luar talian dalam pelayar ini · Muat, namakan semula, kongsi, atau eksport sebagai JSON |
| Saved panel actions | `Import JSON`, `Export All JSON`, `Close` | `Import JSON`, `Eksport Semua JSON`, `Tutup` |
| Saved empty state | `No saved baskets yet` / Click **Save** above to store your current CPI basket or PriceCatcher cart, or import a `.json` backup. | `Belum ada bakul disimpan` / Klik **Simpan** di atas untuk menyimpan bakul IHP atau troli PriceCatcher semasa anda, atau import sandaran `.json`. |
| Saved row badges & actions | `CPI Basket`, `PriceCatcher`, `Loaded`, `Save`, `Cancel`, `Load`, `Link` (`Copy share link`), `Rename` (`Rename basket`), `Copy` (`Duplicate basket`), `Delete` (`Delete basket`) | `Bakul IHP`, `PriceCatcher`, `Dimuatkan`, `Simpan`, `Batal`, `Muat`, `Pautan` (`Salin pautan kongsi`), `Nama Semula` (`Namakan semula bakul`), `Salin` (`Salin bakul`), `Padam` (`Padam bakul`) |
| Saved row metadata | `{n} categories · {p1} → {p2}` / `{premise}{n} items · {p1} → {p2}` / `Updated {date}` | `{n} kategori · {p1} → {p2}` / `{premise}{n} item · {p1} → {p2}` / `Dikemas kini {date}` |
| Share panel header | `Share & Export CPI Basket` / `Share & Export PriceCatcher Cart` / `Stateless link — works offline and never expires ({n} chars)` | `Kongsi & Eksport Bakul IHP` / `Kongsi & Eksport Troli PriceCatcher` / `Pautan tanpa pelayan — berfungsi luar talian dan tidak luput ({n} aksara)` |
| Share input & buttons | `Shareable basket URL` (`aria-label`), `Copy Link`, `Copied!`, `Share...` | `URL bakul boleh kongsi`, `Salin Pautan`, `Disalin!`, `Kongsi...` |
| Export section heading | `Download & Export` | `Muat Turun & Eksport` |
| PNG card button | `Inflation Receipt Card (.png)` / `Rendering PNG...` / Clean visual summary ready for WhatsApp, Telegram, or X | `Kad Resit Inflasi (.png)` / `Menjana PNG...` / Ringkasan visual kemas sedia dikongsi di WhatsApp, Telegram, atau X |
| CSV button | `Breakdown Spreadsheet (.csv)` / Itemized values, weights/quantities & % changes for Excel | `Hamparan Pecahan (.csv)` / Nilai terperinci, wajaran/kuantiti & perubahan % untuk Excel |
| JSON button | `Portable Basket File (.json)` / Re-importable backup for another browser or device | `Fail Bakul Mudah Alih (.json)` / Sandaran boleh diimport semula pada pelayar atau peranti lain |
| QR card | `Scan on Phone (QR)` / `QR code for shareable basket link` / `Basket URL exceeds QR capacity ({n} chars). Use Copy Link or Export JSON instead.` | `Imbas di Telefon (QR)` / `Kod QR untuk pautan bakul boleh kongsi` / `URL bakul melebihi kapasiti QR ({n} aksara). Gunakan Salin Pautan atau Eksport JSON.` |
| Status toasts (all) | `Add at least one item to your cart before saving.` | `Tambah sekurang-kurangnya satu item ke troli sebelum menyimpan.` |
| | `Add at least one CPI category before saving.` | `Tambah sekurang-kurangnya satu kategori IHP sebelum menyimpan.` |
| | `Saved "{name}"` / `Updated "{name}"` / `Loaded "{name}"` | `"{name}" disimpan` / `"{name}" dikemas kini` / `"{name}" dimuatkan` |
| | `Premise from saved cart was not found in current PriceCatcher directory.` | `Premis daripada troli disimpan tidak ditemui dalam direktori PriceCatcher semasa.` |
| | `Duplicated as "{name}"` / `{name} (Copy)` | `Disalin sebagai "{name}"` / `{name} (Salinan)` |
| | `Deleted saved basket.` | `Bakul disimpan telah dipadam.` |
| | `Shareable basket link copied to clipboard.` | `Pautan bakul boleh kongsi disalin ke papan keratan.` |
| | `Could not copy automatically — select the URL in Share & Export.` | `Tidak dapat menyalin secara automatik — pilih URL dalam Kongsi & Eksport.` |
| | `Copied link for "{name}".` / `Failed to copy link.` | `Pautan untuk "{name}" disalin.` / `Gagal menyalin pautan.` |
| | `No valid calculation available to render receipt.` | `Tiada pengiraan sah tersedia untuk menjana resit.` |
| | `Downloaded Inflation Receipt PNG.` | `Resit Inflasi PNG dimuat turun.` |
| | `No valid breakdown available to export.` | `Tiada pecahan sah tersedia untuk dieksport.` |
| | `Downloaded CSV breakdown.` | `Pecahan CSV dimuat turun.` |
| | `Exported basket JSON.` | `JSON bakul dieksport.` |
| | `Exported {n} saved baskets.` | `{n} bakul disimpan telah dieksport.` |
| | `Imported {n} basket(s){skipped}.` / ` ({n} invalid skipped)` | `{n} bakul berjaya diimport{skipped}.` / ` ({n} tidak sah dilangkau)` |
| | `Could not read the selected file.` | `Tidak dapat membaca fail yang dipilih.` |
| | `Unrecognized basket JSON format.` / `No valid baskets found in the uploaded file.` / `Invalid JSON file.` | `Format JSON bakul tidak dikenali.` / `Tiada bakul sah ditemui dalam fail yang dimuat naik.` / `Fail JSON tidak sah.` |
| Native Share text | `Malaysia Inflation Calculator Basket` / `Check out my custom Malaysian inflation basket calculation:` | `Bakul Kalkulator Inflasi Malaysia` / `Lihat pengiraan bakul inflasi Malaysia tersuai saya:` |
| Default basket names | `Untitled Basket`, `My CPI Basket ({date})`, `PriceCatcher Cart ({date})`, `{premise} ({n} items)`, `Custom Malaysia CPI Basket` | `Bakul Tanpa Tajuk`, `Bakul IHP Saya ({date})`, `Troli PriceCatcher ({date})`, `{premise} ({n} item)`, `Bakul IHP Tersuai Malaysia` |
| PNG Receipt copy | `MALAYSIA INFLATION CALCULATOR · RECEIPT SUMMARY`, `Official DOSM / OpenDOSM Data`, `Explore basket`, `{n} MCOICOP 2018 categories · National Malaysia ({mode})`, `Official Malaysia CPI: {pct} ({spread} pp spread)`, `Weight {w}% · Driver {d} pp`, `{m}/{t} items matched`, `Cost difference: {delta} · KPDN PriceCatcher monthly avg` | `KALKULATOR INFLASI MALAYSIA · RINGKASAN RESIT`, `Data Rasmi DOSM / OpenDOSM`, `Terokai bakul`, `{n} kategori MCOICOP 2018 · Kebangsaan Malaysia ({mode})`, `IHP Rasmi Malaysia: {pct} (beza {spread} mp)`, `Wajaran {w}% · Pemacu {d} mp`, `{m}/{t} item sepadan`, `Perbezaan kos: {delta} · Purata bulanan PriceCatcher KPDN` |
| CSV headers (CPI) | `Code`, `Category (EN)`, `Category (BM)`, `Share (%)`, `CPI ({p})`, `Value {p} (RM)`, `Change (RM)`, `Change (%)`, `Inflation Contribution (pp)`, `TOTAL`, `Custom Basket Total` | `Kod`, `Kategori (EN)`, `Kategori (BM)`, `Bahagian (%)`, `IHP ({p})`, `Nilai {p} (RM)`, `Perubahan (RM)`, `Perubahan (%)`, `Sumbangan Inflasi (mp)`, `JUMLAH`, `Jumlah Bakul Tersuai` |
| CSV headers (PriceCatcher) | `Item Code`, `Item`, `Unit`, `Qty`, `Unit {p} (RM)`, `Source {p}`, `Subtotal {p} (RM)`, `Change (RM)`, `Change (%)`, `MATCHED TOTAL`, `{m}/{t} items` | `Kod Item`, `Item`, `Unit`, `Kuantiti`, `Unit {p} (RM)`, `Sumber {p}`, `Subjumlah {p} (RM)`, `Perubahan (RM)`, `Perubahan (%)`, `JUMLAH SEPADAN`, `{m}/{t} item` |

---

### 6.8 Advanced Calculator — KPDN PriceCatcher Cart

#### [`src/components/Advanced/PriceCatcherCalculator.vue`](file:///d:/sources/malaysia-inflation-calc/src/components/Advanced/PriceCatcherCalculator.vue), [`PriceCatcherChart.vue`](file:///d:/sources/malaysia-inflation-calc/src/components/Advanced/PriceCatcherChart.vue) & [`priceCatcherService.ts`](file:///d:/sources/malaysia-inflation-calc/src/services/priceCatcherService.ts)

| Context | English (`en`) | Bahasa Melayu (`ms`) |
| :--- | :--- | :--- |
| Loading directory | `Loading KPDN PriceCatcher premise & item directory...` / `Monthly pre-aggregated OpenDOSM price archive (2022 – 2026)` | `Memuatkan direktori premis & barangan PriceCatcher KPDN...` / `Arkib harga bulanan pra-agregat OpenDOSM (2022 – 2026)` |
| Error / Retry | `Retry` / `PriceCatcher dataset files could not be loaded.` / `Failed to load PriceCatcher lookups` / `This browser does not support native gzip decompression (DecompressionStream).` / `District price shard ({slug}) could not be loaded.` | `Cuba Semula` / `Fail set data PriceCatcher tidak dapat dimuatkan.` / `Gagal memuatkan rujukan PriceCatcher.` / `Pelayar ini tidak menyokong penyahmampatan gzip asli (DecompressionStream).` / `Data harga daerah ({slug}) tidak dapat dimuatkan.` |
| Main category switcher | `PriceCatcher main category` (`aria-label`) | `Kategori utama PriceCatcher` |
| Category 1: Groceries | `Groceries` / Supermarkets, hypermarkets, markets & sundry shops | `Barangan Runcit` / Pasar raya, pasar raya besar, pasar & kedai runcit |
| Category 2: Eateries | `Eateries` / Restaurants, mamak, kopitiam, food courts & medan selera | `Kedai Makan` / Restoran, mamak, kopitiam, medan selera & pusat penjaja |
| Card 1 heading | `1. Select Grocery Premise` / `1. Select Eatery` | `1. Pilih Premis Runcit` / `1. Pilih Kedai Makan` |
| Card 1 stats | `{premises} surveyed grocery premises across {districts} districts ({min} – {max})` / `{premises} surveyed eateries across {districts} districts ({min} – {max})` | `{premises} premis runcit ditinjau merentasi {districts} daerah ({min} – {max})` / `{premises} kedai makan ditinjau merentasi {districts} daerah ({min} – {max})` |
| Shard loading | `Loading district prices...` | `Memuatkan harga daerah...` |
| Premise search placeholder (Groceries) | Quick search grocery premise (e.g. AEON, Mydin, Lotus, TF Value Mart, Pasar Besar Ipoh)... | Carian pantas premis runcit (cth. AEON, Mydin, Lotus, TF Value Mart, Pasar Besar Ipoh)... |
| Premise search placeholder (Eateries) | Quick search eateries (e.g. Nasi Kandar, Restoran, Medan Selera, Kopitiam, Foodcourt)... | Carian pantas kedai makan (cth. Nasi Kandar, Restoran, Medan Selera, Kopitiam, Foodcourt)... |
| Clear premise search | `Clear premise search` | `Padam carian premis` |
| No premise match + switch | `No matching grocery premises found.` / `No matching eateries found.` / `Found {n} match(es) in {other} — Switch category` | `Tiada premis runcit sepadan ditemui.` / `Tiada kedai makan sepadan ditemui.` / `Ditemui {n} padanan dalam {other} — Tukar kategori` |
| Location filters | `State`, `District`, `Store Type`, `Eatery Type`, `All store types ({n})`, `All eatery types ({n})`, `Premise ({n})`, `Eatery ({n})`, `items`, `dishes` | `Negeri`, `Daerah`, `Jenis Kedai`, `Jenis Kedai Makan`, `Semua jenis kedai ({n})`, `Semua jenis kedai makan ({n})`, `Premis ({n})`, `Kedai Makan ({n})`, `item`, `hidangan` |
| Active premise banner | `Surveyed months: {from} – {to} · {n} tracked items` / `...tracked dishes & drinks` | `Bulan ditinjau: {from} – {to} · {n} item dijejak` / `...hidangan & minuman dijejak` |
| Card 2 heading & presets | `2. Compare Monthly Basket Prices`, `1 Yr`, `2 Yrs`, `Since {year}` | `2. Bandingkan Harga Bakul Bulanan`, `1 Thn`, `2 Thn`, `Sejak {year}` |
| Month selects | `Starting Month (Baseline)` / `Target Month` | `Bulan Mula (Asas)` / `Bulan Sasaran` |
| Fallback checkbox | **Smooth missing months & area fallbacks:** missing premise months are averaged across surrounding months up to 1 year (`Avg`). When checked, items still unavailable fall back to {district} median (`Dist.`), {state} average (`State`), and West/East Malaysia median (`Region`, carrying forward the last known regional median for items paused by KPDN such as Gardenia bread). | **Lancar bulan tiada rekod & sandaran kawasan:** bulan premis yang tiada rekod dipuratakan daripada bulan sekitar sehingga 1 tahun (`Purata`). Apabila ditanda, item yang masih tiada akan menggunakan median {district} (`Daerah`), purata {state} (`Negeri`), dan median Semenanjung/Sabah & Sarawak (`Wilayah`, membawa ke hadapan median wilayah terakhir bagi item yang dijeda oleh KPDN seperti roti Gardenia). |
| Fallback badges & tooltips | `Avg` (`Averaged across {n} nearby months at this premise`) | `Purata` (`Dipuratakan merentasi {n} bulan berhampiran di premis ini`) |
| | `Dist.` (`Estimated using same-district median price`) | `Daerah` (`Dianggarkan menggunakan harga median daerah yang sama`) |
| | `State` (`Estimated using {state} average price (1y premise & district unavailable)`) | `Negeri` (`Dianggarkan menggunakan harga purata {state} (premis 1t & daerah tiada)`) |
| | `West MY` / `East MY` / `Region` (`{region} median carried forward (last KPDN survey: {ym})` / `Estimated using {region} median price`) | `Semenanjung` / `Sabah & Sarawak` / `Wilayah` (`Median {region} dibawa ke hadapan (tinjauan KPDN terakhir: {ym})` / `Dianggarkan menggunakan harga median {region}`) |
| Card 3 heading & subtitle | `3. Your Grocery Cart ({n} items)` / `3. Your Meal Order ({n} items)` / `Showing {n} items observed at this premise (search in BM or English)` / `Showing {n} cooked dishes & drinks observed at this eatery (search in BM or English)` | `3. Troli Runcit Anda ({n} item)` / `3. Pesanan Makanan Anda ({n} item)` / `Menunjukkan {n} item direkodkan di premis ini (cari dalam BM atau Inggeris)` / `Menunjukkan {n} hidangan & minuman direkodkan di kedai makan ini (cari dalam BM atau Inggeris)` |
| Clear / Preset labels | `Clear cart` / `Clear order` / `Preset cart:` / `Preset order:` | `Kosongkan troli` / `Kosongkan pesanan` / `Pratetap troli:` / `Pratetap pesanan:` |
| Preset 1: `household-low` | `Household (Low-Income)` — *Grocery:* Value-conscious family of 4 (2 parents + 2 kids): 10kg rice, chicken, value fish (kembung/cencaru), veggies, local fruit, 5kg cooking oil, sauces, 30-egg trays, value diapers & formula, and family toiletries. / *Eatery:* Value family meal out (2 parents + 2 kids): 4 rice meals, 4 chicken/everyday dishes, eggs, shared veggies, noodles/roti & 4 value drinks. | `Isi Rumah (Pendapatan Rendah)` — *Runcit:* Keluarga berjimat 4 orang (2 ibu bapa + 2 anak): beras 10kg, ayam, ikan mampu milik (kembung/cencaru), sayur, buah tempatan, minyak masak 5kg, kicap/sos, papan 30 telur, lampin & susu jimat, serta keperluan mandian keluarga. / *Kedai Makan:* Hidangan keluarga jimat (2 ibu bapa + 2 anak): 4 nasi, 4 lauk ayam/harian, telur, sayur kongsi, mi/roti & 4 minuman asas. |
| Preset 2: `household-high` | `Household (High-Income)` — *Grocery:* Upgraded family of 4 (2 parents + 2 kids): basmathi/premium rice, beef/lamb, siakap/tenggiri/prawns, imported fruit, fresh milk, juice, yogurt, corn oil, premium diapers & formula, and larger toiletries. / *Eatery:* Full family table spread (2 parents + 2 kids): rice/briyani, whole fish (siakap/bawal), prawns/squid, meat/tomyam, veggies, specialty noodles, fresh juices & iced drinks. | `Isi Rumah (Pendapatan Tinggi)` — *Runcit:* Keluarga 4 orang pilihan premium (2 ibu bapa + 2 anak): beras basmathi/premium, daging lembu/kambing, siakap/tenggiri/udang, buah import, susu segar, jus, yogurt, minyak jagung, lampin & susu premium, serta keperluan mandian saiz besar. / *Kedai Makan:* Hidangan lengkap sekeluarga (2 ibu bapa + 2 anak): nasi/briyani, ikan seekor (siakap/bawal), udang/sotong, daging/tomyam, sayur, mi istimewa, jus buah segar & minuman berais. |
| Preset 3: `single-renter` | `Single Renter` — *Grocery:* Solo home-cooking & daily essentials: rice, chicken, fish, veggies, onions, fruit, cooking oil, sauces, flour, sugar, eggs, bread, dishwashing soap, laundry powder & toiletries. / *Eatery:* Solo dining with occasional splurges: rice & noodle staples, fish/seafood or meat dish, veggies, fresh fruit juice & regular drink. | `Penyewa Bujang` — *Runcit:* Masakan sendiri & keperluan harian bujang: beras, ayam, ikan, sayur, bawang, buah, minyak masak, sos, tepung, gula, telur, roti, pencuci pinggan, serbuk pencuci & barangan mandian. / *Kedai Makan:* Makan bersendirian harian & sesekali istimewa: nasi & mi, lauk ikan/makanan laut atau daging, sayur, jus buah segar & minuman biasa. |
| Preset 4: `university-student` | `University Student` — *Grocery:* Campus dorm essentials: instant noodles, bread, eggs, 3-in-1 coffee, Milo, canned sardines, peanut butter, toiletries & laundry powder. / *Eatery:* Basic student meals: nasi lemak/goreng, roti canai or fried noodles, egg/chicken side & basic teh/air kosong. | `Pelajar Universiti` — *Runcit:* Keperluan asrama kampus: mi segera, roti, telur, kopi 3-dalam-1, Milo, sardin tin, mentega kacang, barangan mandian & serbuk pencuci. / *Kedai Makan:* Hidangan asas pelajar: nasi lemak/goreng, roti canai atau mi goreng, lauk telur/ayam & teh/air kosong. |
| Item search placeholders | `Add grocery item — e.g. Ayam, Chicken, Telur, Egg, Minyak, Rice, Milo...` / `Add cooked dish or drink — e.g. Nasi Lemak, Roti Canai, Teh Tarik, Ayam Goreng, Mee...` | `Tambah barangan runcit — cth. Ayam, Telur, Minyak, Beras, Milo, Roti...` / `Tambah hidangan atau minuman — cth. Nasi Lemak, Roti Canai, Teh Tarik, Ayam Goreng, Mee...` |
| Item dropdown states | `Clear item search`, `All ({n})`, `No matching items tracked at this premise.`, `+ Add`, `· Priced in both months`, `· Priced in {ym2} only`, `· Last RM {val}`, `Showing {n} items`, `Done` | `Padam carian item`, `Semua ({n})`, `Tiada item sepadan dijejak di premis ini.`, `+ Tambah`, `· Harga tersedia kedua-dua bulan`, `· Harga pada {ym2} sahaja`, `· Terakhir RM {val}`, `Menunjukkan {n} item`, `Selesai` |
| Empty cart state | `Your grocery cart is empty` / `Your meal order is empty` / Search {items} above or choose a preset {cart} (**Household (Low-Income)**, **Household (High-Income)**, **Single Renter**, or **University Student**) tailored to this {premise}. | `Troli runcit anda kosong` / `Pesanan makanan anda kosong` / Cari {items} di atas atau pilih pratetap {cart} (**Isi Rumah (Pendapatan Rendah)**, **Isi Rumah (Pendapatan Tinggi)**, **Penyewa Bujang**, atau **Pelajar Universiti**) yang disesuaikan untuk {premise} ini. |
| Cart row controls & labels | `N/A`, `Decrease quantity`, `Increase quantity`, `No Data`, `Unmatched`, `Remove {name}` | `T/B`, `Kurangkan kuantiti`, `Tambah kuantiti`, `Tiada Data`, `Tiada padanan`, `Buang {name}` |
| Hero card | `matched cart total in {ym2}`, `{m} / {t} items matched between {ym1} and {ym2}`, `· {n} smoothed via multi-month avg`, `· {n} via district median`, `· {n} via state avg`, `· {n} via regional median` | `jumlah troli sepadan pada {ym2}`, `{m} / {t} item sepadan antara {ym1} dan {ym2}`, `· {n} dilancarkan melalui purata berbilang bulan`, `· {n} melalui median daerah`, `· {n} melalui purata negeri`, `· {n} melalui median wilayah` |
| KPI Strip | `Baseline ({ym1})`, `Same {n} matched items`, `Cart Price Change`, `Monthly comparison`, `Ringgit Difference`, `Monthly avg KPDN prices` | `Asas ({ym1})`, `{n} item sepadan yang sama`, `Perubahan Harga Troli`, `Perbandingan bulanan`, `Perbezaan Ringgit`, `Harga purata bulanan KPDN` |
| `PriceCatcherChart.vue` | `Monthly Cart Price Progression`, `{m}/{t} items`, `· {e} est.`, `Select two different months to view monthly cart price progression.`, `Monthly PriceCatcher cart value from {from} to {to}` | `Perkembangan Harga Troli Bulanan`, `{m}/{t} item`, `· {e} angg.`, `Pilih dua bulan yang berbeza untuk melihat perkembangan harga troli bulanan.`, `Nilai troli bulanan PriceCatcher dari {from} hingga {to}` |

---

## 7. File-by-File Implementation Roadmap

### Phase 1 — Core Locale State, i18n Engine & Header Toggle
1. **Create `src/state/localeState.ts`:** Reactive `locale` ref (`'en' | 'ms'`), `setLocale()`, `initLocale()`, `localStorage` persistence, and `<html lang>` sync.
2. **Create `src/i18n/index.ts`:** Typed `createTranslator`, interpolation, pluralization, localized month names, period formatting, span formatting, date formatting, and `pickCategoryText(node)`.
3. **Create `src/i18n/common.ts` & update [`src/seo/routeSeoContent.ts`](file:///d:/sources/malaysia-inflation-calc/src/seo/routeSeoContent.ts):** Shared shell strings, DataSource citations, and `AboutFaq` labels in `src/i18n/common.ts`; keep bilingual `ROUTE_SEO_BY_LOCALE` + `getRouteSeoConfig(routeName, locale = 'en')` inside `routeSeoContent.ts` as pure Node-safe data (zero `localeState`/`window` imports) so [`vite.config.ts`](file:///d:/sources/malaysia-inflation-calc/vite.config.ts) static SEO prerendering runs cleanly.
4. **Update [`index.html`](file:///d:/sources/malaysia-inflation-calc/index.html) & [`src/main.ts`](file:///d:/sources/malaysia-inflation-calc/src/main.ts):** Add pre-mount `lang` init script and call `initLocale()`.
5. **Update [`src/router.ts`](file:///d:/sources/malaysia-inflation-calc/src/router.ts):** Sync `document.title`, `description`, `og:locale`, and social meta tags on both route navigation and `locale` changes.
6. **Update Shell Components:**
   - [`src/components/MainHeader.vue`](file:///d:/sources/malaysia-inflation-calc/src/components/MainHeader.vue) — add the `EN | BM` segmented toggle next to Dark / Light mode + localize `h1`, `intro`, and `aria-label`s.
   - [`src/components/SectionTabs.vue`](file:///d:/sources/malaysia-inflation-calc/src/components/SectionTabs.vue)
   - [`src/components/ReloadPrompt.vue`](file:///d:/sources/malaysia-inflation-calc/src/components/ReloadPrompt.vue)
   - [`src/components/DetailedInfo.vue`](file:///d:/sources/malaysia-inflation-calc/src/components/DetailedInfo.vue)
   - [`src/components/AboutFaq.vue`](file:///d:/sources/malaysia-inflation-calc/src/components/AboutFaq.vue)
   - [`src/components/DataSource.vue`](file:///d:/sources/malaysia-inflation-calc/src/components/DataSource.vue)

### Phase 2 — Simple Calculator & Shared Info/Chart Components
1. **Create `src/i18n/simple.ts`.**
2. **Update [`src/services/inflationService.ts`](file:///d:/sources/malaysia-inflation-calc/src/services/inflationService.ts):** Use reactive locale-aware month formatting (`getMonthNames(loc)`) for `formatSimplePeriodShort` & `getMonthlyCPISeries`, and replace all raw English `throw` strings (`'No Data'`, `'No data'`, `'Error'`, `'Error: Malaysia Part selection'`) with typed error codes in lockstep with [`Calculator.vue`](file:///d:/sources/malaysia-inflation-calc/src/components/Calculator.vue).
3. **Update Components:**
   - [`src/components/Calculator.vue`](file:///d:/sources/malaysia-inflation-calc/src/components/Calculator.vue)
   - [`src/components/Info/CpiInfo.vue`](file:///d:/sources/malaysia-inflation-calc/src/components/Info/CpiInfo.vue)
   - [`src/components/Info/InflationInfo.vue`](file:///d:/sources/malaysia-inflation-calc/src/components/Info/InflationInfo.vue)
   - [`src/components/Info/InflationLineChart.vue`](file:///d:/sources/malaysia-inflation-calc/src/components/Info/InflationLineChart.vue)

### Phase 3 — Detailed Calculator (`/detailed`)
1. **Create `src/i18n/detailed.ts`** (kept strictly inside the `/detailed` lazy chunk).
2. **Update [`src/services/detailedInflationService.ts`](file:///d:/sources/malaysia-inflation-calc/src/services/detailedInflationService.ts):** Replace static `MONTH_NAMES`, `LEVEL_LABELS`, and `LEVEL_LONG_LABELS` usages with locale-aware getters, plus locale-aware chart labels and `getParentBenchmarkCode` label formatting (`descBm` primary in BM).
3. **Update Components:**
   - [`src/components/Detailed/McoicopPicker.vue`](file:///d:/sources/malaysia-inflation-calc/src/components/Detailed/McoicopPicker.vue) (primary/secondary EN↔BM swap on dropdowns, search results, breadcrumbs, and active summary).
   - [`src/components/Detailed/DetailedCalculator.vue`](file:///d:/sources/malaysia-inflation-calc/src/components/Detailed/DetailedCalculator.vue)
   - [`src/components/Info/DetailedCpiInfo.vue`](file:///d:/sources/malaysia-inflation-calc/src/components/Info/DetailedCpiInfo.vue)

### Phase 4 — Advanced Calculator (`/advanced`: Custom CPI Basket, Save/Share & PriceCatcher)
1. **Create `src/i18n/advanced.ts`** (kept strictly inside the `/advanced` lazy chunk).
2. **Update Services:**
   - [`src/services/advancedBasketService.ts`](file:///d:/sources/malaysia-inflation-calc/src/services/advancedBasketService.ts) (locale-aware `ADVANCED_LEVEL_LABELS`, `BASKET_PRESETS` getter, parent paths, and monthly chart labels).
   - [`src/services/basketPersistenceService.ts`](file:///d:/sources/malaysia-inflation-calc/src/services/basketPersistenceService.ts) (locale-aware PNG receipt card, CSV headers, default basket names, typed import error codes).
   - [`src/services/priceCatcherService.ts`](file:///d:/sources/malaysia-inflation-calc/src/services/priceCatcherService.ts) (locale-aware `PRICE_CATCHER_PRESETS` getter, chart labels, `'west' | 'east'` region badges, typed load error codes).
3. **Update Components:**
   - [`src/views/AdvancedCalculatorView.vue`](file:///d:/sources/malaysia-inflation-calc/src/views/AdvancedCalculatorView.vue)
   - [`src/components/Advanced/CustomBasketCalculator.vue`](file:///d:/sources/malaysia-inflation-calc/src/components/Advanced/CustomBasketCalculator.vue)
   - [`src/components/Advanced/BasketCategoryAdder.vue`](file:///d:/sources/malaysia-inflation-calc/src/components/Advanced/BasketCategoryAdder.vue)
   - [`src/components/Advanced/BasketBreakdownTable.vue`](file:///d:/sources/malaysia-inflation-calc/src/components/Advanced/BasketBreakdownTable.vue)
   - [`src/components/Advanced/BasketProgressionChart.vue`](file:///d:/sources/malaysia-inflation-calc/src/components/Advanced/BasketProgressionChart.vue)
   - [`src/components/Advanced/BasketSaveShareBar.vue`](file:///d:/sources/malaysia-inflation-calc/src/components/Advanced/BasketSaveShareBar.vue)
   - [`src/components/Advanced/PriceCatcherCalculator.vue`](file:///d:/sources/malaysia-inflation-calc/src/components/Advanced/PriceCatcherCalculator.vue)
   - [`src/components/Advanced/PriceCatcherChart.vue`](file:///d:/sources/malaysia-inflation-calc/src/components/Advanced/PriceCatcherChart.vue)

---

## 8. Verification Plan

1. **Type Safety & Build Integrity:**
   - Run `cmd /c "npm run build"` (`vue-tsc --noEmit && vite build`) to confirm:
     - Zero missing keys between `en` and `ms` dictionaries.
     - Static SEO prerendering (`dist/index.html`, `dist/detailed.html`, `dist/advanced.html`, `dist/404.html`) still succeeds cleanly.
     - Vite code-splitting keeps `src/i18n/detailed.ts` and `src/i18n/advanced.ts` out of the main Simple bundle.
2. **Manual UI & Persistence Testing (EN ↔ BM × Light ↔ Dark):**
   - Toggle `EN` / `BM` in `MainHeader` on `/`, `/detailed`, and `/advanced` (both Custom CPI Basket and PriceCatcher Cart, Groceries & Eateries).
   - Verify reload persistence via `localStorage.getItem('locale')` and `<html lang="ms">` / `<html lang="en">` updates, plus live `document.title` switching.
   - Verify responsive header layout at mobile (`360px`) and desktop (`1280px`) widths.
   - Verify monthly chart labels (`May`/`Aug`/`Oct`/`Dec` → `Mei`/`Ogo`/`Okt`/`Dis`), MCOICOP primary/secondary text swapping, out-of-range recovery banners, Save/Load/Share toasts, and exported PNG Receipt & CSV headers in both languages.
