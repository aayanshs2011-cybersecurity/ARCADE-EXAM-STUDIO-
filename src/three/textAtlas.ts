import * as THREE from 'three';
import { LANGUAGES_117 } from '../data/languages117';

const SCRIPT_FONT_STACK =
  '"Cormorant Garamond", "Noto Serif", "Geeza Pro", "Kohinoor Devanagari", ' +
  '"Kohinoor Bangla", "Kohinoor Telugu", "Tamil Sangam MN", "Malayalam Sangam MN", ' +
  '"Kannada Sangam MN", "Gurmukhi Sangam MN", "Hiragino Mincho ProN", "Yu Mincho", ' +
  '"Apple SD Gothic Neo", "PingFang SC", "Microsoft YaHei", "Noto Sans", ' +
  '"Segoe UI", Georgia, serif';

export interface TextAtlasBundle {
  petalTex: THREE.CanvasTexture;
  stemTex: THREE.CanvasTexture;
  spriteTex: THREE.CanvasTexture;
  spriteCols: number;
  spriteRows: number;
  spriteCount: number;
  dispose: () => void;
}

/**
 * Generates high-resolution procedural CanvasTextures densely woven from all
 * 117 authentic Unicode "I love you" phrases. Designed with crisp stroke edges,
 * tight concentric row packing, and high contrast so both wide hero views and
 * deep macro petal close-ups match the luminous holographic text-rose look.
 */
