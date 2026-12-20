import React, { useLayoutEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { exp } from './experienceStore';

/**
 * TrainWise — expérience 3D plein écran.
 *
 * Une seule scène, traversée par la caméra au fil du scroll : 7 états
 * (00 intro + 6 chapitres). Chaque état a sa « station » dans l'espace —
 *  noyau, nuage de plaques, blueprint 12 semaines, panneaux, portail —
 * et la caméra voyage de l'une à l'autre (interpolation lissée).
 *
 * Tout est procédural (aucun asset externe) : géométries three.js, un
 * dégradé radial pour les halos, matériaux standard + émissifs.
 * prefers-reduced-motion : plus d'animations d'idle ni de parallaxe.
 */

const VOLT = '#b6f02e';
const BRASS = '#c9a25a';
const BG = '#050706';

/* ── Points de caméra (un par état) ─────────────────────────────────────── */
const CAM: { pos: [number, number, number]; look: [number, number, number] }[] = [
  { pos: [0.6, 1.1, 15.5], look: [1.4, 0.3, -8] }, // 00 intro — noyau au loin
  { pos: [0.5, 0.55, 1.0], look: [0.9, -0.55, -8] }, // 01 le noyau de près, calé à droite
  { pos: [-1.2, 1.4, -21.5], look: [-0.3, 0.2, -44] }, // 02 nuage de plaques
  { pos: [0.2, 1.6, -60.5], look: [-5.6, -2.8, -82] }, // 03 blueprint, calé à droite
  { pos: [6.6, 0.9, -75.2], look: [-4.2, -2.2, -85] }, // 04 travelling sur les colonnes
  { pos: [1.8, 1.0, -101.5], look: [0.6, -0.9, -118] }, // 05 panneaux
  { pos: [1.5, 0.35, -135.5], look: [-1.4, 0.15, -154] }, // 06 portail
];

/* ── Points de caméra portrait (téléphone) : stations cadrées en haut ────── */
const CAM_P: { pos: [number, number, number]; look: [number, number, number] }[] = [
  { pos: [2.26, -4.04, 13.7], look: [3, -4.78, -8] }, // 00 noyau
  { pos: [2.2, -0.75, 9.9], look: [3, -2.94, -8] }, // 01 noyau proche
  { pos: [-0.73, -2.9, -25.8], look: [0, -3.86, -44] }, // 02 nuage
  { pos: [19.6, -1.3, -68.3], look: [0, -4.2, -82] }, // 03 blueprint, vue 3/4
  { pos: [13.5, 1.2, -71.5], look: [0.5, -3.6, -84] }, // 04 travelling crops
  { pos: [7.2, 0.14, -95.2], look: [5.55, -2.48, -118] }, // 05 panneaux
  { pos: [5.45, -5.92, -119.2], look: [0, -6.3, -154] }, // 06 portail
];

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

/* ── Halo (texture radiale générée à la volée) ──────────────────────────── */
function makeGlow(): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d') as CanvasRenderingContext2D;
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.32, 'rgba(255,255,255,0.48)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* ── 00 / 01 — Le noyau (icosaèdre + anneaux) ───────────────────────────── */
function Core({ map }: { map: THREE.Texture }) {
  const wire = useRef<THREE.Mesh>(null);
  const r1 = useRef<THREE.Mesh>(null);
  const r2 = useRef<THREE.Mesh>(null);
  const grp = useRef<THREE.Group>(null);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (!exp.reduced) {
      if (wire.current) {
        wire.current.rotation.y = t * 0.22;
        wire.current.rotation.x = Math.sin(t * 0.3) * 0.22;
      }
      if (r1.current) r1.current.rotation.z = t * 0.26;
      if (r2.current) r2.current.rotation.z = -t * 0.18;
      if (grp.current) grp.current.position.y = 0.4 + Math.sin(t * 0.8) * 0.1;
    }
  });
  return (
    <group ref={grp} position={[3, 0.4, -8]}>
      <sprite scale={[15, 15, 1]}>
        <spriteMaterial map={map} color={VOLT} transparent opacity={0.26} blending={THREE.AdditiveBlending} depthWrite={false} />
      </sprite>
      <mesh ref={wire}>
        <icosahedronGeometry args={[2.5, 1]} />
        <meshBasicMaterial color={VOLT} wireframe transparent opacity={0.55} />
      </mesh>
      <mesh scale={0.7}>
        <icosahedronGeometry args={[2.5, 2]} />
        <meshStandardMaterial color="#0e1410" emissive={VOLT} emissiveIntensity={0.5} roughness={0.35} metalness={0.5} />
      </mesh>
      <mesh ref={r1} rotation={[1.15, 0.4, 0]}>
        <torusGeometry args={[3.6, 0.022, 8, 128]} />
        <meshBasicMaterial color={BRASS} />
      </mesh>
      <mesh ref={r2} rotation={[-1.2, -0.3, 0.5]}>
        <torusGeometry args={[4.25, 0.014, 8, 128]} />
        <meshBasicMaterial color={VOLT} transparent opacity={0.45} />
      </mesh>
      <pointLight color={VOLT} intensity={70} distance={30} decay={2} />
    </group>
  );
}

