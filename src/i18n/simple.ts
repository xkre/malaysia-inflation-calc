import { createTranslator } from '@/i18n'

const en = {
  'simple.typeLabel': 'Type',
  'simple.type.general': 'GI · General Inflation (1960 - 2025)',
  'simple.type.total': '00 · Overall CPI (1960 - 2026)',
  'simple.type.core': 'CO · Core CPI — Overall (2018 - 2026)',
  'simple.type.food': '01 · Food (1980 - 2026)',
  'simple.type.alcoholTobacco': '02 · Alcoholic Beverages and Tobacco (1980 - 2026)',
  'simple.type.clothing': '03 · Clothing and Footwear (1980 - 2026)',
  'simple.type.housing': '04 · Housing, Water, Electricity, Gas and Other Fuels (1980 - 2026)',
  'simple.type.furnishing':
    '05 · Furnishings, Households Equipment and Routine Household Maintenance (1980 - 2026)',
  'simple.type.health': '06 · Health (1980 - 2026)',
  'simple.type.transport': '07 · Transport (1980 - 2026)',
  'simple.type.communication': '08 · Communication (2003 - 2026)',
  'simple.type.recreative': '09 · Recreation Services and Culture (1980 - 2026)',
  'simple.type.education': '10 · Education (2003 - 2026)',
  'simple.type.restaurantHotels': '11 · Restaurants and Hotels (2003 - 2026)',
  'simple.type.insurance': '12 · Insurance & Financial Services (2010 - 2026)',
  'simple.type.misc': '13 · Miscellaneous Goods and Services (2003 - 2026)',
  'simple.type.bigMac': 'BM · Big Mac Index (2000 - 2026)',

  'simple.partLabel': 'Region / State / Group',
  'simple.group.macro': 'National & Macro Regions',
  'simple.group.demographic': 'By Strata & Income Group',
  'simple.group.states': 'States & Federal Territories',

  'simple.part.malaysia': 'Malaysia (National)',
  'simple.part.semenanjung': 'Semenanjung (Peninsular Malaysia)',
  'simple.part.sabahLabuan': 'Sabah & Labuan',
  'simple.part.sarawak': 'Sarawak',
  'simple.part.urban': 'Urban (Bandar)',
  'simple.part.rural': 'Rural (Luar Bandar)',
  'simple.part.lowIncome': 'Low-Income (< RM 3,000/mo)',
  'simple.part.sabah': 'Sabah (State)',
  'simple.part.sarawakState': 'Sarawak (State)',

  'simple.rangeYearly': 'Data available for selected region/group: {min} - {max}',
  'simple.rangeMonthly': 'Monthly data available: {min} - {max}',
  'simple.outOfRangeMonthly':
    'Monthly data for this selection is available from {min} to {max}.',
  'simple.outOfRangeYearly': 'Data for this selection is available from {min} to {max}.',
  'simple.setStartTo': 'Set start to {target}',
  'simple.setTargetTo': 'Set target to {target}',
  'simple.adjustRange': 'Adjust to {min} – {max}',

  'cpiInfo.metricCpi': 'CPI',
  'cpiInfo.metricCore': 'Core CPI',
  'cpiInfo.metricBigMac': 'Big Mac',
  'cpiInfo.periodBigMac': '{period} Big Mac Price',
  'cpiInfo.periodCore': '{period} Core CPI',
  'cpiInfo.periodCpi': '{period} CPI',
  'cpiInfo.noteCore':
    'Core CPI (Indeks Teras, 2010 = 100) excludes volatile fresh food and price-administered items (e.g. fuel & utility tariffs) to track underlying inflation.',
  'cpiInfo.noteLowIncome':
    'Low-Income CPI (2010 = 100) reflects expenditure weights of Malaysian households earning below RM 3,000/month.',
  'cpiInfo.noteStrata':
    'Strata CPI (2010 = 100) separates official DOSM price indices for Urban (Bandar) and Rural (Luar Bandar) households.',

  'inflInfo.period': 'Period',
  'inflInfo.yearSingular': '{n} year',
  'inflInfo.yearPlural': '{n} years',
  'inflInfo.cumulativeChange': 'Cumulative Change',
  'inflInfo.avgAnnualRate': 'Avg. Annual Rate',
  'inflInfo.inflation': 'Inflation',
  'inflInfo.colYear': 'Year',
  'inflInfo.colInflation': 'Inflation',
  'inflInfo.colEquivalent': 'Equivalent Value',
  'inflInfo.empty': 'No data available for the selected year range.',
} as const

