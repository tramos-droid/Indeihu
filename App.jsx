import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import {
  Menu, X, ArrowRight, ArrowDown, ArrowUpRight, Volume2, VolumeX, MapPin, Clock,
  Check, Send, BookOpen, ShieldCheck, Sparkles, Sun, Moon, Plus, Minus, Sprout,
} from "lucide-react";

/* ═════════════════════════ Paleta ═════════════════════════ */
const C = {
  indigo: "#0E1324", indigo2: "#161D35",
  violet: "#3B2D5E", violet2: "#6D59A8", lilac: "#9D8DF1",
  jade: "#132A23", jade2: "#245949", jadeLight: "#52B788",
  gold: "#D4AF6A", gold2: "#E8C988",
  linen: "#F6F4EE", ink: "#1A1C22",
};

const IMG = (id, w = 1400) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=75`;
const PH = {
  forestMist: "1448375240586-882707db888b",
  forestSun: "1441974231531-c6227db76b6e",
  mountainDusk: "1511497584788-876760111969",
  sunrise: "1470252649378-9c29740c9fa8",
  waves: "1505142468610-359e7d316be0",
  amber: "1608571423902-eed4a5ad8108",
  leaves: "1518531933037-91b2f5f229cc",
  plant: "1501004318641-b39e6451bec6",
  meditation: "1506126613408-eca07ce68773",
  library: "1481627834876-b7833e8f5570",
  clinic: "1544161515-4ab6ce6db874",
  art: "1513364776144-60967b0f800f",
  stars: "1419242902214-272b3f66ee7a",
  moon: "1522030299830-16b8d3d049fe",
};

/* Fotos reais do Instituto. Em um projeto Vite, coloque a pasta `img/` dentro de `public/`. */
const LOCAL = {
  fundador: "img/fundador.webp",
  acup1: "img/acupuntura-1.webp",
  acup2: "img/acupuntura-2.webp",
  gong: "img/gong.webp",
  flauta: "img/flauta.webp",
  gong2: "img/gong-2.jpg",
  tambor: "img/tambor.jpg",
  espaco: "img/espaco.jpg",
};

const NAV = [
  { id: "manifesto", label: "Manifesto" },
  { id: "ecossistema", label: "Ecossistema" },
  { id: "trama", label: "TRAMA" },
  { id: "fundador", label: "Fundador" },
  { id: "herbario", label: "Herbário" },
  { id: "jornadas", label: "Jornadas" },
  { id: "santuario", label: "Santuário" },
  { id: "cadernos", label: "Cadernos" },
];

const scrollTo = (id) => {
  const el = document.getElementById(id);
  if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 64, behavior: "smooth" });
};

/* ═════════════════════════ Hooks utilitários ═════════════════════════ */
function useReducedMotion() {
  const [r, setR] = useState(false);
  useEffect(() => {
    const m = window.matchMedia("(prefers-reduced-motion: reduce)");
    const on = () => setR(m.matches);
    on();
    m.addEventListener?.("change", on);
    return () => m.removeEventListener?.("change", on);
  }, []);
  return r;
}

function useInView(threshold = 0.15, once = true) {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setInView(true); if (once) io.disconnect(); }
      else if (!once) setInView(false);
    }, { threshold });
    io.observe(el);
    return () => io.disconnect();
  }, [threshold, once]);
  return [ref, inView];
}

function useOverlay(open, onClose) {
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const k = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => { document.body.style.overflow = prev; window.removeEventListener("keydown", k); };
  }, [open, onClose]);
}

/* ═════════════════════════ Motor sonoro (Web Audio API) ═════════════════════════ */
const SoundCtx = createContext(null);
const useSound = () => useContext(SoundCtx);

function SoundProvider({ children }) {
  const eng = useRef({ ctx: null, master: null, drone: null });
  const [droneOn, setDroneOn] = useState(false);
  const [unlocked, setUnlocked] = useState(false);

  // Só é chamado dentro de handlers de clique/hover do usuário.
  const ensure = useCallback(() => {
    const e = eng.current;
    if (!e.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      const ctx = new AC();
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -20; comp.knee.value = 24; comp.ratio.value = 4;
      const master = ctx.createGain();
      master.gain.value = 0.85;
      master.connect(comp); comp.connect(ctx.destination);
      e.ctx = ctx; e.master = master;
      setUnlocked(true);
    }
    if (e.ctx.state === "suspended") e.ctx.resume();
    return e.ctx;
  }, []);

  // Timbre de taça/diapasão: fundamental pura + leve batimento + parciais inarmônicos que somem antes.
  const ring = useCallback((f) => {
    const ctx = ensure();
    if (!ctx) return;
    const t = ctx.currentTime + 0.02;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass"; lp.frequency.value = Math.min(3400, f * 5.5); lp.Q.value = 0.4;
    lp.connect(eng.current.master);
    const partials = [[1, 0.36, 6.5], [1.0032, 0.18, 6.5], [2, 0.07, 3.2], [2.76, 0.045, 2.2], [5.4, 0.012, 1.1]];
    partials.forEach(([m, a, dec]) => {
      const o = ctx.createOscillator();
      o.type = "sine"; o.frequency.value = f * m;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(a, t + 0.08);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dec);
      o.connect(g); g.connect(lp);
      o.start(t); o.stop(t + dec + 0.1);
      o.onended = () => { o.disconnect(); g.disconnect(); };
    });
    setTimeout(() => lp.disconnect(), 7000);
  }, [ensure]);

  const stopDrone = useCallback(() => {
    const e = eng.current;
    if (!e.ctx || !e.drone) return;
    const { gain, nodes } = e.drone;
    const now = e.ctx.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(gain.gain.value, now);
    gain.gain.linearRampToValueAtTime(0, now + 2.5);
    nodes.forEach((n) => { try { n.stop(now + 2.6); } catch (_) { /* já parado */ } });
    setTimeout(() => gain.disconnect(), 2900);
    e.drone = null;
    setDroneOn(false);
  }, []);

  // Drone de 136,1 Hz (Ohm), com batimento lento e respiração de amplitude.
  const toggleDrone = useCallback(() => {
    if (eng.current.drone) return stopDrone();
    const ctx = ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(1, now + 4);
    gain.connect(eng.current.master);
    const trem = ctx.createGain(); trem.gain.value = 0.75; trem.connect(gain);
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 720; lp.Q.value = 0.3; lp.connect(trem);
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.09;
    const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.25;
    lfo.connect(lfoGain); lfoGain.connect(trem.gain); lfo.start(now);
    const voices = [[136.1, 0.05], [136.42, 0.034], [272.2, 0.011], [68.05, 0.028]].map(([f, a]) => {
      const o = ctx.createOscillator(); o.type = "sine"; o.frequency.value = f;
      const g = ctx.createGain(); g.gain.value = a;
      o.connect(g); g.connect(lp); o.start(now);
      return o;
    });
    eng.current.drone = { gain, nodes: [...voices, lfo] };
    setDroneOn(true);
  }, [ensure, stopDrone]);

  useEffect(() => () => {
    const e = eng.current;
    try { e.drone?.nodes.forEach((n) => n.stop()); } catch (_) { /* ignore */ }
    e.ctx?.close();
  }, []);

  return (
    <SoundCtx.Provider value={{ ring, toggleDrone, droneOn, unlocked }}>
      {children}
    </SoundCtx.Provider>
  );
}

function SoundToggle() {
  const { toggleDrone, droneOn } = useSound();
  return (
    <button
      onClick={toggleDrone}
      aria-pressed={droneOn}
      aria-label={droneOn ? "Desligar paisagem sonora" : "Ligar paisagem sonora de 136,1 Hz"}
      className="group fixed bottom-5 right-5 z-40 flex items-center gap-3 rounded-full border border-white/15 bg-[#0E1324]/75 backdrop-blur-xl pl-4 pr-5 py-3 text-[#F6F4EE] shadow-[0_8px_40px_rgba(14,19,36,.45)] hover:border-[#D4AF6A]/60 transition-all duration-500"
    >
      <span className="flex items-end gap-[3px] h-4 w-5" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            className={`w-[3px] rounded-full bg-[#D4AF6A] origin-bottom ${droneOn ? "eq-bar" : ""}`}
            style={{ height: "100%", transform: droneOn ? undefined : "scaleY(.25)", animationDelay: `${i * 0.18}s` }}
          />
        ))}
      </span>
      <span className="text-[12px] tracking-wide hidden sm:inline">
        {droneOn ? "136,1 Hz · Ohm" : "Paisagem sonora"}
      </span>
      {droneOn ? <Volume2 size={15} strokeWidth={1.4} /> : <VolumeX size={15} strokeWidth={1.4} className="opacity-60" />}
    </button>
  );
}

/* ═════════════════════════ Motion: revelação, linhas, auras ═════════════════════════ */
function Reveal({ children, delay = 0, className = "" }) {
  const [ref, inView] = useInView(0.12);
  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`transition-all duration-[1200ms] ease-[cubic-bezier(.2,.7,.2,1)] ${
        inView ? "opacity-100 translate-y-0 scale-100 blur-0" : "opacity-0 translate-y-6 scale-[.98] blur-sm"
      } ${className}`}
    >
      {children}
    </div>
  );
}

function GrowLine({ dark = false, className = "" }) {
  const [ref, inView] = useInView(0.5);
  return (
    <div ref={ref} className={`h-px w-full overflow-hidden ${className}`}>
      <div
        className={`h-full origin-left transition-transform duration-[1600ms] ease-out ${inView ? "scale-x-100" : "scale-x-0"}`}
        style={{ background: `linear-gradient(90deg, ${C.gold}, ${dark ? C.lilac : C.jade2}55, transparent)` }}
      />
    </div>
  );
}

function Auras({ colors = [C.violet2, C.jade2, C.gold], opacity = 0.35 }) {
  const pos = ["-top-1/4 -left-1/4", "top-1/3 -right-1/4", "-bottom-1/3 left-1/4"];
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {colors.map((c, i) => (
        <div
          key={i}
          className={`aura absolute h-[70vmax] w-[70vmax] rounded-full ${pos[i % 3]}`}
          style={{ background: `radial-gradient(circle, ${c} 0%, transparent 62%)`, opacity, animationDelay: `${-i * 7}s`, animationDuration: `${24 + i * 6}s` }}
        />
      ))}
    </div>
  );
}

function Eyebrow({ children, dark = true }) {
  return (
    <div className="flex items-center gap-3 mb-5">
      <span className="h-px w-8" style={{ background: dark ? C.gold : C.jade2 }} />
      <span className="text-[10.5px] tracking-[0.34em] uppercase font-medium" style={{ color: dark ? C.gold : C.jade2 }}>
        {children}
      </span>
    </div>
  );
}

const H2 = ({ children, dark = true, className = "" }) => (
  <h2 className={`font-display font-light leading-[1.04] text-[2.6rem] sm:text-6xl ${dark ? "text-[#F6F4EE]" : "text-[#1A1C22]"} ${className}`}>
    {children}
  </h2>
);

/* Fotografia com fallback em gradiente, zoom lento e parallax opcional */
function Photo({ id, src, alt, className = "", parallax = false, w = 1400, position }) {
  const wrap = useRef(null);
  const img = useRef(null);
  const reduced = useReducedMotion();
  const [loaded, setLoaded] = useState(false);
  const [err, setErr] = useState(false);
  useEffect(() => {
    if (!parallax || reduced) return;
    let raf = 0;
    const on = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        if (!wrap.current || !img.current) return;
        const r = wrap.current.getBoundingClientRect();
        const p = (r.top + r.height / 2 - window.innerHeight / 2) / window.innerHeight;
        img.current.style.transform = `translate3d(0, ${p * -48}px, 0) scale(1.15)`;
      });
    };
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => { window.removeEventListener("scroll", on); cancelAnimationFrame(raf); };
  }, [parallax, reduced]);
  return (
    <div ref={wrap} className={`ph-fallback overflow-hidden ${/\babsolute\b/.test(className) ? "" : "relative"} ${className}`}>
      {!err && (
        <img
          ref={img}
          src={src || IMG(id, w)}
          alt={alt}
          loading="lazy"
          decoding="async"
          style={position ? { objectPosition: position } : undefined}
          onLoad={() => setLoaded(true)}
          onError={() => setErr(true)}
          className={`absolute inset-0 h-full w-full object-cover ${
            parallax ? "scale-[1.15] transition-opacity duration-1000" : "transition-all duration-1000 group-hover:scale-105"
          } ${loaded ? "opacity-100" : "opacity-0"}`}
        />
      )}
    </div>
  );
}

/* ═════════════════════════ Partículas de biofótons (Canvas) ═════════════════════════ */
function Biophotons({ density = 70 }) {
  const ref = useRef(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    const c = ref.current;
    const ctx = c.getContext("2d");
    const cols = ["212,175,106", "157,141,241", "82,183,136", "232,201,136"];
    let w = 0, h = 0, raf = 0, visible = true, ps = [];
    const mouse = { x: -9999, y: -9999 };

    const seed = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = c.clientWidth; h = c.clientHeight;
      c.width = w * dpr; c.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(density * Math.min(1, w / 1200)) + 14;
      ps = Array.from({ length: n }, () => ({
        x: Math.random() * w, y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.12, vy: -(Math.random() * 0.18 + 0.03),
        r: Math.random() * 1.6 + 0.4, c: cols[(Math.random() * cols.length) | 0],
        ph: Math.random() * 6.28, ox: 0, oy: 0,
      }));
    };

    const frame = (t) => {
      ctx.clearRect(0, 0, w, h);
      for (const p of ps) {
        if (!reduced) {
          const dx = p.x - mouse.x, dy = p.y - mouse.y, d = Math.hypot(dx, dy);
          const tx = d < 150 ? (dx / (d || 1)) * (150 - d) * 0.35 : 0;
          const ty = d < 150 ? (dy / (d || 1)) * (150 - d) * 0.35 : 0;
          p.ox += (tx - p.ox) * 0.04; p.oy += (ty - p.oy) * 0.04;
          p.x += p.vx; p.y += p.vy;
          if (p.y < -10) { p.y = h + 10; p.x = Math.random() * w; }
          if (p.x < -10) p.x = w + 10; else if (p.x > w + 10) p.x = -10;
        }
        const a = 0.35 + 0.35 * Math.sin(t * 0.0012 + p.ph);
        const x = p.x + p.ox, y = p.y + p.oy;
        ctx.beginPath(); ctx.fillStyle = `rgba(${p.c},${a * 0.12})`; ctx.arc(x, y, p.r * 5, 0, 6.28); ctx.fill();
        ctx.beginPath(); ctx.fillStyle = `rgba(${p.c},${a + 0.2})`; ctx.arc(x, y, p.r, 0, 6.28); ctx.fill();
      }
      if (!reduced && visible) raf = requestAnimationFrame(frame);
    };

    const onMove = (e) => {
      const r = c.getBoundingClientRect();
      mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
    };
    seed();
    frame(0);
    const ro = new ResizeObserver(() => { seed(); if (reduced) frame(0); });
    ro.observe(c);
    const io = new IntersectionObserver(([e]) => {
      const was = visible; visible = e.isIntersecting;
      if (visible && !was && !reduced) raf = requestAnimationFrame(frame);
    });
    io.observe(c);
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); window.removeEventListener("pointermove", onMove); };
  }, [density, reduced]);
  return <canvas ref={ref} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true" />;
}

