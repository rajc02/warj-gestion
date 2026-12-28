# WARJ Gestión

Plataforma web de gestión para WARJ DISTRIBUIDORES S.A.C. (RUC 20556171123, Lima, Perú).
Reemplaza un cotizador en Excel. La usa una sola persona de la empresa desde una computadora.

- Documento base (alcance, modelo de datos, reglas, etapas): https://claude.ai/artifact/EpeUUSw8Ya6xHnS48m9rMA
- Diseño aprobado de pantallas: https://claude.ai/artifact/1GHexB9256qbj1w6GkGyki

Antes de empezar una etapa, lee su sección en el documento base y propón un plan. No escribas código hasta que el plan esté aprobado.

## Fase actual: fase 1

Módulos: Base y ajustes, Clientes, Cotizaciones, Proyectos, Registro diario e Inicio.
Fuera de alcance por ahora: facturación electrónica, conciliación bancaria y reportes avanzados. No los empieces aunque parezca fácil.

## Stack

- Next.js (App Router) + TypeScript estricto
- Tailwind CSS. Fuente: Plus Jakarta Sans. Colores del diseño aprobado:
  fondo #F3F4F6, tarjetas #FFFFFF, borde #E6E8EC, texto #15181D, texto secundario #5E6672,
  primario #2E5BDB (suave #EAF0FF), acento WARJ #F5B301 (solo logo y detalles),
  éxito #12805C, aviso #A35F00 (fondo #FFF3DC), error #C23B3B (fondo #FDECEC).
- PostgreSQL + Prisma, con migraciones versionadas
- Prisma fijado en la versión exacta 7.10.1 (`prisma` y `@prisma/client`, sin `^`). No se actualiza a Prisma 8 sin decidirlo antes: usa otra arquitectura (`contract.prisma`) y no cubre `@db.Decimal`, que necesitan las reglas de dinero.
- Zod para validar todo lo que entra al servidor
- Almacenamiento compatible con S3 para fotos, vouchers y PDF

## Comandos

Necesitas Node.js 24 y Docker. Copia `.env.example` a `.env` antes de arrancar.

- `npm run dev`: servidor de desarrollo en http://localhost:3000
- `npm run build` / `npm start`: compilar y correr en modo producción
- `npm test`: pruebas unitarias y de integración (Vitest); `npm run test:watch` las repite al guardar. Las de integración (`*.integracion.test.ts`) usan la base `warj_gestion_test`, que se crea sola; necesitan `npm run db:up`
- `npm run lint` y `npm run typecheck`: ESLint y TypeScript sin compilar
- `npm run db:up` / `npm run db:down`: levanta o apaga PostgreSQL local (Docker)
- `npm run db:migrar`: crea y aplica una migración en desarrollo (`prisma migrate dev`)
- `npm run db:migrar:prod`: aplica las migraciones pendientes (`prisma migrate deploy`), también en el despliegue
- `npm run crear-usuario`: crea el primer usuario administrador, la fila de empresa y las 3 cuentas iniciales (pide RUC, nombre y contraseña; solo corre si no hay usuarios). Corre contra la base que diga `DATABASE_URL`; para producción hay que usar la URL pública del PostgreSQL de Railway. Para correrlo sin terminal: `WARJ_RUC`, `WARJ_NOMBRE` y `WARJ_CONTRASENA`

Pendientes de agregar cuando existan: seed e importación del Excel.

## Idioma y nombres

- La interfaz está en español de Perú. Usa "tú" en los textos de la interfaz.
- Los nombres de dominio (tablas, campos, rutas) van en español, como en el documento base: cliente, cotizacion, proyecto, movimiento.
- Escribe los comentarios del código en español y solo cuando expliquen por qué, no qué.

## Reglas de dinero (no negociables)

