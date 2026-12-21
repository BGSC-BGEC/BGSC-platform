import React, { useState, useEffect, useRef, useId, useMemo, forwardRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Eye, EyeOff, Loader2, Check, AlertCircle, X, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { DEFAULT_ASTRONAUT_IMAGE } from "@/assets/astronaut";

export const useDarkMode = (): boolean => {
  const [isDark, setIsDark] = useState(() => {
    if (typeof window === "undefined") return true;
    const isHtmlDark = document.documentElement.classList.contains("dark");
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    return isHtmlDark || mediaQuery.matches;
  });

  useEffect(() => {
    if (typeof window === "undefined") return;

    const checkDark = () => {
      const isHtmlDark = document.documentElement.classList.contains("dark");
      const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
      return isHtmlDark || mediaQuery.matches;
    };

    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = () => setIsDark(checkDark());
    mediaQuery.addEventListener("change", handler);

    const observer = new MutationObserver(() => setIsDark(checkDark()));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

    return () => {
      mediaQuery.removeEventListener("change", handler);
      observer.disconnect();
    };
  }, []);

  return isDark;
};

export const GLASS_PRESETS = {
  subtle: {
    backgroundOpacity: 0.06,
    saturation: 1.1,
    brightness: 55,
    blur: 8,
    displace: 0.3,
    distortionScale: -20,
    redOffset: -1,
    greenOffset: 1,
    blueOffset: 3,
    mixBlendMode: "difference",
  },
  default: {
    backgroundOpacity: 0.1,
    saturation: 1.4,
    brightness: 55,
    blur: 10,
    displace: 0.4,
    distortionScale: -35,
    redOffset: 0,
    greenOffset: 2,
    blueOffset: 4,
    mixBlendMode: "difference",
  },
  bold: {
    backgroundOpacity: 0.18,
    saturation: 1.8,
    brightness: 60,
    blur: 12,
    displace: 0.6,
    distortionScale: -55,
    redOffset: 1,
    greenOffset: 3,
    blueOffset: 6,
    mixBlendMode: "screen",
  },
  ghost: {
    backgroundOpacity: 0,
    saturation: 1,
    brightness: 55,
    blur: 6,
    displace: 0,
    distortionScale: 0,
    redOffset: 0,
    greenOffset: 0,
    blueOffset: 0,
    mixBlendMode: "difference",
  },
};

export type GlassVariant = keyof typeof GLASS_PRESETS;

export interface GlassProps {
  variant?: GlassVariant;
  children?: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  width?: number | string;
  height?: number | string;
  borderRadius?: number;
  borderWidth?: number;
  brightness?: number;
  opacity?: number;
  blur?: number;
  displace?: number;
  backgroundOpacity?: number;
  saturation?: number;
  distortionScale?: number;
  redOffset?: number;
  greenOffset?: number;
  blueOffset?: number;
  xChannel?: "R" | "G" | "B" | "A";
  yChannel?: "R" | "G" | "B" | "A";
  mixBlendMode?: string;
  dark?: boolean;
}

export const Glass: React.FC<GlassProps> = (rawProps) => {
  const {
    variant = "default",
    children,
    className = "",
    style = {},
    width,
    height,
    borderRadius = 16,
    borderWidth = 0.03,
    brightness,
    opacity = 0.93,
    blur,
    displace,
    backgroundOpacity,
    saturation,
    distortionScale,
    redOffset,
    greenOffset,
    blueOffset,
    xChannel = "R",
    yChannel = "G",
    mixBlendMode,
    dark,
  } = rawProps;

  const uniqueId = useId().replace(/:/g, "-");
  const filterId = `glass-filter-${uniqueId}`;
  const redGradId = `red-grad-${uniqueId}`;
  const blueGradId = `blue-grad-${uniqueId}`;

  const containerRef = useRef<HTMLDivElement>(null);
  const feImageRef = useRef<SVGFEImageElement>(null);
  const redChannelRef = useRef<SVGFEDisplacementMapElement>(null);
  const greenChannelRef = useRef<SVGFEDisplacementMapElement>(null);
  const blueChannelRef = useRef<SVGFEDisplacementMapElement>(null);
  const gaussianBlurRef = useRef<SVGFEGaussianBlurElement>(null);

  const systemDarkMode = useDarkMode();
  const isDarkMode = dark !== undefined ? dark : systemDarkMode;

  const v = useMemo(() => {
    const p = GLASS_PRESETS[variant] ?? GLASS_PRESETS.default;
    return {
      borderRadius,
      borderWidth,
      opacity,
      xChannel,
      yChannel,
      ...p,
      ...(width !== undefined && { width }),
      ...(height !== undefined && { height }),
      ...(brightness !== undefined && { brightness }),
      ...(blur !== undefined && { blur }),
      ...(displace !== undefined && { displace }),
      ...(backgroundOpacity !== undefined && { backgroundOpacity }),
      ...(saturation !== undefined && { saturation }),
      ...(distortionScale !== undefined && { distortionScale }),
      ...(redOffset !== undefined && { redOffset }),
      ...(greenOffset !== undefined && { greenOffset }),
      ...(blueOffset !== undefined && { blueOffset }),
      ...(mixBlendMode !== undefined && { mixBlendMode }),
    };
  }, [
    variant,
    width,
    height,
    borderRadius,
    borderWidth,
    brightness,
    opacity,
    blur,
    displace,
    backgroundOpacity,
    saturation,
    distortionScale,
    redOffset,
    greenOffset,
    blueOffset,
    xChannel,
    yChannel,
    mixBlendMode,
  ]);

  const generateDisplacementMap = () => {
    const rect = containerRef.current?.getBoundingClientRect();
    const actualWidth = Math.max(rect?.width || 400, 10);
    const actualHeight = Math.max(rect?.height || 200, 10);
    const edgeSize = Math.min(actualWidth, actualHeight) * (v.borderWidth * 0.5);

    const svgContent = `
      <svg viewBox="0 0 ${actualWidth} ${actualHeight}" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="${redGradId}" x1="100%" y1="0%" x2="0%" y2="0%">
            <stop offset="0%" stop-color="#0000"/>
            <stop offset="100%" stop-color="red"/>
          </linearGradient>
          <linearGradient id="${blueGradId}" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#0000"/>
            <stop offset="100%" stop-color="blue"/>
          </linearGradient>
        </defs>
        <rect x="0" y="0" width="${actualWidth}" height="${actualHeight}" fill="black"></rect>
        <rect x="0" y="0" width="${actualWidth}" height="${actualHeight}" rx="${v.borderRadius}" fill="url(#${redGradId})" />
        <rect x="0" y="0" width="${actualWidth}" height="${actualHeight}" rx="${v.borderRadius}" fill="url(#${blueGradId})" style="mix-blend-mode: ${v.mixBlendMode}" />
        <rect x="${edgeSize}" y="${edgeSize}" width="${actualWidth - edgeSize * 2}" height="${actualHeight - edgeSize * 2}" rx="${v.borderRadius}" fill="hsl(0 0% ${v.brightness}% / ${v.opacity})" style="filter:blur(${v.blur}px)" />
      </svg>
    `;

    return `data:image/svg+xml,${encodeURIComponent(svgContent)}`;
  };

  const updateDisplacementMap = () => {
    if (feImageRef.current) {
      feImageRef.current.setAttribute("href", generateDisplacementMap());
    }
  };

  useEffect(() => {
    updateDisplacementMap();
    [
      { ref: redChannelRef, offset: v.redOffset },
      { ref: greenChannelRef, offset: v.greenOffset },
      { ref: blueChannelRef, offset: v.blueOffset },
    ].forEach(({ ref, offset }) => {
      if (ref.current) {
        ref.current.setAttribute("scale", (v.distortionScale + offset).toString());
        ref.current.setAttribute("xChannelSelector", v.xChannel);
        ref.current.setAttribute("yChannelSelector", v.yChannel);
      }
    });

    if (gaussianBlurRef.current) {
      gaussianBlurRef.current.setAttribute("stdDeviation", v.displace.toString());
    }
  }, [v, variant]);

  useEffect(() => {
    if (!containerRef.current) return;
    const resizeObserver = new ResizeObserver(() => {
      setTimeout(updateDisplacementMap, 0);
    });
    resizeObserver.observe(containerRef.current);
    return () => resizeObserver.disconnect();
  }, []);

  const [svgFilterSupported] = useState(() => {
    const isWebkit = typeof navigator !== "undefined" && /Safari/.test(navigator.userAgent) && !/Chrome/.test(navigator.userAgent);
    const isFirefox = typeof navigator !== "undefined" && /Firefox/.test(navigator.userAgent);
    return !isWebkit && !isFirefox;
  });

  const getContainerStyles = (): React.CSSProperties => {
    const baseStyles = {
      ...style,
      ...(v.width && v.width !== "auto" && { width: typeof v.width === "number" ? `${v.width}px` : v.width }),
      ...(v.height && v.height !== "auto" && { height: typeof v.height === "number" ? `${v.height}px` : v.height }),
      borderRadius: `${v.borderRadius}px`,
    };

    if (svgFilterSupported) {
      return {
        ...baseStyles,
        background: isDarkMode ? `hsl(0 0% 0% / ${v.backgroundOpacity})` : `hsl(0 0% 100% / ${v.backgroundOpacity})`,
        backdropFilter: `url(#${filterId}) saturate(${v.saturation})`,
        border: isDarkMode ? "1px solid rgba(255, 255, 255, 0.08)" : "1px solid rgba(0, 0, 0, 0.06)",
        ...(style?.borderLeft !== undefined ? { borderLeft: style.borderLeft } : {}),
        boxShadow: isDarkMode
          ? "0 0 1px 0 rgba(255, 255, 255, 0.1) inset, 0px 4px 16px rgba(17, 17, 26, 0.05)"
          : "0 0 1px 0 rgba(0, 0, 0, 0.05) inset, 0px 4px 16px rgba(17, 17, 26, 0.05)",
      } as React.CSSProperties;
    }

    return {
      ...baseStyles,
      background: isDarkMode ? "rgba(10, 14, 25, 0.65)" : "rgba(255, 255, 255, 0.6)",
      backdropFilter: "blur(16px)",
      WebkitBackdropFilter: "blur(16px)",
      border: isDarkMode ? "1px solid rgba(255, 255, 255, 0.1)" : "1px solid rgba(0, 0, 0, 0.08)",
      ...(style?.borderLeft !== undefined ? { borderLeft: style.borderLeft } : {}),
    } as React.CSSProperties;
  };

  return (
    <div ref={containerRef} className={cn("relative flex items-center justify-center overflow-hidden transition-all duration-200", className)} style={getContainerStyles()}>
      <svg className="w-full h-full pointer-events-none absolute inset-0 opacity-0 -z-10" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <filter id={filterId} colorInterpolationFilters="sRGB" x="0%" y="0%" width="100%" height="100%">
            <feImage ref={feImageRef} href={generateDisplacementMap() || "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='1' height='1'%3E%3C/svg%3E"} x="0" y="0" width="100%" height="100%" preserveAspectRatio="none" result="map" />
            <feDisplacementMap ref={redChannelRef} in="SourceGraphic" in2="map" result="dispRed" />
            <feColorMatrix in="dispRed" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="red" />
            <feDisplacementMap ref={greenChannelRef} in="SourceGraphic" in2="map" result="dispGreen" />
            <feColorMatrix in="dispGreen" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="green" />
            <feDisplacementMap ref={blueChannelRef} in="SourceGraphic" in2="map" result="dispBlue" />
            <feColorMatrix in="dispBlue" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="blue" />
            <feBlend in="red" in2="green" mode="screen" result="rg" />
            <feBlend in="rg" in2="blue" mode="screen" result="output" />
            <feGaussianBlur ref={gaussianBlurRef} in="output" stdDeviation="0.7" />
          </filter>
        </defs>
      </svg>
      <div className="w-full h-full flex items-center justify-center p-0 rounded-[inherit] relative z-10">
        {children}
      </div>
    </div>
  );
};

export interface GlassInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "size"> {
  variant?: GlassVariant;
  containerClassName?: string;
  rightElement?: React.ReactNode;
  borderRadius?: number;
  height?: number | string;
  isError?: boolean;
}

export const GlassInput = forwardRef<HTMLInputElement, GlassInputProps>(
  ({ variant = "default", className = "", containerClassName = "", rightElement, borderRadius = 14, height = 52, isError = false, ...inputProps }, ref) => {
    return (
      <Glass
        variant={variant}
        borderRadius={borderRadius}
        dark
        height={height}
        className={cn(
          "w-full h-[52px] min-h-[52px] transition-all duration-200 border",
          isError ? "border-rose-500/50 shadow-[0_0_12px_rgba(244,63,94,0.2)]" : "border-white/10 hover:border-white/20 focus-within:border-amber-400/50",
          containerClassName
        )}
      >
        <div className="relative w-full h-[52px] min-h-[52px] flex items-center px-4">
          <input
            ref={ref}
            className={cn(
              "w-full h-full bg-transparent text-neutral-100 placeholder:text-neutral-400/60 border-none outline-none text-[15px] font-medium leading-none focus:ring-0",
              rightElement ? "pr-10" : "pr-0",
              className
            )}
            {...inputProps}
          />
          {rightElement && (
            <div className="absolute right-3.5 top-1/2 -translate-y-1/2 flex items-center justify-center">
              {rightElement}
            </div>
          )}
        </div>
      </Glass>
    );
  }
);
GlassInput.displayName = "GlassInput";

export function SparkleStar({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={cn("w-4 h-4 pointer-events-none select-none", className)} style={style}>
      <path d="M12 0L14.59 9.41L24 12L14.59 14.59L12 24L9.41 14.59L0 12L9.41 9.41L12 0Z" />
    </svg>
  );
}

export function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg className={cn("w-4 h-4", className)} viewBox="0 0 24 24">
      <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
      <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
    </svg>
  );
}