export function buildTextAtlases(renderer: THREE.WebGLRenderer): TextAtlasBundle {
  const maxAniso = Math.min(renderer.capabilities.getMaxAnisotropy() || 4, 16);

  // 1. PETAL FABRIC ATLAS — 2048x2048 crisp high-contrast concentric text rows
  const pSize = 2048;
  const pCanvas = document.createElement('canvas');
  pCanvas.width = pSize;
  pCanvas.height = pSize;
  const pCtx = pCanvas.getContext('2d')!;
  pCtx.clearRect(0, 0, pSize, pSize);
  pCtx.textBaseline = 'middle';

  const rowCount = 40;
  const rowHeight = pSize / rowCount;
  let langIdx = 0;

  for (let row = 0; row < rowCount; row++) {
    const y = row * rowHeight + rowHeight * 0.52;
    const isBrightRow = row % 4 === 0 || row < 2;
    const fontSize = isBrightRow ? 36 : 30 + (row % 3) * 2;
    pCtx.font = `${isBrightRow ? 600 : 500} ${fontSize}px ${SCRIPT_FONT_STACK}`;

    let x = -((row * 173) % 260);
    while (x < pSize + 200) {
      const entry = LANGUAGES_117[langIdx % LANGUAGES_117.length];
      langIdx += 1;

      const phrase = entry.text;
      // Vary luminance subtly per phrase for authentic lacy sparkle texture
      const roll = ((langIdx * 2654435761) >>> 0) / 4294967296;
      const alpha = isBrightRow
        ? 0.90 + roll * 0.10
        : 0.62 + roll * 0.34;

      // Subtle cool-mint whisper accent on ~6% of phrases (matches macro close-up tinting)
      const isMintWhisper = roll > 0.945;
      pCtx.fillStyle = isMintWhisper
        ? `rgba(182, 255, 224, ${alpha.toFixed(3)})`
        : `rgba(255, 246, 251, ${alpha.toFixed(3)})`;
      pCtx.fillText(phrase, x, y);

      const metrics = pCtx.measureText(phrase);
      x += metrics.width + 18 + (langIdx % 3) * 6;

      // Delicate dot separator between adjacent languages
      pCtx.fillStyle = `rgba(255, 210, 232, ${(alpha * 0.58).toFixed(3)})`;
      pCtx.fillText('·', x - 11, y);
    }
  }

  const petalTex = new THREE.CanvasTexture(pCanvas);
  petalTex.colorSpace = THREE.SRGBColorSpace;
  petalTex.wrapS = THREE.RepeatWrapping;
  petalTex.wrapT = THREE.RepeatWrapping;
  petalTex.minFilter = THREE.LinearMipmapLinearFilter;
  petalTex.magFilter = THREE.LinearFilter;
  petalTex.anisotropy = maxAniso;
  petalTex.needsUpdate = true;

  // 2. STEM & LEAF ATLAS — bright mint-white filaments + micro-dots
  const sSize = 1024;
  const sCanvas = document.createElement('canvas');
  sCanvas.width = sSize;
  sCanvas.height = sSize;
  const sCtx = sCanvas.getContext('2d')!;
  sCtx.clearRect(0, 0, sSize, sSize);
  sCtx.textBaseline = 'middle';

  const sRows = 28;
  const sRowH = sSize / sRows;
  for (let row = 0; row < sRows; row++) {
    const y = row * sRowH + sRowH * 0.5;
    sCtx.font = `600 ${24 + (row % 2) * 4}px ${SCRIPT_FONT_STACK}`;
    let x = -((row * 97) % 160);
    while (x < sSize + 140) {
      const entry = LANGUAGES_117[(row * 7 + langIdx) % LANGUAGES_117.length];
      langIdx += 1;
      const roll = ((langIdx * 1664525) >>> 0) / 4294967296;
      const a = 0.72 + roll * 0.28;
      sCtx.fillStyle = `rgba(218, 255, 238, ${a.toFixed(3)})`;
      sCtx.fillText(entry.text, x, y);
      x += sCtx.measureText(entry.text).width + 14;
    }
  }

  // Stippled luminous vein dots along stem canvas
  for (let i = 0; i < 650; i++) {
    const dx = ((i * 397) % sSize);
    const dy = ((i * 613) % sSize);
    const r = 1.2 + (i % 3) * 0.7;
    sCtx.fillStyle = 'rgba(180, 255, 224, 0.75)';
    sCtx.beginPath();
    sCtx.arc(dx, dy, r, 0, Math.PI * 2);
    sCtx.fill();
  }

  const stemTex = new THREE.CanvasTexture(sCanvas);
  stemTex.colorSpace = THREE.SRGBColorSpace;
  stemTex.wrapS = THREE.RepeatWrapping;
  stemTex.wrapT = THREE.RepeatWrapping;
  stemTex.minFilter = THREE.LinearMipmapLinearFilter;
  stemTex.magFilter = THREE.LinearFilter;
  stemTex.anisotropy = maxAniso;
  stemTex.needsUpdate = true;

  // 3. FLOATING AMBIENT WORD SPRITES ATLAS (4 cols x 16 rows = 64 crisp phrases)
  const spriteCols = 4;
  const spriteRows = 16;
  const cellW = 512;
  const cellH = 80;
  const aCanvas = document.createElement('canvas');
  aCanvas.width = spriteCols * cellW;
  aCanvas.height = spriteRows * cellH;
  const aCtx = aCanvas.getContext('2d')!;
  aCtx.clearRect(0, 0, aCanvas.width, aCanvas.height);
  aCtx.textAlign = 'center';
  aCtx.textBaseline = 'middle';

  const spriteCount = spriteCols * spriteRows;
  for (let i = 0; i < spriteCount; i++) {
    const entry = LANGUAGES_117[i % LANGUAGES_117.length];
    const col = i % spriteCols;
    const row = Math.floor(i / spriteCols);
    const cx = col * cellW + cellW / 2;
    const cy = row * cellH + cellH / 2;

    const fs = entry.text.length > 18 ? 30 : entry.text.length > 12 ? 36 : 42;
    aCtx.font = `600 ${fs}px ${SCRIPT_FONT_STACK}`;
    aCtx.fillStyle = 'rgba(255, 255, 255, 0.98)';
    aCtx.shadowColor = 'rgba(255, 130, 198, 0.72)';
    aCtx.shadowBlur = 11;
    aCtx.fillText(entry.text, cx, cy, cellW - 26);
  }

  const spriteTex = new THREE.CanvasTexture(aCanvas);
  spriteTex.colorSpace = THREE.SRGBColorSpace;
  spriteTex.minFilter = THREE.LinearMipmapLinearFilter;
  spriteTex.magFilter = THREE.LinearFilter;
  spriteTex.anisotropy = maxAniso;
  spriteTex.needsUpdate = true;

  return {
    petalTex,
    stemTex,
    spriteTex,
    spriteCols,
    spriteRows,
    spriteCount,
    dispose: () => {
      petalTex.dispose();
      stemTex.dispose();
      spriteTex.dispose();
    },
  };
}
