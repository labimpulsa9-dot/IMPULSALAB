"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { MUNDOS } from "../../../libreria/mundo-ingles/mundos";
import styles from "./mundo.module.css";

const CLAVE = "impulsa_mundo_ingles_v1";

// Carpetas (dentro de /public) donde están las imágenes. Si las moviste, cambia solo estas dos líneas.
const RUTA_MUNDOS = "/imagenes/mundos";
const RUTA_FONDO = "/imagenes/mundos";
const LOGO_GALAXIA = `${RUTA_MUNDOS}/galaxia.png`;
const FONDO_ESPACIO = { backgroundImage: `url(${RUTA_FONDO}/espacio.jpeg)` };
// Imagen de cada mundo, en orden (mundo 1 a mundo 13).
const IMAGENES_MUNDOS = [
  "mundouno", "mundodos", "mundotres", "mundocuatro", "mundocinco", "mundoseis", "mundosiete",
  "mundoocho", "mundonueve", "mundodiez", "mundoonce", "mundodoce", "mundotrece",
];
const AVATARES = ["🦜", "🐯", "🦊", "🐼", "🦄", "🐸"];

// ---------- Plano del mapa (como la imagen de referencia, 1672 x 941) ----------
const ANCHO_PLANO = 1672;
const ALTO_PLANO = 941;
// Centro de cada mundo (1 a 13) dentro del plano.
const CENTROS = [
  [292, 150], [655, 140], [1015, 130], [1395, 145],
  [160, 405], [480, 430], [1232, 430], [1530, 440],
  [190, 715], [558, 730], [880, 770], [1185, 735], [1510, 765],
];
// Tramos del camino: [mundo A, mundo B, curvatura].
const TRAMOS = [
  [1, 2, 28], [2, 3, -28], [3, 4, 28], [4, 8, -60], [8, 7, -20], [5, 6, 24], [1, 5, 50],
  [5, 9, 50], [9, 10, -30], [10, 11, 30], [11, 12, -30], [12, 13, 30], [13, 8, 60],
];

function puntosEstrella(cx, cy, R, r) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 === 0 ? R : r;
    pts.push(`${(cx + rad * Math.cos(ang)).toFixed(1)},${(cy + rad * Math.sin(ang)).toFixed(1)}`);
  }
  return pts.join(" ");
}

// Reparte estrellitas a lo largo de cada tramo curvo (camino de estrellas).
const CAMINO_ESTRELLAS = (() => {
  const salida = [];
  const separacion = 40;
  for (const [a, b, curva] of TRAMOS) {
    const [x0, y0] = CENTROS[a - 1];
    const [x3, y3] = CENTROS[b - 1];
    const dx = x3 - x0;
    const dy = y3 - y0;
    const largo = Math.hypot(dx, dy);
    const nx = (-dy / largo) * curva;
    const ny = (dx / largo) * curva;
    const x1 = x0 + dx / 3 + nx, y1 = y0 + dy / 3 + ny;
    const x2 = x0 + (2 * dx) / 3 + nx, y2 = y0 + (2 * dy) / 3 + ny;
    let anterior = null;
    let acumulado = 0;
    let siguiente = 0;
    for (let i = 0; i <= 100; i++) {
      const t = i / 100, m = 1 - t;
      const x = m * m * m * x0 + 3 * m * m * t * x1 + 3 * m * t * t * x2 + t * t * t * x3;
      const y = m * m * m * y0 + 3 * m * m * t * y1 + 3 * m * t * t * y2 + t * t * t * y3;
      if (anterior) acumulado += Math.hypot(x - anterior[0], y - anterior[1]);
      if (acumulado >= siguiente) {
        salida.push(puntosEstrella(x, y, 12, 5));
        siguiente += separacion;
      }
      anterior = [x, y];
    }
  }
  return salida;
})();

const mezclar = (lista) => [...lista].sort(() => Math.random() - 0.5);
const estrellasPorAciertos = (n) => (n >= 5 ? 3 : n === 4 ? 2 : n === 3 ? 1 : 0);

function decir(texto) {
  try {
    const voz = new SpeechSynthesisUtterance(texto);
    voz.lang = "en-US";
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(voz);
  } catch {}
}

