import React, { useEffect, useRef, useState } from 'react';
import { AbsoluteFill, Easing, Img, continueRender, delayRender, interpolate, staticFile, useCurrentFrame, random } from 'remotion';

export const W = 1080, H = 1920, FPS = 30;
export const C = { black: '#0A0A0A', white: '#FFFFFF', g1: '#1A1A1A', g2: '#8A8A8A', g3: '#EDEDED', coral: '#F34949' };
export const UI = "'Creato Display', system-ui, sans-serif";
export const DISPLAY = "'Jack Pirate', serif";
export const IO = Easing.bezier(0.65, 0, 0.35, 1); // punch-ins and moves
export const EXPO = Easing.bezier(0.16, 1, 0.3, 1); // entrances
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
export const lerp = (f: number, a: number[], b: number[], ease = IO) => interpolate(f, a, b, { ...clamp, easing: ease });

/** Site screenshots: 393 css px wide at 3x. Shown full-bleed at 1080 wide, so 1 css px = K output px. */
export const K = W / 393;

export const Fonts: React.FC = () => (
  <style>{`
    @font-face { font-family: 'Creato Display'; src: url('${staticFile('fonts/creato-display-medium.woff2')}') format('woff2'); font-weight: 500; }
    @font-face { font-family: 'Creato Display'; src: url('${staticFile('fonts/creato-display-bold.woff2')}') format('woff2'); font-weight: 700; }
    @font-face { font-family: 'Creato Display'; src: url('${staticFile('fonts/creato-display-extrabold.woff2')}') format('woff2'); font-weight: 800; }
    @font-face { font-family: 'Creato Display'; src: url('${staticFile('fonts/creato-display-black.woff2')}') format('woff2'); font-weight: 900; }
    @font-face { font-family: 'Jack Pirate'; src: url('${staticFile('fonts/jack-pirate-alt.woff2')}') format('woff2'); }
  `}</style>
);

/** Make sure fonts are in before the first frame renders. */
export const useFontsReady = () => {
  const [h] = useState(() => delayRender('fonts'));
  useEffect(() => {
    const faces = [`500 40px 'Creato Display'`, `800 40px 'Creato Display'`, `900 40px 'Creato Display'`, `40px 'Jack Pirate'`];
    Promise.all(faces.map((f) => document.fonts.load(f))).then(() => continueRender(h)).catch(() => continueRender(h));
  }, [h]);
};

/**
 * A screenshot state, full-bleed. `top` = css px of the page at the top of the frame.
 * Punch-in: zoom from 1 to `zoom` around (fx, fy) output px over frames [zin, zin+12], release at zout.
 */
export const Screen: React.FC<{ src: string; top?: number; zoom?: number; fx?: number; fy?: number; zin?: number; zout?: number; drift?: number }> = ({ src, top = 0, zoom = 1, fx = W / 2, fy = H / 2, zin = 9999, zout = 9999, drift = 0 }) => {
  const f = useCurrentFrame();
  const z = zoom === 1 ? 1 : f < zout ? lerp(f, [zin, zin + 12], [1, zoom]) : lerp(f, [zout, zout + 12], [zoom, 1]);
  const dy = drift ? lerp(f, [0, 90], [0, -drift], Easing.linear) : 0;
  return (
    <AbsoluteFill style={{ background: C.black, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, transform: `scale(${z})`, transformOrigin: `${fx}px ${fy}px` }}>
        <Img src={staticFile(src)} style={{ position: 'absolute', left: 0, top: -top * K + dy, width: W }} />
      </div>
      {/* Scrim behind the label band so type never fights page copy. */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 560, background: 'linear-gradient(180deg, rgba(10,10,10,.88) 0%, rgba(10,10,10,.72) 55%, rgba(10,10,10,0) 100%)' }} />
    </AbsoluteFill>
  );
};

/** Tap indicator: 64px white ring, 70% opacity, grows to 110% and fades over 9 frames. */
export const Tap: React.FC<{ x: number; y: number; at: number }> = ({ x, y, at }) => {
  const f = useCurrentFrame() - at;
  if (f < 0 || f > 9) return null;
  const s = lerp(f, [0, 9], [0.75, 1.1], EXPO), o = lerp(f, [0, 3, 9], [0, 0.7, 0], Easing.linear);
  return <div style={{ position: 'absolute', left: x - 32, top: y - 32, width: 64, height: 64, borderRadius: 999, border: '5px solid white', opacity: o, transform: `scale(${s})`, boxShadow: '0 0 0 2px rgba(0,0,0,.25)' }} />;
};

