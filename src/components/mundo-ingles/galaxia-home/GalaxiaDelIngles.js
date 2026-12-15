"use client";

import { useRef } from "react";
import Link from "next/link";
import styles from "./GalaxiaDelIngles.module.css";

// Puerta de entrada al videojuego EL MUNDO DEL INGLÉS (va en el inicio, debajo de los videos).
// Ilustración 100% 2D (CSS + SVG). Sin WebGL ni librerías.
const RUTA_JUEGO = "/mundo-del-ingles";

// Generador pseudo-aleatorio con semilla fija: da siempre las mismas estrellas
// en servidor y cliente, así React no se queja de diferencias al hidratar.
function crearAleatorio(semilla) {
  let s = semilla;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

const aleatorio = crearAleatorio(2026);

const ESTRELLAS = Array.from({ length: 70 }, () => ({
  left: `${(aleatorio() * 100).toFixed(2)}%`,
  top: `${(aleatorio() * 100).toFixed(2)}%`,
  size: `${(1 + aleatorio() * 2.2).toFixed(2)}px`,
  delay: `${(aleatorio() * 4).toFixed(2)}s`,
  duration: `${(2.5 + aleatorio() * 3).toFixed(2)}s`,
}));

const COLORES_MOTAS = ["#fcc21b", "#ff7ac0", "#7fd4ff", "#ffffff"];
const MOTAS = Array.from({ length: 14 }, (_, i) => ({
  left: `${(aleatorio() * 100).toFixed(2)}%`,
  size: `${(3 + aleatorio() * 4).toFixed(1)}px`,
  delay: `${(aleatorio() * 10).toFixed(2)}s`,
  duration: `${(8 + aleatorio() * 6).toFixed(2)}s`,
  color: COLORES_MOTAS[i % COLORES_MOTAS.length],
}));

const DESTELLOS = [
  { left: "18%", top: "24%", delay: "0s" },
  { left: "78%", top: "18%", delay: "0.3s" },
  { left: "88%", top: "58%", delay: "0.7s" },
  { left: "30%", top: "78%", delay: "0.5s" },
  { left: "64%", top: "84%", delay: "1s" },
  { left: "8%", top: "52%", delay: "0.2s" },
];

// Planetas e islas flotantes. x/y = posición en %, w = ancho en %, v = duración, d = retraso.
const CUERPOS = [
  { id: "p1", tipo: "anillo", x: 6, y: 8, w: 15, v: 9, d: 0 },
  { id: "p2", tipo: "rayas", x: 80, y: 7, w: 13, v: 11, d: 1.2 },
  { id: "p3", tipo: "isla", x: 76, y: 66, w: 17, v: 10, d: 0.6 },
  { id: "p4", tipo: "luna", x: 44, y: 3, w: 8, v: 7, d: 2 },
  { id: "p5", tipo: "rayas", x: 30, y: 74, w: 9, v: 8, d: 1.6 },
  { id: "p6", tipo: "luna", x: 92, y: 38, w: 6, v: 6.5, d: 0.9 },
];

function Planeta({ tipo, id }) {
  if (tipo === "anillo") {
    return (
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <defs>
          <radialGradient id={`g-${id}`} cx="35%" cy="30%" r="75%">
            <stop offset="0%" stopColor="#ffe9a8" />
            <stop offset="55%" stopColor="#ff9a3c" />
            <stop offset="100%" stopColor="#b8341e" />
          </radialGradient>
        </defs>
        <ellipse cx="60" cy="62" rx="56" ry="14" fill="none" stroke="#7fd4ff" strokeWidth="5" opacity="0.7" transform="rotate(-18 60 62)" />
        <circle cx="60" cy="60" r="34" fill={`url(#g-${id})`} />
        <ellipse cx="60" cy="62" rx="56" ry="14" fill="none" stroke="#bfeaff" strokeWidth="5" strokeDasharray="70 200" strokeDashoffset="-95" transform="rotate(-18 60 62)" />
      </svg>
    );
  }

  if (tipo === "rayas") {
    return (
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <defs>
          <radialGradient id={`g-${id}`} cx="35%" cy="30%" r="80%">
            <stop offset="0%" stopColor="#c9a6ff" />
            <stop offset="60%" stopColor="#6a3fd0" />
            <stop offset="100%" stopColor="#2a1470" />
          </radialGradient>
          <clipPath id={`c-${id}`}>
            <circle cx="60" cy="60" r="40" />
          </clipPath>
        </defs>
        <circle cx="60" cy="60" r="40" fill={`url(#g-${id})`} />
        <g clipPath={`url(#c-${id})`} opacity="0.55">
          <rect x="10" y="42" width="100" height="7" fill="#ff7ac0" />
          <rect x="10" y="58" width="100" height="9" fill="#ffd0f0" />
          <rect x="10" y="76" width="100" height="6" fill="#ff7ac0" />
        </g>
      </svg>
    );
  }

  if (tipo === "isla") {
    return (
      <svg viewBox="0 0 160 120" aria-hidden="true">
        <defs>
          <linearGradient id={`t-${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#4ee08a" />
            <stop offset="100%" stopColor="#1f9c58" />
          </linearGradient>
          <linearGradient id={`r-${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#8a5a3c" />
            <stop offset="100%" stopColor="#3d2416" />
          </linearGradient>
        </defs>
        <path d="M14 58 Q80 40 146 58 Q128 82 100 98 Q84 116 80 116 Q76 116 60 98 Q32 82 14 58 Z" fill={`url(#r-${id})`} />
        <path d="M10 58 Q80 34 150 58 Q80 72 10 58 Z" fill={`url(#t-${id})`} />
        <rect x="76" y="26" width="6" height="34" rx="3" fill="#6b4226" />
        <path d="M79 28 Q58 14 44 26 Q62 22 79 32 Z" fill="#2fc46c" />
        <path d="M79 28 Q100 12 116 24 Q98 22 79 32 Z" fill="#2fc46c" />
        <path d="M79 28 Q70 6 56 6 Q70 12 79 32 Z" fill="#46dd83" />
      </svg>
    );
  }

  // luna
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        <radialGradient id={`g-${id}`} cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="70%" stopColor="#cfd6ff" />
          <stop offset="100%" stopColor="#8c97d8" />
        </radialGradient>
      </defs>
      <circle cx="50" cy="50" r="38" fill={`url(#g-${id})`} />
      <circle cx="38" cy="42" r="7" fill="#9aa5e6" opacity="0.6" />
      <circle cx="62" cy="62" r="9" fill="#9aa5e6" opacity="0.5" />
      <circle cx="58" cy="34" r="4" fill="#9aa5e6" opacity="0.6" />
    </svg>
  );
}

function Destello() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 1l2.6 8.4L23 12l-8.4 2.6L12 23l-2.6-8.4L1 12l8.4-2.6L12 1z" fill="#fff6c9" />
    </svg>
  );
}

