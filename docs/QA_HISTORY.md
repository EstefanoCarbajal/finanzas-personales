> **Archivo histórico hasta el 24/12/2026.** Las instrucciones, permisos y resultados corresponden a sus fechas. Consulta la [guía vigente](QA.md) antes de actuar.

# Verificación y pendientes de QA

## Registro desde login · 23/11/2026

- Prueba de validación e integración específica aprobadas con base exclusiva de pruebas TLS y usuario ficticio limpiado; cubren duplicados concurrentes, hash, ausencia de permisos de administración, estado inicial, login/logout y límite persistente por correo. El contador global de prueba expira por ventana; no se eliminó un bucket compartido.
- Pendiente QA de navegador: alternar registro/login, teclado, mensajes de error/espera, 320/390 px y escritorio, registro y entrada con identidad ficticia y limpieza posterior. No hay verificación de correo ni recuperación automática; no considerar el registro listo para producción por estas pruebas.

## Cuentas y alcancías · 19/11/2026

- Acceso: Cuentas → pulsar tarjeta o Enter → detalle con movimientos como origen/destino y hasta cuatro alcancías. Las tarjetas de crédito conservan su flujo. Crear una alcancía reserva saldo libre; liberar con confirmación lo devuelve a libre. La fecha de Lima solo recuerda cuándo usarlo. El detalle reutiliza búsqueda/mes/tipo y Excel, sin editar desde esta vista.
- Pruebas nuevas: tests/piggybanks.test.mjs (3) y tests/piggybanks-integration.mjs (5 escenarios + contenedor), todas correctas. Integración incluye carreras de cinco altas y gasto contra reserva, precisión, permisos, PEN/USD, idempotencia tras liberar, CHECK 1–4 y rollback de movimientos/ediciones/borrados/pagos/aportes. Migración 015 aplicada solo en base de pruebas con TLS. test:integration ahora incluye el archivo nuevo.
- Resultados de suites: npm test 28/31 por los tres fallos históricos documentados; integración completa 21/23 contando contenedores, con una aserción de totales anterior a byCurrency y su contenedor como fallos. Build final y typecheck posterior correctos. No confundir estos fallos de expectativas con una suite completamente aprobada.
- Navegador demo: cuatro espacios y límite, importe con coma, fecha persistida en memoria, exceso de saldo conservando datos, borrador/Escape/foco, liberación y cuenta vacía aislada; recarga restablece ejemplos. Privado: identidad desechable independiente, ingreso/transferencia ficticios, historial Ahorros con solo transferencia recibida, reserva S/ 45.50 de S/ 100, fecha/recordatorio, espera con controles bloqueados, recarga conservando reserva, rechazo de S/ 55 frente a S/ 54.50 libres, cancelar/liberar y logout. Orden por teclado/Enter/regreso verificado. Fixture y datos eliminados; cleanup de ui-fixture ahora incluye alcancías y claves de idempotencia.
- Visual: 1440 px escritorio claro y tigre oscuro, 390 px formulario con error, 320 px detalle/confirmación, sin desbordamiento medido en escenarios revisados. Consola capturada sin errores; viewport restaurado. Durante QA se corrigieron recogida de fecha, color del título y foco al guardar/liberar. Pendientes: táctil/arrastre, movimiento reducido/accesibilidad exhaustivos, demás paletas y exportación de cuenta abierta en Excel. Sin publicación ni datos reales.

## Categorías independiente · 19/11/2026

- Nueva ubicación privada: /privado?seccion=categorias; acceso debajo de Cuentas en el sidebar de escritorio/móvil. Cuentas contiene únicamente la billetera. Componentes y acciones de categorías reutilizados.
- QA nuevo de demo: alta ficticia, conservación entre secciones, reinicio al recargar, navegación móvil y revisión visual a 1440/390/320 px; sin desbordamiento medido tras permitir envolver el encabezado a 320 px. Build/typecheck y seis pruebas locales de categorías aprobados; consola capturada sin errores.
- Pendiente comprobar esta navegación y las mutaciones con fixture privado, edición/eliminación en la nueva ubicación, teclado exhaustivo y demás temas. No se ejecutó integración remota ni se accedió a datos reales.


