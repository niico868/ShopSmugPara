import { useEffect, useRef, type MutableRefObject } from 'react'
import { cx } from '../lib/format'

/**
 * Live brand-colour light drawn with a small WebGL shader (no images, no libraries).
 * - `silk`: a glossy satin ribbon in terracotta and coral red, folding slowly (after grainient.supply "Glossy 04").
 *   Owner, 20 Dec 2026: not as a full hero background, only seen through the hero pattern's icons (a CSS mask).
 * - `footer`: the footer glow. A wave of terracotta light rising from the bottom edge; its crest and a soft coral
 *   halo lean towards the mouse or finger (inspired by the Tagion footer on Dribbble, owner 20 Dec 2026).
 * It only draws while it's on screen and the tab is visible. With reduced motion it draws one still frame.
 * If WebGL isn't available the canvas stays empty and the CSS gradient on the wrapper (`.glow-fallback-*`) shows.
 */

const VERT = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`

const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uMouse;   // 0..1, y measured from the bottom
uniform float uPower;  // 0..1, how far the footer has risen
uniform float uMode;   // 0 = silk, 1 = footer
uniform float uPx;     // drawing pixels per CSS pixel

const vec3 INK    = vec3(0.030, 0.016, 0.014);
const vec3 TERRA_D= vec3(0.36, 0.11, 0.06);   // deep terracotta  #5C1C0F
const vec3 TERRA  = vec3(0.78, 0.36, 0.22);   // terracotta       #C75C38
const vec3 CORAL  = vec3(0.953, 0.286, 0.286);// brand coral red  #F34949
const vec3 CREAM  = vec3(1.0, 0.87, 0.78);    // warm highlight   #FFDEC7

float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

// The silk ribbon: x is 0..aspect, y is 0..1. Returns the fold height and how much of the ribbon is here.
vec2 silk(vec2 p, float aspect, float t){
  float u = p.x / aspect;
  float centre = 0.60 - 0.30 * u + 0.07 * sin(p.x * 1.6 + t * 0.55) + 0.035 * sin(p.x * 3.4 - t * 0.8);
  centre += 0.04 * exp(-pow((u - uMouse.x) * 3.0, 2.0)) * (uMouse.y - 0.5);
  float w = 0.06 + 0.17 * smoothstep(0.0, 1.0, u);
  float d = (p.y - centre) / w;
  float m = exp(-d * d * 0.9);
  float folds = d * 3.3 + 1.2 * sin(p.x * 2.2 - t * 0.7 + d * 0.9) + 0.45 * sin(p.x * 5.5 + t * 0.9 - d * 1.7);
  return vec2(m * pow(0.5 + 0.5 * sin(folds * 3.14159), 1.6), m);
}

vec3 silkColour(vec2 frag){
  float aspect = uRes.x / uRes.y;
  vec2 p = frag / uRes.y;
  float t = uTime;
  float e = 1.5 / uRes.y;
  vec2 a = silk(p, aspect, t);
  float hx = silk(p + vec2(e, 0.0), aspect, t).x;
  float hy = silk(p + vec2(0.0, e), aspect, t).x;
  vec3 n = normalize(vec3(-(hx - a.x) / e * 0.045, -(hy - a.x) / e * 0.045, 1.0));
  vec3 L = normalize(vec3(-0.45, 0.65, 0.75));
  vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));
  float diff = max(dot(n, L), 0.0);
  float spec = pow(max(dot(n, H), 0.0), 90.0);
  float gloss = pow(max(dot(n, H), 0.0), 22.0);
  float sheen = pow(max(dot(n, H), 0.0), 6.0);
  float u = p.x / aspect;
  vec3 base = mix(TERRA_D, TERRA, a.x);
  base = mix(base, CORAL, smoothstep(0.35, 0.95, a.x) * (0.45 + 0.45 * sin(u * 4.0 - t * 0.35)));
  vec3 col = INK;
  col += base * (0.08 + 1.05 * diff) * a.y;
  col += CORAL * sheen * 0.25 * a.y;
  col += CREAM * gloss * 0.35 * a.y;
  col += CREAM * spec * 1.6 * a.y;
  // a faint coral bloom around the ribbon so it glows into the black
  float centre = 0.60 - 0.30 * u + 0.07 * sin(p.x * 1.6 + t * 0.55) + 0.035 * sin(p.x * 3.4 - t * 0.8);
  col += CORAL * 0.30 * exp(-pow((p.y - centre) * 1.8, 2.0));
  // A deep terracotta floor: the silk is only seen through the hero's pattern icons, so every icon keeps some red
  // and the moving ribbon makes them flare as it passes.
  col += TERRA_D * (0.55 + 0.15 * sin(u * 5.0 + p.y * 3.0 - t * 0.5));
  return col;
}

// Measured in CSS pixels from the bottom edge, so the glow is the same size on a short desktop footer and a tall phone one.
vec3 footerColour(vec2 frag){
  vec2 px = frag / uPx;
  vec2 size = uRes / uPx;
  vec2 m = uMouse * size;
  float t = uTime;
  float rise = uPower;
  float near = exp(-pow((px.x - m.x) / 420.0, 2.0));
  float fit = clamp(size.x / 1000.0, 0.55, 1.0); // lower on phones, where the footer's links run further down
  // Sits up to the social links (owner, 20 Dec 2026). The pointer's height pulls the whole wave up or down, and
  // its crest bulges up towards the pointer.
  float lift = (uMouse.y - 0.5) * 2.0;  // -1 at the bottom edge .. 1 at the top
  float wave = (60.0 + 290.0 * rise) * fit
    + 160.0 * lift * rise * fit
    + 22.0 * sin(px.x / size.x * 6.0 + t * 0.9) + 12.0 * sin(px.x / size.x * 13.0 - t * 1.3)
    + 70.0 * rise * near * fit;
  float below = wave - px.y;
  float body = smoothstep(-210.0, 150.0, below);
  vec3 col = mix(TERRA_D, TERRA, smoothstep(-30.0, 160.0, below));
  col = mix(col, CORAL, near * 0.8);
  col = mix(col, CREAM, near * smoothstep(50.0, 280.0, below) * 0.3);
  vec3 c = INK + col * body * (0.55 + 0.45 * rise);
  c += CORAL * exp(-pow(below / 24.0, 2.0)) * (0.25 + 0.6 * near) * rise;
  vec2 dm = px - m;
  c += CORAL * 0.16 * exp(-dot(dm, dm) / (300.0 * 300.0)) * rise;
  return c;
}

void main(){
  vec3 c = uMode < 0.5 ? silkColour(gl_FragCoord.xy) : footerColour(gl_FragCoord.xy);
  c += (hash(gl_FragCoord.xy + fract(uTime * 7.0)) - 0.5) * 0.03; // grain
  gl_FragColor = vec4(c, 1.0);
}
`