export default function Juego() {
  const [listo, setListo] = useState(false);
  const [perfil, setPerfil] = useState(null); // { nombre, avatar }
  const [progreso, setProgreso] = useState({}); // { [idMundo]: estrellas }
  const [vista, setVista] = useState("mapa"); // mapa | nivel | resultado
  const [nombre, setNombre] = useState("");
  const [avatar, setAvatar] = useState(AVATARES[0]);
  const [mundo, setMundo] = useState(null);
  const [preguntas, setPreguntas] = useState([]);
  const [paso, setPaso] = useState(0);
  const [aciertos, setAciertos] = useState(0);
  const [elegida, setElegida] = useState(null);

  // Carga el progreso guardado en este navegador
  useEffect(() => {
    try {
      const guardado = JSON.parse(localStorage.getItem(CLAVE) || "null");
      if (guardado?.perfil) {
        setPerfil(guardado.perfil);
        setProgreso(guardado.progreso || {});
      }
    } catch {}
    setListo(true);
  }, []);

  const guardar = (nuevoPerfil, nuevoProgreso) => {
    try {
      localStorage.setItem(CLAVE, JSON.stringify({ perfil: nuevoPerfil, progreso: nuevoProgreso }));
    } catch {}
  };

  const crearPersonaje = (e) => {
    e.preventDefault();
    const limpio = nombre.trim().slice(0, 20);
    if (!limpio) return;
    const nuevo = { nombre: limpio, avatar };
    setPerfil(nuevo);
    guardar(nuevo, progreso);
  };

  const desbloqueado = (m) => m.id === 1 || (progreso[m.id - 1] ?? 0) >= 1;

  const empezar = (m) => {
    setMundo(m);
    setPreguntas(
      mezclar(m.preguntas).map(([es, ok, a, b]) => ({ es, ok, opciones: mezclar([ok, a, b]) }))
    );
    setPaso(0);
    setAciertos(0);
    setElegida(null);
    setVista("nivel");
  };

  const responder = (opcion) => {
    if (elegida) return;
    setElegida(opcion);
    if (opcion === preguntas[paso].ok) setAciertos((n) => n + 1);
    decir(preguntas[paso].ok);
  };

  const siguiente = () => {
    if (paso + 1 < preguntas.length) {
      setPaso(paso + 1);
      setElegida(null);
      return;
    }
    const estrellas = estrellasPorAciertos(aciertos);
    const nuevo = { ...progreso, [mundo.id]: Math.max(progreso[mundo.id] ?? 0, estrellas) };
    setProgreso(nuevo);
    guardar(perfil, nuevo);
    setVista("resultado");
  };

  const reiniciar = () => {
    if (!window.confirm("¿Borrar tu personaje y todo tu progreso?")) return;
    try { localStorage.removeItem(CLAVE); } catch {}
    setPerfil(null);
    setProgreso({});
    setNombre("");
    setVista("mapa");
  };

  const totalEstrellas = Object.values(progreso).reduce((a, b) => a + b, 0);

  if (!listo) return <main className={`${styles.pantalla} ${styles.fondoEspacio}`} style={FONDO_ESPACIO} aria-busy="true" />;

  // ---------- Crear personaje ----------
  if (!perfil) {
    return (
      <main className={`${styles.pantalla} ${styles.fondoEspacio}`} style={FONDO_ESPACIO}>
        <form className={styles.tarjeta} onSubmit={crearPersonaje}>
          <h1 className={styles.titulo}>EL MUNDO DEL INGLÉS</h1>
          <p className={styles.lema}>Crea tu personaje para viajar por 13 mundos.</p>
          <div className={styles.avatares} role="radiogroup" aria-label="Elige tu personaje">
            {AVATARES.map((a) => (
              <button
                key={a}
                type="button"
                role="radio"
                aria-checked={avatar === a}
                className={`${styles.avatar} ${avatar === a ? styles.avatarOn : ""}`}
                onClick={() => setAvatar(a)}
              >
                {a}
              </button>
            ))}
          </div>
          <input
            className={styles.campo}
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            placeholder="Tu nombre de explorador"
            maxLength={20}
            aria-label="Tu nombre de explorador"
            required
          />
          <button className={styles.boton} type="submit">¡Empezar la aventura!</button>
          <Link href="/" className={styles.volver}>Volver a IMPULSA LAB</Link>
        </form>
      </main>
    );
  }

  // ---------- Mapa de mundos ----------
  if (vista === "mapa") {
    return (
      <main className={`${styles.pantalla} ${styles.fondoEspacio}`} style={FONDO_ESPACIO}>
        <div className={styles.mapa}>
          <header className={styles.barra}>
            <span className={styles.jugador}>{perfil.avatar} {perfil.nombre}</span>
            <span className={styles.puntos}>⭐ {totalEstrellas} / {MUNDOS.length * 3}</span>
          </header>
          <h1 className={styles.soloLectores}>La Galaxia del Inglés: elige tu mundo</h1>
          <div className={styles.plano}>
            <svg
              className={styles.camino}
              viewBox={`0 0 ${ANCHO_PLANO} ${ALTO_PLANO}`}
              aria-hidden="true"
              focusable="false"
            >
              {CAMINO_ESTRELLAS.map((pts, i) => <polygon key={i} points={pts} />)}
            </svg>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className={styles.logo} src={LOGO_GALAXIA} alt="Planeta La Galaxia del Inglés" draggable={false} />
            {MUNDOS.map((m) => {
              const abierto = desbloqueado(m);
              const e = progreso[m.id] ?? 0;
              const [cx, cy] = CENTROS[m.id - 1];
              return (
                <button
                  key={m.id}
                  className={`${styles.mundo} ${abierto ? "" : styles.mundoBloqueado}`}
                  style={{
                    "--c": m.color,
                    "--x": `${((cx / ANCHO_PLANO) * 100).toFixed(2)}%`,
                    "--y": `${((cy / ALTO_PLANO) * 100).toFixed(2)}%`,
                  }}
                  disabled={!abierto}
                  onClick={() => empezar(m)}
                  aria-label={`Mundo ${m.id}: ${m.nombre}${abierto ? "" : ", bloqueado"}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    className={styles.mundoImg}
                    src={`${RUTA_MUNDOS}/${IMAGENES_MUNDOS[m.id - 1]}.png`}
                    alt=""
                    draggable={false}
                  />
                  {!abierto && <span className={styles.candado} aria-hidden="true">🔒</span>}
                  <span className={styles.mundoEstrellas}>{"★".repeat(e)}{"☆".repeat(3 - e)}</span>
                </button>
              );
            })}
          </div>
          {totalEstrellas === MUNDOS.length * 3 && (
            <p className={styles.aviso}>🏆 ¡Completaste todos los mundos con 3 estrellas! Eres un maestro del inglés.</p>
          )}
          <div className={styles.pie}>
            <Link href="/" className={styles.volver}>Volver a IMPULSA LAB</Link>
            <button className={styles.enlace} onClick={reiniciar}>Borrar progreso</button>
          </div>
        </div>
      </main>
    );
  }

  // ---------- Nivel ----------
  if (vista === "nivel") {
    const p = preguntas[paso];
    return (
      <main className={styles.pantalla} style={{ "--c": mundo.color }}>
        <div className={styles.tarjeta}>
          <div className={styles.barra}>
            <span className={styles.jugador}>{mundo.emoji} {mundo.nombre}</span>
            <span className={styles.puntos}>{paso + 1} / {preguntas.length}</span>
          </div>
          <progress className={styles.progreso} value={paso + (elegida ? 1 : 0)} max={preguntas.length} />
          <p className={styles.pregunta}>¿Cómo se dice <strong>«{p.es}»</strong> en inglés?</p>
          <div className={styles.opciones}>
            {p.opciones.map((o) => {
              const estado = !elegida ? "" : o === p.ok ? styles.ok : o === elegida ? styles.mal : styles.apagada;
              return (
                <button key={o} className={`${styles.opcion} ${estado}`} onClick={() => responder(o)} disabled={!!elegida}>
                  {o}
                </button>
              );
            })}
          </div>
          {elegida && (
            <>
              <p className={styles.mensaje} role="status">
                {elegida === p.ok ? "¡Correcto! 🎉" : `Casi. La respuesta es “${p.ok}”.`}
              </p>
              <button className={styles.boton} onClick={siguiente}>
                {paso + 1 < preguntas.length ? "Siguiente" : "Ver resultado"}
              </button>
            </>
          )}
        </div>
      </main>
    );
  }

  // ---------- Resultado ----------
  const e = estrellasPorAciertos(aciertos);
  const sigue = MUNDOS.find((m) => m.id === mundo.id + 1);
  return (
    <main className={styles.pantalla} style={{ "--c": mundo.color }}>
      <div className={styles.tarjeta}>
        <h1 className={styles.titulo}>{e > 0 ? "¡Mundo superado!" : "Inténtalo otra vez"}</h1>
        <p className={styles.estrellasGrandes} aria-label={`${e} de 3 estrellas`}>{"★".repeat(e)}{"☆".repeat(3 - e)}</p>
        <p className={styles.lema}>Acertaste {aciertos} de {preguntas.length}.</p>
        {e === 0 && <p className={styles.aviso}>Necesitas al menos 3 aciertos para abrir el siguiente mundo.</p>}
        <div className={styles.fila}>
          <button className={styles.boton} onClick={() => empezar(mundo)}>Repetir</button>
          {e > 0 && sigue && <button className={styles.boton} onClick={() => empezar(sigue)}>Mundo {sigue.id}</button>}
        </div>
        <button className={styles.enlace} onClick={() => setVista("mapa")}>Volver al mapa</button>
      </div>
    </main>
  );
}