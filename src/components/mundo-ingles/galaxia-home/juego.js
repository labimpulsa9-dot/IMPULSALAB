"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { MUNDOS } from "../../../../libreria/mundo-ingles/mundos";
import styles from "@/app/mundo-del-ingles/mundo.module.css";

const CLAVE = "impulsa_mundo_ingles_v1";
const AVATARES = ["🦜", "🐯", "🦊", "🐼", "🦄", "🐸"];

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

  if (!listo) return <main className={styles.pantalla} aria-busy="true" />;

  // ---------- Crear personaje ----------
  if (!perfil) {
    return (
      <main className={styles.pantalla}>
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
      <main className={styles.pantalla}>
        <div className={styles.mapa}>
          <header className={styles.barra}>
            <span className={styles.jugador}>{perfil.avatar} {perfil.nombre}</span>
            <span className={styles.puntos}>⭐ {totalEstrellas} / {MUNDOS.length * 3}</span>
          </header>
          <h1 className={styles.titulo}>Elige tu mundo</h1>
          <div className={styles.rejilla}>
            {MUNDOS.map((m) => {
              const abierto = desbloqueado(m);
              const e = progreso[m.id] ?? 0;
              return (
                <button
                  key={m.id}
                  className={styles.mundo}
                  style={{ "--c": m.color }}
                  disabled={!abierto}
                  onClick={() => empezar(m)}
                  aria-label={`Mundo ${m.id}: ${m.nombre}${abierto ? "" : ", bloqueado"}`}
                >
                  <span className={styles.mundoEmoji}>{abierto ? m.emoji : "🔒"}</span>
                  <span className={styles.mundoNombre}>{m.id}. {m.nombre}</span>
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