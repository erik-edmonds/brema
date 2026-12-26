"use client";

import * as d3 from "@/lib/viz/d3";
import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { COAT_HEX, REASON_COLOR } from "@/lib/viz/palette";
import type { Dog } from "@/lib/viz/types";
import { prefersReducedMotion } from "@/lib/viz/useMedia";

/** Seeded PRNG (FNV-1a hash into mulberry32): the same dog always gets the
 *  same face. */
function seeded(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const EYE = "#1b1512";
const TONGUE = "#d86a74";
const CX = 60;
const CY = 56;

const mix = (a: string, b: string, t: number) => d3.interpolateRgb(a, b)(t);
const darker = (c: string, k = 0.5) => d3.color(c)!.darker(k).formatHex();

interface Face {
  hw: number; // cranium half-width
  hh: number; // cranium half-height
  mw: number; // muzzle half-width
  mh: number; // muzzle half-height
  eyeR: number;
  eyeDx: number;
  earLen: number;
  tilt: number;
  tongue: boolean;
}

function face(dog: Dog, rand: () => number): Face {
  const j = (n: number) => (rand() - 0.5) * 2 * n;
  const base = {
    small: { hw: 25, hh: 25, mw: 12, mh: 9, eyeR: 4.4, earLen: 15 },
    medium: { hw: 26, hh: 28, mw: 13, mh: 11, eyeR: 3.9, earLen: 18 },
    large: { hw: 28, hh: 31, mw: 14, mh: 13, eyeR: 3.5, earLen: 20 },
  }[dog.size];
  const f = { ...base };
  switch (dog.breedGroup) {
    case "bully":
      f.hw += 5;
      f.mw += 4;
      f.mh -= 2;
      break;
    case "toy":
      f.eyeR += 0.8;
      f.hw -= 2;
      f.mh -= 1;
      break;
    case "spitz":
      f.mw -= 3;
      f.earLen += 2;
      break;
    case "hound":
    case "sporting":
      f.mh += 2;
      break;
    case "landrace":
      f.hw -= 1;
      f.mw -= 2;
      f.earLen += 2;
      break;
  }
  return {
    hw: f.hw + j(1.5),
    hh: f.hh + j(1.5),
    mw: f.mw + j(1),
    mh: f.mh + j(1),
    eyeR: f.eyeR + j(0.3),
    eyeDx: (f.hw + j(1.5)) * 0.42,
    earLen: f.earLen + j(2),
    tilt: j(6),
    tongue: rand() < 0.35,
  };
}

function Ear({ dog, f, color, inner }: { dog: Dog; f: Face; color: string; inner: string }) {
  const { hw, hh, earLen } = f;
  const x = (k: number) => CX - hw * k;
  const y = (k: number) => CY - hh * k;
  const fringe = dog.coat.length === "long";
  switch (dog.earType) {
    case "prick":
    case "semi": {
      const len = dog.earType === "semi" ? earLen * 0.62 : earLen;
      const bi = [x(0.22), y(0.68)];
      const tip = [x(0.84), y(0.8) - len];
      const bo = [x(0.98), y(0.18)];
      const lerp = (a: number[], b: number[], t: number) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      const c = [(bi[0] + tip[0] + bo[0]) / 3, (bi[1] + tip[1] + bo[1]) / 3 + 3];
      const i1 = lerp(bi, c, 0.35);
      const i2 = lerp(tip, c, 0.35);
      const i3 = lerp(bo, c, 0.35);
      return (
        <g>
          <path d={`M${bi} L${tip} L${bo} Z`} fill={color} stroke={color} strokeWidth={3} strokeLinejoin="round" />
          <path d={`M${i1} L${i2} L${i3} Z`} fill={inner} stroke={inner} strokeWidth={1.5} strokeLinejoin="round" />
          {dog.earType === "semi" && (
            <path
              d={`M${tip} L${tip[0] - 9},${tip[1] + 9} L${tip[0] + 4},${tip[1] + 7} Z`}
              fill={darker(color, 0.4)}
              stroke={darker(color, 0.4)}
              strokeWidth={2}
              strokeLinejoin="round"
            />
          )}
        </g>
      );
    }
    case "drop": {
      const bottom = CY + hh * (fringe ? 0.95 : 0.72);
      const d = fringe
        ? `M${x(0.55)},${y(0.74)} C${x(1.4)},${y(0.7)} ${x(1.55)},${bottom - 18} ${x(1.2)},${bottom}
           q4,3 7,-1 q3,4 7,0 C${x(0.78)},${CY + hh * 0.2} ${x(0.72)},${y(0.1)} ${x(0.68)},${y(0.2)} Z`
        : `M${x(0.55)},${y(0.74)} C${x(1.35)},${y(0.7)} ${x(1.45)},${bottom - 14} ${x(1.05)},${bottom}
           C${x(0.85)},${bottom + 3} ${x(0.76)},${CY + hh * 0.2} ${x(0.7)},${y(0.1)} Z`;
      return <path d={d} fill={color} />;
    }
    case "rose":
      return (
        <path
          d={`M${x(0.48)},${y(0.74)} Q${x(1.18)},${y(1.0)} ${x(1.12)},${y(0.34)} Q${x(0.86)},${y(0.56)} ${x(0.6)},${y(0.44)} Z`}
          fill={color}
        />
      );
  }
}

/** Pupils follow the pointer on the big portrait (and glance at a tap on
 *  touch screens). Written straight to the DOM in a frame callback: no
 *  re-render per mouse move. */
function usePupils(enabled: boolean) {
  const svg = useRef<SVGSVGElement>(null);
  const pupils = useRef<(SVGGElement | null)[]>([]);
  useEffect(() => {
    if (!enabled || prefersReducedMotion()) return;
    let raf = 0;
    let timer = 0;
    let at = { x: 0, y: 0 };
    const apply = () => {
      raf = 0;
      for (const p of pupils.current) if (p) p.style.transform = `translate(${at.x}px, ${at.y}px)`;
    };
    const aim = (px: number, py: number) => {
      const r = svg.current?.getBoundingClientRect();
      if (!r) return;
      const dx = px - (r.left + r.width / 2);
      const dy = py - (r.top + r.height * 0.47);
      const d = Math.hypot(dx, dy) || 1;
      const m = Math.min(1, d / 220) * 1.6;
      at = { x: (dx / d) * m, y: (dy / d) * m };
      if (!raf) raf = requestAnimationFrame(apply);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "mouse") aim(e.clientX, e.clientY);
    };
    const onDown = (e: PointerEvent) => {
      if (e.pointerType === "mouse") return;
      aim(e.clientX, e.clientY);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        at = { x: 0, y: 0 };
        if (!raf) raf = requestAnimationFrame(apply);
      }, 1200);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
    };
  }, [enabled]);
  return { svg, pupils };
}