## Gestión de tarjetas · 16/11/2026

- Edición de nombre/línea/últimos dígitos y eliminación protegida disponibles desde el lápiz, en billetera y Configuración. Deuda inicial inmutable; solo borrar sin apertura ni referencias. Integración específica ampliada aprobada con dos usuarios ficticios limpiados: aislamiento, límites/duplicados, historial, deuda cero y concurrencia edición/compra. Suite local 25/26 con fallo previo fox: deep/accent.
- Demo: duplicado conserva datos; editar actualiza nombre/línea/dígitos y disponible; cancelar/eliminar vacía y devolución de foco correctos. Recarga restaura ejemplos. Inspección escritorio claro, confirmación a 320 px y editor oscuro a 390 px, medidas sin desbordamiento y consola sin errores capturados. Viewport restaurado.
- Pendiente privado en navegador con fixture, espera/error reales, rechazo de eliminación usada en demo, cierre exterior y accesibilidad exhaustiva. No hubo integración general ni publicación nuevas.


## Tarjetas de crédito · 15/11/2026

- Migración 009 aplicada en base exclusiva con TLS. Integración completa de ocho archivos: 16 comprobaciones aprobadas, con usuarios ficticios limpiados. Crédito cubre compras, deuda inicial, pagos parciales, propietario, duplicados, sobrepago/sobrelímite, rollback en edición/eliminación, restricciones SQL y concurrencia. Suite local 24/25: tres nuevas de crédito pasan; fallo previo fox: deep/accent continúa.
- Demo: compra S/ 120.50 sin disminuir efectivo; pago S/ 50.25 reduce efectivo y deja deuda S/ 70.25, sin segundo gasto. Sobrepago rechazado conservando entrada. Alta con deuda inicial, navegación entre módulos y reinicio al recargar comprobados. Inspección clara/oscura de tarjetas y formulario, medidas a 320/390 px sin desbordamiento y consola sin errores capturados; viewport restaurado.
- Pendiente QA privado ficticio en navegador de alta, compra/pago, edición/eliminación, espera/error y recarga; teclado completo, movimiento reducido y resto de temas. Intereses, cuotas, cierres/vencimientos, devoluciones y gestión posterior de línea/tarjetas no están implementados. Los pagos registrados son apuntes manuales, sin ejecutar transacciones bancarias.


## Actualización: editar/eliminar cuentas · 15/11/2026

- Pruebas nuevas: `tests/accounts.test.mjs` (3) y `tests/accounts-integration.mjs` (1 con dos usuarios ficticios). Suite local nueva: 16/17; persiste `fox: deep/accent`. Integración específica aprobada en base de pruebas con TLS y limpieza comprobada: propietario, nombres/no-op/duplicados, eliminación de vacías y rechazo por movimientos origen/destino incluso a saldo cero, metas y pagos. Esta integración se añadió a `test:integration`; no se ejecutó toda la suite conjunta.
- QA demo: opciones no reordenan tarjetas; editar conserva datos ante duplicado y actualiza nombres del historial sin cambiar saldos. Cuenta usada no se elimina; cancelar conserva cuenta vacía y confirmar la elimina. Escape devuelve foco; borrar libera scroll y enfoca otra tarjeta. Crear cuenta después de borrar, ordenar con teclado, editar en móvil y arrastrar desde tarjeta funcionan.
- Menús y diálogos claros en escritorio y oscuros a 320/390 px inspeccionados; medidas sin desbordamiento horizontal ni errores de consola capturados. Build/typecheck finales correctos. Pendientes QA privado ficticio, espera/error reales, otras paletas y táctil. Sin migraciones ni publicación nuevas.

## Actualización: gestión de categorías · 15/11/2026

