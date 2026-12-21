import { Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { exp } from './experienceStore';

/**
 * TrainWise — expérience 3D plein écran, version photographique.
 *
 * Même voyage en 7 états que précédemment (00 intro + 6 chapitres), mais les
 * stations sont désormais des VRAIES images et des matériaux PBR éclairés par
 * un HDRI :
 *   - fonds photographiques (stade de nuit, salle, course, récupération) posés
 *     en profondeur derrière chaque station, fondus selon l'état ;
 *   - 00/01 : disque de fonte 25 kg (tournage, reflets HDRI) devant le stade ;
 *   - 02 : nuage de 46 tirages photo réels traversé par la caméra ;
 *   - 03/04 : sol béton texturé + barres acier graphite, courbe laiton ;
 *   - 05 : trois tirages encadrés (force, nutrition, récupération) ;
 *   - 06 : anneaux métal + halo devant une photo de course.
 *
 * Assets : public/images/*.jpg (photos Pexels déjà présentes) et public/lx/
 * (env.hdr + béton Poly Haven, CC0). Aucune image générée.
 */

const VOLT = '#b6f02e';
const BG = '#050706';

/* ── Points de caméra paysage (un par état) ─────────────────────────────── */
const CAM: { pos: [number, number, number]; look: [number, number, number] }[] = [
  { pos: [0.6, 1.1, 15.5], look: [1.4, 0.3, -8] }, // 00 intro — disque devant le stade
  { pos: [0.5, 0.55, 3.4], look: [0.9, -0.5, -8] }, // 01 tirage photo de près, calé à droite
  { pos: [-1.2, 1.4, -21.5], look: [-0.3, 0.2, -44] }, // 02 nuage de tirages
  { pos: [0.2, 1.6, -60.5], look: [-5.6, -2.8, -82] }, // 03 blueprint sur béton
  { pos: [6.6, 0.9, -75.2], look: [-4.2, -2.2, -85] }, // 04 travelling sur les barres
  { pos: [1.8, 1.0, -101.5], look: [0.6, -0.9, -118] }, // 05 cadres photo
  { pos: [1.5, 0.35, -135.5], look: [-1.4, 0.15, -154] }, // 06 portail
];

/* ── Points de caméra portrait (téléphone) : stations cadrées en haut ────── */
const CAM_P: { pos: [number, number, number]; look: [number, number, number] }[] = [
  { pos: [2.86, -4.04, 13.7], look: [3.6, -4.78, -8] }, // 00 disque
  { pos: [3.9, -2.1, 11.8], look: [3.9, -3.3, -8] }, // 01 tirage proche
  { pos: [-0.73, -2.9, -25.8], look: [0, -3.86, -44] }, // 02 nuage
  { pos: [19.6, -1.3, -68.3], look: [0, -4.2, -82] }, // 03 blueprint, vue 3/4
  { pos: [13.5, 1.2, -71.5], look: [0.5, -3.6, -84] }, // 04 travelling crops
  { pos: [7.2, 0.14, -95.2], look: [5.55, -2.48, -118] }, // 05 cadres
  { pos: [5.45, -5.92, -119.2], look: [0, -6.3, -154] }, // 06 portail
];

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/** Opacité d'une station : 1 sur ses états, 0 au-delà de `fade`. */
function stateOpacity(s: number, states: number[], fade: number) {
  let f = 0;
  for (const k of states) {
    const d = Math.abs(s - k);
    const v = clamp01(1 - (d - 0.28) / fade);
    if (v > f) f = v;
  }
  return f;
}

/* ── Caméra : interpolation entre les points clés ───────────────────────── */
function Rig() {
  const { camera, size } = useThree();
  const pos = useMemo(() => new THREE.Vector3(), []);
  const look = useMemo(() => new THREE.Vector3(), []);
  useFrame((_, delta) => {
    const k = exp.reduced ? 1 : 1 - Math.exp(-5.5 * Math.min(0.05, delta));
    exp.smooth += (exp.target - exp.smooth) * k;
    const s = Math.max(0, Math.min(CAM.length - 1, exp.smooth));
    const i0 = Math.floor(s);
    const i1 = Math.min(CAM.length - 1, i0 + 1);
    let t = s - i0;
    t = t * t * (3 - 2 * t);
    const aspect = size.width / Math.max(1, size.height);
    const KEYS = aspect < 0.85 ? CAM_P : CAM;
    const a = KEYS[i0];
    const b = KEYS[i1];
    pos.set(
      a.pos[0] + (b.pos[0] - a.pos[0]) * t,
      a.pos[1] + (b.pos[1] - a.pos[1]) * t,
      a.pos[2] + (b.pos[2] - a.pos[2]) * t
    );
    look.set(
      a.look[0] + (b.look[0] - a.look[0]) * t,
      a.look[1] + (b.look[1] - a.look[1]) * t,
      a.look[2] + (b.look[2] - a.look[2]) * t
    );
    // Fenêtres presque carrées : on recule un peu pour ne pas couper la station.
    if (aspect >= 0.85 && aspect < 1.15) {
      const f = Math.min(1.4, 1.05 / aspect);
      pos.sub(look).multiplyScalar(f).add(look);
    }
    if (!exp.reduced) {
      pos.x += exp.px * 1.0;
      pos.y -= exp.py * 0.6;
    }
    camera.position.copy(pos);
    camera.lookAt(look);
  });
  return null;
}

/* ── Environnement HDRI (reflets réalistes sur les métaux) ──────────────── */
function Env({ hdr }: { hdr: THREE.Texture }) {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    hdr.mapping = THREE.EquirectangularReflectionMapping;
    const rt = pmrem.fromEquirectangular(hdr);
    scene.environment = rt.texture;
    scene.environmentIntensity = 0.9;
    pmrem.dispose();
    return () => {
      scene.environment = null;
      rt.dispose();
    };
  }, [gl, scene, hdr]);
  return null;
}

