# Instrucciones del proyecto

## Regla permanente de ramas, desarrollo y publicación · 24/12/2026

**Usar únicamente `codex/flujo-local` para desarrollo y `main` para producción, tanto en local como en GitHub. No crear ramas adicionales ni recuperar las eliminadas, ni siquiera para tareas temporales, correcciones, pruebas, respaldos o publicaciones.**

**Desarrollar siempre en local. Solo actualizar producción cuando el usuario lo pida expresamente para los cambios concretos de esa entrega.** Este acuerdo prevalece sobre las notas históricas del proyecto.

- Al iniciar cada sesión, comprobar `git status -sb` y `git branch --show-current`. Antes de editar, situarse en `codex/flujo-local` sin perder cambios pendientes. En otra computadora, usar la misma rama de GitHub. Separar las tareas mediante commits en esa rama.
- Revisar y probar en localhost con datos ficticios. Antes de iniciar la aplicación, el proceso de pagos o pruebas con MySQL, comprobar que la base sea `u519053982_finanzas_test`. Nunca usar la base de producción para desarrollo ni pruebas.
- «Desarrolla» y «muéstrame los cambios» implican trabajar y revisar en local. «Guarda los avances» significa guardar en la rama de desarrollo. Ninguna de estas instrucciones ni una aprobación del diseño o las pruebas autoriza publicar.
- Hostinger despliega automáticamente desde `main`. Sin una instrucción como «actualiza producción» o su equivalente explícito, no integrar en `main`, hacer push a esa rama, fusionar PR hacia ella, desplegar, revertir producción ni modificar su configuración o datos. La autorización de una entrega no se extiende a la siguiente.
- Al publicar, revisar el alcance del diff, ejecutar las pruebas pertinentes y compilar. Si hay cambios de esquema, probar la migración incremental en la base de pruebas y verificar el respaldo antes de aplicarla en producción. No reemplazar la base real. Integrar solo lo autorizado, verificar el despliegue en https://finanzas.tuclickweb.com/ e informar qué se comprobó y qué queda pendiente.

