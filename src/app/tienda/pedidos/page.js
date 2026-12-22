"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@lib/client";
import { esDirectorOAdministrador } from "@/lib/roles";
import { conRolVerificado } from "@/lib/seguridad/usuario";
import { ESTADOS_PEDIDO, formatearPrecio } from "@/lib/tienda/formato";

export default function PedidosPage() {
  const [usuario, setUsuario] = useState(null);
  const [verificando, setVerificando] = useState(true);
  const [pedidos, setPedidos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [logos, setLogos] = useState({}); // ruta -> url firmada temporal

  const cargar = useCallback(async () => {
    const supabase = createClient();
    const { data, error: errorCarga } = await supabase
      .from("tienda_pedidos")
      .select("*, items:tienda_pedido_items(*)")
      .order("creado_en", { ascending: false })
      .limit(100);

    if (errorCarga) setError("No se pudieron cargar los pedidos.");
    else {
      setError("");
      setPedidos(data ?? []);
    }
    setCargando(false);
  }, []);

  useEffect(() => {
    let vigente = true;
    const supabase = createClient();

    supabase.auth
      .getUser()
      .then(({ data }) => conRolVerificado(supabase, data?.user ?? null))
      .then((u) => {
        if (!vigente) return;
        setUsuario(u);
        setVerificando(false);
        if (esDirectorOAdministrador(u)) cargar();
      })
      .catch(() => {
        if (vigente) setVerificando(false);
      });

    return () => {
      vigente = false;
    };
  }, [cargar]);

  const cambiarEstado = async (pedido, estado) => {
    setError("");
    const supabase = createClient();
    const { error: errorActualizar } = await supabase.from("tienda_pedidos").update({ estado }).eq("id", pedido.id);
    if (errorActualizar) setError("No se pudo cambiar el estado del pedido.");
    await cargar();
  };

  const verLogo = async (ruta) => {
    setError("");
    const supabase = createClient();
    const { data, error: errorFirma } = await supabase.storage.from("tienda-logos").createSignedUrl(ruta, 600);
    if (errorFirma || !data?.signedUrl) {
      setError("No se pudo abrir el logo.");
      return;
    }
    setLogos((actuales) => ({ ...actuales, [ruta]: data.signedUrl }));
  };

  if (verificando) {
    return <p className="py-24 text-center text-stone-500">Verificando permisos...</p>;
  }

  if (!esDirectorOAdministrador(usuario)) {
    return (
      <main className="mx-auto max-w-xl px-6 py-20 text-center">
        <h1 className="font-montserrat text-2xl font-bold">Solo para administradores</h1>
        <p className="mt-2 text-stone-600">No tienes permisos para ver los pedidos de la tienda.</p>
        <Link href="/tienda" className="mt-6 inline-block rounded-xl bg-[#CE1126] px-5 py-2 font-semibold font-montserrat text-white">
          Volver a la tienda
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-5xl px-4 sm:px-6 py-8">
      <h1 className="mb-6 font-montserrat text-3xl font-extrabold">Pedidos de la tienda</h1>

      {error && <p role="alert" className="mb-4 text-sm text-[#CE1126]">{error}</p>}

      {cargando ? (
        <p className="py-16 text-center text-stone-500">Cargando pedidos...</p>
      ) : pedidos.length === 0 ? (
        <p className="py-16 text-center text-stone-500">Todavía no hay pedidos.</p>
      ) : (
        <div className="space-y-4">
          {pedidos.map((pedido) => (
            <article key={pedido.id} className="rounded-2xl border border-stone-200 bg-white p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-montserrat font-bold">Pedido #{pedido.numero}</h2>
                  <p className="text-xs text-stone-500">{new Date(pedido.creado_en).toLocaleString("es-CO")}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-montserrat text-lg font-extrabold text-[#CE1126]">{formatearPrecio(pedido.total)}</span>
                  <select
                    value={pedido.estado}
                    onChange={(e) => cambiarEstado(pedido, e.target.value)}
                    aria-label={`Estado del pedido ${pedido.numero}`}
                    className="rounded-lg border border-stone-300 bg-white px-2 py-1.5 text-sm font-semibold"
                  >
                    {ESTADOS_PEDIDO.map((estado) => (
                      <option key={estado} value={estado}>{estado}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="text-sm text-stone-700 space-y-0.5">
                <p><strong>{pedido.comprador_nombre}</strong> · {pedido.comprador_correo} · {pedido.comprador_telefono}</p>
                <p>Entrega: {pedido.direccion_entrega}</p>
                {pedido.notas && <p>Notas: {pedido.notas}</p>}
              </div>

              <ul className="divide-y divide-stone-100 rounded-xl border border-stone-200 text-sm">
                {(pedido.items ?? []).map((item) => (
                  <li key={item.id} className="px-3 py-2 space-y-1">
                    <div className="flex justify-between gap-3">
                      <span className="font-semibold">{item.cantidad} × {item.producto_nombre}</span>
                      <span>{formatearPrecio(item.precio_unitario * item.cantidad)}</span>
                    </div>
                    <p className="text-stone-600">
                      {[item.color_nombre && `Color: ${item.color_nombre}`, item.talla && `Talla: ${item.talla}`, item.carrera && `Carrera: ${item.carrera}`]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                    {item.logo_ruta && (
                      <div>
                        {logos[item.logo_ruta] ? (
                          <a href={logos[item.logo_ruta]} target="_blank" rel="noopener noreferrer" className="inline-block">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={logos[item.logo_ruta]} alt="Logo elegido por el comprador" className="h-20 w-20 rounded-lg border border-stone-200 object-contain bg-white" />
                          </a>
                        ) : (
                          <button type="button" onClick={() => verLogo(item.logo_ruta)} className="font-semibold text-[#CE1126] hover:underline">
                            Ver logo elegido por el comprador
                          </button>
                        )}
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}