/* ── Fond photographique (posé loin derrière une station) ───────────────── */
function PhotoWall({
  tex,
  position,
  size,
  states,
  dim = 1,
  fade = 0.8,
}: {
  tex: THREE.Texture;
  position: [number, number, number];
  size: [number, number];
  states: number[];
  dim?: number;
  fade?: number;
}) {
  const mesh = useRef<THREE.Mesh>(null);
  const mat = useRef<THREE.MeshBasicMaterial>(null);
  useFrame(() => {
    const f = stateOpacity(exp.smooth, states, fade);
    if (mat.current) {
      mat.current.opacity = f;
      mat.current.color.setScalar(dim);
    }
    if (mesh.current) mesh.current.visible = f > 0.008;
  });
  return (
    <mesh ref={mesh} position={position} visible={false} renderOrder={-1}>
      <planeGeometry args={size} />
      <meshBasicMaterial ref={mat} map={tex} transparent opacity={0} fog={false} toneMapped={false} depthWrite={false} />
    </mesh>
  );
}

/* ── Tirage photo encadré (vraie photo, cadre métal, reflets HDRI) ──────── */
function PhotoPrint({
  tex,
  position,
  size,
  yaw = 0,
  roll = 0,
  accent = false,
  tint = 1,
  floatAmp = 0.08,
  floatSpeed = 0.7,
}: {
  tex: THREE.Texture;
  position: [number, number, number];
  size: [number, number];
  yaw?: number;
  roll?: number;
  accent?: boolean;
  tint?: number;
  floatAmp?: number;
  floatSpeed?: number;
}) {
  const grp = useRef<THREE.Group>(null);
  const frame = useMemo(() => new RoundedBoxGeometry(size[0] + 0.26, size[1] + 0.26, 0.11, 4, 0.05), [size]);

  useFrame((state) => {
    if (grp.current && !exp.reduced) {
      grp.current.position.y = position[1] + Math.sin(state.clock.elapsedTime * floatSpeed) * floatAmp;
      grp.current.rotation.z = roll + Math.sin(state.clock.elapsedTime * 0.4) * 0.012;
    }
  });

  return (
    <group ref={grp} position={position} rotation={[0, yaw, roll]}>
      <mesh geometry={frame}>
        <meshStandardMaterial color="#0b0e0d" metalness={0.92} roughness={0.2} envMapIntensity={1.3} />
      </mesh>
      <mesh position={[0, 0, 0.06]}>
        <planeGeometry args={size} />
        <meshBasicMaterial map={tex} toneMapped={false} fog={false} color={`rgb(${Math.round(255 * tint)}, ${Math.round(255 * tint)}, ${Math.round(250 * tint)})`} />
      </mesh>
      {accent && (
        <mesh position={[0, -(size[1] / 2 + 0.17), 0.02]}>
          <boxGeometry args={[size[0] * 0.3, 0.055, 0.06]} />
          <meshStandardMaterial color={VOLT} emissive={VOLT} emissiveIntensity={0.9} metalness={0.4} roughness={0.3} />
        </mesh>
      )}
    </group>
  );
}

/* ── 02 — Nuage de tirages photo réels, traversé par la caméra ──────────── */
type CloudTex = { tex: THREE.Texture; aspect: number };

