"use client";

import { startTransition, useActionState, useEffect, useState, type FormEvent } from "react";
import { AvisoForm } from "@/components/ui/aviso-form";
import { Boton } from "@/components/ui/boton";
import { Campo } from "@/components/ui/campo";
import { ConfirmarCambios } from "@/components/ui/confirmar-cambios";
import { Interruptor } from "@/components/ui/interruptor";
import { Selector } from "@/components/ui/selector";
import type { Cambio } from "@/lib/cambios";
import type { EstadoForm } from "@/lib/comun/formulario";
import { cambiosDeDireccion } from "@/lib/clientes/clientes-cambios";
import { guardarDireccion } from "./acciones";
import type { DireccionFila } from "./tipos";

const texto = (f: FormData, campo: string) => String(f.get(campo) ?? "");

export function FormularioDireccion({
  clienteId,
  tipoDoc,
  direccion,
  direcciones,
  onGuardada,
  onSinCambios,
  onCancelar,
}: {
  clienteId: number;
  tipoDoc: "ruc" | "dni";
  // Con valor se edita; sin él se agrega.
  direccion: DireccionFila | null;
  direcciones: DireccionFila[];
  onGuardada: (mensaje: string) => void;
  onSinCambios: () => void;
  onCancelar: () => void;
}) {
  const [estado, accion, pendiente] = useActionState<EstadoForm, FormData>(guardarDireccion, {});
  const [porConfirmar, setPorConfirmar] = useState<{ cambios: Cambio[]; datos: FormData } | null>(null);
  const e = estado.errores ?? {};
  const editando = direccion !== null;

  const esPrimera = !editando && direcciones.length === 0;
  const esLaPrincipal = editando && direccion.principal;
  // Con una sola principal posible, ese interruptor solo existe cuando hay otra para cambiar.
  const forzada = esPrimera || esLaPrincipal;
  const [principal, setPrincipal] = useState(forzada);

  const hayOtraFiscal = direcciones.some((d) => d.tipo === "fiscal" && d.id !== direccion?.id);
  const opcionesTipo = [
    ...(tipoDoc === "ruc" && !hayOtraFiscal ? [{ valor: "fiscal", etiqueta: "Fiscal" }] : []),
    { valor: "obra", etiqueta: "Obra" },
    { valor: "otra", etiqueta: "Otra" },
  ];
  const valorTipo = estado.valores?.tipo ?? direccion?.tipo ?? (tipoDoc === "ruc" && !hayOtraFiscal && direcciones.length === 0 ? "fiscal" : "obra");

  useEffect(() => {
    if (estado.ok) onGuardada(estado.ok);
  }, [estado, onGuardada]);

  function alEnviar(evento: FormEvent<HTMLFormElement>) {
    if (!direccion) return;
    const datos = new FormData(evento.currentTarget);
    const cambios = cambiosDeDireccion(
      { direccion: direccion.direccion, tipo: direccion.tipo, principal: direccion.principal },
      { direccion: texto(datos, "direccion"), tipo: texto(datos, "tipo"), principal: texto(datos, "principal") === "true" },
    );
    if (cambios === null) return;
    evento.preventDefault();
    if (cambios.length === 0) onSinCambios();
    else setPorConfirmar({ cambios, datos });
  }

  return (
    <>
      <form action={accion} onSubmit={alEnviar} className="flex flex-col gap-4" noValidate>
        <input type="hidden" name="clienteId" value={clienteId} />
        {direccion ? <input type="hidden" name="id" value={direccion.id} /> : null}
        <input type="hidden" name="principal" value={principal ? "true" : "false"} />
        <AvisoForm ok={estado.ok} error={estado.error} />
        <Campo
          etiqueta="Dirección"
          name="direccion"
          defaultValue={estado.valores?.direccion ?? direccion?.direccion ?? ""}
          error={e.direccion}
          placeholder="Ej.: Jr. Las Gardenias 330 - Ate - Lima"
          autoFocus
          required
        />
        <Selector
          etiqueta="Tipo"
          name="tipo"
          opciones={opcionesTipo}
          defaultValue={valorTipo}
          error={e.tipo}
          ayuda={tipoDoc === "dni" ? "Un cliente con DNI no tiene dirección fiscal." : undefined}
        />
        {forzada ? (
          <p className="rounded-xl bg-fondo px-3.5 py-2.5 text-[13px] text-texto-suave">
            {esPrimera ? "Será la dirección principal, por ser la primera." : "Es la dirección principal. Para cambiarla, marca otra como principal."}
          </p>
        ) : (
          <div>
            <Interruptor etiqueta="Usar como dirección principal" activado={principal} onCambio={setPrincipal} />
            {e.principal ? <p className="mt-1.5 text-[13px] font-medium text-error">{e.principal}</p> : null}
          </div>
        )}
        {e.principal && forzada ? <p className="text-[13px] font-medium text-error">{e.principal}</p> : null}
        <div className="flex flex-wrap items-center justify-end gap-3">
          <Boton variante="secundario" onClick={onCancelar} disabled={pendiente}>
            Cancelar
          </Boton>
          <Boton type="submit" disabled={pendiente}>
            {pendiente ? "Guardando…" : "Guardar"}
          </Boton>
        </div>
      </form>

      <ConfirmarCambios
        abierto={porConfirmar !== null}
        cambios={porConfirmar?.cambios ?? []}
        pendiente={pendiente}
        onVolver={() => setPorConfirmar(null)}
        onConfirmar={() => {
          const datos = porConfirmar?.datos;
          setPorConfirmar(null);
          if (datos) startTransition(() => accion(datos));
        }}
      />
    </>
  );
}
