-- CreateEnum
CREATE TYPE "Rol" AS ENUM ('admin', 'lectura');

-- CreateEnum
CREATE TYPE "TipoCuenta" AS ENUM ('banco', 'caja');

-- CreateEnum
CREATE TYPE "TipoCategoria" AS ENUM ('gasto', 'ingreso');

-- CreateEnum
CREATE TYPE "TipoImagen" AS ENUM ('logo', 'firma');

-- CreateTable
CREATE TABLE "usuario" (
    "id" SERIAL NOT NULL,
    "ruc_login" VARCHAR(11) NOT NULL,
    "hash_contrasena" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "rol" "Rol" NOT NULL DEFAULT 'admin',
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "ultimo_acceso" TIMESTAMP(3),
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "usuario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sesion" (
    "id" SERIAL NOT NULL,
    "usuario_id" INTEGER NOT NULL,
    "token_hash" TEXT NOT NULL,
    "recordar" BOOLEAN NOT NULL DEFAULT false,
    "expira_en" TIMESTAMP(3) NOT NULL,
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sesion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "intento_acceso" (
    "id" SERIAL NOT NULL,
    "ruc" VARCHAR(11) NOT NULL,
    "exitoso" BOOLEAN NOT NULL,
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "intento_acceso_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "empresa" (
    "id" SERIAL NOT NULL,
    "ruc" VARCHAR(11) NOT NULL,
    "razon_social" TEXT NOT NULL,
    "direccion" TEXT NOT NULL DEFAULT '',
    "telefono" TEXT NOT NULL DEFAULT '',
    "cuentas_texto_pdf" TEXT NOT NULL DEFAULT '',
    "cotizacion_numero_inicial" INTEGER NOT NULL DEFAULT 1,
    "cotizacion_validez_dias" INTEGER,
    "cotizacion_condiciones" TEXT NOT NULL DEFAULT '',

    CONSTRAINT "empresa_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "empresa_imagen" (
    "id" SERIAL NOT NULL,
    "tipo" "TipoImagen" NOT NULL,
    "mime" TEXT NOT NULL,
    "contenido" BYTEA NOT NULL,
    "actualizado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "empresa_imagen_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cuenta" (
    "id" SERIAL NOT NULL,
    "nombre" TEXT NOT NULL,
    "tipo" "TipoCuenta" NOT NULL,
    "saldo_inicial" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "fecha_saldo_inicial" DATE NOT NULL,
    "activa" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "cuenta_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "categoria" (
    "id" SERIAL NOT NULL,
    "nombre" TEXT NOT NULL,
    "tipo" "TipoCategoria" NOT NULL,
    "activa" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "categoria_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "producto" (
    "id" SERIAL NOT NULL,
    "descripcion" TEXT NOT NULL,
    "unidad" TEXT NOT NULL,
    "precio_base" DECIMAL(12,2) NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "producto_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "gasto_fijo" (
    "id" SERIAL NOT NULL,
    "detalle" TEXT NOT NULL,
    "categoria_id" INTEGER NOT NULL,
    "monto" DECIMAL(12,2) NOT NULL,
    "dia" SMALLINT NOT NULL,
    "cuenta_id" INTEGER NOT NULL,
    "con_igv" BOOLEAN NOT NULL DEFAULT false,
    "activo" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "gasto_fijo_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "usuario_ruc_login_key" ON "usuario"("ruc_login");

-- CreateIndex
CREATE UNIQUE INDEX "sesion_token_hash_key" ON "sesion"("token_hash");

-- CreateIndex
CREATE INDEX "sesion_usuario_id_idx" ON "sesion"("usuario_id");

-- CreateIndex
CREATE INDEX "sesion_expira_en_idx" ON "sesion"("expira_en");

-- CreateIndex
CREATE INDEX "intento_acceso_ruc_creado_en_idx" ON "intento_acceso"("ruc", "creado_en");

-- CreateIndex
CREATE UNIQUE INDEX "empresa_imagen_tipo_key" ON "empresa_imagen"("tipo");

-- CreateIndex
CREATE UNIQUE INDEX "cuenta_nombre_key" ON "cuenta"("nombre");

-- CreateIndex
CREATE UNIQUE INDEX "categoria_nombre_tipo_key" ON "categoria"("nombre", "tipo");

-- AddForeignKey
ALTER TABLE "sesion" ADD CONSTRAINT "sesion_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "gasto_fijo" ADD CONSTRAINT "gasto_fijo_categoria_id_fkey" FOREIGN KEY ("categoria_id") REFERENCES "categoria"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "gasto_fijo" ADD CONSTRAINT "gasto_fijo_cuenta_id_fkey" FOREIGN KEY ("cuenta_id") REFERENCES "cuenta"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Restricciones que Prisma no expresa en el esquema.
ALTER TABLE "usuario" ADD CONSTRAINT "usuario_ruc_login_formato" CHECK ("ruc_login" ~ '^[0-9]{11}$');
ALTER TABLE "empresa" ADD CONSTRAINT "empresa_ruc_formato" CHECK ("ruc" ~ '^[0-9]{11}$');
ALTER TABLE "empresa" ADD CONSTRAINT "empresa_numero_inicial_positivo" CHECK ("cotizacion_numero_inicial" >= 1);
ALTER TABLE "empresa" ADD CONSTRAINT "empresa_validez_positiva" CHECK ("cotizacion_validez_dias" IS NULL OR "cotizacion_validez_dias" >= 1);
ALTER TABLE "producto" ADD CONSTRAINT "producto_precio_no_negativo" CHECK ("precio_base" >= 0);
ALTER TABLE "gasto_fijo" ADD CONSTRAINT "gasto_fijo_dia_valido" CHECK ("dia" BETWEEN 1 AND 31);
ALTER TABLE "gasto_fijo" ADD CONSTRAINT "gasto_fijo_monto_positivo" CHECK ("monto" > 0);
-- Solo puede existir una fila de empresa.
CREATE UNIQUE INDEX "empresa_fila_unica" ON "empresa" ((true));
