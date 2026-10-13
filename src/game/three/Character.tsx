"use client";

// Rounded, friendly characters built from primitives: smooth shading, a face with blinking
// eyes, hair styles and patterned tops. Original work; no external assets.

import { useFrame } from "@react-three/fiber";
import { forwardRef, useMemo, useRef, type ReactNode } from "react";
import { CanvasTexture, RepeatWrapping, SRGBColorSpace, type Group, type Object3D } from "three";
import type { Look } from "@/scenarios/ikorodu-life/street";
import type { Activity } from "../pose";

function Skin({ color, rough = 0.55 }: { color: string; rough?: number }) {
  return <meshStandardMaterial color={color} roughness={rough} metalness={0} />;
}

/** A simple Ankara-style print: dots and diamonds in a second colour. Made once per pair. */
const textureCache = new Map<string, CanvasTexture>();
function useAnkara(base: string, pattern?: string) {
  return useMemo(() => {
    if (!pattern || typeof document === "undefined") return null;
    const key = `${base}|${pattern}`;
    const cached = textureCache.get(key);
    if (cached) return cached;
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const g = c.getContext("2d");
    if (!g) return null;
    g.fillStyle = base;
    g.fillRect(0, 0, 64, 64);
    g.fillStyle = pattern;
    for (const [x, y] of [[16, 16], [48, 48]]) {
      g.beginPath();
      g.arc(x, y, 7, 0, Math.PI * 2);
      g.fill();
    }
    g.strokeStyle = pattern;
    g.lineWidth = 3;
    for (const [x, y] of [[48, 16], [16, 48]]) {
      g.beginPath();
      g.moveTo(x, y - 9);
      g.lineTo(x + 9, y);
      g.lineTo(x, y + 9);
      g.lineTo(x - 9, y);
      g.closePath();
      g.stroke();
    }
    const tex = new CanvasTexture(c);
    tex.wrapS = tex.wrapT = RepeatWrapping;
    tex.repeat.set(2, 2);
    tex.colorSpace = SRGBColorSpace;
    textureCache.set(key, tex);
    return tex;
  }, [base, pattern]);
}

