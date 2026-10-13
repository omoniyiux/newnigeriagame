"use client";

// Original models built from primitives. No external assets, so nothing to license and nothing
// extra to download on a slow connection.

import { RoundedBox } from "@react-three/drei";
import { forwardRef, useMemo } from "react";
import type { Group } from "three";
import { LitMesh } from "./power";

type V3 = [number, number, number];

export function Mat({ color, emissive, emissiveIntensity = 0, rough = 0.8 }: { color: string; emissive?: string; emissiveIntensity?: number; rough?: number }) {
  return <meshStandardMaterial color={color} roughness={rough} metalness={0} emissive={emissive ?? "#000000"} emissiveIntensity={emissiveIntensity} />;
}

export function Box({ size, position, color, rotation, shadow = true }: { size: V3; position: V3; color: string; rotation?: V3; shadow?: boolean }) {
  return (
    <mesh position={position} rotation={rotation} castShadow={shadow} receiveShadow>
      <boxGeometry args={size} />
      <Mat color={color} />
    </mesh>
  );
}

export function Soft({ args, position, color, rotation, radius = 0.1 }: { args: V3; position: V3; color: string; rotation?: V3; radius?: number }) {
  return (
    <RoundedBox args={args} radius={radius} smoothness={3} position={position} rotation={rotation} castShadow receiveShadow>
      <Mat color={color} rough={0.7} />
    </RoundedBox>
  );
}

function Cyl({ r, rTop, h, position, color, segments = 14, rotation }: { r: number; rTop?: number; h: number; position: V3; color: string; segments?: number; rotation?: V3 }) {
  return (
    <mesh position={position} rotation={rotation} castShadow receiveShadow>
      <cylinderGeometry args={[rTop ?? r, r, h, segments]} />
      <Mat color={color} />
    </mesh>
  );
}

// ---------------------------------------------------------------------------
// Buildings
// ---------------------------------------------------------------------------

export function CompoundWall({ position, size, gateColor = "#2e74b5" }: { position: V3; size: [number, number]; gateColor?: string }) {
  const [w, d] = size;
  const c = "#efe2c8";
  return (
    <group position={position}>
      <Box size={[w, 1.1, 0.25]} position={[0, 0.55, -d / 2]} color={c} shadow={false} />
      <Box size={[0.25, 1.1, d]} position={[-w / 2, 0.55, 0]} color={c} shadow={false} />
      <Box size={[0.25, 1.1, d]} position={[w / 2, 0.55, 0]} color={c} shadow={false} />
      <Box size={[w / 2 - 1.8, 1.1, 0.25]} position={[-w / 4 - 0.9, 0.55, d / 2]} color={c} shadow={false} />
      <Box size={[w / 2 - 1.8, 1.1, 0.25]} position={[w / 4 + 0.9, 0.55, d / 2]} color={c} shadow={false} />
      <Box size={[3.4, 1.4, 0.12]} position={[0, 0.7, d / 2 + 0.05]} color={gateColor} />
    </group>
  );
}

export function RepairStall({ position }: { position: V3 }) {
  return (
    <group position={position}>
      <Soft args={[3.2, 0.14, 1.4]} position={[0, 1.05, 0.6]} color="#a87443" radius={0.05} />
      <Soft args={[3, 0.95, 0.1]} position={[0, 0.5, 1.25]} color="#c98b4f" radius={0.03} />
      {[-1, -0.5, 0.1, 0.6, 1.1].map((x, i) => (
        <Soft key={x} args={[0.26, 0.05, 0.48]} position={[x, 1.15, 0.5 + (i % 2) * 0.2]} color={i % 2 ? "#1f2329" : "#3a4048"} radius={0.02} />
      ))}
      <Cyl r={0.06} h={3} position={[0, 1.5, 0.2]} color="#666" />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <mesh key={i} position={[0, 3.05, 0.2]} rotation={[0, (i * Math.PI) / 4, 0]} castShadow>
          <coneGeometry args={[2.6, 0.9, 2, 1, true, 0, Math.PI / 4]} />
          <meshStandardMaterial color={i % 2 ? "#f4efe6" : "#d6453d"} side={2} roughness={0.7} />
        </mesh>
      ))}
      <LitMesh source="stall" size={[0.22, 0.22, 0.22]} position={[0, 2.5, 0.2]} color="#f4efe6" />
      <Box size={[0.1, 2.2, 0.1]} position={[-2.3, 1.1, 1.2]} color="#6b4428" />
      <Soft args={[1.7, 0.8, 0.08]} position={[-2.3, 2.3, 1.2]} color="#f4d35e" radius={0.03} />
    </group>
  );
}

