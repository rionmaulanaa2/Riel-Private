'use strict';

const crypto = require('crypto');

const KDF_ROUNDS = 2000;
const B64_ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function u32(x) {
  return x >>> 0;
}

function rotl32(v, n) {
  return ((v << n) | (v >>> (32 - n))) >>> 0;
}

function quarterRound(s, a, b, c, d) {
  s[a] = u32(s[a] + s[b]); s[d] = rotl32(s[d] ^ s[a], 16);
  s[c] = u32(s[c] + s[d]); s[b] = rotl32(s[b] ^ s[c], 12);
  s[a] = u32(s[a] + s[b]); s[d] = rotl32(s[d] ^ s[a], 8);
  s[c] = u32(s[c] + s[d]); s[b] = rotl32(s[b] ^ s[c], 7);
}

function chachaBlock(inputState, rounds = 20) {
  const x = new Uint32Array(inputState);
  for (let i = 0; i < rounds; i += 2) {
    quarterRound(x, 0, 4, 8, 12);
    quarterRound(x, 1, 5, 9, 13);
    quarterRound(x, 2, 6, 10, 14);
    quarterRound(x, 3, 7, 11, 15);
    quarterRound(x, 0, 5, 10, 15);
    quarterRound(x, 1, 6, 11, 12);
    quarterRound(x, 2, 7, 8, 13);
    quarterRound(x, 3, 4, 9, 14);
  }
  const out = new Uint32Array(16);
  for (let i = 0; i < 16; i++) {
    out[i] = u32(x[i] + inputState[i]);
  }
  return out;
}

function bytesToWordsLE(buf, off, count) {
  const words = new Uint32Array(count);
  for (let i = 0; i < count; i++) {
    const p = off + i * 4;
    const b0 = buf[p] || 0;
    const b1 = buf[p + 1] || 0;
    const b2 = buf[p + 2] || 0;
    const b3 = buf[p + 3] || 0;
    words[i] = u32(b0 + b1 * 256 + b2 * 65536 + b3 * 16777216);
  }
  return words;
}

function padPassWords(passBuf) {
  // Fold arbitrary-length password deterministically into 8 x u32 words
  const w = new Uint32Array(8);
  const plen = passBuf.length;
  for (let i = 0; i < Math.max(plen, 32); i++) {
    const wi = i % 8;
    const pb = plen > 0 ? passBuf[i % plen] : 0;
    w[wi] = u32(rotl32(w[wi], 7) ^ u32((pb + i * 131 + 17) * 2654435761));
  }
  w[0] = u32(w[0] ^ u32(plen * 0x9e3779b1));
  return w;
}

function deriveKeys(password, saltBuf, rounds = KDF_ROUNDS) {
  const passBuf = Buffer.from(password, 'utf8');
  const pw = padPassWords(passBuf);
  const sw = bytesToWordsLE(saltBuf, 0, 4);

  const st = new Uint32Array([
    0x61707865, 0x3320646e, 0x79622d32, 0x6b206574,
    pw[0], pw[1], pw[2], pw[3],
    pw[4], pw[5], pw[6], pw[7],
    sw[0], sw[1], sw[2], sw[3]
  ]);

  const master = new Uint32Array(16);
  for (let r = 1; r <= rounds; r++) {
    st[12] = u32(st[12] + r);
    st[13] = u32(st[13] ^ pw[r % 8]);
    const blk = chachaBlock(st, 8);
    for (let i = 0; i < 16; i++) {
      master[i] = u32(master[i] ^ blk[i]);
      st[i] = blk[i];
    }
  }

  // Domain-separate encKey (8 words) & macKey (8 words)
  const encState = new Uint32Array(master);
  encState[0] = u32(encState[0] ^ 0x454e4331);
  const encBlk = chachaBlock(encState, 20);
  const encKey = new Uint32Array(8);
  for (let i = 0; i < 8; i++) encKey[i] = encBlk[i];

  const macState = new Uint32Array(master);
  macState[0] = u32(macState[0] ^ 0x4d414331);
  const macBlk = chachaBlock(macState, 20);
  const macKey = new Uint32Array(8);
  for (let i = 0; i < 8; i++) macKey[i] = macBlk[i];

  return { encKey, macKey };
}

