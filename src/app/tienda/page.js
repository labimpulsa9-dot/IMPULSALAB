"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@lib/client";
import { obtenerRol, ROLES } from "@/lib/roles";
import { conRolVerificado } from "@/lib/seguridad/usuario";
import { TIPOS, formatearPrecio, imagenPrincipal } from "@/lib/tienda/formato";
import ProductoForm from "@/components/tienda/ProductoForm";
import CarrerasAdmin from "@/components/tienda/CarrerasAdmin";

const BOTON = "rounded-xl px-4 py-2 text-sm font-semibold font-montserrat transition";

export default function TiendaPage() {
  const [tipo, setTipo] = useState(TIPOS.SACO);
  const [productos, setProductos] = useState([]);
  const [usuario, setUsuario] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [formulario, setFormulario] = useState(null); // { producto } o null
  const [verCarreras, setVerCarreras] = useState(false);

  const cargar = useCallback(async () => {
    const { data, error: errorCarga } = await createClient()
      .from("tienda_productos")
      .select("*, colores:tienda_colores(id, nombre, hex, imagen_url, orden)")
      .order("creado_en", { ascending: false });
    setError(errorCarga ? "No se pudieron cargar los productos." : "");
    setProductos(data ?? []);
    setCargando(false);
  }, []);

  useEffect(() => {
    cargar();
    const supabase = createClient();
    supabase.auth
      .getUser()
      .then(({ data }) => conRolVerificado(supabase, data?.user ?? null))
      .then(setUsuario)
      .catch(() => {});
  }, [cargar]);

  const esAdmin = obtenerRol(usuario) === ROLES.ADMINISTRADOR;
  const visibles = productos.filter((p) => p.tipo === tipo);

  return (
    <main className="mx-auto w-full max-w-5xl px-4 sm:px-6 py-8">
      <h1 className="font-montserrat text-3xl font-extrabold">Tienda digital</h1>

      <div className="mt-4 flex flex-wrap gap-2">
        {[[TIPOS.SACO, "Sacos universitarios"], [TIPOS.EMPRENDEDOR, "Emprendedores"]].map(([valor, texto]) => (
          <button key={valor} type="button" onClick={() => setTipo(valor)} aria-pressed={tipo === valor}
            className={`${BOTON} ${tipo === valor ? "bg-[#CE1126] text-white" : "border border-stone-300 bg-white"}`}>
            {texto}
          </button>
        ))}
        {esAdmin && (
          <>
            <button type="button" onClick={() => setFormulario({ producto: null })} className={`${BOTON} ml-auto bg-[#020201] text-white`}>+ Producto</button>
            <button type="button" onClick={() => setVerCarreras(true)} className={`${BOTON} border border-stone-300 bg-white`}>Carreras</button>
          </>
        )}
      </div>

      {cargando && <p className="py-20 text-center text-stone-500">Cargando productos...</p>}
      {error && <p role="alert" className="mt-6 text-[#CE1126]">{error}</p>}
      {!cargando && !error && visibles.length === 0 && <p className="py-20 text-center text-stone-500">Todavía no hay productos aquí.</p>}

      <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {visibles.map((p) => (
          <article key={p.id} className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
            <Link href={`/tienda/${p.id}`} className="block">
              <div className="aspect-square bg-stone-100">
                {imagenPrincipal(p) && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={imagenPrincipal(p)} alt={p.nombre} className="h-full w-full object-cover" />
                )}
              </div>
              <div className="p-4">
                <h2 className="font-montserrat font-bold">{p.nombre}</h2>
                <p className="font-extrabold text-[#CE1126]">{formatearPrecio(p.precio)}</p>
              </div>
            </Link>
            {esAdmin && (
              <button type="button" onClick={() => setFormulario({ producto: p })} className="w-full border-t border-stone-200 py-2 text-sm font-semibold">Editar</button>
            )}
          </article>
        ))}
      </div>

      {formulario && (
        <ProductoForm usuario={usuario} tipo={tipo} productoExistente={formulario.producto}
          onCerrar={() => setFormulario(null)} onGuardado={cargar} />
      )}
      {verCarreras && <CarrerasAdmin onCerrar={() => setVerCarreras(false)} onCambio={cargar} />}
    </main>
  );
}