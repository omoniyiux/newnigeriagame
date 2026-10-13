"use client";

import { Html, OrbitControls, Sky, SoftShadows, Stars } from "@react-three/drei";
import { Canvas, useFrame, type ThreeEvent } from "@react-three/fiber";
import { memo, useEffect, useMemo, useRef, useState, type ComponentRef, type RefObject } from "react";
import { Vector3, type DirectionalLight, type Group, type HemisphereLight, type Mesh } from "three";
import { WORLD, type Npc, type Vec2 } from "@/scenarios/ikorodu-life/street";
import { BUS_PARKED, LANES, ROAM_RATE } from "../pose";
import { RuntimeContext, useRuntimeRef, type Interaction, type Runtime } from "../runtime";
import { skyAt } from "../sky";
import { AnimatedPerson, animatePerson, Person } from "./Character";
import { Generator, HomeCutaway } from "./Home";
import { Neighbourhood } from "./Neighbourhood";
import { Box, Bush, BusStop, Car, CompoundWall, Danfo, FlowerBed, Keke, PalmTree, RepairStall, ShopRow, SkillsCentre, StreetLamp, Tree } from "./models";

export type SpotId = "bed" | "generator" | "sofa" | "shop" | "busStop" | "church" | "mosque" | "buka";
export type StopReason = "bedtime" | "home_cut";

export type WorldProps = {
  runtimeRef: RefObject<Runtime>;
  /** Off while the map is showing, so the hidden street does not keep rendering. */
  active: boolean;
  /**
   * "frozen": the morning waits for you. "roam": your evening, the clock runs. "work": you are
   * working on your street; the clock moves as you finish tasks.
   */
  mode: "frozen" | "roam" | "work";
  frozenClock: number;
  /** Where you stand while working on your street. */
  workSpot: Vec2 | null;
  /** Is the street feeder on, and where is a generator running? */
  grid: boolean;
  genAt: "home" | "stall" | null;
  /** When tonight's power cut hits (announced once) and when you must go to bed. */
  homeCutAt: number | null;
  /** The evening clock never runs earlier than this (when you got home). */
  roamFrom: number;
  bedtimeAt: number;
  hasBusLane: boolean;
  talkable: boolean;
  spots: SpotId[];
  reducedMotion: boolean;
  softShadows: boolean;
  onArrive: (what: Interaction) => void;
  onStop: (reason: StopReason) => void;
};

const WALK_SPEED = 7.5;

/** Hotspots in and around the house: where you click, and where you stand to use them. */
const SPOTS: Record<SpotId, { label: string; hit: [number, number, number]; size: [number, number, number]; stand: Vec2 }> = {
  bed: { label: "🛏️ Bed", hit: [-23.2, 0.9, -15.9], size: [1.9, 1, 2.5], stand: [-21.6, -15.6] },
  sofa: { label: "📺 Sofa and TV", hit: [-17.4, 0.9, -13.2], size: [2.6, 1.2, 1.2], stand: [-17.4, -14.2] },
  shop: { label: "✂️ Your shop", hit: [WORLD.places.shop.position[0], 1.3, WORLD.places.shop.position[1]], size: [3.2, 2.6, 2.6], stand: WORLD.places.shop.workSpot },
  busStop: { label: "🚌 Bus stop", hit: [WORLD.places.market.stop[0], 1.4, WORLD.places.market.stop[1]], size: [4.4, 2.8, 1.8], stand: [WORLD.places.market.boardSpot[0] + 1.5, WORLD.places.market.boardSpot[1] + 1.2] },
  church: { label: "⛪ Go to church", hit: [-35, 2.5, -27], size: [7.4, 5, 10.4], stand: [-35, -19.8] },
  mosque: { label: "🕌 Go to the mosque", hit: [34, 2.25, -26], size: [9, 4.5, 9], stand: [34, -19.8] },
  buka: { label: "🍲 Eat at the buka", hit: [-7, 1.3, 22], size: [6, 2.6, 4], stand: [-7, 27.2] },
  generator: { label: "⛽ Generator", hit: [WORLD.places.home.generator[0], 0.5, WORLD.places.home.generator[1]], size: [1.2, 1.2, 1], stand: [WORLD.places.home.generator[0] - 1.2, WORLD.places.home.generator[1] + 0.9] },
};