function Hair({ look }: { look: Look }) {
  const c = look.hairColor;
  switch (look.hair) {
    case "afro":
      return (
        <mesh position={[0, 0.1, -0.03]} castShadow>
          <sphereGeometry args={[0.31, 20, 16]} />
          <Skin color={c} rough={0.95} />
        </mesh>
      );
    case "bun":
      return (
        <group>
          <mesh position={[0, 0.03, -0.01]}>
            <sphereGeometry args={[0.255, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <Skin color={c} rough={0.9} />
          </mesh>
          <mesh position={[0, 0.28, -0.06]} castShadow>
            <sphereGeometry args={[0.11, 14, 12]} />
            <Skin color={c} rough={0.9} />
          </mesh>
        </group>
      );
    case "gele":
      return (
        <group position={[0, 0.12, -0.02]}>
          <mesh castShadow rotation={[0.25, 0, 0]}>
            <torusGeometry args={[0.24, 0.1, 10, 24]} />
            <Skin color={c} rough={0.5} />
          </mesh>
          <mesh position={[0, 0.1, -0.04]} castShadow>
            <sphereGeometry args={[0.26, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <Skin color={c} rough={0.5} />
          </mesh>
          <mesh position={[0.18, 0.22, -0.05]} rotation={[0, 0, -0.6]} castShadow>
            <coneGeometry args={[0.12, 0.3, 10]} />
            <Skin color={c} rough={0.5} />
          </mesh>
        </group>
      );
    case "cap":
      return (
        <group position={[0, 0.1, 0]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.23, 0.25, 0.2, 18]} />
            <Skin color={c} rough={0.8} />
          </mesh>
        </group>
      );
    default:
      return (
        <mesh position={[0, 0.035, -0.01]}>
          <sphereGeometry args={[0.252, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2.1]} />
          <Skin color={c} rough={0.95} />
        </mesh>
      );
  }
}

function Face() {
  return (
    <group position={[0, 0, 0.2]}>
      <group name="eyes">
        {[-0.085, 0.085].map((x) => (
          <group key={x} position={[x, 0.03, 0]}>
            <mesh scale={[1, 1.15, 0.6]}>
              <sphereGeometry args={[0.045, 12, 10]} />
              <meshStandardMaterial color="#fbfaf7" roughness={0.3} />
            </mesh>
            <mesh position={[0, -0.003, 0.024]}>
              <sphereGeometry args={[0.026, 10, 8]} />
              <meshStandardMaterial color="#1d130d" roughness={0.2} />
            </mesh>
            <mesh position={[0.008, 0.008, 0.045]}>
              <sphereGeometry args={[0.007, 6, 6]} />
              <meshBasicMaterial color="#ffffff" />
            </mesh>
          </group>
        ))}
      </group>
      {[-0.09, 0.09].map((x) => (
        <mesh key={x} position={[x, 0.1, 0.01]} rotation={[0, 0, x > 0 ? -0.15 : 0.15]}>
          <boxGeometry args={[0.075, 0.016, 0.02]} />
          <meshStandardMaterial color="#1a120d" />
        </mesh>
      ))}
      <mesh position={[0, -0.03, 0.035]}>
        <sphereGeometry args={[0.03, 10, 8]} />
        <meshStandardMaterial color="#000000" transparent opacity={0.12} />
      </mesh>
      <mesh position={[0, -0.095, 0.0]} rotation={[0, 0, Math.PI]}>
        <torusGeometry args={[0.045, 0.011, 6, 16, Math.PI]} />
        <meshStandardMaterial color="#6b2a22" roughness={0.6} />
      </mesh>
    </group>
  );
}

type PersonProps = {
  look: Look;
  position?: [number, number, number];
  rotationY?: number;
  children?: ReactNode;
  onClick?: (e: { stopPropagation: () => void }) => void;
  onPointerOver?: () => void;
  onPointerOut?: () => void;
};

/** Named groups ("legL", "legR", "armL", "armR", "torso", "head", "eyes") let `animatePerson` move them. */
export const Person = forwardRef<Group, PersonProps>(function Person({ look, position, rotationY = 0, children, onClick, onPointerOver, onPointerOut }, ref) {
  const tex = useAnkara(look.top, look.pattern);
  const width = look.build === "broad" ? 1.18 : look.build === "slim" ? 0.92 : 1;
  const h = look.height ?? 1;
  return (
    <group ref={ref} position={position} rotation={[0, rotationY, 0]} onClick={onClick} onPointerOver={onPointerOver} onPointerOut={onPointerOut}>
      <group name="body" scale={[1, h, 1]}>
        {/* legs pivot at the hip */}
        {([["legL", -0.12], ["legR", 0.12]] as const).map(([name, x]) => (
          <group key={name} name={name} position={[x, 0.86, 0]}>
            <mesh position={[0, -0.38, 0]} castShadow>
              <capsuleGeometry args={[0.105, 0.55, 6, 12]} />
              <Skin color={look.bottom} rough={0.8} />
            </mesh>
            <mesh position={[0, -0.8, 0.06]} castShadow>
              <boxGeometry args={[0.18, 0.12, 0.32]} />
              <Skin color={look.shoes} rough={0.7} />
            </mesh>
          </group>
        ))}
        <group name="torso" position={[0, 1.22, 0]}>
          <mesh scale={[width * 1.12, 1, 0.78]} castShadow>
            <capsuleGeometry args={[0.24, 0.36, 8, 16]} />
            {tex ? <meshStandardMaterial map={tex} roughness={0.7} /> : <Skin color={look.top} rough={0.7} />}
          </mesh>
          {/* arms pivot at the shoulder */}
          {([["armL", -1], ["armR", 1]] as const).map(([name, side]) => (
            <group key={name} name={name} position={[side * 0.33 * width, 0.25, 0]}>
              <mesh position={[0, -0.27, 0]} castShadow>
                <capsuleGeometry args={[0.075, 0.38, 6, 10]} />
                {tex ? <meshStandardMaterial map={tex} roughness={0.7} /> : <Skin color={look.top} rough={0.7} />}
              </mesh>
              <mesh position={[0, -0.56, 0]} castShadow>
                <sphereGeometry args={[0.075, 12, 10]} />
                <Skin color={look.skin} />
              </mesh>
            </group>
          ))}
          <mesh position={[0, 0.42, 0]}>
            <cylinderGeometry args={[0.075, 0.085, 0.16, 12]} />
            <Skin color={look.skin} />
          </mesh>
          <group name="head" position={[0, 0.66, 0]}>
            <mesh scale={[1, 1.08, 1]} castShadow>
              <sphereGeometry args={[0.24, 24, 20]} />
              <Skin color={look.skin} />
            </mesh>
            {[-1, 1].map((s) => (
              <mesh key={s} position={[s * 0.235, 0, 0]}>
                <sphereGeometry args={[0.05, 10, 8]} />
                <Skin color={look.skin} />
              </mesh>
            ))}
            <Face />
            <Hair look={look} />
          </group>
        </group>
      </group>
      {children}
    </group>
  );
});

function byName(root: Object3D, name: string) {
  return root.getObjectByName(name);
}

/** Drive a Person's limbs for an activity. `t` is seconds; `seed` desynchronises people. */
export function animatePerson(root: Object3D | null, activity: Activity, t: number, seed = 0) {
  if (!root) return;
  const body = byName(root, "body");
  const torso = byName(root, "torso");
  const head = byName(root, "head");
  const legL = byName(root, "legL");
  const legR = byName(root, "legR");
  const armL = byName(root, "armL");
  const armR = byName(root, "armR");
  const eyes = byName(root, "eyes");
  if (!body || !torso || !legL || !legR || !armL || !armR) return;

  const swing = activity === "walk" ? Math.sin(t * 9) * 0.55 : 0;
  body.position.y = activity === "walk" ? Math.abs(Math.sin(t * 9)) * 0.05 : 0;
  body.position.y += activity === "sit" || activity === "fan" ? -0.42 : 0;
  body.rotation.x = activity === "sleep" ? -Math.PI / 2 : 0;
  body.position.y += activity === "sleep" ? 0.55 : 0;
  body.position.z = activity === "sleep" ? -0.9 : 0;

  const seated = activity === "sit" || activity === "fan";
  legL.rotation.x = seated ? -1.45 : swing;
  legR.rotation.x = seated ? -1.45 : -swing;
  torso.scale.y = 1 + Math.sin(t * 2 + seed) * 0.012; // breathing

  if (activity === "work") {
    armL.rotation.x = -1.0 + Math.sin(t * 7 + seed) * 0.12;
    armR.rotation.x = -1.0 + Math.cos(t * 6 + seed) * 0.12;
    armL.rotation.z = armR.rotation.z = 0;
  } else if (activity === "fan") {
    armR.rotation.x = -2.4 + Math.sin(t * 10) * 0.25;
    armR.rotation.z = 0.3;
    armL.rotation.x = -0.3;
    armL.rotation.z = 0;
  } else if (activity === "sleep") {
    armL.rotation.x = armR.rotation.x = 0;
    armL.rotation.z = armR.rotation.z = 0;
  } else {
    armL.rotation.x = -swing * 0.8 + (seated ? -0.5 : 0);
    armR.rotation.x = swing * 0.8 + (seated ? -0.5 : 0);
    armL.rotation.z = 0.06 + Math.sin(t * 1.3 + seed) * 0.02;
    armR.rotation.z = -0.06 - Math.sin(t * 1.3 + seed) * 0.02;
  }
  if (head) head.rotation.y = activity === "idle" ? Math.sin(t * 0.6 + seed) * 0.35 : 0;

  // Blink for about 120 ms every few seconds; eyes stay shut while asleep.
  if (eyes) {
    const cycle = (t + seed * 1.7) % 3.6;
    eyes.scale.y = activity === "sleep" ? 0.08 : cycle < 0.12 ? 0.1 : 1;
  }
}

/** A Person that animates itself from an activity getter (read every frame). */
export function AnimatedPerson({ getActivity, seed = 0, ...props }: PersonProps & { getActivity: () => Activity; seed?: number }) {
  const ref = useRef<Group>(null);
  useFrame(({ clock }) => animatePerson(ref.current, getActivity(), clock.elapsedTime, seed));
  return <Person ref={ref} {...props} />;
}