function PhotoCloud({ textures }: { textures: CloudTex[] }) {
  const grp = useRef<THREE.Group>(null);
  const items = useMemo(() => {
    let seed = 7;
    const rnd = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    return Array.from({ length: 46 }, () => {
      const t = Math.floor(rnd() * textures.length);
      const w = 1.5 + rnd() * 1.7;
      const h = w * 0.62;
      const imgA = textures[t].aspect;
      const cu = 0.5 + rnd() * 0.36;
      const cv = Math.min(1, (cu * imgA) / (w / h));
      const u0 = rnd() * Math.max(0, 1 - cu);
      const v0 = rnd() * Math.max(0, 1 - cv);
      const g = new THREE.PlaneGeometry(w, h);
      const uv = g.attributes.uv as THREE.BufferAttribute;
      uv.setXY(0, u0, v0 + cv);
      uv.setXY(1, u0 + cu, v0 + cv);
      uv.setXY(2, u0, v0);
      uv.setXY(3, u0 + cu, v0);
      uv.needsUpdate = true;
      return {
        geo: g,
        p: [(rnd() * 2 - 1) * 14, (rnd() * 2 - 1) * 6, -44 + (rnd() * 2 - 1) * 9] as [number, number, number],
        r: [(rnd() - 0.5) * 0.9, (rnd() - 0.5) * 1.5, (rnd() - 0.5) * 0.7] as [number, number, number],
        t,
        b: 0.42 + rnd() * 0.5,
      };
    });
  }, [textures]);

  useFrame((state) => {
    const g = grp.current;
    if (!g) return;
    const f = stateOpacity(exp.smooth, [2], 0.9);
    g.visible = f > 0.008;
    if (!exp.reduced) {
      g.rotation.z = Math.sin(state.clock.elapsedTime * 0.12) * 0.04;
      g.position.y = Math.sin(state.clock.elapsedTime * 0.35) * 0.25;
    }
    g.children.forEach((c, i) => {
      const m = (c as THREE.Mesh).material as THREE.MeshBasicMaterial;
      m.opacity = f;
      m.color.setScalar(items[i].b);
    });
  });

  return (
    <group ref={grp} visible={false}>
      {items.map((it, i) => (
        <mesh key={i} geometry={it.geo} position={it.p} rotation={it.r}>
          <meshBasicMaterial
            map={textures[it.t].tex}
            transparent
            opacity={0}
            side={THREE.DoubleSide}
            fog={false}
            toneMapped={false}
            depthWrite={false}
          />
        </mesh>
      ))}
    </group>
  );
}

/* ── 03 / 04 — Blueprint sur sol béton, barres acier ────────────────────── */
const WEEKS = [0.95, 1.05, 1.2, 0.86, 1.3, 1.4, 1.5, 1.2, 1.6, 1.7, 1.72, 1.46];
const CURRENT = 4;

function Blueprint({
  floorColor,
  floorNormal,
  floorRough,
  ao,
}: {
  floorColor: THREE.Texture;
  floorNormal: THREE.Texture;
  floorRough: THREE.Texture;
  ao: THREE.Texture;
}) {
  const slab = useMemo(() => new RoundedBoxGeometry(0.62, 1, 0.62, 4, 0.06), []);
  const plinth = useMemo(() => new RoundedBoxGeometry(12.9, 0.22, 2.7, 4, 0.05), []);
  const net = useMemo(() => {
    const pts = WEEKS.map((h, i) => new THREE.Vector3(-5.5 + i, -0.28 + h + 0.12, 0));
    const curve = new THREE.CatmullRomCurve3(pts);
    return new THREE.TubeGeometry(curve, 96, 0.042, 10, false);
  }, []);

  // répétition du béton (color / normal / rough partagent le même mapping)
  useMemo(() => {
    [floorColor, floorNormal, floorRough].forEach((t) => {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(12, 8);
      t.anisotropy = 4;
      t.needsUpdate = true;
    });
  }, [floorColor, floorNormal, floorRough]);

  return (
    <group position={[0, -1.4, -82]}>
      {/* sol béton réel */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.52, -6]}>
        <planeGeometry args={[110, 70]} />
        <meshStandardMaterial
          map={floorColor}
          normalMap={floorNormal}
          roughnessMap={floorRough}
          color="#6b6d68"
          roughness={1}
          metalness={0.05}
          envMapIntensity={0.55}
        />
      </mesh>
      {/* ombre de contact du socle */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.505, 0]}>
        <planeGeometry args={[17, 5.2]} />
        <meshBasicMaterial map={ao} transparent opacity={0.85} depthWrite={false} color="#000000" />
      </mesh>
      {/* socle béton */}
      <mesh geometry={plinth} position={[0, -0.37, 0]}>
        <meshStandardMaterial color="#4b4e49" roughness={0.82} metalness={0.06} envMapIntensity={0.6} />
      </mesh>
      {WEEKS.map((h, i) => (
        <mesh key={i} geometry={slab} position={[-5.5 + i, -0.26 + h / 2, 0]} scale={[1, h, 1]}>
          {i === CURRENT ? (
            <meshStandardMaterial
              color={VOLT}
              metalness={0.55}
              roughness={0.26}
              emissive={VOLT}
              emissiveIntensity={0.5}
              envMapIntensity={1.1}
            />
          ) : (
            <meshStandardMaterial
              color={i < CURRENT ? '#67766d' : '#46534d'}
              metalness={0.9}
              roughness={0.34}
              envMapIntensity={1.25}
            />
          )}
        </mesh>
      ))}
      <mesh geometry={net}>
        <meshStandardMaterial color="#dcb571" metalness={1} roughness={0.16} envMapIntensity={1.4} />
      </mesh>
      <pointLight position={[0, 4.2, 4.5]} color={VOLT} intensity={45} distance={26} decay={2} />
      <pointLight position={[-6, 3.6, 6]} color="#ffe9cc" intensity={55} distance={30} decay={2} />
      <pointLight position={[7, 3, 5]} color="#dfe8ff" intensity={30} distance={26} decay={2} />
    </group>
  );
}

