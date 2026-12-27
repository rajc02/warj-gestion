# WARJ Gestión — documento base (fase 1)

26 dic 2026 · @Renso

## Resumen y alcance de la fase 1

La fase 1 reemplaza el cotizador de Excel por una plataforma web con cinco módulos: **Clientes, Cotizaciones, Proyectos, Registro diario e Inicio**. La usará una sola persona de WARJ DISTRIBUIDORES S.A.C. (RUC 20556171123) desde una computadora, y la desarrollará el hijo de la familia con Claude Code.

El objetivo es saber cuánto se gana en cada proyecto y en el mes, sin hojas sueltas ni cálculos a mano.

**Entra en la fase 1**

- Inicio de sesión con RUC y contraseña propia
- Clientes con búsqueda por RUC/DNI (APIsPERU)
- Cotizaciones con el mismo formato PDF del Excel actual
- Proyectos con o sin cotización, con ganancia, entrega y cobro
- Registro diario de ingresos, gastos y transferencias, con fotos de comprobantes y vouchers
- Inicio con el resumen del mes y lo pendiente
- Ajustes: empresa, cuentas, categorías, productos y gastos fijos

**Queda para fases siguientes:** facturación electrónica, conciliación bancaria y reportes avanzados. Mientras tanto se sigue facturando desde SEE-SOL de SUNAT.

