/**
 * MochiSnap — Bộ sinh mã QR Code SVG thuần JS (ISO/IEC 18004, Model 2, EC Level M, V1–V6)
 * Chạy 100% offline/nội bộ, không gửi đường dẫn ra dịch vụ bên thứ 3.
 */

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
{
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
}

function gfMul(a, b) {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(ecLen) {
  let poly = [1];
  for (let i = 0; i < ecLen; i++) {
    const next = new Array(poly.length + 1).fill(0);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function rsRemainder(data, ecLen) {
  const gen = rsGeneratorPoly(ecLen);
  const res = new Uint8Array(ecLen);
  for (let i = 0; i < data.length; i++) {
    const factor = data[i] ^ res[0];
    for (let j = 0; j < ecLen - 1; j++) res[j] = res[j + 1];
    res[ecLen - 1] = 0;
    if (factor !== 0) {
      for (let j = 0; j < ecLen; j++) {
        res[j] ^= gfMul(gen[j + 1], factor);
      }
    }
  }
  return res;
}

// EC Level M specifications for Versions 1–6 (up to 106 UTF-8 bytes)
const VERSION_SPECS = [
  null,
  { size: 21, dataBytes: 16, ecPerBlock: 10, blocks: 1, align: [] },
  { size: 25, dataBytes: 28, ecPerBlock: 16, blocks: 1, align: [6, 18] },
  { size: 29, dataBytes: 44, ecPerBlock: 26, blocks: 1, align: [6, 22] },
  { size: 33, dataBytes: 64, ecPerBlock: 18, blocks: 2, align: [6, 26] },
  { size: 37, dataBytes: 86, ecPerBlock: 24, blocks: 2, align: [6, 30] },
  { size: 41, dataBytes: 108, ecPerBlock: 16, blocks: 4, align: [6, 34] },
];

// Precomputed 15-bit format strings for EC Level M (00) + mask 0..7
const FORMAT_BITS_M = [0x5412, 0x5125, 0x5e7c, 0x5b4b, 0x45f9, 0x40ce, 0x4f97, 0x4aa0];

const MASK_FNS = [
  (r, c) => (r + c) % 2 === 0,
  (r) => r % 2 === 0,
  (_, c) => c % 3 === 0,
  (r, c) => (r + c) % 3 === 0,
  (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
  (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
  (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
  (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
];

function encodeCodewords(text) {
  const bytes = new TextEncoder().encode(text);
  let version = -1;
  for (let v = 1; v < VERSION_SPECS.length; v++) {
    if (bytes.length + 2 <= VERSION_SPECS[v].dataBytes) {
      version = v;
      break;
    }
  }
  if (version === -1) {
    throw new Error('URL quá dài cho mã QR');
  }

  const spec = VERSION_SPECS[version];
  const bits = [];
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
  };

  // Byte mode (0100) + length (8 bits) + payload
  pushBits(0b0100, 4);
  pushBits(bytes.length, 8);
  for (const b of bytes) pushBits(b, 8);

  const maxBits = spec.dataBytes * 8;
  pushBits(0, Math.min(4, maxBits - bits.length));
  while (bits.length % 8 !== 0) bits.push(0);

  const data = new Uint8Array(spec.dataBytes);
  for (let i = 0; i < bits.length / 8; i++) {
    let byte = 0;
    for (let b = 0; b < 8; b++) byte = (byte << 1) | bits[i * 8 + b];
    data[i] = byte;
  }
  const pads = [0xec, 0x11];
  for (let i = bits.length / 8, p = 0; i < spec.dataBytes; i++, p++) {
    data[i] = pads[p % 2];
  }

  // Split into RS blocks & interleave
  const blockDataLen = spec.dataBytes / spec.blocks;
  const dataBlocks = [];
  const ecBlocks = [];
  for (let b = 0; b < spec.blocks; b++) {
    const slice = data.subarray(b * blockDataLen, (b + 1) * blockDataLen);
    dataBlocks.push(slice);
    ecBlocks.push(rsRemainder(slice, spec.ecPerBlock));
  }

  const codewords = [];
  for (let i = 0; i < blockDataLen; i++) {
    for (let b = 0; b < spec.blocks; b++) codewords.push(dataBlocks[b][i]);
  }
  for (let i = 0; i < spec.ecPerBlock; i++) {
    for (let b = 0; b < spec.blocks; b++) codewords.push(ecBlocks[b][i]);
  }

  return { version, spec, codewords };
}

function buildMatrix(version, spec, codewords) {
  const n = spec.size;
  const grid = Array.from({ length: n }, () => new Int8Array(n)); // 0 empty, 1 light, 2 dark
  const isFunc = Array.from({ length: n }, () => new Uint8Array(n));

  const setFunc = (r, c, dark) => {
    if (r < 0 || r >= n || c < 0 || c >= n) return;
    grid[r][c] = dark ? 2 : 1;
    isFunc[r][c] = 1;
  };

  const drawFinder = (top, left) => {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const inBorder = r === 0 || r === 6 || c === 0 || c === 6;
        const inCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        const out = r < 0 || r > 6 || c < 0 || c > 6;
        setFunc(top + r, left + c, !out && (inBorder || inCenter));
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, n - 7);
  drawFinder(n - 7, 0);

  // Timing patterns
  for (let i = 8; i < n - 8; i++) {
    setFunc(6, i, i % 2 === 0);
    setFunc(i, 6, i % 2 === 0);
  }

  // Alignment patterns
  for (const r of spec.align) {
    for (const c of spec.align) {
      if (isFunc[r][c]) continue;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const dark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
          setFunc(r + dr, c + dc, dark);
        }
      }
    }
  }

  // Reserve format info + dark module
  for (let i = 0; i <= 8; i++) {
    if (i !== 6) {
      isFunc[8][i] = 1;
      isFunc[i][8] = 1;
    }
  }
  for (let i = n - 8; i < n; i++) {
    isFunc[8][i] = 1;
    isFunc[i][8] = 1;
  }
  setFunc(n - 8, 8, true);

  // Place data bits in upward/downward zigzag
  let bitIdx = 0;
  const totalBits = codewords.length * 8;
  for (let right = n - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    const upward = ((n - 1 - right) / 2) % 2 === 0;
    for (let step = 0; step < n; step++) {
      const r = upward ? n - 1 - step : step;
      for (let j = 0; j < 2; j++) {
        const c = right - j;
        if (isFunc[r][c]) continue;
        let dark = false;
        if (bitIdx < totalBits) {
          dark = ((codewords[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1) === 1;
          bitIdx++;
        }
        grid[r][c] = dark ? 2 : 1;
      }
    }
  }

  // Choose best mask (0..7) by balance + run penalty
  let bestMask = 0;
  let bestScore = Infinity;
  let bestMat = null;

  for (let m = 0; m < 8; m++) {
    const mat = grid.map((row) => new Uint8Array(row));
    const maskFn = MASK_FNS[m];
    let darkCount = 0;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (!isFunc[r][c] && maskFn(r, c)) {
          mat[r][c] = mat[r][c] === 2 ? 1 : 2;
        }
        if (mat[r][c] === 2) darkCount++;
      }
    }

    // Write 15-bit format info for mask m
    const fmt = FORMAT_BITS_M[m];
    const bit = (i) => ((fmt >>> i) & 1) === 1;
    for (let i = 0; i <= 5; i++) mat[8][i] = bit(14 - i) ? 2 : 1;
    mat[8][7] = bit(8) ? 2 : 1;
    mat[8][8] = bit(7) ? 2 : 1;
    mat[7][8] = bit(6) ? 2 : 1;
    for (let i = 9; i < 15; i++) mat[14 - i][8] = bit(14 - i) ? 2 : 1;
    for (let i = 0; i < 8; i++) mat[8][n - 1 - i] = bit(i) ? 2 : 1;
    for (let i = 8; i < 15; i++) mat[n - 15 + i][8] = bit(i) ? 2 : 1;

    // Simple penalty score
    let score = Math.abs(darkCount * 20 - n * n * 10);
    for (let r = 0; r < n; r++) {
      let run = 1;
      for (let c = 1; c < n; c++) {
        if (mat[r][c] === mat[r][c - 1]) {
          run++;
          if (run === 5) score += 3;
          else if (run > 5) score += 1;
        } else run = 1;
      }
    }

    if (score < bestScore) {
      bestScore = score;
      bestMask = m;
      bestMat = mat;
    }
  }

  return { size: n, matrix: bestMat, mask: bestMask };
}

/**
 * Sinh chuỗi SVG mã QR sắc nét với viền yên tĩnh (quiet zone = 4 module)
 */
export function renderQrSvg(text, { fg = '#4A383A', bg = '#FFFFFF', quietZone = 4 } = {}) {
  const { version, spec, codewords } = encodeCodewords(text);
  const { size, matrix } = buildMatrix(version, spec, codewords);
  const total = size + quietZone * 2;
  const rects = [];

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (matrix[r][c] === 2) {
        rects.push(`M${c + quietZone},${r + quietZone}h1v1h-1z`);
      }
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" width="100%" height="100%" shape-rendering="crispEdges" role="img" aria-label="Mã QR nhận ảnh MochiSnap"><rect width="${total}" height="${total}" fill="${bg}"/><path d="${rects.join('')}" fill="${fg}"/></svg>`;
}