/** "The contraband box": coral corner brackets, 3px stroke (drawn at 2x for 1080 output legibility: 6px), 16px arms scaled, drawn over 6 frames. */
export const Box: React.FC<{ x: number; y: number; w: number; h: number; at: number; until?: number }> = ({ x, y, w, h, at, until = 99999 }) => {
  const f = useCurrentFrame();
  if (f < at || f > until) return null;
  const k = lerp(f, [at, at + 6], [0, 1], EXPO), arm = 44 * k, sw = 6;
  const corner = (cx: number, cy: number, sx: number, sy: number) => (
    <>
      <div style={{ position: 'absolute', left: sx > 0 ? cx : cx - arm, top: sy > 0 ? cy : cy - sw, width: arm, height: sw, background: C.coral }} />
      <div style={{ position: 'absolute', left: sx > 0 ? cx : cx - sw, top: sy > 0 ? cy : cy - arm, width: sw, height: arm, background: C.coral }} />
    </>
  );
  return <AbsoluteFill>{corner(x, y, 1, 1)}{corner(x + w, y, -1, 1)}{corner(x, y + h, 1, -1)}{corner(x + w, y + h, -1, -1)}</AbsoluteFill>;
};

/** Stamp-in entrance: scale 108% -> 100% over 4 frames, opacity 0 -> 1 over 2. Exit: 4-frame fade. */
export const Stamp: React.FC<{ at: number; out?: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ at, out = 99999, children, style }) => {
  const f = useCurrentFrame();
  if (f < at || f > out + 4) return null;
  const s = lerp(f, [at, at + 4], [1.08, 1], EXPO), o = Math.min(lerp(f, [at, at + 2], [0, 1], Easing.linear), lerp(f, [out, out + 4], [1, 0], Easing.linear));
  return <div style={{ position: 'absolute', transform: `scale(${s})`, opacity: o, ...style }}>{children}</div>;
};

/** Mask wipe up for a line of type. */
export const Wipe: React.FC<{ at: number; out?: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ at, out = 99999, children, style }) => {
  const f = useCurrentFrame();
  if (f < at || f > out + 4) return null;
  const y = lerp(f, [at, at + 8], [100, 0], EXPO), o = lerp(f, [out, out + 4], [1, 0], Easing.linear);
  return <div style={{ position: 'absolute', overflow: 'hidden', opacity: o, ...style }}><div style={{ transform: `translateY(${y}%)` }}>{children}</div></div>;
};

/** Typewriter for manifest lines (no cursor). */
export const Type: React.FC<{ at: number; text: string; cps?: number; style?: React.CSSProperties }> = ({ at, text, cps = 28, style }) => {
  const f = useCurrentFrame();
  const n = Math.max(0, Math.floor(((f - at) / FPS) * cps));
  return <div style={style}>{text.slice(0, n)}<span style={{ opacity: 0 }}>{text.slice(n)}</span></div>;
};

/** Label: UI grotesk, uppercase, tracked, white on a black bar at .85. */
export const Label: React.FC<{ children: React.ReactNode; size?: number; light?: boolean; style?: React.CSSProperties }> = ({ children, size = 32, light, style }) => (
  <div style={{ display: 'inline-block', fontFamily: UI, fontWeight: 800, fontSize: size, letterSpacing: '0.1em', textTransform: 'uppercase', lineHeight: 1.25, padding: '14px 22px', background: light ? 'rgba(255,255,255,.92)' : 'rgba(10,10,10,.85)', color: light ? C.black : C.white, ...style }}>{children}</div>
);

/** A big number card element: number 96-140px + label underneath. */
export const Big: React.FC<{ n: string; sub: string; coral?: boolean }> = ({ n, sub, coral }) => (
  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 6 }}>
    <div style={{ fontFamily: UI, fontWeight: 900, fontSize: 140, lineHeight: 0.95, color: coral ? C.coral : C.white, background: 'rgba(10,10,10,.85)', padding: '18px 26px 10px', letterSpacing: '-0.01em' }}>{n}</div>
    <Label size={30}>{sub}</Label>
  </div>
);

