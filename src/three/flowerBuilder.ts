import * as THREE from 'three';
import type { TextAtlasBundle } from './textAtlas';

export interface FlowerUniforms {
  uTime: { value: number };
  uAssemble: { value: number };
  uBloom: { value: number };
  uStem: { value: number };
  uBudGlow: { value: number };
  uParticleConverge: { value: number };
}

export interface BuiltFlowerScene {
  root: THREE.Group;
  uniforms: FlowerUniforms;
  dispose: () => void;
}

const GOLDEN_ANGLE = 2.399963229728653; // ~137.508 deg

function seededRandom(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

interface PetalBuildResult {
  petalsGeo: THREE.BufferGeometry;
  edgePointsGeo: THREE.BufferGeometry;
}

/**
 * Generates a wide, lush, ruffled peony/garden-rose composed of 116 scalloped
 * curved 3D petals across 9 golden-angle whorls, PLUS a synchronized point-cloud
 * filigree of sparkling pink-white dots tracing every curled petal rim and vein
 * so the flower matches the exact lacy typographic silhouette in the video.
 */
function buildMergedPetalsAndFiligree(): PetalBuildResult {
  const rand = seededRandom(20270208);
  const segU = 16;
  const segV = 14;

  // 9 Fibonacci whorls sculpted as a true classic garden rose:
  // Closed state: tight, high-centered goblet rosebud with spiraling inner cone & slightly recurved guard tips
  // Open state: lush wide rose bed with outer guard petals peeling back gracefully while inner heart stays spiraled
  const whorls = [
    { count: 6,  radius: 0.11, width: 0.66, height: 1.08, tiltClosed: 0.05, tiltOpen: 0.18, yOff: 0.28, ruffle: 0.04 },
    { count: 8,  radius: 0.19, width: 0.88, height: 1.24, tiltClosed: 0.09, tiltOpen: 0.36, yOff: 0.24, ruffle: 0.06 },
    { count: 10, radius: 0.28, width: 1.12, height: 1.42, tiltClosed: 0.13, tiltOpen: 0.56, yOff: 0.19, ruffle: 0.09 },
    { count: 12, radius: 0.38, width: 1.38, height: 1.62, tiltClosed: 0.18, tiltOpen: 0.78, yOff: 0.13, ruffle: 0.12 },
    { count: 14, radius: 0.49, width: 1.64, height: 1.82, tiltClosed: 0.22, tiltOpen: 0.99, yOff: 0.06, ruffle: 0.15 },
    { count: 15, radius: 0.60, width: 1.88, height: 2.00, tiltClosed: 0.27, tiltOpen: 1.19, yOff: -0.02, ruffle: 0.17 },
    { count: 16, radius: 0.71, width: 2.08, height: 2.16, tiltClosed: 0.33, tiltOpen: 1.38, yOff: -0.10, ruffle: 0.19 },
    { count: 16, radius: 0.79, width: 2.18, height: 2.26, tiltClosed: 0.39, tiltOpen: 1.56, yOff: -0.18, ruffle: 0.20 },
    { count: 15, radius: 0.85, width: 2.16, height: 2.22, tiltClosed: 0.45, tiltOpen: 1.72, yOff: -0.26, ruffle: 0.20 },
  ];

  const positions: number[] = [];
  const openPositions: number[] = [];
  const scatterOffsets: number[] = [];
  const uvs: number[] = [];
  const meta: number[] = []; // x: whorlNorm, y: tipV, z: edgeU, w: petalSeed
  const indices: number[] = [];

  // Synchronized glowing lace dots along curled petal margins & veins
  const ptClosed: number[] = [];
  const ptOpen: number[] = [];
  const ptScatter: number[] = [];
  const ptMeta: number[] = []; // x: whorlNorm, y: tipV, z: edgeU, w: petalSeed
  const ptSize: number[] = [];

  let vertexOffset = 0;
  let globalPetalIdx = 0;

  whorls.forEach((w, wIdx) => {
    const whorlNorm = wIdx / (whorls.length - 1);

    for (let i = 0; i < w.count; i++) {
      const azimuth =
        globalPetalIdx * GOLDEN_ANGLE +
        (rand() - 0.5) * 0.14 +
        wIdx * 0.27;
      const petalSeed = rand();
      const uvOffsetX = rand();
      const uvOffsetY = rand();
      // Tight crisp repeat so individual multilingual sentences stay clearly legible!
      const uvRepeatX = 0.36 + whorlNorm * 0.14;
      const uvRepeatY = 0.30 + whorlNorm * 0.14;

      const cosA = Math.cos(azimuth);
      const sinA = Math.sin(azimuth);

      const wMul = 0.90 + rand() * 0.22;
      const hMul = 0.91 + rand() * 0.18;
      const tiltClosed = w.tiltClosed + (rand() - 0.5) * 0.06;
      const tiltOpen = w.tiltOpen + (rand() - 0.5) * 0.14;
      const phaseFreq = 2.5 + Math.floor(rand() * 2) * 1.0;

      const sx = (rand() - 0.5) * 5.2;
      const sy = (rand() - 0.2) * 4.0;
      const sz = (rand() - 0.5) * 5.2;

      const evalPetalPoint = (u: number, v: number) => {
        const uSigned = u * 2 - 1;
        const edgeU = Math.abs(uSigned);

        // Full peony petal silhouette: narrow base -> broad rounded heart shoulders -> scalloped upper edge
        const baseWidth =
          Math.pow(Math.sin(Math.pow(v, 0.50) * Math.PI), 0.72) *
          (0.76 + 0.44 * Math.sin(v * Math.PI * 0.78));

        // Organic scalloped/fluted upper margin
        const scallopEdge =
          1.0 +
          Math.sin(uSigned * Math.PI * phaseFreq + petalSeed * 6.283) *
            0.055 *
            Math.pow(v, 1.8) +
          Math.sin(uSigned * 9.5 + petalSeed * 13.0) * 0.025 * Math.pow(v, 2.2);

        const localX = uSigned * (w.width * 0.5) * wMul * baseWidth;
        const localY = v * w.height * hMul * scallopEdge;

        // Classic rosebud cupping: deep snug spoon cup when closed, graceful rolled lip when open
        const cupClosed = (1 - uSigned * uSigned) * Math.sin(v * Math.PI) * 0.44;
        const cupOpen = (1 - uSigned * uSigned) * Math.sin(v * Math.PI * 0.92) * (0.30 + whorlNorm * 0.14);

        // Soft velvety rose petal ripples (gentler than spiky peony ruffles)
        const ruffleWave =
          (Math.sin(uSigned * Math.PI * phaseFreq + petalSeed * 6.283) * 0.65 +
            Math.cos(uSigned * 6.5 + petalSeed * 9.7) * 0.35) *
          w.ruffle *
          Math.pow(v, 1.9) *
          (0.28 + 0.72 * edgeU);

        // Signature rose recurved lip curling gracefully outward at the top margin
        const lipCurl = Math.pow(v, 2.3) * (0.34 + whorlNorm * 0.42);

        const toWorld = (tiltAngle: number, radiusScale: number, cup: number, curlScale: number, ruffleScale: number) => {
          const zLocal = -cup + lipCurl * curlScale + ruffleWave * ruffleScale;
          const sinT = Math.sin(tiltAngle);
          const cosT = Math.cos(tiltAngle);

          const py = localY * cosT - zLocal * sinT;
          const pz = localY * sinT + zLocal * cosT;

          const r = w.radius * radiusScale + pz;
          const wx = cosA * r - sinA * localX;
          const wz = sinA * r + cosA * localX;
          const wy = py + w.yOff;
          return [wx, wy, wz] as const;
        };

        // Closed bud: inner petals hug tight into a classic spiral teardrop crown;
        // outer guard petals already tease a tiny rolled-back rose lip at the top edge
        const closedPinch = Math.pow(v, 1.85) * (0.48 - whorlNorm * 0.12);
        const closedCurl = whorlNorm > 0.65 ? 0.34 : 0.12;
        const closed = toWorld(tiltClosed - closedPinch * 0.38, 0.50, cupClosed, closedCurl, 0.18);
        const opened = toWorld(tiltOpen, 1.0, cupOpen, 1.25, 1.05);

        return { closed, opened, edgeU };
      };

      for (let iv = 0; iv <= segV; iv++) {
        const v = iv / segV;
        for (let iu = 0; iu <= segU; iu++) {
          const u = iu / segU;
          const { closed, opened, edgeU } = evalPetalPoint(u, v);

          positions.push(closed[0], closed[1], closed[2]);
          openPositions.push(opened[0], opened[1], opened[2]);
          scatterOffsets.push(sx, sy, sz);

          // Slightly curve UVs upward to wrap words concentrically along the rounded rim
          const uCurve = uvOffsetX + u * uvRepeatX;
          const vCurve = uvOffsetY + (v - (1 - Math.abs(u * 2 - 1)) * 0.05) * uvRepeatY;
          uvs.push(uCurve, vCurve);
          meta.push(whorlNorm, v, edgeU, petalSeed);
        }
      }

      // Emit glowing stippled lace dots directly on the ruffled rim + delicate inner veins
      const rimDots = 18;
      for (let k = 0; k < rimDots; k++) {
        const u = k / (rimDots - 1);
        const v = 0.88 + (rand() * 0.12);
        const { closed, opened, edgeU } = evalPetalPoint(u, v);
        ptClosed.push(closed[0], closed[1], closed[2]);
        ptOpen.push(opened[0], opened[1], opened[2]);
        ptScatter.push(sx, sy, sz);
        ptMeta.push(whorlNorm, v, edgeU, petalSeed);
        ptSize.push(2.1 + rand() * 2.8);
      }

      const veinDots = 14;
      for (let k = 0; k < veinDots; k++) {
        const u = 0.08 + rand() * 0.84;
        const v = 0.18 + rand() * 0.72;
        const { closed, opened, edgeU } = evalPetalPoint(u, v);
        ptClosed.push(closed[0], closed[1], closed[2]);
        ptOpen.push(opened[0], opened[1], opened[2]);
        ptScatter.push(sx, sy, sz);
        ptMeta.push(whorlNorm, v, edgeU, petalSeed);
        ptSize.push(1.4 + rand() * 2.0);
      }

      const stride = segU + 1;
      for (let iv = 0; iv < segV; iv++) {
        for (let iu = 0; iu < segU; iu++) {
          const a = vertexOffset + iv * stride + iu;
          const b = a + 1;
          const c = a + stride;
          const d = c + 1;
          indices.push(a, b, d, a, d, c);
        }
      }

      vertexOffset += stride * (segV + 1);
      globalPetalIdx += 1;
    }
  });

  const petalsGeo = new THREE.BufferGeometry();
  petalsGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  petalsGeo.setAttribute('aOpenPos', new THREE.Float32BufferAttribute(openPositions, 3));
  petalsGeo.setAttribute('aScatter', new THREE.Float32BufferAttribute(scatterOffsets, 3));
  petalsGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  petalsGeo.setAttribute('aMeta', new THREE.Float32BufferAttribute(meta, 4));
  petalsGeo.setIndex(indices);
  petalsGeo.computeBoundingSphere();

  const edgePointsGeo = new THREE.BufferGeometry();
  edgePointsGeo.setAttribute('position', new THREE.Float32BufferAttribute(ptClosed, 3));
  edgePointsGeo.setAttribute('aOpenPos', new THREE.Float32BufferAttribute(ptOpen, 3));
  edgePointsGeo.setAttribute('aScatter', new THREE.Float32BufferAttribute(ptScatter, 3));
  edgePointsGeo.setAttribute('aMeta', new THREE.Float32BufferAttribute(ptMeta, 4));
  edgePointsGeo.setAttribute('aSize', new THREE.Float32BufferAttribute(ptSize, 1));
  edgePointsGeo.computeBoundingSphere();

  return { petalsGeo, edgePointsGeo };
}

/**
 * Generates slender curved emerald sepal/leaf geometry anchored at origin, arching gracefully.
 */
function buildLeafGeometry(length: number, width: number, arch: number, curl = 0.25): THREE.BufferGeometry {
  const segU = 8;
  const segV = 14;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV;
    const wEnv = Math.sin(Math.pow(v, 0.65) * Math.PI) * (1 - 0.15 * v);

    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU;
      const uS = u * 2 - 1;
      const x = v * length;
      const z = uS * (width * 0.5) * wEnv;
      const fold = Math.abs(uS) * 0.08 * Math.sin(v * Math.PI);
      const y = Math.sin(v * Math.PI * 0.9) * arch - Math.pow(v, 2.2) * arch * curl + fold;

      positions.push(x, y, z);
      uvs.push(v * 0.55, u * 0.35);
    }
  }

  const stride = segU + 1;
  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * stride + iu;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates glowing Fibonacci cluster of emerald-mint/turquoise jewel stamina
 * nestled inside the center of the blooming rose (matches 00:07 & 00:09 of video).
 */