/* ── 02 — Nuage de plaques (les programmes génériques) ──────────────────── */
function Scatter() {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const grp = useRef<THREE.Group>(null);
  const COUNT = 120;

  const data = useMemo(() => {
    let seed = 7;
    const rnd = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    return Array.from({ length: COUNT }, () => ({
      p: [(rnd() * 2 - 1) * 14, (rnd() * 2 - 1) * 5.5, -44 + (rnd() * 2 - 1) * 8] as [number, number, number],
      r: [rnd() * Math.PI, rnd() * Math.PI, rnd() * Math.PI] as [number, number, number],
      s: 0.55 + rnd() * 0.8,
      c: rnd(),
    }));
  }, []);

  useLayoutEffect(() => {
    const m = mesh.current;
    if (!m) return;
    const d = new THREE.Object3D();
    const col = new THREE.Color();
    data.forEach((it, i) => {
      d.position.set(it.p[0], it.p[1], it.p[2]);
      d.rotation.set(it.r[0], it.r[1], it.r[2]);
      d.scale.setScalar(it.s);
      d.updateMatrix();
      m.setMatrixAt(i, d.matrix);
      if (it.c > 0.94) col.set(VOLT);
      else if (it.c > 0.8) col.set('#3c463c');
      else col.set('#232b26');
      m.setColorAt(i, col);
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [data]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (grp.current && !exp.reduced) {
      grp.current.rotation.z = Math.sin(t * 0.15) * 0.05;
      grp.current.position.y = Math.sin(t * 0.4) * 0.25;
    }
  });

  return (
    <group ref={grp}>
      <instancedMesh
        ref={mesh}
        args={[undefined as unknown as THREE.BufferGeometry, undefined as unknown as THREE.Material, COUNT]}
        frustumCulled={false}
      >
        <boxGeometry args={[0.09, 1.5, 0.9]} />
        <meshStandardMaterial color="#ffffff" roughness={0.65} metalness={0.25} />
      </instancedMesh>
    </group>
  );
}

/* ── 03 / 04 — Blueprint 12 semaines ────────────────────────────────────── */
const WEEKS = [0.95, 1.05, 1.2, 0.86, 1.3, 1.4, 1.5, 1.2, 1.6, 1.7, 1.72, 1.46];
const CURRENT = 4;

function Blueprint() {
  const slab = useMemo(() => new RoundedBoxGeometry(0.62, 1, 0.62, 3, 0.07), []);
  const plinth = useMemo(() => new RoundedBoxGeometry(12.6, 0.16, 2.4, 3, 0.06), []);
  const net = useMemo(() => {
    const pts = WEEKS.map((h, i) => new THREE.Vector3(-5.5 + i, -0.28 + h + 0.12, 0));
    const curve = new THREE.CatmullRomCurve3(pts);
    return new THREE.TubeGeometry(curve, 96, 0.042, 8, false);
  }, []);

  return (
    <group position={[0, -1.4, -82]}>
      <mesh geometry={plinth} position={[0, -0.36, 0]}>
        <meshStandardMaterial color="#e8e1d2" roughness={0.85} metalness={0.05} />
      </mesh>
      {WEEKS.map((h, i) => (
        <mesh key={i} geometry={slab} position={[-5.5 + i, -0.28 + h / 2, 0]} scale={[1, h, 1]}>
          {i === CURRENT ? (
            <meshStandardMaterial color={VOLT} emissive={VOLT} emissiveIntensity={0.9} roughness={0.4} />
          ) : (
            <meshStandardMaterial
              color={i < CURRENT ? '#75937f' : '#586e63'}
              emissive={i < CURRENT ? '#16211b' : '#0d1512'}
              emissiveIntensity={0.6}
              roughness={0.55}
              metalness={0.25}
            />
          )}
        </mesh>
      ))}
      <mesh geometry={net}>
        <meshBasicMaterial color="#f2cd86" />
      </mesh>
      <gridHelper args={[44, 44, '#26342d', '#18211c']} position={[0, -0.5, 0]} />
      <pointLight position={[0, 4.5, 5]} color={VOLT} intensity={90} distance={26} decay={2} />
      <pointLight position={[-6, 3, 5]} color="#ffffff" intensity={55} distance={24} decay={2} />
      <pointLight position={[6, 2.5, 5]} color="#ffffff" intensity={45} distance={24} decay={2} />
    </group>
  );
}

/* ── 05 — Les trois panneaux : plan / nutrition / récupération ──────────── */
function Panels() {
  const slab = useMemo(() => new RoundedBoxGeometry(1.95, 2.9, 0.16, 4, 0.1), []);
  const grp = useRef<THREE.Group>(null);
  const xs = [-3.9, 0, 3.9];
  const tops = [VOLT, BRASS, '#a8c94a'];

  useFrame((state) => {
    if (grp.current && !exp.reduced) grp.current.position.y = 1.05 + Math.sin(state.clock.elapsedTime * 0.7) * 0.08;
  });

  return (
    <group ref={grp} position={[5.55, 1.05, -118]} rotation={[0, -0.24, 0]} scale={0.72}>
      {xs.map((x, i) => (
        <group key={i} position={[x, 0, 0]} rotation={[0, -Math.sign(x) * 0.16, 0]}>
          <mesh geometry={slab}>
            <meshStandardMaterial color="#1b2c25" roughness={0.3} metalness={0.45} emissive="#1c4a34" emissiveIntensity={0.75} />
          </mesh>
          <mesh position={[0, 1.27, 0.1]}>
            <boxGeometry args={[1.5, 0.09, 0.02]} />
            <meshBasicMaterial color={tops[i]} />
          </mesh>
          {[0, 1, 2, 3, 4].map((k) => (
            <mesh key={k} position={[k % 2 ? 0.16 : -0.16, 0.86 - k * 0.4, 0.1]}>
              <boxGeometry args={[k === 0 ? 0.95 : k % 2 ? 1.2 : 0.72, 0.06, 0.02]} />
              <meshBasicMaterial color={k === 0 ? VOLT : '#f2eee7'} transparent opacity={k === 0 ? 1 : 0.8} />
            </mesh>
          ))}
        </group>
      ))}
      <pointLight position={[0, 1.5, 5]} color={VOLT} intensity={60} distance={16} decay={2} />
      <pointLight position={[0, 0.4, 7]} color="#ffffff" intensity={16} distance={18} decay={2} />
    </group>
  );
}

/* ── 06 — Portail final ─────────────────────────────────────────────────── */
function Portal({ map }: { map: THREE.Texture }) {
  const r1 = useRef<THREE.Mesh>(null);
  const r2 = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (exp.reduced) return;
    if (r1.current) r1.current.rotation.z = t * 0.16;
    if (r2.current) r2.current.rotation.z = -t * 0.26;
  });
  return (
    <group position={[0, 0.2, -154]}>
      <sprite scale={[17, 17, 1]} position={[0, 0, -1.5]}>
        <spriteMaterial map={map} color={VOLT} transparent opacity={0.28} blending={THREE.AdditiveBlending} depthWrite={false} />
      </sprite>
      <mesh ref={r1}>
        <torusGeometry args={[3.4, 0.035, 10, 160]} />
        <meshBasicMaterial color={VOLT} />
      </mesh>
      <mesh ref={r2}>
        <torusGeometry args={[2.85, 0.014, 8, 160]} />
        <meshBasicMaterial color={BRASS} transparent opacity={0.85} />
      </mesh>
      <mesh>
        <torusGeometry args={[4.05, 0.01, 8, 160]} />
        <meshBasicMaterial color="#f2eee7" transparent opacity={0.32} />
      </mesh>
    </group>
  );
}

/* ── Poussière : donne la profondeur sur tout le trajet ─────────────────── */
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
      <pointsMaterial size={0.055} color="#d8d2c2" transparent opacity={0.55} depthWrite={false} sizeAttenuation />
    </points>
  );
}

/* ── Scène ──────────────────────────────────────────────────────────────── */
export default function ExperienceScene({ onReady }: { onReady?: () => void }) {
  const glow = useMemo(() => makeGlow(), []);
  return (
    <Canvas
      dpr={[1, 1.6]}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      camera={{ position: CAM[0].pos, fov: 42, near: 0.1, far: 420 }}
      onCreated={({ gl }) => {
        gl.setClearColor(BG, 1);
        requestAnimationFrame(() => {
          exp.ready = true;
          onReady?.();
        });
      }}
    >
      <color attach="background" args={[BG]} />
      <fogExp2 attach="fog" args={[BG, 0.03]} />
      <ambientLight intensity={0.7} />
      <directionalLight position={[4, 8, 6]} intensity={1.6} />
      <Rig />
      <Core map={glow} />
      <Scatter />
      <Blueprint />
      <Panels />
      <Portal map={glow} />
      <Dust />
    </Canvas>
  );
}
