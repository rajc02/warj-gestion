# WARJ Gestión

Plataforma web de gestión para WARJ DISTRIBUIDORES S.A.C. (Lima, Perú). Reemplaza el cotizador en Excel: clientes, cotizaciones con PDF, proyectos con ganancia y registro diario de ingresos y gastos.

Alcance, modelo de datos y etapas: `CLAUDE.md` y el documento base.

## Entorno de prueba

https://warj-gestion-production.up.railway.app

Se despliega solo desde Railway con cada push a `main`. Antes de cada despliegue corre `prisma migrate deploy` (ver `railway.json`). Todavía no tiene datos reales.

## Cómo correrlo en local

Necesitas Node.js 24 y Docker.

```bash
npm install
cp .env.example .env        # completa los valores
docker compose up -d        # PostgreSQL local
npx prisma migrate dev      # aplica las migraciones
npm run dev                 # http://localhost:3000
```

Más comandos (pruebas, lint, migraciones) en `CLAUDE.md`.
