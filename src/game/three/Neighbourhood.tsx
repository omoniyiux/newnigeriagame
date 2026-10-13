"use client";

import { Html } from "@react-three/drei";
import { useMemo } from "react";
import { mulberry32 } from "@/domain/shared/random";
import { Box, Soft } from "./models";
import { LitMesh } from "./power";

type V3 = [number, number, number];
type Rect = [minX: number, minZ: number, maxX: number, maxZ: number];

/** Areas kept clear: the road, the side street, and every place you use. */
const KEEP_CLEAR: Rect[] = [
  [-120, -5.2, 120, 5.2], // main road and pavements
  [-7, -32, -1, -4], // side street
  [-28, -19.5, -11.5, -5.5], // home compound
  [4, -16, 15.5, -7], // Bayo's stall
  [15, -11, 31, -5.5], // shop row with your tailoring shop
  [-25, 9, -11, 18.5], // skills centre
  [16, 4.5, 26.5, 10], // bus stop and Chidi
  [-31.5, 6, -22, 10.5], // shop row
  [0.5, 8, 10.5, 12], // shop row
  [-16, 7, -11, 12], // Mrs Adaeze
];

const LANDMARK_CLEAR: Rect[] = [
  [-40, -32, -30, -22], // church
  [28, -32, 40, -20], // mosque
  [30, 13, 42, 24], // market
  [-12, 18, -2, 26], // buka
];

const inside = ([x0, z0, x1, z1]: Rect, x: number, z: number, pad: number) => x > x0 - pad && x < x1 + pad && z > z0 - pad && z < z1 + pad;

const WALLS = ["#efe2c8", "#f3d9b1", "#dfe9e0", "#f2e6d9", "#e9d4c4", "#d9e4ef", "#f6e7b0", "#e8d0d6"];
const ROOFS = ["#8f9ea6", "#9aa7ae", "#7d8a91", "#b4553a", "#6f7b82"];

type Lot = { x: number; z: number; rot: number; kind: "bungalow" | "storey" | "longblock"; wall: string; roof: string; scale: number };

/** Deterministic layout: the same street every time you play. */
function useLots(): Lot[] {
  return useMemo(() => {
    const rand = mulberry32(20261009);
    const lots: Lot[] = [];
    for (let x = -66; x <= 66; x += 7.5) {
      for (let z = -44; z <= 40; z += 8) {
        const jx = x + (rand() - 0.5) * 2;
        const jz = z + (rand() - 0.5) * 2;
        if ([...KEEP_CLEAR, ...LANDMARK_CLEAR].some((r) => inside(r, jx, jz, 3.2))) continue;
        if (rand() < 0.12) continue; // the odd empty plot, garden or kiosk
        const r = rand();
        lots.push({
          x: jx,
          z: jz,
          rot: (Math.round(rand() * 3) * Math.PI) / 2,
          kind: r < 0.55 ? "bungalow" : r < 0.88 ? "storey" : "longblock",
          wall: WALLS[Math.floor(rand() * WALLS.length)],
          roof: ROOFS[Math.floor(rand() * ROOFS.length)],
          scale: 0.85 + rand() * 0.3,
        });
      }
    }
    return lots;
  }, []);
}

