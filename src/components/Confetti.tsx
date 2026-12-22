"use client";
/**
 * Lightweight CSS-only confetti burst — no canvas, no heavy libraries.
 * Renders 24 colored particles that fly outward from the center and fade out.
 * Automatically unmounts after the animation completes (900ms).
 */
import { useEffect, useState } from "react";

const COLORS = [
  "var(--primary)", "var(--dawn)", "#F59E0B", "#10B981",
  "#6366F1", "#EC4899", "#14B8A6", "#F97316",
];

type Particle = {
  id: number;
  color: string;
  angle: number;   // degrees
  dist: number;    // final travel distance px
  size: number;
  delay: number;   // ms
  shape: "circle" | "rect";
};

function makeParticles(count = 28): Particle[] {
  return Array.from({ length: count }, (_, i) => ({
    id: i,
    color: COLORS[i % COLORS.length],
    angle: (360 / count) * i + Math.random() * 20 - 10,
    dist: 60 + Math.random() * 60,
    size: 5 + Math.random() * 5,
    delay: Math.random() * 80,
    shape: Math.random() > 0.5 ? "circle" : "rect",
  }));
}

const particles = makeParticles();

interface Props {
  /** Called after the animation finishes so the parent can clear state */
  onDone?: () => void;
}

export function Confetti({ onDone }: Props) {
  const [phase, setPhase] = useState<"burst" | "done">("burst");

  useEffect(() => {
    const id = setTimeout(() => { setPhase("done"); onDone?.(); }, 900);
    return () => clearTimeout(id);
  }, [onDone]);

  if (phase === "done") return null;

  return (
    <div
      aria-hidden="true"
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
        borderRadius: "inherit",
        zIndex: 10,
      }}
    >
      {particles.map((p) => {
        const rad = (p.angle * Math.PI) / 180;
        const tx = Math.cos(rad) * p.dist;
        const ty = Math.sin(rad) * p.dist;
        return (
          <span
            key={p.id}
            style={{
              position: "absolute",
              width: p.size,
              height: p.shape === "rect" ? p.size * 0.4 : p.size,
              borderRadius: p.shape === "circle" ? "50%" : "2px",
              background: p.color,
              opacity: 0,
              animation: `confetti-fly 0.75s ease-out ${p.delay}ms forwards`,
              // @ts-expect-error CSS custom properties
              "--tx": `${tx}px`,
              "--ty": `${ty}px`,
              "--rot": `${Math.random() * 360}deg`,
            }}
          />
        );
      })}
      <style>{`
        @keyframes confetti-fly {
          0%   { transform: translate(0,0) rotate(0deg); opacity: 1; }
          80%  { opacity: 1; }
          100% { transform: translate(var(--tx), var(--ty)) rotate(var(--rot)); opacity: 0; }
        }
      `}</style>
    </div>
  );
}
