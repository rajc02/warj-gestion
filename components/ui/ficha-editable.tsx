"use client";

import { startTransition, useActionState, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import type { EstadoForm } from "@/lib/ajustes/comun";
import { cambiosEntre, type Cambio } from "@/lib/cambios";
import { normalizarSaltos } from "@/lib/texto";
import { useAviso } from "./aviso";
import { Boton } from "./boton";
import { AreaTexto, Campo } from "./campo";
import { ConfirmarCambios } from "./confirmar-cambios";
import { AvisoSalida, useProtegerSalida } from "./proteger-salida";

export type CampoFicha = {
  nombre: string;
  etiqueta: string;
  tipo?: "texto" | "area";
  ancho?: "mitad" | "completo";
  ayuda?: string;
  inputMode?: "numeric" | "decimal" | "text";
  placeholder?: string;
  filas?: number;
  // Cómo se muestra el valor guardado (por defecto, tal cual).
  formato?: (valor: string) => string;
  // Qué se lee cuando el campo está vacío (por defecto, "Sin completar").
  vacio?: string;
};

type Valores = Record<string, string>;

type Props = {
  campos: readonly CampoFicha[];
  valores: Valores;
  accion: (previo: EstadoForm, datos: FormData) => Promise<EstadoForm>;
  soloLectura: boolean;
  // Devuelve los valores ya normalizados, o null si algo no es válido. Con null
  // no se pide confirmación: se envía igual y el servidor explica cada error.
  normalizar?: (valores: Valores) => Valores | null;
  // Texto o vista previa debajo de los campos. En edición se recalcula con lo que
  // vas escribiendo.
  resumen?: (valores: Valores) => ReactNode;
};

const recortar = (v: Valores): Valores => Object.fromEntries(Object.entries(v).map(([k, x]) => [k, normalizarSaltos(x).trim()]));

function leer(datos: FormData, campos: readonly CampoFicha[]): Valores {
  return Object.fromEntries(campos.map((c) => [c.nombre, String(datos.get(c.nombre) ?? "")]));
}

// Pantalla de un solo registro (Empresa, Cotización…): se ve como texto con
// "Editar"; en edición hay Cancelar y Guardar cambios, y guardar muestra antes →
// después. Cancelar descarta, y salir con cambios sin guardar avisa.
export function FichaEditable(props: Props) {
  const [editando, setEditando] = useState(false);
  const [sesion, setSesion] = useState(0);
  const [volvio, setVolvio] = useState(false);

  // Next conserva el estado de las pantallas que dejas atrás (están "ocultas", no
  // destruidas). Al salir se vuelve a modo lectura, para que al regresar no te
  // espere un formulario a medias.
  useEffect(() => () => setEditando(false), []);

  if (!editando) return <Lectura {...props} volvio={volvio} onEditar={() => { setSesion((n) => n + 1); setEditando(true); }} />;
  return (
    <Edicion
      key={sesion}
      {...props}
      onTerminar={() => {
        setEditando(false);
        setVolvio(true);
      }}
    />
  );
}

function Lectura({
  campos,
  valores,
  soloLectura,
  resumen,
  volvio,
  onEditar,
}: Props & { volvio: boolean; onEditar: () => void }) {
  return (
    <div className="flex flex-col gap-4">
      <dl className="grid gap-x-4 gap-y-3.5 md:grid-cols-2">
        {campos.map((c) => {
          const valor = (valores[c.nombre] ?? "").trim();
          return (
            <div key={c.nombre} className={c.ancho === "completo" || c.tipo === "area" ? "md:col-span-2" : ""}>
              <dt className="mb-0.5 text-[13px] font-semibold text-texto-suave">{c.etiqueta}</dt>
              <dd className={`text-sm whitespace-pre-line ${valor ? "" : "text-texto-suave"}`}>
                {valor ? (c.formato ? c.formato(valor) : valor) : (c.vacio ?? "Sin completar")}
              </dd>
            </div>
          );
        })}
      </dl>
      {resumen ? resumen(valores) : null}
      {soloLectura ? null : (
        <div>
          {/* Al volver de editar, el foco regresa al botón para no perder el lugar. */}
          <Boton onClick={onEditar} autoFocus={volvio}>
            Editar
          </Boton>
        </div>
      )}
    </div>
  );
}

function Edicion({
  campos,
  valores,
  accion,
  normalizar,
  resumen,
  onTerminar,
}: Props & { onTerminar: () => void }) {
  const avisar = useAviso();
  const formulario = useRef<HTMLFormElement>(null);
  const [sucio, setSucio] = useState(false);
  // Lo que pasa al responder el servidor se hace aquí, justo después de la
  // llamada, y no en un efecto: así ocurre una sola vez por respuesta.
  const [estado, enviar, pendiente] = useActionState<EstadoForm, FormData>(async (previo, datos) => {
    const r = await accion(previo, datos);
    if (r.ok) {
      setSucio(false);
      avisar(r.ok);
      onTerminar();
    } else if (r.error) {
      avisar(r.error, "error");
    }
    return r;
  }, {});
  const [porConfirmar, setPorConfirmar] = useState<{ cambios: Cambio[]; datos: FormData } | null>(null);
  const [cancelando, setCancelando] = useState(false);
  const salida = useProtegerSalida(sucio && !cancelando);
  const errores = estado.errores ?? {};
  const v = { ...valores, ...estado.valores };
  const [vivo, setVivo] = useState<Valores>(v);

  const alCambiar = () => {
    if (!formulario.current) return;
    const crudo = leer(new FormData(formulario.current), campos);
    setVivo(crudo);
    const actual = recortar(crudo);
    const guardado = recortar(valores);
    setSucio(campos.some((c) => actual[c.nombre] !== (guardado[c.nombre] ?? "")));
  };

  function alEnviar(evento: FormEvent<HTMLFormElement>) {
    const datos = new FormData(evento.currentTarget);
    const normalizados = normalizar ? normalizar(recortar(leer(datos, campos))) : recortar(leer(datos, campos));
    if (!normalizados) return;
    evento.preventDefault();

    const formato = (c: CampoFicha, valor: string) => (valor && c.formato ? c.formato(valor) : valor);
    const guardado = recortar(valores);
    const cambios = cambiosEntre(
      campos.map((c) => ({
        campo: c.etiqueta,
        antes: formato(c, guardado[c.nombre] ?? ""),
        despues: formato(c, normalizados[c.nombre] ?? ""),
      })),
    );
    if (cambios.length === 0) {
      avisar("No hiciste cambios.");
      setSucio(false);
      onTerminar();
    } else {
      setPorConfirmar({ cambios, datos });
    }
  }

  return (
    <>
      <form ref={formulario} action={enviar} onSubmit={alEnviar} onChange={alCambiar} className="flex flex-col gap-3.5" noValidate>
        <div className="grid gap-3.5 md:grid-cols-2">
          {campos.map((c) => {
            const comun = {
              etiqueta: c.etiqueta,
              name: c.nombre,
              defaultValue: v[c.nombre] ?? "",
              error: errores[c.nombre],
              ayuda: c.ayuda,
              placeholder: c.placeholder,
              className: c.ancho === "completo" || c.tipo === "area" ? "md:col-span-2" : "",
            };
            return c.tipo === "area" ? (
              <AreaTexto key={c.nombre} {...comun} rows={c.filas ?? 3} />
            ) : (
              <Campo key={c.nombre} {...comun} inputMode={c.inputMode} />
            );
          })}
        </div>
        {resumen ? resumen(vivo) : null}
        <div className="flex flex-wrap gap-3">
          <Boton
            variante="secundario"
            disabled={pendiente}
            onClick={() => {
              setCancelando(true);
              setSucio(false);
              onTerminar();
            }}
          >
            Cancelar
          </Boton>
          <Boton type="submit" disabled={pendiente}>
            {pendiente ? "Guardando…" : "Guardar cambios"}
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
          if (datos) startTransition(() => enviar(datos));
        }}
      />
      <AvisoSalida abierto={salida.pendiente} onSeguir={salida.seguirEditando} onSalir={salida.salir} />
    </>
  );
}