function Bungalow({ lot }: { lot: Lot }) {
  return (
    <group position={[lot.x, 0, lot.z]} rotation={[0, lot.rot, 0]} scale={lot.scale}>
      <Box size={[5.6, 2.6, 4.4]} position={[0, 1.3, 0]} color={lot.wall} shadow={false} />
      <mesh position={[0, 3.25, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[4.2, 1.4, 4]} />
        <meshStandardMaterial color={lot.roof} roughness={0.7} />
      </mesh>
      <Box size={[1, 1.9, 0.08]} position={[0, 0.95, 2.22]} color="#5b3a22" shadow={false} />
      <LitMesh source="street" size={[0.9, 0.8, 0.06]} position={[-1.7, 1.6, 2.22]} />
      <LitMesh source="street" size={[0.9, 0.8, 0.06]} position={[1.7, 1.6, 2.22]} />
      <Box size={[7.2, 0.9, 0.18]} position={[0, 0.45, 3.4]} color="#e3d5b8" shadow={false} />
    </group>
  );
}

function Storey({ lot }: { lot: Lot }) {
  return (
    <group position={[lot.x, 0, lot.z]} rotation={[0, lot.rot, 0]} scale={lot.scale}>
      <Soft args={[5.2, 5.4, 4.6]} position={[0, 2.7, 0]} color={lot.wall} radius={0.08} />
      <Box size={[5.5, 0.3, 4.9]} position={[0, 5.5, 0]} color="#c9bda5" shadow={false} />
      <Box size={[5.4, 0.12, 1.2]} position={[0, 2.7, 2.8]} color="#bfb29a" shadow={false} />
      {[-1.5, 1.5].flatMap((x) => [1.4, 4.1].map((y) => <LitMesh key={`${x}${y}`} source="street" size={[1, 0.9, 0.06]} position={[x, y, 2.32]} />))}
      <mesh position={[1.6, 6.3, -1.2]}>
        <cylinderGeometry args={[0.6, 0.6, 1.1, 12]} />
        <meshStandardMaterial color="#23252a" roughness={0.6} />
      </mesh>
    </group>
  );
}

/** "Face-me-I-face-you": a long block of single rooms off a shared corridor, common in Lagos. */
function LongBlock({ lot }: { lot: Lot }) {
  return (
    <group position={[lot.x, 0, lot.z]} rotation={[0, lot.rot, 0]} scale={lot.scale}>
      <Box size={[6.8, 2.5, 4]} position={[0, 1.25, 0]} color={lot.wall} shadow={false} />
      <Box size={[7.2, 0.15, 4.4]} position={[0, 2.6, 0]} color={lot.roof} shadow={false} />
      {[-2.4, -0.8, 0.8, 2.4].map((x) => (
        <LitMesh key={x} source="street" size={[0.7, 0.7, 0.06]} position={[x, 1.5, 2.02]} />
      ))}
      <Box size={[1, 2, 0.08]} position={[0, 1, -2.02]} color="#4a3324" shadow={false} />
    </group>
  );
}

function Landmark({ position, label, children }: { position: V3; label: string; children: React.ReactNode }) {
  return (
    <group position={position}>
      {children}
      <Html position={[0, 9, 0]} center zIndexRange={[10, 0]}>
        <span className="place-tag">{label}</span>
      </Html>
    </group>
  );
}

function Church() {
  return (
    <>
      <Soft args={[7, 5, 10]} position={[0, 2.5, 0]} color="#f4efe4" radius={0.1} />
      <mesh position={[0, 6, 0]} rotation={[0, 0, 0]}>
        <boxGeometry args={[7.4, 0.3, 10.4]} />
        <meshStandardMaterial color="#7a3b2e" />
      </mesh>
      <Soft args={[2.2, 8, 2.2]} position={[0, 4, 5.4]} color="#f4efe4" radius={0.06} />
      <Box size={[0.25, 1.8, 0.25]} position={[0, 8.9, 5.4]} color="#d9b04a" />
      <Box size={[1.1, 0.25, 0.25]} position={[0, 9.3, 5.4]} color="#d9b04a" />
      <LitMesh source="street" size={[1, 2.2, 0.06]} position={[-2.2, 2.6, 5.03]} glow="#ffd27a" />
      <LitMesh source="street" size={[1, 2.2, 0.06]} position={[2.2, 2.6, 5.03]} glow="#ffd27a" />
    </>
  );
}

function Mosque() {
  return (
    <>
      <Soft args={[9, 4.5, 9]} position={[0, 2.25, 0]} color="#f1f4ee" radius={0.1} />
      <mesh position={[0, 5.2, 0]}>
        <sphereGeometry args={[3, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#2e8b57" roughness={0.4} />
      </mesh>
      <mesh position={[5, 5, 4]}>
        <cylinderGeometry args={[0.6, 0.7, 10, 12]} />
        <meshStandardMaterial color="#f1f4ee" />
      </mesh>
      <mesh position={[5, 10.6, 4]}>
        <coneGeometry args={[0.8, 1.6, 12]} />
        <meshStandardMaterial color="#2e8b57" />
      </mesh>
      <LitMesh source="street" size={[2, 2.6, 0.06]} position={[0, 1.3, 4.53]} glow="#ffd27a" />
    </>
  );
}

const STALL_COLORS = ["#e74c3c", "#f39c12", "#2980b9", "#16a085", "#8e44ad", "#d35400"];

function Market() {
  return (
    <>
      {Array.from({ length: 9 }, (_, i) => {
        const x = (i % 3) * 3.6 - 3.6;
        const z = Math.floor(i / 3) * 3.6 - 3.6;
        return (
          <group key={i} position={[x, 0, z]}>
            <Box size={[2.6, 0.9, 1.6]} position={[0, 0.45, 0]} color="#a87443" shadow={false} />
            <Box size={[3, 0.1, 2.2]} position={[0, 2.2, 0]} color={STALL_COLORS[i % STALL_COLORS.length]} rotation={[0.12, 0, 0]} shadow={false} />
            {[-1.3, 1.3].map((px) => (
              <Box key={px} size={[0.08, 2.2, 0.08]} position={[px, 1.1, 0.9]} color="#555" shadow={false} />
            ))}
            {[-0.7, 0, 0.7].map((px, k) => (
              <mesh key={px} position={[px, 1.05, 0]}>
                <sphereGeometry args={[0.28, 8, 6]} />
                <meshStandardMaterial color={["#e74c3c", "#f1c40f", "#27ae60"][k]} />
              </mesh>
            ))}
          </group>
        );
      })}
    </>
  );
}

function Buka() {
  return (
    <>
      <Box size={[6, 2.6, 4]} position={[0, 1.3, 0]} color="#f6e7b0" />
      <Box size={[7, 0.12, 2.4]} position={[0, 2.6, 2.6]} color="#c0392b" rotation={[0.15, 0, 0]} />
      {[-2, 0, 2].map((x) => (
        <group key={x} position={[x, 0, 3.6]}>
          <Box size={[1.4, 0.08, 0.9]} position={[0, 0.8, 0]} color="#8a5a35" shadow={false} />
          <Box size={[0.08, 0.8, 0.08]} position={[0, 0.4, 0]} color="#5b3a22" shadow={false} />
        </group>
      ))}
      <LitMesh source="street" size={[3, 1.2, 0.06]} position={[0, 1.4, 2.03]} glow="#ffcf7a" />
    </>
  );
}

/** Fills Ireti Close with homes and the places a Lagos neighbourhood has. Static decoration. */
export function Neighbourhood() {
  const lots = useLots();
  return (
    <group>
      {/* the land beyond the play area, so the street does not end at the edge of the world */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
        <planeGeometry args={[400, 300]} />
        <meshStandardMaterial color="#7fa85a" roughness={1} />
      </mesh>
      {lots.map((lot, i) => (lot.kind === "bungalow" ? <Bungalow key={i} lot={lot} /> : lot.kind === "storey" ? <Storey key={i} lot={lot} /> : <LongBlock key={i} lot={lot} />))}
      <Landmark position={[-35, 0, -27]} label="⛪ Church">
        <Church />
      </Landmark>
      <Landmark position={[34, 0, -26]} label="🕌 Central Mosque">
        <Mosque />
      </Landmark>
      <Landmark position={[36, 0, 18.5]} label="🛒 Ireti Market">
        <Market />
      </Landmark>
      <Landmark position={[-7, 0, 22]} label="🍲 Mama Put Buka">
        <Buka />
      </Landmark>
    </group>
  );
}