- Tres pruebas nuevas en category-management.test.mjs aprobadas; suite local 21/22 con fallo histórico `fox: deep/accent`. Integración category-management-integration.mjs y general ejecutadas juntas: 10/10 aprobadas con TLS en base exclusiva autorizada, usuarios ficticios y limpieza. Incluyen propiedad, duplicados, cambio de tipo/borrado usado, historial intacto y carrera con presupuesto. Primer fallo por marcador SQL introducido durante adaptación corregido antes de repetir ambas con éxito. Build/typecheck correctos.
- Demo: editar nombre refleja historial sin cambiar importes; tipo/borrado usado bloqueados; categoría sin uso cambia nombre/tipo/icono y se elimina tras confirmar. Errores conservan entrada, foco inicial en Conservar, Escape cierra y eliminación devuelve foco a otra tarjeta. Recarga restaura ejemplos. Editor claro escritorio/320 px y oscuro 390 px, diálogo claro 320 px; sin desbordamiento medido a 320/390 px ni errores de consola capturados. Viewport restaurado. QA privado de interfaz, espera/error reales y accesibilidad exhaustiva pendientes.

## Actualización: iconos de categorías · 15/11/2026

- Nueva cobertura en `tests/category-icons.test.mjs` (3 pruebas) y `tests/category-icons-integration.mjs` (1 prueba con dos usuarios ficticios). La suite local suma 14 pruebas: resultado nuevo 13/14, con fallo histórico `fox: deep/accent`. `test:integration` incluye ahora general, perfil, orden de cuentas e iconos; en esta entrega solo se ejecutó la integración específica de iconos y pasó con limpieza comprobada.
- Migración 008 aplicada a la base exclusiva de pruebas con nombre/TLS confirmados. Integración exige DB_NAME = TEST_DB_NAME = `u519053982_finanzas_test` y DB_SSL=true. Cobertura: crear/leer/editar icono, mismo valor, dueño ajeno, duplicado, valor inválido en aplicación y SQL, categorías antiguas null y sin efectos en movimientos/saldos.
- QA de demo: crear Mascotas con huella, rechazar duplicado conservando campos, cambiar icono a Viajes y conservar al navegar; crear categoría de ingreso y reiniciar ejemplos al recargar. Selección nativa por flechas, foco inicial/restaurado, escritorio claro, 390 px claro y 320 px oscuro; sin desbordamiento medido a 320/390 px ni errores de consola capturados. Build/typecheck finales correctos en Node 24.21.0 local.
- Pendiente repetir en interfaz privada con fixture aislado, incluidos espera/error y recarga; vacíos, resto de temas y accesibilidad completa. No hubo QA privado de navegador ni nueva integración conjunta de todas las suites. Node 24 en Hostinger y preparación de producción siguen pendientes.

Documento reconciliado al **13/11/2026** con AGENTS.md, código, scripts y [STATUS.md](STATUS.md). Los resultados siguientes proceden de las entregas indicadas; esta actualización documental no repite las pruebas de navegador, integración remota ni compilación. La aplicación sigue sin publicar y sin autorización para datos financieros reales.

## Evidencia disponible

