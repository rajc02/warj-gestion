import { NextResponse, type NextRequest } from "next/server";
import { NOMBRE_COOKIE } from "@/lib/sesion-cookie";

// Revisión optimista: solo mira si hay cookie de sesión, sin consultar la base.
// La verificación de verdad es exigirSesion() en cada página y acción.
export function proxy(req: NextRequest) {
  if (req.nextUrl.pathname === "/login") return NextResponse.next();
  if (!req.cookies.has(NOMBRE_COOKIE)) {
    return NextResponse.redirect(new URL("/login", req.nextUrl));
  }
  return NextResponse.next();
}

export const config = {
  // /salud queda fuera: el healthcheck no tiene sesión y no debe redirigir.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|salud$).*)"],
};
