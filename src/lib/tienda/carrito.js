"use client";

import { useSyncExternalStore } from "react";
import { CANTIDAD_MAXIMA } from "@/lib/tienda/formato";

// Carrito guardado en el navegador (localStorage).
const CLAVE = "impulsa-carrito";
const VACIO = [];
let items = null;
const oyentes = new Set();

function leer() {
  if (items === null) {
    try {
      const guardado = JSON.parse(localStorage.getItem(CLAVE));
      items = Array.isArray(guardado) ? guardado : VACIO;
    } catch {
      items = VACIO;
    }
  }
  return items;
}

function guardar(nuevos) {
  items = nuevos;
  try {
    localStorage.setItem(CLAVE, JSON.stringify(nuevos));
  } catch {
    // Sin almacenamiento: el carrito dura hasta recargar la página.
  }
  oyentes.forEach((avisar) => avisar());
}

function suscribir(avisar) {
  oyentes.add(avisar);
  const alCambiar = (e) => {
    if (e.key !== CLAVE) return;
    items = null;
    avisar();
  };
  window.addEventListener("storage", alCambiar);
  return () => {
    oyentes.delete(avisar);
    window.removeEventListener("storage", alCambiar);
  };
}

const limitar = (n) => Math.max(1, Math.min(CANTIDAD_MAXIMA, n));

export function agregarAlCarrito(item) {
  const clave = [item.productoId, item.colorId, item.talla, item.carrera].join("|");
  const actuales = leer();
  const existe = actuales.some((i) => i.clave === clave);
  guardar(
    existe
      ? actuales.map((i) => (i.clave === clave ? { ...i, cantidad: limitar(i.cantidad + item.cantidad) } : i))
      : [...actuales, { ...item, clave, cantidad: limitar(item.cantidad) }]
  );
}

export function cambiarCantidad(clave, cantidad) {
  guardar(leer().map((i) => (i.clave === clave ? { ...i, cantidad: limitar(cantidad) } : i)));
}

export function quitarDelCarrito(clave) {
  guardar(leer().filter((i) => i.clave !== clave));
}

export function vaciarCarrito() {
  guardar(VACIO);
}

export function useCarrito() {
  const lista = useSyncExternalStore(suscribir, leer, () => VACIO);
  return {
    items: lista,
    total: lista.reduce((s, i) => s + Number(i.precio) * i.cantidad, 0),
    cantidadTotal: lista.reduce((s, i) => s + i.cantidad, 0),
  };
}