/** Memoised so HUD updates (several a second) do not re-render the whole scene. */
export const World = memo(function World(props: WorldProps) {
  return (
    <Canvas
      frameloop={props.active ? "always" : "never"}
      shadows
      dpr={[1, 1.4]}
      camera={{ fov: 32, position: [WORLD.player.start[0] + 20, 24, WORLD.player.start[1] + 27], near: 1, far: 6000 }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      aria-label="3D view of Ireti Close"
    >
      <RuntimeContext.Provider value={props.runtimeRef}>
        <Scene {...props} />
      </RuntimeContext.Provider>
    </Canvas>
  );
});

function Scene(props: WorldProps) {
  const { runtimeRef, mode, frozenClock, workSpot, grid, genAt, homeCutAt, roamFrom, bedtimeAt, hasBusLane, talkable, spots, reducedMotion, softShadows, onArrive, onStop } = props;
  const [marker, setMarker] = useState<{ x: number; z: number } | null>(null);
  const canMove = mode !== "work";

  const moveTo = (x: number, z: number, pending: Interaction | null) => {
    const b = WORLD.bounds;
    const target = { x: Math.min(b.maxX, Math.max(b.minX, x)), z: Math.min(b.maxZ, Math.max(b.minZ, z)) };
    runtimeRef.current.target = target;
    runtimeRef.current.pending = pending;
    setMarker(target);
  };

  const onGroundClick = (e: ThreeEvent<MouseEvent>) => {
    if (!canMove || e.delta > 8) return; // ignore camera drags
    e.stopPropagation();
    moveTo(e.point.x, e.point.z, null);
  };

  return (
    <>
      {softShadows && <SoftShadows size={18} samples={10} focus={0.6} />}
      <Lighting />
      <CameraRig reducedMotion={reducedMotion} />
      <Driver mode={mode} frozenClock={frozenClock} workSpot={workSpot} grid={grid} genAt={genAt} homeCutAt={homeCutAt} roamFrom={roamFrom} bedtimeAt={bedtimeAt} hasBusLane={hasBusLane} onStop={onStop} />

      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow onClick={onGroundClick}>
        <planeGeometry args={[220, 180]} />
        <meshStandardMaterial color="#8cc063" roughness={0.95} />
      </mesh>
      <Road hasBusLane={hasBusLane} />
      <Scenery />

      {WORLD.npcs.map((npc, i) => (
        <NpcFigure key={npc.id} npc={npc} seed={i * 1.3} interactive={talkable && canMove} onTalk={() => canMove && moveTo(npc.talkSpot[0], npc.talkSpot[1], { kind: "npc", id: npc.id })} />
      ))}
      {(Object.keys(SPOTS) as SpotId[]).map((id) => (
        <Hotspot key={id} id={id} active={canMove && spots.includes(id)} onUse={() => moveTo(SPOTS[id].stand[0], SPOTS[id].stand[1], { kind: "spot", id })} />
      ))}

      <Player canMove={canMove} onArrive={onArrive} onArriveAnywhere={() => setMarker(null)} />
      <RideBus />
      <Traffic hasBusLane={hasBusLane} />
      {marker && canMove && <TargetMarker x={marker.x} z={marker.z} />}
    </>
  );
}

// ---------------------------------------------------------------------------
// Time, light and camera
// ---------------------------------------------------------------------------

type SkyUniforms = { material?: { uniforms?: { sunPosition?: { value: { set: (x: number, y: number, z: number) => void } } } } };

function Lighting() {
  const runtimeRef = useRuntimeRef();
  const sun = useRef<DirectionalLight>(null);
  const hemi = useRef<HemisphereLight>(null);
  const sky = useRef<ComponentRef<typeof Sky>>(null);
  const stars = useRef<Group>(null);

  useFrame(() => {
    const r = runtimeRef.current;
    const s = skyAt(r.clock / 60);
    if (sun.current) {
      sun.current.color.set(s.sun);
      sun.current.intensity = s.sunIntensity;
      sun.current.position.set(r.player.x + s.lightOffset[0], s.lightOffset[1], r.player.z + s.lightOffset[2]);
      sun.current.target.position.set(r.player.x, 0, r.player.z);
      sun.current.target.updateMatrixWorld();
    }
    if (hemi.current) {
      hemi.current.color.set(s.ambient);
      hemi.current.intensity = s.ambientIntensity;
    }
    (sky.current as unknown as SkyUniforms | null)?.material?.uniforms?.sunPosition?.value.set(...s.skyDirection);
    if (stars.current) stars.current.visible = s.night > 0.6;
  });

  return (
    <>
      <Sky ref={sky} distance={4500} turbidity={5} rayleigh={1.2} mieCoefficient={0.004} mieDirectionalG={0.85} />
      <group ref={stars}>
        <Stars radius={180} depth={40} count={1800} factor={4} fade speed={0.4} />
      </group>
      <hemisphereLight ref={hemi} args={["#f2f6ff", "#7aa35a", 1]} />
      <directionalLight
        ref={sun}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-40}
        shadow-camera-right={40}
        shadow-camera-top={40}
        shadow-camera-bottom={-40}
        shadow-camera-far={160}
        shadow-bias={-0.0004}
      />
    </>
  );
}