Referencia visual aprobada: [WARJ Gestión — diseño de pantallas](https://claude.ai/artifact/1GHexB9256qbj1w6GkGyki).

## Decisiones tomadas con la familia

Estas decisiones salen de las conversaciones del 26 de diciembre de 2026 y son la regla para todo el desarrollo.

| Tema | Decisión |
| --- | --- |
| Usuarios | Una sola persona por ahora; la base queda lista para agregar más (por ejemplo, la contadora en solo lectura) |
| Inicio de sesión | Usuario = RUC de la empresa; contraseña propia de la plataforma, nunca la Clave SOL; opción “recordar este equipo” |
| Moneda | Siempre soles, con IGV 18%; no se pregunta moneda en ningún formulario |
| Numeración de cotizaciones | 3 dígitos + año (001-2027); cada año empieza en 001; en 2026 se continúa desde la última del Excel |
| Estados de cotización | Creada → Proyecto o Venta directa; no hay Aprobar ni Rechazar |
| Precios | Catálogo con precio base; cada cotización puede cambiarlo; el sistema muestra el último precio dado a ese cliente |
| Proyectos | Nacen de una cotización o sin ella; se les pueden vincular cotizaciones adicionales |
| Cierre de proyecto | Cerrado = entregado y cobrado, en cualquier orden |
| Gastos compartidos | Se reparten entre proyectos: partes iguales por defecto, porcentaje editable; o quedan como gasto general |
| Categorías de gasto | Editables en Ajustes; una categoría con gastos se desactiva, no se borra |
| Cuentas | BCP cuenta corriente, Banco de la Nación (detracciones) y una Caja chica nueva |
| Proveedores | No hay módulo de proveedores; en cada gasto el proveedor es texto libre opcional |
| Comprobantes de gasto | Se suben como foto o imagen; no se digita serie ni número |
| Detracciones y retenciones | No afectan la fase 1: se registra lo que llegó a cada cuenta |

## Tecnología y arquitectura

Una sola aplicación Next.js hace de pantalla y de servidor; los secretos y los cálculos viven en el servidor, y las fotos van a un almacenamiento de archivos aparte.

| Pieza | Elección | Por qué |
| --- | --- | --- |
| Aplicación | Next.js (App Router) + TypeScript | Un solo proyecto para pantallas y servidor; Claude Code lo maneja bien |
| Estilos | Tailwind CSS + componentes propios | Replicar el diseño aprobado (fuente Plus Jakarta Sans, colores del lienzo) |
| Base de datos | PostgreSQL | Relacional, con decimales exactos para dinero |
| Acceso a datos | Prisma (ORM) con migraciones | Esquema versionado en el repositorio |
| Validación | Zod en cada formulario y acción del servidor | El servidor nunca confía en lo que llega del navegador |
| Sesión | Contraseña con hash (bcrypt o argon2) y cookie de sesión segura | Simple para un usuario; lista para más |
| Archivos | Almacenamiento compatible con S3 (fotos y vouchers) | Las imágenes no inflan la base de datos |
| PDF | Plantilla HTML de la cotización convertida a PDF en el servidor | El PDF se ve igual que la vista previa |
| Consulta RUC/DNI | APIsPERU desde el servidor, token en variable de entorno | El token nunca llega al navegador |
| Copias de seguridad | Respaldo diario de la base de datos y de los archivos, en otro lugar | Datos de 5 años o más que no se pueden perder |

El proveedor de hosting y de base de datos se elige al inicio de la etapa 0. Los planes gratuitos sirven para desarrollar; para el uso real hacen falta copias automáticas.

## Modelo de datos

Quince tablas cubren la fase 1; todo monto se guarda como decimal con 2 decimales, sin IGV y con IGV por separado cuando aplica.

| Tabla | Campos principales | Notas |
| --- | --- | --- |
| usuario | ruc\_login, hash\_contrasena, nombre, rol, ultimo\_acceso | Rol “admin” ahora; “lectura” para la contadora después |
| empresa | ruc, razon\_social, direccion, telefono, logo, firma, cuentas\_texto\_pdf | Una sola fila; datos del encabezado y pie del PDF |
| cliente | id, tipo\_doc (RUC/DNI), numero\_doc único, nombre, contacto, telefono, email, agente\_retencion, activo | agente\_retencion queda para la fase de facturación |
| direccion\_cliente | id, cliente\_id, direccion, tipo (fiscal/obra/otra), principal | La fiscal viene de APIsPERU |
| producto | id, descripcion, unidad, precio\_base, activo | Catálogo; el precio base se cambia aquí |
| cotizacion | id, numero, anio, fecha, cliente\_id, contacto, telefono, direccion, email, entrega, forma\_pago, validez\_dias (nulo = sin validez), observaciones, estado, proyecto\_id, empresa\_datos (copia de Ajustes al crear), pdf\_url | Único (numero, anio); estado: creada / proyecto / venta\_directa |
| cotizacion\_item | id, cotizacion\_id, orden, cantidad, unidad, descripcion, precio\_unitario, producto\_id | Hasta 15 ítems como en el Excel (configurable) |
| proyecto | id, codigo (P-001), nombre, cliente\_id, fecha\_inicio, presupuesto\_estimado, estado\_entrega, estado\_cobro, cerrado\_en | Entrega: pendiente/entregado; cobro: pendiente/parcial/cobrado |
| proyecto\_venta | id, proyecto\_id, fecha, documento (texto, ej. E001-120), monto\_sin\_igv, igv, total | Ventas facturadas del proyecto mientras se factura en SOL |
| cuenta | id, nombre, tipo (banco/caja), saldo\_inicial, fecha\_saldo\_inicial, activa | BCP, Banco de la Nación, Caja chica |
| categoria | id, nombre, tipo (gasto/ingreso), activa | Editables |
| movimiento | id, fecha, tipo (ingreso/gasto/transferencia), detalle, monto\_total, con\_igv, base, igv, cuenta\_id, cuenta\_destino\_id, categoria\_id, proveedor\_texto, cliente\_id, fijo\_id | Transferencia usa cuenta y cuenta\_destino |
| movimiento\_asignacion | id, movimiento\_id, proyecto\_id, porcentaje, monto | Reparto entre proyectos; sin filas = sin proyecto |
| adjunto | id, movimiento\_id, tipo (comprobante/voucher), archivo\_url, nombre, subido\_en | Varias fotos por movimiento |
| gasto\_fijo | id, detalle, categoria\_id, monto, dia, cuenta\_id, con\_igv, activo | Se generan cada mes con un clic |

Las ventas de un proyecto se registran por ahora con el número del comprobante emitido en SOL (tabla proyecto\_venta). En la fase de facturación se enlazarán a comprobantes electrónicos.

## Módulo 0: Base y ajustes

La base deja lista la aplicación vacía: se entra con RUC y contraseña, se ve el menú lateral del diseño y se configuran los datos que usan los demás módulos.

**Inicio de sesión**

- Pantalla con RUC (11 dígitos, validado con dígito verificador) y contraseña.
- Casilla “Recordar este equipo” (sesión de 30 días); sin ella, la sesión dura el día.
- Bloqueo de 15 minutos tras 5 intentos fallidos, con un mensaje que no dice si falló el RUC o la contraseña; opción “Cambiar contraseña” en Ajustes.
- El primer usuario se crea con un comando de instalación, no desde la pantalla.

**Estructura de pantalla**

- Menú lateral fijo: Inicio, Cotizaciones, Proyectos, Registro diario, Clientes y, abajo, Ajustes. Facturación, Reportes y Conciliación aparecen recién en sus fases.
- Buscador general arriba (cliente, cotización, proyecto) y selector de mes en Inicio y Registro.

**Ajustes**

- Empresa: razón social, RUC, dirección, teléfonos, logo, firma y cuentas bancarias que salen en el PDF. El logo y la firma se suben aquí y se guardan en la base de datos (PNG o JPG, máximo 1 MB), porque el PDF de la Etapa 3 los necesita antes de elegir el almacenamiento S3.
- Cuentas: nombre, tipo y **saldo inicial con su fecha**; desde ahí el sistema calcula cada saldo.
- Categorías: agregar, renombrar y desactivar.
- Productos: descripción, unidad y precio base; importables desde el Excel.
- Gastos fijos: detalle, categoría, monto, día del mes, cuenta y si lleva IGV.
- Cotización: número con el que empieza el año en curso, validez por defecto, texto de condiciones por defecto.
- Token de APIsPERU: vive solo en la variable de entorno APISPERU\_TOKEN de Railway, nunca en la base de datos; Ajustes solo muestra si está configurado, enmascarado.

## Módulo Clientes

Clientes guarda la cartera de WARJ y se alimenta solo: un cliente nuevo se crea escribiendo su RUC o DNI y presionando Enter.

**Lista**

- Tarjetas con iniciales, nombre, documento, última actividad y monto vendido en el año.
- Búsqueda por nombre o documento; filtro de activos.

**Ficha del cliente** (panel a la derecha)

- Vendido en el año, por cobrar y número de cotizaciones.
- Contacto, teléfono y email (opcionales, se escriben a mano).
- Direcciones: la fiscal primero y luego las de obra u otras; se agregan solas cuando una cotización usa una dirección nueva.
- Historial: cotizaciones y proyectos, del más reciente al más antiguo.
- Botones: Nueva cotización para este cliente, Editar datos.

**Búsqueda por RUC/DNI**

1. Valida el formato: 11 dígitos con dígito verificador (RUC) u 8 dígitos (DNI).
2. Si el cliente ya existe, abre su ficha y no consulta la API.
3. Si no existe, consulta APIsPERU desde el servidor y muestra los datos para confirmar.
4. RUC no ACTIVO o no HABIDO: muestra un aviso, pero permite guardarlo.
5. DNI: el nombre se guarda como apellidos y nombres.
6. Sin token, sin internet o sin resultado: avisa y deja escribir a mano.

Un contador mensual de consultas se muestra en Ajustes (plan gratuito: 1000 al mes).

## Módulo Cotizaciones

Cotizaciones reemplaza al Excel con los mismos campos y el mismo PDF, y suma la vista previa en vivo, el catálogo de precios y el paso a proyecto.

**Lista**

- Columnas: número, fecha, cliente, total con IGV, estado (Creada, Proyecto, Venta directa) y proyecto vinculado.
- Filtro por año (por defecto el actual) y búsqueda por número, cliente o descripción.
- Acciones por fila: Ver PDF, Editar, Duplicar, Convertir en proyecto, Vincular a proyecto existente, Marcar como venta directa, Ver cambios.

**Formulario** (misma estructura que la plantilla del Excel)

- Encabezado: número automático (001-2027), fecha, validez opcional con interruptor.
- Cliente: RUC/DNI con búsqueda, cliente, contacto, teléfono, dirección (lista con las del cliente) y email.
- Ítems: cantidad, unidad, descripción (varias líneas), precio unitario sin IGV y total; hasta 15 filas.
- Al escribir la descripción sugiere productos del catálogo con su precio base y muestra “último a este cliente: S/ X (mes)”. Si se cambia el precio, aparece “Usar como nuevo precio base”.
- Totales: subtotal, IGV 18%, total y monto en letras (“Son: … con 00/100 soles”).
- Condiciones: tiempo de entrega, forma de pago, validez y observaciones.
- A la derecha, la vista previa del PDF que se actualiza mientras se escribe.

**PDF**

- Igual a la plantilla actual: logo, franjas amarillas, cuentas bancarias y firma.
- Nombre del archivo: COTIZACION 001-2027.pdf.
- Una descripción larga hace crecer la fila (2 a 3 líneas) sin quedar apretada.

**Edición y cambios**

- Una cotización guardada se puede editar; cada cambio queda en un historial (qué cambió, antes y después, fecha).
- No se borran cotizaciones. Al editar se regenera el PDF con el mismo nombre.

**Datos de la empresa y valores por defecto**

- Los datos de la empresa (razón social, RUC, dirección, teléfonos, logo, firma y cuentas bancarias) se editan en Ajustes y no se escriben en cada cotización.
- Al crear una cotización se guarda una **copia de esos datos** en la propia cotización. Si luego cambian en Ajustes, las cotizaciones nuevas usan los datos nuevos y las antiguas conservan los de su fecha, también al regenerar su PDF.
- Entrega, forma de pago, validez y observaciones arrancan con los valores por defecto de Ajustes y se pueden cambiar en cada cotización sin tocar Ajustes.

## Módulo Proyectos

Cada proyecto muestra cuánto se cotizó, facturó, cobró y gastó, y cuánto deja de ganancia; se cierra solo cuando está entregado y cobrado.

**Crear un proyecto**

- Desde una cotización: con un clic; hereda cliente, nombre sugerido y monto cotizado.
- Sin cotización: nombre, cliente, fecha de inicio y presupuesto estimado opcional.
- Adicionales: se vinculan más cotizaciones; el “Cotizado” suma todas.

**Lista**

- Tarjetas con código (P-001), nombre, cliente, barra de avance y ganancia.
- Chips de estado: “Entregado · falta cobrar S/ X”, “Cobrado · falta entregar”, “Cerrado”.
- Filtros: en curso, cerrados, todos.

**Ficha del proyecto**

- Tarjetas: Cotizado, Facturado (con barra y lo que falta), Gastado, Ganancia (actual y esperada).
- Pestañas: Gastos, Cobros, Ventas, Cotizaciones.
- Cada gasto muestra si tiene foto del comprobante y voucher.
- Panel “Nuevo gasto” que empieza por la foto (igual al del Registro diario).
- “Registrar venta”: fecha, número del comprobante emitido en SOL y monto sin IGV; el IGV se calcula solo.
- Botones: Marcar entregado, Registrar cobro.
- Gráfico de en qué se gastó (por categoría).

**Estados**

- Entrega: Pendiente → Entregado (se marca a mano).
- Cobro: Pendiente → Parcial → Cobrado (se calcula con los cobros frente a lo facturado).
- Cerrado: cuando Entrega = Entregado y Cobro = Cobrado. Se puede reabrir.

## Módulo Registro diario

El registro diario anota cada sol que entra, sale o se mueve entre cuentas; el saldo de cada cuenta en pantalla debe coincidir con el banco.

**Arriba**

- Una tarjeta por cuenta (BCP, Banco de la Nación, Caja chica) con su saldo actual.
- Entró, Salió y Queda del mes (las transferencias no cuentan aquí).

**Barra rápida para agregar**

- Tipo: Gasto, Ingreso o Transferencia.
- Gasto o ingreso: monto total, detalle, proyecto (o “Repartir” o “Sin proyecto”), cuenta, categoría, ¿con IGV?, proveedor o cliente (opcional) y fotos.
- Transferencia: desde cuenta, hacia cuenta y monto; no pide categoría ni proyecto.
- Fotos: comprobante y voucher, varias por movimiento, arrastrando o desde el celular. Formatos JPG, PNG, WebP y PDF; las fotos se reducen antes de subirlas.

**Repartir entre proyectos**

- Se eligen los proyectos y el monto se divide en partes iguales.
- Los porcentajes se pueden editar; deben sumar 100% (el sistema lo valida).

**Lista**

- Agrupada por día, del más reciente al más antiguo.
- Cada fila: tipo, detalle, proyecto, marca de foto o voucher, cuenta y monto (verde entra, rojo sale, gris transferencia).
- Filtros: Todos, Ingresos, Gastos, Transferencias, Sin foto, Sin proyecto; búsqueda por texto; por cuenta.
- Editar o eliminar un movimiento recalcula los saldos al instante.

**Gastos fijos del mes**

- Panel con los gastos fijos activos marcados; un botón los registra todos con la fecha de su día.
- Si ya se generaron en el mes, el panel lo indica y no deja duplicarlos.

**Aviso de gastos sin foto**

- Un recuadro cuenta los gastos del mes sin comprobante y lleva al filtro “Sin foto”.

## Módulo Inicio

Inicio responde en una pantalla cuánto se va ganando en el mes y qué hay que hacer hoy; se construye al final de la fase porque solo lee datos de los otros módulos.

- **Título con la respuesta:** “Diciembre va con S/ X de ganancia”.
- **Cuatro tarjetas:** ventas del mes, gastos del mes, ganancia (con margen) y por cobrar.
- **Ganancia por proyecto:** barras por proyecto, ventas sin proyecto y gastos fijos.
- **Para hoy:** lista de pendientes con su botón:
  - cobros pendientes de proyectos entregados;
  - gastos fijos del mes sin generar;
  - gastos sin foto;
  - cotizaciones creadas que no pasaron a proyecto ni a venta.
- **Ventas y gastos de los últimos 6 meses:** barras por mes.
- **Actividad reciente:** los últimos 5 cambios (cotización creada, gasto registrado, cobro).
- **Selector de mes** para revisar meses anteriores.

## Reglas de cálculo

La ganancia siempre se calcula sin IGV; los saldos de cuentas siempre con el monto total que se movió.

**IGV y redondeo**

```latex
\text{IGV} = \text{round}(\text{subtotal} \times 0.18,\ 2) \qquad \text{total} = \text{subtotal} + \text{IGV}
```

- En cotizaciones, el subtotal es la suma de cantidad × precio unitario, cada línea redondeada a 2 decimales.
- En un gasto “con IGV” se escribe el total pagado; la base = total / 1.18 (redondeado) y el IGV = total − base.
- Dinero siempre en decimal exacto (nunca float) y redondeo a 2 decimales, mitad hacia arriba.

**Ganancia**

- Proyecto: ventas del proyecto (sin IGV) − gastos asignados al proyecto (base sin IGV, incluida su parte de gastos repartidos).
- Mes: ventas del mes − todos los gastos del mes (de proyectos, sin proyecto y fijos).
- Margen = ganancia / ventas, solo si las ventas son mayores que cero.

**Saldos**

- Saldo de una cuenta = saldo inicial + ingresos − gastos + transferencias que entran − transferencias que salen, desde la fecha del saldo inicial.
- Una transferencia no es venta, gasto ni ganancia.

**Reparto entre proyectos**

- Monto de cada proyecto = base del gasto × porcentaje, redondeado; la diferencia de céntimos va al primer proyecto para que la suma cuadre exacto.

**Numeración**

- Cotización: siguiente = mayor número del año + 1; si el año no tiene cotizaciones y es el año de arranque, se usa el número inicial de Ajustes.
- Proyecto: P-001, P-002, sin reiniciar por año.

## Migración desde el Excel

Los datos del cotizador actual (Cotizador-WARJ.xlsm de producción) se cargan una sola vez con un script de importación, al terminar el módulo de Cotizaciones.

| Hoja del Excel | Destino | Cómo |
| --- | --- | --- |
| CLIENTES | cliente y direccion\_cliente | Columna F = dirección fiscal; “Otras direcciones” se separa por el símbolo \| |
| PRODUCTOS | producto | Descripción, unidad y precio base |
| HISTORIAL | cotizacion | Número, año, fecha, cliente, totales, estado, ruta del PDF |
| DETALLE | cotizacion\_item | Ítems de cada cotización por número y año |
| CAMBIOS | historial de cambios | Se conserva como registro de solo lectura |
| CONFIG | empresa y ajustes | Datos de la empresa, cuentas bancarias del PDF y número inicial |

- El script corre primero contra una copia de prueba de la base y muestra un resumen (cuántos clientes, productos, cotizaciones e ítems).
- Se compara el total de cada cotización importada con el del Excel; cualquier diferencia se lista antes de confirmar.
- Los PDF ya generados se suben tal cual y quedan enlazados a su cotización.
- Mientras dure la prueba, el Excel sigue siendo el sistema oficial.

## Plan de trabajo por etapas con Claude Code

Se avanza en seis etapas, en este orden; cada una termina cuando cumple su lista de “listo cuando” y la familia la prueba.

**Cómo trabajar cada etapa con Claude Code**

1. Abrir una rama nueva (por ejemplo, `etapa-2-cotizaciones`).
2. Pedirle a Claude Code el plan de la etapa citando esta sección y revisarlo antes de que escriba código.
3. Construir en pasos pequeños: modelo de datos, luego servidor, luego pantalla, luego pruebas.
4. Correr las pruebas y probarlo tú en el navegador.
5. Mostrarlo a tus papás, anotar lo que no entiendan y corregir.
6. Unir la rama y desplegar.

**Etapa 0 — Preparación**

- [x] Repositorio en GitHub con el CLAUDE.md en la raíz
- [x] Proyecto Next.js + TypeScript + Tailwind + Prisma creado y corriendo en local
- [x] Base PostgreSQL de desarrollo y de producción elegidas; variables de entorno fuera del repositorio
- [x] Despliegue automático a un entorno de prueba en cada cambio

**Etapa 1 — Base y ajustes**

- [ ] Inicio de sesión con RUC y contraseña; recordar equipo; bloqueo tras 5 intentos
- [ ] Menú lateral y estructura del diseño aprobado
- [ ] Ajustes: empresa, cuentas con saldo inicial, categorías, productos, gastos fijos, token APIsPERU

**Etapa 2 — Clientes**

- [ ] Lista, ficha y edición de clientes con varias direcciones
- [ ] Búsqueda por RUC/DNI con APIsPERU, validación de dígito verificador y contador mensual

**Etapa 3 — Cotizaciones**

- [ ] Formulario con la estructura del Excel y vista previa en vivo
- [ ] Sugerencia de productos, precio base y último precio al cliente
- [ ] PDF idéntico a la plantilla, nombre COTIZACION 001-2027.pdf
- [ ] Lista con filtro por año, edición con historial de cambios, duplicar
- [ ] Importación del Excel de producción verificada

**Etapa 4 — Proyectos y Registro diario**

- [ ] Proyectos desde cotización o desde cero, cotizaciones adicionales
- [ ] Registro de ingresos, gastos y transferencias con fotos y vouchers
- [ ] Reparto entre proyectos y gastos fijos del mes
- [ ] Saldos por cuenta, estados de entrega y cobro, cierre automático
- [ ] Ventas del proyecto con el número del comprobante de SOL

**Etapa 5 — Inicio y puesta en marcha**

- [ ] Resumen del mes, ganancia por proyecto, pendientes y últimos 6 meses
- [ ] Copias de seguridad diarias probadas (respaldar y restaurar una vez)
- [ ] Un mes en paralelo con el Excel; luego el Excel queda solo como archivo

## Pendientes y fases siguientes

Nada de esta lista bloquea la fase 1; son respuestas y decisiones que se necesitan antes de las fases 2 y 3.

**Preguntas para la contadora**

- [ ] Tipo de detracción y porcentaje para cortes y fabricación
- [ ] Qué clientes, además de Honda, retienen IGV o detraen
- [ ] Régimen MYPE exacto y qué necesita cada mes (registro de compras y ventas, comprobantes)
- [ ] Fecha límite mensual para entregarle la información

**Fase 2 — Reportes y conciliación**

- Cierre del mes por proyecto, trimestre y año; exportar a Excel; enviar a la contadora.
- Conciliación bancaria con el estado de cuenta del BCP y del Banco de la Nación (hace falta un archivo de ejemplo de cada banco).
- Acceso de solo lectura para la contadora.

**Fase 3 — Facturación electrónica**

- Facturas, boletas, notas de crédito y débito, guías de remisión (con transportistas frecuentes) y comunicaciones de baja vía APIsPERU, primero en beta.
- Certificado Digital Tributario gratuito de SUNAT y usuario secundario SOL para la API.
- Serie propia (F001) distinta de la de SEE-SOL; plazo de crédito por factura con aviso de vencimiento.
- Retención de 3% y detracción calculadas solas según el cliente y el tipo de venta.