/* ═════════════════════════ Fios do tear (cordas que vibram ao cursor) ═════════════════════════ */
function LoomThreads({ lines = 7, height = 160, color = C.gold, opacity = 0.55, className = "" }) {
  const svg = useRef(null);
  const paths = useRef([]);
  const reduced = useReducedMotion();
  const st = useRef({ d: [], v: [], tg: [], mx: 600, active: false });

  useEffect(() => {
    const s = st.current;
    s.d = Array(lines).fill(0); s.v = Array(lines).fill(0); s.tg = Array(lines).fill(0);
    if (reduced) return;
    let raf = 0, visible = false;
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) { cancelAnimationFrame(raf); raf = requestAnimationFrame(tick); }
    });
    const tick = (t) => {
      for (let i = 0; i < lines; i++) {
        s.v[i] = (s.v[i] + (s.tg[i] - s.d[i]) * 0.085) * 0.9;
        s.d[i] += s.v[i];
        const y = ((i + 1) * height) / (lines + 1);
        const idle = Math.sin(t * 0.0007 + i * 0.9) * 3;
        const p = paths.current[i];
        if (p) p.setAttribute("d", `M0 ${y} Q ${s.mx} ${y + (s.d[i] + idle) * 2} 1200 ${y}`);
      }
      if (visible) raf = requestAnimationFrame(tick);
    };
    if (svg.current) io.observe(svg.current);
    return () => { cancelAnimationFrame(raf); io.disconnect(); };
  }, [lines, height, reduced]);

  const move = (e) => {
    const r = svg.current.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 1200;
    const y = ((e.clientY - r.top) / r.height) * height;
    const s = st.current;
    s.mx = x;
    for (let i = 0; i < lines; i++) {
      const ty = ((i + 1) * height) / (lines + 1);
      const dist = y - ty;
      s.tg[i] = Math.abs(dist) < 34 ? -Math.sign(dist || 1) * (34 - Math.abs(dist)) * 0.9 : 0;
    }
  };
  const leave = () => { st.current.tg = st.current.tg.map(() => 0); };

  return (
    <svg
      ref={svg}
      viewBox={`0 0 1200 ${height}`}
      preserveAspectRatio="none"
      onPointerMove={move}
      onPointerLeave={leave}
      className={`block w-full ${className}`}
      style={{ height }}
      aria-hidden="true"
    >
      {Array.from({ length: lines }).map((_, i) => {
        const y = ((i + 1) * height) / (lines + 1);
        return (
          <path
            key={i}
            ref={(el) => (paths.current[i] = el)}
            d={`M0 ${y} Q 600 ${y} 1200 ${y}`}
            fill="none"
            stroke={i % 3 === 1 ? C.lilac : color}
            strokeWidth={i === Math.floor(lines / 2) ? 1.1 : 0.7}
            opacity={opacity * (0.55 + (i % 3) * 0.2)}
            vectorEffect="non-scaling-stroke"
          />
        );
      })}
    </svg>
  );
}

/* Geometria sagrada discreta */
function SeedOfLife({ className = "", stroke = C.gold }) {
  const pts = [[0, 0], ...Array.from({ length: 6 }, (_, i) => [Math.cos((i * Math.PI) / 3) * 50, Math.sin((i * Math.PI) / 3) * 50])];
  return (
    <svg viewBox="-160 -160 320 320" className={className} aria-hidden="true">
      <g fill="none" stroke={stroke} strokeWidth="0.6">
        <circle r="150" /><circle r="100" opacity=".5" />
        {pts.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="50" />)}
      </g>
    </svg>
  );
}

/* ═════════════════════════ Header ═════════════════════════ */
function Logo() {
  return (
    <span className="flex items-center gap-3">
      <svg width="28" height="28" viewBox="0 0 30 30" aria-hidden="true">
        {[7, 12, 18, 23].map((x) => <line key={x} x1={x} y1="3" x2={x} y2="27" stroke={C.gold} strokeWidth=".9" />)}
        {[10, 15, 20].map((y, i) => (
          <path key={y} d={`M3 ${y} C 9 ${y + (i % 2 ? 4 : -4)}, 21 ${y + (i % 2 ? -4 : 4)}, 27 ${y}`} fill="none" stroke={C.lilac} strokeWidth=".9" />
        ))}
        <circle cx="15" cy="15" r="13.5" fill="none" stroke={C.gold} strokeWidth=".6" opacity=".6" />
      </svg>
      <span className="font-display text-xl tracking-[0.3em] text-[#F6F4EE]">INDEIHU</span>
    </span>
  );
}

function Header() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState("");
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 30);
    on();
    window.addEventListener("scroll", on, { passive: true });
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && setActive(e.target.id)), { rootMargin: "-45% 0px -50% 0px" });
    [...NAV, { id: "contato" }].forEach((n) => { const el = document.getElementById(n.id); if (el) io.observe(el); });
    return () => { window.removeEventListener("scroll", on); io.disconnect(); };
  }, []);
  useOverlay(open, () => setOpen(false));
  const go = (id) => { setOpen(false); setTimeout(() => scrollTo(id), 10); };

  return (
    <header className={`fixed inset-x-0 top-0 z-50 transition-all duration-700 ${scrolled ? "bg-[#0E1324]/90 backdrop-blur-xl border-b border-white/[0.06]" : ""}`}>
      <div className="mx-auto max-w-7xl px-5 sm:px-8 h-16 flex items-center justify-between">
        <button onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} aria-label="Início"><Logo /></button>
        <nav className="hidden lg:flex items-center gap-5 xl:gap-7" aria-label="Principal">
          {NAV.map((n) => (
            <button key={n.id} onClick={() => go(n.id)} className={`relative text-[12.5px] tracking-wide transition-colors duration-500 ${active === n.id ? "text-[#E8C988]" : "text-[#F6F4EE]/65 hover:text-[#F6F4EE]"}`}>
              {n.label}
              <span className={`absolute -bottom-1.5 left-0 h-px bg-[#D4AF6A] transition-all duration-500 ${active === n.id ? "w-full" : "w-0"}`} />
            </button>
          ))}
          <button onClick={() => go("contato")} className="ml-2 text-[12.5px] tracking-wide px-5 py-2 rounded-full border border-[#D4AF6A]/50 text-[#E8C988] hover:bg-[#D4AF6A] hover:text-[#0E1324] transition-all duration-500">
            Conversa de escuta
          </button>
        </nav>
        <button className="lg:hidden p-2 -mr-2 text-[#F6F4EE]" onClick={() => setOpen(true)} aria-label="Abrir menu"><Menu size={22} strokeWidth={1.3} /></button>
      </div>

      <div className={`lg:hidden fixed inset-0 z-50 bg-[#0E1324] transition-all duration-700 ${open ? "opacity-100 visible" : "opacity-0 invisible"}`}>
        <Auras opacity={0.25} />
        <div className="relative h-16 px-5 flex items-center justify-between">
          <Logo />
          <button className="p-2 -mr-2 text-[#F6F4EE]" onClick={() => setOpen(false)} aria-label="Fechar menu"><X size={22} strokeWidth={1.3} /></button>
        </div>
        <nav className="relative px-8 pt-8 flex flex-col gap-5" aria-label="Menu mobile">
          {[...NAV, { id: "contato", label: "Contato" }].map((n, i) => (
            <button
              key={n.id}
              onClick={() => go(n.id)}
              style={{ transitionDelay: open ? `${100 + i * 50}ms` : "0ms" }}
              className={`text-left font-display text-[2.1rem] font-light text-[#F6F4EE] transition-all duration-700 ${open ? "opacity-100 translate-x-0" : "opacity-0 -translate-x-4"}`}
            >
              <span className="text-[#D4AF6A] text-xs align-top mr-3 font-sans">0{i + 1}</span>{n.label}
            </button>
          ))}
        </nav>
      </div>
    </header>
  );
}

/* ═════════════════════════ 1. Hero ═════════════════════════ */
function Hero() {
  return (
    <section className="relative min-h-[100svh] flex items-center overflow-hidden bg-[#0E1324] text-[#F6F4EE]">
      <Auras colors={[C.violet2, C.jade2, C.gold]} opacity={0.32} />
      <Biophotons density={90} />
      <SeedOfLife className="spin-slow pointer-events-none absolute right-[-12%] top-1/2 -translate-y-1/2 w-[70vmin] opacity-[.13] hidden md:block" />
      <div className="relative mx-auto max-w-7xl px-5 sm:px-8 pt-28 pb-24 w-full">
        <Reveal><Eyebrow>Instituto para o Desenvolvimento Integral do Humano</Eyebrow></Reveal>
        <Reveal delay={150}>
          <h1 className="font-display font-light leading-[.98] text-[3.1rem] sm:text-7xl lg:text-[7rem] max-w-5xl">
            Ciência, consciência e sabedoria ancestral,{" "}
            <em className="shimmer-text not-italic font-normal italic">tecidas juntas.</em>
          </h1>
        </Reveal>
        <Reveal delay={350}>
          <blockquote className="mt-10 max-w-2xl border-l border-[#D4AF6A]/70 pl-6 font-display italic text-xl sm:text-2xl leading-snug text-[#F6F4EE]/85">
            “No corpo vive uma memória silenciosa de harmonia. Recordá-la permite que a vida se reorganize.”
          </blockquote>
        </Reveal>
        <Reveal delay={500}>
          <div className="mt-12 flex flex-col sm:flex-row gap-4">
            <button onClick={() => scrollTo("jornadas")} className="group inline-flex items-center justify-center gap-3 rounded-full bg-[#D4AF6A] px-8 py-4 text-sm tracking-wide text-[#0E1324] hover:bg-[#E8C988] hover:shadow-[0_0_40px_rgba(212,175,106,.45)] transition-all duration-500">
              Conhecer as Jornadas e Vivências
              <ArrowRight size={16} strokeWidth={1.5} className="transition-transform duration-500 group-hover:translate-x-1" />
            </button>
            <button onClick={() => scrollTo("ecossistema")} className="inline-flex items-center justify-center rounded-full border border-white/20 px-8 py-4 text-sm tracking-wide hover:border-[#9D8DF1] hover:text-[#C9BEFF] transition-all duration-500">
              Explorar o Ecossistema
            </button>
          </div>
        </Reveal>
        <Reveal delay={650}>
          <ul className="mt-16 flex flex-wrap gap-x-6 gap-y-2 text-[10.5px] tracking-[0.24em] uppercase text-[#F6F4EE]/45">
            {["Pesquisa da Consciência", "Método TRAMA", "Escola Internacional", "Depura Alquimia"].map((p) => (
              <li key={p} className="flex items-center gap-2"><span className="h-1 w-1 rounded-full bg-[#52B788]" />{p}</li>
            ))}
          </ul>
        </Reveal>
      </div>
      <button onClick={() => scrollTo("manifesto")} className="absolute bottom-7 left-1/2 -translate-x-1/2 text-white/40 hover:text-[#D4AF6A] transition-colors duration-500" aria-label="Descer">
        <ArrowDown size={20} strokeWidth={1.1} className="motion-safe:animate-bounce" />
      </button>
    </section>
  );
}

/* ═════════════════════════ 2. Manifesto ═════════════════════════ */
const PARES = [["corpo", "mente"], ["emoção", "biologia"], ["ciência", "consciência"], ["natureza", "cultura"]];

function Geo({ k }) {
  const s = { fill: "none", stroke: C.jade2, strokeWidth: 1 };
  const shapes = [
    <g {...s}><circle cx="24" cy="24" r="18" /><circle cx="24" cy="24" r="9" /><circle cx="24" cy="24" r="1.6" fill={C.gold} stroke="none" /></g>,
    <g {...s}><circle cx="18" cy="24" r="12" /><circle cx="30" cy="24" r="12" /></g>,
    <g {...s}>{[6, 11, 16].map((r) => <path key={r} d={`M${24 - r} 34 A ${r} ${r} 0 0 1 ${24 + r} 34`} />)}<circle cx="24" cy="34" r="1.6" fill={C.gold} stroke="none" /></g>,
    <g {...s}><path d="M24 40 L24 14" /><path d="M24 26 Q14 22 12 12 Q22 14 24 26" /><path d="M24 22 Q34 18 36 8 Q26 10 24 22" /></g>,
    <g {...s}><path d="M24 6 L39.6 15 L39.6 33 L24 42 L8.4 33 L8.4 15 Z" /><path d="M24 14 L32.7 19 L32.7 29 L24 34 L15.3 29 L15.3 19 Z" opacity=".6" /></g>,
  ];
  return <svg viewBox="0 0 48 48" className="h-11 w-11" aria-hidden="true">{shapes[k]}</svg>;
}

const PRINCIPIOS = [
  { t: "Integralidade", d: "Físico, emocional, energético, cognitivo e espiritual: uma só unidade viva." },
  { t: "Integração de Saberes", d: "Neurociência, biofísica, filosofia, arte e tradição em diálogo." },
  { t: "Escuta Profunda", d: "Cada história, memória e ritmo acolhidos em sua singularidade." },
  { t: "Desenvolvimento Integral", d: "Além do sintoma: vitalidade, clareza, autonomia e criação." },
  { t: "Segurança e Neutralidade", d: "Um espaço ético, protegido e livre de dogmas." },
];