/** Orbit camera that glides after your character. Drag to rotate, scroll or pinch to zoom. */
function CameraRig({ reducedMotion }: { reducedMotion: boolean }) {
  const runtimeRef = useRuntimeRef();
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  useFrame(({ camera }, dt) => {
    const r = runtimeRef.current;
    const c = controls.current;
    if (!c) return;
    const k = reducedMotion ? 1 : 1 - Math.exp(-dt * 3);
    const focus = r.player.visible ? r.player : r.bus.visible ? r.bus : r.player;
    const dx = (focus.x - c.target.x) * k;
    const dz = (focus.z - c.target.z) * k;
    c.target.x += dx;
    c.target.z += dz;
    camera.position.x += dx;
    camera.position.z += dz;
    c.update();
  });
  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enablePan={false}
      enableDamping={!reducedMotion}
      minDistance={9}
      maxDistance={70}
      minPolarAngle={0.4}
      maxPolarAngle={1.2}
      target={[WORLD.player.start[0], 0, WORLD.player.start[1]]}
    />
  );
}

/** Runs the clock and the street's power. The rules live in the engine; this only shows them. */
function Driver({ mode, frozenClock, workSpot, grid, genAt, homeCutAt, roamFrom, bedtimeAt, hasBusLane, onStop }: Pick<WorldProps, "mode" | "frozenClock" | "workSpot" | "grid" | "genAt" | "homeCutAt" | "roamFrom" | "bedtimeAt" | "hasBusLane" | "onStop">) {
  const runtimeRef = useRuntimeRef();
  useFrame((_, dt) => {
    const r = runtimeRef.current;
    Object.assign(r.bus, { x: BUS_PARKED[0], z: hasBusLane ? LANES.eastBus : BUS_PARKED[1], visible: true, heading: 0 });
    r.grid = grid;
    r.genAt = genAt;
    if (mode === "frozen") {
      r.clock = frozenClock;
      r.bubble = null;
      return;
    }
    if (mode === "work") {
      if (workSpot) {
        const working = grid || genAt === "stall";
        Object.assign(r.player, { x: workSpot[0], z: workSpot[1], visible: true, activity: working ? "work" : "sit", heading: Math.PI });
        r.bubble = working ? "🔧" : "🕯️";
      }
      return;
    }
    // roam: your evening; the clock runs until bedtime
    if (r.clock < roamFrom) r.clock = roamFrom;
    if (!r.stopped && !r.paused) {
      const prev = r.clock;
      let next = prev + Math.min(dt, 0.25) * ROAM_RATE * r.speed;
      if (homeCutAt !== null && !r.homeCutAnnounced && next >= homeCutAt) {
        r.homeCutAnnounced = true;
        onStop("home_cut");
      }
      if (next >= bedtimeAt) {
        next = bedtimeAt;
        r.stopped = "bedtime";
        onStop("bedtime");
      }
      r.clock = next;
    }
    r.bubble = !grid && genAt !== "home" ? "🥵" : null;
    r.caption = !grid ? (genAt === "home" ? "The generator is running at home" : "NEPA has taken light") : "Evening at home";
  });
  return null;
}

