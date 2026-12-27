-- Valores por defecto de la cotización: entrega y forma de pago nuevas, y
-- "condiciones" pasa a llamarse "observaciones" (conserva lo que tenía).
ALTER TABLE "empresa" RENAME COLUMN "cotizacion_condiciones" TO "cotizacion_observaciones";
ALTER TABLE "empresa" ADD COLUMN "cotizacion_entrega" TEXT NOT NULL DEFAULT '';
ALTER TABLE "empresa" ADD COLUMN "cotizacion_forma_pago" TEXT NOT NULL DEFAULT '';

-- Contador de consultas a APIsPERU.
CREATE TABLE "consulta_apisperu" (
    "id" SERIAL NOT NULL,
    "tipo" VARCHAR(3) NOT NULL,
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "consulta_apisperu_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "consulta_apisperu_creado_en_idx" ON "consulta_apisperu"("creado_en");
