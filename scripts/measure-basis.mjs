// Offline experiment only. Place the upstream Basis encoder .js (renamed
// .cjs) and .wasm together in the directory passed as the first argument.
import { execFileSync } from 'node:child_process';
import { readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const folder = process.argv[2] ?? '.review/goal2b/codec';
const { default: initialize } = await import(pathToFileURL(resolve(folder, 'basis_encoder.cjs')).href);
const basis = await initialize({
  wasmBinary: readFileSync(resolve(folder, 'basis_encoder.wasm')),
  print() {},
});
basis.initializeBasis();

function encode(pixels, kind) {
  const encoder = new basis.BasisEncoder();
  const buffer = new Uint8Array(pixels.length * 2);
  try {
    const srgb = kind === 'diff';
    encoder.setUASTC(true);
    encoder.setCreateKTX2File(true);
    encoder.setKTX2UASTCSupercompression(true);
    encoder.setKTX2AndBasisSRGBTransferFunc(srgb);
    encoder.setPerceptual(srgb);
    encoder.setMipSRGB(srgb);
    encoder.setMipGen(true);
    encoder.setMipRenormalize(kind === 'nor_gl');
    encoder.setSliceSourceImage(0, pixels, 512, 512, false);
    const bytes = encoder.encode(buffer);
    assert.ok(bytes > 0 && bytes <= buffer.length);
    return buffer.slice(0, bytes);
  } finally {
    encoder.delete();
  }
}

function decode(bytes) {
  const file = new basis.KTX2File(bytes);
  try {
    assert.ok(file.isValid() && file.startTranscoding());
    assert.equal(file.getLevels(), 10);
    const rgba = basis.transcoder_texture_format.cTFRGBA32.value;
    const pixels = new Uint8Array(file.getImageTranscodedSizeInBytes(0, 0, 0, rgba));
    assert.ok(file.transcodeImage(pixels, 0, 0, 0, rgba, 0, -1, -1));
    return pixels;
  } finally {
    file.close();
    file.delete();
  }
}

// Report channel error against the existing decoded derivatives. For normal
// maps the angle between unit directions is easier to interpret than PSNR.
function error(src, dst, normals) {
  assert.equal(src.length, dst.length);
  const count = src.length / 4;
  let squared = 0,
    radians = 0;
  for (let i = 0; i < src.length; i += 4) {
    const a = src[i] - 127.5,
      b = src[i + 1] - 127.5,
      c = src[i + 2] - 127.5;
    const x = dst[i] - 127.5,
      y = dst[i + 1] - 127.5,
      z = dst[i + 2] - 127.5;
    squared += (x - a) ** 2 + (y - b) ** 2 + (z - c) ** 2;
    if (normals) {
      const cosine = (a * x + b * y + c * z) / (Math.hypot(a, b, c) * Math.hypot(x, y, z));
      radians += Math.acos(Math.min(1, Math.max(-1, cosine)));
    }
  }
  return {
    psnrDb: Number((10 * Math.log10((255 ** 2 * count * 3) / squared)).toFixed(2)),
    degrees: normals ? Number(((radians * 180) / (Math.PI * count)).toFixed(2)) : undefined,
  };
}

const rows = [];
for (const family of ['wood_planks_dirt', 'rock_face_03', 'rough_plaster_broken']) {
  for (const kind of ['diff', 'nor_gl', 'arm']) {
    const path = 'assets/materials/' + family + '_' + kind + '.jpg';
    const pixels = new Uint8Array(
      execFileSync('ffmpeg', ['-loglevel', 'error', '-i', path, '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'], {
        maxBuffer: 5e6,
      }),
    );
    assert.equal(pixels.length, 512 * 512 * 4);
    const encoded = encode(pixels, kind);
    const start = performance.now();
    const result = decode(encoded);
    const ms = Number((performance.now() - start).toFixed(2));
    rows.push({
      family,
      kind,
      jpeg: statSync(path).size,
      ktx2: encoded.length,
      ms,
      ...error(pixels, result, kind === 'nor_gl'),
    });
  }
}
console.log(JSON.stringify(rows, null, 2));
