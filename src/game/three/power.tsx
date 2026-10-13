"use client";

import { RoundedBox } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { MeshStandardMaterial } from "three";
import { useRuntimeRef } from "../runtime";
import { skyAt } from "../sky";

type V3 = [number, number, number];

/** True when this building has electricity right now (feeder, its own generator, or solar). */
export function usePowered(source: "home" | "stall" | "street" | "solar") {
  const runtimeRef = useRuntimeRef();
  return () => {
    const r = runtimeRef.current;
    if (source === "solar") return true;
    return r.grid || (source !== "street" && r.genAt === source);
  };
}

/** A window or lamp that glows at night only when powered. */
export function LitMesh({ source, size, position, rotation, color = "#6f8fa3", glow = "#ffcf7a", rounded }: { source: "home" | "stall" | "street" | "solar"; size: V3; position: V3; rotation?: V3; color?: string; glow?: string; rounded?: boolean }) {
  const mat = useRef<MeshStandardMaterial>(null);
  const runtimeRef = useRuntimeRef();
  const powered = usePowered(source);
  useFrame(() => {
    if (!mat.current) return;
    const night = skyAt(runtimeRef.current.clock / 60).night;
    const on = powered() && night > 0.25;
    mat.current.emissiveIntensity = on ? 1.1 * night : 0;
    mat.current.color.set(on ? "#ffe2a8" : color);
  });
  const material = <meshStandardMaterial ref={mat} color={color} emissive={glow} emissiveIntensity={0} roughness={0.4} />;
  return rounded ? (
    <RoundedBox args={size} radius={0.04} position={position} rotation={rotation}>
      {material}
    </RoundedBox>
  ) : (
    <mesh position={position} rotation={rotation}>
      <boxGeometry args={size} />
      {material}
    </mesh>
  );
}
