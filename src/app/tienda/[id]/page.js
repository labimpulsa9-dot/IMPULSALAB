"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@lib/client";
import { esUuid } from "@/lib/seguridad/usuario";
import { agregarAlCarrito } from "@/lib/tienda/carrito";
import { CANTIDAD_MAXIMA, TIPOS, formatearPrecio, imagenPrincipal, ordenarColores } from "@/lib/tienda/formato";

const CLASE_SELECT =
  "w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm outline-none transition focus:ring-2 focus:ring-[#CE1126]";

export default function ProductoPage({ params }) {
  const { id } = use(params);
  const idValido = esUuid(id);

  const [producto, setProducto] = useState(null);
  const [carreras, setCarreras] = useState([]);
  const [cargando, setCargando] = useState(idValido);
  const [errorCarga, setErrorCarga] = useState(false);

  const [colorId, setColorId] = useState("");
  const [talla, setTalla] = useState("");
  const [carrera, setCarrera] = useState("");
  const [cantidad, setCantidad] = useState(1);
  const [aviso, setAviso] = useState({ tipo: "", texto: "" });

  useEffect(() => {
    if (!idValido) return undefined;
    let vigente = true;
    const supabase = createClient();

    (async () => {
      const { data, error } = await supabase
        .from("tienda_productos")
        .select("*, colores:tienda_colores(id, nombre, hex, imagen_url, orden)")
        .eq("id", id)
        .maybeSingle();

      if (!vigente) return;
      if (error) setErrorCarga(true);
      setProducto(data ?? null);

      if (data?.tipo === TIPOS.SACO) {
        const { data: lista } = await supabase.from("tienda_carreras").select("id, nombre").eq("activa", true).order("nombre", { ascending: true });
        if (vigente) setCarreras(lista ?? []);
      }
      if (vigente) setCargando(false);
    })();

    return () => {
      vigente = false;
    };
  }, [id, idValido]);

  if (!idValido || (!cargando && !producto)) {
    return (
      <main className="mx-auto max-w-xl px-6 py-20 text-center">
        <h1 className="font-montserrat text-2xl font-bold">{errorCarga ? "No se pudo cargar el producto" : "Producto no encontrado"}</h1>
        <p className="mt-2 text-stone-600">Puede que ya no esté disponible.</p>
        <Link href="/tienda" className="mt-6 inline-block rounded-xl bg-[#CE1126] px-5 py-2 font-semibold font-montserrat text-white">
          Volver a la tienda
        </Link>
      </main>
    );
  }

  if (cargando || !producto) {
    return <p className="py-24 text-center text-stone-500">Cargando producto...</p>;
  }

  const esSaco = producto.tipo === TIPOS.SACO;
  const colores = ordenarColores(producto.colores);
  const colorActual = colores.find((c) => c.id === colorId) ?? colores[0] ?? null;
  const imagen = colorActual?.imagen_url ?? imagenPrincipal(producto);

  const agregar = () => {
    setAviso({ tipo: "", texto: "" });

    if (esSaco && !talla) {
      setAviso({ tipo: "error", texto: "Elige tu talla." });
      return;
    }
    if (esSaco && !carrera) {
      setAviso({ tipo: "error", texto: "Elige la carrera que llevará tu saco." });
      return;
    }

    agregarAlCarrito({
      productoId: producto.id,
      tipo: producto.tipo,
      nombre: producto.nombre,
      precio: producto.precio,
      colorId: colorActual?.id ?? null,
      colorNombre: colorActual?.nombre ?? null,
      imagenUrl: imagen,
      talla: esSaco ? talla : null,
      carrera: esSaco ? carrera : null,
      cantidad,
      permiteLogo: !esSaco && Boolean(producto.permite_logo_personalizado),
    });
    setAviso({ tipo: "ok", texto: "¡Agregado al carrito!" });
  };

  return (
    <main className="mx-auto w-full max-w-5xl px-4 sm:px-6 py-8">
      <Link href="/tienda" className="text-sm font-semibold text-stone-600 hover:text-[#CE1126]">
        ← Volver a la tienda
      </Link>

      <div className="mt-4 grid gap-8 md:grid-cols-2">
        <div className="aspect-square overflow-hidden rounded-2xl border border-stone-200 bg-stone-100">
          {imagen ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={imagen} alt={`${producto.nombre}${colorActual ? ` color ${colorActual.nombre}` : ""}`} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-7xl" aria-hidden="true">
              {esSaco ? "🧥" : "🛍️"}
            </div>
          )}
        </div>

        <div className="space-y-5">
          <div>
            <h1 className="font-montserrat text-3xl font-extrabold text-[#020201]">{producto.nombre}</h1>
            {producto.emprendedor_nombre && <p className="mt-1 text-stone-500">Por {producto.emprendedor_nombre}</p>}
            <p className="mt-2 font-montserrat text-2xl font-extrabold text-[#CE1126]">{formatearPrecio(producto.precio)}</p>
          </div>

          {producto.descripcion && <p className="whitespace-pre-line text-stone-700 leading-relaxed">{producto.descripcion}</p>}

          {colores.length > 0 && (
            <fieldset>
              <legend className="mb-2 text-sm font-semibold text-stone-700">
                Color: <span className="font-normal">{colorActual?.nombre}</span>
              </legend>
              <div className="flex flex-wrap gap-2">
                {colores.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setColorId(c.id)}
                    aria-pressed={colorActual?.id === c.id}
                    title={c.nombre}
                    className={`h-10 w-10 rounded-full border-2 transition ${colorActual?.id === c.id ? "border-[#CE1126] ring-2 ring-[#CE1126]/30" : "border-stone-300"}`}
                    style={{ backgroundColor: c.hex ?? "#d6d3d1" }}
                  >
                    <span className="sr-only">{c.nombre}</span>
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          {esSaco && (
            <>
              <div>
                <label htmlFor="talla" className="mb-1 block text-sm font-semibold text-stone-700">Talla</label>
                <select id="talla" value={talla} onChange={(e) => setTalla(e.target.value)} className={CLASE_SELECT}>
                  <option value="">Elige tu talla</option>
                  {(producto.tallas ?? []).map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="carrera" className="mb-1 block text-sm font-semibold text-stone-700">Carrera que dirá en el saco</label>
                <select id="carrera" value={carrera} onChange={(e) => setCarrera(e.target.value)} className={CLASE_SELECT}>
                  <option value="">Elige tu carrera</option>
                  {carreras.map((c) => (
                    <option key={c.id} value={c.nombre}>{c.nombre}</option>
                  ))}
                </select>
                {carreras.length === 0 && (
                  <p className="mt-1 text-xs text-stone-500">Todavía no hay carreras disponibles para este saco.</p>
                )}
              </div>
            </>
          )}

          {!esSaco && (
            <p className="rounded-xl bg-stone-100 px-4 py-3 text-sm text-stone-700">
              {producto.permite_logo_personalizado
                ? "Este producto permite cambiar el logo por uno de tu elección. Podrás subirlo en el carrito."
                : "Este producto se vende con el logo original del emprendimiento."}
            </p>
          )}

          <div>
            <label htmlFor="cantidad" className="mb-1 block text-sm font-semibold text-stone-700">Cantidad</label>
            <input
              id="cantidad"
              type="number"
              min={1}
              max={CANTIDAD_MAXIMA}
              value={cantidad}
              onChange={(e) => setCantidad(Math.max(1, Math.min(CANTIDAD_MAXIMA, Math.floor(Number(e.target.value)) || 1)))}
              className={`${CLASE_SELECT} max-w-28`}
            />
          </div>

          {aviso.texto && (
            <p role={aviso.tipo === "error" ? "alert" : "status"} className={`text-sm font-semibold ${aviso.tipo === "error" ? "text-[#CE1126]" : "text-green-700"}`}>
              {aviso.texto}{" "}
              {aviso.tipo === "ok" && (
                <Link href="/tienda/carrito" className="underline">
                  Ver carrito
                </Link>
              )}
            </p>
          )}

          <button
            type="button"
            onClick={agregar}
            className="w-full rounded-xl bg-[#CE1126] px-6 py-3 font-montserrat font-bold text-white transition hover:bg-[#CE1126]/90"
          >
            Agregar al carrito
          </button>
        </div>
      </div>
    </main>
  );
}