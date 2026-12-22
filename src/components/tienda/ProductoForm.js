"use client";

import { useState } from "react";
import { createClient } from "@lib/client";
import { nombreAleatorio, validarImagen } from "@/lib/seguridad/archivos";
import { TALLAS_DISPONIBLES, TALLAS_POR_DEFECTO, TIPOS, ordenarColores } from "@/lib/tienda/formato";

const CLASE_INPUT =
  "w-full rounded-lg border border-stone-300 px-3 py-2 text-sm outline-none transition focus:ring-2 focus:ring-[#CE1126]";

function colorVacio() {
  return { clave: crypto.randomUUID(), id: null, nombre: "", hex: "#1f2937", imagenUrl: null, archivo: null, vista: null };
}

function coloresIniciales(producto) {
  const existentes = ordenarColores(producto?.colores);
  if (existentes.length === 0) return producto ? [] : [colorVacio()];
  return existentes.map((c) => ({
    clave: crypto.randomUUID(),
    id: c.id,
    nombre: c.nombre ?? "",
    hex: c.hex ?? "#1f2937",
    imagenUrl: c.imagen_url ?? null,
    archivo: null,
    vista: c.imagen_url ?? null,
  }));
}

async function subirImagen(supabase, archivo) {
  const validacion = await validarImagen(archivo);
  if (validacion.error) throw new Error(validacion.error);

  const nombreArchivo = nombreAleatorio(validacion.extension);
  const { error } = await supabase.storage
    .from("tienda")
    .upload(nombreArchivo, archivo, { upsert: false, contentType: validacion.tipo });
  if (error) throw error;

  const { data } = supabase.storage.from("tienda").getPublicUrl(nombreArchivo);
  return data?.publicUrl ?? null;
}

/**
 * Formulario (solo administradores) para crear o editar un producto.
 * Al crear, el administrador elige a qué tienda va (SACO o EMPRENDEDOR).
 * Al editar, la tienda es la del producto y no se puede cambiar.
 */
