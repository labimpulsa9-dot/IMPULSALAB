"use client";

import { useEffect, useRef, useState } from "react";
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
const IMAGEN_PROFE = "/imagenes/mundos/aveprofe.png";
// Canción de cada mundo: pon los archivos en public/audios/ como mundo-1.mp3 ... mundo-13.mp3
const cancion = (id) => `/audios/mundo-${id}.mp3`;
// Imágenes de las palabras: public/imagenes/palabras/red.png, blue.png, dog.png ... (nombre en inglés, minúsculas)
const RUTA_PALABRAS = "/imagenes/palabras";
const imagenPalabra = (en) => `${RUTA_PALABRAS}/${en.toLowerCase().replace(/\s+/g, "-")}.png`;
// Palabras cuya imagen da vueltas (las demás flotan). Agrega o quita las que quieras.
const GIRAN = ["red", "blue", "yellow", "green", "black"];
// Color con el que alumbra cada botón. El segundo valor es el color de la letra.
const COLORES = {
  red: ["#e03131", "#fff"], blue: ["#1c7ed6", "#fff"], yellow: ["#ffd43b", "#1a1a1a"],
  green: ["#2f9e44", "#fff"], black: ["#000000", "#fff"], white: ["#ffffff", "#1a1a1a"],
  pink: ["#f783ac", "#1a1a1a"], brown: ["#8d5524", "#fff"], orange: ["#fd7e14", "#1a1a1a"],
};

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

// Elige la mejor voz femenina del dispositivo para el idioma pedido ("es" o "en").
// Las voces "Natural" u "Online" (Edge, Windows) y las de Apple suenan menos robóticas.
function elegirVoz(idioma) {
  try {
    const voces = window.speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().replace("_", "-").startsWith(idioma));
    const puntos = (v) =>
      (/natural|online|neural/i.test(v.name) ? 4 : 0) +
      (/female|femenin|salome|dalia|elena|helena|sabina|paulina|laura|sonia|m[oó]nica|jenny|aria|michelle|libby|zira|samantha|karen|google/i.test(v.name) ? 2 : 0) +
      (/\bmale\b|pablo|david|mark|jorge|diego|raul|alvaro|guy|ryan|davis|daniel/i.test(v.name) ? -6 : 0) +
      (/es-(co|mx|us|419)/i.test(v.lang) ? 1 : 0);
    return voces.sort((a, b) => puntos(b) - puntos(a))[0] || null;
  } catch {
    return null;
  }
}

// Lee un texto en voz alta y avisa cuando termina.
function hablar(texto, idioma) {
  return new Promise((listo) => {
    try {
      const voz = new SpeechSynthesisUtterance(texto);
      const elegida = elegirVoz(idioma);
      voz.voice = elegida;
      voz.lang = elegida?.lang || (idioma === "en" ? "en-US" : "es-ES");
      voz.pitch = 1.05;
      voz.rate = idioma === "en" ? 0.8 : 0.95; // el inglés más despacio para que se entienda bien
      voz.onend = listo;
      voz.onerror = listo;
      window.speechSynthesis.speak(voz);
    } catch {
      listo();
    }
  });
}

// Guion de la profe para un mundo: saludo, cada palabra y despedida.
function armarClase(m) {
  const saludo = `¡Hola! Soy la Profe Colombianita. Hoy vamos a aprender: ${m.nombre}.`;
  const despedida = "¡Muy bien! Ahora vamos a jugar.";
  return [
    { texto: saludo, partes: [[saludo, "es"]] },
    ...m.preguntas.map(([es, en]) => ({
      en,
      es,
      partes: [[en, "en"], [`significa ${es}`, "es"]],
    })),
    { texto: despedida, partes: [[despedida, "es"]] },
  ];
}

