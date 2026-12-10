/**
 * Compact, zero-dependency ISO/IEC 18004 QR Code encoder (Byte mode, EC Level L, Versions 1–14).
 * Supports share URLs up to 458 UTF-8 bytes and renders as a single crisp SVG path.
 */

interface VersionSpec {
  version: number
  totalCodewords: number
  ecPerBlock: number
  blocksG1: number
  dataG1: number
  blocksG2: number
  dataG2: number
  align: number[]
}

// EC Level L specifications for Versions 1–14 (ISO/IEC 18004 Table 9)
const VERSION_SPECS: VersionSpec[] = [
  { version: 1, totalCodewords: 26, ecPerBlock: 7, blocksG1: 1, dataG1: 19, blocksG2: 0, dataG2: 0, align: [] },
  { version: 2, totalCodewords: 44, ecPerBlock: 10, blocksG1: 1, dataG1: 34, blocksG2: 0, dataG2: 0, align: [6, 18] },
  { version: 3, totalCodewords: 70, ecPerBlock: 15, blocksG1: 1, dataG1: 55, blocksG2: 0, dataG2: 0, align: [6, 22] },
  { version: 4, totalCodewords: 100, ecPerBlock: 20, blocksG1: 1, dataG1: 80, blocksG2: 0, dataG2: 0, align: [6, 26] },
  { version: 5, totalCodewords: 134, ecPerBlock: 26, blocksG1: 1, dataG1: 108, blocksG2: 0, dataG2: 0, align: [6, 30] },
  { version: 6, totalCodewords: 172, ecPerBlock: 18, blocksG1: 2, dataG1: 68, blocksG2: 0, dataG2: 0, align: [6, 34] },
  { version: 7, totalCodewords: 196, ecPerBlock: 20, blocksG1: 2, dataG1: 78, blocksG2: 0, dataG2: 0, align: [6, 22, 38] },
  { version: 8, totalCodewords: 242, ecPerBlock: 24, blocksG1: 2, dataG1: 97, blocksG2: 0, dataG2: 0, align: [6, 24, 42] },
  { version: 9, totalCodewords: 292, ecPerBlock: 30, blocksG1: 2, dataG1: 116, blocksG2: 0, dataG2: 0, align: [6, 26, 46] },
  { version: 10, totalCodewords: 346, ecPerBlock: 18, blocksG1: 2, dataG1: 68, blocksG2: 2, dataG2: 69, align: [6, 28, 50] },
  { version: 11, totalCodewords: 404, ecPerBlock: 20, blocksG1: 4, dataG1: 81, blocksG2: 0, dataG2: 0, align: [6, 30, 54] },
  { version: 12, totalCodewords: 466, ecPerBlock: 24, blocksG1: 2, dataG1: 92, blocksG2: 2, dataG2: 93, align: [6, 32, 58] },
  { version: 13, totalCodewords: 532, ecPerBlock: 26, blocksG1: 4, dataG1: 107, blocksG2: 0, dataG2: 0, align: [6, 34, 62] },
  { version: 14, totalCodewords: 581, ecPerBlock: 30, blocksG1: 3, dataG1: 115, blocksG2: 1, dataG2: 116, align: [6, 26, 46, 66] },
]

// GF(256) exp/log tables with primitive polynomial 0x11d
const GF_EXP = new Uint8Array(512)
const GF_LOG = new Uint8Array(256)
{
  let x = 1
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x
    GF_LOG[x] = i
    x <<= 1
    if (x & 0x100) x ^= 0x11d
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255]
  }
}

const gfMul = (a: number, b: number): number =>
  a === 0 || b === 0 ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]]

const rsGeneratorPoly = (degree: number): Uint8Array => {
  let poly = new Uint8Array([1])
  for (let i = 0; i < degree; i++) {
    const next = new Uint8Array(poly.length + 1)
    const factor = GF_EXP[i]
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j]
      next[j + 1] ^= gfMul(poly[j], factor)
    }
    poly = next
  }
  return poly
}

const rsComputeEc = (data: Uint8Array, ecCount: number): Uint8Array => {
  const gen = rsGeneratorPoly(ecCount)
  const rem = new Uint8Array(ecCount)
  for (let i = 0; i < data.length; i++) {
    const factor = data[i] ^ rem[0]
    rem.copyWithin(0, 1)
    rem[ecCount - 1] = 0
    for (let j = 0; j < ecCount; j++) {
      rem[j] ^= gfMul(gen[j + 1], factor)
    }
  }
  return rem
}

const computeFormatBits = (mask: number): number => {
  // EC Level L = 01 (2 bits) + mask (3 bits)
  const data = (0b01 << 3) | (mask & 0b111)
  let rem = data << 10
  for (let i = 14; i >= 10; i--) {
    if ((rem >> i) & 1) rem ^= 0x537 << (i - 10)
  }
  return ((data << 10) | rem) ^ 0x5412
}

