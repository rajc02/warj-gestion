# WARJ Gestión

Plataforma web de gestión para WARJ DISTRIBUIDORES S.A.C. (Lima, Perú). Reemplaza el cotizador en Excel: clientes, cotizaciones con PDF, proyectos con ganancia y registro diario de ingresos y gastos.

Alcance, modelo de datos y etapas: `CLAUDE.md` y el documento base.

## Cómo correrlo en local

Necesitas Node.js 24 y Docker.

```bash
npm install
cp .env.example .env        # completa los valores
docker compose up -d        # PostgreSQL local
npx prisma migrate dev      # aplica las migraciones
npm run dev                 # http://localhost:3000
```

> El proyecto está en la Etapa 0 (preparación). Estos comandos estarán disponibles a medida que se completen los pasos de la etapa.