| Área | Pruebas realizadas y documentadas | Límite / pendiente |
| --- | --- | --- |
| Build y tipos | Build y typecheck correctos en entregas de código, incluido perfil del 13/11; historial local con Node 26.13.0. | No ejecutados de nuevo para esta edición documental. Node 24 y Hostinger pendientes. |
| Pruebas locales | Siete aprobadas en la auditoría documental del 13/11: dinero, transferencias, fechas, contraseñas, catálogo/perfil y contraste de paletas. | No prueban navegador ni base real. No se repitieron en esta continuación documental. |
| Acceso privado inicial | Login/logout HTTP, redirección anónima, persistencia y escenario monetario en navegador, finalizado el 11/11 con usuario ficticio. | No valida logout/perfil después de los rediseños recientes. |
| Integración general | Historial aprobado en MariaDB 11.8.9 de Hostinger: propiedad, precisión, transferencias, duplicados, restricciones, sesiones/límites, planificación, metas y hábitos. Fixtures limpiados. | No consta reejecución conjunta de toda la suite tras añadir perfil. No equivale a auditoría exhaustiva de seguridad. |
| Perfil persistente | Integración específica aprobada el 13/11: dos propietarios, lectura/actualización independiente, valores inválidos, propietario inexistente y cascada. Fixtures limpiados. | Interacción y guardado visual con sesión privada pendientes. |
| Módulos privados iniciales | QA histórico de creación de cuentas/categorías, resumen mensual, presupuestos/pagos, metas/aportes y hábitos/canjes. | Revisión autenticada de los formularios y vistas rediseñados pendiente. |
| Demo y rediseños | QA del 11–13/11 de resumen, movimientos, cuentas, hábitos, navegación, modal y seis temas; 320/390 px y escritorio según entrega, sin desbordamiento de página. | Evidencia de demo; no sustituye pruebas autenticadas. Sidebar con zoom elevado pendiente. |
| CSV | Archivo descargado inspeccionado con filtros: transferencia, fecha, importe y cuentas correctos; búsqueda vacía y exportación deshabilitada comprobadas. | Apertura y comportamiento en Excel pendientes. |
| Producción | TLS remoto de la base de pruebas documentado y migraciones 001–006 registradas como aplicadas. | Sin despliegue; faltan restauración, recuperación de acceso, entorno Node y HTTPS/cookies de producción. |

Los antiguos recuentos de cuatro pruebas locales y cinco escenarios remotos describían la primera entrega. La suite actual se detalla abajo; su existencia no implica una ejecución nueva.

## Comandos y cobertura automatizada actual

Tras cambios de código, ejecutar build antes de typecheck para disponer de tipos generados:

```sh
npm run build
npm run typecheck
npm test
git diff --check
```

`npm test` ejecuta `tests/*.test.mjs`, sin base de datos:

| Archivo | Cobertura | Pruebas |
| --- | --- | --- |
| money.test.mjs | Precisión y límite DECIMAL(13,2); conservación de saldo en transferencias; validación de importes/fechas/cuentas iguales. | 3 |
| password.test.mjs | Sales distintas y verificación de contraseña. | 1 |
| profile.test.mjs | Catálogo, validación, consultas por propietario y compatibilidad del tigre con preferencias antiguas. | 3 |
| avatar-theme.test.mjs | Contraste de las seis paletas y superficies/mensajes semánticos del modo oscuro. | 2 |

`npm run test:integration` ejecuta **dos archivos**: `tests/integration.mjs` (una prueba contenedora con ocho subpruebas) y `tests/profile-integration.mjs` (una prueba de perfil). No confundir pruebas contenedoras con escenarios independientes al informar recuentos.

El archivo general cubre límites persistentes de acceso; transferencias y céntimos; aislamiento de referencias; duplicados/restricciones; presupuestos/pagos y doble confirmación; metas/aportes sin inflar gastos; hábitos/canjes; contraseñas/sesiones/expiración/revocación. Perfil comprueba persistencia y aislamiento de avatar, validación en aplicación/base y limpieza por cascada.

Antes de integración, confirmar en configuración privada `TEST_DB_NAME` idéntico a `DB_NAME`, correspondiente exclusivamente a `u519053982_finanzas_test`, y conexión TLS. Los scripts rechazan una discrepancia de nombres, pero no sustituyen comprobar el destino. No ejecutar contra producción ni bases de otros sitios. Crean usuarios aleatorios y limpian sus datos al terminar; si una ejecución falla, revisar su limpieza antes de repetir.

No hay script lint ni suite automatizada de navegador configurados. El contraste automatizado no equivale a una auditoría completa de accesibilidad.

## Escenario privado inicial aprobado · 11/11/2026

Entorno histórico: aplicación local, base exclusiva de pruebas en Hostinger mediante TLS, usuario ficticio separado del propietario y sin movimientos iniciales. Se completó la limpieza posterior. Este resultado corresponde a la interfaz de entonces.

