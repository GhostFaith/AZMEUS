/**
 * Pure Node.js PS4 .PKG Inspector & Unpacker
 * Ported from Muggle345/PKGInstall (shadPS4 PKG/PFS0/PFSC & PSF parser).
 * Uses Node.js built-in crypto (RSA-PKCS1, AES-128-CBC, AES-128-XTS, HMAC-SHA256) and zlib.
 */
const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const crypto = require('crypto');
const zlib = require('zlib');

const PKG_MAGIC = 0x7F434E54;
const PFSC_MAGIC = 0x43534650;
const PSF_MAGIC = 0x00505346;

const PFS_FILE = 2;
const PFS_DIR = 3;
const PFS_CURRENT_DIR = 4;

const PKG_CONTENT_FLAGS = [
  [0x100000, 'FIRST_PATCH'],
  [0x200000, 'PATCHGO'],
  [0x400000, 'REMASTER'],
  [0x800000, 'PS_CLOUD'],
  [0x2000000, 'GD_AC'],
  [0x4000000, 'NON_GAME'],
  [0x8000000, 'UNKNOWN_0x8000000'],
  [0x40000000, 'SUBSEQUENT_PATCH'],
  [0x41000000, 'DELTA_PATCH'],
  [0x60000000, 'CUMULATIVE_PATCH']
];

let _cachedKeys = null;
function loadUserSuppliedPkgKeys() {
  let fakeJwk = null;
  let dk3Jwk = null;

  if (process.env.AZMEUS_PKG_FAKE_KEY) {
    try { fakeJwk = JSON.parse(process.env.AZMEUS_PKG_FAKE_KEY); } catch {}
  }
  if (process.env.AZMEUS_PKG_DK3_KEY) {
    try { dk3Jwk = JSON.parse(process.env.AZMEUS_PKG_DK3_KEY); } catch {}
  }

  if (!fakeJwk || !dk3Jwk) {
    const localKeysPath = path.join(__dirname, '..', 'pkg_keys.json');
    if (fs.existsSync(localKeysPath)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(localKeysPath, 'utf8'));
        if (!fakeJwk && parsed.fakeKeyJwk) fakeJwk = parsed.fakeKeyJwk;
        if (!dk3Jwk && parsed.dk3KeyJwk) dk3Jwk = parsed.dk3KeyJwk;
      } catch {}
    }
  }

  return { fakeJwk, dk3Jwk };
}

function getRsaKeys() {
  if (!_cachedKeys) {
    const { fakeJwk, dk3Jwk } = loadUserSuppliedPkgKeys();
    if (!fakeJwk && !dk3Jwk) {
      throw new Error(
        'AZMEUS does not bundle cryptographic decryption keys. Provide your own homebrew/user keys via pkg_keys.json or AZMEUS_PKG_FAKE_KEY / AZMEUS_PKG_DK3_KEY.'
      );
    }
    _cachedKeys = {
      fake: fakeJwk ? crypto.createPrivateKey({ key: fakeJwk, format: 'jwk' }) : null,
      dk3: dk3Jwk ? crypto.createPrivateKey({ key: dk3Jwk, format: 'jwk' }) : null
    };
  }
  return _cachedKeys;
}

function rsa2048Decrypt(ciphertext256, isDk3) {
  const keys = getRsaKeys();
  const key = isDk3 ? keys.dk3 : keys.fake;
  if (!key) {
    throw new Error(
      `Missing user-supplied ${isDk3 ? 'dk3KeyJwk' : 'fakeKeyJwk'} key. AZMEUS does not bundle decryption keys.`
    );
  }
  const plain = crypto.privateDecrypt(
    { key, padding: crypto.constants.RSA_PKCS1_PADDING },
    ciphertext256
  );
  return plain.subarray(0, 32);
}

function ivKeyHash256(entryRaw32, dk3) {
  const input = Buffer.concat([entryRaw32, dk3]);
  return crypto.createHash('sha256').update(input).digest();
}

