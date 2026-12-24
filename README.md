# Finanzas personales

Tarjetas de crédito disponibles en Cuentas y Configuración: línea, deuda inicial, compras categorizadas y pagos manuales parciales o totales desde cuentas propias. El saldo de cuentas se separa de la deuda; pagar la tarjeta no duplica el gasto. Solo últimos cuatro dígitos opcionales, sin vinculación bancaria ni cálculo de intereses/cuotas. Requiere migración 009.

Aplicación en español para registrar ingresos y gastos, planificar pagos, ahorrar y llevar hábitos con recompensas personales. Construida con Next.js, TypeScript y MySQL para el plan Hostinger Business existente, sin nuevos servicios de pago.

## Flujo de trabajo entre computadoras

**Desarrolla en local. Publica únicamente cuando el propietario lo pida expresamente para esa entrega.** Hostinger despliega automáticamente al actualizar `main` en GitHub. Aprobar una pantalla, guardar avances o cambiar de equipo no autoriza actualizar producción.

| Entorno | Dónde se trabaja | Qué se guarda |
|---|---|---|
| Desarrollo | [localhost](http://localhost:3000/login) en cada computadora | Código en `codex/flujo-local` y datos ficticios en `u519053982_finanzas_test` |
| GitHub | [Repositorio](https://github.com/EstefanoCarbajal/finanzas-personales) | Commits enviados a cada rama. Las credenciales y MySQL se gestionan aparte |
| Producción | [Finanzas Personales](https://finanzas.tuclickweb.com/) | Código de `main`, variables de hPanel y datos reales en `u519053982_finanzas_prod` |

### Instrucciones para otra IA

Lee [AGENTS.md](AGENTS.md), [acuerdos](docs/PROJECT_CONTEXT.md) e [historial](docs/STATUS.md). Comprueba la rama, los cambios locales y la última entrega antes de editar. Usa [QA](docs/QA.md) para pruebas con datos ficticios. Conserva los cambios ajenos. Si los documentos históricos discrepan, aplica el acuerdo vigente de desarrollo local.

| Petición del propietario | Acción |
|---|---|
| «Sincroniza desarrollo y levanta el proyecto en local» | Recuperar la rama de trabajo, validar la base de pruebas y abrir localhost. |
| «Desarrolla» o «muéstrame los cambios» | Implementar y probar en local. |
| «Guarda los avances» | Crear un commit local en desarrollo. |
| «Sube los avances a GitHub para seguir en otra PC» | Enviar la rama de desarrollo y confirmar el commit remoto. |
| «¿Qué falta publicar?» | Comparar la rama con `origin/main` y resumir cambios, pruebas y migraciones. |
| «Actualiza producción con estos cambios» | Publicar solo el alcance indicado y verificar el resultado. |
| «Revisa cómo volver a la versión anterior» | Explicar el plan. Revertir producción requiere una orden expresa. |

### Primera vez en otra computadora

Instala Git, Node.js 24 con npm y, si vas a usarlo, Codex. Inicia sesión en GitHub con acceso al repositorio. Los comandos son para PowerShell. En todas las computadoras y en GitHub se usan solo dos ramas. Desarrolla en `codex/flujo-local` y reserva `main` para producción. No crees ramas adicionales.

```powershell
Set-Location "$HOME\Documents"
git clone --branch codex/flujo-local https://github.com/EstefanoCarbajal/finanzas-personales.git
Set-Location finanzas-personales
git status -sb
npm ci
if (!(Test-Path .env.local)) { Copy-Item .env.example .env.local }
```

Abre esta carpeta en Codex. Completa `.env.local` con credenciales de **pruebas** obtenidas por un canal seguro. Consulta [Configurar la base de pruebas](#configurar-la-base-de-pruebas). Git ignora este archivo. No lo envíes por chat ni copies los valores de producción. Si cambió tu IP, revisa el acceso remoto de pruebas en Hostinger.

### Al retomar el trabajo en una copia existente

Desde la carpeta del proyecto, empieza por revisar el estado.

```powershell
git status -sb
git fetch origin
git branch -vv
```

Si hay cambios pendientes, revísalos y consérvalos al volver a `codex/flujo-local`. Antes de actualizar desde GitHub, guarda los avances en esa rama y comprueba que el árbol esté limpio.

```powershell
git switch codex/flujo-local
git pull --ff-only origin codex/flujo-local
```

Detente si falla algún paso. Si las ramas divergieron, compara los commits de ambos equipos y resuelve los conflictos sin descartar trabajo ni forzar el envío. Si cambió `package-lock.json`, detén el servidor local con Ctrl+C y ejecuta `npm ci`. Separa las mejoras independientes mediante commits en `codex/flujo-local`.

Para iniciar el servidor desde una copia nueva o sincronizada, sigue [Ejecutar localmente](#ejecutar-localmente).

### Guardar y continuar desde otra PC

Revisa los archivos, añade solo los que corresponden y sustituye el ejemplo por las rutas y el mensaje de tu tarea.

```powershell
git status -sb
git diff
git add -- README.md
git diff --cached
git commit -m "Documentar el flujo de trabajo"
```

El commit queda en esa PC. Para compartirlo, comprueba la rama y envíala a GitHub.

```powershell
$rama = git branch --show-current
if ($rama -cne 'codex/flujo-local') { throw 'Cambia a codex/flujo-local antes de continuar.' }
git push -u origin $rama
git rev-parse HEAD
git ls-remote origin "refs/heads/$rama"
```

Confirma que los dos identificadores coincidan. Anota rama, commit, pruebas y pendientes para quien continúe. Por ejemplo, en la oficina subes la rama el lunes y en casa la sincronizas el martes. Al terminar en casa, vuelve a enviarla antes de retomar en la oficina. No necesitas publicar para cambiar de PC.

### Pasar los cambios a main

**Solo con orden expresa de publicación.** La autorización vale para esa entrega. No fusionar una solicitud de cambios hacia `main`, desplegar desde hPanel ni cambiar datos o configuración de producción sin esa orden.

1. Desde la rama de desarrollo limpia, ejecuta `git fetch origin`, `git log --oneline origin/main..HEAD` y `git diff --stat origin/main...HEAD`. Revisa el contenido completo con `git diff origin/main...HEAD`. Excluye cambios ajenos al alcance, secretos y archivos generados accidentalmente.
2. Verifica la base de pruebas, ejecuta `npm test`, `npm run typecheck`, las pruebas de integración pertinentes y `npm run build`. Revisa de nuevo `git status -sb`. Detente ante fallos.
3. Si cambia el esquema, prueba la migración incremental en pruebas, comprueba el respaldo de producción y define el orden compatible con el despliegue automático. Git no migra MySQL. No reimportes la base completa ni uses datos reales en QA.
4. Si toda la rama está aprobada y permite avance directo, ejecuta **una línea cada vez**. Detente ante cualquier error. Si hay divergencias o trabajo sin aprobar, revisa el alcance en `codex/flujo-local` y vuelve a validarlo antes de actualizar `main`.

```powershell
$rama = git branch --show-current
if ($rama -cne 'codex/flujo-local') { throw 'La rama de origen debe ser codex/flujo-local.' }
git switch main
git pull --ff-only origin main
git merge --ff-only $rama
git log --oneline origin/main..HEAD
```

5. Confirma que el listado contiene solo lo autorizado. **El siguiente comando activa la publicación en Hostinger.**

```powershell
git push origin main
```

6. Comprueba el commit y el estado del despliegue en hPanel. Verifica el acceso, la redirección de visitantes sin sesión en `/privado` y `/demo`, la directiva `noindex` y la función modificada. Informa qué se comprobó y qué quedó pendiente. Si algo falla, revisa los registros y el impacto sobre MySQL antes de proponer una reversión. Al terminar, ejecuta `git switch codex/flujo-local`.

## Funciones de la aplicación

El acceso al panel y a la demo requiere una sesión válida.

| Área | Panel privado | Demo |
| --- | --- | --- |
| Resumen | Saldo acumulado, métricas mensuales, categorías, actividad y registro en modal. | Datos ficticios y registro en memoria. |
| Movimientos | Ingresos, gastos, transferencias, búsqueda, filtros y CSV. | Simulación en memoria con filtros y CSV. |
| Cuentas y categorías | Creación, nombres de cuenta editables y bajas sin vínculos; categorías con nombre/tipo/icono editables y eliminación sin movimientos/presupuestos/pagos. Tipo conservado si la categoría está en uso. | Altas, edición y bajas sin uso en memoria hasta recargar. |
| Categorías · Tus presupuestos | Límites mensuales en soles, avisos y detalle de gastos por categoría. | Alta, edición y eliminación en memoria hasta recargar. |
| Pagos futuros | Programar, confirmar o cancelar pagos. | Pagos ilustrativos sin confirmación persistente. |
| Metas y hábitos · Ahorro | Avance por meta, fecha opcional y vista previa del aporte antes de transferir entre cuentas. | Dos ejemplos, creación, edición, eliminación y aportes simulados en memoria. |
| Metas y hábitos · Rutina y recompensas | Hábitos iniciales/personalizados, puntos diarios y canjes con límite semanal. | Marcas, creación y canjes simulados. |
| Perfil | Seis avatares originales y temas, guardados por usuario en MySQL. | Selección solo en memoria. |

El registro público está cerrado. No hay verificación de correo ni recuperación automática de contraseña; queda por verificar la restauración del respaldo.

La demo usa ejemplos de noviembre de 2026 (hábitos: 11/11/2026), no la fecha actual. No escribe en MySQL ni persiste en el almacenamiento del navegador. Recargar restablece los ejemplos; los hábitos también se reinician al salir de su sección.

## Ejecutar localmente

Antes de ejecutar el servidor, el proceso de pagos o pruebas con MySQL, confirma que DB_NAME apunta a la base de pruebas. Para integración, TEST_DB_NAME debe tener el mismo valor. Si hay dudas, detente. Ambas computadoras comparten los datos ficticios de Hostinger. Evita procesos de pagos simultáneos.

```sh
npm ci
npm run dev
```

Abre [el acceso privado](http://localhost:3000/login) en el puerto que indique la terminal. Tras iniciar sesión puedes abrir [la demo](http://localhost:3000/demo). `/` redirige a `/privado`, que exige sesión. La navegación privada usa `?seccion=resumen|movimientos|cuentas|categorias|metas|pagos|tareas|configuracion`. Los enlaces anteriores con `seccion=planificacion` o `seccion=habitos` también abren Metas y hábitos. La demo navega en memoria.

Para compilar y ejecutar el build:

```sh
npm run build
npm run start
```

El build usa webpack. `next.config.mjs` permite `127.0.0.1` como origen adicional de desarrollo; reiniciar el servidor al modificar esa configuración.

## Configurar la base de pruebas

Copiar `.env.example` a `.env.local` **solo si el archivo privado no existe**. Completar las variables privadas de conexión sin imprimirlas ni añadirlas a Git. Para Hostinger, autorizar únicamente la IP pública necesaria y mantener `DB_SSL=true`, con validación de certificado.

La base autorizada es `u519053982_finanzas_test`. El servicio MySQL de Hostinger informa MariaDB 11.8.9; TLS e integración en ese motor constan como comprobados en [el historial](docs/STATUS.md). Esta actualización documental no volvió a conectarse al alojamiento. No reactivar la antigua instancia local de MariaDB en `.local-db`.

Las primeras ocho migraciones constan como aplicadas exclusivamente a la base de pruebas (001–006: historial inicial; 007: 14/11; 008: 15/11/2026):

| Migración | Contenido |
| --- | --- |
| 001_private_finances.sql | Usuarios, sesiones, límites de login, cuentas, categorías y movimientos. |
| 002_planning.sql | Presupuestos y pagos programados. |
| 003_goals.sql | Metas y aportes. |
| 004_habits_rewards.sql | Hábitos, marcas, recompensas y canjes. |
| 005_profile_avatar.sql | Preferencias de avatar por usuario. |
| 006_avatar_validation.sql | Rechazo de avatar vacío, incluso sin modo SQL estricto. |
| 007_account_order.sql | Posición persistente de las cuentas. |
| 008_category_icons.sql | Iconos opcionales de categorías y catálogo validado por CHECK. |

Para una instalación nueva en una base exclusiva, `npm run db:migrate` aplica las migraciones pendientes. Comprueba SHA-256 y bloqueo de ejecución; no editar migraciones aplicadas ni checksums. Conservar finales LF según `.gitattributes`. DDL autoconfirma y un fallo parcial requiere revisión antes de reintentar. No ejecutar sobre bases de otros sitios.

La cuenta inicial del proyecto ya existe. Solo en una instalación sin usuarios, definir temporalmente `INITIAL_USER_EMAIL` e `INITIAL_USER_PASSWORD` (12–128 caracteres) y ejecutar `npm run db:create-user`. Retirar la contraseña inicial después de comprobar acceso; no usar ese comando para recrear una cuenta existente.

## Arquitectura y reglas

- Next.js 16.4.6, React/React DOM 19.3.1, TypeScript y `mysql2/promise`; versiones resueltas en `package-lock.json`.
- App Router en `src/app`; autenticación y pool en `src/server`; lógica/persistencia en `src/lib`; vistas y controles compartidos en `src/components`. Server Actions privadas validan sesión y revalidan el panel.
- MySQL solo desde servidor, con consultas parametrizadas, propietario tomado de la sesión y referencias compuestas entre datos del mismo usuario.
- Contraseñas con scrypt; sesiones opacas de siete días con hash en MySQL, cookie HttpOnly/SameSite=Lax y revocación al salir. En producción: HTTPS, cookie Secure y prefijo `__Host-`. Límites de intentos persistentes por correo y global.
- PEN, formato `es-PE` y fechas de negocio en America/Lima. Importes positivos DECIMAL(13,2); reglas y acumulados privados con cadenas decimales y céntimos BigInt.
- Transferencias y aportes de ahorro no suman ingresos ni gastos. Pagos futuros no alteran saldos hasta confirmarse; confirmar crea un solo gasto de forma transaccional. Movimientos y aportes rechazan reenvíos duplicados.
- El saldo del Resumen es acumulado; métricas, categorías y actividad corresponden al mes seleccionado. Hábitos: 10 puntos por hábito/día, hoy y seis días anteriores; canjes con saldo suficiente y máximo uno por semana ISO. Los puntos no tienen equivalencia monetaria.
- Identidad propia con koala SVG, Nunito local con licencia OFL y seis temas por avatar; teclado, foco visible y movimiento reducido. Sin solicitudes del visitante a Google Fonts.

## Historial de validación y comprobaciones locales

El detalle reproducible está en [docs/QA.md](docs/QA.md); las fechas y resultados por entrega, en [docs/STATUS.md](docs/STATUS.md).

**Realizado y documentado:** build/typecheck en entregas de código; QA privado inicial y módulos persistentes con usuarios ficticios; integración de permisos, dinero, acceso, planificación, metas y hábitos; integración específica de perfil; QA de rediseños en demo e inspección del CSV descargado. Las siete pruebas locales pasaron en la auditoría documental del 13/11. Estos resultados no equivalen a una nueva ejecución completa ni aprueban producción.

**Pendiente en la revisión de noviembre de 2026:** QA autenticado de los rediseños recientes, sus estados de espera/error y logout; sidebar con zoom elevado; apertura del CSV en Excel; Node 24/Hostinger; respaldo/restauración, recuperación de acceso y HTTPS/cookies del despliegue.

Al cambiar código:

```sh
npm run build
npm run typecheck
npm test
```

`npm test` ejecuta las pruebas locales, sin conexión a MySQL. Si cambian reglas monetarias, permisos o persistencia, ejecutar/ampliar la integración relevante. `npm run test:integration` ejecuta la suite definida en package.json; requiere `TEST_DB_NAME` idéntico a `DB_NAME` y crea/limpia identidades ficticias. Usar exclusivamente la base de pruebas. No hay script lint ni suite automatizada de navegador configurados.

## Crear usuarios adicionales

Solo el administrador puede crear usuarios en Configuración → Usuarios, confirmando con su contraseña actual.

La migración 017 concede administración a la cuenta existente únicamente cuando hay una sola. En una instalación nueva, ejecutar migraciones y luego db:create-user crea la primera cuenta administradora. Ese comando sigue sin servir para crear usuarios adicionales.

En Configuración → Usuarios, el administrador también ve el directorio y puede editar el correo o asignar una nueva contraseña a usuarios normales. Guardar revoca las sesiones de ese usuario. Eliminar requiere la contraseña del administrador y escribir el correo del usuario: borra permanentemente su cuenta y todos sus datos. Las cuentas administradoras están protegidas; la cuenta propia se modifica desde Acceso y seguridad.