function chachaXor(keyWords, nonceBuf, dataBuf) {
  const nw = bytesToWordsLE(nonceBuf, 0, 3);
  const out = Buffer.allocUnsafe(dataBuf.length);
  const state = new Uint32Array([
    0x61707865, 0x3320646e, 0x79622d32, 0x6b206574,
    keyWords[0], keyWords[1], keyWords[2], keyWords[3],
    keyWords[4], keyWords[5], keyWords[6], keyWords[7],
    1, nw[0], nw[1], nw[2]
  ]);

  let offset = 0;
  let ctr = 1;
  while (offset < dataBuf.length) {
    state[12] = ctr >>> 0;
    const blk = chachaBlock(state, 20);
    for (let wi = 0; wi < 16 && offset < dataBuf.length; wi++) {
      let w = blk[wi];
      for (let b = 0; b < 4 && offset < dataBuf.length; b++) {
        out[offset] = dataBuf[offset] ^ (w & 0xff);
        w = w >>> 8;
        offset++;
      }
    }
    ctr++;
  }
  return out;
}

function computeMac(macKeyWords, saltBuf, nonceBuf, cipherBuf) {
  const st = new Uint32Array([
    0x61707865, 0x3320646e, 0x79622d32, 0x6b206574,
    macKeyWords[0], macKeyWords[1], macKeyWords[2], macKeyWords[3],
    macKeyWords[4], macKeyWords[5], macKeyWords[6], macKeyWords[7],
    0x4d414332, cipherBuf.length >>> 0, saltBuf.length >>> 0, nonceBuf.length >>> 0
  ]);

  const combined = Buffer.concat([saltBuf, nonceBuf, cipherBuf]);
  for (let off = 0; off < combined.length; off += 32) {
    const words = bytesToWordsLE(combined, off, 8);
    for (let i = 0; i < 8; i++) {
      st[i] = u32(st[i] ^ words[i]);
    }
    const nxt = chachaBlock(st, 8);
    st.set(nxt);
  }
  const finalBlk = chachaBlock(st, 20);
  const tag = Buffer.allocUnsafe(16);
  for (let i = 0; i < 4; i++) {
    tag.writeUInt32LE(finalBlk[i], i * 4);
  }
  return tag;
}

// Fast pure-JS LZ4 block compressor
function lz4Compress(srcBuf) {
  const n = srcBuf.length;
  const out = [];
  const hashTable = new Int32Array(65536);
  hashTable.fill(-1);

  function pushExtra(len) {
    while (len >= 255) {
      out.push(255);
      len -= 255;
    }
    out.push(len);
  }

  let anchor = 0;
  let i = 0;
  const limit = n - 12;

  while (i < limit) {
    const seq =
      srcBuf[i] |
      (srcBuf[i + 1] << 8) |
      (srcBuf[i + 2] << 16) |
      (srcBuf[i + 3] << 24);
    const h = (Math.imul(seq, 2654435761) >>> 16) & 0xffff;
    const ref = hashTable[h];
    hashTable[h] = i;

    if (
      ref >= 0 &&
      i - ref <= 65535 &&
      i - ref > 0 &&
      srcBuf[ref] === srcBuf[i] &&
      srcBuf[ref + 1] === srcBuf[i + 1] &&
      srcBuf[ref + 2] === srcBuf[i + 2] &&
      srcBuf[ref + 3] === srcBuf[i + 3]
    ) {
      let matchLen = 4;
      const maxMatch = n - 5;
      while (i + matchLen < maxMatch && srcBuf[ref + matchLen] === srcBuf[i + matchLen]) {
        matchLen++;
      }

      const litLen = i - anchor;
      const tokLit = litLen >= 15 ? 15 : litLen;
      const tokMatch = matchLen - 4 >= 15 ? 15 : matchLen - 4;
      out.push((tokLit << 4) | tokMatch);

      if (litLen >= 15) pushExtra(litLen - 15);
      for (let k = 0; k < litLen; k++) out.push(srcBuf[anchor + k]);

      const dist = i - ref;
      out.push(dist & 0xff, (dist >>> 8) & 0xff);

      if (matchLen - 4 >= 15) pushExtra(matchLen - 4 - 15);

      i += matchLen;
      anchor = i;
      if (i - 2 < limit) {
        const s2 =
          srcBuf[i - 2] |
          (srcBuf[i - 1] << 8) |
          (srcBuf[i] << 16) |
          (srcBuf[i + 1] << 24);
        hashTable[(Math.imul(s2, 2654435761) >>> 16) & 0xffff] = i - 2;
      }
    } else {
      i++;
    }
  }

  // Last literals
  const lastLit = n - anchor;
  const tokLit = lastLit >= 15 ? 15 : lastLit;
  out.push(tokLit << 4);
  if (lastLit >= 15) pushExtra(lastLit - 15);
  for (let k = 0; k < lastLit; k++) out.push(srcBuf[anchor + k]);

  const header = Buffer.allocUnsafe(4);
  header.writeUInt32LE(n, 0);
  return Buffer.concat([header, Buffer.from(out)]);
}