function aes128CbcDecryptNoPad(ivKey32, ciphertext) {
  const iv = ivKey32.subarray(0, 16);
  const key = ivKey32.subarray(16, 32);
  const alignedLen = ciphertext.length - (ciphertext.length % 16);
  if (alignedLen === 0) return Buffer.from(ciphertext);
  const decipher = crypto.createDecipheriv('aes-128-cbc', key, iv);
  decipher.setAutoPadding(false);
  const decHead = Buffer.concat([decipher.update(ciphertext.subarray(0, alignedLen)), decipher.final()]);
  if (alignedLen < ciphertext.length) {
    return Buffer.concat([decHead, ciphertext.subarray(alignedLen)]);
  }
  return decHead;
}

function safeResolveInside(baseDir, relOrAbs) {
  const baseResolved = path.resolve(baseDir);
  const candidate = path.isAbsolute(relOrAbs) ? path.resolve(relOrAbs) : path.resolve(baseResolved, relOrAbs);
  if (candidate !== baseResolved && !candidate.startsWith(baseResolved + path.sep)) {
    throw new Error(`Caminho inseguro fora da pasta destino: ${relOrAbs}`);
  }
  return candidate;
}

function pfsGenCryptoKey(ekpfs32, seed16) {
  const d = Buffer.alloc(20);
  d.writeUInt32LE(1, 0);
  seed16.copy(d, 4, 0, 16);
  const digest = crypto.createHmac('sha256', ekpfs32).update(d).digest();
  return {
    tweakKey: digest.subarray(0, 16),
    dataKey: digest.subarray(16, 32)
  };
}

function decryptPFS(dataKey16, tweakKey16, srcBuf, startSector = 0n) {
  const fullLen = srcBuf.length - (srcBuf.length % 0x1000);
  const dst = Buffer.allocUnsafe(srcBuf.length);
  if (fullLen < srcBuf.length) srcBuf.copy(dst, fullLen, fullLen);
  const combinedKey = Buffer.concat([dataKey16, tweakKey16]);
  const iv = Buffer.alloc(16);
  for (let off = 0; off < fullLen; off += 0x1000) {
    const sector = startSector + BigInt(off / 0x1000);
    iv.writeBigUInt64LE(sector, 0);
    const dec = crypto.createDecipheriv('aes-128-xts', combinedKey, iv);
    const chunk = dec.update(srcBuf.subarray(off, off + 0x1000));
    chunk.copy(dst, off);
  }
  return dst;
}

function parsePsf(psfBuf) {
  const out = {};
  if (!Buffer.isBuffer(psfBuf) || psfBuf.length < 0x14) return out;
  if (psfBuf.readUInt32BE(0) !== PSF_MAGIC) return out;
  const keyTableOffset = psfBuf.readUInt32LE(8);
  const dataTableOffset = psfBuf.readUInt32LE(12);
  const count = psfBuf.readUInt32LE(16);
  for (let i = 0; i < count; i++) {
    const off = 0x14 + i * 0x10;
    if (off + 0x10 > psfBuf.length) break;
    const keyOffset = psfBuf.readUInt16LE(off);
    const fmt = psfBuf.readUInt16BE(off + 2);
    const paramLen = psfBuf.readUInt32LE(off + 4);
    const dataOffset = psfBuf.readUInt32LE(off + 12);

    const kStart = keyTableOffset + keyOffset;
    if (kStart >= psfBuf.length) continue;
    let kEnd = kStart;
    while (kEnd < psfBuf.length && psfBuf[kEnd] !== 0) kEnd++;
    const key = psfBuf.subarray(kStart, kEnd).toString('utf8');

    const dStart = dataTableOffset + dataOffset;
    if (dStart + paramLen > psfBuf.length) continue;
    if (fmt === 0x0204) {
      let val = psfBuf.subarray(dStart, dStart + paramLen).toString('utf8');
      const nul = val.indexOf('\0');
      if (nul !== -1) val = val.slice(0, nul);
      out[key] = val;
    } else if (fmt === 0x0404 && paramLen >= 4) {
      out[key] = psfBuf.readInt32LE(dStart);
    } else {
      out[key] = psfBuf.subarray(dStart, dStart + paramLen);
    }
  }
  return out;
}