// ---------------------------------------------------------------------------
// You
// ---------------------------------------------------------------------------

/** Keys currently held, for WASD and arrow-key movement. Ignores typing in form fields. */
function useHeldKeys() {
  const keys = useRef(new Set<string>());
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA")) return;
      const k = e.key.toLowerCase();
      if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) {
        keys.current.add(k);
        if (k.startsWith("arrow")) e.preventDefault();
      }
    };
    const up = (e: KeyboardEvent) => keys.current.delete(e.key.toLowerCase());
    const clear = () => keys.current.clear();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", clear);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", clear);
    };
  }, []);
  return keys;
}

/** The house floor is raised; people inside stand on it. */
function floorAt(x: number, z: number) {
  const [hx, hz] = WORLD.places.home.position;
  return Math.abs(x - hx) < 4.2 && Math.abs(z - hz) < 3.2 ? 0.3 : 0;
}

function Player({ canMove, onArrive, onArriveAnywhere }: { canMove: boolean; onArrive: (what: Interaction) => void; onArriveAnywhere: () => void }) {
  const runtimeRef = useRuntimeRef();
  const ref = useRef<Group>(null);
  const ring = useRef<Mesh>(null);
  const keys = useHeldKeys();
  const forward = useMemo(() => new Vector3(), []);

  useFrame(({ clock, camera, controls }, dt) => {
    const r = runtimeRef.current;
    const p = r.player;
    const step = WALK_SPEED * Math.min(dt, 0.25);
    if (canMove) {
      // Keyboard: move relative to where the camera is looking.
      const k = keys.current;
      const ix = (k.has("d") || k.has("arrowright") ? 1 : 0) - (k.has("a") || k.has("arrowleft") ? 1 : 0);
      const iz = (k.has("s") || k.has("arrowdown") ? 1 : 0) - (k.has("w") || k.has("arrowup") ? 1 : 0);
      if (ix !== 0 || iz !== 0) {
        const target = (controls as unknown as { target?: Vector3 } | null)?.target;
        forward.set((target?.x ?? p.x) - camera.position.x, 0, (target?.z ?? p.z) - camera.position.z).normalize();
        const rightX = -forward.z;
        const rightZ = forward.x;
        let mx = forward.x * -iz + rightX * ix;
        let mz = forward.z * -iz + rightZ * ix;
        const len = Math.hypot(mx, mz) || 1;
        mx /= len;
        mz /= len;
        const b = WORLD.bounds;
        p.x = Math.min(b.maxX, Math.max(b.minX, p.x + mx * step));
        p.z = Math.min(b.maxZ, Math.max(b.minZ, p.z + mz * step));
        p.heading = Math.atan2(mx, mz);
        p.activity = "walk";
        p.visible = true;
        r.target = null;
        r.pending = null;
      } else if (r.target) {
        const dx = r.target.x - p.x;
        const dz = r.target.z - p.z;
        const dist = Math.hypot(dx, dz);
        if (dist <= step) {
          p.x = r.target.x;
          p.z = r.target.z;
          p.activity = "idle";
          r.target = null;
          onArriveAnywhere();
          const what = r.pending;
          r.pending = null;
          if (what?.kind === "npc") {
            const npc = WORLD.npcs.find((n) => n.id === what.id);
            if (npc) p.heading = Math.atan2(npc.position[0] - p.x, npc.position[1] - p.z);
          }
          if (what) onArrive(what);
        } else {
          p.x += (dx / dist) * step;
          p.z += (dz / dist) * step;
          p.heading = Math.atan2(dx, dz);
          p.activity = "walk";
          p.visible = true;
        }
      } else if (p.activity === "walk" || p.activity === "work") {
        p.activity = "idle";
      }
    }
    const g = ref.current;
    if (!g) return;
    g.visible = p.visible;
    g.position.set(p.x, floorAt(p.x, p.z), p.z);
    let diff = p.heading - g.rotation.y;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    g.rotation.y += diff * Math.min(1, dt * 10);
    animatePerson(g, p.activity, clock.elapsedTime, 0.7);
    if (ring.current) {
      ring.current.visible = p.activity !== "sleep";
      ring.current.rotation.z += dt * 1.5;
    }
  });

  return (
    <Person ref={ref} look={WORLD.player.look} position={[WORLD.player.start[0], 0, WORLD.player.start[1]]}>
      <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
        <ringGeometry args={[0.55, 0.72, 6]} />
        <meshBasicMaterial color="#46e39a" transparent opacity={0.9} />
      </mesh>
      <ThoughtBubble />
    </Person>
  );
}

