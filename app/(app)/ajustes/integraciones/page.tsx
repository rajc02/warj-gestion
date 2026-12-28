import type { Metadata } from "next";
import { io } from "next/cache";
import { Suspense } from "react";
import { ChipEstado } from "@/components/ui/chip-estado";
import { AjustarContador } from "./ajustar-contador";
import { Tarjeta } from "@/components/ui/tarjeta";
import { contarConsultasDelMes, estadoDelToken } from "@/lib/apisperu/estado";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { exigirSesion } from "@/lib/sesion";

export const metadata: Metadata = { title: "APIsPERU · Ajustes" };

export default function Pagina() {
  return (
    <Suspense fallback={<Tarjeta className="h-48" />}>
      <Contenido />
    </Suspense>
  );
}

async function Contenido() {
  await io();
  const token = estadoDelToken(env.APISPERU_TOKEN);
  const usuario = await exigirSesion();
  const consultas = await contarConsultasDelMes(db, new Date());

  return (
    <Tarjeta className="max-w-2xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold">Consulta de RUC y DNI</h2>
        {/* El token nunca sale completo del servidor: solo cómo termina. */}
        <ChipEstado tono={token.configurado ? "exito" : "aviso"}>
          {token.configurado ? "Configurado ✓" : "No configurado"}
        </ChipEstado>
      </div>

      {token.configurado ? (
        <p className="mt-3 text-sm text-texto-suave">
          Token de APIsPERU{token.finales ? <> terminado en <span className="font-semibold text-texto">{token.finales}</span></> : null}.
        </p>
      ) : (
        <p className="mt-3 text-sm text-texto-suave">
          Se configura en las variables de Railway, con el nombre APISPERU_TOKEN.
        </p>
      )}

      <p className="mt-5 text-sm text-texto-suave">Consultas de este mes</p>
      <p className="mt-0.5 text-2xl font-bold">
        {consultas.usadas.toLocaleString("en-US")} de {consultas.limite.toLocaleString("en-US")}{" "}
        <span className="ml-1 text-sm font-medium text-texto-suave">consultas en {consultas.mes}</span>
      </p>
      {consultas.ajustadoEn ? (
        <p className="mt-1 text-[13px] text-texto-suave">
          Ajustado a mano el {consultas.ajustadoEn.toLocaleDateString("es-PE", { day: "numeric", month: "long", timeZone: "America/Lima" })}; las consultas nuevas se suman.
        </p>
      ) : null}
      {usuario.rol === "admin" ? (
        <div className="mt-4">
          <AjustarContador usadas={consultas.usadas} mes={consultas.mes} />
        </div>
      ) : null}
    </Tarjeta>
  );
}