function readPkgHeader(hdrBuf) {
  if (hdrBuf.length < 0x440) {
    throw new Error('Ficheiro demasiado pequeno para ser um PKG PS4 válido.');
  }
  const magic = hdrBuf.readUInt32BE(0x00);
  if (magic !== PKG_MAGIC) {
    throw new Error('Ficheiro inválido: assinatura CNT (.pkg PS4) não encontrada.');
  }
  const contentId = hdrBuf.subarray(0x40, 0x64).toString('ascii').replace(/\0+$/g, '');
  const titleId = hdrBuf.subarray(0x47, 0x50).toString('ascii').replace(/\0+$/g, '');
  const contentFlagsVal = hdrBuf.readUInt32BE(0x78);
  const flags = [];
  for (const [bit, label] of PKG_CONTENT_FLAGS) {
    if ((contentFlagsVal & bit) !== 0) flags.push(label);
  }
  return {
    magic,
    pkgType: hdrBuf.readUInt32BE(0x04),
    fileCount: hdrBuf.readUInt32BE(0x0C),
    tableEntryCount: hdrBuf.readUInt32BE(0x10),
    tableEntryOffset: hdrBuf.readUInt32BE(0x18),
    bodyOffset: hdrBuf.readBigUInt64BE(0x20),
    bodySize: hdrBuf.readBigUInt64BE(0x28),
    contentOffset: hdrBuf.readBigUInt64BE(0x30),
    contentSize: hdrBuf.readBigUInt64BE(0x38),
    contentId,
    titleId,
    drmType: hdrBuf.readUInt32BE(0x70),
    contentType: hdrBuf.readUInt32BE(0x74),
    contentFlags: contentFlagsVal,
    flags,
    pfsImageCount: hdrBuf.readUInt32BE(0x404),
    pfsImageFlags: hdrBuf.readBigUInt64BE(0x408),
    pfsImageOffset: hdrBuf.readBigUInt64BE(0x410),
    pfsImageSize: hdrBuf.readBigUInt64BE(0x418),
    pkgSize: hdrBuf.readBigUInt64BE(0x430),
    pfsCacheSize: hdrBuf.readUInt32BE(0x43C)
  };
}

function readPkgEntries(tableBuf, count) {
  const entries = [];
  for (let i = 0; i < count; i++) {
    const off = i * 32;
    if (off + 32 > tableBuf.length) break;
    const raw = Buffer.from(tableBuf.subarray(off, off + 32));
    entries.push({
      raw,
      id: raw.readUInt32BE(0),
      filenameOffset: raw.readUInt32BE(4),
      flags1: raw.readUInt32BE(8),
      flags2: raw.readUInt32BE(12),
      offset: raw.readUInt32BE(16),
      size: raw.readUInt32BE(20)
    });
  }
  return entries;
}

function findPfscOffset(pfsDecrypted) {
  for (let i = 0x20000; i + 4 <= pfsDecrypted.length; i += 0x10000) {
    if (pfsDecrypted.readUInt32LE(i) === PFSC_MAGIC) {
      return i;
    }
  }
  return -1;
}

function yieldTick() {
  return new Promise(resolve => setImmediate(resolve));
}

async function inspectPkg(pkgPath) {
  if (!pkgPath || !fs.existsSync(pkgPath)) {
    throw new Error('Ficheiro .PKG não encontrado no caminho indicado.');
  }
  const st = await fsp.stat(pkgPath);
  const fh = await fsp.open(pkgPath, 'r');
  try {
    const hdrBuf = Buffer.alloc(0x440);
    await fh.read(hdrBuf, 0, 0x440, 0);
    const hdr = readPkgHeader(hdrBuf);

    const tableLen = hdr.tableEntryCount * 32;
    const tableBuf = Buffer.alloc(tableLen);
    if (tableLen > 0) {
      await fh.read(tableBuf, 0, tableLen, hdr.tableEntryOffset);
    }
    const entries = readPkgEntries(tableBuf, hdr.tableEntryCount);

    let psfData = {};
    const sfoEntry = entries.find(e => PKG_ENTRY_NAMES[e.id] === 'param.sfo');
    if (sfoEntry && sfoEntry.size > 0 && sfoEntry.size < 4 * 1024 * 1024) {
      const sfoBuf = Buffer.alloc(sfoEntry.size);
      await fh.read(sfoBuf, 0, sfoEntry.size, sfoEntry.offset);
      psfData = parsePsf(sfoBuf);
    }

    return {
      fileName: path.basename(pkgPath),
      fileSize: st.size,
      pkgSize: Number(hdr.pkgSize),
      titleId: psfData.TITLE_ID || hdr.titleId || 'UNKNOWN',
      title: psfData.TITLE || hdr.contentId || path.basename(pkgPath, '.pkg'),
      contentId: psfData.CONTENT_ID || hdr.contentId,
      version: psfData.VERSION || psfData.APP_VER || '01.00',
      category: psfData.CATEGORY || '',
      flags: hdr.flags,
      entryCount: entries.length,
      hasPfs: hdr.pfsCacheSize > 0 && hdr.pfsImageSize > 0n
    };
  } finally {
    await fh.close();
  }
}