const computeVersionBits = (version: number): number => {
  let rem = version << 12
  for (let i = 17; i >= 12; i--) {
    if ((rem >> i) & 1) rem ^= 0x1f25 << (i - 12)
  }
  return (version << 12) | rem
}

const maskFn = (mask: number, r: number, c: number): boolean => {
  switch (mask) {
    case 0: return (r + c) % 2 === 0
    case 1: return r % 2 === 0
    case 2: return c % 3 === 0
    case 3: return (r + c) % 3 === 0
    case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0
    case 5: return ((r * c) % 2) + ((r * c) % 3) === 0
    case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0
    default: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0
  }
}

const evaluatePenalty = (grid: boolean[][]): number => {
  const n = grid.length
  let score = 0

  // Rule 1: 5+ consecutive same-color modules in rows/cols
  for (let r = 0; r < n; r++) {
    let runLen = 1
    for (let c = 1; c < n; c++) {
      if (grid[r][c] === grid[r][c - 1]) {
        runLen++
      } else {
        if (runLen >= 5) score += 3 + (runLen - 5)
        runLen = 1
      }
    }
    if (runLen >= 5) score += 3 + (runLen - 5)
  }
  for (let c = 0; c < n; c++) {
    let runLen = 1
    for (let r = 1; r < n; r++) {
      if (grid[r][c] === grid[r - 1][c]) {
        runLen++
      } else {
        if (runLen >= 5) score += 3 + (runLen - 5)
        runLen = 1
      }
    }
    if (runLen >= 5) score += 3 + (runLen - 5)
  }

  // Rule 2: 2x2 blocks
  for (let r = 0; r < n - 1; r++) {
    for (let c = 0; c < n - 1; c++) {
      const v = grid[r][c]
      if (v === grid[r][c + 1] && v === grid[r + 1][c] && v === grid[r + 1][c + 1]) {
        score += 3
      }
    }
  }

  // Rule 4: Dark ratio deviation from 50%
  let dark = 0
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (grid[r][c]) dark++
    }
  }
  const pct = (dark * 100) / (n * n)
  const k = Math.floor(Math.abs(pct - 50) / 5)
  score += k * 10

  return score
}

export interface QrMatrix {
  size: number
  version: number
  modules: boolean[][]
}