export function SkillsCentre({ position }: { position: V3 }) {
  const windows: V3[] = [];
  for (const y of [1.6, 4.4]) for (const x of [-3, -1, 1, 3]) windows.push([x, y, -3.03]);
  return (
    <group position={position}>
      <Soft args={[10, 6, 6]} position={[0, 3, 0]} color="#d4e6d7" radius={0.15} />
      <Soft args={[10.4, 0.5, 6.4]} position={[0, 6.2, 0]} color="#9fb8a6" radius={0.1} />
      {windows.map((p) => (
        <LitMesh key={p.join()} source="solar" size={[1.1, 1, 0.08]} position={p} rounded />
      ))}
      <Soft args={[1.6, 2.4, 0.12]} position={[3.2, 1.2, -3.04]} color="#3b5e4b" radius={0.04} />
      {[-3, 0, 3].map((x) => (
        <Box key={x} size={[2.4, 0.08, 1.5]} position={[x, 6.9, 0.8]} rotation={[-0.45, 0, 0]} color="#22344f" />
      ))}
      <Soft args={[6, 1, 0.12]} position={[-1, 5.3, -3.12]} color="#1f5b3d" radius={0.05} />
    </group>
  );
}

export function BusStop({ position }: { position: V3 }) {
  return (
    <group position={position}>
      <Soft args={[4.4, 0.14, 1.8]} position={[0, 2.5, 0]} color="#2f6f57" radius={0.05} />
      {[-2, 2].map((x) => (
        <Box key={x} size={[0.12, 2.5, 0.12]} position={[x, 1.25, 0.7]} color="#555" />
      ))}
      <mesh position={[0, 1.4, 0.85]}>
        <boxGeometry args={[4.2, 1.6, 0.06]} />
        <meshStandardMaterial color="#9fc8de" transparent opacity={0.5} />
      </mesh>
      <Soft args={[3, 0.14, 0.5]} position={[0, 0.5, 0.4]} color="#8a5a35" radius={0.04} />
      <Box size={[0.1, 3, 0.1]} position={[-2.8, 1.5, -0.6]} color="#555" />
      <Soft args={[0.8, 0.8, 0.08]} position={[-2.8, 3.1, -0.6]} color="#f4d35e" radius={0.1} />
    </group>
  );
}

export function ShopRow({ position, colors }: { position: V3; colors: string[] }) {
  return (
    <group position={position}>
      {colors.map((c, i) => (
        <group key={i} position={[i * 3.4, 0, 0]}>
          <Soft args={[3.2, 2.6, 2.6]} position={[0, 1.3, 0]} color={c} radius={0.08} />
          <Box size={[3.4, 0.12, 1.4]} position={[0, 2.5, 1.7]} color="#8f9ea6" rotation={[0.18, 0, 0]} />
          <LitMesh source="street" size={[2.4, 1.5, 0.08]} position={[0, 1, 1.31]} color="#3b3b3b" />
        </group>
      ))}
    </group>
  );
}

// ---------------------------------------------------------------------------
// Vehicles
// ---------------------------------------------------------------------------

function Wheels({ xs, z, y = 0.38, r = 0.38 }: { xs: number[]; z: number; y?: number; r?: number }) {
  return (
    <>
      {xs.flatMap((x) =>
        [z, -z].map((zz) => (
          <mesh key={`${x}${zz}`} position={[x, y, zz]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[r, r, 0.25, 14]} />
            <Mat color="#1c1c1c" />
          </mesh>
        )),
      )}
    </>
  );
}

/** Yellow minibus with black stripes. Faces +x. */
export const Danfo = forwardRef<Group, { position?: V3 }>(function Danfo({ position }, ref) {
  return (
    <group ref={ref} position={position}>
      <Soft args={[4.6, 1.75, 1.9]} position={[0, 1.4, 0]} color="#f2c230" radius={0.2} />
      <Box size={[4.5, 0.1, 1.94]} position={[0, 1.05, 0]} color="#1b1b1b" shadow={false} />
      <Box size={[4.5, 0.1, 1.94]} position={[0, 1.75, 0]} color="#1b1b1b" shadow={false} />
      <mesh position={[-0.3, 1.97, 0]}>
        <boxGeometry args={[3.6, 0.5, 1.95]} />
        <meshStandardMaterial color="#2b3a45" roughness={0.2} metalness={0.3} />
      </mesh>
      <Wheels xs={[-1.5, 1.5]} z={0.9} />
    </group>
  );
});

export const Car = forwardRef<Group, { color: string; position?: V3 }>(function Car({ color, position }, ref) {
  return (
    <group ref={ref} position={position}>
      <Soft args={[3.2, 0.8, 1.6]} position={[0, 0.75, 0]} color={color} radius={0.22} />
      <mesh position={[-0.2, 1.38, 0]}>
        <boxGeometry args={[1.7, 0.55, 1.42]} />
        <meshStandardMaterial color="#a9cde0" roughness={0.15} metalness={0.2} />
      </mesh>
      <Soft args={[1.78, 0.1, 1.5]} position={[-0.2, 1.68, 0]} color={color} radius={0.04} />
      <Wheels xs={[-1, 1]} z={0.75} y={0.33} r={0.33} />
    </group>
  );
});

