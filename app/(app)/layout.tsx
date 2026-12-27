import { Suspense, type ReactNode } from "react";
import { AvisosProvider } from "@/components/ui/aviso";
import { MenuLateral } from "@/components/ui/menu-lateral";
import { PieUsuario, PieUsuarioCargando } from "./pie-usuario";

// El layout solo arma la estructura. La sesión se verifica en el pie y en cada
// página que lea datos: un layout no se vuelve a ejecutar al navegar.
export default function LayoutApp({ children }: { children: ReactNode }) {
  return (
    <AvisosProvider>
    <div className="flex min-h-screen flex-1 flex-col md:flex-row">
      <MenuLateral
        pie={
          <Suspense fallback={<PieUsuarioCargando />}>
            <PieUsuario />
          </Suspense>
        }
      />
      <main className="min-w-0 flex-1 px-4 py-6 md:px-9 md:py-7">
        <div className="mx-auto flex max-w-[1400px] flex-col gap-6">{children}</div>
      </main>
    </div>
    </AvisosProvider>
  );
}