export default function ProductoForm({ usuario, tipo, productoExistente, onCerrar, onGuardado }) {
  const esEdicion = Boolean(productoExistente);
  const [tipoElegido, setTipoElegido] = useState(tipo === TIPOS.EMPRENDEDOR ? TIPOS.EMPRENDEDOR : TIPOS.SACO);
  const tipoActual = productoExistente?.tipo ?? tipoElegido;
  const esSaco = tipoActual === TIPOS.SACO;

  const [nombre, setNombre] = useState(productoExistente?.nombre ?? "");
  const [descripcion, setDescripcion] = useState(productoExistente?.descripcion ?? "");
  const [precio, setPrecio] = useState(productoExistente ? String(productoExistente.precio) : "");
  const [activo, setActivo] = useState(productoExistente?.activo ?? true);
  const [tallas, setTallas] = useState(productoExistente?.tallas?.length ? productoExistente.tallas : TALLAS_POR_DEFECTO);
  const [emprendedor, setEmprendedor] = useState(productoExistente?.emprendedor_nombre ?? "");
  const [permiteLogo, setPermiteLogo] = useState(productoExistente?.permite_logo_personalizado ?? false);
  const [portadaArchivo, setPortadaArchivo] = useState(null);
  const [portadaVista, setPortadaVista] = useState(productoExistente?.imagen_url ?? null);
  const [colores, setColores] = useState(() => coloresIniciales(productoExistente));
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");

  const alternarTalla = (talla) => {
    setTallas((actuales) =>
      actuales.includes(talla)
        ? actuales.filter((t) => t !== talla)
        : TALLAS_DISPONIBLES.filter((t) => t === talla || actuales.includes(t))
    );
  };

  const cambiarColor = (clave, cambios) => {
    setColores((actuales) => actuales.map((c) => (c.clave === clave ? { ...c, ...cambios } : c)));
  };

  const elegirImagenColor = (clave, archivo) => {
    if (!archivo) return;
    cambiarColor(clave, { archivo, vista: URL.createObjectURL(archivo) });
  };

  const manejarEnvio = async (e) => {
    e.preventDefault();
    setError("");

    const nombreLimpio = nombre.trim();
    const precioNumero = /^\d{1,9}$/.test(precio.replace(/[.\s,]/g, "")) ? Number(precio.replace(/[.\s,]/g, "")) : NaN;

    if (!nombreLimpio || nombreLimpio.length > 200) {
      setError("El nombre es obligatorio (máximo 200 caracteres).");
      return;
    }
    if (descripcion.trim().length > 5000) {
      setError("La descripción es demasiado larga (máximo 5000 caracteres).");
      return;
    }
    if (!Number.isFinite(precioNumero) || precioNumero > 100000000) {
      setError("Escribe un precio válido en pesos, por ejemplo 85000.");
      return;
    }
    if (esSaco && tallas.length === 0) {
      setError("Elige al menos una talla disponible.");
      return;
    }
    if (!esSaco && !emprendedor.trim()) {
      setError("Escribe el nombre del emprendimiento o emprendedor.");
      return;
    }
    if (esSaco && colores.length === 0) {
      setError("Agrega al menos un color con su imagen.");
      return;
    }
    for (const c of colores) {
      if (!c.nombre.trim() || c.nombre.trim().length > 60) {
        setError("Cada color necesita un nombre (máximo 60 caracteres).");
        return;
      }
      if (esSaco && !c.archivo && !c.imagenUrl) {
        setError(`El color "${c.nombre.trim()}" necesita una imagen.`);
        return;
      }
    }

    setEnviando(true);
    const supabase = createClient();

    try {
      let portadaUrl = productoExistente?.imagen_url ?? null;
      if (portadaArchivo) portadaUrl = await subirImagen(supabase, portadaArchivo);

      const datos = {
        nombre: nombreLimpio,
        descripcion: descripcion.trim(),
        precio: precioNumero,
        activo,
        imagen_url: esSaco ? null : portadaUrl,
        tallas: esSaco ? tallas : [],
        emprendedor_nombre: esSaco ? null : emprendedor.trim(),
        permite_logo_personalizado: esSaco ? false : permiteLogo,
      };

      let productoId = productoExistente?.id ?? null;

      if (esEdicion) {
        const { error: errorActualizar } = await supabase.from("tienda_productos").update(datos).eq("id", productoId);
        if (errorActualizar) throw errorActualizar;
      } else {
        const { data, error: errorInsercion } = await supabase
          .from("tienda_productos")
          .insert({ ...datos, tipo: tipoActual, autor_id: usuario?.id ?? null })
          .select("id")
          .single();
        if (errorInsercion) throw errorInsercion;
        productoId = data.id;
      }

      // Colores: subir imágenes nuevas, actualizar los existentes, crear los nuevos y borrar los quitados.
      const idsConservados = new Set(colores.filter((c) => c.id).map((c) => c.id));
      const idsQuitados = (productoExistente?.colores ?? []).map((c) => c.id).filter((id) => !idsConservados.has(id));

      if (idsQuitados.length > 0) {
        const { error: errorBorrar } = await supabase.from("tienda_colores").delete().in("id", idsQuitados);
        if (errorBorrar) throw errorBorrar;
      }

      for (let orden = 0; orden < colores.length; orden += 1) {
        const c = colores[orden];
        const imagenUrl = c.archivo ? await subirImagen(supabase, c.archivo) : c.imagenUrl;
        const fila = { nombre: c.nombre.trim(), hex: c.hex, imagen_url: imagenUrl, orden };

        if (c.id) {
          const { error: errorColor } = await supabase.from("tienda_colores").update(fila).eq("id", c.id);
          if (errorColor) throw errorColor;
        } else {
          const { error: errorColor } = await supabase.from("tienda_colores").insert({ ...fila, producto_id: productoId });
          if (errorColor) throw errorColor;
        }
      }

      onGuardado?.();
      onCerrar?.();
    } catch (err) {
      console.error("Error guardando el producto:", err);
      setError(
        err?.message && /imagen|MB|Formato/i.test(err.message)
          ? err.message
          : "No se pudo guardar el producto. Verifica las imágenes y tus permisos e inténtalo de nuevo."
      );
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 px-4">
      <div className="bg-white rounded-2xl shadow-xl max-w-2xl w-full p-6 space-y-4 max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <h3 className="font-montserrat font-bold text-lg text-[#020201]">
            {esEdicion ? "Editar" : "Nuevo"} {esSaco ? "saco universitario" : "producto de emprendedor"}
          </h3>
          <button type="button" onClick={onCerrar} className="text-stone-400 hover:text-[#020201] text-xl leading-none" aria-label="Cerrar">
            ×
          </button>
        </div>

        <form onSubmit={manejarEnvio} className="space-y-4">
          {esEdicion ? (
            <p className="rounded-xl bg-stone-100 px-4 py-2 text-sm text-stone-700">
              Tienda: <strong>{esSaco ? "Sacos universitarios" : "Productos de emprendedores"}</strong>
            </p>
          ) : (
            <fieldset>
              <legend className="block text-sm font-medium text-stone-600 mb-1">¿A qué tienda va este producto?</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {[
                  { valor: TIPOS.SACO, titulo: "Sacos universitarios" },
                  { valor: TIPOS.EMPRENDEDOR, titulo: "Productos de emprendedores" },
                ].map((opcion) => (
                  <label
                    key={opcion.valor}
                    className={`cursor-pointer rounded-xl border px-4 py-3 text-center text-sm font-semibold transition ${
                      tipoActual === opcion.valor
                        ? "border-[#CE1126] bg-[#CE1126]/10 text-[#CE1126]"
                        : "border-stone-300 text-stone-700 hover:bg-stone-50"
                    }`}
                  >
                    <input
                      type="radio"
                      name="tienda-destino"
                      value={opcion.valor}
                      checked={tipoActual === opcion.valor}
                      onChange={() => setTipoElegido(opcion.valor)}
                      className="sr-only"
                    />
                    {opcion.titulo}
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          <div>
            <label className="block text-sm font-medium text-stone-600 mb-1">Nombre del producto</label>
            <input type="text" value={nombre} onChange={(e) => setNombre(e.target.value)} className={CLASE_INPUT} placeholder={esSaco ? "Saco Clásico" : "Nombre del producto"} />
          </div>

          {!esSaco && (
            <div>
              <label className="block text-sm font-medium text-stone-600 mb-1">Emprendimiento / emprendedor</label>
              <input type="text" value={emprendedor} onChange={(e) => setEmprendedor(e.target.value)} className={CLASE_INPUT} placeholder="Nombre del emprendimiento" />
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-stone-600 mb-1">Descripción</label>
            <textarea value={descripcion} onChange={(e) => setDescripcion(e.target.value)} rows={4} className={CLASE_INPUT} placeholder="Materiales, medidas, detalles..." />
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-600 mb-1">Precio (COP, sin puntos)</label>
            <input type="text" inputMode="numeric" value={precio} onChange={(e) => setPrecio(e.target.value)} className={CLASE_INPUT} placeholder="85000" />
          </div>

          {esSaco && (
            <fieldset>
              <legend className="block text-sm font-medium text-stone-600 mb-1">Tallas disponibles</legend>
              <div className="flex flex-wrap gap-2">
                {TALLAS_DISPONIBLES.map((talla) => (
                  <label key={talla} className={`cursor-pointer rounded-lg border px-3 py-1.5 text-sm font-semibold ${tallas.includes(talla) ? "bg-[#020201] text-white border-[#020201]" : "bg-white text-stone-600 border-stone-300"}`}>
                    <input type="checkbox" className="sr-only" checked={tallas.includes(talla)} onChange={() => alternarTalla(talla)} />
                    {talla}
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          {!esSaco && (
            <>
              <label className="flex items-center gap-2 text-sm text-stone-700">
                <input type="checkbox" checked={permiteLogo} onChange={(e) => setPermiteLogo(e.target.checked)} />
                El comprador puede cambiar el logo del producto por otro de su elección
              </label>

              <div>
                <label className="block text-sm font-medium text-stone-600 mb-1">Imagen principal (opcional)</label>
                {portadaVista && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={portadaVista} alt="Vista previa" className="mb-2 h-28 w-28 rounded-lg object-cover border border-stone-200" />
                )}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => {
                    const archivo = e.target.files?.[0] ?? null;
                    setPortadaArchivo(archivo);
                    if (archivo) setPortadaVista(URL.createObjectURL(archivo));
                  }}
                  className="text-sm"
                />
              </div>
            </>
          )}

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-stone-600">
                Colores {esSaco ? "(cada color lleva su imagen)" : "(la imagen es opcional)"}
              </p>
              <button type="button" onClick={() => setColores((actuales) => [...actuales, colorVacio()])} className="rounded-lg border border-stone-300 px-3 py-1.5 text-sm font-semibold hover:bg-stone-100">
                + Agregar color
              </button>
            </div>

            {colores.map((c) => (
              <div key={c.clave} className="rounded-xl border border-stone-200 p-3 space-y-2">
                <div className="flex items-center gap-2">
                  <input type="color" value={c.hex} onChange={(e) => cambiarColor(c.clave, { hex: e.target.value })} className="h-9 w-12 rounded border border-stone-300 bg-white" aria-label="Color" />
                  <input type="text" value={c.nombre} onChange={(e) => cambiarColor(c.clave, { nombre: e.target.value })} className={CLASE_INPUT} placeholder="Nombre del color (ej. Negro)" />
                  <button type="button" onClick={() => setColores((actuales) => actuales.filter((x) => x.clave !== c.clave))} className="text-sm font-semibold text-[#CE1126] hover:underline">
                    Quitar
                  </button>
                </div>
                <div className="flex items-center gap-3">
                  {c.vista && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={c.vista} alt={`Imagen de ${c.nombre || "color"}`} className="h-16 w-16 rounded-lg object-cover border border-stone-200" />
                  )}
                  <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => elegirImagenColor(c.clave, e.target.files?.[0] ?? null)} className="text-sm" />
                </div>
              </div>
            ))}
          </div>

          <label className="flex items-center gap-2 text-sm text-stone-700">
            <input type="checkbox" checked={activo} onChange={(e) => setActivo(e.target.checked)} />
            Visible en la tienda
          </label>

          {error && <p role="alert" className="text-sm text-[#CE1126]">{error}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onCerrar} className="rounded-xl border border-stone-300 px-4 py-2 text-sm font-semibold hover:bg-stone-100">
              Cancelar
            </button>
            <button type="submit" disabled={enviando} className="rounded-xl bg-[#CE1126] px-5 py-2 text-sm font-semibold font-montserrat text-white transition hover:bg-[#CE1126]/90 disabled:opacity-60">
              {enviando ? "Guardando..." : "Guardar producto"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}