function ThoughtBubble() {
  const runtimeRef = useRuntimeRef();
  const [icon, setIcon] = useState<string | null>(null);
  const last = useRef<string | null>(null);
  useFrame(() => {
    const b = runtimeRef.current.bubble;
    if (b !== last.current) {
      last.current = b;
      setIcon(b);
    }
  });
  return (
    <Html position={[0, 2.9, 0]} center zIndexRange={[30, 0]}>
      <span className="thought" hidden={!icon} aria-hidden>
        {icon}
      </span>
    </Html>
  );
}

// ---------------------------------------------------------------------------
// Other people and things you can use
// ---------------------------------------------------------------------------

function NpcFigure({ npc, seed, interactive, onTalk }: { npc: Npc; seed: number; interactive: boolean; onTalk: () => void }) {
  const [hover, setHover] = useState(false);
  return (
    <AnimatedPerson
      look={npc.look}
      seed={seed}
      getActivity={() => (npc.id === "bayo" ? "work" : "idle")}
      position={[npc.position[0], 0, npc.position[1]]}
      rotationY={npc.facing}
      onClick={(e) => {
        e.stopPropagation();
        onTalk();
      }}
      onPointerOver={() => {
        setHover(true);
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        setHover(false);
        document.body.style.cursor = "";
      }}
    >
      {/* Always mounted (drei Html dislikes mount/unmount churn). */}
      <Html position={[0, 2.95, 0]} center zIndexRange={[20, 0]}>
        <button type="button" className={`npc-tag${hover ? " hover" : ""}${interactive ? "" : " quiet"}`} onClick={onTalk}>
          {interactive && <span className="npc-offer" aria-hidden>!</span>}
          <span>{npc.name}</span>
        </button>
      </Html>
    </AnimatedPerson>
  );
}

function Hotspot({ id, active, onUse }: { id: SpotId; active: boolean; onUse: () => void }) {
  const spot = SPOTS[id];
  return (
    <group>
      <mesh
        position={spot.hit}
        onClick={(e) => {
          if (!active) return;
          e.stopPropagation();
          onUse();
        }}
        onPointerOver={() => {
          if (active) document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          document.body.style.cursor = "";
        }}
      >
        <boxGeometry args={spot.size} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      <Html position={[spot.hit[0], spot.hit[1] + 1.4, spot.hit[2]]} center zIndexRange={[18, 0]}>
        <button type="button" className="spot-tag" onClick={onUse} hidden={!active}>
          {spot.label}
        </button>
      </Html>
    </group>
  );
}

function TargetMarker({ x, z }: { x: number; z: number }) {
  const ref = useRef<Mesh>(null);
  useFrame(({ clock }) => ref.current?.scale.setScalar(0.8 + ((clock.elapsedTime * 1.5) % 1) * 0.6));
  return (
    <mesh ref={ref} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.05, z]}>
      <ringGeometry args={[0.4, 0.55, 24]} />
      <meshBasicMaterial color="#ffffff" transparent opacity={0.85} />
    </mesh>
  );
}