async function extractPkg(pkgPath, outputDir, onProgress = null) {
  if (!pkgPath || !fs.existsSync(pkgPath)) {
    throw new Error('Ficheiro .PKG não encontrado.');
  }
  const emit = (info) => {
    if (typeof onProgress === 'function') {
      try { onProgress(info); } catch {}
    }
  };

  const st = await fsp.stat(pkgPath);
  const fh = await fsp.open(pkgPath, 'r');
  try {
    emit({ phase: 'header', progress: 2, message: 'A ler cabeçalho do PKG...' });
    const hdrBuf = Buffer.alloc(0x440);
    await fh.read(hdrBuf, 0, 0x440, 0);
    const hdr = readPkgHeader(hdrBuf);

    if (Number(hdr.pkgSize) > st.size) {
      throw new Error('Ficheiro .PKG truncado ou incompleto no disco.');
    }
    if ((hdr.contentOffset + hdr.contentSize) > hdr.pkgSize) {
      throw new Error('Tamanho do conteúdo excede o tamanho declarado do .PKG.');
    }

    const tableLen = hdr.tableEntryCount * 32;
    const tableBuf = Buffer.alloc(tableLen);
    await fh.read(tableBuf, 0, tableLen, hdr.tableEntryOffset);
    const entries = readPkgEntries(tableBuf, hdr.tableEntryCount);

    // Pre-read SFO titleId for clean folder structure
    let titleId = hdr.titleId || 'PKG_UNPACKED';
    let sfoTitle = hdr.contentId || titleId;
    const sfoEntry = entries.find(e => PKG_ENTRY_NAMES[e.id] === 'param.sfo');
    if (sfoEntry && sfoEntry.size > 0 && sfoEntry.size < 4 * 1024 * 1024) {
      const sfoBuf = Buffer.alloc(sfoEntry.size);
      await fh.read(sfoBuf, 0, sfoEntry.size, sfoEntry.offset);
      const psf = parsePsf(sfoBuf);
      if (psf.TITLE_ID) titleId = String(psf.TITLE_ID).trim();
      if (psf.TITLE) sfoTitle = String(psf.TITLE).trim();
    }

    const folderSlug = hdr.flags.includes('CUMULATIVE_PATCH') || hdr.flags.includes('FIRST_PATCH') || hdr.flags.includes('SUBSEQUENT_PATCH')
      ? `${titleId}-patch`
      : titleId;
    const extractPath = path.join(outputDir, folderSlug);
    await fsp.mkdir(path.join(extractPath, 'sce_sys'), { recursive: true });

    // Pass 1: Extract DK3 & EKPFS keys (entries 0x10 and 0x20)
    emit({ phase: 'keys', progress: 6, message: 'A extrair chaves criptográficas do PKG...' });
    let dk3 = Buffer.alloc(32);
    let ekpfsKey = Buffer.alloc(32);

    const keyEntry = entries.find(e => e.id === 0x10);
    if (keyEntry) {
      // seed_digest(32) + digest1[7](7*32=224) + key1[0..3]
      const key1Offset = keyEntry.offset + 32 + (7 * 32) + (3 * 256);
      const key1_3 = Buffer.alloc(256);
      await fh.read(key1_3, 0, 256, key1Offset);
      try {
        dk3 = rsa2048Decrypt(key1_3, true);
      } catch (e) {
        throw new Error(`Não foi possível desencriptar ENTRY_KEYS (apenas fPKG / Fake PKGs são suportados diretamente): ${e.message}`);
      }
    }

    const imgEntry = entries.find(e => e.id === 0x20);
    if (imgEntry) {
      const imgKeyData = Buffer.alloc(256);
      await fh.read(imgKeyData, 0, 256, imgEntry.offset);
      const ivKey = ivKeyHash256(imgEntry.raw, dk3);
      const imgKey = aes128CbcDecryptNoPad(ivKey, imgKeyData);
      try {
        ekpfsKey = rsa2048Decrypt(imgKey, false);
      } catch (e) {
        throw new Error(`Não foi possível desencriptar IMAGE_KEY (apenas fPKG / Fake PKGs com FakeKeyset são suportados): ${e.message}`);
      }
    }

    // Pass 2: Extract sce_sys entries
    emit({ phase: 'sce_sys', progress: 12, message: 'A extrair metadados sce_sys...' });
    let sceCount = 0;
    for (const entry of entries) {
      const name = PKG_ENTRY_NAMES[entry.id] || '';
      const rawOutPath = name
        ? path.join(extractPath, 'sce_sys', ...name.split('/'))
        : path.join(extractPath, 'sce_sys', String(entry.id));
      const outPath = safeResolveInside(extractPath, rawOutPath);
      await fsp.mkdir(path.dirname(outPath), { recursive: true });
      if (entry.size > 0) {
        const data = Buffer.alloc(entry.size);
        await fh.read(data, 0, entry.size, entry.offset);
        let toWrite = data;
        if (entry.id === 0x400 || entry.id === 0x401 || entry.id === 0x402 || entry.id === 0x403) {
          const ivKey = ivKeyHash256(entry.raw, dk3);
          toWrite = aes128CbcDecryptNoPad(ivKey, data);
        }
        await fsp.writeFile(outPath, toWrite);
      } else {
        await fsp.writeFile(outPath, Buffer.alloc(0));
      }
      sceCount++;
    }

    // Pass 3: PFS decrypt & PFSC block map
    const cacheLen = hdr.pfsImageSize > 0n
      ? Math.min(Math.max(hdr.pfsCacheSize * 2, 0x40000), Number(hdr.pfsImageSize))
      : 0;
    if (cacheLen === 0 || hdr.pfsImageSize === 0n) {
      emit({ phase: 'done', progress: 100, extractedFiles: sceCount, totalFiles: sceCount, extractPath, message: 'Descompactação sce_sys concluída!' });
      return { success: true, extractPath, titleId, title: sfoTitle, extractedFiles: sceCount };
    }

    emit({ phase: 'pfs_header', progress: 18, message: 'A desencriptar imagem PFS (AES-128-XTS)...' });
    const seed = Buffer.alloc(16);
    await fh.read(seed, 0, 16, Number(hdr.pfsImageOffset + 0x370n));
    const { dataKey, tweakKey } = pfsGenCryptoKey(ekpfsKey, seed);

    const pfsEncrypted = Buffer.alloc(cacheLen);
    await fh.read(pfsEncrypted, 0, cacheLen, Number(hdr.pfsImageOffset));
    const pfsDecrypted = decryptPFS(dataKey, tweakKey, pfsEncrypted, 0n);

    const pfscOffset = findPfscOffset(pfsDecrypted);
    if (pfscOffset < 0) {
      throw new Error('Estrutura PFSC não encontrada na imagem PFS desencriptada (ficheiro pode estar encriptado com chave retail).');
    }
    const pfsc = pfsDecrypted.subarray(pfscOffset);
    const pfsChdr = {
      magic: pfsc.readUInt32LE(0x00),
      blockSz2: Number(pfsc.readBigUInt64LE(0x10)),
      blockOffsets: Number(pfsc.readBigUInt64LE(0x18)),
      dataLength: Number(pfsc.readBigUInt64LE(0x28))
    };
    const numBlocks = Math.floor(pfsChdr.dataLength / pfsChdr.blockSz2);
    const sectorMap = new Array(numBlocks + 1);
    for (let i = 0; i <= numBlocks; i++) {
      sectorMap[i] = pfsc.readBigUInt64LE(pfsChdr.blockOffsets + i * 8);
    }

    // Pass 4: Parse inodes and directory entries from PFSC metadata blocks
    let ndinode = 0;
    let ndinodeCounter = 0;
    let dinodeReached = false;
    let urootReached = false;
    const iNodeBuf = [];
    const extractPaths = new Map();
    const fsTable = [];
    let currentDir = extractPath;
    let entSize = 0;

    const readPfscBlockRaw = async (sectorOffBig, sectorSizeNum) => {
      const sectorOffsetNum = Number(sectorOffBig);
      if (sectorOffsetNum + sectorSizeNum <= pfsc.length) {
        return pfsc.subarray(sectorOffsetNum, sectorOffsetNum + sectorSizeNum);
      }
      const absPfsPos = sectorOffBig + BigInt(pfscOffset);
      const fileOffset = hdr.pfsImageOffset + absPfsPos;
      const currentSector = absPfsPos / 0x1000n;
      const sectorOffsetMask = absPfsPos & 0xFFFFFFFFFFFFF000n;
      const previousData = Number(absPfsPos - sectorOffsetMask);
      const alignedReadPos = Number(fileOffset) - previousData;
      const needBytes = Math.min(previousData + sectorSizeNum + 0x1000, st.size - alignedReadPos);
      const tmpBuf = Buffer.allocUnsafe(needBytes);
      await fh.read(tmpBuf, 0, needBytes, alignedReadPos);
      const pfsDec = decryptPFS(dataKey, tweakKey, tmpBuf, currentSector);
      return pfsDec.subarray(previousData, previousData + sectorSizeNum);
    };

    for (let i = 0; i < numBlocks; i++) {
      const sectorOffsetBig = sectorMap[i];
      const sectorSize = Number(sectorMap[i + 1] - sectorOffsetBig);
      const rawBlock = await readPfscBlockRaw(sectorOffsetBig, sectorSize);
      const decomp = sectorSize === 0x10000
        ? Buffer.from(rawBlock)
        : zlib.inflateSync(rawBlock);

      if (i === 0) {
        ndinode = decomp.readUInt32LE(0x30);
      }

      const occupiedBlocks = Math.ceil((ndinode * 0xA8) / 0x10000);
      if (i >= 1 && i <= occupiedBlocks) {
        for (let p = 0; p + 0xA8 <= decomp.length; p += 0xA8) {
          const mode = decomp.readUInt16LE(p);
          if (mode === 0) break;
          iNodeBuf.push({
            Mode: mode,
            Size: Number(decomp.readBigUInt64LE(p + 0x08)),
            Blocks: decomp.readUInt32LE(p + 0x60),
            loc: decomp.readUInt32LE(p + 0x64)
          });
        }
      }

      if (decomp.length >= 0x1F && decomp.subarray(0x10, 0x1F).toString('ascii') === 'flat_path_table') {
        urootReached = true;
      }
      if (urootReached) {
        let j = 0;
        while (j + 16 <= 0x10000 && j + 16 <= decomp.length) {
          const ino = decomp.readInt32LE(j);
          entSize = decomp.readInt32LE(j + 12);
          if (ino !== 0) {
            ndinodeCounter++;
          } else {
            extractPaths.set(ndinodeCounter, extractPath);
            urootReached = false;
            break;
          }
          if (!entSize || entSize <= 0) break;
          j += entSize;
        }
      }

      if (decomp.length >= 0x2A && decomp[0x10] === 0x2E && decomp.subarray(0x28, 0x2A).toString('ascii') === '..') {
        dinodeReached = true;
      }

      let endReached = false;
      if (dinodeReached) {
        let j = 0;
        while (j + 16 <= 0x10000 && j + 16 <= decomp.length) {
          const ino = decomp.readInt32LE(j);
          if (ino === 0) break;
          const type = decomp.readInt32LE(j + 4);
          const namelen = decomp.readInt32LE(j + 8);
          entSize = decomp.readInt32LE(j + 12);
          const name = decomp.subarray(j + 16, j + 16 + namelen).toString('utf8');

          const entryObj = { name, inode: ino, type };
          fsTable.push(entryObj);
          if (type === PFS_CURRENT_DIR) {
            currentDir = extractPaths.get(ino) || extractPath;
          }
          let fullTarget = currentDir;
          if (type !== PFS_CURRENT_DIR && name !== '.' && name !== '..') {
            fullTarget = safeResolveInside(extractPath, path.join(currentDir, name));
          } else if (name === '.' || name === '..') {
            fullTarget = currentDir;
          }
          extractPaths.set(ino, fullTarget);

          if (type === PFS_FILE || type === PFS_DIR) {
            if (type === PFS_DIR) {
              await fsp.mkdir(fullTarget, { recursive: true });
            }
            ndinodeCounter++;
            if ((ndinodeCounter + 1) === ndinode) {
              endReached = true;
            }
          }
          if (!entSize || entSize <= 0) break;
          j += entSize;
        }
        if (endReached) break;
      }
      if (i % 8 === 0) await yieldTick();
    }

    // Pass 5: Extract PFS files streaming block-by-block
    const fileEntries = fsTable.filter(e => e.type === PFS_FILE);
    const totalFiles = fileEntries.length;
    const pfscBufSize = 0x11000;
    const readBuf = Buffer.allocUnsafe(pfscBufSize);

    let extracted = 0;
    for (const fe of fileEntries) {
      const node = iNodeBuf[fe.inode];
      const outFilePath = extractPaths.get(fe.inode);
      if (!node || !outFilePath) continue;

      await fsp.mkdir(path.dirname(outFilePath), { recursive: true });
      const outFh = await fsp.open(outFilePath, 'w');
      try {
        let sizeDecompressed = 0;
        const nblocks = node.Blocks;
        const bsize = node.Size;
        const sectorLoc = node.loc;

        for (let j = 0; j < nblocks; j++) {
          const sectorOffset = sectorMap[sectorLoc + j];
          const sectorSize = Number(sectorMap[sectorLoc + j + 1] - sectorOffset);
          const absPfsPos = sectorOffset + BigInt(pfscOffset);
          const fileOffset = hdr.pfsImageOffset + absPfsPos;
          const currentSector = absPfsPos / 0x1000n;
          const sectorOffsetMask = absPfsPos & 0xFFFFFFFFFFFFF000n;
          const previousData = Number(absPfsPos - sectorOffsetMask);
          const alignedReadPos = Number(fileOffset) - previousData;

          const toRead = Math.min(pfscBufSize, st.size - alignedReadPos);
          if (toRead > 0) {
            await fh.read(readBuf, 0, toRead, alignedReadPos);
          }
          const sliceRead = toRead < pfscBufSize ? readBuf.subarray(0, toRead) : readBuf;
          const pfsDec = decryptPFS(dataKey, tweakKey, sliceRead, currentSector);
          const compChunk = pfsDec.subarray(previousData, previousData + sectorSize);
          const decompBlock = sectorSize === 0x10000
            ? compChunk
            : zlib.inflateSync(compChunk);

          sizeDecompressed += 0x10000;
          if (j < nblocks - 1) {
            await outFh.write(decompBlock, 0, decompBlock.length);
          } else {
            const writeSize = Math.max(0, decompBlock.length - (sizeDecompressed - bsize));
            if (writeSize > 0) {
              await outFh.write(decompBlock, 0, writeSize);
            }
          }
          if (j % 32 === 0) await yieldTick();
        }
      } finally {
        await outFh.close();
      }

      extracted++;
      const pct = 20 + Math.round((extracted / Math.max(1, totalFiles)) * 79);
      emit({
        phase: 'extract',
        progress: Math.min(99, pct),
        extractedFiles: extracted,
        totalFiles,
        currentFile: fe.name,
        message: `A descompactar (${extracted}/${totalFiles}): ${fe.name}`
      });
      await yieldTick();
    }

    emit({
      phase: 'done',
      progress: 100,
      extractedFiles: extracted,
      totalFiles,
      extractPath,
      message: `Concluído! ${extracted} ficheiro(s) descompactado(s) em ${folderSlug}`
    });
    return {
      success: true,
      extractPath,
      titleId,
      title: sfoTitle,
      extractedFiles: extracted,
      totalFiles
    };
  } finally {
    await fh.close();
  }
}

module.exports = {
  inspectPkg,
  extractPkg,
  parsePsf,
  decryptPFS,
  pfsGenCryptoKey,
  rsa2048Decrypt,
  readPkgHeader
};