export function Keke({ position, rotation = 0 }: { position: V3; rotation?: number }) {
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <Soft args={[2, 0.75, 1.2]} position={[0, 0.75, 0]} color="#d8d23a" radius={0.18} />
      <Soft args={[2.1, 0.1, 1.3]} position={[0, 1.9, 0]} color="#2d7a3e" radius={0.04} />
      {[[-0.9, 0.55], [-0.9, -0.55], [0.9, 0]].map(([x, z]) => (
        <Box key={`${x}${z}`} size={[0.07, 0.9, 0.07]} position={[x, 1.4, z]} color="#333" />
      ))}
      <Wheels xs={[-0.7]} z={0.6} y={0.3} r={0.3} />
      <mesh position={[0.95, 0.3, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.3, 0.3, 0.2, 12]} />
        <Mat color="#1c1c1c" />
      </mesh>
    </group>
  );
}

// ---------------------------------------------------------------------------
// Nature and street furniture
// ---------------------------------------------------------------------------

export function PalmTree({ position, height = 5, lean = 0.12 }: { position: V3; height?: number; lean?: number }) {
  const fronds = useMemo(() => Array.from({ length: 8 }, (_, i) => (i / 8) * Math.PI * 2), []);
  return (
    <group position={position} rotation={[0, 0, lean]}>
      <Cyl r={0.22} rTop={0.16} h={height} position={[0, height / 2, 0]} color="#8b6b4a" segments={8} />
      {fronds.map((a) => (
        <group key={a} position={[0, height, 0]} rotation={[0, a, 0]}>
          <mesh position={[1.15, -0.28, 0]} rotation={[0, 0, -0.45]} castShadow scale={[1, 1, 0.55]}>
            <sphereGeometry args={[1.3, 10, 6, 0, Math.PI * 2, Math.PI / 2 - 0.12, 0.24]} />
            <meshStandardMaterial color="#3f9a43" side={2} roughness={0.7} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function Tree({ position, scale = 1 }: { position: V3; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      <Cyl r={0.25} h={1.8} position={[0, 0.9, 0]} color="#7a5537" segments={8} />
      {[[0, 2.6, 0, 1.4], [0.7, 2.3, 0.3, 0.9], [-0.6, 2.4, -0.2, 1]].map(([x, y, z, r], i) => (
        <mesh key={i} position={[x, y, z]} castShadow>
          <sphereGeometry args={[r, 14, 12]} />
          <Mat color={i === 0 ? "#5aa148" : "#6bb354"} rough={0.9} />
        </mesh>
      ))}
    </group>
  );
}

export function Bush({ position, scale = 1, color = "#4f9a43" }: { position: V3; scale?: number; color?: string }) {
  return (
    <group position={position} scale={scale}>
      {[[0, 0.4, 0, 0.55], [0.45, 0.32, 0.1, 0.42], [-0.4, 0.3, -0.05, 0.4]].map(([x, y, z, r], i) => (
        <mesh key={i} position={[x, y, z]} castShadow>
          <sphereGeometry args={[r, 12, 10]} />
          <Mat color={color} rough={0.9} />
        </mesh>
      ))}
    </group>
  );
}

const FLOWER_COLORS = ["#ff6b8b", "#ffd166", "#f7f7f2", "#c77dff", "#ff9f43"];

export function FlowerBed({ position, length = 3 }: { position: V3; length?: number }) {
  const flowers = useMemo(() => Array.from({ length: Math.round(length * 4) }, (_, i) => ({ x: -length / 2 + (i / 4) + ((i * 37) % 10) / 40, z: ((i * 53) % 10) / 25 - 0.2, c: FLOWER_COLORS[i % FLOWER_COLORS.length] })), [length]);
  return (
    <group position={position}>
      <Soft args={[length + 0.3, 0.2, 0.8]} position={[0, 0.1, 0]} color="#7a5537" radius={0.06} />
      {flowers.map((f, i) => (
        <group key={i} position={[f.x, 0.2, f.z]}>
          <mesh position={[0, 0.14, 0]}>
            <sphereGeometry args={[0.13, 8, 6]} />
            <Mat color="#4f9a43" />
          </mesh>
          <mesh position={[0, 0.28, 0]}>
            <sphereGeometry args={[0.08, 8, 6]} />
            <Mat color={f.c} rough={0.5} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Electricity pole with a lamp that lights the street at night when the feeder is on. */
export function StreetLamp({ position }: { position: V3 }) {
  return (
    <group position={position}>
      <Cyl r={0.12} h={6} position={[0, 3, 0]} color="#7b6a55" segments={8} />
      <Box size={[1.8, 0.12, 0.12]} position={[0, 5.6, 0]} color="#5d5143" />
      <Box size={[0.1, 0.1, 1.2]} position={[0, 5.2, 0.6]} color="#5d5143" />
      <LitMesh source="street" size={[0.5, 0.15, 0.3]} position={[0, 5.1, 1.2]} color="#d9d4c8" glow="#ffdf9a" />
    </group>
  );
}