// ---------------------------------------------------------------------------
// Road, traffic and the bus you ride
// ---------------------------------------------------------------------------

function Road({ hasBusLane }: { hasBusLane: boolean }) {
  const dashes = useMemo(() => Array.from({ length: 40 }, (_, i) => -98 + i * 5), []);
  return (
    <group>
      <Box size={[220, 0.04, 6.4]} position={[0, 0.02, 0]} color="#55575d" shadow={false} />
      <Box size={[220, 0.2, 1.2]} position={[0, 0.1, 3.8]} color="#d6d0c4" shadow={false} />
      <Box size={[220, 0.2, 1.2]} position={[0, 0.1, -3.8]} color="#d6d0c4" shadow={false} />
      {dashes.map((x) => (
        <Box key={x} size={[2.2, 0.05, 0.14]} position={[x, 0.05, 0]} color="#f7f4ea" shadow={false} />
      ))}
      <group visible={hasBusLane}>
        <Box size={[220, 0.05, 1.3]} position={[0, 0.045, LANES.eastBus]} color="#c0443a" shadow={false} />
        <Box size={[220, 0.05, 1.3]} position={[0, 0.045, LANES.westBus]} color="#c0443a" shadow={false} />
        <Box size={[220, 0.06, 0.12]} position={[0, 0.05, LANES.eastBus - 0.7]} color="#f7f4ea" shadow={false} />
        <Box size={[220, 0.06, 0.12]} position={[0, 0.05, LANES.westBus + 0.7]} color="#f7f4ea" shadow={false} />
      </group>
      <Html position={[2, 0.2, 3.9]} center transform rotation={[-Math.PI / 2, 0, 0]} scale={1.4} zIndexRange={[5, 0]}>
        <span className="road-paint" hidden={!hasBusLane}>BUS LANE</span>
      </Html>
      <Box size={[5, 0.03, 26]} position={[-4, 0.015, -17]} color="#c99a63" shadow={false} />
      <Box size={[2.2, 0.03, 3]} position={[-20, 0.016, -4.9]} color="#d7c7a6" shadow={false} />
    </group>
  );
}

const CAR_COLORS = ["#e74c3c", "#f5f6fa", "#34495e", "#95a5a6", "#3498db", "#1abc9c", "#9b59b6", "#e67e22"];

function Traffic({ hasBusLane }: { hasBusLane: boolean }) {
  const refs = useRef<(Group | null)[]>([]);
  const cars = useMemo(() => Array.from({ length: 16 }, (_, i) => ({ east: i % 2 === 0, offset: (i >> 1) * 11 + (i % 2 ? 5 : 0), color: CAR_COLORS[i % CAR_COLORS.length] })), []);
  useFrame(({ clock }) => {
    // Congested traffic in every world: the bus lane changes the bus, not the cars.
    cars.forEach((c, i) => {
      const g = refs.current[i];
      if (!g) return;
      const d = (c.offset + clock.elapsedTime * 2.2) % 180;
      g.position.x = c.east ? -90 + d : 90 - d;
      g.position.z = c.east ? (hasBusLane ? LANES.eastGeneral : 1.6) : hasBusLane ? LANES.westGeneral : -1.6;
      g.rotation.y = c.east ? 0 : Math.PI;
      g.visible = !(c.east && Math.abs(g.position.x - BUS_PARKED[0]) < 4);
    });
  });
  return (
    <>
      {cars.map((c, i) => (
        <Car key={i} color={c.color} ref={(el) => void (refs.current[i] = el)} />
      ))}
    </>
  );
}

function RideBus() {
  const runtimeRef = useRuntimeRef();
  const ref = useRef<Group>(null);
  useFrame(() => {
    const g = ref.current;
    const b = runtimeRef.current.bus;
    if (!g) return;
    g.visible = b.visible;
    g.position.set(b.x, 0, b.z);
    g.rotation.y = b.heading;
  });
  return <Danfo ref={ref} />;
}