function Manifesto() {
  return (
    <section id="manifesto" className="relative bg-[#F6F4EE] text-[#1A1C22] pt-28 sm:pt-36 pb-10">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 grid lg:grid-cols-12 gap-12 lg:gap-16 items-center">
        <Reveal className="lg:col-span-5 order-2 lg:order-1">
          <div className="group relative">
            <Photo id={PH.forestMist} alt="Floresta envolta em névoa e luz filtrada" parallax className="aspect-[4/5] rounded-[2rem]" />
            <div className="absolute -bottom-6 -right-4 sm:-right-8 rounded-2xl bg-[#0E1324] text-[#F6F4EE] px-6 py-5 max-w-[15rem] shadow-2xl">
              <p className="font-display italic text-lg leading-snug">Crises e transições também são portais.</p>
            </div>
          </div>
        </Reveal>
        <div className="lg:col-span-7 order-1 lg:order-2">
          <Reveal><Eyebrow dark={false}>Manifesto</Eyebrow></Reveal>
          <Reveal delay={100}>
            <H2 dark={false}>Excesso de informação. <em className="text-[#6D59A8]">Fragmentação interior.</em></H2>
          </Reveal>
          <Reveal delay={200}>
            <p className="mt-6 max-w-lg text-[17px] leading-relaxed text-[#1A1C22]/65">
              Aprendemos a separar o que nasceu unido. O INDEIHU existe para voltar a tecer.
            </p>
          </Reveal>
          <Reveal delay={300}>
            <ul className="mt-10 space-y-1">
              {PARES.map(([a, b]) => (
                <li key={a} className="group flex items-center gap-4 py-3 cursor-default">
                  <span className="font-display text-2xl sm:text-3xl w-32 sm:w-40 text-right transition-colors duration-700 group-hover:text-[#245949]">{a}</span>
                  <span className="relative flex-1 h-6 max-w-[11rem]">
                    <span className="absolute left-0 top-1/2 h-px w-[42%] bg-[#1A1C22]/25 transition-all duration-700 group-hover:w-1/2 group-hover:bg-[#D4AF6A]" />
                    <span className="absolute right-0 top-1/2 h-px w-[42%] bg-[#1A1C22]/25 transition-all duration-700 group-hover:w-1/2 group-hover:bg-[#D4AF6A]" />
                    <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-2 w-2 rounded-full bg-[#D4AF6A] scale-0 transition-transform duration-700 group-hover:scale-100" />
                  </span>
                  <span className="font-display text-2xl sm:text-3xl transition-colors duration-700 group-hover:text-[#245949]">{b}</span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs tracking-[0.2em] uppercase text-[#1A1C22]/40">Passe o cursor para reatar os fios</p>
          </Reveal>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-5 sm:px-8 mt-28">
        <Reveal><h3 className="font-display text-3xl font-light mb-6">Cinco princípios fundadores</h3></Reveal>
        <GrowLine className="mb-10" />
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {PRINCIPIOS.map((p, i) => (
            <Reveal key={p.t} delay={i * 90} className="h-full">
              <article className="group h-full rounded-2xl border border-[#1A1C22]/10 bg-white/50 p-6 hover:bg-white hover:-translate-y-1 hover:shadow-[0_20px_50px_-20px_rgba(59,45,94,.35)] transition-all duration-700">
                <div className="flex items-start justify-between">
                  <span className="transition-transform duration-1000 group-hover:rotate-[30deg] inline-block"><Geo k={i} /></span>
                  <span className="font-display text-sm text-[#D4AF6A]">0{i + 1}</span>
                </div>
                <h4 className="mt-6 font-display text-[1.35rem] leading-tight">{p.t}</h4>
                <p className="mt-2 text-[13.5px] leading-relaxed text-[#1A1C22]/60">{p.d}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
      <LoomThreads className="mt-24" color={C.jade2} opacity={0.5} />
    </section>
  );
}

/* ═════════════════════════ 3. Ecossistema ═════════════════════════ */
const NUCLEOS = [
  { k: "pesquisa", nome: "Instituto de Pesquisa da Consciência", lema: "Medir com rigor. Escutar com delicadeza.", img: PH.meditation,
    txt: "A experiência subjetiva tratada como dado legítimo, em diálogo com métodos contemporâneos.",
    tags: ["Neurociência contemplativa", "Fenomenologia", "Bioeletromagnetismo", "Autorregulação", "Estados ampliados de percepção"] },
  { k: "escola", nome: "Escola Internacional INDEIHU", lema: "Formar quem cuida.", img: PH.library,
    txt: "Terapeutas, educadores e lideranças conscientes, formados em teoria, prática e percurso pessoal.",
    formacao: { meta: ["2 anos", "400 a 600 h", "6 módulos"], modulos: ["Consciência e Experiência Humana", "Corpo e Saúde Integral", "Terapias Integrativas", "Método TRAMA", "Fitoterapia e Alquimia Vegetal", "Ética e Caminho do Terapeuta"] } },
  { k: "clinica", nome: "Centro de Terapias Integrativas", lema: "Cuidado com tempo, ritmo e forma.", img: PH.clinic, src: LOCAL.acup1,
    txt: "Atendimentos personalizados para regular o sistema nervoso e restaurar a vitalidade.",
    tags: ["Acupuntura energética", "Frequências sonoras", "Práticas somáticas", "Retiros de regeneração"] },
  { k: "depura", nome: "Laboratório Depura Alquimia", lema: "A planta como mestra.", img: PH.amber,
    txt: "Pesquisa aplicada, biotecnologia botânica e desenvolvimento de produtos.",
    tags: ["Fitoterapia Científica", "Cosmética Bioativa", "Alquimia Vegetal", "Tecnologias Vibracionais"], link: "herbario" },
  { k: "cultura", nome: "Centro de Cultura, Arte e Consciência", lema: "A arte como linguagem da alma.", img: PH.art,
    txt: "Criação como prática de consciência, entre artistas, terapeutas e público.",
    tags: ["Sound healing", "Arte expressiva", "Música", "Residências artísticas"] },
  { k: "observatorio", nome: "Observatório de Transformações Humanas", lema: "Ler o tempo presente.", img: PH.stars,
    txt: "Estudos sobre transições culturais e a evolução da consciência coletiva.",
    tags: ["Transições culturais", "Consciência coletiva", "Práticas emergentes de saúde"] },
];

function NucleoModal({ n, onClose }) {
  useOverlay(!!n, onClose);
  if (!n) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-6" role="dialog" aria-modal="true" aria-label={n.nome}>
      <div className="absolute inset-0 bg-[#0E1324]/80 backdrop-blur-md anim-fade" onClick={onClose} />
      <div className="relative w-full sm:max-w-2xl max-h-[92svh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[#161D35] text-[#F6F4EE] border border-white/10 anim-rise">
        <Photo id={n.img} src={n.src} alt="" w={1200} className="h-52 sm:h-64" />
        <div className="absolute inset-x-0 top-0 h-52 sm:h-64 bg-gradient-to-t from-[#161D35] via-[#161D35]/30 to-transparent" />
        <button onClick={onClose} className="absolute top-4 right-4 rounded-full bg-[#0E1324]/70 p-2 hover:bg-[#0E1324]" aria-label="Fechar"><X size={18} strokeWidth={1.4} /></button>
        <div className="relative -mt-14 px-7 sm:px-10 pb-10">
          <h3 className="font-display text-3xl sm:text-4xl font-light leading-tight">{n.nome}</h3>
          <p className="mt-2 font-display italic text-xl text-[#E8C988]">{n.lema}</p>
          <p className="mt-5 text-[#F6F4EE]/70 leading-relaxed">{n.txt}</p>
          {n.tags && (
            <div className="mt-6 flex flex-wrap gap-2">
              {n.tags.map((t) => <span key={t} className="rounded-full border border-[#9D8DF1]/30 bg-[#3B2D5E]/40 px-3 py-1 text-xs">{t}</span>)}
            </div>
          )}
          {n.formacao && (
            <div className="mt-7 rounded-2xl border border-[#D4AF6A]/30 p-6">
              <p className="font-display text-xl">Formação em Desenvolvimento Humano Integral</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {n.formacao.meta.map((m) => <span key={m} className="text-[10.5px] tracking-[0.15em] uppercase rounded-full bg-[#D4AF6A]/15 text-[#E8C988] px-3 py-1">{m}</span>)}
              </div>
              <ol className="mt-5 grid sm:grid-cols-2 gap-x-6 gap-y-2.5">
                {n.formacao.modulos.map((m, i) => (
                  <li key={m} className="flex gap-3 items-baseline text-[14.5px]"><span className="font-display text-[#D4AF6A]">{i + 1}</span>{m}</li>
                ))}
              </ol>
            </div>
          )}
          {n.link && (
            <button onClick={() => { onClose(); setTimeout(() => scrollTo(n.link), 50); }} className="mt-7 inline-flex items-center gap-2 text-sm text-[#E8C988] hover:text-white transition-colors">
              Abrir o Herbário Alquímico <ArrowRight size={15} strokeWidth={1.4} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function Ecossistema() {
  const [sel, setSel] = useState(null);
  const span = ["lg:col-span-7 lg:row-span-2", "lg:col-span-5", "lg:col-span-5", "lg:col-span-4", "lg:col-span-4", "lg:col-span-4"];
  return (
    <section id="ecossistema" className="relative overflow-hidden bg-[#161D35] text-[#F6F4EE] py-28 sm:py-36">
      <Auras colors={[C.violet, C.indigo, C.violet2]} opacity={0.45} />
      <Biophotons density={35} />
      <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
        <Reveal>
          <Eyebrow>Ecossistema institucional</Eyebrow>
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <H2>Seis núcleos. <em className="text-[#C9BEFF]">Uma só trama.</em></H2>
            <p className="max-w-sm text-[#F6F4EE]/60">O que se investiga, se ensina. O que se ensina, se pratica.</p>
          </div>
        </Reveal>
        <div className="mt-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 auto-rows-[15rem] sm:auto-rows-[17rem] gap-4">
          {NUCLEOS.map((n, i) => (
            <Reveal key={n.k} delay={(i % 3) * 100} className={`${span[i]} h-full`}>
              <button onClick={() => setSel(n)} className="group relative h-full w-full overflow-hidden rounded-3xl text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF6A]">
                <Photo id={n.img} src={n.src} alt="" w={1000} className="absolute inset-0" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0E1324] via-[#0E1324]/50 to-[#3B2D5E]/10 transition-opacity duration-700 group-hover:opacity-80" />
                <div className="absolute inset-0 flex flex-col justify-end p-6 sm:p-7">
                  <span className="text-[10px] tracking-[0.3em] uppercase text-[#E8C988]">Núcleo 0{i + 1}</span>
                  <h3 className={`mt-2 font-display font-light leading-tight ${i === 0 ? "text-3xl sm:text-4xl" : "text-2xl"}`}>{n.nome}</h3>
                  <p className="mt-2 text-sm text-[#F6F4EE]/65 max-h-0 opacity-0 group-hover:max-h-10 group-hover:opacity-100 group-focus-visible:max-h-10 group-focus-visible:opacity-100 transition-all duration-700">{n.lema}</p>
                </div>
                <span className="absolute top-5 right-5 rounded-full border border-white/25 p-2 transition-all duration-500 group-hover:bg-[#D4AF6A] group-hover:border-[#D4AF6A] group-hover:text-[#0E1324]">
                  <ArrowUpRight size={15} strokeWidth={1.5} />
                </span>
              </button>
            </Reveal>
          ))}
        </div>
      </div>
      <NucleoModal n={sel} onClose={() => setSel(null)} />
    </section>
  );
}

/* ═════════════════════════ 4. Método TRAMA + Cartografia ═════════════════════════ */
const TRAMA = [
  { l: "T", nome: "Transformação", chaves: ["Transição", "Travessia", "Tempo", "Recordar"], txt: "Transformar é recordar a ordem essencial." },
  { l: "R", nome: "Ressonância", chaves: ["Regulação", "Ritmo", "Reciprocidade", "Ritual"], txt: "O organismo responde ao que vibra com ele." },
  { l: "A", nome: "Ancoragem", chaves: ["Alinhamento", "Aterramento", "Incorporação"], txt: "A mudança precisa habitar o corpo." },
  { l: "M", nome: "Movimento", chaves: ["Respiração", "Memória", "Som", "Vitalidade"], txt: "Onde o fluxo retorna, a vida circula." },
  { l: "A", nome: "Autonomia", chaves: ["Autoconhecimento", "Autorregulação", "Autoria"], txt: "Cuidado que fortalece a soberania, sem dependência." },
  { l: "✦", nome: "A Trama Viva", sub: "6ª Dimensão", chaves: ["Indivíduo", "Comunidade", "Terra", "Cosmos"], txt: "Quando um fio se reorganiza, toda a trama sente." },
];

/* ── Cartografia viva do ser: silhueta anatômica, meridianos e pontos por jornada ── */

/*
 * Silhueta: metade direita (do observador) em curvas cúbicas, espelhada para formar um
 * contorno único e contínuo. A metade espelhada recebe um leve deslocamento no ombro
 * (assimetria natural, como numa postura relaxada).
 */
const SIL_START = [210, 46];
const SIL_RIGHT = [
  [240, 46, 256, 68, 256, 96],      // cabeça
  [256, 118, 246, 136, 230, 144],   // mandíbula
  [228, 152, 228, 160, 232, 166],   // pescoço
  [252, 174, 280, 176, 296, 186],   // trapézio → ombro
  [312, 196, 318, 214, 318, 236],   // deltoide
  [320, 270, 326, 300, 328, 330],   // braço → cotovelo
  [332, 370, 336, 405, 336, 438],   // antebraço → punho
  [340, 462, 344, 490, 336, 516],   // mão (borda externa)
  [332, 528, 318, 528, 314, 516],   // pontas dos dedos
  [310, 492, 314, 462, 314, 440],   // palma → punho interno
  [312, 405, 306, 370, 304, 336],   // antebraço interno
  [302, 300, 298, 268, 292, 244],   // braço interno → axila
  [290, 280, 278, 310, 272, 336],   // flanco → cintura
  [270, 360, 284, 385, 286, 412],   // cintura → quadril
  [288, 470, 282, 540, 272, 590],   // coxa → joelho
  [268, 615, 276, 650, 272, 690],   // panturrilha
  [268, 725, 262, 750, 262, 768],   // tornozelo externo
  [266, 784, 272, 798, 264, 808],   // pé → dedos
  [252, 814, 232, 812, 228, 804],   // planta → calcanhar interno
  [226, 790, 230, 772, 230, 760],   // tornozelo interno
  [222, 720, 232, 680, 234, 640],   // panturrilha interna
  [236, 600, 230, 520, 214, 452],   // joelho interno → coxa interna
  [212, 448, 211, 446, 210, 446],   // períneo
];

function buildSilhouette(start, segs) {
  const mx = (x) => 420 - x;
  const my = (y) => y + 3 * Math.exp(-(((y - 200) / 45) ** 2)); // ombro esquerdo levemente mais baixo
  let d = `M${start[0]} ${start[1]}`;
  segs.forEach((s) => { d += ` C${s.join(" ")}`; });
  const ends = [start, ...segs.map((s) => [s[4], s[5]])];
  for (let i = segs.length - 1; i >= 0; i--) {
    const [c1x, c1y, c2x, c2y] = segs[i];
    const [px, py] = ends[i];
    d += ` C${mx(c2x)} ${my(c2y)} ${mx(c1x)} ${my(c1y)} ${mx(px)} ${my(py)}`;
  }
  return `${d} Z`;
}
const SILHUETA = buildSilhouette(SIL_START, SIL_RIGHT);

/* Linhas internas de referência, por vista */
const REFERENCIAS = {
  frente: [
    "M214 176 Q250 172 288 188", "M206 176 Q170 172 132 191",            // clavículas
    "M228 262 Q252 274 276 256", "M192 262 Q168 274 144 259",            // peitorais
    "M176 264 Q194 320 210 302 Q226 320 244 264",                        // arcos costais
    "M248 420 Q230 440 214 446", "M172 420 Q190 440 206 446",            // linhas inguinais
    "M192 99 Q198 103 204 99", "M216 99 Q222 103 228 99",                // olhos serenos, fechados
    "M242 584 Q252 574 262 584 Q262 600 252 604 Q242 600 242 584",       // patela direita
    "M158 584 Q168 574 178 584 Q178 600 168 604 Q158 600 158 584",       // patela esquerda
  ],
  costas: [
    "M232 200 C262 198 272 214 268 250 C262 268 244 266 234 252",        // escápula direita
    "M188 200 C158 198 148 214 152 250 C158 268 176 266 186 252",        // escápula esquerda
    "M168 410 Q210 394 252 410",                                         // crista ilíaca
    "M210 428 L210 446",                                                 // sulco glúteo
    "M244 596 Q254 602 264 596", "M156 596 Q166 602 176 596",            // fossas poplíteas
  ],
};

const MERIDIANOS = {
  VG: { nome: "Vaso Governador", d: { frente: ["M210 50 L210 146"], costas: ["M210 440 L210 50"] } },
  VC: { nome: "Vaso Concepção", d: { frente: ["M210 446 L210 150"] } },
  C: { nome: "Meridiano do Coração", d: { frente: ["M294 248 C304 300 310 380 316 440 L318 512"] } },
  PC: { nome: "Meridiano do Pericárdio", d: { frente: ["M128 236 C116 300 104 370 97 440 L94 520"] } },
  IG: { nome: "Meridiano do Intestino Grosso", d: { frente: ["M334 476 C334 420 328 340 318 240 L296 188"] } },
  E: { nome: "Meridiano do Estômago", d: { frente: ["M236 170 C240 260 246 340 262 410 C268 500 266 560 264 620 C262 680 258 740 256 800"] } },
  BP: { nome: "Meridiano do Baço-Pâncreas", d: { frente: ["M184 806 C188 780 192 760 193 740 C195 700 196 650 194 600 C192 530 196 480 198 430"] } },
  R: { nome: "Meridiano do Rim", d: { frente: ["M176 808 Q190 792 192 766 C190 720 188 670 190 620 C192 540 200 480 202 440 L204 300"], costas: ["M176 808 Q190 792 192 766"] } },
  F: { nome: "Meridiano do Fígado", d: { frente: ["M240 790 C232 760 232 720 230 680 C228 620 232 540 224 460 C232 400 244 340 246 290"] } },
  B: { nome: "Meridiano da Bexiga", d: { costas: ["M188 160 L188 440", "M168 192 L168 440"] } },
};

const AMBAS = ["genesis", "eon"];
const PONTOS = [
  { id: "VG20", py: "Bǎi Huì", nome: "Integração Céu-Terra", regiao: "Topo da cabeça", d: "Eleva a clareza mental e sela o despertar de um novo ciclo.", m: "VG", trilhas: AMBAS, vistas: ["frente", "costas"], x: 210, y: 52 },
  { id: "VC17", py: "Dàn Zhōng", nome: "Mar do Qi", regiao: "Centro do peito", d: "Dissolve nós emocionais e abre espaço para a expressão autêntica.", m: "VC", trilhas: AMBAS, vistas: ["frente"], x: 210, y: 250 },
  { id: "C7", py: "Shén Mén", nome: "Porta do Espírito", regiao: "Prega do punho", d: "Acalma a agitação mental, restaura o sono e convida o Shen soberano à sua morada.", m: "C", trilhas: AMBAS, vistas: ["frente"], x: 317, y: 442 },
  { id: "VC4", py: "Guān Yuán", nome: "Raiz da Vitalidade", regiao: "Baixo ventre", d: "Nutre a essência profunda (Jing) em quadros de esgotamento e burnout.", m: "VC", trilhas: AMBAS, vistas: ["frente"], x: 210, y: 392 },
  { id: "E36", py: "Zú Sān Lǐ", nome: "Sustentação Vital", regiao: "Abaixo do joelho", d: "Fortalece a energia cotidiana, a imunidade e a disposição física.", m: "E", trilhas: AMBAS, vistas: ["frente"], x: 264, y: 620 },
  { id: "F3", py: "Tài Chōng", nome: "Grande Impulso", regiao: "Dorso do pé", d: "Move estagnações e libera emoções antigas retidas no corpo.", m: "F", trilhas: AMBAS, vistas: ["frente"], x: 240, y: 790 },
  { id: "R1", py: "Yǒng Quán", nome: "Fonte que Brota", regiao: "Planta do pé", d: "Aterramento primordial que reconecta o organismo ao pulso da Terra.", m: "R", trilhas: AMBAS, vistas: ["frente", "costas"], x: 176, y: 808 },

  { id: "R3", py: "Tài Xī", nome: "Grande Riacho", regiao: "Tornozelo medial", d: "Nutre a raiz do Rim e a reserva de vitalidade; ancora quadros de exaustão.", m: "R", trilhas: ["genesis"], vistas: ["frente"], x: 192, y: 766 },
  { id: "BP6", py: "Sān Yīn Jiāo", nome: "Encontro dos Três Yin", regiao: "Perna medial, acima do tornozelo", d: "Harmoniza Baço, Fígado e Rim e apoia o sono e o repouso.", m: "BP", trilhas: ["genesis"], vistas: ["frente"], x: 194, y: 712, alerta: "Não utilizado na gestação." },
  { id: "VC6", py: "Qì Hǎi", nome: "Oceano do Qi", regiao: "Abaixo do umbigo", d: "Fortalece o Qi original e devolve energia ao cansaço profundo.", m: "VC", trilhas: ["genesis"], vistas: ["frente"], x: 210, y: 374 },
  { id: "PC6", py: "Nèi Guān", nome: "Passagem Interna", regiao: "Antebraço interno", d: "Acalma coração e mente e alivia a opressão no peito.", m: "PC", trilhas: ["genesis"], vistas: ["frente"], x: 98, y: 410 },
  { id: "IG4", py: "Hé Gǔ", nome: "Vale da União", regiao: "Mão, entre polegar e indicador", d: "Libera a tensão da cabeça e do rosto e põe o Qi do corpo em movimento.", m: "IG", trilhas: ["genesis"], vistas: ["frente"], x: 334, y: 476, alerta: "Não utilizado na gestação." },

  { id: "F14", py: "Qī Mén", nome: "Porta do Ciclo", regiao: "Tórax, abaixo do mamilo", d: "Último ponto do circuito dos meridianos: desfaz estagnações e ajuda a fechar ciclos.", m: "F", trilhas: ["eon"], vistas: ["frente"], x: 246, y: 290 },
  { id: "B13", py: "Fèi Shū", nome: "Assentimento do Pulmão", regiao: "Costas, altura de T3", d: "Fortalece o Pulmão, morada do Po, e a capacidade de soltar.", m: "B", trilhas: ["eon"], vistas: ["costas"], x: 188, y: 215 },
  { id: "B42", py: "Pò Hù", nome: "Porta do Po", regiao: "Costas, borda da escápula", d: "Acolhe a alma corpórea: luto, tristeza retida e despedidas.", m: "B", trilhas: ["eon"], vistas: ["costas"], x: 168, y: 215 },
  { id: "B15", py: "Xīn Shū", nome: "Assentimento do Coração", regiao: "Costas, altura de T5", d: "Acalma o Shen e restaura a ligação com o próprio coração.", m: "B", trilhas: ["eon"], vistas: ["costas"], x: 188, y: 245 },
  { id: "VG4", py: "Mìng Mén", nome: "Portão da Vida", regiao: "Lombar, abaixo de L2", d: "Aquece o fogo vital e sustenta o renascimento após grandes travessias.", m: "VG", trilhas: ["eon"], vistas: ["costas"], x: 210, y: 345 },
];

const FILTROS = [{ k: "todos", label: "Todos" }, { k: "genesis", label: "Gênesis" }, { k: "eon", label: "Éon" }];
const trilhaLabel = (t) => (t.length > 1 ? "Ambas as trilhas" : t[0] === "genesis" ? "Jornada Gênesis" : "Jornada Éon");
const visivelNo = (filtro) => PONTOS.filter((p) => filtro === "todos" || p.trilhas.includes(filtro));

function Cartografia() {
  const [filtro, setFiltro] = useState("todos");
  const [vista, setVista] = useState("frente");
  const [selId, setSelId] = useState("VG20");
  const visiveis = visivelNo(filtro);
  const p = PONTOS.find((x) => x.id === selId) || visiveis[0];

  const select = (pt) => {
    setSelId(pt.id);
    if (!pt.vistas.includes(vista)) setVista(pt.vistas[0]);
  };
  const changeFiltro = (f) => {
    setFiltro(f);
    const vis = visivelNo(f);
    if (!vis.some((x) => x.id === selId)) select(vis[0]);
  };
  const changeVista = (v) => {
    setVista(v);
    if (!p.vistas.includes(v)) {
      const first = visiveis.find((x) => x.vistas.includes(v));
      if (first) setSelId(first.id);
    }
  };

  const pontosNaVista = visiveis.filter((x) => x.vistas.includes(vista));
  const ativoNaVista = p.vistas.includes(vista);
  const right = p.x >= 210;
  const bw = 72, bx = right ? 340 : 8, edge = right ? bx : bx + bw;
  const by = Math.min(820, Math.max(20, p.y));

  return (
    <div className="mt-28 grid lg:grid-cols-12 gap-10 items-start">
      <div className="lg:col-span-6 relative">
        <div className="absolute inset-0 m-auto h-[80%] w-[80%] rounded-full blur-3xl opacity-40" style={{ background: `radial-gradient(circle, ${C.violet2}, transparent 70%)` }} aria-hidden="true" />
        <div className="relative z-10 mx-auto mb-4 flex w-max rounded-full border border-white/15 bg-[#0E1324]/70 p-1" role="tablist" aria-label="Vista do corpo">
          {[["frente", "Frente"], ["costas", "Costas"]].map(([k, l]) => (
            <button key={k} role="tab" aria-selected={vista === k} onClick={() => changeVista(k)}
              className={`rounded-full px-5 py-1.5 text-[12px] tracking-wide transition-all duration-500 ${vista === k ? "bg-[#D4AF6A] text-[#0E1324]" : "text-white/60 hover:text-white"}`}>
              {l}
            </button>
          ))}
        </div>
        <svg viewBox="0 0 420 840" className="relative mx-auto block h-[min(68svh,46rem)] w-auto max-w-full" role="img"
          aria-label={`Silhueta humana, vista de ${vista}, com meridianos e pontos energéticos`}>
          <defs>
            <filter id="cg-glow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="3.5" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
            <filter id="cg-blur" x="-20%" y="-10%" width="140%" height="120%"><feGaussianBlur stdDeviation="9" /></filter>
            <linearGradient id="cg-aura" gradientUnits="userSpaceOnUse" x1="0" y1="40" x2="0" y2="820">
              <stop offset="0%" stopColor={C.gold2} /><stop offset="45%" stopColor={C.lilac} /><stop offset="100%" stopColor={C.indigo2} />
            </linearGradient>
            <radialGradient id="cg-body" gradientUnits="userSpaceOnUse" cx="210" cy="300" r="520">
              <stop offset="0%" stopColor="#2A2350" /><stop offset="60%" stopColor="#171D3A" /><stop offset="100%" stopColor="#0F1429" />
            </radialGradient>
          </defs>

          {/* campo bioelétrico */}
          <path d={SILHUETA} fill="none" stroke="url(#cg-aura)" strokeWidth="30" opacity=".22" filter="url(#cg-blur)" className="breathe" style={{ transformOrigin: "210px 420px" }} />
          <path d={SILHUETA} fill="none" stroke="url(#cg-aura)" strokeWidth="1" opacity=".35" transform="translate(210 420) scale(1.045) translate(-210 -420)" />
          {/* corpo */}
          <path d={SILHUETA} fill="url(#cg-body)" stroke={C.gold} strokeWidth="1.1" strokeOpacity=".7" strokeLinejoin="round" />
          {/* eixo central e referências anatômicas */}
          <path d="M210 150 L210 446" stroke={C.lilac} strokeWidth=".5" strokeDasharray={vista === "costas" ? "3 4" : "1 6"} opacity=".35" />
          {REFERENCIAS[vista].map((d, i) => <path key={`${vista}-${i}`} d={d} fill="none" stroke={C.lilac} strokeWidth=".6" opacity=".3" strokeLinecap="round" />)}

          {/* meridianos */}
          {Object.entries(MERIDIANOS).flatMap(([k, m]) => (m.d[vista] || []).map((d, j) => {
            const on = ativoNaVista && p.m === k;
            return (
              <path key={`${vista}-${k}-${j}`} d={d} fill="none" stroke={on ? C.gold2 : C.lilac} strokeWidth={on ? 2 : 0.8}
                opacity={on ? 1 : 0.3} filter={on ? "url(#cg-glow)" : undefined} strokeLinecap="round" className="flow transition-all duration-700" />
            );
          }))}

          {/* pontos */}
          {pontosNaVista.map((pt, i) => {
            const on = pt.id === p.id;
            return (
              <g key={pt.id} tabIndex={0} role="button" aria-label={`${pt.id} ${pt.py}, ${pt.regiao}`} aria-pressed={on}
                onMouseEnter={() => select(pt)} onFocus={() => select(pt)} onClick={() => select(pt)}
                onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && select(pt)}
                className="cursor-pointer focus:outline-none">
                <circle cx={pt.x} cy={pt.y} r="15" fill="transparent" />
                <circle cx={pt.x} cy={pt.y} r="5" fill="none" stroke={C.gold} strokeWidth="1" className="pulse-pt" style={{ animationDelay: `${(i % 5) * 0.35}s` }} />
                <circle cx={pt.x} cy={pt.y} r={on ? 6 : 3.8} fill={on ? C.gold2 : C.gold} filter="url(#cg-glow)" className="transition-all duration-500" />
              </g>
            );
          })}

          {/* linha-guia + badge do ponto ativo */}
          {ativoNaVista && (
            <g key={p.id} className="anim-fade" pointerEvents="none">
              <path d={`M${p.x} ${p.y} L${p.x + (right ? 12 : -12)} ${by} L${edge} ${by}`} fill="none" stroke={C.gold2} strokeWidth=".8" strokeDasharray="2 3" />
              <rect x={bx} y={by - 14} width={bw} height="28" rx="14" fill={C.indigo} stroke={C.gold} strokeWidth=".9" />
              <text x={bx + bw / 2} y={by + 5} textAnchor="middle" fontSize="14" fill={C.gold2} letterSpacing="1" className="font-body">{p.id}</text>
            </g>
          )}
        </svg>
      </div>

      <div className="lg:col-span-6 lg:pt-12">
        <Eyebrow>Cartografia viva do ser</Eyebrow>
        <h3 className="font-display text-4xl sm:text-5xl font-light leading-tight">Pontos do cuidado. <em className="text-[#E8C988]">Um mapa de retorno.</em></h3>
        <p className="mt-4 text-[#F6F4EE]/55 text-sm">Passe o cursor ou toque nos pontos luminosos. Filtre pela jornada.</p>

        <div className="mt-6 inline-flex rounded-full border border-white/15 p-1" role="tablist" aria-label="Filtrar pontos por jornada">
          {FILTROS.map((f) => (
            <button key={f.k} role="tab" aria-selected={filtro === f.k} onClick={() => changeFiltro(f.k)}
              className={`rounded-full px-4 py-1.5 text-[12px] tracking-wide transition-all duration-500 ${filtro === f.k ? "bg-white/90 text-[#0E1324]" : "text-white/60 hover:text-white"}`}>
              {f.label}
            </button>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {visiveis.map((pt) => (
            <button key={pt.id} onClick={() => select(pt)} aria-pressed={pt.id === p.id}
              className={`rounded-full px-3 py-1.5 text-xs tracking-wider border transition-all duration-500 ${pt.id === p.id ? "bg-[#D4AF6A] border-[#D4AF6A] text-[#0E1324]" : "border-white/20 text-[#F6F4EE]/70 hover:border-[#D4AF6A]"}`}>
              {pt.id}
            </button>
          ))}
        </div>

        <div key={p.id} className="mt-7 rounded-3xl border border-white/10 bg-white/[0.04] backdrop-blur-sm p-7 sm:p-9 anim-rise">
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="font-display text-5xl text-[#E8C988] leading-none">{p.id}</span>
              <p className="mt-2 font-display italic text-xl text-[#C9BEFF]">{p.py}</p>
            </div>
            <span className="text-right text-[10.5px] tracking-[0.2em] uppercase text-[#F6F4EE]/45 max-w-[10rem]">{p.regiao}</span>
          </div>
          <h4 className="mt-6 font-display text-3xl font-light">{p.nome}</h4>
          <p className="mt-2 text-[#F6F4EE]/75 leading-relaxed">{p.d}</p>
          {p.alerta && <p className="mt-3 text-[12px] text-[#E8C988]/80">{p.alerta}</p>}
          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
            <span className="flex items-center gap-2 text-[11px] tracking-[0.2em] uppercase text-[#52B788]"><span className="h-px w-6 bg-[#52B788]" />{MERIDIANOS[p.m].nome}</span>
            <span className={`rounded-full px-3 py-1 text-[11px] border ${p.trilhas.length > 1 ? "border-[#E8C988]/40 text-[#E8C988]" : p.trilhas[0] === "genesis" ? "border-[#52B788]/50 text-[#7FD1A8]" : "border-[#9D8DF1]/50 text-[#C9BEFF]"}`}>
              {trilhaLabel(p.trilhas)}
            </span>
          </div>
        </div>
        <p className="mt-5 text-[11.5px] text-[#F6F4EE]/40 leading-relaxed">Pontos utilizados nos protocolos clínicos do Instituto, sempre aplicados por terapeutas habilitados, após avaliação individual.</p>
      </div>
    </div>
  );
}

function Trama() {
  const [i, setI] = useState(0);
  const t = TRAMA[i];
  return (
    <section id="trama" className="relative overflow-hidden bg-[#0E1324] text-[#F6F4EE] py-28 sm:py-36">
      <Auras colors={[C.violet, C.violet2, C.jade]} opacity={0.4} />
      <Biophotons density={40} />
      <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
        <div className="grid lg:grid-cols-12 gap-8 items-end">
          <Reveal className="lg:col-span-7">
            <Eyebrow>Metodologia proprietária · Luis Vicente Romero Espinosa</Eyebrow>
            <H2>Método <span className="shimmer-text">TRAMA</span></H2>
            <p className="mt-4 font-display italic text-xl sm:text-2xl text-[#C9BEFF]">Biotecnologia Vibracional de Reorganização Holoenergética</p>
          </Reveal>
          <Reveal delay={150} className="lg:col-span-5">
            <p className="text-[#F6F4EE]/60 leading-relaxed">
              O corpo como tear vivo, na visão da tecelagem Muisca. Meridianos e nadis são a urdidura; a vida tece a trama.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {["Tecelagem Muisca", "Medicina Tradicional Chinesa", "Neurofisiologia", "Bioeletricidade celular", "Sistemas complexos"].map((x) => (
                <span key={x} className="rounded-full border border-white/15 px-3 py-1 text-[11px] text-[#F6F4EE]/65">{x}</span>
              ))}
            </div>
          </Reveal>
        </div>

        <Reveal delay={200}>
          <div className="relative mt-16">
            <LoomThreads className="absolute inset-x-0 top-1/2 -translate-y-1/2" lines={5} height={120} opacity={0.6} />
            <div className="relative grid grid-cols-6 gap-2 sm:gap-6 pointer-events-none" role="tablist" aria-label="Dimensões do Método TRAMA">
              {TRAMA.map((x, k) => (
                <button key={k} role="tab" aria-selected={k === i} onClick={() => setI(k)} onMouseEnter={() => setI(k)} className="pointer-events-auto group flex flex-col items-center gap-3">
                  <span className={`flex items-center justify-center rounded-full border font-display transition-all duration-700 h-12 w-12 text-2xl sm:h-24 sm:w-24 sm:text-5xl ${
                    k === i ? "bg-[#D4AF6A] border-[#D4AF6A] text-[#0E1324] shadow-[0_0_50px_rgba(212,175,106,.5)]" : "bg-[#0E1324]/80 border-white/20 text-[#F6F4EE]/80 group-hover:border-[#9D8DF1]"
                  }`}>{x.l}</span>
                  <span className={`hidden sm:block text-[10.5px] tracking-[0.14em] uppercase transition-colors duration-500 ${k === i ? "text-[#E8C988]" : "text-white/35"}`}>{x.sub || x.nome}</span>
                </button>
              ))}
            </div>
          </div>
          <div key={i} className="mt-10 mx-auto max-w-3xl text-center anim-rise">
            <h3 className="font-display text-4xl sm:text-5xl font-light">{t.nome}</h3>
            <p className="mt-3 font-display italic text-2xl text-[#F6F4EE]/80">{t.txt}</p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {t.chaves.map((c) => <span key={c} className="rounded-full bg-[#3B2D5E]/60 border border-[#9D8DF1]/30 px-3 py-1 text-xs">{c}</span>)}
            </div>
          </div>
        </Reveal>

        <Cartografia />

        <Reveal>
          <p className="mt-24 text-center font-display italic text-3xl sm:text-5xl font-light">
            “Curar é voltar a tecer <span className="shimmer-text">a trama da existência.</span>”
          </p>
        </Reveal>
      </div>
    </section>
  );
}

/* ═════════════════════════ 4b. Fundador & Big Numbers ═════════════════════════ */
function CountUp({ to, format = (n) => n, duration = 1800 }) {
  const [ref, inView] = useInView(0.4);
  const reduced = useReducedMotion();
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!inView) return;
    if (reduced) { setN(to); return; }
    let raf = 0;
    const t0 = performance.now();
    const step = (t) => {
      const p = Math.min(1, (t - t0) / duration);
      setN(Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [inView, reduced, to, duration]);
  return <span ref={ref}>{format(n)}</span>;
}

const NUMEROS = [
  { big: <>+<CountUp to={30} /></>, label: "anos de especialização" },
  { big: <>+<CountUp to={1000} format={(n) => (n >= 1000 ? "1k" : n)} /></>, label: "pacientes transformados" },
  { big: "Auto-desenvolvimento", label: "foco", small: true },
  { big: "Medicina Chinesa & Xamanismo", label: "integração", small: true },
];

function Fundador() {
  return (
    <section id="fundador" className="relative overflow-hidden bg-[#ECE8DE] text-[#1A1C22] py-28 sm:py-36">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="grid grid-cols-2 lg:grid-cols-4 border-y border-[#1A1C22]/10">
          {NUMEROS.map((x, i) => (
            <Reveal key={i} delay={i * 120} className={`py-10 px-4 sm:px-6 ${i % 2 ? "border-l" : ""} ${i > 0 ? "lg:border-l" : ""} ${i > 1 ? "border-t lg:border-t-0" : ""} border-[#1A1C22]/10`}>
              <p className={`font-display font-light leading-none text-[#245949] ${x.small ? "text-[1.35rem] sm:text-3xl leading-tight hyphens-auto break-words" : "text-6xl sm:text-7xl"}`} lang="pt-BR">{x.big}</p>
              <p className="mt-3 text-[10.5px] tracking-[0.25em] uppercase text-[#1A1C22]/50">{x.label}</p>
            </Reveal>
          ))}
        </div>

        <div className="mt-24 grid lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          <Reveal className="lg:col-span-5">
            <div className="relative mx-auto max-w-md px-2 sm:px-0">
              <div className="absolute -inset-1 sm:-inset-4 rounded-[2.4rem] border border-[#D4AF6A]/60" aria-hidden="true" />
              <Photo src={LOCAL.fundador} alt="Retrato do Profº Luis Vicente Romero Espinosa" position="50% 12%" className="aspect-[4/5] rounded-[2rem]" />
              <span className="absolute -bottom-5 left-6 rounded-full bg-[#0E1324] px-5 py-2 text-[10.5px] tracking-[0.25em] uppercase text-[#E8C988]">Fundador · Método TRAMA</span>
            </div>
          </Reveal>
          <div className="lg:col-span-7">
            <Reveal><Eyebrow dark={false}>Direção e fundação</Eyebrow></Reveal>
            <Reveal delay={100}>
              <H2 dark={false}>Profº Luis <em className="text-[#6D59A8]">Romero Espinosa</em></H2>
              <p className="mt-3 text-sm text-[#1A1C22]/50">Luis Vicente Romero Espinosa · autor do Método TRAMA</p>
            </Reveal>
            <Reveal delay={200}>
              <p className="mt-8 max-w-xl text-[17px] leading-relaxed text-[#1A1C22]/70">
                Mais de três décadas dedicadas à Medicina Tradicional Chinesa, às tradições andinas e à alquimia vegetal.
              </p>
              <p className="mt-4 max-w-xl text-[17px] leading-relaxed text-[#1A1C22]/70">
                Seu trabalho de escuta oracular orienta cada pessoa a um caminho de autocentramento, autocura e autorrealização.
              </p>
            </Reveal>
            <Reveal delay={300}>
              <div className="mt-8 flex flex-wrap gap-2">
                {["Medicina Tradicional Chinesa", "Tradições andinas", "Alquimia", "Escuta oracular"].map((x) => (
                  <span key={x} className="rounded-full border border-[#245949]/30 px-3 py-1 text-xs text-[#245949]">{x}</span>
                ))}
              </div>
              <blockquote className="mt-10 border-l border-[#D4AF6A] pl-5 font-display italic text-2xl leading-snug text-[#1A1C22]/85 max-w-xl">
                “Curar é voltar a tecer a trama da existência.”
              </blockquote>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ═════════════════════════ 5. Herbário Alquímico ═════════════════════════ */
const P = (props) => <path pathLength="1" fill="none" {...props} />;
function Leaf({ x, y, l, w, a, color }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${a})`} stroke={color}>
      <P d={`M0 0 Q ${w} ${-l / 2} 0 ${-l} Q ${-w} ${-l / 2} 0 0`} />
      <P d={`M0 0 L0 ${-l * 0.82}`} strokeWidth=".6" />
    </g>
  );
}
const G = "#A9843E", E = "#245949", V = "#6D59A8";

const PLANT_ART = {
  lavanda: (
    <>
      <P d="M60 150 Q57 100 48 36" stroke={E} /><P d="M60 150 Q61 98 60 28" stroke={E} /><P d="M60 150 Q64 100 73 38" stroke={E} />
      {[[48, 36, 54, 78], [60, 28, 60.5, 72], [73, 38, 67, 80]].map(([x1, y1, x2, y2], s) =>
        Array.from({ length: 6 }).map((_, k) => {
          const t = k / 5, cx = x1 + (x2 - x1) * t, cy = y1 + (y2 - y1) * t;
          return <ellipse key={`${s}-${k}`} pathLength="1" cx={cx + (k % 2 ? 2.6 : -2.6)} cy={cy} rx="2.2" ry="3.6" fill="none" stroke={V} />;
        })
      )}
      <Leaf x={60} y={146} l={34} w={3.5} a={-38} color={E} /><Leaf x={60} y={146} l={30} w={3.5} a={34} color={E} />
    </>
  ),
  alecrim: (
    <>
      <P d="M60 152 Q63 95 57 22" stroke={E} />
      {Array.from({ length: 12 }).map((_, k) => {
        const y = 140 - k * 9.5, x = 60 + Math.sin(k / 3) * 2;
        return <g key={k}><P d={`M${x} ${y} Q ${x - 8} ${y - 2} ${x - 14} ${y - 8}`} stroke={E} /><P d={`M${x} ${y - 4} Q ${x + 8} ${y - 6} ${x + 14} ${y - 12}`} stroke={E} /></g>;
      })}
      {[[52, 30], [64, 40], [50, 52]].map(([x, y], k) => <circle key={k} pathLength="1" cx={x} cy={y} r="2.8" fill="none" stroke={V} />)}
    </>
  ),
  ashwagandha: (
    <>
      <P d="M14 96 L106 96" stroke={G} strokeDasharray="2 3" />
      <P d="M60 96 Q60 62 58 26" stroke={E} />
      <Leaf x={59} y={82} l={26} w={9} a={-55} color={E} /><Leaf x={59} y={70} l={24} w={9} a={50} color={E} /><Leaf x={58} y={52} l={20} w={7} a={-48} color={E} />
      <P d="M66 46 Q76 40 78 50 Q76 60 68 56 Q63 52 66 46" stroke={G} /><circle pathLength="1" cx="72" cy="50" r="2.4" fill="none" stroke={G} />
      <P d="M60 96 Q57 122 51 152" stroke={G} /><P d="M60 96 Q66 125 74 150" stroke={G} />
      <P d="M58 112 Q45 120 36 136" stroke={G} strokeWidth=".7" /><P d="M64 116 Q80 122 90 134" stroke={G} strokeWidth=".7" /><P d="M54 130 Q48 140 44 150" stroke={G} strokeWidth=".6" />
    </>
  ),
  tulsi: (
    <>
      <P d="M60 152 L60 40" stroke={E} />
      {[130, 104, 78].map((y, k) => <g key={y}><Leaf x={60} y={y} l={28 - k * 3} w={10 - k} a={-62} color={E} /><Leaf x={60} y={y} l={28 - k * 3} w={10 - k} a={62} color={E} /></g>)}
      <P d="M60 40 L60 12" stroke={V} />
      {[16, 22, 28, 34].map((y) => <P key={y} d={`M54 ${y} Q60 ${y - 3} 66 ${y}`} stroke={V} />)}
    </>
  ),
  reishi: (
    <>
      <P d="M18 70 Q22 28 68 30 Q110 34 104 62 Q100 76 60 78 Q26 79 18 70" stroke={G} />
      <P d="M30 66 Q34 42 68 41 Q96 45 94 62" stroke={G} strokeWidth=".7" />
      <P d="M42 66 Q46 52 68 52 Q85 54 84 64" stroke={G} strokeWidth=".6" />
      <P d="M56 78 Q52 112 58 150" stroke={E} /><P d="M66 78 Q64 112 68 150" stroke={E} />
      <P d="M40 150 Q62 144 86 150" stroke={E} strokeWidth=".7" />
    </>
  ),
  rosa: (
    <>
      <P d="M40 52 c3 -3 8 0 5 5 c-3 5 -12 3 -11 -4 c1 -9 14 -11 18 -2 c4 9 -4 18 -14 16 c-10 -2 -15 -14 -8 -22 c6 -7 20 -6 24 4" stroke={V} />
      <P d="M40 72 Q44 110 56 150" stroke={E} /><Leaf x={46} y={104} l={18} w={6} a={-60} color={E} />
      {Array.from({ length: 14 }).map((_, k) => (
        <ellipse key={k} pathLength="1" cx="82" cy="46" rx="2.6" ry="7.5" fill="none" stroke={G} transform={`rotate(${k * (360 / 14)} 82 58)`} />
      ))}
      <circle pathLength="1" cx="82" cy="58" r="4.5" fill="none" stroke={G} />
      <P d="M82 70 Q76 110 58 150" stroke={E} /><Leaf x={74} y={112} l={18} w={6} a={58} color={E} />
    </>
  ),
};

const PLANTAS = [
  { k: "lavanda", nome: "Lavanda", lat: "Lavandula angustifolia", ess: "Serenidade neural", nota: "Destilada devagar, cede um hidrolato calmante: um convite para o sistema nervoso pousar.", linha: "Hidrolatos terapêuticos", dep: "Alquimia Vegetal" },
  { k: "alecrim", nome: "Alecrim", lat: "Salvia rosmarinus", ess: "Clareza solar", nota: "Planta do sol e da memória. Em tônicos e limpezas de campo, desperta foco e presença.", linha: "Essências espagíricas", dep: "Alquimia Vegetal" },
  { k: "ashwagandha", nome: "Ashwagandha", lat: "Withania somnifera", ess: "Restauração do Jing", nota: "Raiz adaptógena da tradição ayurvédica, estudada no apoio à resposta ao estresse.", linha: "Adaptógenos", dep: "Fitoterapia Científica" },
  { k: "tulsi", nome: "Tulsi", lat: "Ocimum tenuiflorum · Manjericão Sagrado", ess: "Integração emocional", nota: "Equilíbrio entre mente e coração, em infusões e elixires de uso contínuo.", linha: "Elixires botânicos", dep: "Tecnologias Vibracionais" },
  { k: "reishi", nome: "Reishi", lat: "Ganoderma lucidum", ess: "Longevidade celular", nota: "O cogumelo da longa vida nos textos chineses, pesquisado por seu papel na imunidade.", linha: "Suplementos botânicos", dep: "Fitoterapia Científica" },
  { k: "rosa", nome: "Rosa & Calêndula", lat: "Rosa damascena · Calendula officinalis", ess: "Abertura afetiva", nota: "A rosa abre o coração; a calêndula repara a pele. Juntas, sustentam a linha regenerativa.", linha: "Dermocosméticos regenerativos", dep: "Cosmética Bioativa" },
];

const DEPTS = ["Fitoterapia Científica", "Cosmética Bioativa", "Alquimia Vegetal", "Tecnologias Vibracionais"];
const FRENTES = [
  ["Hidrolatos terapêuticos", "Alquimia Vegetal"], ["Óleos alquímicos", "Alquimia Vegetal"], ["Essências espagíricas", "Alquimia Vegetal"],
  ["Suplementos botânicos", "Fitoterapia Científica"], ["Adaptógenos", "Fitoterapia Científica"], ["Vitalidade", "Fitoterapia Científica"], ["Sono e repouso", "Fitoterapia Científica"],
  ["Dermocosméticos regenerativos", "Cosmética Bioativa"], ["Cuidados pós-procedimento", "Cosmética Bioativa"],
  ["Cosmética vibracional", "Tecnologias Vibracionais"], ["Elixires botânicos", "Tecnologias Vibracionais"], ["Equilíbrio emocional", "Tecnologias Vibracionais"],
];

function PlantCard({ p, i, dep }) {
  const [ref, inView] = useInView(0.3);
  const [open, setOpen] = useState(false);
  const dim = dep && dep !== p.dep;
  return (
    <div ref={ref} className={`transition-opacity duration-700 ${dim ? "opacity-30" : "opacity-100"}`}>
      <button onClick={() => setOpen(!open)} aria-expanded={open}
        className="group w-full text-left rounded-3xl border border-[#1A1C22]/10 bg-[#FBFAF6] p-6 hover:shadow-[0_30px_60px_-30px_rgba(36,89,73,.45)] hover:-translate-y-1 transition-all duration-700">
        <div className="relative aspect-[4/5] rounded-2xl bg-[radial-gradient(circle_at_50%_40%,#fff,#F1EEE4)] overflow-hidden">
          <span className="absolute top-3 left-4 font-display text-xs text-[#A9843E] tracking-widest">Nº {String(i + 1).padStart(2, "0")}</span>
          <svg viewBox="0 0 120 160" className={`draw ${inView ? "on" : ""} absolute inset-0 m-auto h-[85%] w-auto transition-transform duration-1000 group-hover:scale-105`} strokeWidth="1" strokeLinecap="round" aria-hidden="true">
            {PLANT_ART[p.k]}
          </svg>
        </div>
        <div className="mt-5 flex items-start justify-between gap-3">
          <div>
            <h3 className="font-display text-2xl leading-tight">{p.nome}</h3>
            <p className="mt-0.5 text-[11.5px] italic text-[#1A1C22]/45">{p.lat}</p>
          </div>
          <span className="mt-1 rounded-full border border-[#1A1C22]/15 p-1.5 text-[#245949]">{open ? <Minus size={13} /> : <Plus size={13} />}</span>
        </div>
        <p className="mt-3 text-[11px] tracking-[0.2em] uppercase text-[#245949]">{p.ess}</p>
        <div className={`grid transition-all duration-700 ${open ? "grid-rows-[1fr] opacity-100 mt-4" : "grid-rows-[0fr] opacity-0"}`}>
          <div className="overflow-hidden">
            <p className="border-l border-[#D4AF6A] pl-4 text-[14px] leading-relaxed text-[#1A1C22]/70">{p.nota}</p>
            <p className="mt-4 text-xs text-[#1A1C22]/55">Linha <span className="text-[#1A1C22]">{p.linha}</span> · {p.dep}</p>
          </div>
        </div>
      </button>
    </div>
  );
}

function Herbario() {
  const [dep, setDep] = useState(null);
  const [all, setAll] = useState(false);
  return (
    <section id="herbario" className="relative bg-[#F6F4EE] text-[#1A1C22] py-28 sm:py-36 overflow-hidden">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="grid lg:grid-cols-12 gap-10 items-end">
          <Reveal className="lg:col-span-7">
            <Eyebrow dark={false}>Laboratório Depura Alquimia</Eyebrow>
            <H2 dark={false}>Herbário <em className="text-[#245949]">Alquímico</em></H2>
            <p className="mt-5 max-w-md text-[#1A1C22]/60">Seis matrizes botânicas. Toque em cada planta para ler sua nota alquímica.</p>
          </Reveal>
          <Reveal delay={150} className="lg:col-span-5">
            <div className="group relative">
              <Photo id={PH.amber} alt="Frasco âmbar de óleo botânico sob luz natural" className="aspect-[16/10] rounded-3xl" w={1000} />
              <span className="absolute bottom-4 left-4 rounded-full bg-[#F6F4EE]/90 px-4 py-1.5 text-[11px] tracking-[0.2em] uppercase text-[#245949]">Biotecnologia botânica</span>
            </div>
          </Reveal>
        </div>

        <div className="mt-12 flex flex-wrap gap-2" role="group" aria-label="Filtrar por departamento">
          {DEPTS.map((d) => (
            <button key={d} onClick={() => setDep(dep === d ? null : d)} aria-pressed={dep === d}
              className={`rounded-full px-4 py-2 text-[13px] border transition-all duration-500 ${dep === d ? "bg-[#245949] border-[#245949] text-white" : "border-[#1A1C22]/15 text-[#1A1C22]/70 hover:border-[#245949]"}`}>
              {d}
            </button>
          ))}
        </div>

        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {PLANTAS.map((p, i) => (
            <Reveal key={p.k} delay={(i % 3) * 120}><PlantCard p={p} i={i} dep={dep} /></Reveal>
          ))}
        </div>

        <div className="mt-12">
          <button onClick={() => setAll(!all)} aria-expanded={all} className="group inline-flex items-center gap-3 text-sm text-[#245949] hover:text-[#1A1C22] transition-colors duration-500">
            <span className="rounded-full border border-[#245949]/40 p-1.5 transition-transform duration-500 group-hover:rotate-90">{all ? <Minus size={13} /> : <Plus size={13} />}</span>
            {all ? "Recolher" : "Ver as 12 frentes completas do Laboratório"}
          </button>
          <div className={`grid transition-all duration-700 ${all ? "grid-rows-[1fr] opacity-100 mt-6" : "grid-rows-[0fr] opacity-0"}`}>
            <div className="overflow-hidden">
              <ul className="grid sm:grid-cols-2 lg:grid-cols-4 gap-px rounded-2xl overflow-hidden border border-[#1A1C22]/10 bg-[#1A1C22]/10">
                {FRENTES.map(([n, d], i) => (
                  <li key={n} className={`bg-[#FBFAF6] p-5 transition-opacity duration-500 ${dep && dep !== d ? "opacity-30" : ""}`}>
                    <span className="font-display text-sm text-[#A9843E]">{String(i + 1).padStart(2, "0")}</span>
                    <p className="font-display text-lg leading-tight mt-1">{n}</p>
                    <p className="text-[11px] text-[#1A1C22]/45 mt-1">{d}</p>
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-[11.5px] text-[#1A1C22]/45">Linhas desenvolvidas conforme a regulamentação sanitária aplicável. Não substituem orientação médica.</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ═════════════════════════ 6. Jornadas ═════════════════════════ */
function BreathHalo() {
  const reduced = useReducedMotion();
  const [phase, setPhase] = useState("in");
  const [ref, inView] = useInView(0.3, false);
  useEffect(() => {
    if (reduced || !inView) return;
    let t;
    const loop = (p) => { setPhase(p); t = setTimeout(() => loop(p === "in" ? "out" : "in"), p === "in" ? 4000 : 6000); };
    loop("in");
    return () => clearTimeout(t);
  }, [reduced, inView]);
  const inhale = phase === "in";
  return (
    <div ref={ref} className="relative mx-auto flex h-72 w-72 sm:h-96 sm:w-96 items-center justify-center">
      <div
        className="absolute inset-0 rounded-full ease-in-out"
        style={{
          transform: `scale(${inhale ? 1 : 0.62})`,
          transitionProperty: "transform, box-shadow",
          transitionDuration: inhale ? "4000ms" : "6000ms",
          background: `radial-gradient(circle, ${C.jadeLight}33 0%, ${C.violet2}22 45%, transparent 70%)`,
          boxShadow: inhale ? `0 0 120px ${C.gold}33` : "0 0 40px transparent",
        }}
      >
        <svg viewBox="-100 -100 200 200" className="spin-slow h-full w-full" aria-hidden="true">
          <g fill="none" strokeWidth=".5">
            {Array.from({ length: 12 }).map((_, k) => (
              <ellipse key={k} rx="20" ry="62" stroke={k % 2 ? C.lilac : C.gold} opacity=".55" transform={`rotate(${k * 15})`} />
            ))}
            <circle r="96" stroke={C.gold} opacity=".4" /><circle r="30" stroke={C.jadeLight} opacity=".6" />
          </g>
        </svg>
      </div>
      <div className="relative text-center">
        <p key={phase} className="font-display text-3xl sm:text-4xl font-light text-[#F6F4EE] anim-fade">{inhale ? "Inspirar" : "Soltar"}</p>
        <p className="mt-1 text-[11px] tracking-[0.3em] uppercase text-[#E8C988]">{inhale ? "4 segundos" : "6 segundos"}</p>
      </div>
    </div>
  );
}

const FASES = ["Limiar", "Travessia", "Retorno"];
const TRILHAS = [
  { k: "genesis", num: "Trilha I", nome: "Jornada Gênesis", tipo: "Clínico-Integrativa", img: PH.sunrise, src: LOCAL.acup2, icon: Sun,
    tag: "De volta à origem: recordando a harmonia primordial.",
    para: ["Executivos", "Burnout", "Exaustão sistêmica", "Sono", "Ansiedade", "Recuperação física"],
    fases: [
      ["Chá fitoterapêutico cerimonial", "Escalda-pés ou ofurô", "Pulso e Hara"],
      ["Acupuntura de ancoragem", "Diapasões", "Cromoterapia", "Banho sonoro"],
      ["Fitoterapia personalizada", "Integração 48 h e 7 dias"],
    ],
    theme: { bg: "linear-gradient(160deg,#245949 0%,#132A23 55%,#0E1324 100%)", accent: C.gold2, chip: "border-[#E8C988]/40" } },
  { k: "eon", num: "Trilha II", nome: "Jornada Éon", tipo: "Xamânico-Ritual", img: PH.moon, icon: Moon,
    tag: "Além do que você conhece de si mesmo: onde tudo se refaz.",
    para: ["Grandes transições", "Luto", "Ritos de passagem", "Encerramento de ciclos"],
    fases: [
      ["Defumação", "Banho purificante de ervas"],
      ["Acupuntura de liberação profunda", "Vivência expressiva de despedida", "Banho sonoro de gestação"],
      ["Palavra-semente", "Semana Sagrada", "Integração 48 h e 7 dias"],
    ],
    nota: "Requer conversa prévia de alinhamento e avaliação de adequação de 30 minutos.",
    theme: { bg: "linear-gradient(160deg,#3B2D5E 0%,#161D35 55%,#0E1324 100%)", accent: "#C9BEFF", chip: "border-[#9D8DF1]/40" } },
];

function TrilhaCard({ t, onSelectIntent }) {
  const [f, setF] = useState(0);
  const Icon = t.icon;
  return (
    <article className="group relative overflow-hidden rounded-[2rem] text-[#F6F4EE] h-full flex flex-col" style={{ background: t.theme.bg }}>
      <div className="relative h-56 sm:h-64">
        <Photo id={t.img} src={t.src} alt="" w={1100} className="absolute inset-0 opacity-70" />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-[#0E1324]/0" style={{ background: `linear-gradient(to bottom, transparent 30%, ${t.k === "eon" ? "#3B2D5E" : "#245949"})` }} />
        <span className="absolute top-5 left-6 text-[10.5px] tracking-[0.3em] uppercase" style={{ color: t.theme.accent }}>{t.num} · {t.tipo}</span>
        <Icon size={22} strokeWidth={1.1} className="absolute top-5 right-6" style={{ color: t.theme.accent }} />
      </div>
      <div className="relative -mt-10 px-7 sm:px-10 pb-9 flex-1 flex flex-col">
        <h3 className="font-display text-4xl sm:text-5xl font-light">{t.nome}</h3>
        <p className="mt-2 font-display italic text-lg" style={{ color: t.theme.accent }}>“{t.tag}”</p>
        <div className="mt-5 flex flex-wrap gap-1.5">
          {t.para.map((x) => <span key={x} className={`rounded-full border ${t.theme.chip} px-2.5 py-0.5 text-[11.5px] text-white/80`}>{x}</span>)}
        </div>
        <div className="mt-7 inline-flex self-start rounded-full bg-black/25 p-1" role="tablist">
          {FASES.map((n, k) => (
            <button key={n} role="tab" aria-selected={f === k} onClick={() => setF(k)}
              className={`rounded-full px-4 py-1.5 text-[12px] transition-all duration-500 ${f === k ? "bg-white/90 text-[#0E1324]" : "text-white/60 hover:text-white"}`}>{n}</button>
          ))}
        </div>
        <ul key={f} className="mt-5 space-y-2 anim-rise">
          {t.fases[f].map((x) => (
            <li key={x} className="flex items-center gap-3 text-[15px]"><Check size={14} strokeWidth={1.6} style={{ color: t.theme.accent }} />{x}</li>
          ))}
        </ul>
        {t.nota && (
          <p className="mt-6 flex gap-2.5 rounded-xl border border-[#9D8DF1]/30 bg-black/15 p-4 text-[13px] text-white/70">
            <ShieldCheck size={16} strokeWidth={1.3} className="shrink-0 text-[#C9BEFF] mt-0.5" />{t.nota}
          </p>
        )}
        <button onClick={() => { onSelectIntent?.(t.nome); scrollTo("contato"); }} className="mt-auto pt-8 self-start inline-flex items-center gap-2 text-sm hover:gap-3 transition-all duration-500" style={{ color: t.theme.accent }}>
          Agendar uma conversa sobre a {t.nome} <ArrowUpRight size={15} strokeWidth={1.4} />
        </button>
      </div>
    </article>
  );
}

function Jornadas({ onSelectIntent }) {
  return (
    <section id="jornadas" className="relative overflow-hidden bg-[#132A23] text-[#F6F4EE] py-28 sm:py-36">
      <Auras colors={[C.jade2, C.violet, C.gold]} opacity={0.28} />
      <Biophotons density={35} />
      <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
        <div className="grid lg:grid-cols-2 gap-10 items-center">
          <Reveal>
            <Eyebrow>Jornadas transformativas individuais</Eyebrow>
            <H2>Antes de escolher, <em className="text-[#E8C988]">respire.</em></H2>
            <p className="mt-5 max-w-md text-[#F6F4EE]/60">
              Duas travessias de 2h30 a 3h, conduzidas pelo Método TRAMA: Limiar, Travessia e Retorno.
            </p>
            <p className="mt-3 flex items-center gap-2 text-xs tracking-[0.2em] uppercase text-[#52B788]"><Clock size={14} strokeWidth={1.4} />Integração em 48 h e 7 dias</p>
          </Reveal>
          <Reveal delay={150}><BreathHalo /></Reveal>
        </div>
        <div className="mt-16 grid lg:grid-cols-2 gap-6">
          {TRILHAS.map((t, i) => <Reveal key={t.k} delay={i * 150} className="h-full"><TrilhaCard t={t} onSelectIntent={onSelectIntent} /></Reveal>)}
        </div>
      </div>
    </section>
  );
}

/* ═════════════════════════ 7. Santuário sonoro ═════════════════════════ */
const FREQS = [
  { hz: 136.1, label: "136,1 Hz", nome: "Ohm Terrestre", d: "Aterramento e desaceleração do sistema nervoso.", c: C.jadeLight },
  { hz: 432, label: "432 Hz", nome: "Harmonia Natural", d: "Coerência entre corpo, ritmo e escuta.", c: C.lilac },
  { hz: 528, label: "528 Hz", nome: "Frequência Solar · Shen", d: "Abertura do centro cardíaco e restauração.", c: C.gold },
];

function Orb({ f }) {
  const { ring, unlocked } = useSound();
  const [rips, setRips] = useState([]);
  const last = useRef(0);
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const play = () => {
    const now = Date.now();
    if (now - last.current < 1200) return;
    last.current = now;
    ring(f.hz);
    setRips((r) => [...r.slice(-2), now]);
    timers.current.push(setTimeout(() => setRips((r) => r.filter((x) => x !== now)), 3400));
  };
  const ringing = rips.length > 0;
  return (
    <div className="flex flex-col items-center text-center">
      <button onClick={play} onMouseEnter={() => unlocked && play()} aria-label={`Tocar ${f.label}, ${f.nome}`}
        className="group relative h-40 w-40 sm:h-48 sm:w-48 rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF6A]">
        <svg viewBox="-100 -100 200 200" className="pointer-events-none absolute -inset-[60%] h-[220%] w-[220%] overflow-visible" aria-hidden="true">
          {rips.map((id) => [0, 1, 2].map((k) => (
            <circle key={`${id}-${k}`} r="44" fill="none" stroke={f.c} strokeWidth=".8" className="ripple" style={{ animationDelay: `${k * 0.38}s` }} />
          )))}
        </svg>
        <span className="absolute inset-0 rounded-full transition-all duration-700 group-hover:scale-105"
          style={{ background: `radial-gradient(circle at 35% 30%, ${f.c}cc, ${f.c}33 45%, transparent 72%)`, boxShadow: ringing ? `0 0 90px ${f.c}88` : `0 0 40px ${f.c}22` }} />
        <span className="absolute inset-[18%] rounded-full border border-white/20 breathe" />
        <span className="relative font-display text-2xl text-white drop-shadow">{f.label}</span>
      </button>
      <h4 className="mt-7 font-display text-2xl">{f.nome}</h4>
      <p className="mt-1 max-w-[15rem] text-sm text-white/55">{f.d}</p>
    </div>
  );
}

function Santuario() {
  return (
    <section id="santuario" className="relative overflow-hidden bg-[#0E1324] text-[#F6F4EE] py-28 sm:py-36">
      <div className="absolute inset-0 opacity-30"><Photo src={LOCAL.gong} alt="" className="h-full w-full" /></div>
      <div className="absolute inset-0 bg-gradient-to-b from-[#0E1324] via-[#0E1324]/85 to-[#0E1324]" />
      <Auras colors={[C.violet2, C.jade2, C.indigo2]} opacity={0.3} />
      <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
        <Reveal className="text-center">
          <div className="flex justify-center"><Eyebrow>Santuário sonoro</Eyebrow></div>
          <H2>Escute com o corpo.</H2>
          <p className="mt-5 text-[#F6F4EE]/55">Toque um diapasão. Depois do primeiro toque, basta passar o cursor.</p>
        </Reveal>
        <div className="mt-20 grid sm:grid-cols-3 gap-16 sm:gap-6">
          {FREQS.map((f, i) => <Reveal key={f.hz} delay={i * 150}><Orb f={f} /></Reveal>)}
        </div>
        <p className="mt-14 text-center text-[11.5px] text-white/40">
          No iPhone ou iPad, desative o modo silencioso para ouvir as frequências.
        </p>

        <div className="mt-20">
          <Reveal><p className="text-[10.5px] tracking-[0.3em] uppercase text-[#E8C988] mb-6">Instrumentos do santuário</p></Reveal>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { src: LOCAL.gong, nome: "Gongo", cls: "col-span-2 md:row-span-2 aspect-square md:aspect-auto" },
              { src: LOCAL.flauta, nome: "Flauta", cls: "col-span-2 aspect-[16/10]" },
              { src: LOCAL.tambor, nome: "Tambor", cls: "aspect-square" },
              { src: LOCAL.gong2, nome: "Gongo e baqueta", cls: "aspect-square", pos: "50% 30%" },
            ].map((x, i) => (
              <Reveal key={x.src} delay={i * 100} className={x.cls}>
                <figure className="group relative h-full w-full overflow-hidden rounded-3xl">
                  <Photo src={x.src} alt={x.nome} position={x.pos} className="absolute inset-0" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0E1324]/80 via-transparent to-transparent" />
                  <figcaption className="absolute bottom-4 left-5 font-display text-xl">{x.nome}</figcaption>
                </figure>
              </Reveal>
            ))}
          </div>
        </div>

        <GrowLine dark className="mt-24" />
        <div className="mt-14 grid md:grid-cols-2 gap-6">
          <Reveal>
            <div className="h-full rounded-3xl border border-white/10 bg-white/[0.03] p-8">
              <Sparkles size={20} strokeWidth={1.2} className="text-[#C9BEFF]" />
              <p className="mt-6 text-[10.5px] tracking-[0.25em] uppercase text-white/40">Imersão temática</p>
              <h3 className="mt-1 font-display text-3xl font-light">Máscaras, Verdade e Soberania do Ser</h3>
              <div className="mt-5 flex flex-wrap gap-2">
                {["Banhos de ervas", "Expressão artística", "Reorganização vocal", "Partilha"].map((x) => <span key={x} className="rounded-full bg-[#3B2D5E]/60 px-3 py-1 text-xs">{x}</span>)}
              </div>
            </div>
          </Reveal>
          <Reveal delay={150}>
            <div className="h-full rounded-3xl border border-white/10 bg-white/[0.03] p-8">
              <Moon size={20} strokeWidth={1.2} className="text-[#E8C988]" />
              <p className="mt-6 text-[10.5px] tracking-[0.25em] uppercase text-white/40">Sound healing nos portais do ano</p>
              <div className="mt-3 grid grid-cols-3 gap-3">
                {[["Solstícios", "☉"], ["Equinócios", "⊖"], ["Luas cheias", "○"]].map(([n, s]) => (
                  <div key={n} className="rounded-2xl border border-white/10 py-5 text-center">
                    <span className="block font-display text-3xl text-[#E8C988]">{s}</span>
                    <span className="mt-1 block text-[12px] text-white/70">{n}</span>
                  </div>
                ))}
              </div>
              <p className="mt-4 text-sm text-white/50">Taças, diapasões e instrumentos ancestrais.</p>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/* ═════════════════════════ 8. Protocolo ético · Saberes da floresta ═════════════════════════ */
const PROTOCOLO = [
  { t: "Triagem", d: "Avaliação confidencial de saúde física e emocional." },
  { t: "Preparo", d: "De 1 a 3 sessões individuais antes da vivência." },
  { t: "Condução", d: "Cuidadosa, preferencialmente individual no início." },
  { t: "Integração", d: "No mínimo 3 encontros após a experiência." },
];

function Protocolo() {
  return (
    <section className="relative overflow-hidden bg-[#132A23] text-[#F6F4EE]">
      <div className="absolute inset-0"><Photo id={PH.forestSun} alt="" parallax className="h-full w-full opacity-40" w={1800} /></div>
      <div className="absolute inset-0 bg-gradient-to-r from-[#132A23] via-[#132A23]/90 to-[#132A23]/60" />
      <div className="relative mx-auto max-w-7xl px-5 sm:px-8 py-28 sm:py-36">
        <Reveal>
          <Eyebrow>Investigação da consciência · Saberes da floresta</Eyebrow>
          <H2 className="max-w-3xl">Reverência, responsabilidade <em className="text-[#52B788]">e método.</em></H2>
          <p className="mt-5 max-w-xl text-[#F6F4EE]/65">
            Práticas de caráter terapêutico e investigativo, em respeito à legislação vigente e aos tratamentos médicos e psicológicos em curso.
          </p>
        </Reveal>
        <div className="relative mt-16">
          <GrowLine dark className="absolute top-6 hidden md:block" />
          <ol className="grid md:grid-cols-4 gap-8">
            {PROTOCOLO.map((s, i) => (
              <Reveal key={s.t} delay={i * 150}>
                <li className="relative">
                  <span className="relative z-10 flex h-12 w-12 items-center justify-center rounded-full border border-[#52B788] bg-[#132A23] font-display text-xl text-[#52B788]">{i + 1}</span>
                  <h3 className="mt-5 font-display text-2xl">{s.t}</h3>
                  <p className="mt-1 text-sm text-white/60">{s.d}</p>
                </li>
              </Reveal>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

/* ═════════════════════════ 9. Cadernos ═════════════════════════ */
const ENSAIOS = [
  { cat: "Medicina Tradicional Chinesa", titulo: "O Shen soberano", sub: "além dos automatismos do Po", tempo: "12 min", img: PH.mountainDusk,
    corpo: ["O Po, alma corpórea ligada ao Pulmão, guarda reflexos e memória visceral. Quando governa sozinho, reagimos antes de perceber.", "O Shen não se impõe: revela-se na quietude. A clínica do INDEIHU acalma o Po para que o Shen volte ao seu trono. Soberania, aqui, é presença que conduz."] },
  { cat: "Saúde Integrativa", titulo: "O sintoma como mensageiro", sub: "notas para uma clínica da escuta", tempo: "9 min", img: PH.plant,
    corpo: ["Silenciar um sintoma pode ser necessário. Silenciá-lo sem escutá-lo é perder a carta antes de lê-la.", "Além de perguntar o que está errado, a clínica integrativa pergunta: o que isto está tentando reorganizar?"] },
  { cat: "Ciclos e Arquétipos", titulo: "Céu e corpo", sub: "a leitura arquetípica dos ciclos", tempo: "11 min", img: PH.stars,
    corpo: ["As tradições antigas não separavam o calendário celeste do calendário interior.", "Ler os ciclos arquetipicamente não é crer que os astros determinam a vida: é ganhar um vocabulário para as estações da alma."] },
  { cat: "Método TRAMA", titulo: "O corpo como tear", sub: "urdidura, trama e memória", tempo: "14 min", img: PH.leaves,
    corpo: ["Para os Muisca, tecer era um ato cosmológico: cada fio cruzado repetia a criação do mundo.", "Um fio rompido não condena o tecido. É cuidado, reatado e reintegrado ao desenho. Assim é a clínica TRAMA."] },
];

function Drawer({ e, onClose }) {
  useOverlay(!!e, onClose);
  return (
    <div className={`fixed inset-0 z-[60] ${e ? "visible" : "invisible"}`} aria-hidden={!e}>
      <div className={`absolute inset-0 bg-[#0E1324]/70 backdrop-blur-sm transition-opacity duration-700 ${e ? "opacity-100" : "opacity-0"}`} onClick={onClose} />
      <aside role="dialog" aria-modal="true" aria-label={e?.titulo}
        className={`absolute right-0 top-0 h-full w-full max-w-lg overflow-y-auto bg-[#F6F4EE] text-[#1A1C22] transition-transform duration-700 ease-[cubic-bezier(.2,.7,.2,1)] ${e ? "translate-x-0" : "translate-x-full"}`}>
        {e && (
          <>
            <div className="relative"><Photo id={e.img} alt="" className="h-64" w={1000} /><button onClick={onClose} className="absolute top-4 right-4 rounded-full bg-[#F6F4EE]/90 p-2" aria-label="Fechar"><X size={18} strokeWidth={1.4} /></button></div>
            <div className="p-8 sm:p-10">
              <p className="text-[10.5px] tracking-[0.25em] uppercase text-[#6D59A8]">{e.cat} · {e.tempo}</p>
              <h3 className="mt-3 font-display text-4xl font-light leading-tight">{e.titulo}</h3>
              <p className="font-display italic text-xl text-[#245949]">{e.sub}</p>
              <div className="mt-8 space-y-5 font-display text-[1.3rem] leading-relaxed text-[#1A1C22]/80">
                {e.corpo.map((p, i) => <p key={i} className={i === 0 ? "first-letter:text-5xl first-letter:float-left first-letter:mr-2 first-letter:text-[#A9843E] first-letter:leading-none" : ""}>{p}</p>)}
              </div>
              <p className="mt-10 text-xs text-[#1A1C22]/45">Trecho de ensaio dos Cadernos de Consciência.</p>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}

function Cadernos() {
  const [open, setOpen] = useState(null);
  const close = useCallback(() => setOpen(null), []);
  return (
    <section id="cadernos" className="relative bg-[#F6F4EE] text-[#1A1C22] py-28 sm:py-36">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <Reveal>
          <Eyebrow dark={false}>Saberes e ensaios</Eyebrow>
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
            <H2 dark={false}>Cadernos de <em className="text-[#6D59A8]">Consciência</em></H2>
            <p className="max-w-sm text-[#1A1C22]/55">Conhecimento autoral, entre tradição, clínica e símbolo.</p>
          </div>
        </Reveal>
        <div className="mt-14 grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {ENSAIOS.map((e, i) => (
            <Reveal key={e.titulo} delay={i * 100}>
              <button onClick={() => setOpen(e)} className="group text-left w-full">
                <Photo id={e.img} alt="" w={800} className="aspect-[3/4] rounded-3xl" />
                <p className="mt-5 text-[10px] tracking-[0.25em] uppercase text-[#6D59A8]">{e.cat}</p>
                <h3 className="mt-2 font-display text-2xl leading-tight group-hover:text-[#245949] transition-colors duration-500">{e.titulo}</h3>
                <p className="font-display italic text-[#1A1C22]/55">{e.sub}</p>
                <span className="mt-3 inline-flex items-center gap-1.5 text-xs text-[#1A1C22]/45"><BookOpen size={13} strokeWidth={1.4} />{e.tempo} · abrir leitura</span>
              </button>
            </Reveal>
          ))}
        </div>
      </div>
      <Drawer e={open} onClose={close} />
    </section>
  );
}

/* ═════════════════════════ 10. Contato ═════════════════════════ */
const INTENCOES = ["Jornada Gênesis", "Jornada Éon", "Atendimento clínico ou preparatório", "Escola INDEIHU", "Linhas Depura Alquimia", "Parcerias de pesquisa e inovação"];
const EMPTY = { nome: "", email: "", telefone: "", mensagem: "", aceite: false };

/*
 * Envio do formulário. Na prévia fica em "preview" (só mostra a confirmação).
 * Ao publicar, troque `mode` e preencha o destino correspondente:
 *   "mailto"   → abre o e-mail do visitante já preenchido   (preencha `email`)
 *   "whatsapp" → abre conversa no WhatsApp com a mensagem   (preencha `whatsapp`, só dígitos com DDI: 5511...)
 *   "endpoint" → POST JSON para um serviço próprio          (preencha `endpoint`)
 */
const CONTACT_CONFIG = { mode: "preview", email: "", whatsapp: "", endpoint: "" };

function buildContactMessage({ intent, nome, email, telefone, mensagem }) {
  return [
    `Intenção: ${intent}`,
    `Nome: ${nome}`,
    `E-mail: ${email}`,
    telefone && `WhatsApp: ${telefone}`,
    mensagem && `\n${mensagem}`,
  ].filter(Boolean).join("\n");
}

async function sendContact(data, cfg = CONTACT_CONFIG) {
  const text = buildContactMessage(data);
  if (cfg.mode === "mailto" && cfg.email) {
    const subject = encodeURIComponent(`Conversa de escuta · ${data.intent}`);
    window.location.href = `mailto:${cfg.email}?subject=${subject}&body=${encodeURIComponent(text)}`;
  } else if (cfg.mode === "whatsapp" && cfg.whatsapp) {
    window.open(`https://wa.me/${cfg.whatsapp}?text=${encodeURIComponent(text)}`, "_blank", "noopener");
  } else if (cfg.mode === "endpoint" && cfg.endpoint) {
    const res = await fetch(cfg.endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...data, aceite: undefined }),
    });
    if (!res.ok) throw new Error(`Falha no envio (${res.status})`);
  }
}

function Contato({ intent, setIntent }) {
  const [form, setForm] = useState(EMPTY);
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setSending(true);
    try {
      await sendContact({ intent, ...form });
      setSent(true);
    } catch (_) {
      setError("Não foi possível enviar agora. Tente novamente em instantes.");
    } finally {
      setSending(false);
    }
  };
  const field = "w-full bg-transparent border-b border-white/20 py-3 text-[#F6F4EE] placeholder:text-white/30 focus:outline-none focus:border-[#D4AF6A] transition-colors duration-500";
  return (
    <section id="contato" className="relative overflow-hidden bg-[#161D35] text-[#F6F4EE] py-28 sm:py-36">
      <Auras colors={[C.violet, C.jade2, C.gold]} opacity={0.25} />
      <Biophotons density={30} />
      <div className="relative mx-auto max-w-7xl px-5 sm:px-8 grid lg:grid-cols-12 gap-14">
        <Reveal className="lg:col-span-5">
          <Eyebrow>Conexão e parcerias</Eyebrow>
          <H2>Iniciar uma <em className="text-[#E8C988]">conversa de escuta.</em></H2>
          <p className="mt-6 text-white/60 max-w-md">Para quem busca cuidado, e para terapeutas, pesquisadores, universidades e parceiros que desejam somar fios à trama.</p>
          <div className="mt-10 flex items-center gap-5">
            <Photo src={LOCAL.espaco} alt="Sala de vivências do INDEIHU, com gongos e tapetes, no Butantã" className="h-28 w-36 shrink-0 rounded-2xl ring-1 ring-white/15" />
            <div className="space-y-3 text-sm">
              <p className="flex items-center gap-3"><MapPin size={17} strokeWidth={1.3} className="text-[#D4AF6A]" />Butantã, São Paulo — SP</p>
              <p className="flex items-start gap-3 text-white/60"><Clock size={17} strokeWidth={1.3} className="text-[#D4AF6A] shrink-0 mt-0.5" />Atendimento consultivo, mediante agendamento</p>
            </div>
          </div>
        </Reveal>
        <Reveal delay={150} className="lg:col-span-7">
          <div className="rounded-[2rem] border border-white/10 bg-[#0E1324]/60 backdrop-blur-md p-7 sm:p-11">
            {sent ? (
              <div className="py-14 text-center anim-rise">
                <Sprout size={34} strokeWidth={1} className="mx-auto text-[#52B788]" />
                <h3 className="mt-7 font-display text-4xl font-light">Recebemos sua mensagem.</h3>
                <p className="mt-4 text-white/60 max-w-sm mx-auto">Obrigado, {form.nome.split(" ")[0] || "visitante"}. Em breve retornaremos, com atenção e sem pressa.</p>
                <button onClick={() => { setSent(false); setForm(EMPTY); }} className="mt-8 text-sm text-[#E8C988] hover:text-white transition-colors">Enviar outra mensagem</button>
              </div>
            ) : (
              <form onSubmit={submit} className="space-y-9">
                <fieldset>
                  <legend className="text-[10.5px] tracking-[0.28em] uppercase text-[#D4AF6A] mb-4">Sua intenção</legend>
                  <div className="flex flex-wrap gap-2">
                    {INTENCOES.map((x) => (
                      <button type="button" key={x} onClick={() => setIntent(x)} aria-pressed={intent === x}
                        className={`rounded-full px-4 py-2 text-[13px] border transition-all duration-500 ${intent === x ? "bg-[#D4AF6A] border-[#D4AF6A] text-[#0E1324]" : "border-white/20 text-white/70 hover:border-[#9D8DF1]"}`}>{x}</button>
                    ))}
                  </div>
                </fieldset>
                <div className="grid sm:grid-cols-2 gap-7">
                  <label className="block sm:col-span-2"><span className="text-xs text-white/45">Nome</span><input required value={form.nome} onChange={set("nome")} className={field} placeholder="Como podemos chamar você?" autoComplete="name" /></label>
                  <label className="block"><span className="text-xs text-white/45">E-mail</span><input required type="email" value={form.email} onChange={set("email")} className={field} placeholder="voce@email.com" autoComplete="email" /></label>
                  <label className="block"><span className="text-xs text-white/45">WhatsApp (opcional)</span><input type="tel" inputMode="tel" value={form.telefone} onChange={set("telefone")} className={field} placeholder="(11) 00000-0000" autoComplete="tel" /></label>
                </div>
                <label className="block"><span className="text-xs text-white/45">Se desejar, conte seu momento</span><textarea rows={3} value={form.mensagem} onChange={set("mensagem")} className={`${field} resize-none`} placeholder="Escreva no seu tempo…" /></label>
                <label className="flex items-start gap-3 text-xs text-white/50 cursor-pointer">
                  <input required type="checkbox" checked={form.aceite} onChange={set("aceite")} className="mt-0.5 accent-[#D4AF6A]" />
                  Autorizo o uso destes dados apenas para responder ao meu contato, conforme a LGPD.
                </label>
                {error && <p role="alert" className="text-sm text-[#F2B8A8]">{error}</p>}
                <button type="submit" disabled={sending} className="group inline-flex w-full sm:w-auto items-center justify-center gap-3 rounded-full bg-[#D4AF6A] px-9 py-4 text-sm text-[#0E1324] hover:bg-[#E8C988] hover:shadow-[0_0_40px_rgba(212,175,106,.4)] disabled:opacity-60 transition-all duration-500">
                  {sending ? "Enviando…" : "Iniciar a conversa"} <Send size={15} strokeWidth={1.5} className="transition-transform duration-500 group-hover:translate-x-1" />
                </button>
              </form>
            )}
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="relative bg-[#0E1324] text-[#F6F4EE] border-t border-white/[0.06]">
      <LoomThreads lines={5} height={90} opacity={0.35} />
      <div className="mx-auto max-w-7xl px-5 sm:px-8 pb-24 pt-6 grid md:grid-cols-12 gap-8">
        <div className="md:col-span-6">
          <Logo />
          <p className="mt-5 font-display italic text-lg text-white/60 max-w-sm">“Curar é voltar a tecer a trama da existência.”</p>
        </div>
        <nav className="md:col-span-6 flex flex-wrap gap-x-6 gap-y-3 md:justify-end text-sm text-white/55" aria-label="Rodapé">
          {NAV.map((n) => <button key={n.id} onClick={() => scrollTo(n.id)} className="hover:text-[#E8C988] transition-colors">{n.label}</button>)}
        </nav>
        <div className="md:col-span-12 pt-8 border-t border-white/[0.06] flex flex-col md:flex-row justify-between gap-3 text-[11.5px] text-white/35">
          <p>© {new Date().getFullYear()} INDEIHU · Instituto para o Desenvolvimento Integral do Humano · Butantã, São Paulo</p>
          <p>Práticas integrativas e complementares; não substituem acompanhamento médico ou psicológico.</p>
        </div>
      </div>
    </footer>
  );
}

/* ═════════════════════════ App ═════════════════════════ */
const GLOBAL_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;1,300;1,400&family=Plus+Jakarta+Sans:wght@300;400;500&display=swap');
.font-display{font-family:'Cormorant Garamond',Georgia,serif}
.font-body{font-family:'Plus Jakarta Sans',system-ui,sans-serif}
html{scroll-behavior:smooth;background:#0E1324}
.ph-fallback{background:linear-gradient(135deg,#161D35,#3B2D5E 55%,#245949);background-size:200% 200%;animation:phShift 6s ease-in-out infinite alternate}
@keyframes phShift{to{background-position:100% 100%}}
.aura{animation:aura 28s ease-in-out infinite alternate;will-change:transform}
@keyframes aura{0%{transform:translate3d(0,0,0) scale(1)}50%{transform:translate3d(8%,-6%,0) scale(1.15)}100%{transform:translate3d(-6%,6%,0) scale(.92)}}
.spin-slow{animation:spin 120s linear infinite}
@keyframes spin{to{transform:rotate(360deg)}}
.shimmer-text{background:linear-gradient(100deg,#D4AF6A 20%,#F6E7C1 40%,#9D8DF1 60%,#D4AF6A 80%);background-size:250% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:shimmer 9s ease-in-out infinite alternate}
@keyframes shimmer{to{background-position:100% 0}}
.ripple{transform-box:fill-box;transform-origin:center;animation:ripple 3s cubic-bezier(.15,.6,.3,1) forwards;opacity:0}
@keyframes ripple{0%{transform:scale(.7);opacity:.9}100%{transform:scale(2.4);opacity:0}}
.pulse-pt{transform-box:fill-box;transform-origin:center;animation:pulsePt 2.6s ease-out infinite}
@keyframes pulsePt{0%{transform:scale(1);opacity:.8}100%{transform:scale(3.2);opacity:0}}
.flow{stroke-dasharray:3 7;animation:flow 2.8s linear infinite}
@keyframes flow{to{stroke-dashoffset:-40}}
.breathe{animation:breathe 7s ease-in-out infinite}
@keyframes breathe{50%{transform:scale(1.08);opacity:.5}}
.eq-bar{animation:eq 1.4s ease-in-out infinite}
@keyframes eq{0%,100%{transform:scaleY(.3)}50%{transform:scaleY(1)}}
.draw *{stroke-dasharray:1;stroke-dashoffset:1;transition:stroke-dashoffset 2.8s cubic-bezier(.6,.1,.2,1)}
.draw.on *{stroke-dashoffset:0}
.anim-rise{animation:rise .8s cubic-bezier(.2,.7,.2,1)}
@keyframes rise{from{opacity:0;transform:translateY(14px);filter:blur(4px)}to{opacity:1;transform:none;filter:none}}
.anim-fade{animation:fade .8s ease-out}
@keyframes fade{from{opacity:0}to{opacity:1}}
@media (prefers-reduced-motion: reduce){
  html{scroll-behavior:auto}
  *,*::before,*::after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}
  .draw *{stroke-dashoffset:0}
  .ripple{opacity:0}
}
`;

export default function App() {
  const [intent, setIntent] = useState(INTENCOES[0]);
  return (
    <SoundProvider>
      <div className="font-body bg-[#0E1324] text-[#F6F4EE] antialiased selection:bg-[#9D8DF1]/30 overflow-x-clip">
        <style>{GLOBAL_CSS}</style>
        <Header />
        <main>
          <Hero />
          <Manifesto />
          <Ecossistema />
          <Trama />
          <Fundador />
          <Herbario />
          <Jornadas onSelectIntent={setIntent} />
          <Santuario />
          <Protocolo />
          <Cadernos />
          <Contato intent={intent} setIntent={setIntent} />
        </main>
        <Footer />
        <SoundToggle />
      </div>
    </SoundProvider>
  );
}
