"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@lib/client";

/** Cuadro (solo administradores) para definir las carreras que pueden ir estampadas en los sacos. */
export default function CarrerasAdmin({ onCerrar, onCambio }) {
  const [carreras, setCarreras] = useState([]);
  const [texto, setTexto] = useState("");
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  const cargar = useCallback(async () => {
    const supabase = createClient();
    const { data, error: errorCarga } = await supabase.from("tienda_carreras").select("id, nombre, activa").order("nombre", { ascending: true });
    if (errorCarga) setError("No se pudieron cargar las carreras.");
    else setCarreras(data ?? []);
    setCargando(false);
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const agregar = async (e) => {
    e.preventDefault();
    setError("");

    const existentes = new Set(carreras.map((c) => c.nombre.trim().toLowerCase()));
    const nuevas = [];
    for (const linea of texto.split("\n")) {
      const nombre = linea.trim().replace(/\s+/g, " ");
      if (!nombre) continue;
      if (nombre.length > 120) {
        setError(`"${nombre.slice(0, 30)}..." supera los 120 caracteres.`);
        return;
      }
      const clave = nombre.toLowerCase();
      if (existentes.has(clave)) continue;
      existentes.add(clave);
      nuevas.push({ nombre });
    }

    if (nuevas.length === 0) {
      setError("Escribe al menos una carrera nueva (una por línea).");
      return;
    }

    setGuardando(true);
    const supabase = createClient();
    const { error: errorInsercion } = await supabase.from("tienda_carreras").insert(nuevas);
    setGuardando(false);

    if (errorInsercion) {
      setError("No se pudieron guardar las carreras. Verifica tus permisos.");
      return;
    }
    setTexto("");
    await cargar();
    onCambio?.();
  };

  const alternar = async (carrera) => {
    setError("");
    const supabase = createClient();
    const { error: errorActualizar } = await supabase.from("tienda_carreras").update({ activa: !carrera.activa }).eq("id", carrera.id);
    if (errorActualizar) setError("No se pudo actualizar la carrera.");
    await cargar();
    onCambio?.();
  };

  const eliminar = async (carrera) => {
    if (!window.confirm(`¿Eliminar la carrera "${carrera.nombre}"?`)) return;
    setError("");
    const supabase = createClient();
    const { error: errorBorrar } = await supabase.from("tienda_carreras").delete().eq("id", carrera.id);
    if (errorBorrar) setError("No se pudo eliminar la carrera.");
    await cargar();
    onCambio?.();
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 px-4">
      <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <h3 className="font-montserrat font-bold text-lg text-[#020201]">Carreras para los sacos</h3>
          <button type="button" onClick={onCerrar} className="text-stone-400 hover:text-[#020201] text-xl leading-none" aria-label="Cerrar">
            ×
          </button>
        </div>

        <form onSubmit={agregar} className="space-y-2">
          <label className="block text-sm font-medium text-stone-600">Agregar carreras (una por línea)</label>
          <textarea
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            rows={5}
            className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm outline-none transition focus:ring-2 focus:ring-[#CE1126]"
            placeholder={"Administración de Empresas\nContaduría Pública\nDerecho"}
          />
          <button type="submit" disabled={guardando} className="rounded-xl bg-[#CE1126] px-4 py-2 text-sm font-semibold font-montserrat text-white hover:bg-[#CE1126]/90 disabled:opacity-60">
            {guardando ? "Guardando..." : "Agregar carreras"}
          </button>
        </form>

        {error && <p role="alert" className="text-sm text-[#CE1126]">{error}</p>}

        <div>
          <p className="text-sm font-medium text-stone-600 mb-2">Carreras disponibles ({carreras.length})</p>
          {cargando ? (
            <p className="text-sm text-stone-500">Cargando...</p>
          ) : carreras.length === 0 ? (
            <p className="text-sm text-stone-500">Aún no hay carreras. Sin carreras nadie podrá comprar un saco.</p>
          ) : (
            <ul className="divide-y divide-stone-200 rounded-xl border border-stone-200">
              {carreras.map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-2 px-3 py-2 text-sm">
                  <span className={c.activa ? "text-[#020201]" : "text-stone-400 line-through"}>{c.nombre}</span>
                  <span className="flex shrink-0 gap-3">
                    <button type="button" onClick={() => alternar(c)} className="font-semibold text-stone-600 hover:underline">
                      {c.activa ? "Ocultar" : "Mostrar"}
                    </button>
                    <button type="button" onClick={() => eliminar(c)} className="font-semibold text-[#CE1126] hover:underline">
                      Eliminar
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}