export function GitHubIcon({ className }: { className?: string }) {
  return (
    <svg className={cn("w-4 h-4", className)} fill="currentColor" viewBox="0 0 24 24">
      <path fillRule="evenodd" clipRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
    </svg>
  );
}

export function WindowsIcon({ className }: { className?: string }) {
  return (
    <svg className={cn("w-4 h-4", className)} fill="currentColor" viewBox="0 0 24 24">
      <path d="M0 3.449L9.75 2.1v9.451H0V3.449zm10.75-1.551L24 0v11.551h-13.25V1.898zM0 12.449h9.75v9.451L0 20.551v-8.102zm10.75 0H24V24l-13.25-1.898v-9.653z" />
    </svg>
  );
}

export function CosmicStarfield({ className }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationFrameId: number;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
      initStars();
    };

    window.addEventListener("resize", handleResize);

    interface Star {
      x: number;
      y: number;
      size: number;
      opacity: number;
      baseOpacity: number;
      twinkleSpeed: number;
      color: string;
      isSparkle?: boolean;
    }

    let stars: Star[] = [];
    const starColors = ["#ffffff", "#e0f2fe", "#fdf4ff", "#fbcfe8", "#bae6fd", "#fed7aa"];

    const initStars = () => {
      stars = [];
      const count = Math.floor((width * height) / 2800);

      for (let i = 0; i < count; i++) {
        const isSparkle = Math.random() < 0.1;
        const color = starColors[Math.floor(Math.random() * starColors.length)];
        const baseOpacity = isSparkle ? 0.6 + Math.random() * 0.4 : 0.2 + Math.random() * 0.7;

        stars.push({
          x: Math.random() * width,
          y: Math.random() * height,
          size: isSparkle ? Math.random() * 1.8 + 1.2 : Math.random() * 1.3 + 0.5,
          opacity: baseOpacity,
          baseOpacity,
          twinkleSpeed: 0.008 + Math.random() * 0.02,
          color,
          isSparkle,
        });
      }
    };

    initStars();

    let targetMouseX = 0;
    let targetMouseY = 0;
    let currentMouseX = 0;
    let currentMouseY = 0;

    const handleMouseMove = (e: MouseEvent) => {
      targetMouseX = (e.clientX - width / 2) * 0.03;
      targetMouseY = (e.clientY - height / 2) * 0.03;
    };

    window.addEventListener("mousemove", handleMouseMove);

    interface ShootingStar {
      x: number;
      y: number;
      length: number;
      speed: number;
      angle: number;
      opacity: number;
      life: number;
    }

    const shootingStars: ShootingStar[] = [];

    const maybeAddShootingStar = () => {
      if (Math.random() < 0.02 && shootingStars.length < 3) {
        shootingStars.push({
          x: Math.random() * width,
          y: Math.random() * (height * 0.55),
          length: Math.random() * 90 + 45,
          speed: Math.random() * 9 + 7,
          angle: Math.PI / 4 + (Math.random() * 0.2 - 0.1),
          opacity: 1,
          life: 1,
        });
      }
    };

    let tick = 0;

    const render = () => {
      tick++;
      currentMouseX += (targetMouseX - currentMouseX) * 0.05;
      currentMouseY += (targetMouseY - currentMouseY) * 0.05;

      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < stars.length; i++) {
        const star = stars[i];
        star.opacity = star.baseOpacity + Math.sin(tick * star.twinkleSpeed + i) * 0.35;
        const boundedOpacity = Math.max(0.1, Math.min(1, star.opacity));

        const posX = star.x + currentMouseX * (star.size * 0.8);
        const posY = star.y + currentMouseY * (star.size * 0.8);

        ctx.fillStyle = star.color;
        ctx.globalAlpha = boundedOpacity;

        if (star.isSparkle) {
          const s = star.size * 2.2;
          ctx.beginPath();
          ctx.moveTo(posX, posY - s);
          ctx.lineTo(posX + s * 0.25, posY - s * 0.25);
          ctx.lineTo(posX + s, posY);
          ctx.lineTo(posX + s * 0.25, posY + s * 0.25);
          ctx.lineTo(posX, posY + s);
          ctx.lineTo(posX - s * 0.25, posY + s * 0.25);
          ctx.lineTo(posX - s, posY);
          ctx.lineTo(posX - s * 0.25, posY - s * 0.25);
          ctx.closePath();
          ctx.fill();

          ctx.beginPath();
          ctx.arc(posX, posY, star.size * 0.8, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(posX, posY, star.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      maybeAddShootingStar();

      for (let i = shootingStars.length - 1; i >= 0; i--) {
        const ss = shootingStars[i];
        ss.x += Math.cos(ss.angle) * ss.speed;
        ss.y += Math.sin(ss.angle) * ss.speed;
        ss.life -= 0.015;

        if (ss.life <= 0 || ss.x > width + 100 || ss.y > height + 100) {
          shootingStars.splice(i, 1);
          continue;
        }

        ctx.strokeStyle = `rgba(255, 255, 255, ${ss.life * 0.85})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(ss.x, ss.y);
        ctx.lineTo(
          ss.x - Math.cos(ss.angle) * ss.length,
          ss.y - Math.sin(ss.angle) * ss.length
        );
        ctx.stroke();
      }

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("mousemove", handleMouseMove);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className={cn("fixed inset-0 pointer-events-none z-0 w-full h-full", className)}
    />
  );
}

export interface SpaceLoginProps {
  title?: string;
  subtitle?: string;
  astronautSrc?: string;
  onSubmit?: (data: { email: string; password: string; rememberMe: boolean }) => Promise<void> | void;
  onForgotPassword?: (email: string) => Promise<void> | void;
  onResetPassword?: (data: { email: string; otp: string; newPassword: string }) => Promise<void> | void;
  onSignUp?: () => void;
  onBackToLanding?: () => void;
  className?: string;
  defaultEmail?: string;
  glassVariant?: GlassVariant;
  errorMessage?: string | null;
  onClearError?: () => void;
}

export function SpaceLogin({
  title = "BGSC Admin Console",
  subtitle = "Coordinators & Founders Access",
  astronautSrc = DEFAULT_ASTRONAUT_IMAGE,
  onSubmit,
  onForgotPassword,
  onResetPassword,
  onSignUp,
  onBackToLanding,
  className,
  defaultEmail = "",
  glassVariant = "default",
  errorMessage,
  onClearError,
}: SpaceLoginProps) {
  const [email, setEmail] = useState(defaultEmail);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotEmail, setForgotEmail] = useState(defaultEmail);
  const [forgotOtp, setForgotOtp] = useState("");
  const [forgotPassword, setForgotPassword] = useState("");
  const [forgotPasswordConfirm, setForgotPasswordConfirm] = useState("");
  const [forgotSent, setForgotSent] = useState(false);
  const [forgotSuccess, setForgotSuccess] = useState(false);
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotError, setForgotError] = useState<string | null>(null);

  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  const handleGlobalMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const x = (e.clientX / window.innerWidth - 0.5) * 20;
    const y = (e.clientY / window.innerHeight - 0.5) * 20;
    setMousePos({ x, y });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password || isLoading) return;

    onClearError?.();
    setIsLoading(true);

    try {
      if (onSubmit) {
        await onSubmit({ email, password, rememberMe });
      } else {
        await new Promise((resolve) => setTimeout(resolve, 800));
      }
      setIsSuccess(true);
    } catch (err) {
      console.error("Sign in error:", err);
      setIsSuccess(false);
    } finally {
      setIsLoading(false);
    }
  };

  const closeForgotModal = () => {
    setShowForgotModal(false);
    setForgotSent(false);
    setForgotSuccess(false);
    setForgotOtp("");
    setForgotPassword("");
    setForgotPasswordConfirm("");
    setForgotError(null);
  };

  const sendResetCode = async () => {
    const normalizedEmail = forgotEmail.trim().toLowerCase();
    if (!normalizedEmail || !normalizedEmail.includes("@")) {
      setForgotError("Enter the email linked to your BGSC account.");
      return;
    }

    setForgotLoading(true);
    setForgotError(null);
    try {
      if (!onForgotPassword) throw new Error("Password recovery is unavailable.");
      await onForgotPassword(normalizedEmail);
      setForgotEmail(normalizedEmail);
      setForgotSent(true);
    } catch (err) {
      setForgotError(err instanceof Error ? err.message : "Could not send the reset code. Try again.");
    } finally {
      setForgotLoading(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await sendResetCode();
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (forgotOtp.length !== 6) {
      setForgotError("Enter the 6-digit code from the email.");
      return;
    }
    if (forgotPassword.length < 8) {
      setForgotError("Passwords must be at least 8 characters.");
      return;
    }
    if (forgotPassword !== forgotPasswordConfirm) {
      setForgotError("The passwords do not match.");
      return;
    }

    setForgotLoading(true);
    setForgotError(null);
    try {
      if (!onResetPassword) throw new Error("Password recovery is unavailable.");
      await onResetPassword({ email: forgotEmail, otp: forgotOtp, newPassword: forgotPassword });
      setForgotSuccess(true);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not reset the password. Try again.";
      setForgotError(
        message === "invalid_or_expired_code"
          ? "That code is incorrect or has expired. Request a new code and try again."
          : message
      );
      setForgotOtp("");
    } finally {
      setForgotLoading(false);
    }
  };

  const openForgotModal = () => {
    setForgotEmail(email.trim() || defaultEmail);
    setForgotError(null);
    setForgotSent(false);
    setForgotSuccess(false);
    setShowForgotModal(true);
  };

  return (
    <div
      onMouseMove={handleGlobalMouseMove}
      className={cn(
        "relative min-h-screen w-full bg-[#03060f] text-white flex flex-col items-center justify-center overflow-x-hidden px-4 py-8 select-none",
        className
      )}
    >
      <CosmicStarfield />

      {/* Planetary Horizon Glow */}
      <div className="absolute -bottom-52 left-1/2 -translate-x-1/2 w-[160vw] max-w-[1800px] h-[520px] pointer-events-none z-0">
        <div
          className="w-full h-full rounded-[100%]"
          style={{
            background: "radial-gradient(ellipse at 50% 100%, rgba(249, 115, 22, 0.9) 0%, rgba(224, 102, 70, 0.75) 20%, rgba(67, 142, 145, 0.4) 45%, transparent 75%)",
            filter: "blur(32px)",
          }}
        />
      </div>

      <div className="relative z-10 w-full max-w-5xl flex items-center justify-center my-auto">
        {/* Parallax Astronaut */}
        <motion.div
          animate={{ x: mousePos.x * 1.5, y: mousePos.y * 1.5 }}
          transition={{ type: "spring", damping: 30, stiffness: 60 }}
          className="hidden lg:block absolute left-6 xl:left-16 top-1/2 -translate-y-[62%] pointer-events-none z-20"
        >
          <motion.div
            animate={{ y: [-10, 12, -10], rotate: [-2, 2, -2] }}
            transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
            className="relative"
          >
            <img src={astronautSrc} alt="Cosmic Explorer" className="w-44 xl:w-48 h-auto drop-shadow-[0_15px_30px_rgba(0,0,0,0.85)]" draggable={false} />
            <motion.div
              animate={{ scale: [0.85, 1.25, 0.85], opacity: [0.7, 1, 0.7] }}
              transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
              className="absolute -right-3 top-1/2 -translate-y-1/2"
            >
              <SparkleStar className="w-6 h-6 text-[#ff4bb8] drop-shadow-[0_0_12px_#ff4bb8]" />
            </motion.div>
          </motion.div>
        </motion.div>

        {/* Central Sign In Form Container */}
        <div className="relative z-10 w-full max-w-[440px] mx-auto flex flex-col items-center">
          {/* Mobile Identity Context (shown when astronaut is hidden) */}
          <div className="lg:hidden flex flex-col items-center text-center mb-4">
            <span className="text-xs uppercase tracking-widest text-amber-400 font-bold">BGSC Platform</span>
            <span className="text-xs text-neutral-400 mt-0.5">Collegiate Sports & Esports OS</span>
          </div>

          {/* Central Sign In Form Card */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="w-full flex flex-col items-center p-6 sm:p-8 rounded-2xl border border-white/12 bg-black/40 backdrop-blur-xl shadow-2xl"
          >
          {onBackToLanding && (
            <button
              type="button"
              onClick={onBackToLanding}
              className="self-start text-sm text-white/40 hover:text-white/70 transition-colors mb-3 cursor-pointer"
            >
              &larr; Home
            </button>
          )}

          <div className="flex flex-col items-center mb-6 text-center">
            <div className="flex items-center gap-2.5 mb-2">
              <img src="/bgsc-logo.png" alt="BGSC" className="w-11 h-11 drop-shadow-[0_0_14px_rgba(245,158,11,0.35)] object-contain shrink-0 select-none" draggable={false} />
              <span className="text-2xl font-black tracking-tight text-white">BGSC</span>
            </div>
            <h1 className="text-3xl sm:text-[34px] font-black tracking-tight text-white">{title}</h1>
            {subtitle && <p className="text-xs sm:text-sm text-neutral-400 mt-1 font-medium">{subtitle}</p>}
          </div>

          <AnimatePresence>
            {errorMessage && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="w-full mb-4 p-3 rounded-xl bg-rose-950/70 border border-rose-500/40 text-rose-200 text-xs flex items-center justify-between shadow-lg"
              >
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
                  <span>{errorMessage}</span>
                </div>
                {onClearError && (
                  <button type="button" onClick={onClearError} className="p-1 hover:bg-white/10 rounded text-rose-300">
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          <form onSubmit={handleSubmit} className="w-full flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="space-email" className="text-xs font-semibold text-neutral-200">
                Username or Email
              </label>
              <GlassInput
                id="space-email"
                type="text"
                required
                autoComplete="username"
                placeholder="coordinator@bgsc.in or username"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errorMessage) onClearError?.();
                }}
                variant={glassVariant}
                isError={Boolean(errorMessage)}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="space-password" className="text-xs font-semibold text-neutral-200">
                Password
              </label>
              <GlassInput
                id="space-password"
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                placeholder="••••••••••••"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errorMessage) onClearError?.();
                }}
                variant={glassVariant}
                isError={Boolean(errorMessage)}
                rightElement={
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="p-1 text-neutral-400 hover:text-neutral-200"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4 text-amber-400" /> : <Eye className="w-4 h-4" />}
                  </button>
                }
              />
            </div>

            <div className="flex items-center justify-between gap-3 text-xs pt-0.5">
              <label className="flex items-center gap-2 cursor-pointer select-none text-neutral-300">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={rememberMe}
                  onClick={() => setRememberMe(!rememberMe)}
                  className={cn(
                    "w-4 h-4 rounded border flex items-center justify-center transition-all",
                    rememberMe ? "bg-amber-400 border-amber-400 text-black" : "border-neutral-600 bg-white/5"
                  )}
                >
                  {rememberMe && <Check className="w-3 h-3 stroke-[3]" />}
                </button>
                <span>Keep me signed in</span>
              </label>
              <button
                type="button"
                onClick={openForgotModal}
                className="text-neutral-300 hover:text-amber-400 transition-colors"
              >
                Forgot password?
              </button>
            </div>

            <motion.button
              type="submit"
              disabled={isLoading || isSuccess}
              whileTap={{ scale: 0.98 }}
              className={cn(
                "w-full h-12 mt-1 rounded-xl font-bold text-sm tracking-wide transition-all flex items-center justify-center shadow-lg",
                isSuccess
                  ? "bg-emerald-600 text-white"
                  : "bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-neutral-950 font-black shadow-[0_4px_20px_rgba(245,158,11,0.3)]"
              )}
            >
              <AnimatePresence mode="wait">
                {isLoading ? (
                  <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-neutral-950" />
                    <span>Signing in...</span>
                  </motion.div>
                ) : isSuccess ? (
                  <motion.div key="success" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex items-center gap-2 text-white">
                    <Check className="w-4 h-4 stroke-[3]" />
                    <span>Success!</span>
                  </motion.div>
                ) : (
                  <motion.div key="text" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex items-center gap-2">
                    <span>Sign In</span>
                    <Sparkles className="w-4 h-4 text-neutral-950" />
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.button>

            <div className="text-center text-xs text-neutral-400 mt-0.5">
              <span>Need privileges? </span>
              <button type="button" onClick={onSignUp} className="text-amber-400 font-bold hover:underline">
                Request Access
              </button>
            </div>
          </form>
        </motion.div>
        </div>
      </div>

      <AnimatePresence>
        {showForgotModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
            role="dialog"
            aria-modal="true"
            aria-labelledby="forgot-password-title"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative w-full max-w-md p-6 rounded-2xl bg-[#090d1a] border border-white/15 text-white shadow-2xl"
            >
              <button
                type="button"
                onClick={closeForgotModal}
                aria-label="Close password recovery"
                className="absolute top-4 right-4 p-1 text-neutral-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
              <h2 id="forgot-password-title" className="text-lg font-bold mb-2">Password recovery</h2>

              {forgotSuccess ? (
                <div className="space-y-4">
                  <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
                    <Check className="w-4 h-4" />
                    <span>Password updated. Sign in with your new password.</span>
                  </div>
                  <button
                    type="button"
                    onClick={closeForgotModal}
                    className="w-full h-11 rounded-xl bg-amber-400 text-neutral-950 font-bold text-xs uppercase tracking-wider"
                  >
                    Return to sign in
                  </button>
                </div>
              ) : !forgotSent ? (
                <form onSubmit={handleForgotSubmit} className="flex flex-col gap-3">
                  <p className="text-xs text-neutral-400">We will email a 6-digit code to reset your password.</p>
                  <GlassInput
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="name@bgsc.in"
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    variant={glassVariant}
                    isError={Boolean(forgotError)}
                  />
                  {forgotError && <p className="text-xs text-red-300">{forgotError}</p>}
                  <button
                    type="submit"
                    disabled={forgotLoading}
                    className="w-full h-11 rounded-xl bg-amber-400 text-neutral-950 font-bold text-xs uppercase tracking-wider disabled:opacity-60"
                  >
                    {forgotLoading ? "Sending..." : "Send reset code"}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleResetSubmit} className="flex flex-col gap-3">
                  <p className="text-xs text-neutral-400">
                    If an account exists for <span className="text-neutral-200">{forgotEmail}</span>, a code is on its way.
                  </p>
                  <GlassInput
                    type="text"
                    inputMode="numeric"
                    required
                    maxLength={6}
                    autoComplete="one-time-code"
                    placeholder="6-digit code"
                    value={forgotOtp}
                    onChange={(e) => setForgotOtp(e.target.value.replace(/\D/g, ""))}
                    variant={glassVariant}
                    isError={Boolean(forgotError)}
                  />
                  <GlassInput
                    type="password"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    placeholder="New password"
                    value={forgotPassword}
                    onChange={(e) => setForgotPassword(e.target.value)}
                    variant={glassVariant}
                    isError={Boolean(forgotError)}
                  />
                  <GlassInput
                    type="password"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    placeholder="Confirm new password"
                    value={forgotPasswordConfirm}
                    onChange={(e) => setForgotPasswordConfirm(e.target.value)}
                    variant={glassVariant}
                    isError={Boolean(forgotError)}
                  />
                  {forgotError && <p className="text-xs text-red-300">{forgotError}</p>}
                  <button
                    type="submit"
                    disabled={forgotLoading}
                    className="w-full h-11 rounded-xl bg-amber-400 text-neutral-950 font-bold text-xs uppercase tracking-wider disabled:opacity-60"
                  >
                    {forgotLoading ? "Updating..." : "Reset password"}
                  </button>
                  <button
                    type="button"
                    disabled={forgotLoading}
                    onClick={() => void sendResetCode()}
                    className="text-xs text-neutral-400 hover:text-amber-400 disabled:opacity-60"
                  >
                    Resend code
                  </button>
                </form>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default SpaceLogin;
