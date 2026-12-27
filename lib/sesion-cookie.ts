const esProduccion = process.env.NODE_ENV === "production";

// El prefijo __Host- obliga al navegador a aceptar la cookie solo por HTTPS,
// sin dominio y en toda la ruta. En local (http) no se puede usar.
export const NOMBRE_COOKIE = esProduccion ? "__Host-warj_sesion" : "warj_sesion";
export const COOKIE_SEGURA = esProduccion;