/* ── 05 — Trois tirages photo encadrés : force / nutrition / récupération ─ */
function PhotoFrames({ textures }: { textures: THREE.Texture[] }) {
  const grp = useRef<THREE.Group>(null);
  const frame = useMemo(() => new RoundedBoxGeometry(3.1, 1.84, 0.1, 4, 0.06), []);
  const xs = [-3.25, 0, 3.25];
  const ys = [0.1, 0.38, -0.06];
  const rot = [0.07, 0, -0.06];

  useFrame((state) => {
    if (grp.current && !exp.reduced) grp.current.position.y = 1.1 + Math.sin(state.clock.elapsedTime * 0.7) * 0.06;
  });

  return (
    <group ref={grp} position={[5.55, 1.1, -118]} rotation={[0, -0.24, 0]} scale={0.72}>
      {xs.map((x, i) => (
        <group key={i} position={[x, ys[i], 0]} rotation={[0, -Math.sign(x) * 0.14, rot[i]]}>
          <mesh geometry={frame}>
            <meshStandardMaterial color="#0b0e0d" metalness={0.92} roughness={0.2} envMapIntensity={1.25} />
          </mesh>
          <mesh position={[0, 0, 0.058]}>
            <planeGeometry args={[2.95, 1.66]} />
            <meshBasicMaterial map={textures[i]} toneMapped={false} fog={false} />
          </mesh>
        </group>
      ))}
      <pointLight position={[-2, 2.2, 4.5]} color="#ffe9cc" intensity={26} distance={18} decay={2} />
      <pointLight position={[3, 0.6, 4]} color="#ffffff" intensity={14} distance={18} decay={2} />
    </group>
  );
}

/* ── Poussière : profondeur sur tout le trajet ──────────────────────────── */
function Dust() {
  const geo = useMemo(() => {
    const N = 700;
    const pos = new Float32Array(N * 3);
    let seed = 21;
    const rnd = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < N; i++) {
      pos[i * 3] = (rnd() * 2 - 1) * 16;
      pos[i * 3 + 1] = (rnd() * 2 - 1) * 9;
      pos[i * 3 + 2] = 18 - rnd() * 190;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return g;
  }, []);
  const ref = useRef<THREE.Points>(null);
  useFrame((state) => {
    if (ref.current && !exp.reduced) ref.current.rotation.z = Math.sin(state.clock.elapsedTime * 0.05) * 0.025;
  });
  return (
    <points ref={ref} geometry={geo} frustumCulled={false}>
      <pointsMaterial size={0.05} color="#e2dccc" transparent opacity={0.5} depthWrite={false} sizeAttenuation />
    </points>
  );
}

