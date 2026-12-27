-- Año en que rige el número inicial de cotizaciones. Nulo = nunca se fijó: el
-- número inicial vale 1 y no cambia nada.
ALTER TABLE "empresa" ADD COLUMN "cotizacion_anio_inicial" INTEGER;
