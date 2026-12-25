export type SeoRouteKey = 'simple' | 'detailed' | 'advanced'
export type SeoLocale = 'en' | 'ms'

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

export const ROUTE_SEO_BY_LOCALE: Record<SeoLocale, Record<SeoRouteKey, RouteSeoConfig>> = {
  en: {
    simple: {
      key: 'simple',
      path: '/',
      url: `${SITE_ORIGIN}/`,
      title: 'Malaysia Inflation Calculator (1960–2026) | MYR CPI',
      description:
        'Calculate Malaysian Ringgit (MYR) purchasing power from 1960–2026 using official DOSM CPI data by state, division, strata, Core CPI, and Big Mac Index.',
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
      title: 'Detailed Malaysia CPI Calculator (329 Categories) | MYR',
      description:
        'Compare Malaysian Ringgit (MYR) purchasing power across 329 MCOICOP 2018 CPI groups, classes, and subclasses (2010–2026, yearly & monthly) from DOSM.',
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
            'Switch between annual CPI averages (2010–2026) and exact month-to-month comparisons (Jan 2010 – Nov 2026) to inspect seasonal price swings and short-term inflation spikes.',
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
            'MCOICOP (Malaysia Classification of Individual Consumption According to Purpose) organizes the national CPI basket into nested tiers: 2-digit Divisions (13 broad categories), 3-digit Groups (47 sub-groups such as Food at home or Electricity, gas & fuel), 4-digit Classes (101 mid-level categories), and 5-digit Subclasses (181 specific item groups such as Cereals, Bread & bakery products, or Other outpatient dental services).',
        },
        {
          question: 'Why do some MCOICOP subclasses only start after 2010?',
          answer:
            'Certain newly introduced or reclassified goods and services—such as specific digital services, streaming, or newly separated COICOP 2018 insurance and financial subcategories—were added by DOSM in later basket updates (for example 2016 or 2024). When a selected period falls outside a category’s published range, the calculator displays its exact valid date range with a one-click adjustment button.',
        },
        {
          question: 'How is the 2026 annual CPI figure calculated before the year ends?',
          answer:
            'For an in-progress calendar year like 2026, the Yearly (Avg) mode averages all published official monthly DOSM indices available year-to-date (Jan–Nov 2026). Switch to Monthly mode to compare exact individual months.',
        },
      ],
    },
    advanced: {
      key: 'advanced',
      path: '/advanced',
      url: `${SITE_ORIGIN}/advanced`,
      title: 'Custom CPI Basket & PriceCatcher | Malaysia Inflation',
      description:
        'Build a custom weighted Malaysian CPI basket (342 MCOICOP categories) or track real KPDN PriceCatcher retail prices (2022–2026) to measure inflation.',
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
  },
  ms: {
    simple: {
      key: 'simple',
      path: '/',
      url: `${SITE_ORIGIN}/`,
      title: 'Kalkulator Inflasi Malaysia (1960–2026) | IHP MYR',
      description:
        'Kira kuasa beli Ringgit Malaysia (MYR) dari 1960–2026 guna data rasmi IHP DOSM mengikut negeri, bahagian, strata, IHP Teras, dan Indeks Big Mac.',
      h1: 'Kalkulator Inflasi Malaysia',
      intro:
        'Kira nilai kuasa beli setara Ringgit Malaysia (MYR) antara dua tempoh masa (1960–2026) menggunakan data rasmi IHP Jabatan Perangkaan Malaysia (DOSM) merangkumi peringkat kebangsaan, wilayah, 16 negeri, strata bandar/luar bandar, isi rumah berpendapatan rendah, IHP Teras, dan Indeks Big Mac.',
      appName: 'Kalkulator Inflasi Malaysia',
      appAlternateName: 'Malaysia Inflation Calculator',
      guideHeading: 'Mengenai & Soalan Lazim',
      guideIntro:
        'Penanda aras rujukan dan metodologi di sebalik pengiraan kuasa beli Ringgit Malaysia serta Indeks Harga Pengguna (IHP / CPI).',
      faqs: [
        {
          question: 'Bagaimanakah inflasi Malaysia dikira?',
          answer:
            'Bagi mod Indeks Harga Pengguna (IHP / CPI, asas 2010 = 100), IHP Teras, dan Indeks Big Mac, kuasa beli setara dikira menggunakan nisbah indeks relatif: Nilai Setara = Nilai Asal × (IHP Tempoh Sasaran / IHP Tempoh Mula). Bagi Inflasi Umum (1960–2025), kadar peratusan inflasi tahunan dikompaun dari tahun ke tahun.',
        },
        {
          question: 'Apakah perbezaan antara kalkulator Ringkas, Terperinci (329 kategori), dan Lanjutan?',
          answer:
            'Kalkulator Ringkas merangkumi Inflasi Umum (1960–2025), IHP Keseluruhan & IHP Teras, 13 bahagian COICOP 2018 di seluruh Malaysia, 3 wilayah utama, strata Bandar & Luar Bandar, isi rumah Berpendapatan Rendah (< RM 3,000/bulan), kesemua 16 negeri & wilayah persekutuan, serta Indeks Big Mac The Economist (2000–2026). Kalkulator Terperinci memperincikan kesemua 329 kategori MCOICOP 2018 (47 kumpulan, 101 kelas, dan 181 subkelas) secara tahunan dan bulanan. Kalkulator Lanjutan membolehkan anda membina bakul IHP berwajaran tersuai atau menjejak harga runcit sebenar PriceCatcher KPDN mengikut premis dan barangan.',
        },
        {
          question: 'Mengapakah sesetengah negeri, strata, atau kategori mempunyai julat tahun yang berbeza?',
          answer:
            'Liputan sejarah mengikut penerbitan rasmi Jabatan Perangkaan Malaysia (DOSM): IHP Keseluruhan Kebangsaan bermula pada 1960, bahagian perbelanjaan utama bermula pada 1980 atau 2003, siri wilayah makro bermula pada 2000, data 16 negeri, strata Bandar/Luar Bandar, Berpendapatan Rendah (< RM 3,000), serta MCOICOP 3 hingga 5 digit bermula pada 2010, manakala IHP Teras bermula pada 2018. Pada tahun 2024, DOSM turut mengguna pakai piawaian COICOP 2018 yang mengasingkan Insurans & Perkhidmatan Kewangan sebagai bahagian tersendiri.',
        },
        {
          question: 'Dari manakah sumber data diperoleh dan sekerap manakah ia dikemas kini?',
          answer:
            'Set data rasmi IHP dan PriceCatcher diperoleh daripada OpenDOSM serta penerbitan bulanan dan tahunan Jabatan Perangkaan Malaysia (DOSM), di samping tinjauan harga runcit KPDN. Inflasi umum jangka panjang menggabungkan rekod Bank Dunia, manakala harga Indeks Big Mac diperoleh daripada terbitan rasmi Malaysia oleh The Economist. Set data dikemas kini setiap kali penerbitan rasmi baharu dikeluarkan.',
        },
        {
          question: 'Apakah itu Kalkulator Inflasi Malaysia dan Indeks Harga Pengguna (IHP)?',
          answer:
            'Kalkulator Inflasi Malaysia ini membantu anda mengira perubahan kuasa beli Ringgit Malaysia (RM / MYR) antara dua tempoh masa berdasarkan data rasmi Indeks Harga Pengguna (IHP / CPI) daripada Jabatan Perangkaan Malaysia (DOSM). Anda boleh membandingkan nilai duit dulu dan sekarang mengikut kategori perbelanjaan, 16 negeri dan wilayah persekutuan, strata bandar/luar bandar, golongan berpendapatan rendah, 329 subkelas MCOICOP, atau bakul tersuai secara tahunan dan bulanan.',
        },
      ],
    },
    detailed: {
      key: 'detailed',
      path: '/detailed',
      url: `${SITE_ORIGIN}/detailed`,
      title: 'Kalkulator IHP Terperinci Malaysia (329 Kategori)',
      description:
        'Bandingkan kuasa beli Ringgit Malaysia merentasi 329 kumpulan, kelas, dan subkelas IHP MCOICOP 2018 (2010–2026, tahunan & bulanan) daripada DOSM.',
      h1: 'Kalkulator IHP Terperinci Malaysia',
      intro:
        'Bandingkan kuasa beli Ringgit Malaysia (MYR) merentasi kesemua 329 kategori terperinci MCOICOP 2018—47 kumpulan, 101 kelas, dan 181 subkelas—dengan purata tahunan dan data IHP bulanan DOSM dari 2010 hingga 2026.',
      appName: 'Kalkulator IHP Terperinci Malaysia (329 Kategori)',
      appAlternateName: 'Detailed Malaysia CPI Calculator (329 Categories)',
      guideHeading: 'Mengenai Kalkulator IHP 329 Kategori MCOICOP',
      guideIntro:
        'Terokai trend inflasi Malaysia pada peringkat barangan melangkaui bahagian perbelanjaan umum menggunakan set data rasmi OpenDOSM MCOICOP 2018 3-digit, 4-digit, dan 5-digit.',
      highlights: [
        {
          title: 'Hierarki 3 Peringkat MCOICOP 2018',
          description:
            'Layari atau cari 47 Kumpulan (3-digit), 101 Kelas (4-digit), dan 181 Subkelas (5-digit) merangkumi barangan khusus daripada beras, ayam, dan elektrik hinggalah penjagaan kanak-kanak, tuisyen, dan penyelenggaraan kenderaan.',
        },
        {
          title: 'Mod Purata Tahunan & Bulanan Tepat',
          description:
            'Tukar antara purata IHP tahunan (2010–2026) dan perbandingan bulan ke bulan tepat (Jan 2010 – Nov 2026) untuk melihat perubahan harga bermusim dan lonjakan inflasi jangka pendek.',
        },
        {
          title: 'Carian Dwibahasa EN / BM & Penanda Aras',
          description:
            'Cari mana-mana kategori mengikut kod, nama Bahasa Inggeris, atau nama Bahasa Melayu, serta bandingkan pertumbuhan kumulatif dan kadar tahunan (CAGR) dengan kategori induk dan IHP Keseluruhan Kebangsaan.',
        },
      ],
      faqs: [
        {
          question: 'Apakah kategori MCOICOP 3-digit, 4-digit, dan 5-digit?',
          answer:
            'MCOICOP (Malaysia Classification of Individual Consumption According to Purpose) menyusun bakul IHP kebangsaan kepada peringkat bertingkat: Bahagian 2-digit (13 kategori umum), Kumpulan 3-digit (47 subkumpulan seperti Makanan di rumah atau Elektrik, gas & bahan api), Kelas 4-digit (101 kategori pertengahan), dan Subkelas 5-digit (181 kumpulan barangan khusus seperti Bijirin, Roti & produk bakeri, atau Perkhidmatan pergigian pesakit luar yang lain).',
        },
        {
          question: 'Mengapakah sesetengah subkelas MCOICOP hanya bermula selepas 2010?',
          answer:
            'Sesetengah barangan dan perkhidmatan baharu atau yang dikelaskan semula—seperti perkhidmatan digital, penstriman, atau subkategori insurans dan kewangan COICOP 2018 yang baru diasingkan—telah ditambah oleh DOSM dalam kemas kini bakul kemudian (contohnya 2016 atau 2024). Apabila tempoh dipilih berada di luar julat penerbitan kategori tersebut, kalkulator akan memaparkan julat tarikh sah sebenar dengan butang pelarasan satu klik.',
        },
        {
          question: 'Bagaimanakah angka IHP tahunan 2026 dikira sebelum tahun berakhir?',
          answer:
            'Bagi tahun kalendar yang masih berjalan seperti 2026, mod Tahunan (Purata) mempuratakan semua indeks bulanan rasmi DOSM yang tersedia setakat tahun ini (Jan–Nov 2026). Tukar kepada mod Bulanan untuk membandingkan bulan individu secara tepat.',
        },
      ],
    },
    advanced: {
      key: 'advanced',
      path: '/advanced',
      url: `${SITE_ORIGIN}/advanced`,
      title: 'Bakul IHP Tersuai & PriceCatcher | Inflasi Malaysia',
      description:
        'Bina bakul IHP Malaysia berwajaran tersuai (342 kategori MCOICOP) atau jejak harga runcit sebenar PriceCatcher KPDN (2022–2026) mengikut premis.',
      h1: 'Bakul IHP Tersuai & PriceCatcher Lanjutan',
      intro:
        'Bina bakul IHP Malaysia berwajaran tersuai merentasi 342 kategori MCOICOP 2018 (2D–5D) untuk mengukur kadar inflasi Ringgit peribadi anda, atau jejak harga runcit sebenar PriceCatcher KPDN mengikut premis dan barangan (2022–2026).',
      appName: 'Kalkulator Lanjutan Bakul IHP Tersuai & PriceCatcher',
      appAlternateName: 'Advanced Custom CPI Basket & PriceCatcher Calculator',
      guideHeading: 'Mengenai Bakul IHP Tersuai & Troli PriceCatcher KPDN',
      guideIntro:
        'IHP keseluruhan rasmi mencerminkan purata isi rumah Malaysia. Kalkulator Lanjutan membolehkan anda memodelkan corak perbelanjaan sendiri atau membandingkan harga runcit sebenar di seluruh Malaysia.',
      highlights: [
        {
          title: 'Bakul IHP Berwajaran Peribadi (342 Kategori)',
          description:
            'Gabungkan mana-mana bahagian 2-digit dan kategori MCOICOP 3D–5D menggunakan wajaran peratusan atau perbelanjaan bulanan RM sebenar, mulakan daripada pratetap isi rumah Malaysia, dan bandingkan inflasi peribadi anda dengan IHP Keseluruhan.',
        },
        {
          title: 'Troli Runcit PriceCatcher KPDN (2022–2026)',
          description:
            'Pilih pasar raya, pasar raya besar, pasar basah, dan premis runcit sebenar yang ditinjau merentasi negeri dan daerah di Malaysia untuk menjejak harga bulanan RM sebenar bagi keperluan harian.',
        },
        {
          title: 'Simpan, Muat & Kongsi Bakul Tersuai',
          description:
            'Simpan bakul bernama secara tempatan dalam pelayar anda atau jana pautan boleh kongsi dan kod QR supaya orang lain dapat membuka bakul tersuai atau troli PriceCatcher anda serta-merta.',
        },
      ],
      faqs: [
        {
          question: 'Bagaimanakah kadar inflasi bakul IHP berwajaran tersuai dikira?',
          answer:
            'Setiap item dalam bakul anda diberi wajaran mengikut bahagian perbelanjaan tempoh mula (sama ada melalui Wajaran % atau diterbitkan daripada input perbelanjaan RM anda). Bagi setiap kategori, kalkulator menskalakan peruntukannya dengan (IHP Tempoh Sasaran / IHP Tempoh Mula) dan menjumlahkan komponen yang dinilai semula untuk menghasilkan jumlah setara peribadi, peratusan inflasi kumulatif, dan kadar tahunan (CAGR).',
        },
        {
          question: 'Apakah data PriceCatcher KPDN dan bagaimana ia berbeza daripada IHP DOSM?',
          answer:
            'IHP DOSM mengukur perubahan indeks berwajaran berbanding tahun asas 2010 = 100 merentasi seluruh ekonomi. PriceCatcher—dikumpul oleh Kementerian Perdagangan Dalam Negeri dan Kos Sara Hidup (KPDN) dan diterbitkan di OpenDOSM—merekodkan harga runcit sebenar dalam ringgit (RM) bagi barangan berbungkus dan segar khusus di premis tinjauan individu dari 2022 hingga 2026.',
        },
        {
          question: 'Apakah fungsi pilihan pelarasan sandaran dalam Troli PriceCatcher?',
          answer:
            'Bukan semua premis fizikal ditinjau bagi setiap item pada setiap bulan. Apabila sandaran daerah/negeri diaktifkan, jika premis pilihan anda tiada rekod bagi sesuatu item pada bulan tertentu, kalkulator menggunakan harga median daerah atau negeri terdekat yang ada dan menunjukkan tanda nilai anggaran telah digunakan.',
        },
      ],
    },
  },
}