1. Iniciar sesión con el usuario ficticio.
2. Registrar ingreso de S/ 100 en Efectivo y gasto de S/ 10,25 en Alimentación. Saldo esperado: S/ 89,75.
3. Intentar transferencia con origen y destino iguales: error sin borrar descripción/importe ni cambiar tipo; no se guarda.
4. Corregir origen Efectivo, destino Ahorros e importe S/ 25. Tras guardar, limpiar descripción/importe, conservar selecciones y habilitar controles.
5. Comprobar ingresos S/ 100, gastos S/ 10,25 y saldo S/ 89,75; Efectivo S/ 64,75 y Ahorros S/ 25.
6. Recargar: persisten los tres movimientos. También se comprobó persistencia de ingreso/gasto tras reiniciar el servidor local.
7. Revisar a 390 × 844 y 1440 × 1000: página sin desbordamiento horizontal móvil; tabla con scroll propio.
8. Cerrar sesión y comprobar regreso a `/login`.

Resultado histórico: aprobado; la corrección de preservación del formulario quedó en `85983ec`. Los nuevos modal, perfil y vistas compartidas requieren la repetición autenticada indicada abajo.

## Reproducir QA privado sin tocar al propietario

1. Confirmar base exclusiva, migraciones requeridas y `DB_SSL=true`; configurar `TEST_DB_NAME` con el mismo nombre de base que `DB_NAME`. Definir `UI_TEST_PASSWORD` temporal en el entorno privado, sin imprimirla ni versionarla.
2. Iniciar la aplicación local con `npm run dev` y ejecutar `node tests/ui-fixture.mjs create`. Devuelve un correo ficticio y conserva su identidad en `.local-db/ui-fixture.json`, excluido de Git. Esa carpeta no requiere reactivar la antigua instancia local de MariaDB.
3. Entrar con esa identidad y su contraseña temporal. Repetir primero el escenario inicial; usar fixtures independientes o registrar el saldo de partida para los escenarios siguientes.
4. Al finalizar, cerrar sesión y ejecutar `node tests/ui-fixture.mjs cleanup`. Elimina únicamente esa identidad y sus datos relacionados; las preferencias se eliminan por cascada. Verificar que la limpieza terminó y retirar la contraseña temporal del entorno.

No usar credenciales del propietario para pruebas de creación/borrado. No borrar el identificador del fixture antes de limpiar: el script lo necesita y evita sobrescribirlo al crear otro. Una nueva ejecución debe registrar su propio resultado y limpieza; la limpieza histórica no acredita una ejecución futura.

`node scripts/check-access.mjs` es una comprobación HTTP adicional de login/logout con servidor en `127.0.0.1:3000`; requiere las variables `INITIAL_USER_EMAIL`/`INITIAL_USER_PASSWORD` temporalmente presentes y credenciales autorizadas para esa prueba. Revisar el script antes de usarlo, no imprimir secretos y retirar la contraseña después. No sustituye la revisión visual ni la cookie de producción bajo HTTPS.

**Limitación detectada por inspección:** el script aún exige los textos antiguos «Tus cuentas» y «Movimientos guardados» en el resumen privado. Actualizar esas aserciones a la interfaz vigente antes de reutilizarlo; un fallo en esa comprobación no demostraría por sí solo un fallo de autenticación. Esta entrega no cambia ni ejecuta el script.

## Revisión autenticada pendiente de los rediseños

La lista es un **plan de pruebas**, no un resultado aprobado. Ejecutar con identidad ficticia autorizada y documentar fecha, entorno, pasos, resultado y limpieza.

