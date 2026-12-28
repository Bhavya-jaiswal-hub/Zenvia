import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';

const PRODUCTS_DIR = path.resolve('public/images/products');

/**
 * Finds the tight non-transparent bounding box of the bottle silhouette
 * (ignoring stray low-alpha noise and corner watermark specks),
 * zeroes faint noise outside the bottle, and exports 2 WebP widths.
 */
async function processBottle(srcName, outBase, widths) {
  const srcPath = path.join(PRODUCTS_DIR, srcName);
  const { data, info } = await sharp(srcPath)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  // Bottle sits centered horizontally; ignore outer corner noise/watermark
  let minX = info.width;
  let maxX = -1;
  let minY = info.height;
  let maxY = -1;

  for (let y = 100; y < info.height - 40; y++) {
    for (let x = 400; x < 1400; x++) {
      const a = data[(y * info.width + x) * 4 + 3];
      if (a > 12) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  const cropW = maxX - minX + 1;
  const cropH = maxY - minY + 1;
  const cropped = Buffer.alloc(cropW * cropH * 4);

  for (let y = 0; y < cropH; y++) {
    for (let x = 0; x < cropW; x++) {
      const srcIdx = ((minY + y) * info.width + (minX + x)) * 4;
      const dstIdx = (y * cropW + x) * 4;
      const a = data[srcIdx + 3];
      if (a <= 12) {
        cropped[dstIdx] = 0;
        cropped[dstIdx + 1] = 0;
        cropped[dstIdx + 2] = 0;
        cropped[dstIdx + 3] = 0;
      } else {
        cropped[dstIdx] = data[srcIdx];
        cropped[dstIdx + 1] = data[srcIdx + 1];
        cropped[dstIdx + 2] = data[srcIdx + 2];
        cropped[dstIdx + 3] = a;
      }
    }
  }

  const results = [];
  for (const w of widths) {
    const h = Math.round((cropH / cropW) * w);
    const outName = `${outBase}-${w}.webp`;
    const outPath = path.join(PRODUCTS_DIR, outName);
    await sharp(cropped, { raw: { width: cropW, height: cropH, channels: 4 } })
      .resize(w, h, { kernel: sharp.kernel.lanczos3 })
      .webp({ quality: 78, alphaQuality: 85, effort: 6 })
      .toFile(outPath);
    const bytes = fs.statSync(outPath).size;
    results.push({ file: outName, width: w, height: h, bytes });
  }
  return results;
}

/**
 * Converts lineup banner to WebP with soft edge transparency fade
 * so all 4 edges (and outer corners) melt seamlessly into #041524.
 */
async function processLineup(srcName, outBase, widths) {
  const srcPath = path.join(PRODUCTS_DIR, srcName);
  const { data, info } = await sharp(srcPath)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const w = info.width;
  const h = info.height;
  const feathered = Buffer.from(data);

  const smoothstep = (t) => {
    const c = Math.max(0, Math.min(1, t));
    return c * c * (3 - 2 * c);
  };

  for (let y = 0; y < h; y++) {
    const yn = y / (h - 1);
    const topFade = smoothstep(yn / 0.06);
    const botFade = smoothstep((1 - yn) / 0.035);

    for (let x = 0; x < w; x++) {
      const xn = x / (w - 1);
      const leftFade = smoothstep(xn / 0.16);
      const rightFade = smoothstep((1 - xn) / 0.16);

      // Extra smooth corner fade so outer corners reach 0 alpha cleanly
      const dx = (xn - 0.5) / 0.5;
      const dy = (yn - 0.5) / 0.5;
      const dist = Math.sqrt(dx * dx * 0.85 + dy * dy * 0.42);
      const radialFade = smoothstep((1.08 - dist) / 0.30);

      const alphaFactor = Math.min(topFade, botFade, leftFade, rightFade) * radialFade;
      const idx = (y * w + x) * 4;
      feathered[idx + 3] = Math.round(feathered[idx + 3] * alphaFactor);
    }
  }

  const results = [];
  for (const targetW of widths) {
    const targetH = Math.round((h / w) * targetW);
    const outName = `${outBase}-${targetW}.webp`;
    const outPath = path.join(PRODUCTS_DIR, outName);
    await sharp(feathered, { raw: { width: w, height: h, channels: 4 } })
      .resize(targetW, targetH, { kernel: sharp.kernel.lanczos3 })
      .webp({ quality: 82, alphaQuality: 90, effort: 6 })
      .toFile(outPath);
    const bytes = fs.statSync(outPath).size;
    results.push({ file: outName, width: targetW, height: targetH, bytes });
  }
  return results;
}

async function main() {
  const all = [
    ...(await processBottle('Zenvia-1L.png', 'zenvia-1l', [160, 300])),
    ...(await processBottle('Zenvia-500ml.png', 'zenvia-500ml', [160, 300])),
    ...(await processBottle('Zenvia-200ml.png', 'zenvia-200ml', [160, 300])),
    ...(await processLineup('Zenvia-Lineup.png', 'zenvia-lineup', [480, 960])),
  ];

  for (const r of all) {
    console.log(
      `${r.file.padEnd(24)} ${String(r.width + 'x' + r.height).padEnd(11)} ${(r.bytes / 1024).toFixed(2)} KB (${r.bytes} bytes)`,
    );
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