export default function Juego() {
  const [listo, setListo] = useState(false);
  const [perfil, setPerfil] = useState(null); // { nombre, avatar }
  const [progreso, setProgreso] = useState({}); // { [idMundo]: estrellas }
  const [vista, setVista] = useState("mapa"); // mapa | intro | nivel | resultado
  const [nombre, setNombre] = useState("");
  const [avatar, setAvatar] = useState(AVATARES[0]);
  const [mundo, setMundo] = useState(null);
  const [preguntas, setPreguntas] = useState([]);
  const [paso, setPaso] = useState(0);
  const [aciertos, setAciertos] = useState(0);
  const [elegida, setElegida] = useState(null);
  const [sinCancion, setSinCancion] = useState(false);
  const [hablando, setHablando] = useState(false);
  const [linea, setLinea] = useState(-1);
  const [parte, setParte] = useState(0);
  const turno = useRef(0);
  const clase = mundo ? armarClase(mundo) : [];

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

  // Prepara las voces y corta el audio al salir de la página
  useEffect(() => {
    try { window.speechSynthesis.getVoices(); } catch {}
    return () => {
      turno.current += 1;
      try { window.speechSynthesis.cancel(); } catch {}
    };
  }, []);

  // Mantiene la línea que se está leyendo en el centro de la letra
  useEffect(() => {
    const activa = document.querySelector('[data-activa="true"]');
    const caja = activa?.closest("[data-letra]");
    if (!activa || !caja) return;
    caja.scrollTo({ top: activa.offsetTop - caja.clientHeight / 2 + activa.clientHeight / 2, behavior: "smooth" });
  }, [linea]);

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

  const detener = () => {
    turno.current += 1;
    try { window.speechSynthesis.cancel(); } catch {}
    setHablando(false);
  };

  const leerClase = async (desde) => {
    detener();
    const mio = turno.current;
    setHablando(true);
    await new Promise((r) => setTimeout(r, 80));
    for (let i = desde; i < clase.length; i++) {
      if (turno.current !== mio) return;
      setLinea(i);
      const partes = clase[i].partes;
      for (let j = 0; j < partes.length; j++) {
        if (turno.current !== mio) return;
        setParte(j);
        await hablar(partes[j][0], partes[j][1]);
      }
    }
    if (turno.current === mio) {
      setHablando(false);
      setLinea(-1);
    }
  };

  const abrirIntro = (m) => {
    detener();
    setLinea(-1);
    setMundo(m);
    setSinCancion(false);
    setVista("intro");
  };

  const empezar = (m) => {
    detener();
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
                  onClick={() => abrirIntro(m)}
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

  // ---------- Introducción del mundo: la profe explica ----------
  if (vista === "intro") {
    return (
      <main className={styles.pantalla} style={{ "--c": mundo.color }}>
        <div className={`${styles.tarjeta} ${styles.introAncha}`}>
          <h1 className={styles.titulo}>{mundo.emoji} {mundo.nombre}</h1>
          <p className={styles.lema}>Dale play y la Profe Colombianita te lo explica.</p>
          <div className={styles.reproductor}>
            <button
              type="button"
              className={styles.play}
              onClick={() => (hablando ? detener() : leerClase(Math.max(linea, 0)))}
              aria-label={hablando ? "Pausar la explicación" : "Escuchar a la profe"}
            >
              {hablando ? "⏸" : "▶"}
            </button>
            <progress className={styles.progreso} value={linea + 1} max={clase.length} />
          </div>
          <div className={styles.clase}>
            <div className={styles.escenario}>
              {linea >= 0 && clase[linea]?.en && (
                <div className={styles.figura} aria-hidden="true">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    key={clase[linea].en}
                    className={GIRAN.includes(clase[linea].en.toLowerCase()) ? styles.gira : styles.flota}
                    src={imagenPalabra(clase[linea].en)}
                    alt=""
                    draggable={false}
                    onError={(e) => { e.currentTarget.style.display = "none"; }}
                  />
                </div>
              )}
              <ol className={styles.letra} data-letra aria-label="Explicación de la profe">
                {clase.map((l, i) => (
                  <li key={i}>
                    <button
                      type="button"
                      data-activa={i === linea}
                      className={`${styles.linea} ${i === linea ? styles.lineaOn : ""}`}
                      onClick={() => leerClase(i)}
                    >
                      {l.en ? (
                        <>
                          <span className={`${styles.parte} ${i === linea && parte === 0 ? styles.parteOn : ""}`}>{l.en}</span>{" "}
                          <span className={`${styles.parte} ${i === linea && parte === 1 ? styles.parteOn : ""}`}>significa «{l.es}»</span>
                        </>
                      ) : l.texto}
                    </button>
                  </li>
                ))}
              </ol>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              className={`${styles.profe} ${hablando ? styles.profeHabla : ""}`}
              src={IMAGEN_PROFE}
              alt="La Profe Colombianita"
              draggable={false}
            />
          </div>
          {!sinCancion && (
            <audio
              className={styles.audio}
              controls
              preload="metadata"
              src={cancion(mundo.id)}
              onError={() => setSinCancion(true)}
            />
          )}
          <div className={styles.fila}>
            <button className={styles.boton} onClick={() => empezar(mundo)}>¡Jugar!</button>
            <button className={styles.enlace} onClick={() => { detener(); setVista("mapa"); }}>Volver al mapa</button>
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
              const color = COLORES[o.toLowerCase()];
              return (
                <button
                  key={o}
                  className={`${styles.opcion} ${color ? styles.conColor : ""} ${estado}`}
                  style={color ? { "--tono": color[0], "--letra": color[1] } : undefined}
                  onClick={() => responder(o)}
                  disabled={!!elegida}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    className={styles.dibujo}
                    src={imagenPalabra(o)}
                    alt=""
                    draggable={false}
                    onError={(e) => { e.currentTarget.style.display = "none"; }}
                  />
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
          {e > 0 && sigue && <button className={styles.boton} onClick={() => abrirIntro(sigue)}>Mundo {sigue.id}</button>}
        </div>
        <button className={styles.enlace} onClick={() => setVista("mapa")}>Volver al mapa</button>
      </div>
    </main>
  );
}