const ms: Record<keyof typeof en, string> = {
  'simple.typeLabel': 'Jenis',
  'simple.type.general': 'IU · Inflasi Umum (1960 - 2025)',
  'simple.type.total': '00 · IHP Keseluruhan (1960 - 2026)',
  'simple.type.core': 'IT · IHP Teras — Keseluruhan (2018 - 2026)',
  'simple.type.food': '01 · Makanan & Minuman (1980 - 2026)',
  'simple.type.alcoholTobacco': '02 · Minuman Alkohol & Tembakau (1980 - 2026)',
  'simple.type.clothing': '03 · Pakaian & Kasut (1980 - 2026)',
  'simple.type.housing': '04 · Perumahan, Air, Elektrik, Gas & Bahan Api Lain (1980 - 2026)',
  'simple.type.furnishing':
    '05 · Hiasan, Perkakasan & Penyelenggaraan Isi Rumah (1980 - 2026)',
  'simple.type.health': '06 · Kesihatan (1980 - 2026)',
  'simple.type.transport': '07 · Pengangkutan (1980 - 2026)',
  'simple.type.communication': '08 · Maklumat & Komunikasi (2003 - 2026)',
  'simple.type.recreative': '09 · Rekreasi, Sukan & Kebudayaan (1980 - 2026)',
  'simple.type.education': '10 · Pendidikan (2003 - 2026)',
  'simple.type.restaurantHotels': '11 · Restoran & Perkhidmatan Penginapan (2003 - 2026)',
  'simple.type.insurance': '12 · Insurans & Perkhidmatan Kewangan (2010 - 2026)',
  'simple.type.misc':
    '13 · Penjagaan Diri, Perlindungan Sosial & Pelbagai Barangan & Perkhidmatan (2003 - 2026)',
  'simple.type.bigMac': 'Indeks Big Mac (2000 - 2026)',

  'simple.partLabel': 'Wilayah / Negeri / Kumpulan',
  'simple.group.macro': 'Kebangsaan & Wilayah Utama',
  'simple.group.demographic': 'Mengikut Strata & Kumpulan Pendapatan',
  'simple.group.states': 'Negeri & Wilayah Persekutuan',

  'simple.part.malaysia': 'Malaysia (Kebangsaan)',
  'simple.part.semenanjung': 'Semenanjung Malaysia',
  'simple.part.sabahLabuan': 'Sabah & W.P. Labuan',
  'simple.part.sarawak': 'Sarawak',
  'simple.part.urban': 'Bandar',
  'simple.part.rural': 'Luar Bandar',
  'simple.part.lowIncome': 'Berpendapatan Rendah (< RM 3,000/bln)',
  'simple.part.sabah': 'Sabah (Negeri)',
  'simple.part.sarawakState': 'Sarawak (Negeri)',

  'simple.rangeYearly': 'Data tersedia bagi wilayah/kumpulan dipilih: {min} - {max}',
  'simple.rangeMonthly': 'Data bulanan tersedia: {min} - {max}',
  'simple.outOfRangeMonthly': 'Data bulanan bagi pilihan ini tersedia dari {min} hingga {max}.',
  'simple.outOfRangeYearly': 'Data bagi pilihan ini tersedia dari {min} hingga {max}.',
  'simple.setStartTo': 'Tetapkan mula ke {target}',
  'simple.setTargetTo': 'Tetapkan sasaran ke {target}',
  'simple.adjustRange': 'Laraskan ke {min} – {max}',

  'cpiInfo.metricCpi': 'IHP',
  'cpiInfo.metricCore': 'IHP Teras',
  'cpiInfo.metricBigMac': 'Big Mac',
  'cpiInfo.periodBigMac': 'Harga Big Mac {period}',
  'cpiInfo.periodCore': 'IHP Teras {period}',
  'cpiInfo.periodCpi': 'IHP {period}',
  'cpiInfo.noteCore':
    'IHP Teras (Indeks Teras, 2010 = 100) mengecualikan makanan segar yang mudah rosak dan barangan harga ditadbir (cth. bahan api & tarif utiliti) bagi mengukur inflasi asas.',
  'cpiInfo.noteLowIncome':
    'IHP Berpendapatan Rendah (2010 = 100) mencerminkan wajaran perbelanjaan isi rumah Malaysia berpendapatan di bawah RM 3,000/bulan.',
  'cpiInfo.noteStrata':
    'IHP Strata (2010 = 100) memisahkan indeks harga rasmi DOSM bagi isi rumah Bandar dan Luar Bandar.',

  'inflInfo.period': 'Tempoh',
  'inflInfo.yearSingular': '{n} tahun',
  'inflInfo.yearPlural': '{n} tahun',
  'inflInfo.cumulativeChange': 'Perubahan Kumulatif',
  'inflInfo.avgAnnualRate': 'Kadar Purata Tahunan',
  'inflInfo.inflation': 'Inflasi',
  'inflInfo.colYear': 'Tahun',
  'inflInfo.colInflation': 'Inflasi',
  'inflInfo.colEquivalent': 'Nilai Setara',
  'inflInfo.empty': 'Tiada data tersedia bagi julat tahun yang dipilih.',
}

export const tSimple = createTranslator({ en, ms })
