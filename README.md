# WARJ Gestión

Plataforma web de gestión para WARJ DISTRIBUIDORES S.A.C. (Lima, Perú). Reemplaza el cotizador en Excel: clientes, cotizaciones con PDF, proyectos con ganancia y registro diario de ingresos y gastos.

Alcance, modelo de datos y etapas: `CLAUDE.md` y el documento base.

## Entorno de prueba

https://warj-gestion-production.up.railway.app

Se despliega solo desde Railway con cada push a `main`. Todavía no tiene datos reales.

### Configuración de Railway

La configuración vive en el panel de Railway (servicio de la app → Settings), no en el repositorio: Railway dejó de usar `railway.json` ("Config as Code") y lo ignora. Si cambias estos valores, anótalos aquí.

| Campo | Valor |
|---|---|
| Build Command | `npm run build` |
| Pre-deploy Command | `npm run db:migrar:prod` (`prisma migrate deploy`) |
| Start Command | `npm start` |
| Healthcheck Path | `/salud` |

`/salud` es pública (sin sesión y fuera del proxy): responde 200 con `{"estado":"ok"}` si la base contesta y 503 con `{"estado":"error"}` si no, sin exponer datos. No uses `/` ni otra página: redirigen a `/login` (307) y Railway solo acepta 200.

Variables del servicio:

| Variable | Valor | Si falta |
|---|---|---|
| `DATABASE_URL` | referencia `${{Postgres.DATABASE_URL}}` | la app no arranca |
| `SESSION_SECRET` | propio de producción, mínimo 32 caracteres | la app no arranca |
| `APISPERU_TOKEN` | token de https://apisperu.com (consulta de RUC y DNI) | la app arranca, pero Clientes no busca por RUC o DNI y pide los datos a mano |

El token se pone solo en las variables de Railway y en tu `.env` local; nunca en el código ni en el chat.

Para comprobar que las migraciones corrieron: en el despliegue, los Deploy Logs muestran `prisma migrate deploy`; en Postgres → Database existe la tabla `_prisma_migrations` con una fila por migración aplicada.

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
