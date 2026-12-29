# Contexto vigente de Finanzas personales

Revisado el 29/12/2026 sobre `a6b857d`. [Estado y pendientes](STATUS.md) · [Operación](../README.md) · [QA](QA.md) · [Decisiones históricas](PROJECT_CONTEXT_HISTORY.md)

Aplicación privada en español para gestionar dinero, ahorro, hábitos y tareas. Se mantiene en el plan Hostinger Business existente. Desarrollo exclusivo en `codex/flujo-local` con datos ficticios en `u519053982_finanzas_test`. Solo una petición expresa para una entrega concreta permite actualizar `main` y producción. No crear otras ramas.

## Uso privado en producción

El propietario registra a diario ingresos y gastos reales en [finanzas.tuclickweb.com](https://finanzas.tuclickweb.com/). Por ahora es el único usuario activo. Más adelante, algunas personas de su grupo usarán la aplicación con cuentas individuales. No hay lanzamiento público ni oferta a clientes. El propietario confirmó el 28/12/2026 que producción y local ofrecen las mismas funciones, incluidos movimientos futuros, proyecciones mensuales y ajustes de saldo. La base de producción contiene datos reales y queda fuera de las pruebas técnicas.

El último esquema confirmado en producción es el de la migración 028. La 027 habilita categorías de tareas y la 028 incorpora el historial de ajustes de saldo. El 28/12 el propietario autorizó pasar todos los cambios locales a `main`, confirmó que verificó el respaldo y reservó para sí la aplicación de la 029 en producción. La 029 se validó en pruebas. Hasta que se aplique en producción, las categorías privadas se escriben como texto y el gestor de iconos y colores permanece oculto.

## Acceso y navegación

`/` dirige a `/privado`. Tanto el [panel](../src/app/privado/page.tsx) como la [demo](../src/app/demo/page.tsx) exigen sesión. El registro público está cerrado. La demo simula operaciones con ejemplos de noviembre de 2026 en memoria y se restablece al recargar. No guardar datos financieros en el navegador.

| Valor de `/privado?seccion=` | Funciones del panel |
| --- | --- |
| `resumen` | Saldos ocultables en PEN y USD, período configurable, actividad, gráficos, registro rápido y proyección. |
| `movimientos` | Detalle de Resumen con ingresos, gastos, transferencias, operaciones futuras, edición y eliminación según vínculos, filtros y Excel. Se conserva la ruta directa. |
| `cuentas` | Bancos, cuentas de dinero, tarjetas, alcancías, dinero libre e historial de ajustes. |
| `categorias` | Categorías con icono y color, análisis de gastos y presupuestos mensuales. |
| `metas` | Metas de ahorro, aportes, hábitos diarios, puntos y premios. |
| `pagos` | Agenda y calendario de pagos, con o sin vencimiento, confirmación manual o ejecución automática configurada. |
| `tareas` | Tablero por estado y Agenda con lista y calendario. Ambas vistas comparten las categorías. |
| `configuracion` | Acceso y seguridad, tarjetas y administración de usuarios para quienes tengan permiso. |

Los enlaces antiguos `planificacion` y `habitos` abren `metas`. Las secciones desconocidas abren el Resumen. La demo cambia de sección mediante estado de React.

El menú de escritorio y móvil tiene siete opciones. «Ver todos» en la actividad del Resumen abre [Movimientos](../src/components/movements-workspace.tsx) dentro del mismo panel, como el detalle de una cuenta. «Volver al resumen» y Atrás devuelven el foco a «Ver todos». Adelante vuelve al detalle. El último período elegido se comparte entre ambas vistas. Los enlaces privados directos a Movimientos ofrecen una vuelta explícita al Resumen con ese período.

Resumen, Movimientos y Categorías comparten el [selector mensual](../src/components/month-control.tsx) de la barra superior. El mes viaja en el parámetro `mes` de los enlaces privados y en memoria en demo. Las flechas avanzan o retroceden un mes. El calendario abre «Elegir mes» con los doce meses, navegación por año y acceso al mes actual. La marca de verificación identifica la selección y el contorno señala el mes actual cuando es distinto. Hasta 700 px el selector ocupa una segunda fila.

«Inicio del mes» permite ajustar el día y ver las fechas resultantes antes de guardar. Al guardar se vuelve al período actual según el nuevo corte. En Movimientos, «Todos los meses» permite consultar el historial completo y volver al último período elegido. Los detalles de cada cuenta conservan su filtro propio. Las próximas operaciones se filtran por período y quedan separadas del historial y el Excel.

El [Resumen](../src/app/privado/monthly-summary.tsx) muestra Ingresos por categoría a la izquierda y Gastos por categoría a la derecha. En pantallas estrechas se apilan en ese orden. Los importes mensuales llevan el foco a sus gráficos y ambos comparten período, moneda y proyección. Últimos movimientos ocupa todo el ancho debajo. Las metas de ahorro se consultan en Metas y hábitos.

## Mis tareas

[Mis tareas](../src/components/task-list.tsx) abre el tablero. Conserva las tres columnas, los colores por estado, el arrastre y el selector de estado. Cada tarjeta permite destacar, editar o eliminar la tarea. El progreso del tablero filtrado ocupa el lugar del selector mensual en la barra superior, en una segunda fila hasta 700 px. Al pasar a «Agenda» se retira ese indicador y se conserva el progreso por día o total junto a los filtros de la lista y el calendario.

Los filtros de categoría muestran el nombre y el icono sin contadores. «Más» despliega los que no caben y la categoría activa se mantiene visible al contraer. «Nueva tarea» toma como sugerencia la categoría filtrada y, en Agenda, la fecha de la vista. Se pueden escribir categorías propias. Cerrar el alta con Escape o con la X conserva el borrador con título en memoria y «Cancelar» lo descarta. Se mantiene la compatibilidad con instalaciones sin la migración 027.

La [migración 029](../migrations/029_personal_task_categories.sql) incorpora el catálogo privado de tareas, independiente de las categorías financieras. La migración recoge los nombres existentes y añade Personales, Trabajo y Estudio. Las cuentas nuevas reciben esas tres opciones. Desde «Categorías» se pueden crear, editar y eliminar incluso las iniciales. Cada una conserva su icono y su color aunque no tenga tareas. Al escribir un nombre nuevo en una tarea se crea su categoría en la misma transacción, con una etiqueta turquesa editable.

El nombre se actualiza mediante la clave compuesta por propietario y categoría. El borrado confirmado conserva las tareas en «Sin categoría». Al eliminar una cuenta completa se retiran primero sus tareas para respetar la referencia al catálogo. Sin la 029 sigue disponible la entrada de texto de la 027, sin el gestor. En demo los cambios del catálogo y las tareas duran hasta la recarga.

## Qué afecta al saldo

- **Monedas y fechas.** Mostrar soles y dólares por separado, sin conversión. Usar `es-PE` y fecha civil de `America/Lima`. Mantener los cálculos monetarios privados en céntimos `BigInt` a partir de cadenas decimales. Distinguir los instantes UTC de las fechas de negocio.
- **Cuentas.** Sumar saldo inicial, movimientos vigentes y diferencias de ajustes. Una alcancía reserva parte del total. El dinero libre descuenta las reservas. Ajustar el saldo exige indicar el total real, incluidas las reservas. La diferencia queda en el historial de la cuenta, fuera de gastos, ingresos, presupuestos y Excel.
- **Tarjetas.** Separar deuda y línea de crédito del efectivo. La compra registra el gasto. Pagar la tarjeta reduce la deuda sin duplicar el gasto. No hay conexión bancaria ni cálculo de intereses.
- **Transferencias y ahorro.** Una transferencia entre cuentas propias distintas usa una sola fila sin categoría. Un aporte vincula transferencia y avance en la misma transacción. Ninguno aumenta ingresos ni gastos.
- **Períodos.** El saldo es acumulado. Las métricas y gráficos respetan el día de inicio configurado. El Resumen y los gráficos de Categorías permiten explorar meses futuros o incluir lo previsto para el cierre del período actual. En Categorías, los presupuestos y los gráficos de gastos e ingresos no repiten el rango de fechas de la barra superior. Los detalles conservan el período. Los gráficos de Categorías comparten período con la barra y mantienen monedas independientes. Los presupuestos muestran cifras reales únicamente hasta el período actual. Las transferencias quedan fuera de ingresos y gastos proyectados.

### Dos formas de planificar una operación

| | Movimiento con fecha futura | Pago futuro |
| --- | --- | --- |
| Cuándo se registra | Al confirmar la fecha se guarda en `movements`. | Se guarda pendiente en `scheduled_payments`. |
| Cuándo cuenta | Al consultar desde la fecha elegida en Lima. Hasta entonces queda fuera del saldo e historial vigentes y del Excel. | Al confirmarlo manualmente o al procesar su ejecución automática. Se registra un único gasto y cambia su estado en la misma transacción. |
| Qué lo activa | La fecha de consulta. No necesita un proceso adicional. | La confirmación o el [proceso de pagos](../scripts/automatic-payments.mjs). Cancelarlo no crea gasto. |

Registrar la misma operación por ambas vías puede duplicar el gasto. Al modificar movimientos hay que respetar la línea de crédito, los pagos de tarjeta y las reservas en cada fecha afectada.

## Otras reglas que deben conservarse

- Hábitos y Recompensas comparten fila cuando hay espacio. Metas de ahorro aparece debajo. El lápiz permite renombrar o eliminar con confirmación, también en los hábitos iniciales. La eliminación desactiva el hábito sin perder marcas, puntos ni actividad semanal. Volver a crear el mismo nombre recupera el hábito y su límite diario. La demo mantiene estos cambios solo en memoria.
- El encabezado de Metas y hábitos prescinde de los atajos a Metas de ahorro y Recompensas. El resumen conserva la fecha, el progreso y los puntos disponibles, sin subtotales diarios ni desglose de puntos ganados y canjeados.
- El lápiz de cada recompensa permite modificar nombre y costo o confirmar su eliminación. El formulario muestra una ilustración, progreso según los puntos disponibles y costos sugeridos. En privado, crear otra vez el mismo nombre reactiva la recompensa con el nuevo costo. Los canjes conservan su costo original y su semana. Si el nombre o el costo cambió desde que se abrió la confirmación, se rechaza el canje pendiente.
- Cada hábito otorga 10 puntos una vez al día, hoy o los seis días anteriores. El indicador semanal cuenta días con actividad. Los premios cuestan desde 10 puntos y admiten un canje por semana ISO con saldo suficiente. Los puntos carecen de valor monetario. Un gasto asociado se registra aparte.
- Solo el administrador crea usuarios. Los cambios de credenciales de un usuario administrado revocan sus sesiones. Mantener el aislamiento por usuario también en exportaciones y operaciones de administración.
- El [Excel](../src/lib/movements-excel.mjs) conserva los filtros y escribe texto como cadenas e importes como números. La precisión de los cálculos internos se mantiene separada del formato de salida.
- Conservar la identidad del koala, Nunito local, temas por avatar, colores semánticos, foco visible y movimiento reducido. El perfil privado persiste por usuario. La demo descarta los cambios al recargar.

Las pruebas ejecutadas y los límites de la verificación figuran en [Estado](STATUS.md).