/** `alive`: "full" on the card (blink, head tilt on hover or tap, ear perk
 *  when the dog arrives, eyes that follow the pointer); "blink" for small
 *  thumbnails. Reduced motion turns all of it off. */
export function DogPortrait({
  dog,
  size = 128,
  alive,
}: {
  dog: Dog;
  size?: number;
  alive?: "full" | "blink";
}) {
  const uid = useId().replace(/:/g, "");
  const full = alive === "full";
  const { svg, pupils } = usePupils(full);
  const [tilted, setTilted] = useState(false);
  const tiltTimer = useRef(0);
  useEffect(() => () => window.clearTimeout(tiltTimer.current), []);
  const rand = seeded(dog.id);
  const f = face(dog, rand);
  // Blink timing has its own seed, so the face stays the same as before.
  const br = seeded(`${dog.id}:blink`);
  const blinkFor = 3 + br() * 4;
  const blink = {
    "--blink": `${blinkFor.toFixed(2)}s`,
    "--blink-delay": `${(-br() * blinkFor).toFixed(2)}s`,
  } as CSSProperties;
  const { hw, hh, mw, mh, eyeR, eyeDx } = f;
  const { base, secondary, pattern } = dog.coat;

  const head = COAT_HEX[base];
  const second = secondary ? COAT_HEX[secondary] : head;
  const tan = COAT_HEX.tan;
  const white = COAT_HEX.white;
  const dark = base === "black" || base === "brown";
  const inner = dark ? mix(head, "#7a5a50", 0.45) : mix(head, "#b9786c", 0.4);

  const muzzle =
    pattern === "saddle"
      ? tan
      : pattern === "tricolor" || pattern === "patched"
        ? white
        : pattern === "mask"
          ? "#2a2522"
          : mix(head, white, base === "white" ? 0.6 : 0.3);
  // In "patched" dogs on a white base, the colour goes on one eye and one ear.
  const whiteBase = pattern === "patched" && base === "white";
  const patchSide = rand() < 0.5 ? -1 : 1;
  const earLeft = whiteBase && patchSide < 0 ? second : head;
  const earRight = whiteBase && patchSide > 0 ? second : head;
  const blaze = (pattern === "patched" && !whiteBase) || pattern === "tricolor";
  const blazeW = 5 + rand() * 6;
  const pips = pattern === "saddle" || pattern === "tricolor";
  const nose = base === "red" || base === "brown" ? (rand() < 0.5 ? "#4a2c22" : EYE) : EYE;
  const ny = CY + 14 + mh * 0.2;
  const tufts = dog.coat.length === "long" ? 3 : dog.coat.length === "medium" ? 2 : 0;

  const cranium = { cx: CX, cy: CY, rx: hw, ry: hh * 0.8 };
  const jaw = { cx: CX, cy: CY + 14, rx: hw * 0.8, ry: hh * 0.56 };

  return (
    <svg
      ref={svg}
      viewBox="0 0 120 120"
      width={size}
      height={size}
      role="img"
      aria-label={`Drawn portrait of ${dog.name}, a ${dog.colorLabel.toLowerCase()} ${dog.breed.toLowerCase()}`}
      className={`${alive ? "dog-alive" : ""} ${full ? "dog-full" : ""} ${tilted ? "is-tilted" : ""}`}
      style={{ "--tilt": `${f.tilt > 0 ? -9 : 9}deg` } as CSSProperties}
      onPointerDown={(e) => {
        if (!full || e.pointerType === "mouse") return;
        setTilted(true);
        window.clearTimeout(tiltTimer.current);
        tiltTimer.current = window.setTimeout(() => setTilted(false), 900);
      }}
    >
      <defs>
        <clipPath id={`frame-${uid}`}>
          <circle cx={60} cy={60} r={58} />
        </clipPath>
        <clipPath id={`head-${uid}`}>
          <ellipse {...cranium} />
          <ellipse {...jaw} />
        </clipPath>
      </defs>
      <g clipPath={`url(#frame-${uid})`}>
        <circle cx={60} cy={60} r={58} fill={REASON_COLOR[dog.reason]} fillOpacity={0.18} />

        {/* chest */}
        <path
          d={`M${CX - hw * 1.05},122 C${CX - hw},${96} ${CX - hw * 0.55},${86} ${CX},${86} C${CX + hw * 0.55},${86} ${CX + hw},${96} ${CX + hw * 1.05},122 Z`}
          fill={pattern === "saddle" ? COAT_HEX.black : head}
        />
        {(blaze || pattern === "saddle") && (
          <ellipse cx={CX} cy={114} rx={hw * 0.34} ry={16} fill={pattern === "saddle" ? tan : white} />
        )}
        {dog.where === "shelter" && (
          <path
            d={`M${CX - hw * 0.66},${88} Q${CX},${97} ${CX + hw * 0.66},${88}`}
            fill="none"
            stroke={REASON_COLOR[dog.reason]}
            strokeWidth={4.5}
            strokeLinecap="round"
          />
        )}

        <g className="dog-head">
        <g transform={`rotate(${f.tilt} ${CX} ${CY + 10})`}>
          {(dog.earType === "prick" || dog.earType === "semi") && (
            <>
              <g className="dog-ear" data-ear={dog.earType}>
                <Ear dog={dog} f={f} color={earLeft} inner={inner} />
              </g>
              <g transform="translate(120,0) scale(-1,1)">
                <g className="dog-ear" data-ear={dog.earType}>
                  <Ear dog={dog} f={f} color={earRight} inner={inner} />
                </g>
              </g>
            </>
          )}

          <ellipse {...cranium} fill={head} />
          <ellipse {...jaw} fill={head} />

          {tufts > 0 &&
            [-1, 1].map((s) =>
              Array.from({ length: tufts }, (_, k) => {
                const yy = CY + 8 + k * 6;
                const xx = CX + s * hw * (0.9 - k * 0.08);
                return (
                  <path
                    key={`${s}${k}`}
                    d={`M${xx},${yy - 4} L${xx + s * 6},${yy + 2} L${xx},${yy + 4} Z`}
                    fill={head}
                  />
                );
              }),
            )}

          <g clipPath={`url(#head-${uid})`}>
            {pattern === "brindle" &&
              Array.from({ length: 11 }, (_, i) => {
                const x0 = CX - 36 + i * 7 + (rand() - 0.5) * 3;
                return (
                  <path
                    key={i}
                    d={`M${x0},${CY - 30} q${4 + rand() * 4},30 ${-2 + rand() * 6},62`}
                    stroke={darker(head, 1.1)}
                    strokeOpacity={0.3}
                    strokeWidth={1.7}
                    fill="none"
                  />
                );
              })}
            {pattern === "saddle" && (
              <>
                <ellipse cx={CX - hw * 0.52} cy={CY + 18} rx={hw * 0.34} ry={hh * 0.24} fill={tan} />
                <ellipse cx={CX + hw * 0.52} cy={CY + 18} rx={hw * 0.34} ry={hh * 0.24} fill={tan} />
              </>
            )}
            {pattern === "tricolor" && (
              <>
                <ellipse cx={CX - hw * 0.5} cy={CY + 16} rx={hw * 0.3} ry={hh * 0.22} fill={tan} />
                <ellipse cx={CX + hw * 0.5} cy={CY + 16} rx={hw * 0.3} ry={hh * 0.22} fill={tan} />
              </>
            )}
            {whiteBase && (
              <ellipse
                cx={CX + patchSide * eyeDx}
                cy={CY - 2}
                rx={hw * 0.38}
                ry={hh * 0.34}
                fill={second}
              />
            )}
            {blaze && (
              <rect
                x={CX - blazeW / 2}
                y={CY - hh * 0.85}
                width={blazeW}
                height={hh}
                rx={blazeW / 2}
                fill={white}
              />
            )}
            {pattern === "mask" && (
              <ellipse cx={CX} cy={CY + 2} rx={eyeDx + eyeR * 2.2} ry={eyeR * 2.4} fill="#2a2522" fillOpacity={0.35} />
            )}
          </g>

          {/* muzzle */}
          <ellipse cx={CX} cy={ny + 3} rx={mw} ry={mh * 0.85} fill={muzzle} />

          {dog.earType !== "prick" && dog.earType !== "semi" && (
            <>
              <g className="dog-ear" data-ear={dog.earType}>
                <Ear dog={dog} f={f} color={earLeft} inner={inner} />
              </g>
              <g transform="translate(120,0) scale(-1,1)">
                <g className="dog-ear" data-ear={dog.earType}>
                  <Ear dog={dog} f={f} color={earRight} inner={inner} />
                </g>
              </g>
            </>
          )}

          {/* eyes */}
          {[-1, 1].map((s, i) => (
            <g key={s}>
              {pips && (
                <ellipse cx={CX + s * eyeDx} cy={CY - eyeR - 4.5} rx={3.2} ry={2.2} fill={tan} />
              )}
              <g className="dog-eye" style={blink}>
                {(dark || pattern === "mask") && (
                  <circle cx={CX + s * eyeDx} cy={CY - 1} r={eyeR + 1.3} fill="#5a4a40" />
                )}
                <g
                  className="dog-pupil"
                  ref={(el) => {
                    pupils.current[i] = el;
                  }}
                >
                  <circle cx={CX + s * eyeDx} cy={CY - 1} r={eyeR} fill={EYE} />
                  <circle
                    cx={CX + s * eyeDx - eyeR * 0.32}
                    cy={CY - 1 - eyeR * 0.36}
                    r={eyeR * 0.34}
                    fill="#ffffff"
                  />
                </g>
              </g>
            </g>
          ))}

          {/* nose, mouth, tongue */}
          {f.tongue && <ellipse cx={CX} cy={ny + 13} rx={3.6} ry={4.6} fill={TONGUE} />}
          <path
            d={`M${CX},${ny + 6.5} v3 M${CX},${ny + 9.5} q-4,4 -8,1 M${CX},${ny + 9.5} q4,4 8,1`}
            stroke={EYE}
            strokeWidth={1.5}
            strokeLinecap="round"
            fill="none"
          />
          <path
            d={`M${CX - 5.5},${ny} Q${CX},${ny - 2.2} ${CX + 5.5},${ny} Q${CX + 4},${ny + 6} ${CX},${ny + 6.5} Q${CX - 4},${ny + 6} ${CX - 5.5},${ny} Z`}
            fill={nose}
          />
        </g>
        </g>
      </g>
    </svg>
  );
}
