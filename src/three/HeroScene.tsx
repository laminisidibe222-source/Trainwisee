import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

/**
 * Hero sculpture « le programme en volume ».
 *
 * Douze semaines debout sur un socle sombre : la hauteur de chaque lame est le
 * volume de travail de la semaine, la lame lime est la semaine en cours, et un
 * filet de laiton relie les sommets — la progression se lit d'un coup d'œil.
 * Aucun élément décoratif : pas de nuages, pas d'île, pas de personnage.
 *
 * Le mouvement reste timide : une dérive lente de quelques degrés et un
 * parallaxe au pointeur. Sous prefers-reduced-motion, une seule image est
 * rendue.
 */

const C = {
  slab: '#22322c',
  slabShade: '#2c3f37',
  slabFuture: '#33473d',
  lime: '#b6ff3c',
  plinth: '#ece3d2',
  plinthEdge: '#cfc2aa',
  brass: '#b08a4e',
  ink: '#2b3a34',
};

/** Progression plausible : montée régulière, deux semaines d'allègement. */
const WEEKS = [0.92, 1.04, 1.16, 0.84, 1.28, 1.38, 1.5, 1.18, 1.58, 1.68, 1.74, 1.52];
const CURRENT = 4;

/** Lame à angles adoucis : rectangle arrondi extrudé sur la hauteur. */
function roundedSlabGeometry(width: number, depth: number, height: number, radius = 0.055) {
  const shape = new THREE.Shape();
  const w = width / 2;
  const d = depth / 2;
  const r = Math.min(radius, w, d);
  shape.moveTo(-w + r, -d);
  shape.lineTo(w - r, -d);
  shape.quadraticCurveTo(w, -d, w, -d + r);
  shape.lineTo(w, d - r);
  shape.quadraticCurveTo(w, d, w - r, d);
  shape.lineTo(-w + r, d);
  shape.quadraticCurveTo(-w, d, -w, d - r);
  shape.lineTo(-w, -d + r);
  shape.quadraticCurveTo(-w, -d, -w + r, -d);

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 2,
    curveSegments: 3,
  });
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, height, 0);
  geometry.computeVertexNormals();
  return geometry;
}

/** Socle : bloc sombre aux arêtes franches, chanfrein léger. */
function Plinth() {
  const geometry = useMemo(() => roundedSlabGeometry(5.95, 2.75, 0.22, 0.07), []);
  return (
    <group position={[0, -0.26, 0]}>
      <mesh geometry={geometry} castShadow receiveShadow>
        <meshPhysicalMaterial
          color={C.plinth}
          roughness={0.42}
          metalness={0.18}
          clearcoat={0.35}
          clearcoatRoughness={0.5}
        />
      </mesh>
      {/* filet clair sur le pourtour haut : donne l'épaisseur du bloc */}
      <mesh position={[0, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[5.9, 2.7]} />
        <meshBasicMaterial color={C.plinthEdge} transparent opacity={0.55} />
      </mesh>
    </group>
  );
}

/** Graduations discrètes sous les lames, comme un axe de graphique. */
function Grid() {
  const lines = useMemo(() => {
    const points: number[] = [];
    const count = 12;
    const span = 5.2;
    for (let i = 0; i < count; i += 1) {
      const x = -span / 2 + (span / (count - 1)) * i;
      points.push(x, 0.004, -1.12, x, 0.004, 1.12);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
    return geometry;
  }, []);

  return (
    <lineSegments geometry={lines} position={[0, 0, 0]}>
      <lineBasicMaterial color="#5d6c65" transparent opacity={0.16} />
    </lineSegments>
  );
}

const Bars = React.memo(function Bars() {
  const slab = useMemo(() => roundedSlabGeometry(0.3, 0.62, 1, 0.045), []);
  const span = 5.2;
  return (
    <group>
      {WEEKS.map((h, i) => {
        const x = -span / 2 + (span / (WEEKS.length - 1)) * i;
        const active = i === CURRENT;
        return (
          <mesh
            key={i}
            geometry={slab}
            scale={[1, h, 1]}
            position={[x, 0, 0]}
            castShadow
            receiveShadow
          >
            <meshPhysicalMaterial
              color={active ? C.lime : i > CURRENT ? C.slabFuture : C.slab}
              roughness={active ? 0.46 : 0.55}
              metalness={0.03}
              clearcoat={0.18}
              clearcoatRoughness={0.6}
            />
          </mesh>
        );
      })}
    </group>
  );
});

/** Filet de laiton qui court sur les sommets : la courbe de progression. */
function TrendLine() {
  const geometry = useMemo(() => {
    const span = 5.2;
    const points = WEEKS.map((h, i) => {
      const x = -span / 2 + (span / (WEEKS.length - 1)) * i;
      return new THREE.Vector3(x, h + 0.035, 0);
    });
    const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal', 0.4);
    return new THREE.TubeGeometry(curve, 90, 0.012, 6, false);
  }, []);

  return (
    <mesh geometry={geometry} position={[0, 0, 0.34]}>
      <meshStandardMaterial color={C.brass} roughness={0.3} metalness={0.9} emissive={'#4a3418'} emissiveIntensity={0.35} />
    </mesh>
  );
}

/** Le point de la semaine en cours : un jeton posé au-dessus de la lame lime. */
function Marker() {
  const span = 5.2;
  const x = -span / 2 + (span / (WEEKS.length - 1)) * CURRENT;
  const top = WEEKS[CURRENT];
  return (
    <group position={[x, top + 0.035, 0]}>
      <mesh position={[0, 0.34, 0]}>
        <sphereGeometry args={[0.036, 20, 20]} />
        <meshStandardMaterial color={C.lime} emissive={C.lime} emissiveIntensity={0.55} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.17, 0]}>
        <cylinderGeometry args={[0.004, 0.004, 0.3, 6]} />
        <meshStandardMaterial color={C.brass} roughness={0.4} metalness={0.8} />
      </mesh>
    </group>
  );
}

