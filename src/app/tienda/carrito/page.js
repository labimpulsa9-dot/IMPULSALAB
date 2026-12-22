"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@lib/client";
import { nombreAleatorio, validarImagen } from "@/lib/seguridad/archivos";
import { cambiarCantidad, quitarDelCarrito, vaciarCarrito, useCarrito } from "@/lib/tienda/carrito";
import { CANTIDAD_MAXIMA, formatearPrecio, mensajeErrorPedido } from "@/lib/tienda/formato";

const INPUT = "w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm";
const CAMPOS = [
  ["nombre", "Nombre completo", "text"],
  ["correo", "Correo", "email"],
  ["telefono", "Teléfono", "tel"],
  ["direccion", "Dirección de entrega", "text"],
];

export default function CarritoPage() {
  const { items, total } = useCarrito();
  const [logos, setLogos] = useState({});
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");
  const [numero, setNumero] = useState(null);

  const comprar = async (e) => {
    e.preventDefault();
    const comprador = Object.fromEntries(new FormData(e.currentTarget));
    setError("");
    setEnviando(true);
    const supabase = createClient();

    const pedido = [];
    for (const i of items) {
      let logo = null;
      const archivo = logos[i.clave];
      if (archivo) {
        const v = await validarImagen(archivo);
        logo = v.error ? null : nombreAleatorio(v.extension);
        const fallo = v.error || (await supabase.storage.from("tienda-logos")
          .upload(logo, archivo, { contentType: v.tipo })).error;
        if (fallo) {
          setError(v.error || "No se pudo subir el logo.");
          setEnviando(false);
          return;
        }
      }
      pedido.push({
        producto_id: i.productoId, color_id: i.colorId, talla: i.talla,
        carrera: i.carrera, cantidad: i.cantidad, logo_ruta: logo,
      });
    }

    const { data, error: fallo } = await supabase.rpc("tienda_crear_pedido", {
      p_comprador: comprador, p_items: pedido,
    });
    setEnviando(false);
    if (fallo) return setError(mensajeErrorPedido(fallo));
    setNumero(data?.[0]?.out_numero);
    vaciarCarrito();
  };

  if (numero || items.length === 0) {
    return (
      <main className="mx-auto max-w-xl px-6 py-20 text-center">
        <h1 className="font-montserrat text-2xl font-bold">
          {numero ? `Pedido #${numero} recibido` : "Tu carrito está vacío"}
        </h1>
        {numero && <p className="mt-2 text-stone-600">Te contactaremos para coordinar el pago y la entrega.</p>}
        <Link href="/tienda" className="mt-6 inline-block font-semibold text-[#CE1126] underline">Volver a la tienda</Link>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8 space-y-6">
      <h1 className="font-montserrat text-3xl font-extrabold">Tu carrito</h1>

      <ul className="space-y-3">
        {items.map((i) => (
          <li key={i.clave} className="rounded-2xl border border-stone-200 bg-white p-4 space-y-2">
            <p className="font-bold">{i.nombre} · {formatearPrecio(i.precio * i.cantidad)}</p>
            <p className="text-sm text-stone-600">{[i.colorNombre, i.talla, i.carrera].filter(Boolean).join(" · ")}</p>
            <div className="flex items-center gap-3">
              <input type="number" min={1} max={CANTIDAD_MAXIMA} value={i.cantidad} aria-label="Cantidad"
                onChange={(e) => cambiarCantidad(i.clave, Math.floor(Number(e.target.value)) || 1)} className={`${INPUT} max-w-24`} />
              <button type="button" onClick={() => quitarDelCarrito(i.clave)} className="text-sm font-semibold text-[#CE1126]">Quitar</button>
            </div>
            {i.permiteLogo && (
              <label className="block text-sm">Tu logo (opcional)
                <input type="file" accept="image/jpeg,image/png,image/webp" className="block"
                  onChange={(e) => setLogos((a) => ({ ...a, [i.clave]: e.target.files?.[0] }))} />
              </label>
            )}
          </li>
        ))}
      </ul>

      <p className="text-right text-xl font-extrabold">Total: {formatearPrecio(total)}</p>

      <form onSubmit={comprar} className="space-y-3">
        {CAMPOS.map(([name, texto, type]) => (
          <label key={name} className="block text-sm">{texto}
            <input name={name} type={type} required className={INPUT} />
          </label>
        ))}
        <label className="block text-sm">Notas (opcional)
          <textarea name="notas" maxLength={1000} className={INPUT} />
        </label>
        {error && <p role="alert" className="text-sm text-[#CE1126]">{error}</p>}
        <button disabled={enviando} className="w-full rounded-xl bg-[#CE1126] py-3 font-bold text-white disabled:opacity-60">
          {enviando ? "Enviando..." : "Hacer pedido"}
        </button>
      </form>
    </main>
  );
}