- Nunca uses `number`/float para dinero. Usa `Decimal` (Prisma `@db.Decimal(12,2)`) y una librería decimal en TypeScript.
- Todo es en soles. IGV = 18%.
- Usa una sola función para el IGV: `igv = round(subtotal * 0.18, 2)`, `total = subtotal + igv`. Redondeo a 2 decimales, mitad hacia arriba.
- Un gasto "con IGV" guarda el total pagado: `base = round(total / 1.18, 2)` y `igv = total - base`.
- La ganancia se calcula siempre sin IGV. Los saldos de las cuentas, con el monto total movido.
- Una transferencia entre cuentas no es venta, gasto ni ganancia.
- Al repartir un gasto entre proyectos, los porcentajes deben sumar 100%. La diferencia de céntimos va al primer proyecto.
- Toda función de cálculo de dinero tiene pruebas unitarias con casos de redondeo.

## Seguridad

- La Clave SOL nunca se pide, guarda ni muestra en esta plataforma. El login es RUC + contraseña propia, con hash (argon2 o bcrypt).
- Los tokens y secretos (APIsPERU, base de datos, almacenamiento) van solo en variables de entorno del servidor. Nunca en el cliente, en el repositorio ni en los logs.
- El token de APIsPERU (dniruc) viaja en la cabecera `Authorization: Bearer`, no en la URL (su documentación solo menciona `?token=`, pero la cabecera se comprobó con una consulta real). `lib/apisperu/consulta.ts` nunca devuelve ni registra el texto de un error de red y usa `cache: "no-store"`; `next.config.ts` no debe activar `logging.fetches.fullUrl` (una prueba lo vigila).
- Toda consulta a APIsPERU se hace desde el servidor.
- Todas las acciones del servidor verifican la sesión y validan la entrada con Zod.
- Los archivos subidos se validan por tipo (JPG, PNG, WebP, PDF) y tamaño. Se sirven con URLs firmadas, no públicas.

## Roles

- La tabla `usuario` tiene el rol `admin` (el único que se usa hoy) y `lectura`, pensado para la contadora ("Acceso de solo lectura para la contadora", en las mejoras futuras del documento base). Todavía no hay forma de crear un usuario `lectura`: `crear-usuario` solo crea administradores y no hay pantalla de usuarios.
- Toda acción nueva del servidor debe seguir revisando el rol como en Ajustes y Clientes (`usuario.rol !== "admin"` → `SOLO_LECTURA`), y las pantallas deben ocultar los botones que cambian datos. No lo quites aunque hoy no se use.

## Reglas de negocio clave

- Las cotizaciones se numeran por año: 001-2027. Siguiente = mayor número del año + 1. El número y el año son únicos juntos.
- Las cotizaciones no se borran. Cada edición queda en el historial de cambios y regenera el PDF con el mismo nombre (`COTIZACION 001-2027.pdf`).
- Estados de cotización: creada, proyecto, venta_directa. No existe aprobar ni rechazar.
- Un proyecto se cierra solo cuando está entregado y cobrado.
- Una categoría con movimientos se desactiva, no se borra.
- El PDF de la cotización debe verse igual que la plantilla del Excel: franjas amarillas #FFC000, logo, cuentas bancarias y firma.

## Forma de trabajar

- Desde la Etapa 2 el código se organiza por módulo: `lib/<módulo>/` (lógica, esquemas, pruebas) y `app/(app)/<módulo>/` (pantallas y acciones). Lo compartido va en `lib/comun/`. Ajustes se queda como está.

