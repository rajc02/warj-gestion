-- CreateTable
CREATE TABLE "ajuste_consultas_apisperu" (
    "id" SERIAL NOT NULL,
    "mes" VARCHAR(7) NOT NULL,
    "usadas" INTEGER NOT NULL,
    "ajustado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ajuste_consultas_apisperu_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ajuste_consultas_apisperu_mes_key" ON "ajuste_consultas_apisperu"("mes");

-- El ajuste es un número entero de 0 a 1000 y el mes tiene formato aaaa-mm.
ALTER TABLE "ajuste_consultas_apisperu" ADD CONSTRAINT "ajuste_consultas_usadas_chk" CHECK ("usadas" BETWEEN 0 AND 1000);
ALTER TABLE "ajuste_consultas_apisperu" ADD CONSTRAINT "ajuste_consultas_mes_chk" CHECK ("mes" ~ '^[0-9]{4}-(0[1-9]|1[0-2])$');
