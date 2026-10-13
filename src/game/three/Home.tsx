"use client";

import { RoundedBox } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import type { Group, Mesh, MeshStandardMaterial, PointLight } from "three";
import { skyAt } from "../sky";
import { useRuntimeRef } from "../runtime";
import { Box, Mat } from "./models";
import { LitMesh, usePowered } from "./power";

type V3 = [number, number, number];

function Soft({ args, position, color, rotation, radius = 0.08 }: { args: V3; position: V3; color: string; rotation?: V3; radius?: number }) {
  return (
    <RoundedBox args={args} radius={radius} smoothness={3} position={position} rotation={rotation} castShadow receiveShadow>
      <meshStandardMaterial color={color} roughness={0.75} />
    </RoundedBox>
  );
}

function Fan({ position }: { position: V3 }) {
  const blades = useRef<Group>(null);
  const powered = usePowered("home");
  useFrame((_, dt) => {
    if (blades.current && powered()) blades.current.rotation.z += dt * 14;
  });
  return (
    <group position={position}>
      <mesh position={[0, 0.05, 0]}>
        <cylinderGeometry args={[0.25, 0.3, 0.1, 16]} />
        <Mat color="#e9e6df" />
      </mesh>
      <mesh position={[0, 0.7, 0]}>
        <cylinderGeometry args={[0.03, 0.03, 1.3, 8]} />
        <Mat color="#cfcac0" />
      </mesh>
      <group position={[0, 1.4, 0.08]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.32, 0.02, 6, 24]} />
          <Mat color="#d8d3c8" />
        </mesh>
        <group ref={blades}>
          {[0, 1, 2].map((i) => (
            <mesh key={i} rotation={[0, 0, (i * Math.PI * 2) / 3]} position={[0, 0, 0.02]}>
              <boxGeometry args={[0.08, 0.55, 0.01]} />
              <meshStandardMaterial color="#7ec3e6" transparent opacity={0.85} />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  );
}

function Television({ position }: { position: V3 }) {
  const screen = useRef<MeshStandardMaterial>(null);
  const powered = usePowered("home");
  useFrame(({ clock }) => {
    if (!screen.current) return;
    const on = powered();
    screen.current.emissiveIntensity = on ? 0.6 + Math.sin(clock.elapsedTime * 5) * 0.15 : 0;
  });
  return (
    <group position={position}>
      <Soft args={[1.6, 0.6, 0.5]} position={[0, 0.3, 0]} color="#6b4428" radius={0.05} />
      <Soft args={[1.4, 0.82, 0.08]} position={[0, 1.05, 0]} color="#1c1d21" radius={0.03} />
      <mesh position={[0, 1.05, 0.045]}>
        <planeGeometry args={[1.28, 0.7]} />
        <meshStandardMaterial ref={screen} color="#111318" emissive="#7fb7ff" emissiveIntensity={0} />
      </mesh>
    </group>
  );
}

function CeilingBulb({ position }: { position: V3 }) {
  const light = useRef<PointLight>(null);
  const bulb = useRef<MeshStandardMaterial>(null);
  const runtimeRef = useRuntimeRef();
  const powered = usePowered("home");
  useFrame(() => {
    const night = skyAt(runtimeRef.current.clock / 60).night;
    const on = powered() && night > 0.25;
    if (light.current) light.current.intensity = on ? 18 * night : 0;
    if (bulb.current) bulb.current.emissiveIntensity = on ? 2 : 0;
  });
  return (
    <group position={position}>
      <mesh>
        <sphereGeometry args={[0.12, 12, 10]} />
        <meshStandardMaterial ref={bulb} color="#fff7e0" emissive="#ffd27a" emissiveIntensity={0} />
      </mesh>
      <pointLight ref={light} color="#ffd9a0" intensity={0} distance={11} decay={1.6} />
    </group>
  );
}

/** Small petrol generator. Shakes and puffs smoke when running at this location. */
export function Generator({ position, at }: { position: V3; at: "home" | "stall" }) {
  const body = useRef<Group>(null);
  const puffs = useRef<(Mesh | null)[]>([]);
  const runtimeRef = useRuntimeRef();
  useFrame(({ clock }) => {
    const running = runtimeRef.current.genAt === at;
    const t = clock.elapsedTime;
    if (body.current) body.current.position.x = running ? Math.sin(t * 60) * 0.015 : 0;
    puffs.current.forEach((m, i) => {
      if (!m) return;
      const phase = (t * 0.7 + i / 4) % 1;
      m.visible = running;
      m.position.set(-0.45 - phase * 0.3, 0.6 + phase * 1.4, Math.sin(i + t) * 0.1);
      m.scale.setScalar(0.1 + phase * 0.35);
      (m.material as MeshStandardMaterial).opacity = 0.5 * (1 - phase);
    });
  });
  return (
    <group position={position}>
      <group ref={body}>
        <Soft args={[0.9, 0.55, 0.6]} position={[0, 0.38, 0]} color="#d94f2a" radius={0.06} />
        <Soft args={[0.7, 0.14, 0.45]} position={[0, 0.72, 0]} color="#2f2f2f" radius={0.04} />
        <mesh position={[-0.42, 0.45, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.06, 0.06, 0.2, 8]} />
          <Mat color="#555" />
        </mesh>
        <Box size={[1, 0.08, 0.7]} position={[0, 0.06, 0]} color="#3a3a3a" />
      </group>
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} ref={(el) => void (puffs.current[i] = el)} visible={false}>
          <sphereGeometry args={[1, 10, 8]} />
          <meshStandardMaterial color="#9a9a9a" transparent opacity={0.4} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

/**
 * The family bungalow as a cutaway: back walls full height, front and side walls cut low so the
 * camera can see inside, like a dollhouse. No roof while you live in it.
 */
export function HomeCutaway({ position }: { position: V3 }) {
  const tiles = useMemo(() => {
    const out: { x: number; z: number; dark: boolean }[] = [];
    for (let x = 0; x < 8; x++) for (let z = 0; z < 6; z++) out.push({ x: -3.5 + x, z: -2.5 + z, dark: (x + z) % 2 === 0 });
    return out;
  }, []);
  const wall = "#f3e6cc";
  const trim = "#d8c6a2";
  return (
    <group position={position}>
      {/* plinth and floor tiles */}
      <Box size={[8.6, 0.3, 6.6]} position={[0, 0.15, 0]} color="#c9b48e" />
      {tiles.map((t) => (
        <mesh key={`${t.x}${t.z}`} position={[t.x, 0.31, t.z]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[0.98, 0.98]} />
          <meshStandardMaterial color={t.dark ? "#d9cfbf" : "#efe8dc"} roughness={0.5} />
        </mesh>
      ))}
      {/* back (north) and west walls: full height */}
      <Box size={[8.6, 3, 0.25]} position={[0, 1.8, -3.2]} color={wall} />
      <Box size={[0.25, 3, 6.6]} position={[-4.2, 1.8, 0]} color={wall} />
      <Box size={[8.6, 0.12, 0.3]} position={[0, 3.3, -3.2]} color={trim} />
      <LitMesh source="home" size={[1.4, 1, 0.06]} position={[1.6, 2, -3.05]} />
      <LitMesh source="home" size={[0.06, 1, 1.4]} position={[-4.06, 2, 1]} />
      {/* front (south) and east walls: cut low */}
      <Box size={[3.1, 0.7, 0.25]} position={[-2.75, 0.65, 3.2]} color={wall} />
      <Box size={[3.1, 0.7, 0.25]} position={[2.75, 0.65, 3.2]} color={wall} />
      <Box size={[0.25, 0.7, 6.6]} position={[4.2, 0.65, 0]} color={wall} />
      {/* interior partition between bedroom and parlour */}
      <Box size={[0.18, 3, 2.6]} position={[-1.3, 1.8, -1.9]} color="#eadbbd" />

      {/* bedroom */}
      <Soft args={[1.8, 0.45, 2.4]} position={[-3.2, 0.55, -1.9]} color="#7a5235" radius={0.05} />
      <Soft args={[1.7, 0.25, 2.3]} position={[-3.2, 0.88, -1.9]} color="#f6f2ea" radius={0.1} />
      <Soft args={[1.72, 0.12, 1.4]} position={[-3.2, 1.03, -1.45]} color="#2f6db3" radius={0.06} />
      <Soft args={[0.9, 0.18, 0.5]} position={[-3.2, 1.05, -2.75]} color="#ffffff" radius={0.08} />
      <Soft args={[0.9, 1.6, 0.6]} position={[-1.95, 1.1, -2.7]} color="#8a5a35" radius={0.04} />

      {/* parlour */}
      <Soft args={[2.4, 0.5, 0.9]} position={[2.6, 0.6, 0.8]} color="#2e7d6b" radius={0.12} />
      <Soft args={[2.4, 0.8, 0.3]} position={[2.6, 1.0, 1.25]} color="#2e7d6b" radius={0.12} />
      <Soft args={[0.35, 0.65, 0.9]} position={[1.25, 0.75, 0.8]} color="#286b5c" radius={0.1} />
      <Soft args={[0.35, 0.65, 0.9]} position={[3.95, 0.75, 0.8]} color="#286b5c" radius={0.1} />
      <mesh position={[2.6, 0.32, -0.6]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[1.3, 28]} />
        <meshStandardMaterial color="#c0392b" roughness={0.9} />
      </mesh>
      <Soft args={[1, 0.08, 0.6]} position={[2.6, 0.62, -0.6]} color="#9b6a3f" radius={0.03} />
      <Television position={[2.6, 0.3, -2.7]} />
      <Fan position={[0.7, 0.3, -2.4]} />

      {/* dining corner and fridge */}
      <Soft args={[1.4, 0.08, 0.9]} position={[-2.6, 1.05, 1.4]} color="#9b6a3f" radius={0.03} />
      {[[-3.2, 1.0], [-2.0, 1.8]].map(([x, z]) => (
        <Box key={`${x}${z}`} size={[0.08, 0.72, 0.08]} position={[x, 0.66, z]} color="#7a5235" />
      ))}
      <Soft args={[0.5, 0.5, 0.5]} position={[-2.6, 0.6, 2.2]} color="#e0a526" radius={0.06} />
      <Soft args={[0.9, 2, 0.8]} position={[-3.6, 1.3, -0.1]} color="#e9eef2" radius={0.08} />

      <CeilingBulb position={[0.5, 3.1, 0]} />
    </group>
  );
}
