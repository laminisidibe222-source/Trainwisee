import React, { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

const PALETTE = {
  pine: '#2f4a44',
  pineDark: '#253a36',
  moss: '#6d8b52',
  mossLight: '#87a463',
  sand: '#d9c6a5',
  wood: '#8a6647',
  woodDark: '#6a4c34',
  cream: '#f7efe2',
  slate: '#8fa3ae',
  oxide: '#ce3012',
  lime: '#b6ff3c',
  steel: '#a9b0b4',
  rubber: '#22262a',
};

const flat = (color: string, extra: Record<string, unknown> = {}) => (
  <meshStandardMaterial color={color} flatShading roughness={0.86} metalness={0.02} {...extra} />
);

function Conifer({ position, scale = 1, tone = PALETTE.pine }: { position: [number, number, number]; scale?: number; tone?: string }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.06, 0.08, 0.4, 6]} />
        {flat(PALETTE.woodDark)}
      </mesh>
      {[0.55, 0.95, 1.3].map((y, i) => (
        <mesh key={i} position={[0, y, 0]} castShadow>
          <coneGeometry args={[0.62 - i * 0.15, 0.78 - i * 0.1, 7]} />
          {flat(i === 1 ? PALETTE.pineDark : tone)}
        </mesh>
      ))}
    </group>
  );
}

function RoundTree({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.35, 0]} castShadow>
        <cylinderGeometry args={[0.07, 0.1, 0.7, 6]} />
        {flat(PALETTE.wood)}
      </mesh>
      <mesh position={[0, 0.85, 0]} castShadow>
        <icosahedronGeometry args={[0.45, 0]} />
        {flat(PALETTE.moss)}
      </mesh>
      <mesh position={[0.18, 1.05, 0.1]} castShadow>
        <icosahedronGeometry args={[0.28, 0]} />
        {flat(PALETTE.mossLight)}
      </mesh>
    </group>
  );
}

function Cloud({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      {[
        [0, 0, 0, 0.42],
        [0.38, -0.06, 0.05, 0.3],
        [-0.36, -0.04, -0.04, 0.32],
        [0.1, 0.16, -0.06, 0.28],
      ].map(([x, y, z, r], i) => (
        <mesh key={i} position={[x, y, z]}>
          <icosahedronGeometry args={[r, 0]} />
          <meshStandardMaterial color={PALETTE.cream} flatShading roughness={1} />
        </mesh>
      ))}
    </group>
  );
}

function Hut() {
  return (
    <group position={[0, 0, -0.4]}>
      {/* stilts */}
      {[
        [-0.85, -0.55],
        [0.85, -0.55],
        [-0.85, 0.55],
        [0.85, 0.55],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.16, z]} castShadow>
          <cylinderGeometry args={[0.055, 0.06, 0.32, 6]} />
          {flat(PALETTE.woodDark)}
        </mesh>
      ))}
      {/* deck */}
      <mesh position={[0, 0.34, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.1, 0.09, 1.5]} />
        {flat(PALETTE.wood)}
      </mesh>
      {/* body */}
      <mesh position={[0, 0.86, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.8, 0.98, 1.26]} />
        {flat('#c9b18d')}
      </mesh>
      {/* roof, two slabs */}
      <mesh position={[0, 1.53, -0.36]} rotation={[0.5, 0, 0]} castShadow>
        <boxGeometry args={[2.16, 0.07, 0.95]} />
        {flat(PALETTE.oxide)}
      </mesh>
      <mesh position={[0, 1.53, 0.36]} rotation={[-0.5, 0, 0]} castShadow>
        <boxGeometry args={[2.16, 0.07, 0.95]} />
        {flat(PALETTE.oxide)}
      </mesh>
      {/* door */}
      <mesh position={[-0.32, 0.78, 0.635]}>
        <boxGeometry args={[0.36, 0.62, 0.04]} />
        {flat(PALETTE.woodDark)}
      </mesh>
      {/* window, warm inside */}
      <mesh position={[0.45, 0.95, 0.635]}>
        <boxGeometry args={[0.4, 0.32, 0.04]} />
        {flat('#3a4a4c')}
      </mesh>
      <mesh position={[0.45, 0.95, 0.66]}>
        <planeGeometry args={[0.32, 0.24]} />
        <meshBasicMaterial color="#ffdf9e" toneMapped={false} />
      </mesh>
      {/* ramp */}
      <mesh position={[-1.18, 0.19, 0.35]} rotation={[0, 0, 0.36]} castShadow>
        <boxGeometry args={[0.8, 0.06, 0.42]} />
        {flat(PALETTE.wood)}
      </mesh>
      {/* chimney */}
      <mesh position={[0.6, 1.55, -0.1]} castShadow>
        <boxGeometry args={[0.18, 0.5, 0.18]} />
        {flat('#8d7a68')}
      </mesh>
      <pointLight position={[0, 1.05, 0.5]} intensity={3.2} distance={3.4} color="#ffd79a" decay={2} />
    </group>
  );
}