export const generateQrMatrix = (text: string): QrMatrix | null => {
  const bytes = new TextEncoder().encode(text)

  // Pick smallest version whose data capacity fits Byte-mode header + payload
  const spec = VERSION_SPECS.find((s) => {
    const dataCodewords = s.blocksG1 * s.dataG1 + s.blocksG2 * s.dataG2
    const charCountBits = s.version <= 9 ? 8 : 16
    const neededBits = 4 + charCountBits + bytes.length * 8
    return neededBits <= dataCodewords * 8
  })
  if (!spec) return null

  const totalDataCodewords = spec.blocksG1 * spec.dataG1 + spec.blocksG2 * spec.dataG2
  const charCountBits = spec.version <= 9 ? 8 : 16

  // Build bit buffer
  const bits: number[] = []
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1)
  }

  pushBits(0b0100, 4) // Byte mode indicator
  pushBits(bytes.length, charCountBits)
  for (let i = 0; i < bytes.length; i++) pushBits(bytes[i], 8)

  // Terminator (up to 4 zeros) + byte alignment
  const maxBits = totalDataCodewords * 8
  const termLen = Math.min(4, maxBits - bits.length)
  for (let i = 0; i < termLen; i++) bits.push(0)
  while (bits.length % 8 !== 0) bits.push(0)

  const dataBytes = new Uint8Array(totalDataCodewords)
  const writtenBytes = bits.length / 8
  for (let i = 0; i < writtenBytes; i++) {
    let b = 0
    for (let j = 0; j < 8; j++) b = (b << 1) | bits[i * 8 + j]
    dataBytes[i] = b
  }
  // Pad bytes alternating 0xEC / 0x11
  for (let i = writtenBytes; i < totalDataCodewords; i++) {
    dataBytes[i] = (i - writtenBytes) % 2 === 0 ? 0xec : 0x11
  }

  // Split into RS blocks & interleave
  const dataBlocks: Uint8Array[] = []
  const ecBlocks: Uint8Array[] = []
  let offset = 0

  for (let b = 0; b < spec.blocksG1; b++) {
    const slice = dataBytes.subarray(offset, offset + spec.dataG1)
    offset += spec.dataG1
    dataBlocks.push(slice)
    ecBlocks.push(rsComputeEc(slice, spec.ecPerBlock))
  }
  for (let b = 0; b < spec.blocksG2; b++) {
    const slice = dataBytes.subarray(offset, offset + spec.dataG2)
    offset += spec.dataG2
    dataBlocks.push(slice)
    ecBlocks.push(rsComputeEc(slice, spec.ecPerBlock))
  }

  const finalCodewords: number[] = []
  const maxDataLen = Math.max(spec.dataG1, spec.dataG2)
  for (let i = 0; i < maxDataLen; i++) {
    for (const blk of dataBlocks) {
      if (i < blk.length) finalCodewords.push(blk[i])
    }
  }
  for (let i = 0; i < spec.ecPerBlock; i++) {
    for (const ec of ecBlocks) {
      finalCodewords.push(ec[i])
    }
  }

  // Initialize module grid & function-module reservation mask
  const size = spec.version * 4 + 17
  const baseModules: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false))
  const isFunction: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false))

  const setFunc = (r: number, c: number, dark: boolean) => {
    if (r >= 0 && r < size && c >= 0 && c < size) {
      baseModules[r][c] = dark
      isFunction[r][c] = true
    }
  }

  // Finder patterns + separators
  const drawFinder = (top: number, left: number) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = top + dr
        const c = left + dc
        if (r < 0 || r >= size || c < 0 || c >= size) continue
        const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6
        const dark =
          inOuter &&
          (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4))
        setFunc(r, c, dark)
      }
    }
  }
  drawFinder(0, 0)
  drawFinder(0, size - 7)
  drawFinder(size - 7, 0)

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    setFunc(6, i, i % 2 === 0)
    setFunc(i, 6, i % 2 === 0)
  }

  // Alignment patterns
  for (const ar of spec.align) {
    for (const ac of spec.align) {
      if (isFunction[ar][ac]) continue
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const dark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1
          setFunc(ar + dr, ac + dc, dark)
        }
      }
    }
  }

  // Dark module & reserve format info areas
  setFunc(size - 8, 8, true)
  for (let i = 0; i < 9; i++) {
    if (!isFunction[8][i]) setFunc(8, i, false)
    if (!isFunction[i][8]) setFunc(i, 8, false)
  }
  for (let i = 0; i < 8; i++) {
    setFunc(8, size - 1 - i, false)
  }
  for (let i = 0; i < 7; i++) {
    setFunc(size - 1 - i, 8, false)
  }

  // Version info (V7+)
  if (spec.version >= 7) {
    const vBits = computeVersionBits(spec.version)
    for (let i = 0; i < 18; i++) {
      const dark = ((vBits >> i) & 1) === 1
      const a = Math.floor(i / 3)
      const b = size - 11 + (i % 3)
      setFunc(a, b, dark)
      setFunc(b, a, dark)
    }
  }

  // Place data + EC bits in zigzag columns
  let bitIdx = 0
  const totalBits = finalCodewords.length * 8
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5
    const upward = ((right + 1) & 2) === 0
    for (let vert = 0; vert < size; vert++) {
      const r = upward ? size - 1 - vert : vert
      for (let j = 0; j < 2; j++) {
        const c = right - j
        if (!isFunction[r][c]) {
          let dark = false
          if (bitIdx < totalBits) {
            dark = ((finalCodewords[bitIdx >> 3] >> (7 - (bitIdx & 7))) & 1) === 1
            bitIdx++
          }
          baseModules[r][c] = dark
        }
      }
    }
  }

  const writeFormat = (grid: boolean[][], mask: number) => {
    const fmt = computeFormatBits(mask)
    for (let i = 0; i <= 5; i++) grid[8][i] = ((fmt >> (14 - i)) & 1) === 1
    grid[8][7] = ((fmt >> 8) & 1) === 1
    grid[8][8] = ((fmt >> 7) & 1) === 1
    grid[7][8] = ((fmt >> 6) & 1) === 1
    for (let i = 9; i < 15; i++) grid[14 - i][8] = ((fmt >> (14 - i)) & 1) === 1

    for (let i = 0; i < 8; i++) grid[8][size - 1 - i] = ((fmt >> i) & 1) === 1
    for (let i = 0; i < 7; i++) grid[size - 1 - i][8] = ((fmt >> (14 - i)) & 1) === 1
  }

  // Evaluate all 8 masks and pick the lowest penalty
  let bestGrid: boolean[][] | null = null
  let bestScore = Infinity
  for (let m = 0; m < 8; m++) {
    const cand = baseModules.map((row, r) =>
      row.map((val, c) => (isFunction[r][c] ? val : maskFn(m, r, c) ? !val : val))
    )
    writeFormat(cand, m)
    const sc = evaluatePenalty(cand)
    if (sc < bestScore) {
      bestScore = sc
      bestGrid = cand
    }
  }

  return {
    size,
    version: spec.version,
    modules: bestGrid!,
  }
}

export const qrMatrixToSvgPath = (qr: QrMatrix, quietZone = 4): string => {
  const parts: string[] = []
  for (let r = 0; r < qr.size; r++) {
    for (let c = 0; c < qr.size; c++) {
      if (qr.modules[r][c]) {
        parts.push(`M${c + quietZone},${r + quietZone}h1v1h-1z`)
      }
    }
  }
  return parts.join('')
}
