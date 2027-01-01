"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

interface GooeyTextProps {
  texts: string[];
  morphTime?: number;
  cooldownTime?: number;
  className?: string;
  textClassName?: string;
  onMorph?: (fromIndex: number, toIndex: number, fraction: number) => void;
}

export function GooeyText({
  texts,
  morphTime = 1,
  cooldownTime = 1.4,
  className,
  textClassName,
  onMorph,
}: GooeyTextProps) {
  const wrapperRef = React.useRef<HTMLDivElement>(null);
  const text1Ref = React.useRef<HTMLSpanElement>(null);
  const text2Ref = React.useRef<HTMLSpanElement>(null);
  const onMorphRef = React.useRef(onMorph);
  const filterId = React.useId();

  React.useEffect(() => {
    onMorphRef.current = onMorph;
  }, [onMorph]);

  React.useEffect(() => {
    const count = texts.length;
    if (count === 0) return;

    const wrapper = wrapperRef.current;
    const el1 = text1Ref.current;
    const el2 = text2Ref.current;
    if (!el1 || !el2) return;

    const reduceMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    let currentIdx = 0;
    let nextIdx = count > 1 ? 1 : 0;
    let phase: "hold" | "morph" = "hold";
    let elapsed = 0;
    let lastTime = performance.now();
    let rafId = 0;

    // Clean initial frame — no overlapping flash on mount
    el1.textContent = texts[currentIdx];
    el2.textContent = texts[nextIdx];
    el1.style.opacity = "1";
    el1.style.filter = "none";
    el2.style.opacity = "0";
    el2.style.filter = "none";
    if (wrapper) wrapper.style.filter = "none";
    onMorphRef.current?.(nextIdx, currentIdx, 1);

    if (count < 2) return;

    // Classic gooey opposing-blur + threshold morph, tuned to prevent 100px blur clipping & stray white dots
    const applyGooey = (rawFraction: number) => {
      const fraction = Math.max(Math.min(rawFraction, 1), 0.0001);
      const inv = Math.max(1 - fraction, 0.0001);

      if (reduceMotion) {
        el1.style.filter = "none";
        el2.style.filter = "none";
        el1.style.opacity = `${inv}`;
        el2.style.opacity = `${fraction}`;
        if (wrapper) wrapper.style.filter = "none";
      } else {
        if (wrapper) wrapper.style.filter = `url(#${filterId})`;
        const inBlur = Math.min(2.6 / fraction - 2.6, 10);
        const outBlur = Math.min(2.6 / inv - 2.6, 10);

        el2.style.filter = `blur(${inBlur.toFixed(2)}px)`;
        el2.style.opacity = `${Math.pow(fraction, 0.4).toFixed(4)}`;

        el1.style.filter = `blur(${outBlur.toFixed(2)}px)`;
        el1.style.opacity = `${Math.pow(inv, 0.4).toFixed(4)}`;
      }

      onMorphRef.current?.(currentIdx, nextIdx, fraction);
    };

    const finishMorph = () => {
      currentIdx = nextIdx;
      nextIdx = (currentIdx + 1) % count;

      el1.textContent = texts[currentIdx];
      el2.textContent = texts[nextIdx];
      el1.style.filter = "none";
      el1.style.opacity = "1";
      el2.style.filter = "none";
      el2.style.opacity = "0";
      if (wrapper) wrapper.style.filter = "none";

      onMorphRef.current?.(nextIdx, currentIdx, 1);
      elapsed = 0;
      phase = "hold";
    };

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      // Clamp dt so tab switches / mobile jank never skip words or snap
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      elapsed += dt;

      if (phase === "hold") {
        if (elapsed >= cooldownTime) {
          elapsed = 0;
          phase = "morph";
        }
        return;
      }

      const raw = elapsed / Math.max(morphTime, 0.05);
      if (raw >= 1) {
        finishMorph();
        return;
      }

      applyGooey(raw);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
    };
  }, [texts, morphTime, cooldownTime, filterId]);

  return (
    <div className={cn("relative", className)}>
      <svg className="absolute h-0 w-0" aria-hidden="true" focusable="false">
        <defs>
          <filter
            id={filterId}
            x="-25%"
            y="-50%"
            width="150%"
            height="200%"
            colorInterpolationFilters="sRGB"
          >
            <feColorMatrix
              in="SourceGraphic"
              type="matrix"
              values="1 0 0 0 0
                      0 1 0 0 0
                      0 0 1 0 0
                      0 0 0 24 -10"
            />
          </filter>
        </defs>
      </svg>

      <div ref={wrapperRef} className="relative h-full w-full">
        <span
          ref={text1Ref}
          className={cn(
            "absolute top-1/2 left-0 -translate-y-1/2 inline-block select-none will-change-[opacity,filter]",
            "text-foreground",
            textClassName
          )}
        >
          {texts[0] ?? ""}
        </span>
        <span
          ref={text2Ref}
          aria-hidden="true"
          className={cn(
            "absolute top-1/2 left-0 -translate-y-1/2 inline-block select-none opacity-0 will-change-[opacity,filter]",
            "text-foreground",
            textClassName
          )}
        >
          {texts[1] ?? ""}
        </span>
      </div>
    </div>
  );
}