function Barbell() {
  return (
    <group position={[-1.35, 0.2, 1.35]} rotation={[0, 0.5, Math.PI / 2]}>
      <mesh castShadow>
        <cylinderGeometry args={[0.022, 0.022, 1.7, 10]} />
        {flat(PALETTE.steel, { metalness: 0.55, roughness: 0.35 })}
      </mesh>
      {[-0.62, 0.62].map((x) => (
        <group key={x} position={[0, x, 0]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.2, 0.2, 0.05, 14]} />
            {flat(PALETTE.rubber, { roughness: 0.7 })}
          </mesh>
          <mesh position={[0, 0.05, 0]} castShadow>
            <cylinderGeometry args={[0.12, 0.12, 0.03, 14]} />
            {flat(PALETTE.steel, { metalness: 0.5, roughness: 0.4 })}
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Kettlebell() {
  return (
    <group position={[1.55, 0.13, 1.5]} rotation={[0, -0.4, 0]} scale={1.25}>
      <mesh castShadow>
        <icosahedronGeometry args={[0.16, 1]} />
        {flat(PALETTE.rubber, { metalness: 0.2, roughness: 0.6 })}
      </mesh>
      <mesh position={[0, 0.18, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[0.075, 0.02, 8, 16, Math.PI]} />
        {flat('#3c4044', { metalness: 0.4, roughness: 0.5 })}
      </mesh>
    </group>
  );
}

function Bench() {
  return (
    <group position={[2.1, 0, 0.5]} rotation={[0, -0.7, 0]}>
      <mesh position={[0, 0.36, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.34, 0.07, 1.1]} />
        {flat(PALETTE.woodDark)}
      </mesh>
      {[
        [-0.12, -0.4],
        [0.12, -0.4],
        [-0.12, 0.4],
        [0.12, 0.4],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.17, z]} castShadow>
          <boxGeometry args={[0.05, 0.34, 0.05]} />
          {flat(PALETTE.wood)}
        </mesh>
      ))}
    </group>
  );
}

function Island() {
  const geometry = React.useMemo(() => {
    const g = new THREE.CylinderGeometry(3.5, 3.1, 0.34, 9, 1);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      if (y > 0) {
        pos.setY(i, y + (Math.random() - 0.5) * 0.045);
        if (!pos.getX(i) && !pos.getZ(i)) pos.setX(i, (Math.random() - 0.5) * 0.04);
      }
    }
    g.computeVertexNormals();
    return g;
  }, []);

  return (
    <group position={[0, -0.2, 0]}>
      <mesh geometry={geometry} receiveShadow castShadow>
        {flat(PALETTE.moss)}
      </mesh>
      {/* earth underside */}
      <mesh position={[0, -0.28, 0]}>
        <cylinderGeometry args={[3.08, 2.4, 0.34, 9]} />
        {flat('#7b6550')}
      </mesh>
      {/* path */}
      <mesh position={[-0.2, 0.19, 1.1]} rotation={[-Math.PI / 2, 0, 0.2]}>
        <planeGeometry args={[0.9, 2.4]} />
        {flat(PALETTE.sand, { roughness: 1 })}
      </mesh>
    </group>
  );
}

/** Drifting paper clouds are what make the low-poly scene feel hand-made. */
const Clouds = () => {
  const g = useRef<THREE.Group>(null!);
  useFrame((state, delta) => {
    if (!g.current) return;
    g.current.children.forEach((c, i) => {
      c.position.x += delta * (0.06 + i * 0.012);
      if (c.position.x > 6) c.position.x = -6;
    });
  });
  return (
    <group ref={g}>
      <Cloud position={[-4.2, 2.9, -3.4]} scale={1.1} />
      <Cloud position={[0.6, 3.5, -4.6]} scale={0.8} />
      <Cloud position={[3.8, 2.6, -2.8]} scale={1.35} />
      <Cloud position={[5.2, 3.4, -5.2]} scale={0.7} />
    </group>
  );
};

const Orbit = ({ paused }: { paused: boolean }) => {
  const group = useRef<THREE.Group>(null!);
  const drag = useRef({ active: false, x: 0, momentum: 0 });
  const { gl } = useThree();

  useEffect(() => {
    const el = gl.domElement;
    const down = (e: PointerEvent) => {
      drag.current.active = true;
      drag.current.x = e.clientX;
    };
    const move = (e: PointerEvent) => {
      if (!drag.current.active) return;
      const dx = e.clientX - drag.current.x;
      drag.current.x = e.clientX;
      group.current.rotation.y += dx * 0.008;
      drag.current.momentum = dx * 0.25;
    };
    const up = () => {
      drag.current.active = false;
    };
    el.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    return () => {
      el.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
  }, [gl]);

  useFrame((state, delta) => {
    if (paused) return;
    if (!drag.current.active) {
      group.current.rotation.y += delta * 0.16 + drag.current.momentum * delta;
      drag.current.momentum *= 0.92;
    }
    group.current.position.y = Math.sin(state.clock.elapsedTime * 0.7) * 0.05;
  });

  return (
    <group ref={group}>
      <Island />
      <Hut />
      <Conifer position={[-2.5, 0.15, -1.6]} scale={1.15} />
      <Conifer position={[-1.7, 0.15, -2.35]} scale={0.85} tone="#36544c" />
      <Conifer position={[2.6, 0.15, -1.9]} scale={1.28} />
      <Conifer position={[1.85, 0.15, 2.2]} scale={0.78} tone="#3a5a50" />
      <RoundTree position={[-2.9, 0.15, 1.4]} scale={0.95} />
      <RoundTree position={[3.0, 0.15, 0.9]} scale={0.72} />
      <Barbell />
      <Kettlebell />
      <Bench />
      <Clouds />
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
      dpr={[1, 1.7]}
      shadows
      camera={{ position: [0, 2.35, 7.4], fov: 42 }}
      gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
      fallback={<Fallback onRetry={() => undefined} />}
      onCreated={({ gl }) => {
        gl.shadowMap.type = THREE.PCFSoftShadowMap;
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
      {/* sky is a CSS gradient behind a transparent canvas */}
      <ambientLight intensity={1.05} />
      <hemisphereLight args={['#eaf1f4', '#8c7a5f', 0.7]} />
      <directionalLight
        position={[4.5, 6.5, 4]}
        intensity={2.5}
        color="#fff3dd"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-6}
        shadow-camera-right={6}
        shadow-camera-top={6}
        shadow-camera-bottom={-6}
        shadow-bias={-0.0005}
      />
      <Orbit paused={paused} />
    </Canvas>
  );
};
