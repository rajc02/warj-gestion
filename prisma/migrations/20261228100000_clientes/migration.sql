-- CreateEnum
CREATE TYPE "TipoDocumento" AS ENUM ('ruc', 'dni');

-- CreateEnum
CREATE TYPE "TipoDireccion" AS ENUM ('fiscal', 'obra', 'otra');

-- CreateTable
CREATE TABLE "cliente" (
    "id" SERIAL NOT NULL,
    "tipo_doc" "TipoDocumento" NOT NULL,
    "numero_doc" VARCHAR(11) NOT NULL,
    "nombre" TEXT NOT NULL,
    "contacto" TEXT NOT NULL DEFAULT '',
    "telefono" TEXT NOT NULL DEFAULT '',
    "email" TEXT NOT NULL DEFAULT '',
    "agente_retencion" BOOLEAN NOT NULL DEFAULT false,
    "estado_sunat" TEXT NOT NULL DEFAULT '',
    "condicion_sunat" TEXT NOT NULL DEFAULT '',
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "cliente_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "direccion_cliente" (
    "id" SERIAL NOT NULL,
    "cliente_id" INTEGER NOT NULL,
    "direccion" TEXT NOT NULL,
    "tipo" "TipoDireccion" NOT NULL,
    "principal" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "direccion_cliente_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "cliente_numero_doc_key" ON "cliente"("numero_doc");

-- CreateIndex
CREATE INDEX "direccion_cliente_cliente_id_idx" ON "direccion_cliente"("cliente_id");

-- AddForeignKey
ALTER TABLE "direccion_cliente" ADD CONSTRAINT "direccion_cliente_cliente_id_fkey" FOREIGN KEY ("cliente_id") REFERENCES "cliente"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Reglas que Prisma no expresa: la base las exige aunque falle la aplicación.
-- RUC de 11 dígitos o DNI de 8; el estado de SUNAT solo existe en RUC.
ALTER TABLE "cliente" ADD CONSTRAINT "cliente_documento_chk" CHECK (
  ("tipo_doc" = 'ruc' AND "numero_doc" ~ '^[0-9]{11}$') OR
  ("tipo_doc" = 'dni' AND "numero_doc" ~ '^[0-9]{8}$')
);
ALTER TABLE "cliente" ADD CONSTRAINT "cliente_sunat_solo_ruc_chk" CHECK (
  "tipo_doc" = 'ruc' OR ("estado_sunat" = '' AND "condicion_sunat" = '')
);
ALTER TABLE "cliente" ADD CONSTRAINT "cliente_nombre_chk" CHECK (btrim("nombre") <> '');
ALTER TABLE "direccion_cliente" ADD CONSTRAINT "direccion_cliente_direccion_chk" CHECK (btrim("direccion") <> '');

-- Un cliente tiene como máximo una dirección principal y una fiscal.
CREATE UNIQUE INDEX "direccion_cliente_una_principal" ON "direccion_cliente"("cliente_id") WHERE "principal";
CREATE UNIQUE INDEX "direccion_cliente_una_fiscal" ON "direccion_cliente"("cliente_id") WHERE "tipo" = 'fiscal';