type Props = {
  mode: 'silk' | 'footer'
  className?: string
  /** Element whose pointer moves steer the light (defaults to the canvas's parent). */
  pointerTarget?: MutableRefObject<HTMLElement | null>
  /** 0..1, read every frame (the footer's rise). */
  powerRef?: MutableRefObject<number>
}

export function GlowField({ mode, className, pointerTarget, powerRef }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' })
    if (!gl) { canvas.style.display = 'none'; return }

    const shader = (type: number, src: string) => {
      const s = gl.createShader(type)!
      gl.shaderSource(s, src); gl.compileShader(s)
      return s
    }
    const prog = gl.createProgram()!
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT))
    gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG))
    gl.linkProgram(prog)
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      if (import.meta.env.DEV) console.warn('GlowField shader:', gl.getProgramInfoLog(prog))
      canvas.style.display = 'none'; return
    }
    gl.useProgram(prog)
    const buf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const loc = gl.getAttribLocation(prog, 'p')
    gl.enableVertexAttribArray(loc)
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
    const uRes = gl.getUniformLocation(prog, 'uRes')
    const uTime = gl.getUniformLocation(prog, 'uTime')
    const uMouse = gl.getUniformLocation(prog, 'uMouse')
    const uPower = gl.getUniformLocation(prog, 'uPower')
    gl.uniform1f(gl.getUniformLocation(prog, 'uMode'), mode === 'silk' ? 0 : 1)
    const uPx = gl.getUniformLocation(prog, 'uPx')

    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    // The silk needs crisp highlights; the footer glow is soft, so it can draw at half size.
    const scale = Math.min(window.devicePixelRatio || 1, 1.5) * (mode === 'silk' ? 0.8 : 0.5)
    const resize = () => {
      const w = Math.max(1, Math.round(canvas.clientWidth * scale))
      const h = Math.max(1, Math.round(canvas.clientHeight * scale))
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h) }
    }

    // Pointer: the light eases towards it. With no pointer it rests a little right of centre.
    const target = { x: 0.62, y: 0.5 }
    const mouse = { ...target }
    const area = pointerTarget?.current ?? canvas.parentElement
    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect()
      target.x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width))
      target.y = Math.min(1, Math.max(0, 1 - (e.clientY - r.top) / r.height))
    }
    const onLeave = () => { target.x = 0.62; target.y = 0.5 } // rest: wave at its middle height
    area?.addEventListener('pointermove', onMove, { passive: true })
    area?.addEventListener('pointerdown', onMove, { passive: true })
    area?.addEventListener('pointerleave', onLeave)

    let raf = 0
    let visible = false
    let last = performance.now()
    // Start part-way in, so the first frame is already a nice fold rather than the shader's t=0.
    let time = mode === 'silk' ? 14 : 6
    const draw = () => {
      resize()
      gl.uniform2f(uRes, canvas.width, canvas.height)
      gl.uniform1f(uPx, canvas.width / Math.max(1, canvas.clientWidth))
      gl.uniform1f(uTime, time)
      gl.uniform2f(uMouse, mouse.x, mouse.y)
      gl.uniform1f(uPower, still ? 1 : (powerRef ? powerRef.current : 1))
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      time += dt
      const k = 1 - Math.pow(0.02, dt) // smooth, frame-rate independent easing
      mouse.x += (target.x - mouse.x) * k
      mouse.y += (target.y - mouse.y) * k
      draw()
      raf = requestAnimationFrame(frame)
    }
    const start = () => {
      if (raf || still || !visible || document.hidden) return
      last = performance.now()
      raf = requestAnimationFrame(frame)
    }
    const stop = () => { cancelAnimationFrame(raf); raf = 0 }

    const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) start(); else stop() })
    io.observe(canvas)
    const onVis = () => (document.hidden ? stop() : start())
    document.addEventListener('visibilitychange', onVis)
    const ro = new ResizeObserver(() => { if (!raf) draw() })
    ro.observe(canvas)
    draw()

    return () => {
      stop(); io.disconnect(); ro.disconnect()
      document.removeEventListener('visibilitychange', onVis)
      area?.removeEventListener('pointermove', onMove)
      area?.removeEventListener('pointerdown', onMove)
      area?.removeEventListener('pointerleave', onLeave)
      // Not loseContext(): React may mount this canvas again (dev StrictMode) and would get the dead context back.
      gl.deleteBuffer(buf); gl.deleteProgram(prog)
    }
  }, [mode, pointerTarget, powerRef])

  return <canvas ref={canvasRef} aria-hidden className={cx('pointer-events-none block h-full w-full', className)} />
}
