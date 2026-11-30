"use client";
/* eslint-disable react-hooks/immutability -- the texture is re-uploaded from inside useFrame by design */

import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";

/**
 * Logical size of a drawing canvas. Screens are supersampled (backing store = size x scale), but draw code keeps
 * working in the logical units it was written for.
 */
export function logicalSize(ctx: CanvasRenderingContext2D) {
  const c = ctx.canvas;
  return { W: Number(c.dataset.w) || c.width, H: Number(c.dataset.h) || c.height };
}

/** `scale` > 1 supersamples: a screen shown large on a 2-3x display needs more pixels than its layout size. */
export function canvasTexture(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void, scale = 1) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  canvas.dataset.w = String(w);
  canvas.dataset.h = String(h);
  const ctx = canvas.getContext("2d")!;
  // logos and photos drawn into screens are downscaled; the default "low" quality aliases them
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  draw(ctx);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return { tex, ctx, canvas };
}

/** A redrawable screen: `draw` runs only when `key` changes, then the texture is re-uploaded. */
export function useScreen(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
  key: () => string,
  scale = 1
) {
  const screen = useMemo(() => canvasTexture(w, h, () => {}, scale), [w, h, scale]);
  const last = useRef("");
  const drawRef = useRef(draw);
  useLayoutEffect(() => {
    drawRef.current = draw;
  });
  useLayoutEffect(() => {
    // webfonts load after first paint; redraw once they are ready so canvas text uses Archivo / JetBrains Mono
    document.fonts?.ready.then(() => (last.current = ""));
  }, []);
  useFrame(({ gl }) => {
    const k = key();
    if (k === last.current) return;
    last.current = k;
    // screens are seen at a slant: take all the anisotropy the GPU offers (the 8 above is the static-texture default)
    screen.tex.anisotropy = Math.min(16, gl.capabilities.getMaxAnisotropy());
    screen.ctx.setTransform(scale, 0, 0, scale, 0, 0);
    drawRef.current(screen.ctx);
    screen.tex.needsUpdate = true;
  });
  return screen.tex;
}

/** One state of a layered screen: drawn once, then only faded (and optionally slid) on the GPU. */
export type ScreenLayer = {
  draw: (ctx: CanvasRenderingContext2D) => void;
  /** 0..1 each frame; 1 for the base layer */
  opacity: () => number;
  /** brightness multiplier, 0..1 (dims toward black without a redraw) */
  tint?: () => number;
  /** slide down by this many logical px (the texture shifts inside the fixed screen shape) */
  slide?: () => number;
};

/**
 * A screen whose animation is a crossfade between fixed states. Every state is drawn once into its own texture
 * (and again only when the minute changes or the webfonts land); scrolling then changes only material opacity,
 * colour and texture offset. The old single-canvas screens redrew and re-uploaded a 1-1.4 megapixel texture (with
 * mipmaps) on every animation step, which stalled the GPU queue on phones and integrated graphics mid-scroll.
 */
export function useLayeredScreen(w: number, h: number, layers: ScreenLayer[], scale = 1) {
  const textures = useMemo(() => layers.map(() => canvasTexture(w, h, () => {}, scale)), [w, h, scale, layers.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const mats = useMemo(
    () =>
      textures.map(
        (t, i) =>
          Object.assign(new THREE.MeshBasicMaterial({ map: t.tex, toneMapped: false, transparent: true, depthWrite: i === 0 }), {
            userData: { layered: true, layerFade: 1 },
          }),
      ),
    [textures],
  );
  const layersRef = useRef(layers);
  useLayoutEffect(() => {
    layersRef.current = layers;
  });
  const stamp = useRef("");
  // layers still to (re)draw; one per frame, so a chapter mounting mid-scroll never uploads several at once
  const pending = useRef<number[]>([]);
  useLayoutEffect(() => {
    // fonts not loaded yet: draw again once they are, so canvas text uses Archivo / JetBrains Mono
    if (document.fonts && document.fonts.status !== "loaded") document.fonts.ready.then(() => (stamp.current = ""));
  }, []);
  useFrame(({ gl }) => {
    const minute = String(new Date().getMinutes());
    if (minute !== stamp.current) {
      stamp.current = minute;
      pending.current = textures.map((_, i) => i);
    }
    const i = pending.current.shift();
    if (i !== undefined) {
      const t = textures[i];
      t.tex.anisotropy = Math.min(16, gl.capabilities.getMaxAnisotropy());
      t.ctx.setTransform(1, 0, 0, 1, 0, 0);
      t.ctx.clearRect(0, 0, t.canvas.width, t.canvas.height);
      t.ctx.setTransform(scale, 0, 0, scale, 0, 0);
      t.ctx.globalAlpha = 1;
      layersRef.current[i].draw(t.ctx);
      t.tex.needsUpdate = true;
    }
    layersRef.current.forEach((l, i) => {
      const m = mats[i];
      // Layer3D's dissolve (as the camera dives past this part) multiplies in through userData.layerFade
      const o = l.opacity() * (m.userData.layerFade as number);
      m.opacity = o;
      m.visible = o > 0.004;
      const k = l.tint ? l.tint() : 1;
      m.color.setScalar(k);
      if (l.slide) textures[i].tex.offset.y = l.slide() / h;
    });
  });
  return mats;
}
