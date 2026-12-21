import fs from 'fs';
import path from 'path';
import zlib from 'zlib';

function createRetroIconPng(width, height, isMaskable = false) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData.writeUInt8(8, 8);
  ihdrData.writeUInt8(2, 9);
  ihdrData.writeUInt8(0, 10);
  ihdrData.writeUInt8(0, 11);
  ihdrData.writeUInt8(0, 12);

  function createChunk(type, data) {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const typeBuf = Buffer.from(type, 'ascii');
    const crcBuf = Buffer.alloc(4);

    let crc = 0xffffffff;
    const table = [];
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) {
        if (c & 1) c = 0xedb88320 ^ (c >>> 1);
        else c = c >>> 1;
      }
      table[n] = c;
    }
    function updateCrc(buf) {
      for (let i = 0; i < buf.length; i++) {
        crc = table[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
      }
    }
    updateCrc(typeBuf);
    updateCrc(data);
    crcBuf.writeInt32BE(~crc, 0);

    return Buffer.concat([len, typeBuf, data, crcBuf]);
  }

  const ihdrChunk = createChunk('IHDR', ihdrData);
  const rowSize = 1 + width * 3;
  const rawData = Buffer.alloc(height * rowSize);

  // Retro palette
  const BG = [12, 16, 14];          // #0c100e
  const PANEL = [19, 25, 22];       // #131916
  const BORDER = [47, 62, 54];      // #2f3e36
  const AMBER = [245, 158, 11];     // #f59e0b
  const MINT = [52, 211, 153];      // #34d399

  // Safe zone inset for maskable icons (16% padding around edges)
  const pad = isMaskable ? 0.16 : 0.085;
  const bThick = isMaskable ? 0.018 : 0.02;

  for (let y = 0; y < height; y++) {
    const rowOffset = y * rowSize;
    rawData[rowOffset] = 0;
    const ny = y / height;

    for (let x = 0; x < width; x++) {
      const pxOffset = rowOffset + 1 + x * 3;
      const nx = x / width;

      let color = BG;

      // Subtle inner panel with border
      const inOuter = nx >= pad && nx <= 1 - pad && ny >= pad && ny <= 1 - pad;
      const inInner =
        nx >= pad + bThick &&
        nx <= 1 - pad - bThick &&
        ny >= pad + bThick &&
        ny <= 1 - pad - bThick;

      if (inOuter) {
        color = inInner ? PANEL : BORDER;
      }

      // Normalize inside safe drawing box [0, 1]
      const sx = (nx - pad) / (1 - 2 * pad);
      const sy = (ny - pad) / (1 - 2 * pad);

      if (inInner) {
        // Subtle scanline modulation
        const scan = (y % 4 === 0) ? -2 : 0;

        // Terminal chevron `>` centered left
        // Upper leg: from (0.26, 0.30) to (0.50, 0.50)
        // Lower leg: from (0.26, 0.70) to (0.50, 0.50)
        const chevronThick = 0.068;
        let hitAmber = false;
        if (sx >= 0.22 && sx <= 0.54 && sy >= 0.24 && sy <= 0.76) {
          const t = (sx - 0.26) / 0.24;
          if (t >= 0 && t <= 1.08) {
            const topY = 0.30 + t * 0.20;
            const botY = 0.70 - t * 0.20;
            if (Math.abs(sy - topY) < chevronThick || Math.abs(sy - botY) < chevronThick) {
              hitAmber = true;
            }
          }
        }

        // Terminal cursor underscore `_` right side (mint)
        const hitMint = sx >= 0.56 && sx <= 0.78 && sy >= 0.61 && sy <= 0.70;

        // Two subtle log lines top-right
        const hitBar1 = sx >= 0.56 && sx <= 0.78 && sy >= 0.30 && sy <= 0.35;
        const hitBar2 = sx >= 0.56 && sx <= 0.70 && sy >= 0.40 && sy <= 0.45;

        if (hitAmber) {
          color = AMBER;
        } else if (hitMint) {
          color = MINT;
        } else if (hitBar1) {
          color = [96, 68, 22];
        } else if (hitBar2) {
          color = [64, 48, 20];
        } else {
          color = [
            Math.max(0, PANEL[0] + scan),
            Math.max(0, PANEL[1] + scan),
            Math.max(0, PANEL[2] + scan),
          ];
        }
      }

      rawData[pxOffset] = color[0];
      rawData[pxOffset + 1] = color[1];
      rawData[pxOffset + 2] = color[2];
    }
  }

  const compressedData = zlib.deflateSync(rawData);
  const idatChunk = createChunk('IDAT', compressedData);
  const iendChunk = createChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([signature, ihdrChunk, idatChunk, iendChunk]);
}

const publicDir = path.resolve('public');
if (!fs.existsSync(publicDir)) {
  fs.mkdirSync(publicDir, { recursive: true });
}

fs.writeFileSync(path.join(publicDir, 'pwa-192x192.png'), createRetroIconPng(192, 192, false));
fs.writeFileSync(path.join(publicDir, 'pwa-512x512.png'), createRetroIconPng(512, 512, false));
fs.writeFileSync(path.join(publicDir, 'pwa-maskable-512x512.png'), createRetroIconPng(512, 512, true));
fs.writeFileSync(path.join(publicDir, 'apple-touch-icon.png'), createRetroIconPng(180, 180, false));
fs.writeFileSync(path.join(publicDir, 'favicon.ico'), createRetroIconPng(32, 32, false));

console.log('TermLog retro icons generated successfully in public/');