function splitLuaStringChunks(b64Str, chunkSize = 8000) {
  const parts = [];
  for (let i = 0; i < b64Str.length; i += chunkSize) {
    parts.push(`"${b64Str.slice(i, i + chunkSize)}"`);
  }
  return parts.join(',\n');
}

function randIdent(prefix) {
  return prefix + crypto.randomBytes(4).toString('hex');
}

function buildEncryptedScript({ plainSource, password, version, isModule, testMode }) {
  const rawBuf = Buffer.from(plainSource, 'utf8');
  const compBuf = lz4Compress(rawBuf);
  const salt = crypto.randomBytes(16);
  const nonce = crypto.randomBytes(12);

  const { encKey, macKey } = deriveKeys(password, salt, KDF_ROUNDS);
  const cipherBuf = chachaXor(encKey, nonce, compBuf);
  const macBuf = computeMac(macKey, salt, nonce, cipherBuf);

  const b64Salt = salt.toString('base64');
  const b64Nonce = nonce.toString('base64');
  const b64Mac = macBuf.toString('base64');
  const b64Cipher = cipherBuf.toString('base64');

  // Randomized per-build local names so stub symbols are non-predictable
  const vKDF = randIdent('_rK');
  const vChaCha = randIdent('_rC');
  const vB64 = randIdent('_rB');
  const vLZ4 = randIdent('_rL');
  const vMac = randIdent('_rM');
  const vUnlock = randIdent('_rU');

  if (isModule) {
    // violence_district.lua encrypted container (passes luau-compile + luaparse, zero plaintext leak on GitHub)
    return `-- ============================================================
-- RIEL PRIVATE: ENCRYPTED VIOLENCE DISTRICT MODULE
-- Version: ${version}
-- Access Restricted: Protected with Salted ChaCha20 + MAC
-- ============================================================

local RIEL_VERSION = "${version}"
local ${vB64} = {
  s = "${b64Salt}",
  n = "${b64Nonce}",
  m = "${b64Mac}",
  r = ${KDF_ROUNDS},
  d = {
${splitLuaStringChunks(b64Cipher)}
  }
}
return ${vB64}
`;
  }

  // Full standalone Delta-Executor Password-Protected Loader (v1 / v1.lua)
  return `-- ============================================================
-- RIEL PRIVATE: PROTECTED EXECUTOR LOADER
-- Version: ${version}
-- 100% Pure Lua 5.1 & Delta Executor Android Compatibility
-- ============================================================

local RIEL_VERSION = "${version}"

do
    local _b32 = bit32
    local _bxor = _b32 and _b32.bxor or function(a, b)
        local r, p = 0, 1
        a = a % 4294967296
        b = b % 4294967296
        for _ = 1, 32 do
            local ra = a % 2
            local rb = b % 2
            if ra ~= rb then r = r + p end
            a = (a - ra) / 2
            b = (b - rb) / 2
            p = p * 2
        end
        return r
    end
    local _band = _b32 and _b32.band or function(a, b)
        local r, p = 0, 1
        a = a % 4294967296
        b = b % 4294967296
        for _ = 1, 32 do
            local ra = a % 2
            local rb = b % 2
            if ra == 1 and rb == 1 then r = r + p end
            a = (a - ra) / 2
            b = (b - rb) / 2
            p = p * 2
        end
        return r
    end
    local _rsh = _b32 and _b32.rshift or function(a, n)
        return math.floor((a % 4294967296) / (2 ^ n))
    end
    local _lsh = _b32 and _b32.lshift or function(a, n)
        return ((a % 4294967296) * (2 ^ n)) % 4294967296
    end
    local function _u32(v)
        return v % 4294967296
    end
    local _rotl = (_b32 and _b32.lrotate) or function(v, n)
        v = v % 4294967296
        return (_lsh(v, n) + _rsh(v, 32 - n)) % 4294967296
    end
    local function _mul32(a, b)
        local alo = a % 65536
        local ahi = math.floor(a / 65536)
        local blo = b % 65536
        local bhi = math.floor(b / 65536)
        return (alo * blo + ((alo * bhi + ahi * blo) % 65536) * 65536) % 4294967296
    end

    local function _qr(s, a, b, c, d)
        s[a] = _u32(s[a] + s[b]); s[d] = _rotl(_bxor(s[d], s[a]), 16)
        s[c] = _u32(s[c] + s[d]); s[b] = _rotl(_bxor(s[b], s[c]), 12)
        s[a] = _u32(s[a] + s[b]); s[d] = _rotl(_bxor(s[d], s[a]), 8)
        s[c] = _u32(s[c] + s[d]); s[b] = _rotl(_bxor(s[b], s[c]), 7)
    end

    local function ${vChaCha}(st, rounds)
        local x = { st[1], st[2], st[3], st[4], st[5], st[6], st[7], st[8], st[9], st[10], st[11], st[12], st[13], st[14], st[15], st[16] }
        for _ = 1, rounds, 2 do
            _qr(x, 1, 5, 9, 13)
            _qr(x, 2, 6, 10, 14)
            _qr(x, 3, 7, 11, 15)
            _qr(x, 4, 8, 12, 16)
            _qr(x, 1, 6, 11, 16)
            _qr(x, 2, 7, 12, 13)
            _qr(x, 3, 8, 9, 14)
            _qr(x, 4, 5, 10, 15)
        end
        for i = 1, 16 do
            x[i] = _u32(x[i] + st[i])
        end
        return x
    end

    local _b64Lut = {}
    do
        local alpha = "${B64_ALPHA}"
        for idx = 1, 64 do
            _b64Lut[string.byte(alpha, idx)] = idx - 1
        end
    end

    local function ${vB64}(str)
        local out = {}
        local nOut = 0
        local len = #str
        local i = 1
        local b0, b1, b2, c0, c1, c2, c3
        while i <= len do
            c0 = _b64Lut[string.byte(str, i)]
            c1 = _b64Lut[string.byte(str, i + 1)]
            if c0 and c1 then
                local ch2 = string.byte(str, i + 2)
                local ch3 = string.byte(str, i + 3)
                c2 = _b64Lut[ch2]
                c3 = _b64Lut[ch3]
                local v = c0 * 262144 + c1 * 4096 + (c2 or 0) * 64 + (c3 or 0)
                b0 = math.floor(v / 65536) % 256
                b1 = math.floor(v / 256) % 256
                b2 = v % 256
                nOut = nOut + 1
                if c2 and c3 then
                    out[nOut] = string.char(b0, b1, b2)
                elseif c2 then
                    out[nOut] = string.char(b0, b1)
                else
                    out[nOut] = string.char(b0)
                end
            end
            i = i + 4
        end
        return table.concat(out)
    end

    local function _bytesToWords(str, byteOff, wordCount)
        local w = {}
        local sLen = #str
        for i = 1, wordCount do
            local p = byteOff + (i - 1) * 4 + 1
            local b0 = (p <= sLen) and string.byte(str, p) or 0
            local b1 = (p + 1 <= sLen) and string.byte(str, p + 1) or 0
            local b2 = (p + 2 <= sLen) and string.byte(str, p + 2) or 0
            local b3 = (p + 3 <= sLen) and string.byte(str, p + 3) or 0
            w[i] = b0 + b1 * 256 + b2 * 65536 + b3 * 16777216
        end
        return w
    end

    local function ${vKDF}(password, saltStr, rounds)
        local pw = { 0, 0, 0, 0, 0, 0, 0, 0 }
        local plen = #password
        local lim = math.max(plen, 32)
        for i = 0, lim - 1 do
            local wi = (i % 8) + 1
            local pb = (plen > 0) and string.byte(password, (i % plen) + 1) or 0
            local mix = _mul32((pb + i * 131 + 17) % 4294967296, 2654435761)
            pw[wi] = _bxor(_rotl(pw[wi], 7), mix)
        end
        pw[1] = _bxor(pw[1], _mul32(plen, 2654435761))

        local sw = _bytesToWords(saltStr, 0, 4)
        local st = {
            1634760805, 857760878, 2036477234, 1797285236,
            pw[1], pw[2], pw[3], pw[4],
            pw[5], pw[6], pw[7], pw[8],
            sw[1], sw[2], sw[3], sw[4]
        }
        local master = { 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0 }
        for r = 1, rounds do
            st[13] = _u32(st[13] + r)
            st[14] = _bxor(st[14], pw[(r % 8) + 1])
            local blk = ${vChaCha}(st, 8)
            for i = 1, 16 do
                master[i] = _bxor(master[i], blk[i])
                st[i] = blk[i]
            end
        end

        local encSt = { master[1], master[2], master[3], master[4], master[5], master[6], master[7], master[8], master[9], master[10], master[11], master[12], master[13], master[14], master[15], master[16] }
        encSt[1] = _bxor(encSt[1], 1162756913)
        local encBlk = ${vChaCha}(encSt, 20)
        local encKey = { encBlk[1], encBlk[2], encBlk[3], encBlk[4], encBlk[5], encBlk[6], encBlk[7], encBlk[8] }

        local macSt = { master[1], master[2], master[3], master[4], master[5], master[6], master[7], master[8], master[9], master[10], master[11], master[12], master[13], master[14], master[15], master[16] }
        macSt[1] = _bxor(macSt[1], 1296122673)
        local macBlk = ${vChaCha}(macSt, 20)
        local macKey = { macBlk[1], macBlk[2], macBlk[3], macBlk[4], macBlk[5], macBlk[6], macBlk[7], macBlk[8] }

        return encKey, macKey
    end

    local function ${vMac}(macKey, saltStr, nonceStr, cipherStr)
        local cLen = #cipherStr
        local st = {
            1634760805, 857760878, 2036477234, 1797285236,
            macKey[1], macKey[2], macKey[3], macKey[4],
            macKey[5], macKey[6], macKey[7], macKey[8],
            1296122674, _u32(cLen), #saltStr, #nonceStr
        }
        local combined = saltStr .. nonceStr .. cipherStr
        local total = #combined
        local off = 0
        while off < total do
            local w = _bytesToWords(combined, off, 8)
            for i = 1, 8 do
                st[i] = _bxor(st[i], w[i])
            end
            st = ${vChaCha}(st, 8)
            off = off + 32
        end
        local finalBlk = ${vChaCha}(st, 20)
        local out = {}
        for i = 1, 4 do
            local v = finalBlk[i]
            local b0 = v % 256; v = math.floor(v / 256)
            local b1 = v % 256; v = math.floor(v / 256)
            local b2 = v % 256; v = math.floor(v / 256)
            local b3 = v % 256
            out[i] = string.char(b0, b1, b2, b3)
        end
        return table.concat(out)
    end

    local function _xorStream(encKey, nonceStr, cipherStr)
        local nw = _bytesToWords(nonceStr, 0, 3)
        local st = {
            1634760805, 857760878, 2036477234, 1797285236,
            encKey[1], encKey[2], encKey[3], encKey[4],
            encKey[5], encKey[6], encKey[7], encKey[8],
            1, nw[1], nw[2], nw[3]
        }
        local total = #cipherStr
        local out = {}
        local nOut = 0
        local off = 1
        local ctr = 1
        while off <= total do
            st[13] = ctr
            local blk = ${vChaCha}(st, 20)
            local endBlk = math.min(off + 63, total)
            local seg = {}
            local sIdx = 0
            local cur = off
            local wi = 1
            while cur <= endBlk do
                local w = blk[wi]
                for _ = 1, 4 do
                    if cur > endBlk then break end
                    local kb = w % 256
                    w = math.floor(w / 256)
                    sIdx = sIdx + 1
                    seg[sIdx] = string.char(_bxor(string.byte(cipherStr, cur), kb))
                    cur = cur + 1
                end
                wi = wi + 1
            end
            nOut = nOut + 1
            out[nOut] = table.concat(seg)
            off = endBlk + 1
            ctr = ctr + 1
        end
        return table.concat(out)
    end

    local function ${vLZ4}(src)
        local sLen = #src
        if sLen < 5 then return nil end
        local h0, h1, h2, h3 = string.byte(src, 1, 4)
        local rawLen = h0 + h1 * 256 + h2 * 65536 + h3 * 16777216
        local buf = {}
        local o = 0
        local i = 5
        while i <= sLen do
            local tok = string.byte(src, i); i = i + 1
            local litLen = _rsh(tok, 4)
            if litLen == 15 then
                local b
                repeat
                    if i > sLen then return nil end
                    b = string.byte(src, i); i = i + 1
                    litLen = litLen + b
                until b ~= 255
            end
            if litLen > 0 then
                local endLit = i + litLen - 1
                if endLit > sLen then return nil end
                for k = i, endLit do
                    o = o + 1
                    buf[o] = string.byte(src, k)
                end
                i = endLit + 1
            end
            if i > sLen then break end
            if i + 1 > sLen then return nil end
            local d0, d1 = string.byte(src, i, i + 1); i = i + 2
            local dist = d0 + d1 * 256
            if dist <= 0 or dist > o then return nil end
            local mLen = _band(tok, 15)
            if mLen == 15 then
                local b
                repeat
                    if i > sLen then return nil end
                    b = string.byte(src, i); i = i + 1
                    mLen = mLen + b
                until b ~= 255
            end
            mLen = mLen + 4
            for _ = 1, mLen do
                o = o + 1
                buf[o] = buf[o - dist]
            end
        end
        if o ~= rawLen then return nil end
        local parts = {}
        local pIdx = 0
        local pos = 1
        while pos <= o do
            local chunkEnd = math.min(pos + 511, o)
            pIdx = pIdx + 1
            parts[pIdx] = string.char((table.unpack or unpack)(buf, pos, chunkEnd))
            pos = chunkEnd + 1
        end
        return table.concat(parts)
    end

    local _payload = {
        s = "${b64Salt}",
        n = "${b64Nonce}",
        m = "${b64Mac}",
        r = ${KDF_ROUNDS},
        d = {
${splitLuaStringChunks(b64Cipher)}
        }
    }

    local function ${vUnlock}(enteredPass)
        if type(enteredPass) ~= "string" or #enteredPass == 0 then
            return nil, "Please enter a password."
        end
        local saltStr = ${vB64}(_payload.s)
        local nonceStr = ${vB64}(_payload.n)
        local expMac = ${vB64}(_payload.m)
        local cipherStr = ${vB64}(table.concat(_payload.d))
        local encKey, macKey = ${vKDF}(enteredPass, saltStr, _payload.r)
        local gotMac = ${vMac}(macKey, saltStr, nonceStr, cipherStr)
        if #gotMac ~= #expMac then
            return nil, "Invalid password."
        end
        local macDiff = 0
        for idx = 1, #expMac do
            macDiff = macDiff + _bxor(string.byte(gotMac, idx), string.byte(expMac, idx))
        end
        if macDiff ~= 0 then
            return nil, "Invalid password."
        end
        local compStr = _xorStream(encKey, nonceStr, cipherStr)
        local plain = ${vLZ4}(compStr)
        if not plain then
            return nil, "Decryption integrity failed."
        end
        return plain, nil
    end

${testMode ? `    if type(__RIEL_TEST_UNLOCK) == "function" then
        return __RIEL_TEST_UNLOCK(${vUnlock})
    end\n` : ''}
    -- Mobile-friendly Password Gate UI for Delta Executor (Android / iOS / PC)
    local Players = game:GetService("Players")
    local CoreGui = game:GetService("CoreGui")
    local TweenService = game:GetService("TweenService")
    local lp = Players.LocalPlayer
    while not lp do
        task.wait(0.05)
        lp = Players.LocalPlayer
    end

    local function getAuthContainer()
        if type(gethui) == "function" then
            local okH, hui = pcall(gethui)
            if okH and hui then return hui end
        end
        local okCg = pcall(function() return CoreGui.Name end)
        if okCg and CoreGui then return CoreGui end
        return lp:WaitForChild("PlayerGui")
    end

    local container = getAuthContainer()
    pcall(function()
        local prev = container:FindFirstChild("RielAuthGateGui")
        if prev then prev:Destroy() end
    end)

    local sg = Instance.new("ScreenGui")
    sg.Name = "RielAuthGateGui"
    sg.ResetOnSpawn = false
    sg.IgnoreGuiInset = true
    sg.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
    sg.DisplayOrder = 2147483647
    local okPar = pcall(function() sg.Parent = container end)
    if not okPar or not sg.Parent then
        sg.Parent = lp:WaitForChild("PlayerGui")
    end

    local backdrop = Instance.new("Frame")
    backdrop.Size = UDim2.fromScale(1, 1)
    backdrop.BackgroundColor3 = Color3.fromRGB(6, 8, 14)
    backdrop.BackgroundTransparency = 0.45
    backdrop.BorderSizePixel = 0
    backdrop.Active = true
    backdrop.Parent = sg

    local card = Instance.new("Frame")
    card.Size = UDim2.new(0, 316, 0, 214)
    card.AnchorPoint = Vector2.new(0.5, 0.5)
    card.Position = UDim2.fromScale(0.5, 0.46)
    card.BackgroundColor3 = Color3.fromRGB(16, 19, 29)
    card.BorderSizePixel = 0
    card.Active = true
    card.Parent = backdrop

    local cCorner = Instance.new("UICorner")
    cCorner.CornerRadius = UDim.new(0, 12)
    cCorner.Parent = card

    local cStroke = Instance.new("UIStroke")
    cStroke.Color = Color3.fromRGB(95, 145, 255)
    cStroke.Transparency = 0.45
    cStroke.Thickness = 1.4
    cStroke.Parent = card

    local title = Instance.new("TextLabel")
    title.Size = UDim2.new(1, -28, 0, 28)
    title.Position = UDim2.new(0, 14, 0, 14)
    title.BackgroundTransparency = 1
    title.Font = Enum.Font.GothamBold
    title.Text = "Riel Private v" .. RIEL_VERSION
    title.TextSize = 18
    title.TextColor3 = Color3.fromRGB(240, 245, 255)
    title.TextXAlignment = Enum.TextXAlignment.Left
    title.Parent = card

    local sub = Instance.new("TextLabel")
    sub.Size = UDim2.new(1, -28, 0, 20)
    sub.Position = UDim2.new(0, 14, 0, 42)
    sub.BackgroundTransparency = 1
    sub.Font = Enum.Font.Gotham
    sub.Text = "Encrypted Script — Enter Password to Unlock"
    sub.TextSize = 12
    sub.TextColor3 = Color3.fromRGB(160, 175, 205)
    sub.TextXAlignment = Enum.TextXAlignment.Left
    sub.Parent = card

    local boxWrap = Instance.new("Frame")
    boxWrap.Size = UDim2.new(1, -28, 0, 40)
    boxWrap.Position = UDim2.new(0, 14, 0, 72)
    boxWrap.BackgroundColor3 = Color3.fromRGB(24, 28, 42)
    boxWrap.BorderSizePixel = 0
    boxWrap.Parent = card

    local bCorner = Instance.new("UICorner")
    bCorner.CornerRadius = UDim.new(0, 8)
    bCorner.Parent = boxWrap

    local bStroke = Instance.new("UIStroke")
    bStroke.Color = Color3.fromRGB(70, 90, 130)
    bStroke.Transparency = 0.35
    bStroke.Thickness = 1
    bStroke.Parent = boxWrap

    local pwBox = Instance.new("TextBox")
    pwBox.Size = UDim2.new(1, -18, 1, 0)
    pwBox.Position = UDim2.new(0, 9, 0, 0)
    pwBox.BackgroundTransparency = 1
    pwBox.Font = Enum.Font.Gotham
    pwBox.PlaceholderText = "Enter password..."
    pwBox.PlaceholderColor3 = Color3.fromRGB(115, 128, 155)
    pwBox.Text = ""
    pwBox.TextSize = 15
    pwBox.TextColor3 = Color3.fromRGB(245, 248, 255)
    pwBox.ClearTextOnFocus = false
    pwBox.TextXAlignment = Enum.TextXAlignment.Left
    pwBox.Parent = boxWrap

    local statusLbl = Instance.new("TextLabel")
    statusLbl.Size = UDim2.new(1, -28, 0, 20)
    statusLbl.Position = UDim2.new(0, 14, 0, 118)
    statusLbl.BackgroundTransparency = 1
    statusLbl.Font = Enum.Font.GothamSemibold
    statusLbl.Text = "Ready"
    statusLbl.TextSize = 12
    statusLbl.TextColor3 = Color3.fromRGB(130, 165, 225)
    statusLbl.TextXAlignment = Enum.TextXAlignment.Left
    statusLbl.Parent = card

    local unlockBtn = Instance.new("TextButton")
    unlockBtn.Size = UDim2.new(0.62, -18, 0, 42)
    unlockBtn.Position = UDim2.new(0, 14, 0, 154)
    unlockBtn.BackgroundColor3 = Color3.fromRGB(58, 120, 245)
    unlockBtn.BorderSizePixel = 0
    unlockBtn.Font = Enum.Font.GothamBold
    unlockBtn.Text = "Unlock & Load"
    unlockBtn.TextSize = 14
    unlockBtn.TextColor3 = Color3.fromRGB(255, 255, 255)
    unlockBtn.AutoButtonColor = true
    unlockBtn.Parent = card

    local uCorner = Instance.new("UICorner")
    uCorner.CornerRadius = UDim.new(0, 8)
    uCorner.Parent = unlockBtn

    local cancelBtn = Instance.new("TextButton")
    cancelBtn.Size = UDim2.new(0.38, -14, 0, 42)
    cancelBtn.Position = UDim2.new(0.62, 0, 0, 154)
    cancelBtn.BackgroundColor3 = Color3.fromRGB(40, 45, 62)
    cancelBtn.BorderSizePixel = 0
    cancelBtn.Font = Enum.Font.GothamSemibold
    cancelBtn.Text = "Cancel"
    cancelBtn.TextSize = 14
    cancelBtn.TextColor3 = Color3.fromRGB(220, 225, 235)
    cancelBtn.AutoButtonColor = true
    cancelBtn.Parent = card

    local xCorner = Instance.new("UICorner")
    xCorner.CornerRadius = UDim.new(0, 8)
    xCorner.Parent = cancelBtn

    local busy = false
    local lastTapAt = 0

    local function attemptUnlock()
        local nowClk = os.clock()
        if busy or (nowClk - lastTapAt) < 0.25 then return end
        lastTapAt = nowClk
        busy = true
        statusLbl.TextColor3 = Color3.fromRGB(255, 215, 110)
        statusLbl.Text = "Decrypting payload..."
        unlockBtn.Text = "Checking..."
        task.wait(0.03)

        local entered = pwBox.Text or ""
        local okCall, plain, errMsg = pcall(${vUnlock}, entered)
        if not okCall or not plain then
            statusLbl.TextColor3 = Color3.fromRGB(255, 95, 95)
            statusLbl.Text = errMsg or "Wrong password!"
            unlockBtn.Text = "Unlock & Load"
            bStroke.Color = Color3.fromRGB(255, 85, 85)
            busy = false
            return
        end

        statusLbl.TextColor3 = Color3.fromRGB(115, 245, 150)
        statusLbl.Text = "Verified! Compiling script..."
        task.wait(0.02)

        local fn, loadErr = loadstring(plain)
        plain = nil
        _payload.d = nil
        if not fn then
            statusLbl.TextColor3 = Color3.fromRGB(255, 95, 95)
            statusLbl.Text = "Compile error: " .. tostring(loadErr):sub(1, 36)
            unlockBtn.Text = "Unlock & Load"
            busy = false
            return
        end

        pcall(function() sg:Destroy() end)
        fn()
    end

    unlockBtn.Activated:Connect(attemptUnlock)
    unlockBtn.MouseButton1Click:Connect(attemptUnlock)
    pwBox.FocusLost:Connect(function(enterPressed)
        if enterPressed then
            attemptUnlock()
        end
    end)

    local function closeGate()
        if (os.clock() - lastTapAt) < 0.25 then return end
        lastTapAt = os.clock()
        pcall(function() sg:Destroy() end)
    end
    cancelBtn.Activated:Connect(closeGate)
    cancelBtn.MouseButton1Click:Connect(closeGate)

    pcall(function()
        card.Size = UDim2.new(0, 296, 0, 198)
        TweenService:Create(card, TweenInfo.new(0.18, Enum.EasingStyle.Quad, Enum.EasingDirection.Out), { Size = UDim2.new(0, 316, 0, 214) }):Play()
    end)
end
`;
}

module.exports = {
  buildEncryptedScript,
  KDF_ROUNDS,
};