/** Film grain, ~3.5%: animated turbulence. */
export const Grain: React.FC = () => {
  const f = useCurrentFrame();
  const seed = Math.floor(random(`g${f}`) * 1000);
  return (
    <AbsoluteFill style={{ pointerEvents: 'none', opacity: 0.035, mixBlendMode: 'overlay' }}>
      <svg width={W} height={H}><filter id={`n${f}`}><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={seed} stitchTiles="stitch" /><feColorMatrix type="saturate" values="0" /></filter><rect width={W} height={H} filter={`url(#n${f})`} /></svg>
    </AbsoluteFill>
  );
};

/** Cache of loaded images for the halftone canvas. */
const cache = new Map<string, Promise<HTMLImageElement>>();
const load = (src: string) => {
  if (!cache.has(src)) cache.set(src, new Promise((ok, no) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = no; i.src = staticFile(src); }));
  return cache.get(src)!;
};

/**
 * Halftone render of an image laid out like <Screen> or "cover" art.
 * cell: dot grid in px; amount: 0 = clean image, 1 = pure halftone. dots grow with darkness (ink on paper) or brightness on black.
 */
export const Halftone: React.FC<{ src: string; cell: number; amount: number; fit?: 'screen' | 'cover'; top?: number; scale?: number; ox?: number; oy?: number; reveal?: number }> = ({ src, cell, amount, fit = 'screen', top = 0, scale = 1, ox = 0, oy = 0, reveal = 1 }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [h] = useState(() => delayRender('ht ' + src));
  useEffect(() => { load(src).then((i) => { setImg(i); continueRender(h); }).catch(() => continueRender(h)); }, [src, h]);
  useEffect(() => {
    const cv = ref.current; if (!cv || !img) return;
    const ctx = cv.getContext('2d')!;
    // 1. Lay the image out into an offscreen canvas at output size.
    const off = document.createElement('canvas'); off.width = W; off.height = H; const o = off.getContext('2d')!;
    o.fillStyle = C.black; o.fillRect(0, 0, W, H);
    if (fit === 'screen') { const w = W, hh = (img.height / img.width) * W; o.drawImage(img, 0, -top * K, w, hh); }
    else { const s = Math.max(W / img.width, H / img.height) * scale; const w = img.width * s, hh = img.height * s; o.drawImage(img, (W - w) / 2 + ox, (H - hh) / 2 + oy, w, hh); }
    ctx.clearRect(0, 0, W, H);
    // 2. Clean image underneath, fading out as the halftone takes over.
    ctx.globalAlpha = 1 - amount; ctx.drawImage(off, 0, 0); ctx.globalAlpha = 1;
    if (amount <= 0.001) return;
    const data = o.getImageData(0, 0, W, H).data;
    ctx.globalAlpha = amount;
    ctx.fillStyle = C.black; ctx.fillRect(0, 0, W, H);
    for (let y = cell / 2; y < H; y += cell) for (let x = cell / 2; x < W; x += cell) {
      const i = (Math.floor(y) * W + Math.floor(x)) * 4; const r = data[i], g = data[i + 1], b = data[i + 2];
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      if (lum > 0.93 && Math.max(r, g, b) - Math.min(r, g, b) < 12) continue; // studio-white backdrop stays black: dots only on the garment
      const rad = (cell / 2) * 1.05 * Math.sqrt(lum) * reveal;
      if (rad < 0.4) continue;
      ctx.fillStyle = `rgb(${r},${g},${b})`; ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }, [img, cell, amount, fit, top, scale, ox, oy, reveal]);
  return <canvas ref={ref} width={W} height={H} style={{ position: 'absolute', inset: 0 }} />;
};

/** Hook / headline type: 72px grotesk, white with a soft shadow, one optional display word. */
export const Hook: React.FC<{ children: React.ReactNode; size?: number; style?: React.CSSProperties }> = ({ children, size = 76, style }) => (
  <div style={{ fontFamily: UI, fontWeight: 900, fontSize: size, lineHeight: 1.05, color: C.white, textTransform: 'uppercase', letterSpacing: '0.01em', textShadow: '0 4px 30px rgba(0,0,0,.65)', ...style }}>{children}</div>
);
export const Pirate: React.FC<{ children: React.ReactNode; coral?: boolean; size?: number }> = ({ children, coral = true, size }) => (
  <span style={{ fontFamily: DISPLAY, textTransform: 'none', color: coral ? C.coral : C.white, fontWeight: 400, fontSize: size ? size : '1.18em', letterSpacing: 0 }}>{children}</span>
);
