import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { buildLanguageOfLoveFlower } from '../three/flowerBuilder';
import { buildTextAtlases } from '../three/textAtlas';

export const SEQUENCE_DURATION = 24.0;

export type PhaseId = 'bud' | 'stem' | 'bloom' | 'zoom' | 'quote';

export interface TimelineSnapshot {
  time: number;
  phase: PhaseId;
  sentenceCount: number;
  languageCount: number;
  showQuote: boolean;
}

interface LanguageOfLoveSceneProps {
  isPlaying: boolean;
  seekRequest: { id: number; time: number } | null;
  onSnapshot: (snap: TimelineSnapshot) => void;
}

// Pre-allocated math helpers outside render loop (zero GC)
const _camTargetPos = new THREE.Vector3();
const _camTargetLook = new THREE.Vector3();

function clamp01(v: number) {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0: number, edge1: number, x: number) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function lerpVec(a: [number, number, number], b: [number, number, number], t: number, out: THREE.Vector3) {
  out.set(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t);
}

function getPhase(t: number): PhaseId {
  if (t < 2.2) return 'bud';
  if (t < 4.5) return 'stem';
  if (t < 9.2) return 'bloom';
  if (t < 15.0) return 'zoom';
  return 'quote';
}

export function LanguageOfLoveScene({
  isPlaying,
  seekRequest,
  onSnapshot,
}: LanguageOfLoveSceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const playingRef = useRef(isPlaying);
  const onSnapshotRef = useRef(onSnapshot);
  const seekRef = useRef<{ id: number; time: number } | null>(null);

  useEffect(() => {
    playingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    onSnapshotRef.current = onSnapshot;
  }, [onSnapshot]);

  useEffect(() => {
    if (seekRequest) {
      seekRef.current = seekRequest;
    }
  }, [seekRequest]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Detect software WebGL strictly for rendering cost (never changing scene content)
    const isSoftwareGl = (() => {
      try {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return false;
      }
    })();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.setClearColor(0x040207, 1);

    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x040207);
    scene.fog = new THREE.FogExp2(0x040207, 0.024);

    const camera = new THREE.PerspectiveCamera(42, width / Math.max(height, 1), 0.1, 80);
    camera.position.set(0, -0.15, 8.2);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.055;
    controls.enablePan = false;
    controls.minDistance = 1.15;
    controls.maxDistance = 15.0;
    controls.target.set(0, -0.45, 0);

    // Subtle soft atmospheric lights for the inner emerald core & depth cues
    const hemi = new THREE.HemisphereLight(0xffcde4, 0x160824, 0.8);
    scene.add(hemi);

    // Build procedural multilingual text atlases & complete 3D flower
    const atlas = buildTextAtlases(renderer);
    const flower = buildLanguageOfLoveFlower(atlas);
    const budHalo = flower.root.getObjectByName('budHalo') as THREE.Sprite | undefined;
    scene.add(flower.root);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Track whether the user manually took over camera orbiting
    let userControlling = false;
    let resumeAutoAt = 0;

    const onControlsStart = () => {
      userControlling = true;
      resumeAutoAt = Infinity;
    };
    const onControlsEnd = () => {
      resumeAutoAt = performance.now() + 9000;
    };
    controls.addEventListener('start', onControlsStart);
    controls.addEventListener('end', onControlsEnd);

    let seqTime = 0;
    let lastClock = performance.now();
    let lastHudUpdate = 0;
    let lastSeekId = -1;
    let frameId = 0;
    let disposed = false;

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / Math.max(h, 1);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const evaluateCinematicCamera = (t: number) => {
      // Exact choreographed beats matching the reference video:
      // 00:00 - 00:04.2: Straight-on medium frame showing glowing magenta bud & slender stem
      // 00:04.2 - 00:09.2: High graceful arc looking down into the wide ruffled bowl & emerald center
      // 00:09.2 - 00:14.8: Deep macro close-up skimming across razor-sharp multilingual petals
      // 00:14.8 - 00:24.0: Sweeping pullback to iconic wide side-front hero bloom + quote
      if (t < 4.2) {
        const k = smoothstep(0, 4.2, t);
        lerpVec([0.0, -0.15, 8.2], [0.45, 0.28, 7.6], k, _camTargetPos);
        lerpVec([0, -0.25, 0], [0, -0.12, 0], k, _camTargetLook);
      } else if (t < 9.2) {
        const k = smoothstep(4.2, 9.2, t);
        lerpVec([0.45, 0.28, 7.6], [1.05, 5.2, 4.15], k, _camTargetPos);
        lerpVec([0, -0.12, 0], [0, 0.25, 0], k, _camTargetLook);
      } else if (t < 14.8) {
        const k = smoothstep(9.2, 14.8, t);
        const xSwing = Math.sin(k * Math.PI) * 1.05;
        _camTargetPos.set(0.95 - xSwing, 2.45 - k * 0.42, 1.95 + Math.cos(k * Math.PI) * 0.35);
        _camTargetLook.set(-0.18 + k * 0.36, 0.42, 0.1);
      } else {
        const k = smoothstep(14.8, 22.8, t);
        lerpVec([0.95, 2.0, 1.6], [-0.35, 1.05, 8.55], k, _camTargetPos);
        lerpVec([0.18, 0.42, 0.1], [0, -0.35, 0], k, _camTargetLook);
      }
    };

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || !gl.fenceSync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;

      const now = performance.now();
      const dt = Math.min((now - lastClock) / 1000, 0.1);
      lastClock = now;

      // Handle explicit timeline scrub / phase button jump
      if (seekRef.current && seekRef.current.id !== lastSeekId) {
        lastSeekId = seekRef.current.id;
        seqTime = Math.max(0, Math.min(SEQUENCE_DURATION, seekRef.current.time));
        userControlling = false;
      } else if (playingRef.current) {
        seqTime += dt;
        if (seqTime > SEQUENCE_DURATION) {
          seqTime = SEQUENCE_DURATION; // Hold gracefully on the final quote frame
        }
      }

      // Compute smooth choreography curves — rose starts tightly closed as a spiral bud, then opens outer-to-inner like a real rose
      const targetAssemble = 0.82 + 0.18 * smoothstep(0.0, 1.8, seqTime);
      const targetStem = 0.42 + 0.58 * smoothstep(0.15, 3.0, seqTime);
      const targetBloom = smoothstep(3.0, 8.6, seqTime);
      const targetBudGlow = 1.0 - smoothstep(2.4, 5.8, seqTime);

      flower.uniforms.uTime.value = now * 0.001;
      flower.uniforms.uAssemble.value = THREE.MathUtils.damp(flower.uniforms.uAssemble.value, targetAssemble, 4.0, dt);
      flower.uniforms.uStem.value = THREE.MathUtils.damp(flower.uniforms.uStem.value, targetStem, 4.0, dt);
      flower.uniforms.uBloom.value = THREE.MathUtils.damp(flower.uniforms.uBloom.value, targetBloom, 3.2, dt);
      flower.uniforms.uBudGlow.value = THREE.MathUtils.damp(flower.uniforms.uBudGlow.value, targetBudGlow, 3.2, dt);

      if (budHalo) {
        const mat = budHalo.material as THREE.SpriteMaterial;
        mat.opacity = flower.uniforms.uBudGlow.value * (0.40 + 0.08 * Math.sin(now * 0.0035));
        const pulse = 1.0 + Math.sin(now * 0.003) * 0.04;
        budHalo.scale.set(2.5 * pulse, 3.0 * pulse, 1);
      }

      // Gentle slow rotation of the entire typographic rose
      flower.root.rotation.y += dt * (seqTime > 9 && seqTime < 15 ? 0.032 : 0.105);

      // Re-engage smooth auto-camera shortly after user stops dragging
      if (userControlling && now > resumeAutoAt && playingRef.current) {
        userControlling = false;
      }

      if (!userControlling) {
        evaluateCinematicCamera(seqTime);
        const dampLambda = 2.6;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _camTargetPos.x, dampLambda, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _camTargetPos.y, dampLambda, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _camTargetPos.z, dampLambda, dt);

        controls.target.x = THREE.MathUtils.damp(controls.target.x, _camTargetLook.x, dampLambda, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _camTargetLook.y, dampLambda, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _camTargetLook.z, dampLambda, dt);
      }

      controls.update();
      renderer.render(scene, camera);

      // Emit throttled UI snapshot (~15 Hz) so React never fights 60fps WebGL
      if (now - lastHudUpdate > 65 || seqTime >= SEQUENCE_DURATION) {
        lastHudUpdate = now;
        const countProgress = smoothstep(0.0, 7.6, seqTime);
        const sentenceCount = Math.round(22186 * Math.pow(countProgress, 0.72));
        const languageCount = Math.min(117, Math.max(12, Math.round(117 * smoothstep(0, 1.4, seqTime))));
        onSnapshotRef.current({
          time: seqTime,
          phase: getPhase(seqTime),
          sentenceCount,
          languageCount,
          showQuote: seqTime >= 20.4,
        });
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      controls.removeEventListener('start', onControlsStart);
      controls.removeEventListener('end', onControlsEnd);
      controls.dispose();
      flower.dispose();
      atlas.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      className="h-full w-full cursor-grab active:cursor-grabbing"
      aria-label="Interactive 3D flower composed of 22,186 'I love you' sentences in 117 languages. Drag to rotate or scroll to zoom."
    />
  );
}
