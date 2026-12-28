# Contexto vigente de Finanzas personales

Revisado el 28/12/2026 sobre `351a255`. [Estado y pendientes](STATUS.md) · [Operación](../README.md) · [QA](QA.md) · [Decisiones históricas](PROJECT_CONTEXT_HISTORY.md)

Aplicación privada en español para gestionar dinero, ahorro, hábitos y tareas. Se mantiene en el plan Hostinger Business existente. Desarrollo exclusivo en `codex/flujo-local` con datos ficticios en `u519053982_finanzas_test`. Solo una petición expresa para una entrega concreta permite actualizar `main` y producción. No crear otras ramas.

## Uso privado en producción

El propietario registra a diario ingresos y gastos reales en [finanzas.tuclickweb.com](https://finanzas.tuclickweb.com/). El subdominio se destina al uso personal y a la evaluación de la aplicación con un grupo reducido de personas invitadas. No hay lanzamiento público ni oferta a clientes. El propietario confirmó el 28/12/2026 que producción y local ofrecen las mismas funciones, incluidos movimientos futuros, proyecciones mensuales y ajustes de saldo. La base de producción contiene datos reales y queda fuera de las pruebas técnicas.

## Acceso y navegación

`/` dirige a `/privado`. Tanto el [panel](../src/app/privado/page.tsx) como la [demo](../src/app/demo/page.tsx) exigen sesión. El registro público está cerrado. La demo simula operaciones con ejemplos de noviembre de 2026 en memoria y se restablece al recargar. No guardar datos financieros en el navegador.

| Valor de `/privado?seccion=` | Funciones del panel |
| --- | --- |
| `resumen` | Saldos ocultables en PEN y USD, período configurable, actividad, gráficos, registro rápido y proyección. |
| `movimientos` | Ingresos, gastos, transferencias, operaciones futuras, edición y eliminación según vínculos, filtros y Excel. |
| `cuentas` | Bancos, cuentas de dinero, tarjetas, alcancías, dinero libre e historial de ajustes. |
| `categorias` | Categorías con icono y color, análisis de gastos y presupuestos mensuales. |
| `metas` | Metas de ahorro, aportes, hábitos diarios, puntos y premios. |
| `pagos` | Agenda y calendario de pagos, con o sin vencimiento, confirmación manual o ejecución automática configurada. |
| `tareas` | Lista, tablero, calendario, fechas, progreso y filtro por categoría cuando existe la columna de 027. |
| `configuracion` | Acceso y seguridad, tarjetas y administración de usuarios para quienes tengan permiso. |

Los enlaces antiguos `planificacion` y `habitos` abren `metas`. Las secciones desconocidas abren el Resumen. La demo cambia de sección mediante estado de React.

## Qué afecta al saldo

- **Monedas y fechas.** Mostrar soles y dólares por separado, sin conversión. Usar `es-PE` y fecha civil de `America/Lima`. Mantener los cálculos monetarios privados en céntimos `BigInt` a partir de cadenas decimales. Distinguir los instantes UTC de las fechas de negocio.
- **Cuentas.** Sumar saldo inicial, movimientos vigentes y diferencias de ajustes. Una alcancía reserva parte del total. El dinero libre descuenta las reservas. Ajustar el saldo exige indicar el total real, incluidas las reservas. La diferencia queda en el historial de la cuenta, fuera de gastos, ingresos, presupuestos y Excel.
- **Tarjetas.** Separar deuda y línea de crédito del efectivo. La compra registra el gasto. Pagar la tarjeta reduce la deuda sin duplicar el gasto. No hay conexión bancaria ni cálculo de intereses.
- **Transferencias y ahorro.** Una transferencia entre cuentas propias distintas usa una sola fila sin categoría. Un aporte vincula transferencia y avance en la misma transacción. Ninguno aumenta ingresos ni gastos.
- **Períodos.** El saldo es acumulado. Las métricas y gráficos respetan el día de inicio configurado. El Resumen y los gráficos de Categorías permiten explorar meses futuros o incluir lo previsto para el cierre del período actual. En Categorías cada gráfico selecciona su período y moneda de manera independiente. Los presupuestos conservan cifras reales. Las transferencias quedan fuera de ingresos y gastos proyectados.

### Dos formas de planificar una operación

| | Movimiento con fecha futura | Pago futuro |
| --- | --- | --- |
| Cuándo se registra | Al confirmar la fecha se guarda en `movements`. | Se guarda pendiente en `scheduled_payments`. |
| Cuándo cuenta | Al consultar desde la fecha elegida en Lima. Hasta entonces queda fuera del saldo e historial vigentes y del Excel. | Al confirmarlo manualmente o al procesar su ejecución automática. Se registra un único gasto y cambia su estado en la misma transacción. |
| Qué lo activa | La fecha de consulta. No necesita un proceso adicional. | La confirmación o el [proceso de pagos](../scripts/automatic-payments.mjs). Cancelarlo no crea gasto. |

Registrar la misma operación por ambas vías puede duplicar el gasto. Al modificar movimientos hay que respetar la línea de crédito, los pagos de tarjeta y las reservas en cada fecha afectada.

## Otras reglas que deben conservarse

- Cada hábito otorga 10 puntos una vez al día, hoy o los seis días anteriores. El indicador semanal cuenta días con actividad. Los premios cuestan desde 10 puntos y admiten un canje por semana ISO con saldo suficiente. Los puntos carecen de valor monetario. Un gasto asociado se registra aparte.
- Solo el administrador crea usuarios. Los cambios de credenciales de un usuario administrado revocan sus sesiones. Mantener el aislamiento por usuario también en exportaciones y operaciones de administración.
- El [Excel](../src/lib/movements-excel.mjs) conserva los filtros y escribe texto como cadenas e importes como números. La precisión de los cálculos internos se mantiene separada del formato de salida.
- Conservar la identidad del koala, Nunito local, temas por avatar, colores semánticos, foco visible y movimiento reducido. El perfil privado persiste por usuario. La demo descarta los cambios al recargar.

Esta revisión fue documental. Las pruebas ejecutadas y los límites de la verificación figuran en [Estado](STATUS.md).