| Área | Escenario y resultado esperado |
| --- | --- |
| Resumen | Cambiar a mes vacío y volver: saldo total acumulado intacto, métricas/actividad mensuales y avance futuro bloqueado. Revisar categorías y estados vacíos. |
| Modal | Abrir desde Resumen sin navegar; gasto con coma decimal actualiza resumen al guardar. Error conserva datos; cierre manual conserva borrador; éxito cierra y limpia descripción/importe manteniendo selecciones. Durante guardado, controles/cierre bloqueados. Escape/cierre exterior devuelven foco y liberan scroll cuando no se está guardando. |
| Movimientos | Registrar tipos y combinar filtros; transferencia no cambia ingresos/gastos; error conserva valores, éxito limpia solo descripción/importe. CSV refleja filtros y balance de selección excluye transferencias. |
| Cuentas/categorías | Crear cuenta con cero, duplicado con mensaje y nombre conservado, categorías por tipo y uso al registrar. Tras transferencia cambian saldos individuales y se conserva total; comprobar persistencia tras recargar. |
| Categorías · Tus presupuestos | Con identidad ficticia, crear un límite de S/ 120. Revisar que el mes sea independiente de los gráficos y que un gasto en USD no reduzca el disponible en soles. Comprobar los avisos al 80 %, al alcanzar el límite y al superarlo. Revisar el detalle de Gastado. |
| Pagos futuros | Programar S/ 25,75 en la categoría anterior sin alterar saldo. Confirmar genera un solo gasto y deja S/ 94,25 de presupuesto si no hay otros gastos en soles. Un segundo intento no duplica el gasto. Cancelar otro pago no crea gasto. |
| Metas y hábitos · Ahorro | Comprobar una sola opción en el menú. Abrir desde Resumen y desde los enlaces anteriores de Planificación y Hábitos. Crear una meta de S/ 500. Previsualizar y confirmar un aporte de S/ 25,50 entre cuentas distintas. Comprobar 5 % visible, S/ 474,50 pendientes, transferencia única e ingresos y gastos intactos. Revisar la recarga, un objetivo inferior al ahorro, el indicador al 100 % y la conservación de la transferencia al borrar la meta. |
| Metas y hábitos · Rutina y recompensas | Comprobar saltos a metas y premios en móvil, cierre con borrador, error por duplicado y confirmación del canje con saldo previsto. Aportar sin cambiar los puntos. Cada marca suma 10 una vez por día, hoy y seis días anteriores admitidos, fuera del intervalo rechazado. Crear hábito/premio, comprobar saldo insuficiente y un canje por semana ISO; puntos e historial persisten. |
| Perfil y temas | Seis avatares: vista previa sin aplicar no cambia tema; aplicar persiste al navegar/recargar. Otra identidad conserva elección independiente. Comprobar espera/error, teclado, movimiento reducido y logout desde el menú. |
| Acceso | Anónimo redirige; logout revoca acceso y volver a privado exige login. No confundir esta repetición tras rediseños con el resultado inicial aprobado. |

Revisar 320 × 568, 390 × 844 y escritorio, nombres/correos largos, foco visible, diálogo con scroll interior, contraste semántico y ausencia de desbordamiento de página. Probar sidebar con zoom elevado y menú móvil con Escape, devolución de foco y bloqueo del fondo.

## Referencias de QA de demo ya realizadas

Estos escenarios constan aprobados en STATUS del 11–13/11; no se reejecutaron en esta actualización:

- Saldo inicial S/ 3.963,00; gasto S/ 10,25 deja S/ 3.952,75 y gastos S/ 247,25. Transferencia válida S/ 25,50 conserva esos totales; destino igual muestra error conservando datos.
- Modal del Resumen: tras el gasto y una transferencia, ingreso S/ 50 deja S/ 4.002,75. Recarga devuelve saldo inicial; Escape devuelve foco.
- Cuentas: nueva cuenta a cero y categorías disponibles al registrar; transferencia S/ 25,50 conserva total. Gasto posterior S/ 30,75 desde esa cuenta deja saldo individual -S/ 5,25 y total S/ 3.932,25.
- Hábitos: completar los cinco pasa de 80 a 110 puntos; canjear premio de 60 deja 50 y bloquea otro canje semanal. Crear sexto hábito recalcula progreso; cambiar de día muestra su actividad.
- Seis temas aplicables y conservados al navegar, modal adopta paleta, cierre sin confirmar conserva tema anterior y recarga restaura koala. Menú revisado a 1440 × 1000, 390 × 844 y 320 × 568, sin errores de consola registrados.
- Navegación móvil, teclado/Escape y retorno de foco; vistas de resumen/cuentas simplificadas sin desbordamiento. CSV de transferencia descargado e inspeccionado con sus filtros.