// ---------------------------------------------------------------------------
// Static scenery
// ---------------------------------------------------------------------------

function Label({ position, children }: { position: [number, number, number]; children: string }) {
  return (
    <Html position={position} center zIndexRange={[10, 0]}>
      <span className="place-tag">{children}</span>
    </Html>
  );
}

function Scenery() {
  const { home, stall, market, centre } = WORLD.places;
  return (
    <group>
      <Neighbourhood />
      <Box size={[13, 0.04, 11]} position={[home.position[0], 0.02, home.position[1] + 1.5]} color="#a3d175" shadow={false} />
      <CompoundWall position={[home.position[0], 0, home.position[1] + 1.5]} size={[13, 11]} />
      <HomeCutaway position={[home.position[0], 0, home.position[1]]} />
      <Generator position={[home.generator[0], 0, home.generator[1]]} at="home" />
      <FlowerBed position={[home.position[0] - 3.8, 0, home.position[1] + 5.6]} length={3} />
      <Bush position={[home.position[0] + 5, 0, home.position[1] + 5.4]} />
      <Box size={[2.2, 0.15, 0.6]} position={[home.yard[0], 0.55, home.yard[1] + 0.7]} color="#8a5a35" />
      <Label position={[home.position[0], 4.6, home.position[1] - 3.5]}>Home</Label>

      <RepairStall position={[stall.position[0], 0, stall.position[1] - 1]} />
      <Generator position={[stall.generator[0], 0, stall.generator[1]]} at="stall" />
      <Label position={[stall.position[0] - 2.3, 3.5, stall.position[1]]}>Bayo Phone Clinic</Label>

      <SkillsCentre position={[centre.position[0], 0, centre.position[1]]} />
      <FlowerBed position={[centre.position[0] - 2, 0, centre.position[1] - 3.8]} length={4} />
      <Label position={[centre.position[0] - 1, 8.2, centre.position[1] - 3]}>Ireti Skills Centre (solar)</Label>

      <BusStop position={[market.stop[0], 0, market.stop[1]]} />
      <Label position={[market.stop[0] - 2.8, 4.3, market.stop[1] - 0.6]}>Bus stop: danfo to Ikorodu Garage</Label>

      <ShopRow position={[18, 0, -9]} colors={["#ef8a6b", "#8fc6a8", "#f4d49b", "#7fb0dd"]} />
      <ShopRow position={[-30, 0, 8]} colors={["#f7b267", "#f1d17a"]} />
      <ShopRow position={[2, 0, 10]} colors={["#b39ddb", "#f6b2d0", "#c5cbe8"]} />

      <Keke position={[-1.5, 0, -8]} rotation={0.4} />
      <Keke position={[-6.5, 0, -12]} rotation={-1.2} />
      <Keke position={[14, 0, 6]} rotation={0.1} />

      {[[-30, -5.5], [-9, -6], [4, -5.5], [28, -5.5], [-8, 6.5], [12, 15], [30, 12], [-30, 18]].map(([x, z], i) => (
        <PalmTree key={i} position={[x, 0, z]} height={4.5 + (i % 3)} lean={((i % 3) - 1) * 0.1} />
      ))}
      {[[-32, -18], [-8, -21], [24, -18], [32, -12], [-26, 21], [6, 20], [20, 18], [-6, 16]].map(([x, z], i) => (
        <Tree key={i} position={[x, 0, z]} scale={0.8 + (i % 3) * 0.2} />
      ))}
      {[[4, -8], [16, -6], [-10, 11], [8, 7], [26, 8], [-29, -9], [30, -8], [-2, 18]].map(([x, z], i) => (
        <Bush key={i} position={[x, 0, z]} scale={0.8 + (i % 3) * 0.25} color={i % 2 ? "#4f9a43" : "#5fae4f"} />
      ))}
      {[-30, -15, 0, 15, 30].map((x) => (
        <StreetLamp key={x} position={[x, 0, -4.8]} />
      ))}
    </group>
  );
}
