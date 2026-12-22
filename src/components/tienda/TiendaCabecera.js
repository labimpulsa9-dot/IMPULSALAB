"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@lib/client";
import { esDirectorOAdministrador } from "@/lib/roles";
import { conRolVerificado } from "@/lib/seguridad/usuario";
import { useCarrito } from "@/lib/tienda/carrito";

export default function TiendaCabecera() {
  const { cantidadTotal } = useCarrito();
  const [usuario, setUsuario] = useState(null);

  useEffect(() => {
    let vigente = true;
    const supabase = createClient();

    supabase.auth
      .getUser()
      .then(({ data }) => conRolVerificado(supabase, data?.user ?? null))
      .then((u) => {
        if (vigente) setUsuario(u);
      })
      .catch(() => {});

    return () => {
      vigente = false;
    };
  }, []);

  return (
    <header className="bg-white border-b border-stone-200 px-4 sm:px-6 py-4 flex items-center justify-between gap-3">
      <div className="flex items-center gap-4">
        <Link href="/" className="font-montserrat font-bold text-[#020201] hover:text-[#CE1126] transition-colors">
          ← IMPULSA LAB
        </Link>
        <Link href="/tienda" className="hidden sm:inline font-montserrat font-semibold text-sm text-stone-600 hover:text-[#CE1126]">
          Tienda
        </Link>
      </div>

      <div className="flex items-center gap-2">
        {esDirectorOAdministrador(usuario) && (
          <Link
            href="/tienda/pedidos"
            className="rounded-xl border border-stone-300 px-3 py-2 text-sm font-semibold font-montserrat text-[#020201] hover:bg-stone-100 transition"
          >
            Pedidos
          </Link>
        )}
        <Link
          href="/tienda/carrito"
          className="relative rounded-xl bg-[#020201] px-4 py-2 text-sm font-semibold font-montserrat text-white hover:bg-[#020201]/85 transition"
          aria-label={`Carrito, ${cantidadTotal} productos`}
        >
          🛒 Carrito
          {cantidadTotal > 0 && (
            <span className="ml-2 inline-flex min-w-5 items-center justify-center rounded-full bg-[#FCC21B] px-1.5 text-xs font-bold text-[#020201]">
              {cantidadTotal}
            </span>
          )}
        </Link>
      </div>
    </header>
  );
}