function buildEmeraldJewelCore(uniforms: FlowerUniforms): {
  points: THREE.Points;
  dispose: () => void;
} {
  const count = 280;
  const rand = seededRandom(99117);
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const phases = new Float32Array(count);

  const cCore = new THREE.Color('#d2ffed');
  const cMint = new THREE.Color('#3af5a6');
  const cTeal = new THREE.Color('#19bd88');

  for (let i = 0; i < count; i++) {
    const t = i / count;
    const r = Math.sqrt(t) * 0.38;
    const ang = i * GOLDEN_ANGLE;
    const domeY = Math.cos(t * Math.PI * 0.5) * 0.24;

    positions[i * 3] = Math.cos(ang) * r + (rand() - 0.5) * 0.03;
    positions[i * 3 + 1] = domeY + 0.12 + (rand() - 0.5) * 0.05;
    positions[i * 3 + 2] = Math.sin(ang) * r + (rand() - 0.5) * 0.03;

    const c = t < 0.28 ? cCore : t < 0.72 ? cMint : cTeal;
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
    sizes[i] = t < 0.3 ? 3.8 + rand() * 3.0 : 2.2 + rand() * 2.8;
    phases[i] = rand() * Math.PI * 2;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: uniforms.uTime,
      uBloom: uniforms.uBloom,
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
    },
    vertexShader: `
      attribute float aSize;
      attribute float aPhase;
      uniform float uTime;
      uniform float uBloom;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vAlpha;

      void main() {
        vColor = color;
        vec3 p = position;
        p.y += sin(uTime * 1.8 + aPhase) * 0.018;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = aSize * uPixelRatio * (11.0 / max(-mv.z, 1.2));
        float pulse = 0.72 + 0.28 * sin(uTime * 2.4 + aPhase * 3.0);
        vAlpha = pulse * (0.35 + 0.65 * uBloom);
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        if (d > 0.5) discard;
        float glow = smoothstep(0.5, 0.0, d);
        gl_FragColor = vec4(vColor, pow(glow, 1.6) * vAlpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    vertexColors: true,
    blending: THREE.AdditiveBlending,
  });

  const points = new THREE.Points(geo, mat);
  return {
    points,
    dispose: () => {
      geo.dispose();
      mat.dispose();
    },
  };
}

/**
 * Generates instanced floating ambient multilingual phrase quads surrounding the flower
 * in deep 3D space (1 draw call for 210 crisp readable phrases matching 00:00–00:04).
 */
function buildFloatingWordsMesh(
  atlas: TextAtlasBundle,
  uniforms: FlowerUniforms,
): { mesh: THREE.Mesh; dispose: () => void } {
  const count = 210;
  const rand = seededRandom(11722186);

  const baseQuad = new THREE.PlaneGeometry(1, 0.16);
  const instGeo = new THREE.InstancedBufferGeometry();
  instGeo.index = baseQuad.index;
  instGeo.attributes.position = baseQuad.attributes.position;
  instGeo.attributes.uv = baseQuad.attributes.uv;
  instGeo.instanceCount = count;

  const aOffset = new Float32Array(count * 3);
  const aScale = new Float32Array(count);
  const aCell = new Float32Array(count * 2);
  const aColor = new Float32Array(count * 3);
  const aPhase = new Float32Array(count * 2);

  const palettePink = [
    new THREE.Color('#ff84c2'),
    new THREE.Color('#ffcae4'),
    new THREE.Color('#f072ac'),
    new THREE.Color('#ffa2d2'),
    new THREE.Color('#d888ef'),
    new THREE.Color('#fff1f7'),
  ];
  const paletteGreen = [
    new THREE.Color('#3cf7a4'),
    new THREE.Color('#8cffca'),
    new THREE.Color('#2ad88a'),
  ];

  for (let i = 0; i < count; i++) {
    const isStemZone = i < 32;
    let x: number;
    let y: number;
    let z: number;

    if (isStemZone) {
      const ang = rand() * Math.PI * 2;
      const r = 0.45 + rand() * 2.15;
      x = Math.cos(ang) * r;
      y = -0.55 - rand() * 2.85;
      z = Math.sin(ang) * r;
    } else {
      const ang = rand() * Math.PI * 2;
      const r = 1.45 + Math.pow(rand(), 0.72) * 5.2;
      x = Math.cos(ang) * r * (1.1 + rand() * 0.25);
      y = (rand() - 0.34) * 5.2;
      z = Math.sin(ang) * r * 0.85 - (rand() > 0.5 ? 0.55 : 0);
    }

    aOffset[i * 3] = x;
    aOffset[i * 3 + 1] = y;
    aOffset[i * 3 + 2] = z;

    aScale[i] = isStemZone ? 0.82 + rand() * 0.65 : 0.92 + rand() * 1.18;

    const cellIdx = i % atlas.spriteCount;
    aCell[i * 2] = cellIdx % atlas.spriteCols;
    aCell[i * 2 + 1] = Math.floor(cellIdx / atlas.spriteCols);

    const colObj = isStemZone
      ? paletteGreen[Math.floor(rand() * paletteGreen.length)]
      : palettePink[Math.floor(rand() * palettePink.length)];
    aColor[i * 3] = colObj.r;
    aColor[i * 3 + 1] = colObj.g;
    aColor[i * 3 + 2] = colObj.b;

    aPhase[i * 2] = rand() * Math.PI * 2;
    aPhase[i * 2 + 1] = isStemZone ? 1.0 : 0.0;
  }

  instGeo.setAttribute('aOffset', new THREE.InstancedBufferAttribute(aOffset, 3));
  instGeo.setAttribute('aScale', new THREE.InstancedBufferAttribute(aScale, 1));
  instGeo.setAttribute('aCell', new THREE.InstancedBufferAttribute(aCell, 2));
  instGeo.setAttribute('aColor', new THREE.InstancedBufferAttribute(aColor, 3));
  instGeo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(aPhase, 2));
  instGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 14);

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: atlas.spriteTex },
      uCols: { value: atlas.spriteCols },
      uRows: { value: atlas.spriteRows },
      uTime: uniforms.uTime,
      uAssemble: uniforms.uAssemble,
      uBloom: uniforms.uBloom,
      uStem: uniforms.uStem,
    },
    vertexShader: `
      attribute vec3 aOffset;
      attribute float aScale;
      attribute vec2 aCell;
      attribute vec3 aColor;
      attribute vec2 aPhase;

      uniform float uCols;
      uniform float uRows;
      uniform float uTime;
      uniform float uAssemble;
      uniform float uBloom;
      uniform float uStem;

      varying vec2 vUv;
      varying vec3 vColor;
      varying float vAlpha;

      void main() {
        float phase = aPhase.x;
        float isStem = aPhase.y;

        float cellW = 1.0 / uCols;
        float cellH = 1.0 / uRows;
        vUv = vec2(
          (aCell.x + uv.x) * cellW,
          1.0 - (aCell.y + 1.0 - uv.y) * cellH
        );

        vec3 center = aOffset;
        center.x += sin(uTime * 0.25 + phase) * 0.20;
        center.y += cos(uTime * 0.20 + phase * 1.3) * 0.14;
        center.xz *= mix(0.68, 1.12, uBloom);

        vec4 mvCenter = modelViewMatrix * vec4(center, 1.0);
        mvCenter.xy += position.xy * aScale * 1.48;
        gl_Position = projectionMatrix * mvCenter;

        vColor = aColor;
        float stemVis = isStem > 0.5 ? smoothstep(0.05, 0.65, uStem) : 1.0;
        // Bold & bright during bud assembly (00:00–00:04), gracefully calmer once hero rose blooms
        float bloomCalm = mix(0.76, 0.22, smoothstep(0.15, 0.9, uBloom));
        float twinkle = 0.68 + 0.32 * sin(uTime * 0.95 + phase * 3.0);
        vAlpha = stemVis * bloomCalm * twinkle;
      }
    `,
    fragmentShader: `
      uniform sampler2D uMap;
      varying vec2 vUv;
      varying vec3 vColor;
      varying float vAlpha;

      void main() {
        vec4 tex = texture2D(uMap, vUv);
        if (tex.a < 0.05) discard;
        gl_FragColor = vec4(vColor * (0.95 + 0.45 * tex.rgb), tex.a * vAlpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const mesh = new THREE.Mesh(instGeo, mat);
  mesh.frustumCulled = false;

  return {
    mesh,
    dispose: () => {
      baseQuad.dispose();
      instGeo.dispose();
      mat.dispose();
    },
  };
}

/**
 * Generates 3,000 glittering pink stardust dots including the delicate curtain of
 * falling pink petals/sparkles beneath the wide blooming bowl (matches 00:18–00:24).
 */
function buildSparkleParticles(uniforms: FlowerUniforms): {
  points: THREE.Points;
  dispose: () => void;
} {
  const count = 3000;
  const rand = seededRandom(8022027);

  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const phases = new Float32Array(count);

  const cPink = new THREE.Color('#ff84c2');
  const cHot = new THREE.Color('#ff5ea8');
  const cIvory = new THREE.Color('#fff1f7');
  const cMint = new THREE.Color('#42f7a8');

  for (let i = 0; i < count; i++) {
    const band = rand();
    let x: number;
    let y: number;
    let z: number;

    if (band < 0.34) {
      // Curtain of stippled pink dots softly cascading beneath the flared outer petals (00:18–00:24)
      const ang = rand() * Math.PI * 2;
      const r = 0.35 + Math.pow(rand(), 0.72) * 2.65;
      x = Math.cos(ang) * r;
      y = -0.15 - Math.pow(rand(), 1.35) * 2.15;
      z = Math.sin(ang) * r;
    } else if (band < 0.62) {
      // Halo hugging the bloom
      const th = rand() * Math.PI * 2;
      const ph = Math.acos(2 * rand() - 1);
      const r = 0.85 + Math.pow(rand(), 0.65) * 2.75;
      x = r * Math.sin(ph) * Math.cos(th);
      y = r * Math.cos(ph) * 0.62 + 0.32;
      z = r * Math.sin(ph) * Math.sin(th);
    } else if (band < 0.78) {
      // Stippled emerald glow dust hugging the slender stem
      const ang = rand() * Math.PI * 2;
      const r = 0.04 + Math.pow(rand(), 1.4) * 0.55;
      x = Math.cos(ang) * r;
      y = -0.15 - rand() * 3.1;
      z = Math.sin(ang) * r;
    } else {
      // Deep ambient cosmos dust
      const ang = rand() * Math.PI * 2;
      const r = 2.6 + rand() * 6.8;
      x = Math.cos(ang) * r;
      y = (rand() - 0.42) * 7.2;
      z = Math.sin(ang) * r;
    }

    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;

    const c =
      band >= 0.62 && band < 0.78
        ? cMint
        : rand() > 0.72
          ? cIvory
          : rand() > 0.42
            ? cPink
            : cHot;
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;

    sizes[i] = band < 0.34 ? 1.5 + rand() * 2.8 : 1.3 + rand() * 3.5;
    phases[i] = rand() * Math.PI * 2;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: uniforms.uTime,
      uAssemble: uniforms.uAssemble,
      uBloom: uniforms.uBloom,
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
    },
    vertexShader: `
      attribute float aSize;
      attribute float aPhase;
      varying vec3 vColor;
      varying float vAlpha;

      uniform float uTime;
      uniform float uAssemble;
      uniform float uBloom;
      uniform float uPixelRatio;

      void main() {
        vColor = color;
        vec3 p = position;
        float swirl = (1.0 - uAssemble) * 1.1;
        float ang = swirl * (0.6 + aPhase * 0.2) + uTime * 0.04;
        float ca = cos(ang);
        float sa = sin(ang);
        vec2 rxz = mat2(ca, -sa, sa, ca) * p.xz;
        p.x = rxz.x * mix(1.35, 1.0, uAssemble);
        p.z = rxz.y * mix(1.35, 1.0, uAssemble);
        p.y += sin(uTime * 0.6 + aPhase) * 0.12;

        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = aSize * uPixelRatio * (11.5 / max(-mv.z, 1.4));

        float twinkle = 0.42 + 0.58 * sin(uTime * 2.2 + aPhase * 5.0);
        vAlpha = twinkle * mix(0.88, 0.62, uBloom);
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        if (d > 0.5) discard;
        float glow = smoothstep(0.5, 0.0, d);
        gl_FragColor = vec4(vColor, glow * glow * vAlpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    vertexColors: true,
    blending: THREE.AdditiveBlending,
  });

  const points = new THREE.Points(geo, mat);
  return {
    points,
    dispose: () => {
      geo.dispose();
      mat.dispose();
    },
  };
}

/**
 * Generates glowing stippled emerald dots tracing the slender stem curve and veins
 * so the stem has the exact luminous particle-woven look seen in 00:01–00:04 and 00:22–00:24.
 */
function buildStemDots(curve: THREE.CatmullRomCurve3, uniforms: FlowerUniforms): {
  points: THREE.Points;
  dispose: () => void;
} {
  const count = 420;
  const rand = seededRandom(334455);
  const positions = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const ptT = new Float32Array(count);

  const tmp = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    const t = Math.pow(rand(), 0.92);
    curve.getPointAt(t, tmp);
    const spread = 0.032 + (1 - t) * 0.05;
    const ang = rand() * Math.PI * 2;
    positions[i * 3] = tmp.x + Math.cos(ang) * spread * rand();
    positions[i * 3 + 1] = tmp.y + (rand() - 0.5) * 0.03;
    positions[i * 3 + 2] = tmp.z + Math.sin(ang) * spread * rand();
    sizes[i] = 1.6 + rand() * 2.8;
    ptT[i] = t;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aT', new THREE.BufferAttribute(ptT, 1));

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uStem: uniforms.uStem,
      uTime: uniforms.uTime,
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
    },
    vertexShader: `
      attribute float aSize;
      attribute float aT;
      uniform float uStem;
      uniform float uTime;
      uniform float uPixelRatio;
      varying float vAlpha;
      void main() {
        float reveal = smoothstep(0.0, 0.2, uStem - aT * 0.82);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = aSize * uPixelRatio * (11.0 / max(-mv.z, 1.2));
        vAlpha = reveal * (0.55 + 0.45 * sin(uTime * 2.0 + aT * 18.0));
      }
    `,
    fragmentShader: `
      varying float vAlpha;
      void main() {
        if (vAlpha < 0.02) discard;
        float d = length(gl_PointCoord - vec2(0.5));
        if (d > 0.5) discard;
        float g = smoothstep(0.5, 0.0, d);
        gl_FragColor = vec4(vec3(0.42, 1.0, 0.78), g * g * vAlpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const points = new THREE.Points(geo, mat);
  return {
    points,
    dispose: () => {
      geo.dispose();
      mat.dispose();
    },
  };
}

/**
 * Assembles the exact 3D "Language of Love" flower from the reference video:
 *  - 116 morphing scalloped peony-rose petals (NormalBlending velvet crimson backing + razor-sharp luminous text)
 *  - Synchronized lacy rim & vein stipple dot filigree (~3,700 points)
 *  - Electric neon-pink glowing bud flash core (00:00–00:04)
 *  - Emerald-mint Fibonacci jewel stamen center (00:07 & 00:09)
 *  - Slender S-curved emerald-mint typographic stem, calyx, delicate sepals & stippled vein dots
 *  - 210 drifting ambient multilingual word billboards + 3,000 stardust & underside cascading dots
 */
export function buildLanguageOfLoveFlower(atlas: TextAtlasBundle): BuiltFlowerScene {
  const root = new THREE.Group();

  const uniforms: FlowerUniforms = {
    uTime: { value: 0 },
    uAssemble: { value: 0.78 },
    uBloom: { value: 0 },
    uStem: { value: 0.35 },
    uBudGlow: { value: 1 },
    uParticleConverge: { value: 0 },
  };

  // === 1. MERGED 116-PETAL MORPHING LACY TEXT PEONY-ROSE ===
  const { petalsGeo, edgePointsGeo } = buildMergedPetalsAndFiligree();

  const petalVertexShader = `
    attribute vec3 aOpenPos;
    attribute vec3 aScatter;
    attribute vec4 aMeta; // x: whorlNorm, y: tipV, z: edgeU, w: seed

    uniform float uTime;
    uniform float uAssemble;
    uniform float uBloom;

    varying vec2 vUv;
    varying vec4 vMeta;

    void main() {
      float whorl = aMeta.x;
      float tipV = aMeta.y;
      float seed = aMeta.w;

      // Authentic rose unfurling: outer guard petals peel back FIRST, inner spiral heart opens LAST
      float delay = (1.0 - whorl) * 0.36;
      float localBloom = clamp((uBloom - delay) / (1.0 - 0.36), 0.0, 1.0);
      float easeBloom = localBloom * localBloom * (3.0 - 2.0 * localBloom);

      vec3 bloomPos = mix(position, aOpenPos, easeBloom);

      // Gentle assembly settle into tight bud
      float pDelay = seed * 0.24;
      float localAssm = clamp((uAssemble - pDelay) / (1.0 - 0.24), 0.0, 1.0);
      float easeAssm = 1.0 - pow(1.0 - localAssm, 3.0);

      float swirlAng = (1.0 - easeAssm) * (1.8 + seed * 1.1);
      float ca = cos(swirlAng);
      float sa = sin(swirlAng);
      vec3 scattered = bloomPos + aScatter * (1.0 - easeAssm) * 0.55;
      scattered.xz = mat2(ca, -sa, sa, ca) * scattered.xz;

      // Subtle living breath
      scattered.y += sin(uTime * 0.72 + seed * 6.283 + whorl * 2.2) * 0.022 * tipV;
      scattered.x += cos(uTime * 0.52 + seed * 4.5) * 0.014 * tipV;

      vUv = uv;
      vMeta = aMeta;

      gl_Position = projectionMatrix * modelViewMatrix * vec4(scattered, 1.0);
    }
  `;

  // NORMAL-BLENDED LACED PETAL MATERIAL — key secret to matching the video!
  // Keeps rich deep crimson/burgundy shadows inside folds instead of blowing out into additive white fog,
  // while crisp luminous pink-white multilingual sentences shine cleanly over every petal curve.
  const petalsMat = new THREE.ShaderMaterial({
    uniforms: {
      uTextMap: { value: atlas.petalTex },
      uTime: uniforms.uTime,
      uAssemble: uniforms.uAssemble,
      uBloom: uniforms.uBloom,
      uBudGlow: uniforms.uBudGlow,
    },
    vertexShader: petalVertexShader,
    fragmentShader: `
      uniform sampler2D uTextMap;
      uniform float uTime;
      uniform float uAssemble;
      uniform float uBloom;
      uniform float uBudGlow;

      varying vec2 vUv;
      varying vec4 vMeta;

      void main() {
        float whorl = vMeta.x;
        float tipV = vMeta.y;
        float edgeU = vMeta.z;

        vec4 txt = texture2D(uTextMap, vUv);

        // Luminous romantic pinkish rose palette (soft blush & classic rose pink, never dark maroon)
        vec3 innerRose = vec3(0.56, 0.14, 0.34);
        vec3 rosePink = vec3(0.95, 0.38, 0.63);
        vec3 blushPink = vec3(1.0, 0.68, 0.83);
        vec3 pearlBlush = vec3(1.0, 0.88, 0.94);

        vec3 velvet = mix(innerRose, rosePink, smoothstep(0.05, 0.52, tipV));
        velvet = mix(velvet, blushPink, smoothstep(0.48, 0.88, tipV));
        velvet = mix(velvet, pearlBlush, smoothstep(0.80, 1.0, tipV) * (0.45 + 0.55 * edgeU));

        // Gently brighten the nested rosebud glow without washing out the spiral petals
        vec3 budRose = mix(vec3(1.0, 0.36, 0.68), vec3(1.0, 0.82, 0.92), tipV);
        vec3 petalTint = mix(velvet, budRose, uBudGlow * (0.38 + 0.26 * (1.0 - whorl)));

        // Crisp luminous blush-white typography wrapped across velvety pink petals
        vec3 glyphCol = mix(
          mix(vec3(1.0, 0.72, 0.86), vec3(1.0, 0.95, 0.98), smoothstep(0.18, 0.92, tipV)),
          vec3(1.0, 0.97, 0.99),
          uBudGlow * 0.35
        );
        // Preserve soft mint whisper accents baked into atlas
        float mintDetect = clamp((txt.g - txt.r * 0.82) * 3.0, 0.0, 1.0);
        glyphCol = mix(glyphCol, vec3(0.68, 1.0, 0.87), mintDetect * 0.78);

        float textPresence = txt.a;
        float tipRim = smoothstep(0.88, 1.0, tipV) * (1.0 - smoothstep(0.78, 1.0, edgeU) * 0.52);
        float rimLine = tipRim * 0.78;
        float radialEdgeFade = smoothstep(0.0, 0.08, tipV) * (1.0 - smoothstep(0.86, 1.0, edgeU) * 0.48);

        // Rich velvety pink body with delicate lacy outer petal lips
        float bodyMask = mix(0.62, 0.16, smoothstep(0.62, 0.97, tipV)) * (1.0 - 0.48 * edgeU * edgeU);
        float alpha = clamp(
          (bodyMask * mix(0.76, 0.68, uBloom) + textPresence * 0.96 + rimLine * 0.58) *
            radialEdgeFade *
            smoothstep(0.0, 0.2, uAssemble),
          0.0,
          0.96
        );
        if (alpha < 0.15) discard;

        // Brighter pinkish base so folds look silky rose-pink rather than murky dark burgundy
        vec3 bodyColor = petalTint * mix(0.58, 0.70, uBloom);
        // Subtle whorl depth lift so outer petals feel airy and inner rose spiral feels lush
        bodyColor *= 0.86 + 0.24 * whorl;
        vec3 col = mix(bodyColor, glyphCol * (1.02 + 0.18 * uBudGlow), clamp(textPresence * 1.12, 0.0, 1.0));
        col += pearlBlush * rimLine * 0.50;

        // Subtle organic shimmer wave from center outward
        col *= 0.95 + 0.08 * sin(uTime * 1.3 + whorl * 5.0 - tipV * 4.5);

        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: true,
    side: THREE.DoubleSide,
    blending: THREE.NormalBlending,
  });

  const petalsMesh = new THREE.Mesh(petalsGeo, petalsMat);
  petalsMesh.position.y = 0.34;
  petalsMesh.frustumCulled = false;
  root.add(petalsMesh);

  // === 2. SYNCHRONIZED GLOWING LACE RIM & VEIN DOT FILIGREE ===
  const filigreeMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: uniforms.uTime,
      uAssemble: uniforms.uAssemble,
      uBloom: uniforms.uBloom,
      uBudGlow: uniforms.uBudGlow,
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
    },
    vertexShader: `
      attribute vec3 aOpenPos;
      attribute vec3 aScatter;
      attribute vec4 aMeta;
      attribute float aSize;

      uniform float uTime;
      uniform float uAssemble;
      uniform float uBloom;
      uniform float uPixelRatio;

      varying float vTipV;
      varying float vWhorl;
      varying float vAlpha;

      void main() {
        float whorl = aMeta.x;
        float tipV = aMeta.y;
        float seed = aMeta.w;

        float delay = (1.0 - whorl) * 0.36;
        float localBloom = clamp((uBloom - delay) / (1.0 - 0.36), 0.0, 1.0);
        float easeBloom = localBloom * localBloom * (3.0 - 2.0 * localBloom);

        vec3 bloomPos = mix(position, aOpenPos, easeBloom);

        float pDelay = seed * 0.24;
        float localAssm = clamp((uAssemble - pDelay) / (1.0 - 0.24), 0.0, 1.0);
        float easeAssm = 1.0 - pow(1.0 - localAssm, 3.0);

        vec3 scattered = bloomPos + aScatter * (1.0 - easeAssm) * 0.55;
        scattered.y += sin(uTime * 0.72 + seed * 6.283 + whorl * 2.2) * 0.022 * tipV;

        vec4 mv = modelViewMatrix * vec4(scattered, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = aSize * uPixelRatio * (11.2 / max(-mv.z, 1.4));

        vTipV = tipV;
        vWhorl = whorl;
        float sparkle = 0.62 + 0.38 * sin(uTime * 2.3 + seed * 19.0 + tipV * 8.0);
        vAlpha = sparkle * smoothstep(0.0, 0.2, uAssemble) * (0.48 + 0.52 * tipV);
      }
    `,
    fragmentShader: `
      uniform float uBudGlow;
      varying float vTipV;
      varying float vWhorl;
      varying float vAlpha;

      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        if (d > 0.5) discard;
        float glow = smoothstep(0.5, 0.0, d);
        vec3 col = mix(vec3(0.98, 0.50, 0.72), vec3(1.0, 0.90, 0.95), smoothstep(0.45, 1.0, vTipV));
        col = mix(col, vec3(1.0, 0.45, 0.80), uBudGlow * 0.45);
        gl_FragColor = vec4(col, glow * glow * vAlpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const filigreePoints = new THREE.Points(edgePointsGeo, filigreeMat);
  filigreePoints.position.y = 0.34;
  filigreePoints.frustumCulled = false;
  root.add(filigreePoints);

  // === 3. INCANDESCENT MAGENTA-PINK BUD CORE HALO (00:00–00:04) ===
  const budHaloCanvas = document.createElement('canvas');
  budHaloCanvas.width = 256;
  budHaloCanvas.height = 256;
  const bhCtx = budHaloCanvas.getContext('2d')!;
  const grad = bhCtx.createRadialGradient(128, 128, 4, 128, 128, 124);
  grad.addColorStop(0.0, 'rgba(255, 224, 244, 1.0)');
  grad.addColorStop(0.28, 'rgba(255, 92, 186, 0.78)');
  grad.addColorStop(0.62, 'rgba(220, 44, 146, 0.25)');
  grad.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
  bhCtx.fillStyle = grad;
  bhCtx.fillRect(0, 0, 256, 256);

  const budHaloTex = new THREE.CanvasTexture(budHaloCanvas);
  budHaloTex.colorSpace = THREE.SRGBColorSpace;
  const budHaloMat = new THREE.SpriteMaterial({
    map: budHaloTex,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    opacity: 0.92,
  });
  const budHaloSprite = new THREE.Sprite(budHaloMat);
  budHaloSprite.position.set(0, 0.85, 0);
  budHaloSprite.scale.set(2.9, 3.6, 1);
  budHaloSprite.name = 'budHalo';
  root.add(budHaloSprite);

  // === 4. EMERALD-MINT JEWEL STAMEN CLUSTER (visible at center in 00:07 & 00:09) ===
  const jewelCore = buildEmeraldJewelCore(uniforms);
  jewelCore.points.position.y = 0.28;
  root.add(jewelCore.points);

  // === 5. SLENDER LUMINOUS EMERALD-MINT STEM, CALYX, DELICATE SEPALS & STIPPLE DOTS ===
  const stemGroup = new THREE.Group();
  stemGroup.position.y = 0.20;

  const stemShaderMat = new THREE.ShaderMaterial({
    uniforms: {
      uStemTex: { value: atlas.stemTex },
      uStem: uniforms.uStem,
      uTime: uniforms.uTime,
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vPos;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vPos = position;
        vNormal = normalize(normalMatrix * normal);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mv.xyz;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform sampler2D uStemTex;
      uniform float uStem;
      uniform float uTime;

      varying vec2 vUv;
      varying vec3 vPos;
      varying vec3 vNormal;
      varying vec3 vViewPos;

      void main() {
        vec4 txt = texture2D(uStemTex, vUv * vec2(1.8, 3.0));
        vec3 n = normalize(vNormal);
        vec3 v = normalize(vViewPos);
        float rim = pow(1.0 - abs(dot(n, v)), 1.45);

        // Reveal cleanly from calyx down stem
        float reveal = smoothstep(0.0, 0.2, uStem - clamp((-vPos.y) / 3.4, 0.0, 1.0) * 0.8);
        if (reveal < 0.02) discard;

        vec3 emerald = vec3(0.08, 0.62, 0.36);
        vec3 neonMint = vec3(0.55, 1.0, 0.82);
        vec3 col = mix(emerald, neonMint, rim * 0.72 + txt.r * 0.65);
        col *= 0.94 + 0.10 * sin(uTime * 1.8 + vPos.y * 2.8);

        float alpha = clamp((txt.a * 0.95 + rim * 0.65 + 0.18) * reveal, 0.0, 0.98);
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });

  // Slender delicate S-curved stem (exact grace from video 00:01–00:04 & 00:22–00:24)
  const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.0, 0),
    new THREE.Vector3(-0.07, -0.82, 0.05),
    new THREE.Vector3(0.08, -1.85, 0.02),
    new THREE.Vector3(-0.06, -2.95, -0.05),
  ]);
  const stemTubeGeo = new THREE.TubeGeometry(stemCurve, 40, 0.062, 12, false);
  const stemMesh = new THREE.Mesh(stemTubeGeo, stemShaderMat);
  stemGroup.add(stemMesh);

  // Delicate bright glowing inner vein core running inside the stem
  const veinTubeGeo = new THREE.TubeGeometry(stemCurve, 40, 0.018, 8, false);
  const veinMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#9effd6'),
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const veinMesh = new THREE.Mesh(veinTubeGeo, veinMat);
  stemGroup.add(veinMesh);

  // Narrow slender calyx receptacle collar right beneath the petals
  const calyxGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.055, -0.44),
      new THREE.Vector2(0.11, -0.22),
      new THREE.Vector2(0.24, -0.04),
      new THREE.Vector2(0.32, 0.09),
    ],
    20,
  );
  const calyxMesh = new THREE.Mesh(calyxGeo, stemShaderMat);
  stemGroup.add(calyxMesh);

  // 5 slender pointed sepals hugging the underside of the flower head
  const sepalGeo = buildLeafGeometry(0.88, 0.22, 0.14, 0.18);
  for (let i = 0; i < 5; i++) {
    const sepal = new THREE.Mesh(sepalGeo, stemShaderMat);
    const a = (i * Math.PI * 2) / 5 + 0.24;
    sepal.rotation.set(0, a, -0.34);
    sepal.position.set(Math.cos(a) * 0.14, -0.06, Math.sin(a) * 0.14);
    stemGroup.add(sepal);
  }

  // Two delicate upward-curving emerald leaves matching 00:03 & 00:22–00:24
  const leafLeftGeo = buildLeafGeometry(1.18, 0.36, 0.24, 0.42);
  const leafLeft = new THREE.Mesh(leafLeftGeo, stemShaderMat);
  leafLeft.position.set(-0.04, -1.52, 0.05);
  leafLeft.rotation.set(0.22, 2.72, 0.54);
  stemGroup.add(leafLeft);

  const leafRightGeo = buildLeafGeometry(1.06, 0.32, 0.22, 0.42);
  const leafRight = new THREE.Mesh(leafRightGeo, stemShaderMat);
  leafRight.position.set(0.04, -1.94, 0.02);
  leafRight.rotation.set(-0.14, -0.42, 0.48);
  stemGroup.add(leafRight);

  const stemDots = buildStemDots(stemCurve, uniforms);
  stemGroup.add(stemDots.points);

  root.add(stemGroup);

  // === 6. FLOATING AMBIENT 3D MULTILINGUAL WORD BILLBOARDS ===
  const floatingWords = buildFloatingWordsMesh(atlas, uniforms);
  root.add(floatingWords.mesh);

  // === 7. SHIMMERING MICRO-PARTICLES & UNDERSIDE FALLING DUST ===
  const sparkles = buildSparkleParticles(uniforms);
  root.add(sparkles.points);

  // Slight poetic forward lean matching the hero frame in the video (00:18–00:24)
  root.rotation.x = 0.09;

  return {
    root,
    uniforms,
    dispose: () => {
      petalsGeo.dispose();
      edgePointsGeo.dispose();
      petalsMat.dispose();
      filigreeMat.dispose();
      budHaloTex.dispose();
      budHaloMat.dispose();
      jewelCore.dispose();
      stemTubeGeo.dispose();
      veinTubeGeo.dispose();
      veinMat.dispose();
      calyxGeo.dispose();
      sepalGeo.dispose();
      leafLeftGeo.dispose();
      leafRightGeo.dispose();
      stemShaderMat.dispose();
      stemDots.dispose();
      floatingWords.dispose();
      sparkles.dispose();
    },
  };
}