- Una etapa por rama. Commits pequeños, con mensajes en español.
- Orden dentro de una funcionalidad: esquema y migración, lógica del servidor con pruebas, pantalla.
- Reutiliza los componentes de interfaz: tarjeta, botón, campo, chip de estado, tabla y menú lateral. No crees variantes nuevas sin motivo.
- Patrón de las pantallas de lista (Cuentas es el modelo; aplícalo en Ajustes y en los módulos siguientes):
  - La pantalla muestra solo la tabla, con un botón "+ Nueva …" arriba a la derecha.
  - Regla general: toda acción que cambia datos guardados (editar, quitar, desactivar, reactivar, eliminar) pide confirmación en un modal y muestra un aviso al terminar. Crear solo muestra el aviso.
  - Crear y Editar abren el mismo formulario en un `Modal` (vacío al crear, con datos al editar, con título distinto), con Guardar y Cancelar. Nunca llevan a un formulario fijo en la página.
  - Crear solo muestra el aviso. Guardar una edición abre antes `ConfirmarCambios` con lo que cambió (antes → después); si no cambió nada, avisa "No hiciste cambios." y cierra. Si lo escrito no es válido, se envía igual y el servidor explica cada error. La comparación vive en una función pura con pruebas (ver `lib/ajustes/cuentas-cambios.ts`).
  - Desactivar y Reactivar piden confirmación con `ConfirmarAccion`: explica qué pasa (ya no aparece en movimientos nuevos, el historial se conserva, se puede reactivar). Desactivar usa botón rojo (`tono="peligro"`); Reactivar, botón primario (`tono="primario"`).
  - Eliminar de verdad solo si nunca se usó (sin movimientos ni referencias): botón "Eliminar" en la fila, con `ConfirmarAccion` en rojo que avisa que no se deshace. Si ya se usó, `NoSePuedeEliminar` explica por qué (dónde se usó) y ofrece Desactivar. El servidor lo vuelve a comprobar (`eliminar…` en `lib/ajustes/`) y las claves foráneas `RESTRICT` son la red de seguridad. Todo módulo nuevo que referencie una cuenta, categoría, producto o gasto fijo debe sumar su conteo a la función `describirUso…` de esa entidad.
  - La fila inactiva se ve en gris con chip "Inactiva" y su botón pasa a "Reactivar". Las inactivas se ocultan y se ven con el `Interruptor` "Mostrar inactivas".
  - Cada acción (crear, guardar, desactivar, reactivar) muestra un aviso corto con `useAviso()`. Los errores de validación van dentro del modal, debajo de cada campo.
  - Componentes en `components/ui/`: `Modal`, `ConfirmarAccion`, `ConfirmarCambios`, `AvisosProvider`/`useAviso`, `Interruptor`, `Selector` (lista desplegable) y `SelectorFecha` (calendario en español, semana desde el lunes, botón "Hoy"). El botón rojo es `Boton variante="peligro"`.
  - Los modales se abren arriba (no centrados). Las listas y el calendario se abren hacia abajo y solo se voltean si no caben; al voltearse no deben tapar el campo activo ni su etiqueta. Se verifica en 1366x768 y en celular.
  - Pantallas de un solo registro (Empresa, Cotización…): usa `FichaEditable`. Entran en modo lectura (datos como texto y botón "Editar"); en edición hay Cancelar y Guardar cambios. Guardar abre `ConfirmarCambios` (antes → después) y termina con un aviso; Cancelar descarta y vuelve a lectura. Si hay cambios sin guardar, salir (enlace, Atrás o cerrar la pestaña) avisa con `useProtegerSalida`. Los resultados van con `useAviso()`, no dentro de la tarjeta, para que el diseño no se mueva.
  - Imágenes (logo, firma): al elegir un archivo se valida tipo y tamaño con `validarImagen` (`lib/imagen.ts`, también en el servidor) y se abre un modal con la vista previa; solo se guarda si se confirma. Con imagen cargada hay "Cambiar" y "Quitar"; Quitar pide confirmación y explica qué pasa con lo ya emitido.
  - No uses controles nativos del navegador (`<select>`, `<input type="date">`, casillas para activar o desactivar, `<dialog>`): usa esos componentes. Están hechos con Radix UI (modal, lista, interruptor, popover) y react-day-picker, que funcionan con teclado. Se envían en el formulario como cualquier campo (`name`).
- La interfaz debe funcionar bien en una computadora de escritorio. En el celular debe poder usarse, aunque no sea perfecta.
- Si algo del documento base es ambiguo, pregunta antes de asumir.
- Antes de dar por terminada una tarea, corre las pruebas, el lint y el build, y revisa la pantalla en el navegador.