/* ── Textures utilitaires ───────────────────────────────────────────────── */
function makeAO(): THREE.Texture {
  // halo noir doux (fausse ombre de contact sous le socle)
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 96;
  const ctx = c.getContext('2d') as CanvasRenderingContext2D;
  const grad = ctx.createRadialGradient(128, 48, 4, 128, 48, 128);
  grad.addColorStop(0, 'rgba(0,0,0,0.62)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.28)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 96);
  return new THREE.CanvasTexture(c);
}

const SRGB = [
  '/images/hero-stadium.jpg',
  '/images/strength.jpg',
  '/images/running.jpg',
  '/images/nutrition.jpg',
  '/images/recovery.jpg',
  '/images/step-1.jpg',
  '/images/step-2.jpg',
  '/images/step-3.jpg',
];

/* ── Contenu (suspend pendant le chargement des textures) ───────────────── */
function SceneContents({ onReady }: { onReady?: () => void }) {
  const hdr = useLoader(RGBELoader, '/lx/env.hdr');
  const photos = useLoader(THREE.TextureLoader, SRGB);
  const maps = useLoader(THREE.TextureLoader, ['/lx/floor-color.jpg', '/lx/floor-normal.jpg', '/lx/floor-rough.jpg']);
  const ao = useMemo(() => makeAO(), []);

  useMemo(() => {
    photos.forEach((t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      t.needsUpdate = true;
    });
    maps[1].colorSpace = THREE.NoColorSpace;
    maps[2].colorSpace = THREE.NoColorSpace;
  }, [photos, maps]);

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      exp.ready = true;
      onReady?.();
    });
    return () => cancelAnimationFrame(id);
  }, [onReady]);

  const [stadium, strength, running, nutrition, recovery, step1, step2, step3] = photos;
  const cloudTex: CloudTex[] = [
    { tex: strength, aspect: 1.771 },
    { tex: running, aspect: 1.771 },
    { tex: nutrition, aspect: 1.771 },
    { tex: recovery, aspect: 1.771 },
    { tex: step1, aspect: 1.345 },
    { tex: step2, aspect: 1.345 },
    { tex: step3, aspect: 1.345 },
  ];

  return (
    <>
      <color attach="background" args={[BG]} />
      <fogExp2 attach="fog" args={[BG, 0.026]} />
      <ambientLight intensity={0.28} />
      <directionalLight position={[4, 9, 7]} intensity={1.1} />
      <Env hdr={hdr} />
      <Rig />

      {/* fonds photographiques */}
      <PhotoWall tex={stadium} position={[6, 1.0, -34]} size={[78, 44]} states={[0, 1]} dim={0.92} />
      <PhotoWall tex={strength} position={[0, 0.5, -66]} size={[72, 40.6]} states={[2]} dim={0.34} />
      <PhotoWall tex={running} position={[0, 2.5, -116.5]} size={[92, 51.8]} states={[3, 4]} dim={0.32} />
      <PhotoWall tex={recovery} position={[0, 1.0, -140]} size={[82, 46.2]} states={[5]} dim={0.2} />
      <PhotoWall tex={stadium} position={[0, 1.0, -178]} size={[98, 55.2]} states={[6]} dim={0.55} />

      {/* 00 / 01 — tirage photo reel detache devant le stade */}
      <PhotoPrint tex={strength} position={[4.0, 0.45, -8]} size={[6.0, 3.37]} yaw={0.42} roll={-0.04} accent tint={0.84} />
      <pointLight position={[2.2, 1.4, -5]} color={VOLT} intensity={40} distance={22} decay={2} />
      <pointLight position={[4.5, 4, -3]} color="#ffe6c2" intensity={70} distance={26} decay={2} />

      {/* 02 — nuage de tirages */}
      <PhotoCloud textures={cloudTex} />

      {/* 03 / 04 — blueprint sur beton */}
      <Blueprint floorColor={maps[0]} floorNormal={maps[1]} floorRough={maps[2]} ao={ao} />

      {/* 05 — trois tirages encadres */}
      <PhotoFrames textures={[strength, nutrition, recovery]} />

      {/* 06 — tirage final devant le stade */}
      <PhotoPrint tex={running} position={[1.6, 0.7, -152]} size={[8.2, 4.61]} yaw={-0.2} roll={0.02} accent tint={0.96} floatAmp={0.12} floatSpeed={0.5} />

      <Dust />
    </>
  );
}

/* ── Scène ──────────────────────────────────────────────────────────────── */
export default function ExperienceScene({ onReady }: { onReady?: () => void }) {
  return (
    <Canvas
      dpr={[1, 1.6]}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      camera={{ position: CAM[0].pos, fov: 42, near: 0.1, far: 420 }}
      onCreated={({ gl }) => gl.setClearColor(BG, 1)}
    >
      <Suspense fallback={null}>
        <SceneContents onReady={onReady} />
      </Suspense>
    </Canvas>
  );
}
