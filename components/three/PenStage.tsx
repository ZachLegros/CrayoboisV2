"use client";

import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { preload } from "react-dom";
import { findCutout } from "@/components/pen/cutouts";
import Pen from "@/components/pen/Pen";
import {
  createPenScene,
  type PenController,
  supportsWebGLPen,
} from "@/components/three/pen-scene";
import { catalogName } from "@/lib/catalog-names";
import { cn } from "@/lib/utils";

// Contract for the 3D pen stage. The home page owns the WebGL implementation
// (components/three/*); every other page (custom order, model picker) only
// relies on this props shape.
export type PenHardware = { name: string; color: string; image: string };

export type PenStageProps = {
  // Tile of wood grain, see getGrainUrl
  grain: string;
  hardware: PenHardware;
  // Change to replay the "turning" animation (e.g. when the wood changes)
  spinKey?: string;
  // Drag to turn the pen around its long axis (default true)
  interactive?: boolean;
  // Gentle idle sway (default true)
  autoRotate?: boolean;
  // "auto" (default): WebGL for large stages, crisp SVG for small ones.
  // "webgl": always try WebGL (still falls back to SVG if unsupported).
  // "svg": never load WebGL (use for small cards and thumbnails).
  mode?: "auto" | "webgl" | "svg";
  // Classes for the outer wrapper; give it a size (e.g. h-64 w-full)
  className?: string;
  // Describes the pen; the canvas is hidden from assistive tech without it
  label?: string;
};

const MIN_WIDTH = 320;
const MIN_HEIGHT = 140;
const KEY_STEP = (Math.PI * 2) / 9;

/**
 * Shows the pen with the chosen wood grain in place of the hardware's wood.
 * Uses a WebGL scene when available; otherwise (SSR, no JS, no WebGL, reduced
 * motion, small stages, kits without a 3D model) falls back to the
 * SVG pen built from the same photos.
 */
