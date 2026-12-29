# Finanzas personales

Aplicación privada en español para gestionar cuentas, movimientos, presupuestos, pagos, ahorro, hábitos y tareas. Usa Next.js, TypeScript y MySQL en el plan Hostinger Business existente.

| Para… | Consulta |
| --- | --- |
| Retomar el trabajo y conocer los pendientes | [Estado del proyecto](docs/STATUS.md) |
| Entender el menú, los movimientos, los saldos y las proyecciones | [Contexto y reglas](docs/PROJECT_CONTEXT.md) |
| Configurar el equipo y ejecutar la aplicación | [Flujo de trabajo](#flujo-de-trabajo-entre-computadoras) y [arranque local](#ejecutar-localmente) |
| Probar sin tocar datos reales | [Guía de QA](docs/QA.md) |
| Trabajar con un agente de desarrollo | [Instrucciones del proyecto](AGENTS.md) |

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
git branch --show-current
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
2. Verifica la base de pruebas, ejecuta `npm test`, las pruebas de integración pertinentes, `npm run build` y después `npm run typecheck`. Revisa de nuevo `git status -sb`. Detente ante fallos.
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

El [mapa del panel](docs/PROJECT_CONTEXT.md#acceso-y-navegación) detalla las siete opciones del menú y la vista de Movimientos. El Resumen separa PEN y USD, permite explorar meses futuros y muestra los gráficos de ingresos y gastos por categoría juntos. Cuentas distingue dinero libre, reservas, ajustes y deuda de tarjetas.

Para abrir **Movimientos**, entra en **Resumen** y pulsa **Ver todos** en la lista de movimientos. Desde allí puedes buscar, filtrar y exportar el historial a Excel. **Volver al resumen** conserva el último período elegido. El enlace directo `/privado?seccion=movimientos` sigue disponible.

Un movimiento con fecha futura cuenta desde el día indicado en Lima. Un pago pendiente genera el gasto al confirmarse o procesarse automáticamente. [Elige una sola vía para cada operación](docs/PROJECT_CONTEXT.md#dos-formas-de-planificar-una-operación) para evitar duplicados.

## Ejecutar localmente

**Antes de iniciar la aplicación, el proceso de pagos o pruebas con MySQL**, comprueba que `DB_NAME` sea `u519053982_finanzas_test`. Para integración y QA privado, confirma también `TEST_DB_NAME` con el mismo valor. Si falta la configuración, sigue [Configurar la base de pruebas](#configurar-la-base-de-pruebas).

`npm run dev` y `npm run start` arrancan Next.js y el [proceso de pagos automáticos](scripts/serve-with-payments.mjs). Las computadoras comparten la base de pruebas. Evita ejecutar varios procesos a la vez. `npm run payments:worker` lo inicia por separado y `npm run payments:run` ejecuta una sola pasada.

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

El [directorio de migraciones](migrations) contiene 29 archivos SQL de 001 a 028, con dos archivos distintos de prefijo 013. Conservar ambos nombres. La 027 añade categorías de tareas y la 028 registra ajustes de saldo. Consultar el [estado por entorno](docs/STATUS.md) antes de asumir que una migración está aplicada.

Para una instalación nueva en una base exclusiva, `npm run db:migrate` aplica las migraciones pendientes. Comprueba SHA-256 y bloqueo de ejecución; no editar migraciones aplicadas ni checksums. Conservar finales LF según `.gitattributes`. DDL autoconfirma y un fallo parcial requiere revisión antes de reintentar. No ejecutar sobre bases de otros sitios.

La cuenta inicial del proyecto ya existe. Solo en una instalación sin usuarios, definir temporalmente `INITIAL_USER_EMAIL` e `INITIAL_USER_PASSWORD` (12–128 caracteres) y ejecutar `npm run db:create-user`. Retirar la contraseña inicial después de comprobar acceso; no usar ese comando para recrear una cuenta existente.

## Arquitectura y reglas

- [Dependencias y comandos](package.json) con Next.js 16.5.3, React 19.3.1, TypeScript, mysql2 y ExcelJS. Instalar con `npm ci` respetando el lockfile.
- [App Router](src/app) organiza páginas y acciones autenticadas. [Servidor](src/server) gestiona sesión y conexión. [Lógica de negocio](src/lib) concentra reglas y persistencia. [Componentes](src/components) comparte vistas entre panel y demo.
- El acceso a MySQL se limita al servidor. Las operaciones privadas obtienen el propietario de la sesión. La demo exige sesión y simula sus cambios en memoria.
- Al cambiar código, ejecutar `npm run build`, `npm run typecheck` y `npm test`. Consultar [QA](docs/QA.md) para integración y navegador. Registrar resultados y pendientes en [Estado](docs/STATUS.md).

## Crear usuarios adicionales

Solo el administrador puede crear usuarios en Configuración → Usuarios, confirmando con su contraseña actual.

La migración 017 concede administración a la cuenta existente únicamente cuando hay una sola. En una instalación nueva, ejecutar migraciones y luego db:create-user crea la primera cuenta administradora. Ese comando sigue sin servir para crear usuarios adicionales.

En Configuración → Usuarios, el administrador también ve el directorio y puede editar el correo o asignar una nueva contraseña a usuarios normales. Guardar revoca las sesiones de ese usuario. Eliminar requiere la contraseña del administrador y escribir el correo del usuario: borra permanentemente su cuenta y todos sus datos. Las cuentas administradoras están protegidas; la cuenta propia se modifica desde Acceso y seguridad.