La demo no prueba persistencia privada. Metas de ahorro permite crear, editar, eliminar y simular aportes en memoria. Hábitos se reinicia al salir de sección y todos los datos de la demo al recargar. No introducir información real.

## Pendientes externos y de producción

- Abrir CSV en Excel y comprobar codificación, columnas, decimales y tratamiento de celdas con prefijos de fórmula; conservar BOM, separador punto y coma y protección implementada.
- Ejecutar en Node 24 y comprobar compatibilidad del entorno objetivo Hostinger; no asumirla a partir de Node 26 local.
- Diseñar respaldo y demostrar restauración MySQL en un destino aislado; Git no respalda datos.
- Definir/probar recuperación de acceso; no existe recuperación automática de contraseña.
- Verificar bajo HTTPS del futuro despliegue cookies Secure/HttpOnly/SameSite, prefijo `__Host-`, permisos por usuario y aislamiento antes de producción o datos reales.

Registrar resultados nuevos en STATUS y actualizar esta matriz al completarlos; no marcar aprobación global basándose solo en demo, pruebas locales o resultados históricos.

## Verificación adicional: tigre y modo oscuro · 13/11/2026

Nueve pruebas locales, build y typecheck aprobados. Integración específica de perfil reejecutada con tigre, aislamiento y limpieza en la base exclusiva de pruebas; no se reejecutó la suite general. QA de demo: vista previa/confirmación, seis secciones, colores del modal, cambio a koala claro y móvil 320/390 px sin desbordamiento horizontal medido ni errores de consola registrados. QA autenticado y teclado/movimiento reducido exhaustivos siguen pendientes. Detalles de compatibilidad del valor histórico panda en STATUS y PROJECT_CONTEXT.

## Alta privada de usuarios · 23/11/2026

- Integración nueva user-management-integration.mjs aprobada: dos escenarios y contenedor (3/3), con datos ficticios limpiados. Comprueba permisos, sesión/contraseña actual, límite persistente, login/logout, correo único y separación de cuentas/categorías/movimientos. No constituye QA de navegador ni auditoría exhaustiva.
- Pendiente probar Configuración → Usuarios con una identidad administradora ficticia aislada: guardado, errores, espera, duplicado, foco, responsive y login con el usuario creado. Comprobar que un usuario normal no ve el formulario ni puede invocar la acción. No usar credenciales del propietario para mutaciones de QA.

## Directorio y gestión de usuarios · 23/11/2026

- Integración de directorio y regresión de altas ejecutadas juntas: 7/7 incluyendo contenedores, con identidades ficticias eliminadas. Edición revoca sesiones; borrado completo probado con presupuestos/pagos, metas/aportes/transferencias, alcancías, hábitos/marcas, premios/canjes, preferencias y cuentas/categorías. Se comprobó que otro usuario y el administrador conservan sus datos y acceso.
- Pendiente navegador con administrador ficticio: lista tras crear, edición de correo/contraseña y posterior login, protección de administrador, confirmación de borrado y errores/espera, teclado/foco, 320/390 px/escritorio y ausencia de controles/datos de directorio para usuario normal. No mutar la cuenta propietaria durante QA.

## Alta sin cuentas predeterminadas · 23/11/2026

- Regresión de alta/directorio aprobada (7/7 contando contenedores), más dos pruebas locales. Nuevo usuario inicia sesión con cero cuentas; el fixture añade cuentas explícitas cuando requiere movimientos/borrado de módulos. Fixtures limpiados.
- Pendiente navegador con nueva identidad ficticia: Resumen/Cuentas vacíos, creación manual de primera cuenta y controles que requieren cuenta. Las cuentas de usuarios anteriores se conservan.
