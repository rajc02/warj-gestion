// Página provisional de la Etapa 0: solo confirma que fuente y colores cargan.
const colores = [
  ["primario", "bg-primario"],
  ["primario suave", "bg-primario-suave"],
  ["acento", "bg-acento"],
  ["éxito", "bg-exito"],
  ["aviso", "bg-aviso"],
  ["aviso fondo", "bg-aviso-fondo"],
  ["error", "bg-error"],
  ["error fondo", "bg-error-fondo"],
] as const;

export default function Home() {
  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <section className="w-full max-w-lg rounded-2xl border border-borde bg-tarjeta p-8">
        <div className="mb-4 h-1.5 w-12 rounded-full bg-acento" />
        <h1 className="text-2xl font-bold">WARJ Gestión</h1>
        <p className="mt-1 text-texto-suave">
          Etapa 0: el proyecto está corriendo.
        </p>
        <ul className="mt-6 grid grid-cols-4 gap-3 text-xs text-texto-suave">
          {colores.map(([nombre, clase]) => (
            <li key={nombre} className="flex flex-col gap-1">
              <span className={`h-8 rounded-lg border border-borde ${clase}`} />
              {nombre}
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
