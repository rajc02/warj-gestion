// Mensaje de resultado de un formulario: éxito (se anuncia sin interrumpir) o error.
export function AvisoForm({ ok, error }: { ok?: string; error?: string }) {
  if (error) {
    return (
      <p role="alert" className="rounded-xl bg-error-fondo px-3.5 py-3 text-sm font-medium text-error">
        {error}
      </p>
    );
  }
  if (ok) {
    return (
      <p role="status" className="rounded-xl bg-exito/10 px-3.5 py-3 text-sm font-medium text-exito">
        {ok}
      </p>
    );
  }
  return null;
}