/** Ombre douce au sol, sans dépendre de la carte d'ombre. */
function ContactShadow() {
  const texture = useMemo(() => {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      gradient.addColorStop(0, 'rgba(28, 40, 34, 0.5)');
      gradient.addColorStop(0.55, 'rgba(28, 40, 34, 0.18)');
      gradient.addColorStop(1, 'rgba(28, 40, 34, 0)');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, size, size);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }, []);

  return (
    <mesh position={[0, -0.27, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[8.4, 5.4]} />
      <meshBasicMaterial map={texture} transparent depthWrite={false} opacity={0.9} />
    </mesh>
  );
}

/**
 * Dérive lente + parallaxe au pointeur. Pas de rebond, pas de rotation à la
 * souris libre : la sculpture reste posée.
 */
const Rig = ({ paused }: { paused: boolean }) => {
  const group = useRef<THREE.Group>(null);
  const target = useRef({ x: 0, y: 0 });
  const { gl, size, camera } = useThree();

  useEffect(() => {
    camera.lookAt(0.2, 0.98, 0);
    camera.updateProjectionMatrix();
  }, [camera]);

  useEffect(() => {
    const el = gl.domElement;
    const move = (event: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      const nx = (event.clientX - rect.left) / rect.width - 0.5;
      const ny = (event.clientY - rect.top) / rect.height - 0.5;
      target.current.y = nx * 0.16;
      target.current.x = ny * 0.06;
    };
    const leave = () => {
      target.current.x = 0;
      target.current.y = 0;
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    return () => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerleave', leave);
    };
  }, [gl]);

  useFrame((state, delta) => {
    if (!group.current || paused) return;
    const damp = 1 - Math.pow(0.0025, delta);
    const drift = Math.sin(state.clock.elapsedTime * 0.16) * 0.045;
    group.current.rotation.y += (target.current.y + drift - group.current.rotation.y) * damp;
    group.current.rotation.x += (target.current.x - group.current.rotation.x) * damp;
  });

  const compact = size.width < 640;
  const scale = compact ? 0.52 : 0.94;
  const offset = compact ? 0 : 1.85;

  return (
    <group ref={group} position={[offset, compact ? -0.12 : 0, 0]} scale={scale}>
      <Bars />
      <TrendLine />
      <Marker />
      <Grid />
      <Plinth />
      <ContactShadow />
    </group>
  );
};

const Fallback = ({ onRetry }: { onRetry: () => void }) => (
  <div className="tw2-fallback">
    <p>La scène 3D ne s’affiche pas sur ce navigateur.</p>
    <p>Le reste de la page fonctionne normalement.</p>
    <button onClick={onRetry}>Réessayer</button>
  </div>
);

export const HeroScene = ({ paused = false }: { paused?: boolean }) => {
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <Fallback
        onRetry={() => {
          setFailed(false);
          setAttempt((a) => a + 1);
        }}
      />
    );
  }

  return (
    <Canvas
      key={attempt}
      className="tw2-canvas"
      dpr={[1, 1.8]}
      shadows
      camera={{ position: [0.85, 3.05, 6.6], fov: 30 }}
      gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
      fallback={<Fallback onRetry={() => undefined} />}
      onCreated={({ gl }) => {
        gl.shadowMap.type = THREE.PCFSoftShadowMap;
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.02;
        gl.domElement.addEventListener(
          'webglcontextlost',
          (event) => {
            event.preventDefault();
            setFailed(true);
          },
          { once: true }
        );
      }}
    >
      <ambientLight intensity={0.55} />
      <hemisphereLight args={['#f6f1e6', '#4c574f', 0.85]} />
      {/* clé chaude, ombre douce */}
      <directionalLight
        position={[3.6, 6.2, 4.2]}
        intensity={2.6}
        color="#fff2dc"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-5}
        shadow-camera-right={5}
        shadow-camera-top={5}
        shadow-camera-bottom={-5}
        shadow-bias={-0.0006}
        shadow-radius={4}
      />
      {/* remplissage froid, sans ombre */}
      <directionalLight position={[-4.5, 2.4, 2.8]} intensity={0.55} color="#dfeaf2" />
      {/* contre-jour : détache les lames du fond */}
      <directionalLight position={[-1.5, 3.2, -5]} intensity={0.9} color="#cfe3d6" />
      <Rig paused={paused} />
    </Canvas>
  );
};