export default function PenStage(props: PenStageProps) {
  const {
    grain,
    hardware,
    spinKey,
    interactive = true,
    autoRotate = true,
    mode = "auto",
    className,
    label,
  } = props;
  // Before the thumbnails of the other woods
  if (mode !== "svg") preload(grain, { as: "image", fetchPriority: "high" });

  const t = useTranslations("customOrder");
  const locale = useLocale();
  const fallbackHint = t("rotateHint");

  const wrapperRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const controllerRef = useRef<PenController | null>(null);
  const latestRef = useRef({ grain, autoRotate });
  latestRef.current = { grain, autoRotate };

  // liveCapable: WebGL is allowed for this stage right now.
  // svgOnly: stick to SVG (mode="svg", reduced motion, small stage, kit without
  // a 3D model, or a runtime failure).
  const [liveCapable, setLiveCapable] = useState(false);
  const [svgOnly, setSvgOnly] = useState(false);
  const [webgl, setWebgl] = useState(false); // first frame painted
  const [reduced, setReduced] = useState(false);
  const [dragging, setDragging] = useState(false);
  const capabilityRef = useRef({ mode, hardware });
  const svgOnlyRef = useRef(false);

  // --- Capability, size and reduced-motion checks (live) --------------------
  const hardwareKey = `${hardware.name}|${hardware.color}|${hardware.image}`;
  useEffect(() => {
    capabilityRef.current = { mode, hardware };
    const wrapper = wrapperRef.current;
    if (!wrapper) return;

    // New stage or hardware: start from a clean slate
    svgOnlyRef.current = false;
    setSvgOnly(false);
    setLiveCapable(false);
    setWebgl(false);

    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    let webglOk: boolean | null = null;
    const checkWebGL = () => {
      if (webglOk !== null) return webglOk;
      try {
        const probe = document.createElement("canvas");
        const gl = (probe.getContext("webgl2") ||
          probe.getContext("webgl")) as WebGLRenderingContext | null;
        webglOk = Boolean(gl && !gl.isContextLost());
        gl?.getExtension("WEBGL_lose_context")?.loseContext();
      } catch {
        webglOk = false;
      }
      return webglOk;
    };

    let wasReduced = false;
    const pinSvgOnly = () => {
      svgOnlyRef.current = true;
      setSvgOnly(true);
      setLiveCapable(false);
    };

    const evaluate = () => {
      const cur = capabilityRef.current;
      if (cur.mode === "svg") return pinSvgOnly();
      if (!supportsWebGLPen(cur.hardware)) return pinSvgOnly();
      if (mq.matches) {
        wasReduced = true;
        setReduced(true);
        return pinSvgOnly();
      }
      if (wasReduced) {
        // Motion came back: allow the scene to start again
        wasReduced = false;
        svgOnlyRef.current = false;
        setSvgOnly(false);
      }
      setReduced(false);
      if (svgOnlyRef.current) {
        setLiveCapable(false);
        return;
      }
      const w = wrapper.clientWidth;
      const h = wrapper.clientHeight;
      const bigEnough = w >= MIN_WIDTH && h >= MIN_HEIGHT;
      if (cur.mode === "auto" && !bigEnough) {
        // Small stage: stay SVG (no Three.js download) until it grows
        setLiveCapable(false);
        return;
      }
      if (!checkWebGL()) return pinSvgOnly();
      setLiveCapable(true);
    };

    evaluate();
    const ro = new ResizeObserver(evaluate);
    ro.observe(wrapper);
    mq.addEventListener("change", evaluate);
    return () => {
      ro.disconnect();
      mq.removeEventListener("change", evaluate);
    };
  }, [mode, hardwareKey]);

  // --- Create the scene when allowed, tear it down on any change ------------
  useEffect(() => {
    if (!liveCapable || svgOnly) return;
    const host = hostRef.current;
    if (!host) return;
    let active = true;
    const { grain: initialGrain } = latestRef.current;

    createPenScene(host, {
      grain: initialGrain,
      hardware,
      getAutoRotate: () => latestRef.current.autoRotate,
      getReducedMotion: () =>
        window.matchMedia("(prefers-reduced-motion: reduce)").matches,
      onFail: () => {
        if (!active) return;
        active = false;
        controllerRef.current?.dispose();
        controllerRef.current = null;
        svgOnlyRef.current = true;
        setWebgl(false);
        setLiveCapable(false);
        setSvgOnly(true);
      },
    }).then(
      (ctrl) => {
        if (!active || !ctrl) {
          ctrl?.dispose();
          return;
        }
        controllerRef.current = ctrl;
        setWebgl(true);
      },
      () => {
        if (!active) return;
        active = false;
        svgOnlyRef.current = true;
        setWebgl(false);
        setLiveCapable(false);
        setSvgOnly(true);
      },
    );

    return () => {
      active = false;
      controllerRef.current?.dispose();
      controllerRef.current = null;
      setWebgl(false);
    };
  }, [liveCapable, svgOnly, hardwareKey]);

  // --- Grain and spinKey updates on the live scene --------------------------
  const grainRef = useRef(grain);
  useEffect(() => {
    if (grainRef.current === grain) return;
    grainRef.current = grain;
    controllerRef.current?.setGrain(grain);
  }, [grain]);

  const spinRef = useRef(spinKey);
  useEffect(() => {
    if (spinRef.current === spinKey) return;
    spinRef.current = spinKey;
    controllerRef.current?.spin();
  }, [spinKey]);

  // --- Pointer, keyboard, double click --------------------------------------
  const drag = useRef<{ id: number | null; x: number; active: boolean }>({
    id: null,
    x: 0,
    active: false,
  });

  const onPointerDown = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (!interactive) return;
      if (event.pointerType === "mouse" && event.button !== 0) return;
      drag.current = { id: event.pointerId, x: event.clientX, active: true };
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // Safari can refuse capture on touch; dragging still works without it
      }
      controllerRef.current?.dragStart();
      setDragging(true);
    },
    [interactive],
  );

  const onPointerMove = useCallback((event: React.PointerEvent<HTMLDivElement>) => {
    if (!controllerRef.current) return;
    const node = wrapperRef.current;
    if (node && !drag.current.active) {
      const rect = node.getBoundingClientRect();
      const nx = ((event.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      const ny = ((event.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
      controllerRef.current.parallax(nx, ny);
    }
    if (!drag.current.active || event.pointerId !== drag.current.id) return;
    const dx = event.clientX - drag.current.x;
    drag.current.x = event.clientX;
    controllerRef.current?.dragBy(dx);
  }, []);

  const endDrag = useCallback((event?: React.PointerEvent<HTMLDivElement>) => {
    if (!drag.current.active) return;
    if (event && drag.current.id !== null && event.pointerId !== drag.current.id)
      return;
    drag.current = { id: null, x: 0, active: false };
    controllerRef.current?.dragEnd();
    setDragging(false);
  }, []);

  const onDoubleClick = useCallback(() => {
    controllerRef.current?.resetView();
  }, []);

  const onKeyDown = useCallback((event: React.KeyboardEvent) => {
    const ctrl = controllerRef.current;
    if (!ctrl) return;
    if (event.key === "ArrowRight" || event.key === "ArrowUp") {
      event.preventDefault();
      ctrl.rotateBy(KEY_STEP);
    } else if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
      event.preventDefault();
      ctrl.rotateBy(-KEY_STEP);
    } else if (event.key === "Home") {
      event.preventDefault();
      ctrl.resetView();
    }
  }, []);

  const showWebgl = webgl && liveCapable && !svgOnly;
  const cutout = findCutout(hardware);
  const labelText = interactive ? (label ?? fallbackHint) : label;

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: drag surface around a decorative canvas
    // biome-ignore lint/a11y/useAriaPropsSupportedByRole: exposed as a labelled group when interactive
    <div
      ref={wrapperRef}
      data-pen-stage={showWebgl ? "webgl" : "fallback"}
      data-pen-reduced={reduced ? "" : undefined}
      role={interactive ? "group" : undefined}
      aria-label={interactive ? labelText : label}
      tabIndex={interactive ? 0 : undefined}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onPointerLeave={(event) => {
        if (drag.current.active) return;
        controllerRef.current?.parallax(0, 0);
        void event;
      }}
      onDoubleClick={onDoubleClick}
      onKeyDown={interactive ? onKeyDown : undefined}
      className={cn(
        "relative flex touch-pan-y select-none items-center justify-center",
        interactive && (dragging ? "cursor-grabbing" : "cursor-grab"),
        className,
      )}
    >
      {/* SVG pen: SSR, first paint and every fallback. Hidden as soon as the
          canvas has a painted frame (no long double exposure) */}
      <div
        aria-hidden={showWebgl ? true : undefined}
        className={cn(
          "pointer-events-none w-full",
          showWebgl ? "invisible opacity-0" : "opacity-100",
        )}
      >
        <Pen
          key={spinKey ?? grain}
          grain={grain}
          hardware={hardware}
          label={showWebgl ? undefined : label}
          className={autoRotate && !reduced ? "animate-float" : undefined}
        />
      </div>

      {/* WebGL host: the canvas is appended by the scene once painted */}
      {/* biome-ignore lint/a11y/useAriaPropsSupportedByRole: labelled as an image only when a label is given */}
      <div
        ref={hostRef}
        role={label ? "img" : undefined}
        aria-label={showWebgl && label ? label : undefined}
        aria-hidden={showWebgl && !label ? true : undefined}
        data-ready={showWebgl ? "" : undefined}
        className={cn(
          "pointer-events-none absolute inset-0",
          showWebgl ? "pen-canvas-ready" : "opacity-0",
        )}
      />
      {!cutout && (
        <span className="sr-only">{catalogName(hardware.name, locale)}</span>
      )}
      <style>{`
        @keyframes pen-canvas-settle { from { transform: scale(1.015); } to { transform: none; } }
        .pen-canvas-ready { opacity: 1; animation: pen-canvas-settle 260ms ease-out both; }
      `}</style>
    </div>
  );
}
