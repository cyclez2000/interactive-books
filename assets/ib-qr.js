/*
 * IBQR - offline QR Code encoder and SVG renderer for Interactive Books.
 *
 * The encoder core is adapted from "QR Code generator library" by Project Nayuki
 * (https://www.nayuki.io/page/qr-code-generator-library), MIT License.
 * Copyright (c) Project Nayuki.
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy of
 * this software and associated documentation files (the "Software"), to deal in
 * the Software without restriction, including without limitation the rights to
 * use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of
 * the Software, and to permit persons to whom the Software is furnished to do so,
 * subject to the following conditions:
 * - The above copyright notice and this permission notice shall be included in all
 *   copies or substantial portions of the Software.
 * - The Software is provided "as is", without warranty of any kind, express or
 *   implied, including but not limited to the warranties of merchantability,
 *   fitness for a particular purpose and noninfringement. In no event shall the
 *   authors or copyright holders be liable for any claim, damages or other
 *   liability, whether in an action of contract, tort or otherwise, arising from,
 *   out of or in connection with the Software or the use or other dealings in the
 *   Software.
 *
 * IBQR modifications: byte-mode-only encoding with robust UTF-8 conversion,
 * UMD export, selectable error correction, and a dependency-free inline SVG
 * renderer. Model 2 QR Codes, versions 1-40, are supported.
 *
 * Browser: window.IBQR = { toSvg, toMatrix }
 * Node:    const IBQR = require('./assets/ib-qr.js')
 *
 * API:
 *   IBQR.toMatrix(text, [options]) -> boolean[][]
 *     Raw module matrix, indexed matrix[y][x] (true = dark). No quiet zone.
 *   IBQR.toSvg(text, [options]) -> string
 *     Standalone SVG document fragment with viewBox, 4-module quiet zone by
 *     default, role="img" and aria-label.
 *
 * Options:
 *   ecc        'M' by default. 'L', 'M', 'Q' and 'H' are accepted.
 *   dark       Dark-module fill (any XML-safe CSS color). Default '#000000'.
 *   light      Background/quiet-zone fill. Default '#ffffff'.
 *   margin     Quiet-zone width in modules; non-negative integer. Default 4.
 *   size       SVG width/height in CSS pixels. Default 320. CSS may override it.
 *   label      Accessible name (aliases: ariaLabel, 'aria-label'). Default 'QR code'.
 *
 * Encoding always uses byte mode and UTF-8. Unpaired UTF-16 surrogates are
 * replaced with U+FFFD, matching TextEncoder. Versions are selected automatically
 * from byte length and ECC level. Data that exceeds version 40 throws RangeError.
 */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module && module.exports) {
    module.exports = factory();
  } else if (typeof define === 'function' && define.amd) {
    define([], factory);
  } else {
    root.IBQR = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis :
  (typeof self !== 'undefined' ? self : this), function () {
  'use strict';

  const MIN_VERSION = 1;
  const MAX_VERSION = 40;

  // Penalty weights from ISO/IEC 18004 (N1, N2, N3, N4).
  const PENALTY_N1 = 3;
  const PENALTY_N2 = 3;
  const PENALTY_N3 = 40;
  const PENALTY_N4 = 10;

  // ECC tables below use QR ordinal order (L, M, Q, H); formatBits is the
  // two-bit value encoded in the symbol's format information.
  const ECC_LEVELS = {
    L: { name: 'L', ordinal: 0, formatBits: 1 },
    M: { name: 'M', ordinal: 1, formatBits: 0 },
    Q: { name: 'Q', ordinal: 2, formatBits: 3 },
    H: { name: 'H', ordinal: 3, formatBits: 2 }
  };

  // Indexed by [ECC ordinal][version]; index 0 is padding.
  const ECC_CODEWORDS_PER_BLOCK = [
    // 0   1   2   3   4   5   6   7   8   9  10  11  12  13  14  15  16  17  18  19  20  21  22  23  24  25  26  27  28  29  30  31  32  33  34  35  36  37  38  39  40
    [-1,  7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30], // L
    [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28], // M
    [-1, 13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26, 30, 28, 30, 30, 30, 30, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30], // Q
    [-1, 17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28, 30, 24, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30]  // H
  ];

  // Indexed by [ECC ordinal][version]; index 0 is padding.
  const NUM_ERROR_CORRECTION_BLOCKS = [
    // 0  1  2  3  4  5  6  7  8  9 10 11 12 13 14 15 16 17 18 19 20 21 22 23 24 25 26 27 28 29 30 31 32 33 34 35 36 37 38 39 40
    [-1, 1, 1, 1, 1, 1, 2, 2, 2, 2,  4,  4,  4,  4,  4,  6,  6,  6,  6,  7,  8,  8,  9,  9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25], // L
    [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5,  5,  5,  8,  9,  9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49], // M
    [-1, 1, 1, 2, 2, 4, 4, 6, 6, 8,  8,  8, 10, 12, 16, 12, 17, 16, 18, 21, 20, 23, 23, 25, 27, 29, 34, 34, 35, 38, 40, 43, 45, 48, 51, 53, 56, 59, 62, 65, 68], // Q
    [-1, 1, 1, 2, 4, 4, 4, 5, 6, 8,  8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25, 25, 34, 30, 32, 35, 37, 40, 42, 45, 48, 51, 54, 57, 60, 63, 66, 70, 74, 77, 81]  // H
  ];

  const DEFAULT_DARK = '#000000';
  const DEFAULT_LIGHT = '#ffffff';
  const DEFAULT_MARGIN = 4;
  const DEFAULT_SIZE = 320;
  const DEFAULT_LABEL = 'QR code';

  /*---- Small helpers ---- */

  function appendBits(value, length, bits) {
    for (let i = length - 1; i >= 0; i--) {
      bits.push((value >>> i) & 1);
    }
  }

  function getBit(value, index) {
    return ((value >>> index) & 1) !== 0;
  }

  // Convert a JS string to UTF-8 without relying on TextEncoder or encodeURI().
  // Unpaired surrogates become U+FFFD (the same policy as TextEncoder).
  function toUtf8Bytes(text) {
    const bytes = [];
    for (let i = 0; i < text.length; i++) {
      let cp = text.charCodeAt(i);
      if (cp >= 0xD800 && cp <= 0xDBFF) {
        const low = i + 1 < text.length ? text.charCodeAt(i + 1) : 0;
        if (low >= 0xDC00 && low <= 0xDFFF) {
          cp = 0x10000 + ((cp - 0xD800) << 10) + (low - 0xDC00);
          i++;
        } else {
          cp = 0xFFFD;
        }
      } else if (cp >= 0xDC00 && cp <= 0xDFFF) {
        cp = 0xFFFD;
      }
      if (cp <= 0x7F) {
        bytes.push(cp);
      } else if (cp <= 0x7FF) {
        bytes.push(0xC0 | (cp >>> 6), 0x80 | (cp & 0x3F));
      } else if (cp <= 0xFFFF) {
        bytes.push(0xE0 | (cp >>> 12), 0x80 | ((cp >>> 6) & 0x3F), 0x80 | (cp & 0x3F));
      } else {
        bytes.push(0xF0 | (cp >>> 18), 0x80 | ((cp >>> 12) & 0x3F),
          0x80 | ((cp >>> 6) & 0x3F), 0x80 | (cp & 0x3F));
      }
    }
    return bytes;
  }

  function resolveEcc(value) {
    if (value == null) {
      return ECC_LEVELS.M;
    }
    const key = String(value).toUpperCase();
    if (!Object.prototype.hasOwnProperty.call(ECC_LEVELS, key)) {
      throw new RangeError('IBQR: unsupported ECC level "' + value + '" (use L, M, Q or H)');
    }
    return ECC_LEVELS[key];
  }

  function escapeXml(value) {
    return String(value).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[ch];
    });
  }

  /*---- QR Code tables and finite-field arithmetic ---- */

  // Number of data modules, including remainder bits, for a version.
  function getNumRawDataModules(version) {
    if (version < MIN_VERSION || version > MAX_VERSION) {
      throw new RangeError('IBQR: version out of range');
    }
    let result = (16 * version + 128) * version + 64;
    if (version >= 2) {
      const numAlign = Math.floor(version / 7) + 2;
      result -= (25 * numAlign - 10) * numAlign - 55;
      if (version >= 7) {
        result -= 36;
      }
    }
    return result;
  }

  // Number of data codewords (excluding ECC and remainder bits) for a version/ECC.
  function getNumDataCodewords(version, ecl) {
    return Math.floor(getNumRawDataModules(version) / 8) -
      ECC_CODEWORDS_PER_BLOCK[ecl.ordinal][version] *
      NUM_ERROR_CORRECTION_BLOCKS[ecl.ordinal][version];
  }

  // Maximum UTF-8 byte length accepted at an ECC level (the version 40 limit).
  function getMaxByteLength(ecl) {
    let max = 0;
    for (let version = MIN_VERSION; version <= MAX_VERSION; version++) {
      const countBits = version <= 9 ? 8 : 16;
      const dataBits = getNumDataCodewords(version, ecl) * 8 - 4 - countBits;
      const cap = Math.min((1 << countBits) - 1, Math.floor(dataBits / 8));
      if (cap > max) {
        max = cap;
      }
    }
    return max;
  }

  // Multiply two GF(2^8) elements modulo x^8 + x^4 + x^3 + x^2 + 1 (0x11D).
  function reedSolomonMultiply(x, y) {
    let z = 0;
    for (let i = 7; i >= 0; i--) {
      z = (z << 1) ^ ((z >>> 7) * 0x11D);
      z ^= ((y >>> i) & 1) * x;
    }
    return z;
  }

  // Generator polynomial for `degree` ECC codewords, leading coefficient omitted.
  function reedSolomonComputeDivisor(degree) {
    const result = new Array(degree - 1).fill(0);
    result.push(1);
    let root = 1;
    for (let i = 0; i < degree; i++) {
      for (let j = 0; j < result.length; j++) {
        result[j] = reedSolomonMultiply(result[j], root);
        if (j + 1 < result.length) {
          result[j] ^= result[j + 1];
        }
      }
      root = reedSolomonMultiply(root, 0x02);
    }
    return result;
  }

  // Reed-Solomon remainder of `data`, divided by the generator polynomial.
  function reedSolomonComputeRemainder(data, divisor) {
    const result = divisor.map(function () { return 0; });
    for (let k = 0; k < data.length; k++) {
      const factor = data[k] ^ result.shift();
      result.push(0);
      for (let i = 0; i < divisor.length; i++) {
        result[i] ^= reedSolomonMultiply(divisor[i], factor);
      }
    }
    return result;
  }

  /*---- QR Code symbol ---- */

  class QrCode {
    constructor(version, ecl, dataCodewords, mask) {
      if (version < MIN_VERSION || version > MAX_VERSION) {
        throw new RangeError('IBQR: version out of range');
      }
      this.version = version;
      this.ecl = ecl;
      this.size = version * 4 + 17;
      this.mask = mask;
      this.modules = [];
      this.isFunction = [];
      for (let y = 0; y < this.size; y++) {
        this.modules.push(new Array(this.size).fill(false));
        this.isFunction.push(new Array(this.size).fill(false));
      }

      this.drawFunctionPatterns();
      const allCodewords = this.addEccAndInterleave(dataCodewords);
      this.drawCodewords(allCodewords);

      if (mask === -1) {
        let minPenalty = Infinity;
        for (let candidate = 0; candidate < 8; candidate++) {
          this.applyMask(candidate);
          this.drawFormatBits(candidate);
          const penalty = this.getPenaltyScore();
          if (penalty < minPenalty) {
            mask = candidate;
            minPenalty = penalty;
          }
          this.applyMask(candidate);
        }
      }
      this.mask = mask;
      this.applyMask(mask);
      this.drawFormatBits(mask);
      // Function-module flags are only needed while building the symbol.
      this.isFunction = null;
    }

    // Encode only a byte-mode (UTF-8) segment, choosing the smallest version.
    static encodeBytes(bytes, ecl) {
      let version;
      let usedBits;
      for (version = MIN_VERSION; version <= MAX_VERSION; version++) {
        const countBits = version <= 9 ? 8 : 16;
        if (bytes.length >= (1 << countBits)) {
          continue;
        }
        usedBits = 4 + countBits + bytes.length * 8;
        if (usedBits <= getNumDataCodewords(version, ecl) * 8) {
          break;
        }
      }
      if (version > MAX_VERSION) {
        throw new RangeError('IBQR: data too long (' + bytes.length +
          ' UTF-8 bytes); maximum is ' + getMaxByteLength(ecl) +
          ' bytes at ECC ' + ecl.name);
      }

      const capacityBits = getNumDataCodewords(version, ecl) * 8;
      const countBits = version <= 9 ? 8 : 16;
      const bits = [];
      appendBits(0x4, 4, bits);              // Byte mode indicator.
      appendBits(bytes.length, countBits, bits);
      for (let i = 0; i < bytes.length; i++) {
        appendBits(bytes[i], 8, bits);
      }
      appendBits(0, Math.min(4, capacityBits - bits.length), bits);
      appendBits(0, (8 - (bits.length % 8)) % 8, bits);
      for (let padByte = 0xEC; bits.length < capacityBits; padByte ^= 0xEC ^ 0x11) {
        appendBits(padByte, 8, bits);
      }

      const dataCodewords = new Array(capacityBits / 8).fill(0);
      for (let i = 0; i < bits.length; i++) {
        dataCodewords[i >>> 3] |= bits[i] << (7 - (i & 7));
      }
      return new QrCode(version, ecl, dataCodewords, -1);
    }

    getModule(x, y) {
      return x >= 0 && x < this.size && y >= 0 && y < this.size && this.modules[y][x];
    }

    toMatrix() {
      return this.modules.map(function (row) { return row.slice(); });
    }

    /*---- Function patterns ---- */

    drawFunctionPatterns() {
      // Timing patterns. Finder/alignment patterns overwrite them where needed.
      for (let i = 0; i < this.size; i++) {
        this.setFunctionModule(6, i, i % 2 === 0);
        this.setFunctionModule(i, 6, i % 2 === 0);
      }
      this.drawFinderPattern(3, 3);
      this.drawFinderPattern(this.size - 4, 3);
      this.drawFinderPattern(3, this.size - 4);

      const positions = this.getAlignmentPatternPositions();
      for (let i = 0; i < positions.length; i++) {
        for (let j = 0; j < positions.length; j++) {
          const onFinderCorner =
            (i === 0 && j === 0) ||
            (i === 0 && j === positions.length - 1) ||
            (i === positions.length - 1 && j === 0);
          if (!onFinderCorner) {
            this.drawAlignmentPattern(positions[i], positions[j]);
          }
        }
      }

      this.drawFormatBits(0);  // Dummy value, replaced after mask selection.
      this.drawVersion();
    }

    drawFormatBits(mask) {
      const data = (this.ecl.formatBits << 3) | mask;
      let rem = data;
      for (let i = 0; i < 10; i++) {
        rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
      }
      const bits = ((data << 10) | rem) ^ 0x5412;

      // First copy, around the top-left finder.
      for (let i = 0; i <= 5; i++) {
        this.setFunctionModule(8, i, getBit(bits, i));
      }
      this.setFunctionModule(8, 7, getBit(bits, 6));
      this.setFunctionModule(8, 8, getBit(bits, 7));
      this.setFunctionModule(7, 8, getBit(bits, 8));
      for (let i = 9; i < 15; i++) {
        this.setFunctionModule(14 - i, 8, getBit(bits, i));
      }

      // Second copy, split between the top-right and bottom-left finders.
      for (let i = 0; i < 8; i++) {
        this.setFunctionModule(this.size - 1 - i, 8, getBit(bits, i));
      }
      for (let i = 8; i < 15; i++) {
        this.setFunctionModule(8, this.size - 15 + i, getBit(bits, i));
      }
      this.setFunctionModule(8, this.size - 8, true);  // Always-dark module.
    }

    drawVersion() {
      if (this.version < 7) {
        return;
      }
      let rem = this.version;
      for (let i = 0; i < 12; i++) {
        rem = (rem << 1) ^ ((rem >>> 11) * 0x1F25);
      }
      const bits = (this.version << 12) | rem;
      for (let i = 0; i < 18; i++) {
        const color = getBit(bits, i);
        const a = this.size - 11 + (i % 3);
        const b = Math.floor(i / 3);
        this.setFunctionModule(a, b, color);
        this.setFunctionModule(b, a, color);
      }
    }

    drawFinderPattern(x, y) {
      for (let dy = -4; dy <= 4; dy++) {
        for (let dx = -4; dx <= 4; dx++) {
          const dist = Math.max(Math.abs(dx), Math.abs(dy));
          const xx = x + dx;
          const yy = y + dy;
          if (xx >= 0 && xx < this.size && yy >= 0 && yy < this.size) {
            this.setFunctionModule(xx, yy, dist !== 2 && dist !== 4);
          }
        }
      }
    }

    drawAlignmentPattern(x, y) {
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          this.setFunctionModule(x + dx, y + dy,
            Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
        }
      }
    }

    setFunctionModule(x, y, isDark) {
      this.modules[y][x] = isDark;
      this.isFunction[y][x] = true;
    }

    getAlignmentPatternPositions() {
      if (this.version === 1) {
        return [];
      }
      const numAlign = Math.floor(this.version / 7) + 2;
      const step = Math.floor((this.version * 8 + numAlign * 3 + 5) /
        (numAlign * 4 - 4)) * 2;
      const result = [6];
      for (let pos = this.size - 7; result.length < numAlign; pos -= step) {
        result.splice(1, 0, pos);
      }
      return result;
    }

    /*---- ECC, interleaving, and codeword placement ---- */

    addEccAndInterleave(data) {
      const version = this.version;
      const ecl = this.ecl;
      const numBlocks = NUM_ERROR_CORRECTION_BLOCKS[ecl.ordinal][version];
      const blockEccLen = ECC_CODEWORDS_PER_BLOCK[ecl.ordinal][version];
      const rawCodewords = Math.floor(getNumRawDataModules(version) / 8);
      const numShortBlocks = numBlocks - (rawCodewords % numBlocks);
      const shortBlockLen = Math.floor(rawCodewords / numBlocks);

      const blocks = [];
      const rsDiv = reedSolomonComputeDivisor(blockEccLen);
      for (let i = 0, k = 0; i < numBlocks; i++) {
        const dat = data.slice(k,
          k + shortBlockLen - blockEccLen + (i < numShortBlocks ? 0 : 1));
        k += dat.length;
        const ecc = reedSolomonComputeRemainder(dat, rsDiv);
        if (i < numShortBlocks) {
          dat.push(0);  // Placeholder, skipped during interleaving.
        }
        blocks.push(dat.concat(ecc));
      }

      const result = [];
      for (let i = 0; i < blocks[0].length; i++) {
        for (let j = 0; j < blocks.length; j++) {
          if (i !== shortBlockLen - blockEccLen || j >= numShortBlocks) {
            result.push(blocks[j][i]);
          }
        }
      }
      return result;
    }

    drawCodewords(data) {
      let bitIndex = 0;
      for (let right = this.size - 1; right >= 1; right -= 2) {
        if (right === 6) {
          right = 5;
        }
        for (let vert = 0; vert < this.size; vert++) {
          for (let j = 0; j < 2; j++) {
            const x = right - j;
            const upward = ((right + 1) & 2) === 0;
            const y = upward ? this.size - 1 - vert : vert;
            if (!this.isFunction[y][x] && bitIndex < data.length * 8) {
              this.modules[y][x] = getBit(data[bitIndex >>> 3], 7 - (bitIndex & 7));
              bitIndex++;
            }
          }
        }
      }
    }

    /*---- Masking and penalty scoring ---- */

    applyMask(mask) {
      for (let y = 0; y < this.size; y++) {
        for (let x = 0; x < this.size; x++) {
          let invert;
          switch (mask) {
            case 0: invert = (x + y) % 2 === 0; break;
            case 1: invert = y % 2 === 0; break;
            case 2: invert = x % 3 === 0; break;
            case 3: invert = (x + y) % 3 === 0; break;
            case 4: invert = (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0; break;
            case 5: invert = x * y % 2 + x * y % 3 === 0; break;
            case 6: invert = (x * y % 2 + x * y % 3) % 2 === 0; break;
            case 7: invert = ((x + y) % 2 + x * y % 3) % 2 === 0; break;
            default: throw new RangeError('IBQR: mask out of range');
          }
          if (!this.isFunction[y][x] && invert) {
            this.modules[y][x] = !this.modules[y][x];
          }
        }
      }
    }

    getPenaltyScore() {
      let result = 0;
      const size = this.size;

      // Runs in rows, including finder-like patterns.
      for (let y = 0; y < size; y++) {
        let runColor = false;
        let runX = 0;
        const history = [0, 0, 0, 0, 0, 0, 0];
        for (let x = 0; x < size; x++) {
          if (this.modules[y][x] === runColor) {
            runX++;
            if (runX === 5) {
              result += PENALTY_N1;
            } else if (runX > 5) {
              result++;
            }
          } else {
            this.finderPenaltyAddHistory(runX, history);
            if (!runColor) {
              result += this.finderPenaltyCountPatterns(history) * PENALTY_N3;
            }
            runColor = this.modules[y][x];
            runX = 1;
          }
        }
        result += this.finderPenaltyTerminateAndCount(runColor, runX, history) * PENALTY_N3;
      }

      // Runs in columns, including finder-like patterns.
      for (let x = 0; x < size; x++) {
        let runColor = false;
        let runY = 0;
        const history = [0, 0, 0, 0, 0, 0, 0];
        for (let y = 0; y < size; y++) {
          if (this.modules[y][x] === runColor) {
            runY++;
            if (runY === 5) {
              result += PENALTY_N1;
            } else if (runY > 5) {
              result++;
            }
          } else {
            this.finderPenaltyAddHistory(runY, history);
            if (!runColor) {
              result += this.finderPenaltyCountPatterns(history) * PENALTY_N3;
            }
            runColor = this.modules[y][x];
            runY = 1;
          }
        }
        result += this.finderPenaltyTerminateAndCount(runColor, runY, history) * PENALTY_N3;
      }

      // Same-color 2x2 blocks.
      for (let y = 0; y < size - 1; y++) {
        for (let x = 0; x < size - 1; x++) {
          const color = this.modules[y][x];
          if (color === this.modules[y][x + 1] &&
              color === this.modules[y + 1][x] &&
              color === this.modules[y + 1][x + 1]) {
            result += PENALTY_N2;
          }
        }
      }

      // Balance of dark and light modules.
      let dark = 0;
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          if (this.modules[y][x]) {
            dark++;
          }
        }
      }
      const total = size * size;
      const k = Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1;
      result += k * PENALTY_N4;
      return result;
    }

    finderPenaltyCountPatterns(history) {
      const n = history[1];
      const core = n > 0 && history[2] === n && history[3] === n * 3 &&
        history[4] === n && history[5] === n;
      return (core && history[0] >= n * 4 && history[6] >= n ? 1 : 0) +
        (core && history[6] >= n * 4 && history[0] >= n ? 1 : 0);
    }

    finderPenaltyTerminateAndCount(runColor, runLength, history) {
      let length = runLength;
      if (runColor) {
        this.finderPenaltyAddHistory(length, history);
        length = 0;
      }
      length += this.size;  // Light border after the line.
      this.finderPenaltyAddHistory(length, history);
      return this.finderPenaltyCountPatterns(history);
    }

    finderPenaltyAddHistory(runLength, history) {
      let length = runLength;
      if (history[0] === 0) {
        length += this.size;  // Light border before the line.
      }
      history.pop();
      history.unshift(length);
    }
  }

  /*---- Public API ---- */

  function toMatrix(text, options) {
    if (typeof text !== 'string') {
      throw new TypeError('IBQR: text must be a string');
    }
    const opts = options == null ? {} : options;
    if (typeof opts !== 'object') {
      throw new TypeError('IBQR: options must be an object');
    }
    const ecl = resolveEcc(opts.ecc);
    const bytes = toUtf8Bytes(text);
    return QrCode.encodeBytes(bytes, ecl).toMatrix();
  }

  function toSvg(text, options) {
    const opts = options == null ? {} : options;
    const matrix = toMatrix(text, opts);
    const dark = opts.dark == null ? DEFAULT_DARK : String(opts.dark);
    const light = opts.light == null ? DEFAULT_LIGHT : String(opts.light);
    const marginValue = opts.margin == null ? DEFAULT_MARGIN : Number(opts.margin);
    if (!Number.isFinite(marginValue) || marginValue < 0 || Math.floor(marginValue) !== marginValue) {
      throw new RangeError('IBQR: margin must be a non-negative integer');
    }
    const sizeValue = opts.size == null ? DEFAULT_SIZE : Number(opts.size);
    if (!Number.isFinite(sizeValue) || sizeValue <= 0) {
      throw new RangeError('IBQR: size must be a positive number');
    }
    const rawLabel = opts.label != null ? opts.label :
      (opts.ariaLabel != null ? opts.ariaLabel :
        (opts['aria-label'] != null ? opts['aria-label'] : DEFAULT_LABEL));
    const label = escapeXml(rawLabel);

    const count = matrix.length;
    const extent = count + marginValue * 2;
    const margin = marginValue;
    let path = '';
    for (let y = 0; y < count; y++) {
      let x = 0;
      while (x < count) {
        if (!matrix[y][x]) {
          x++;
          continue;
        }
        let run = 1;
        while (x + run < count && matrix[y][x + run]) {
          run++;
        }
        path += 'M' + (margin + x) + ' ' + (margin + y) +
          'h' + run + 'v1h-' + run + 'z';
        x += run;
      }
    }

    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + extent + ' ' +
      extent + '" width="' + sizeValue + '" height="' + sizeValue +
      '" role="img" aria-label="' + label +
      '" shape-rendering="crispEdges">' +
      '<rect x="0" y="0" width="' + extent + '" height="' + extent +
      '" fill="' + escapeXml(light) + '"/>' +
      '<path fill="' + escapeXml(dark) + '" d="' + path + '"/>' +
      '</svg>';
  }

  return Object.freeze({
    toSvg: toSvg,
    toMatrix: toMatrix
  });
}));
