# Pruebas y revisión local

Guía revisada el 29/12/2026. Estos pasos describen qué probar. Los resultados constan en [Estado](STATUS.md) y las revisiones anteriores en [QA histórico](QA_HISTORY.md).

## Antes de empezar

1. Comprobar `git status -sb` y `git branch --show-current`. Trabajar en `codex/flujo-local`. Consultar la [configuración local](../README.md#configurar-la-base-de-pruebas).
2. Antes de arrancar la aplicación, el proceso de pagos o una prueba con MySQL, verificar que `DB_NAME` sea exactamente `u519053982_finanzas_test` y que `DB_SSL=true`. Para integración y el usuario temporal, `TEST_DB_NAME` debe coincidir. No imprimir variables ni credenciales.
3. Revisar las migraciones necesarias. Coordinar las pruebas entre equipos porque comparten base. Tanto `npm run dev` como `npm run start` inician el proceso de pagos, que puede procesar pendientes de la base compartida. Evitar instancias simultáneas.

## Elegir la comprobación

| Cambio | Comandos y alcance |
| --- | --- |
| Documentación | Revisar enlaces, instrucciones y `git diff --check`. La compilación es opcional. |
| Código | `npm run build` y después `npm run typecheck`. Ejecutar `npm test` para las reglas locales, sin MySQL. |
| Dinero, permisos o persistencia | Ampliar las pruebas afectadas. Con la base ya verificada, `npm run test:integration` ejecuta los archivos enumerados en [package.json](../package.json). Si se ejecuta solo una parte, registrar los archivos. |
| Interfaz | Probar en localhost con la identidad temporal. Revisar demo y privado según el alcance. |

## Sesión privada ficticia

1. Definir `UI_TEST_PASSWORD` temporalmente en el entorno privado. Arrancar `npm run dev` y en otra terminal configurada ejecutar `node tests/ui-fixture.mjs create`.
2. Usar el correo ficticio devuelto en [login](http://localhost:3000/login) con la contraseña temporal. Ajustar el puerto si corresponde. Conservar `.local-db/ui-fixture.json` hasta completar la limpieza. No iniciar la antigua instancia local de MariaDB.
3. Anotar el saldo inicial y crear los datos ficticios necesarios. Probar únicamente con usuarios de prueba. No modificar cuentas del propietario.
4. Incluso si falla una prueba, cerrar sesión y ejecutar `node tests/ui-fixture.mjs cleanup` en el mismo entorno. Verificar que terminó correctamente y retirar la contraseña temporal. Si falla, conservar el identificador para resolver la limpieza.

`scripts/check-access.mjs` aún busca «Tus cuentas» y «Movimientos guardados». Revisar esas aserciones y los requisitos de credenciales antes de usarlo para validar el acceso.

## Escenarios de regresión

- **Acceso y aislamiento.** Sin sesión, comprobar la redirección de `/privado` y `/demo` al login. Verificar entrada, recarga y cierre de sesión. Un usuario normal no debe gestionar usuarios ni ver datos ajenos. La demo debe reiniciarse al recargar.
- **Fechas y proyección.** Partir de S/ 500 y programar un gasto de S/ 25 para mañana, dentro del mismo período. Antes de la fecha, comprobar S/ 500 de saldo vigente y S/ 475 al proyectar el saldo de cierre si no hay otras operaciones. Si mañana inicia otro período, comprobar el gasto en el mes siguiente. Cambiar importe o fecha debe invalidar la confirmación. Revisar corte personalizado, cambio de año, regreso a hoy y recarga.
- **Resumen y Movimientos.** Verificar los gráficos de ingresos y gastos en ese orden y la actividad debajo. Abrir «Ver todos» con teclado y comprobar que Resumen sigue activo entre las siete opciones del menú. Cambiar de mes, usar «Todos los meses» y volver. Verificar el foco, Atrás y Adelante, la recarga del período y el regreso tras editar. Probar también el enlace directo `/privado?seccion=movimientos`.
- **Historial y Excel.** Filtrar ingresos, gastos y transferencias. Abrir el XLSX y comparar filas, monedas y cantidades con el filtro. Verificar que el texto que empieza por `=` queda como texto y que se excluyen ajustes y movimientos futuros.
- **Tablero de tareas.** Revisar los filtros sin contadores y comprobar que el progreso superior y los totales de las columnas se actualizan al filtrar y completar tareas. Al abrir Agenda debe desaparecer el progreso del tablero sin dejar una fila vacía.
- **Cuentas.** Reservar S/ 100 en una alcancía, rechazar un ajuste a S/ 99 y comprobar que ajustar el total a S/ 120 deja S/ 20 libres. Revisar historial, separación PEN/USD, compra con tarjeta, límite de crédito y pago sin duplicar el gasto.
- **Pagos y categorías.** Comparar agenda, calendario y totales. Confirmar una vez, intentar el reenvío y comprobar un gasto único en el presupuesto correspondiente. Cancelar otro y comprobar que no genera gasto. Probar la ejecución automática con una operación ficticia independiente.
- **Metas, hábitos y tareas.** Verificar el aporte como transferencia, una marca por hábito y día, límite semanal de canje y persistencia de tareas y filtros por categoría.
- **Interacción.** Revisar a 320, 390 y 1440 px, zoom alto, teclado, Escape, retorno del foco, espera, errores, borradores, estados vacíos y desbordamiento. Anotar aparte las pruebas en dispositivo físico y con lector de pantalla.

Registrar en [Estado](STATUS.md) el entorno, alcance, resultados, limpieza y pendientes sin incluir secretos ni datos personales.