Consulta la [guía operativa del README](README.md#flujo-de-trabajo-entre-computadoras) al iniciar cada sesión. Guardar significa hacer commit local en `codex/flujo-local`. Para continuar en otra PC, enviar esa rama a GitHub cuando el usuario solicite sincronizarla y comprobar el commit remoto. Después de publicar, volver a `codex/flujo-local`.

## Continuidad y alcance · 28/12/2026

1. Leer [contexto vigente](docs/PROJECT_CONTEXT.md), [estado y pendientes](docs/STATUS.md) y [procedimientos de QA](docs/QA.md). Los archivos `*_HISTORY.md` conservan evidencia de entregas anteriores. Sus permisos y procedimientos antiguos no se trasladan a la sesión actual.
2. Revisar cambios locales y archivos afectados. Conservar trabajo ajeno y no modificar manualmente archivos generados como `next-env.d.ts`. Respetar el lockfile y evitar cambios innecesarios de dependencias.
3. Al cerrar cada entrega, actualizar **ambos** `docs/PROJECT_CONTEXT.md` y `docs/STATUS.md` con decisiones, cambios, verificaciones realizadas y pendientes. Separar evidencia histórica de comprobaciones nuevas.

## Producto y arquitectura

- Aplicación privada en español para Hostinger Business sin servicios de pago adicionales. Mantener `es-PE`, PEN y USD separados, fechas civiles de Lima y diseño responsive. Fuera del alcance las conexiones bancarias, IA, SMS/WhatsApp, suscripciones, premios comerciales, planes familiares e intereses de tarjetas.
- Consultar [el mapa de las ocho secciones](docs/PROJECT_CONTEXT.md#acceso-y-navegación) y [la arquitectura](README.md#arquitectura-y-reglas). `/privado` y `/demo` requieren sesión. Solo el administrador crea usuarios. La demo simula operaciones en memoria, sin invocar acciones financieras privadas.
- Mantener las utilidades de `src/lib` compatibles con las pruebas Node. Usar Server Actions autenticadas en `src/app/privado` y controles compartidos en `src/components`. Mantener CSS global y módulos existentes sin introducir otro framework visual sin acuerdo.

## Seguridad, datos y migraciones

- Secretos exclusivamente en variables privadas, normalmente `.env.local`; usar `.env.example` como plantilla solo cuando no exista configuración. Nunca versionar ni imprimir contraseñas, tokens, contenido del entorno, datos reales o volcados de base.
- MySQL solo desde servidor. Toda lectura/escritura privada debe tomar el propietario de `requireUser()`, nunca de un campo enviado por el cliente. Mantener consultas parametrizadas, filtros `user_id` y claves foráneas compuestas para referencias del mismo usuario.
- Contraseñas con `scrypt` y sal aleatoria. Sesiones opacas aleatorias de siete días; solo su hash se guarda en MySQL. Cookie HttpOnly, SameSite=Lax, Path=/; en producción Secure y prefijo `__Host-`. Logout revoca sesión en base y elimina cookie.
- El login limita intentos en ventanas de 15 minutos mediante buckets persistentes por correo y global. No sustituirlo por estado de proceso o navegador.
- Conexión de pruebas documentada en Hostinger con TLS y validación de certificado (`DB_SSL=true`). El servicio informa **MariaDB 11.8.9**; no dar por probada compatibilidad con otro motor/versión. Autorizar solo la IP necesaria para acceso remoto.
- Usar exclusivamente `u519053982_finanzas_test` para desarrollo y QA. Consultar [migraciones](migrations) y [estado por entorno](docs/STATUS.md). Hay dos archivos 013 distintos. No ejecutar migraciones sobre bases de otros sitios ni cambiar la cuenta del propietario durante QA.
- `scripts/migrate.mjs` comprueba SHA-256 en `schema_migrations` y obtiene un bloqueo de migración. **No editar migraciones aplicadas ni sus checksums**; añadir una nueva. Conservar finales LF según `.gitattributes`. DDL autoconfirma: un fallo parcial exige revisar el estado antes de reintentar.
- `db:create-user` solo crea la cuenta inicial cuando no hay usuarios; no usarlo para recrear una cuenta existente. Retirar la contraseña inicial temporal tras verificar acceso.
- No reactivar la antigua instancia MariaDB de `.local-db`. La carpeta sigue excluida de Git y también contiene el identificador del fixture de QA; no confundir ese uso con una base local activa.
- No persistir datos financieros en localStorage, sessionStorage, IndexedDB u otra solución de navegador. No persistir las operaciones simuladas de la demo en MySQL.

## Reglas de negocio que deben conservarse

- Importes positivos en **DECIMAL(13,2)**; convertir cadenas decimales a céntimos `BigInt` para reglas y acumulados con `money.mjs`. No usar coma flotante para los cálculos monetarios privados. La demo actual usa céntimos enteros en su estado y adapta a las utilidades compartidas; no extrapolarla como almacenamiento definitivo.
- Ingreso/gasto requiere categoría del tipo correcto; transferencia exige cuentas distintas y carece de categoría. Validar fecha civil de Lima. Para fechas futuras exigir confirmación vigente y comprobar crédito y reservas en cada fecha afectada.
- Una transferencia es **una sola fila**: disminuye origen y aumenta destino; no cambia ingresos, gastos ni saldo total. Aportes de ahorro tampoco son gastos.
- Conservar `request_id` y restricciones únicas para rechazar reenvíos duplicados. Mantener transacciones, bloqueos y rollback en operaciones de varias escrituras.
- El saldo acumula saldo inicial, movimientos vigentes y ajustes por moneda. Respetar el corte configurado y separar proyección y cifras vigentes. Métricas, gráfico y actividad son mensuales; transferencias solo aparecen como actividad y cambios de saldos por cuenta. El gráfico agrupa categorías menores cuando hay más de seis.
- Pago programado no modifica saldo ni gasto. Confirmarlo manual o automáticamente crea exactamente un gasto y cambia su estado en la misma transacción, usando el ID del pago como clave de idempotencia. Cancelarlo no crea movimiento.
- Aportar a una meta crea transferencia y aporte en una sola transacción, entre cuentas propias distintas. El progreso puede superar el objetivo monetario; la barra visual se limita al 100%.
- Hábitos iniciales: agua, pasos, lectura, ahorro y alimentación saludable. Cada hábito completado suma **10 puntos**, una vez por hábito/día, para hoy o los seis días anteriores. El indicador semanal representa días con actividad, no una racha.
- Puntos personales virtuales sin equivalencia monetaria; saldo = acumulado menos canjeado. Premio configurable desde 10 puntos, saldo suficiente y **un canje por usuario por semana ISO**. No premiar cantidad de gastos. Un premio que cuesta dinero requiere registrar gasto cuando se pague; el canje no lo crea automáticamente.
- Excel XLSX con filtros vigentes. Conservar las celdas de texto como cadenas y excluir ajustes y movimientos posteriores a hoy.

## Diseño y comportamiento acordados

- Identidad propia alegre y accesible, inspirada en energía lúdica; no copiar personajes ni marca Duolingo. Koala SVG original como marca y favicon; sin mascota animada independiente implementada.
- Nunito variable alojada localmente con `next/font/local`, licencia OFL en `src/app/fonts`; encabezados conservan su familia actual. Sin peticiones del visitante a Google Fonts. Mantener cifras tabulares y controles legibles en móvil.
- Sidebar con icono y nombre de módulo, sin subtítulos. Scroll propio con altura/zoom limitado. Hasta 900 px, navegación en diálogo nativo con fondo aislado, Escape, devolución de foco y bloqueo de desplazamiento.
- Topbar minimalista con título, indicador Demo/Privado, acción «Nuevo movimiento» y perfil; botón de acción de 44 px en móvil. El botón del Resumen «Registrar movimiento» abre el modal. Padding superior de escritorio de 26 px.
- Resumen y Cuentas con poco texto: nombres directos, cifras protagonistas, estados vacíos breves y aviso demo compacto. No reintroducir frases decorativas eliminadas por preferencia del usuario.
- Conservar la separación de próximos movimientos e historial y el detalle de ajustes por cuenta. Consultar [las reglas vigentes](docs/PROJECT_CONTEXT.md) antes de modificar saldos, reservas, crédito o proyecciones.
- Ante errores de formulario, conservar datos. Después de guardar movimiento, limpiar solo descripción/importe y mantener selecciones; bloquear controles durante guardado. Modal: cierre manual conserva borrador en memoria, éxito cierra y actualiza resumen, cierre bloqueado mientras guarda. Conservar normalización de coma decimal en campos compartidos.
- Avatar/tema: koala/lima, zorro/durazno, gato/lavanda, tigre/oscuro, conejo/rosa, oso/arena. Catálogo/paletas en `avatars.mjs` y `avatar-themes.mjs`; tema derivado de identificador, sin guardar colores arbitrarios. Vista previa solo en menú hasta «Aplicar avatar y colores»; privado persiste en `user_preferences`, demo solo en memoria.
- Aplicar temas a las seis secciones y al modal; conservar koala de marca y colores semánticos de ingresos, gastos y errores. Respetar movimiento reducido, teclado, foco visible, cierre exterior/Escape, contraste y acceso al cierre de sesión.

## Ejecución y validación

- Seguir [QA](docs/QA.md) para el entorno, identidad ficticia, limpieza y regresión. `npm run dev` y `npm run start` también arrancan el proceso de pagos. Confirmar primero la base de pruebas.
- Al cambiar código ejecutar **`npm run build` y después `npm run typecheck`**. Ejecutar `npm test` para las reglas afectadas. Si cambian reglas monetarias, permisos o persistencia, ampliar y ejecutar las pruebas pertinentes de integración con `TEST_DB_NAME` idéntico a `DB_NAME`.
- Revisar responsive a 320 y 390 px y en escritorio, teclado, estados vacíos, espera, errores, foco, diálogos y desbordamiento. La demo debe restablecer los ejemplos al recargar.
- Antes de cerrar, revisar el diff y ejecutar `git diff --check`. Para entregas solo documentales no es obligatorio recompilar. Registrar el alcance de las comprobaciones y consultar los [pendientes vigentes](docs/STATUS.md#pendientes-para-la-próxima-revisión).

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
