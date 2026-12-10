export type SeoRouteKey = 'simple' | 'detailed' | 'advanced'

export interface FaqEntry {
  question: string
  answer: string
}

export interface FeatureHighlight {
  title: string
  description: string
}

export interface RouteSeoConfig {
  key: SeoRouteKey
  path: string
  url: string
  title: string
  description: string
  h1: string
  intro: string
  appName: string
  appAlternateName?: string
  guideHeading: string
  guideIntro: string
  highlights?: FeatureHighlight[]
  faqs: FaqEntry[]
}

export const SITE_ORIGIN = 'https://inflation-calc.xkre.me'

export const ROUTE_SEO: Record<SeoRouteKey, RouteSeoConfig> = {
  simple: {
    key: 'simple',
    path: '/',
    url: `${SITE_ORIGIN}/`,
    title: 'Malaysia Inflation Calculator (1960–2026) | MYR CPI & Purchasing Power',
    description:
      'Calculate the equivalent purchasing power of the Malaysian Ringgit (MYR) from 1960 to 2026 using official DOSM Consumer Price Index (CPI / IHP) data by division, state, urban/rural strata, low-income group, Core CPI, and Big Mac Index.',
    h1: 'Malaysia Inflation Calculator',
    intro:
      'Calculate the equivalent purchasing power of the Ringgit (MYR) between two time periods (1960–2026) using official Department of Statistics Malaysia (DOSM) CPI data across national, regional, 16 states, urban/rural strata, low-income households, Core CPI, and the Big Mac Index.',
    appName: 'Malaysia Inflation Calculator',
    appAlternateName: 'Kalkulator Inflasi Malaysia',
    guideHeading: 'About & Frequently Asked Questions',
    guideIntro:
      'Reference benchmarks and methodology behind Malaysia Ringgit purchasing power and Consumer Price Index (CPI / IHP) calculations.',
    faqs: [
      {
        question: 'How is Malaysian inflation calculated?',
        answer:
          'For Consumer Price Index (CPI / Indeks Harga Pengguna, base 2010 = 100), Core CPI, and Big Mac Index modes, equivalent purchasing power is calculated using the relative index ratio: Equivalent Value = Original Value × (CPI in Target Period / CPI in Starting Period). For General Headline Inflation (1960–2025), annual percentage inflation rates are compounded year by year.',
      },
      {
        question:
          'What is the difference between Simple, Detailed (329 categories), and Advanced calculators?',
        answer:
          'The Simple calculator covers General Headline Inflation (1960–2025), Headline & Core CPI, 13 COICOP 2018 divisions across Malaysia, 3 macro regions, Urban & Rural strata, Low-Income households (< RM 3,000/month), all 16 states & federal territories, plus The Economist Big Mac Index (2000–2026). The Detailed calculator drills down into all 329 granular MCOICOP 2018 categories (47 groups, 101 classes, and 181 subclasses) with yearly and monthly granularity. The Advanced calculator lets you build custom weighted CPI baskets or track actual KPDN PriceCatcher retail prices by premise and item.',
      },
      {
        question: 'Why do some states, strata, or categories have different available years?',
        answer:
          'Historical coverage follows official Department of Statistics Malaysia (DOSM) releases: National Overall CPI begins in 1960, major expenditure divisions begin in 1980 or 2003, macro regional series start in 2000, 16-state, Urban/Rural strata, Low-Income (< RM 3,000), and 3-digit to 5-digit MCOICOP datasets begin in 2010, and Core CPI begins in 2018. In 2024, DOSM also adopted the COICOP 2018 standard, separating Insurance & Financial Services into its own division.',
      },
      {
        question: 'Where does the data come from and how often is it updated?',
        answer:
          "Official CPI and PriceCatcher datasets are sourced directly from OpenDOSM and the Department of Statistics Malaysia (Jabatan Perangkaan Malaysia) monthly and annual publications, alongside KPDN retail price surveys. Long-term headline inflation incorporates World Bank records, and Big Mac Index prices come from The Economist's official Malaysia releases. Datasets are updated as new official releases are published.",
      },
      {
        question: 'Apa itu Kalkulator Inflasi Malaysia dan Indeks Harga Pengguna (IHP)?',
        answer:
          'Kalkulator Inflasi Malaysia ini membantu anda mengira perubahan kuasa beli Ringgit Malaysia (RM / MYR) antara dua tempoh masa berdasarkan data rasmi Indeks Harga Pengguna (IHP / CPI) daripada Jabatan Perangkaan Malaysia (DOSM). Anda boleh membandingkan nilai duit dulu dan sekarang mengikut kategori perbelanjaan, 16 negeri dan wilayah persekutuan, strata bandar/luar bandar, golongan berpendapatan rendah, 329 subkelas MCOICOP, atau bakul tersuai secara tahunan dan bulanan.',
      },
    ],
  },
  detailed: {
    key: 'detailed',
    path: '/detailed',
    url: `${SITE_ORIGIN}/detailed`,
    title: 'Detailed Malaysia CPI Calculator (329 Categories) | Malaysia Inflation Calculator',
    description:
      'Compare Malaysian Ringgit (MYR) purchasing power across 329 granular MCOICOP 2018 CPI groups, classes, and subclasses (yearly & monthly, 2010–2026) using official DOSM data.',
    h1: 'Detailed Malaysia CPI Calculator',
    intro:
      'Compare Malaysian Ringgit (MYR) purchasing power across all 329 granular MCOICOP 2018 categories—47 groups, 101 classes, and 181 subclasses—with yearly averages and monthly DOSM CPI data from 2010 to 2026.',
    appName: 'Detailed Malaysia CPI Calculator (329 Categories)',
    appAlternateName: 'Kalkulator IHP Terperinci Malaysia (MCOICOP 2018)',
    guideHeading: 'About the 329-Category MCOICOP CPI Calculator',
    guideIntro:
      'Explore item-level Malaysian inflation trends beyond broad expenditure divisions using official OpenDOSM 3-digit, 4-digit, and 5-digit MCOICOP 2018 datasets.',
    highlights: [
      {
        title: '3-Tier MCOICOP 2018 Hierarchy',
        description:
          'Browse or search 47 Groups (3-digit), 101 Classes (4-digit), and 181 Subclasses (5-digit) covering specific items from rice, chicken, and electricity to childcare, tuition, and vehicle maintenance.',
      },
      {
        title: 'Yearly Average & Exact Monthly Modes',
        description:
          'Switch between annual CPI averages (2010–2026) and exact month-to-month comparisons (Jan 2010 – Oct 2026) to inspect seasonal price swings and short-term inflation spikes.',
      },
      {
        title: 'Bilingual EN / BM Search & Benchmarking',
        description:
          'Search any category by code, English name, or Bahasa Melayu name, and compare its cumulative growth and annualised CAGR against its parent category and National Overall CPI.',
      },
    ],
    faqs: [
      {
        question: 'What are 3-digit, 4-digit, and 5-digit MCOICOP categories?',
        answer:
          'MCOICOP (Malaysia Classification of Individual Consumption According to Purpose) organizes the national CPI basket into nested tiers: 2-digit Divisions (13 broad categories), 3-digit Groups (47 sub-groups such as Food or Electricity & Gas), 4-digit Classes (101 mid-level categories), and 5-digit Subclasses (181 specific item groups such as Rice, Fresh Meat, or Outpatient Services).',
      },
      {
        question: 'Why do some MCOICOP subclasses only start after 2010?',
        answer:
          'Certain newly introduced or reclassified goods and services—such as specific digital services, streaming, or newly separated COICOP 2018 insurance and financial subcategories—were added by DOSM in later basket updates (for example 2016 or 2024). When a selected period falls outside a category’s published range, the calculator displays its exact valid date range with a one-click adjustment button.',
      },
      {
        question: 'How is the 2026 annual CPI figure calculated before the year ends?',
        answer:
          'For an in-progress calendar year like 2026, the Yearly (Avg) mode averages all published official monthly DOSM indices available year-to-date (Jan–Oct 2026). Switch to Monthly mode to compare exact individual months.',
      },
    ],
  },
  advanced: {
    key: 'advanced',
    path: '/advanced',
    url: `${SITE_ORIGIN}/advanced`,
    title: 'Advanced Custom CPI Basket & PriceCatcher Calculator | Malaysia Inflation Calculator',
    description:
      'Build a custom weighted Malaysian CPI basket across 342 MCOICOP 2018 categories (2D–5D, yearly & monthly) to measure your personal Ringgit inflation rate, or track real KPDN PriceCatcher retail prices (2022–2026).',
    h1: 'Advanced Custom CPI Basket & PriceCatcher',
    intro:
      'Build a custom weighted Malaysian CPI basket across 342 MCOICOP 2018 categories (2D–5D) to measure your personal Ringgit inflation rate, or track actual KPDN PriceCatcher retail prices by premise and item (2022–2026).',
    appName: 'Advanced Custom CPI Basket & PriceCatcher Calculator',
    appAlternateName: 'Kalkulator Bakul IHP Tersuai & PriceCatcher Malaysia',
    guideHeading: 'About Custom CPI Baskets & KPDN PriceCatcher Cart',
    guideIntro:
      'Official headline CPI reflects an average Malaysian household. The Advanced calculator lets you model your own spending mix or compare real retail shelf prices across Malaysia.',
    highlights: [
      {
        title: 'Personal Weighted CPI Basket (342 Categories)',
        description:
          'Combine any 2-digit divisions and 3D–5D MCOICOP categories using either percentage weights or exact RM monthly spend, start from Malaysian household presets, and compare your personal inflation against Headline CPI.',
      },
      {
        title: 'KPDN PriceCatcher Retail Cart (2022–2026)',
        description:
          'Select real surveyed supermarkets, hypermarkets, wet markets, and grocery premises across Malaysian states and districts to track actual monthly RM prices for everyday essentials.',
      },
      {
        title: 'Save, Load & Share Custom Baskets',
        description:
          'Save named baskets locally in your browser or generate a shareable URL and QR code so others can open your exact custom basket or PriceCatcher cart immediately.',
      },
    ],
    faqs: [
      {
        question: 'How is a custom weighted CPI basket inflation rate calculated?',
        answer:
          'Each item in your basket is weighted by its share of starting-period expenditure (either directly via Weight % or derived from your RM spend inputs). For each category, the calculator scales its allocation by (CPI in Target Period / CPI in Starting Period) and sums the re-priced components to derive your personal equivalent total, cumulative inflation percentage, and annualised CAGR.',
      },
      {
        question: 'What is KPDN PriceCatcher data and how does it differ from DOSM CPI?',
        answer:
          'DOSM CPI measures weighted index changes relative to a 2010 = 100 baseline across the whole economy. PriceCatcher—collected by Malaysia’s Ministry of Domestic Trade and Cost of Living (KPDN) and published on OpenDOSM—records actual ringgit (RM) retail prices of specific packaged and fresh items at individual surveyed stores from 2022 to 2026.',
      },
      {
        question: 'What does the fallback option in PriceCatcher Cart do?',
        answer:
          'Not every physical store is surveyed for every single item in every month. When district/state fallback is enabled, if your chosen premise has no recorded observation for an item in a specific month, the calculator uses the nearest available district or state median price for that item and clearly flags fallback items.',
      },
    ],
  },
}

export const getRouteSeoConfig = (routeName: unknown): RouteSeoConfig => {
  if (routeName === 'detailed') return ROUTE_SEO.detailed
  if (routeName === 'advanced') return ROUTE_SEO.advanced
  return ROUTE_SEO.simple
}
