// Constantes y utilidades compartidas de la tienda.

export const TIPOS = { SACO: "SACO", EMPRENDEDOR: "EMPRENDEDOR" };
export const TALLAS_DISPONIBLES = ["XS", "S", "M", "L", "XL", "XXL"];
export const TALLAS_POR_DEFECTO = ["S", "M", "L", "XL"];
export const ESTADOS_PEDIDO = ["NUEVO", "CONTACTADO", "PAGADO", "ENTREGADO", "CANCELADO"];
export const CANTIDAD_MAXIMA = 20;

const formateador = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  maximumFractionDigits: 0,
});

export function formatearPrecio(valor) {
  const n = Number(valor);
  return formateador.format(Number.isFinite(n) ? n : 0);
}

export function ordenarColores(colores) {
  return [...(colores ?? [])].sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0));
}

/** Imagen para la tarjeta: la portada del producto o la del primer color que tenga imagen. */
export function imagenPrincipal(producto) {
  if (producto?.imagen_url) return producto.imagen_url;
  return ordenarColores(producto?.colores).find((c) => c.imagen_url)?.imagen_url ?? null;
}

/** Traduce los errores de la función tienda_crear_pedido a mensajes para el comprador. */
export function mensajeErrorPedido(error) {
  const texto = String(error?.message ?? "");
  const mensajes = {
    comprador_invalido: "Revisa tus datos: nombre, correo, teléfono y dirección son obligatorios.",
    carrito_invalido: "Tu carrito no es válido. Actualiza la página e inténtalo de nuevo.",
    producto_no_disponible: "Uno de los productos ya no está disponible. Quítalo del carrito e inténtalo de nuevo.",
    color_invalido: "Uno de los colores elegidos ya no está disponible. Quita ese producto y vuelve a agregarlo.",
    talla_invalida: "Una de las tallas elegidas ya no está disponible. Quita ese producto y vuelve a agregarlo.",
    carrera_invalida: "Una de las carreras elegidas ya no está disponible. Quita ese producto y vuelve a agregarlo.",
    cantidad_invalida: "Una de las cantidades no es válida (máximo 20 por producto).",
    logo_invalido: "No se pudo usar el logo subido. Inténtalo de nuevo con otra imagen.",
    total_invalido: "El total del pedido es demasiado alto. Reduce las cantidades.",
  };
  const codigo = Object.keys(mensajes).find((c) => texto.includes(c));
  return codigo ? mensajes[codigo] : "No se pudo crear el pedido. Inténtalo de nuevo en unos minutos.";
}