export default function GalaxiaDelIngles() {
  const escenaRef = useRef(null);

  // El resplandor sigue al cursor. Se actualiza con variables CSS (sin re-render de React).
  const moverResplandor = (evento) => {
    const escena = escenaRef.current;
    if (!escena) return;
    const caja = escena.getBoundingClientRect();
    escena.style.setProperty("--mx", `${evento.clientX - caja.left}px`);
    escena.style.setProperty("--my", `${evento.clientY - caja.top}px`);
  };

  return (
    <section className={styles.seccion} aria-label="El Mundo del Inglés">
      <div ref={escenaRef} className={styles.escena} onPointerMove={moverResplandor}>
        <div className={styles.fondo} aria-hidden="true" />
        <div className={`${styles.nebulosa} ${styles.nebA}`} aria-hidden="true" />
        <div className={`${styles.nebulosa} ${styles.nebB}`} aria-hidden="true" />
        <div className={`${styles.nebulosa} ${styles.nebC}`} aria-hidden="true" />

        <div className={styles.capaEstrellas} aria-hidden="true">
          {ESTRELLAS.map((e, i) => (
            <span
              key={i}
              className={styles.estrella}
              style={{
                left: e.left,
                top: e.top,
                width: e.size,
                height: e.size,
                animationDelay: e.delay,
                animationDuration: e.duration,
              }}
            />
          ))}
        </div>

        <div className={styles.galaxiaInclinada} aria-hidden="true">
          <div className={styles.galaxiaGira}>
            <div className={styles.brazoA} />
            <div className={styles.brazoB} />
            <div className={styles.nucleo} />
          </div>
        </div>

        <div className={styles.capaMotas} aria-hidden="true">
          {MOTAS.map((m, i) => (
            <span
              key={i}
              className={styles.mota}
              style={{
                left: m.left,
                width: m.size,
                height: m.size,
                color: m.color,
                background: m.color,
                animationDelay: m.delay,
                animationDuration: m.duration,
              }}
            />
          ))}
        </div>

        {CUERPOS.map((c) => (
          <div
            key={c.id}
            className={styles.flota}
            aria-hidden="true"
            style={{ left: `${c.x}%`, top: `${c.y}%`, width: `${c.w}%`, "--v": `${c.v}s`, "--d": `${c.d}s` }}
          >
            <div className={styles.cuerpo}>
              <Planeta tipo={c.tipo} id={c.id} />
            </div>
          </div>
        ))}

        <div className={styles.guacamaya} aria-hidden="true">
          <div className={styles.guacamayaVuela}>
            <img src="/imagenes/colombianita.png" alt="" />
          </div>
        </div>

        <div className={styles.capaDestellos} aria-hidden="true">
          {DESTELLOS.map((d, i) => (
            <span key={i} className={styles.destello} style={{ left: d.left, top: d.top, animationDelay: d.delay }}>
              <Destello />
            </span>
          ))}
        </div>

        <div className={styles.resplandor} aria-hidden="true" />

        {/* Toda la galaxia es clicable (solo para mouse/touch; el teclado usa el botón) */}
        <Link href={RUTA_JUEGO} className={styles.areaClic} tabIndex={-1} aria-hidden="true" />

        <div className={styles.contenido}>
          <h2 className={styles.titulo}>
            <span className={styles.tituloLinea}>EL MUNDO</span>
            <span className={styles.tituloLinea}>DEL INGLÉS</span>
          </h2>
          <p className={styles.subtitulo}>13 mundos, 13 aventuras, una misión: aprender inglés.</p>
          <Link href={RUTA_JUEGO} className={styles.boton}>
            ¡Jugar ahora!
          </Link>
        </div>
      </div>
    </section>
  );
}