export const ROUTE_SEO: Record<SeoRouteKey, RouteSeoConfig> = ROUTE_SEO_BY_LOCALE.en

export const getRouteSeoConfig = (
  routeName: unknown,
  loc: SeoLocale = 'en'
): RouteSeoConfig => {
  const dict = ROUTE_SEO_BY_LOCALE[loc]
  if (routeName === 'detailed') return dict.detailed
  if (routeName === 'advanced') return dict.advanced
  return dict.simple
}

export const buildSeoSchemas = (
  seo: RouteSeoConfig,
  loc: SeoLocale = 'en'
): Record<string, unknown>[] => {
  const iconUrl = `${SITE_ORIGIN}/icon-192x192.png`
  const ogCardUrl = `${SITE_ORIGIN}/og-card.png`
  const agentGuideUrl = `${SITE_ORIGIN}/agent.md`
  const isMs = loc === 'ms'
  const orgName = isMs ? 'Kalkulator Inflasi Malaysia' : 'Malaysia Inflation Calculator'
  const altSiteNames = isMs
    ? ['Malaysia Inflation Calculator', 'inflation-calc.xkre.me']
    : ['Kalkulator Inflasi Malaysia', 'inflation-calc.xkre.me']

  const webSiteSchema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: orgName,
    alternateName: altSiteNames,
    url: `${SITE_ORIGIN}/`,
    inLanguage: isMs ? 'ms-MY' : 'en-MY',
    publisher: {
      '@type': 'Organization',
      name: orgName,
      url: `${SITE_ORIGIN}/`,
      logo: {
        '@type': 'ImageObject',
        url: iconUrl,
        width: 192,
        height: 192,
      },
    },
  }

  const webAppSchema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: seo.appName,
    ...(seo.appAlternateName ? { alternateName: seo.appAlternateName } : {}),
    url: seo.url,
    image: ogCardUrl,
    description: seo.description,
    applicationCategory: 'FinanceApplication',
    operatingSystem: 'All',
    inLanguage: isMs ? 'ms-MY' : 'en-MY',
    isAccessibleForFree: true,
    softwareHelp: {
      '@type': 'CreativeWork',
      name: isMs
        ? 'Panduan Ejen AI & Dokumentasi Data (agent.md)'
        : 'AI Agent Guide & Data Documentation (agent.md)',
      url: agentGuideUrl,
      encodingFormat: 'text/markdown',
    },
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'MYR',
    },
    creator: {
      '@type': 'Organization',
      name: orgName,
      url: `${SITE_ORIGIN}/`,
      logo: {
        '@type': 'ImageObject',
        url: iconUrl,
        width: 192,
        height: 192,
      },
    },
  }

  const faqSchema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: seo.faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  }

  return [webSiteSchema, webAppSchema, faqSchema]
}
