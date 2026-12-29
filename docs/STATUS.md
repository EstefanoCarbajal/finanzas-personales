# Estado del proyecto

**Revisión del 29/12/2026** · [Guía de trabajo](../README.md) · [Reglas del producto](PROJECT_CONTEXT.md) · [Cómo probar](QA.md) · [Historial completo hasta el 24/12](STATUS_HISTORY.md)

## Uso actual

El 28/12/2026 el propietario confirmó que usa producción para registrar sus ingresos y gastos reales del día a día. Confirmó que es el único usuario activo y que prevé incorporar más adelante a algunas personas de su grupo, cada una con su propia cuenta. La aplicación sigue en evaluación privada, sin lanzamiento para clientes. También confirmó la paridad funcional entre producción y local, incluidos movimientos futuros, proyecciones mensuales y ajustes de saldo. El propietario confirmó que aplicó las migraciones 027 y 028 en producción y que la base está actualizada. Se registró su confirmación sin consultar ni modificar MySQL.

## Punto de partida

Al actualizar las referencias al inicio del 28/12, ambas ramas de GitHub apuntaban a `351a255`. Se incorporó ese avance desde `930f3f5` a la copia local. La primera entrega del día se limitó a documentación.

| Entrega | Evidencia registrada en su fecha | Qué queda por confirmar |
| --- | --- | --- |
| 24/12 · Proyección por categoría | 351a255. Gastos en privado verificado en localhost a 320, 390 y 1440 px. | Revisión interactiva de Ingresos y demo. |
| 24/12 · Dos ramas | `930f3f5` fija desarrollo local y publicación con permiso expreso por entrega. | La regla se documentó en el repositorio. No consta una protección equivalente en GitHub. |
| 24/12 · Proyección mensual | `eddb569`. Compilación, tipos, 82 pruebas y Chrome local con identidad ficticia a 320, 390 y 1440 px. | Recursos servidos por HTTPS tras esa entrega y prueba en móvil físico. |
| 24/12 · Movimientos futuros | `7fc9334`. 78 pruebas locales, integración selectiva de cinco archivos y revisión de confirmación, edición y borrado en localhost. | Cambio de día real en Lima con la pestaña abierta y suite completa de integración. |
| 23/12 · Ajustes de saldo | Migración 028 en pruebas, integración selectiva y comprobación de reservas e historial. | Revisión con lector de pantalla. |
| 23/12 · Tareas | Migración 027 ensayada en pruebas, incluida la compatibilidad sin categoría. | Sin pendientes de aplicación de la 027. |

## Pendientes para la próxima revisión

1. **Esquema y despliegue.** Confirmar con el propietario la aplicación de la [029](../migrations/029_personal_task_categories.sql) en producción. Git no actualiza MySQL.
2. **Regresión local.** Seguir [QA](QA.md) con datos ficticios. Revisar también la redirección tras iniciar sesión reportada el 22/12 y actualizar las aserciones antiguas de `scripts/check-access.mjs` antes de reutilizarlo.
3. **Operación y acceso.** Validar recuperación de acceso, cookies bajo HTTPS, entorno Node del alojamiento y ejecución del proceso de pagos en el entorno correspondiente.

## 28/12/2026 · Reorganización documental

Se contrastaron las guías con las rutas, scripts, migraciones y lógica del repositorio. Se separaron los acuerdos vigentes, el estado de las entregas y los procedimientos de QA de sus registros históricos. Se mantuvieron las dos ramas y el requisito de autorización por entrega.

`npm test` pasó **82 de 82** en Node 26.13.0. Se comprobaron 63 enlaces internos y se cotejaron los tres archivos históricos con sus originales en Git. Solo se modificó documentación. Tras sincronizar el código, se repitieron las 82 pruebas con éxito y pasaron la compilación y la comprobación de tipos. Sin integración MySQL ni QA interactivo. El propietario autorizó aplicar los cambios pendientes a `main`. Se confirmó el commit `9bd33b0` en `main` de GitHub. Por HTTPS, el login respondió 200 y las rutas privadas y de demo redirigieron al login con 307. No se verificó el commit servido por Hostinger.

Para registrar otra entrega, indicar fecha, alcance, entorno, pruebas efectivamente ejecutadas y pendientes. Actualizar también [el contexto](PROJECT_CONTEXT.md) si cambian decisiones o comportamiento.

## 28/12/2026 · Gestión de hábitos en local

En privado y demo se añadió edición y eliminación confirmada desde el lápiz, vista previa en el formulario y recuperación por nombre. Hábitos y Recompensas comparten fila en escritorio, con Metas debajo. Se reutiliza el campo active de la migración 004. Sin migraciones ni publicación.

Pasaron build, typecheck, las 82 pruebas locales y las 9 de tests/integration.mjs con TLS en la base de pruebas. Se amplió la cobertura de hábitos y se actualizó la expectativa de totales por moneda en la prueba de transferencias. En Chrome local se verificaron alta, edición y eliminación en ambos modos, alineación a 1440 px, orden y ausencia de desbordamiento a 390 y 320 px, cierre con Escape y persistencia del borrado privado al recargar. El aviso de eliminación puede preceder brevemente a la actualización de la lista. Se eliminaron las cuentas ficticias. Quedan sin comprobar la suite de integración completa, el lector de pantalla y dispositivos físicos.

## 28/12/2026 · Recompensas en local

Se añadió edición de nombre y costo, eliminación confirmada y vista previa con ilustración y puntos sugeridos en privado y demo. Se reutiliza active de personal_rewards. El servidor comprueba que el nombre y el costo coincidan al confirmar un canje. Sin migraciones ni publicación.

Pasaron build, typecheck, las 82 pruebas locales y las 9 de tests/integration.mjs en la base de pruebas por TLS, con cobertura de aislamiento, costo mínimo, duplicados, cambios concurrentes, eliminación, reactivación y conservación del costo canjeado y del límite semanal. En Chrome local se comprobó el formulario a 320, 390 y 1440 px, Escape, costos sugeridos, alta, edición, vuelta desde la confirmación, borrado en ambos modos y recarga privada. Cuenta ficticia eliminada. Quedan pendientes la suite completa de integración y las pruebas en dispositivo físico y con lector de pantalla.

## 28/12/2026 · Resumen de hábitos en local

Se retiraron los dos atajos de cabecera y las líneas de puntos del día y ganados/canjeados. Se ajustó la alineación móvil del saldo sin cambiar cálculos. Pasaron build, typecheck y las 82 pruebas locales. Chrome en localhost confirmó en demo y privado a 320, 390 y 1440 px la ausencia de los cuatro elementos, el saldo visible y la ausencia de desbordamiento horizontal. Cuenta ficticia eliminada. Sin publicación. Pendiente revisión en dispositivo físico.

## 28/12/2026 · Selector mensual en la barra superior

En Resumen se trasladó el selector a topContext mediante un portal de React, conservando en MonthlySummary la navegación y la configuración del corte. El año acompaña al mes y el rango aparece debajo. Se ajustaron los anchos intermedios para que el año no salte de línea.

Pasaron build, typecheck y las 82 pruebas locales. En Chrome local se verificaron privado y demo a 320, 390, 600, 700, 701, 781, 836, 901, 1021 y 1440 px sin desbordamiento horizontal ni solapamiento con acciones. Se probaron mes anterior y siguiente, regreso al actual, apertura con Enter, Escape y retorno del foco. Corte del día 25 verificado en demo. Se eliminó la cuenta ficticia. Pendiente validación en dispositivo físico y con lector de pantalla. Sin publicación.

## 28/12/2026 · Mes compartido entre secciones

El componente MonthControl sustituye al portal de la entrega anterior. Se eliminó el título de la barra superior y se sincronizó el período de Resumen, Movimientos y Categorías en privado y demo. El filtro de Movimientos admite también «Todos los meses». Las fechas futuras se conservan en la navegación sin incorporarlas al historial, al Excel ni a los presupuestos reales.

Pasaron build, typecheck y 82 pruebas locales. En Chrome local se revisó la barra a 1440, 390 y 320 px en los tres módulos. Se verificaron el paso de un mes anterior a Movimientos y Categorías, el filtro de todos los meses, los selectores de ambos gráficos y presupuestos, el regreso desde un mes futuro a Resumen y la vuelta al actual. En privado se cruzó de diciembre de 2026 a enero de 2027. Sin cambios de esquema ni publicación. Pendientes la revisión en equipo físico y la exportación manual de Excel con el nuevo filtro.

## 28/12/2026 · Selector único de mes

Se retiraron el selector de la tabla principal de Movimientos y los tres selectores de Categorías. El calendario superior de Movimientos permite elegir «Todos los meses» y volver al mes previo. Se mantuvo el filtro independiente del detalle de cuenta.

Pasaron build, typecheck y las 82 pruebas locales. En Chrome local, privado y demo, se verificaron la ausencia de selectores internos, el cambio a todos los meses y el retorno al período anterior, la navegación entre secciones con meses anteriores y futuros y el ancho de página a 320, 390 y 1440 px. Se eliminó la cuenta ficticia. Sin publicación. Pendiente prueba en dispositivo físico.

## 28/12/2026 · Fechas en Categorías

Se retiró el rango duplicado en Tus presupuestos, Gastos por categoría e Ingresos por categoría, incluidos los estados vacíos. Se conservan el selector superior, las proyecciones y las fechas en detalles y anuncios accesibles. Pasaron build, typecheck y las 82 pruebas locales. Se comprobó Categorías en Chrome local a 320, 390 y 1440 px en privado y demo. En la demo se verificó el corte del 25 de diciembre al 24 de enero y ambos indicadores de proyección. Cuenta ficticia eliminada. Sin publicación. Pendiente revisión física.

## 28/12/2026 · Selección directa de mes y año en local

Se renovó el calendario de la barra superior. El diálogo permite elegir uno de los doce meses, cambiar de año, volver al actual y ajustar el inicio del mes en una vista con previsualización. En Movimientos conserva el historial completo y la vuelta al período anterior. Se corrigió un cierre anticipado del diálogo para que, tras guardar el día de inicio, se vea el nuevo rango al volver al panel.

Pasaron build, typecheck y las 82 pruebas locales. En Chrome en localhost se revisaron privado y demo en Resumen, Movimientos y Categorías a 320, 390 y 1440 px, con anchos intermedios en Resumen. Se comprobó el cruce de diciembre a enero, el historial completo, el corte del día 25 al cerrar y tras recargar en privado, el bloqueo durante el guardado y la conservación del día al simular un fallo de red. En demo se revisaron los seis temas, la navegación con teclado, Escape, clic exterior, retorno del foco y reinicio al recargar. Cuentas ficticias eliminadas de la base de pruebas. Sin cambios de esquema ni publicación. Pendientes la revisión en móvil físico y con lector de pantalla.

## 28/12/2026 · Tablero como vista inicial de Mis tareas

Se reorganizó la cabecera con progreso compacto, «Nueva tarea» y el cambio entre Tablero y Agenda. Las categorías tienen iconos, contadores y una opción para desplegarlas cuando falta espacio. El alta y la edición comparten formulario. El tablero conserva las tres columnas, los colores y el arrastre. Ahora permite destacar y editar desde las tarjetas. El resumen ilustrado se conserva en Agenda con la lista y el calendario.

Pasaron build, typecheck y 82 pruebas locales. Chrome en localhost verificó alta, edición, cambio de estado, borrado, categorías personalizadas y las dos vistas a 320, 390 y 1440 px en demo y privado. En demo se probaron anchos intermedios sin desbordamiento horizontal, los seis temas, el arrastre con ratón, la estrella, la fecha sugerida desde el calendario, el borrador y el reinicio al recargar. En privado se verificaron el tablero vacío, la persistencia al recargar, la conservación del formulario ante un fallo de red simulado, el bloqueo del cierre con Escape durante el guardado y el retorno del foco. Cuentas temporales eliminadas. Sin cambios de esquema ni publicación. Pendientes la prueba de arrastre táctil en móvil físico y la revisión con lector de pantalla.

## 28/12/2026 · Categorías personalizables de Mis tareas

Se añadió gestión de categorías con nombre, 24 iconos, 14 colores y color automático. Los filtros, el formulario de tarea, las tarjetas y la Agenda usan la misma configuración. Se mantiene el alta rápida desde una tarea y se pide confirmación antes de dejar las tareas sin categoría.

Se aplicó la migración incremental 029 únicamente en `u519053982_finanzas_test` por TLS. De cinco tareas ficticias se conservaron cuatro con categoría y una sin ella, con tres nombres distintos incluidos dos que diferían en mayúsculas. La prueba detectó que borrar directamente un usuario con tareas categorizadas podía fallar por la clave foránea. Se corrigió el orden de limpieza en administración y en el usuario de QA. Se comprobó el borrado de una cuenta administrada con una tarea vinculada.

Pasaron build, typecheck, 83 pruebas locales y 9 de integración en `tasks-integration.mjs`, `user-management-integration.mjs` y `user-directory-integration.mjs`. Chrome local verificó alta, cambio de nombre y estilo, borrado con conservación de tareas, filtros y persistencia tras recargar en privado. Se revisaron 320, 390 y 1440 px, modo oscuro, teclado, foco, espera y reintento tras un fallo de red simulado. La demo admitió borrar todas las categorías, crear otra desde una tarea y restablecer los ejemplos al recargar. Usuarios ficticios eliminados.

La revisión local concluyó sin publicar. Quedan pendientes el dispositivo físico, el lector de pantalla y la suite completa de integración.

## 28/12/2026 · Entrega de los cambios locales a main

El propietario autorizó integrar todo el trabajo local desde `9bd33b0`. La entrega incluye hábitos y recompensas (`b2d7f6a`), el selector de mes y el período compartido (`597d89c`), el tablero y el catálogo de categorías de tareas (`ce66b09`).

Antes de la integración pasaron `npm test` (83/83), `npm run build`, `npm run typecheck` y `git diff --check`. Pasaron 22/22 pruebas de integración por TLS en `u519053982_finanzas_test` correspondientes a operaciones generales, perfil, presupuestos, tareas, administración y directorio de usuarios.

El propietario confirmó que verificó el respaldo y aplicará personalmente la 029. La publicación del código mantiene la compatibilidad con la 028. Evitar escrituras de tareas durante la migración y recargar «Mis tareas» una vez completada para comprobar que aparece el gestor.

## 29/12/2026 · Progreso de Mis tareas en la barra superior

En local, el resumen del Tablero ocupa el espacio del selector mensual en privado y demo. Agenda conserva su indicador propio. Sin cambios de esquema ni publicación.

Pasaron la compilación, la comprobación de tipos y las 83 pruebas locales. En Chrome en localhost se verificaron ambos modos a 320, 390, 700, 701, 836, 901, 1021 y 1440 px sin desbordamiento horizontal ni solapamiento con las acciones. Se cambió de vista con teclado y se comprobó el progreso al completar tareas. En privado se probó también el tablero vacío y el alta. En demo se verificaron el filtro de categoría, la vuelta al selector mensual en Resumen y el reinicio al recargar. Sesión cerrada y cuenta ficticia eliminada de la base de pruebas. Pendiente la revisión en dispositivo físico.

## 29/12/2026 · Filtros de Mis tareas sin contadores

Se retiraron los números de los filtros de categoría. Se conservan los totales de las columnas y el progreso superior. Pasaron la compilación, la comprobación de tipos y las 83 pruebas locales. En Chrome local se revisaron privado y demo a 320, 390 y 1440 px sin desbordamiento. Se comprobó el despliegue de las categorías, la selección con teclado y el regreso a «Todas». Sesión cerrada y cuenta ficticia eliminada. Sin publicación. Pendiente la revisión en móvil físico.

## 29/12/2026 · Ingresos y gastos simultáneos en Resumen

Se quitó el margen superior del resumen mensual. Los dos gráficos por categoría comparten fila en escritorio y se apilan en móvil. Últimos movimientos ocupa el ancho completo debajo, en lugar de la tarjeta de meta. El panel privado consulta las metas únicamente en Metas y hábitos.

Pasaron la compilación, la comprobación de tipos y las 83 pruebas locales. Chrome en localhost verificó en privado y demo el margen, el orden, el ancho de la lista y la ausencia de desbordamiento a 320, 390, 750, 901, 1021 y 1440 px. Se probaron los enlaces por teclado, la proyección de un mes futuro y la vuelta al actual. En privado se vieron los estados vacíos. En demo se abrieron los detalles de ambos gráficos con cierre por Escape y retorno del foco, además de revisar «Ver todos», Metas y hábitos y Categorías. Cuenta ficticia eliminada tras cerrar sesión. Sin publicación. Pendiente la revisión en dispositivo físico.

## 29/12/2026 · Movimientos como detalle del Resumen

«Ver todos» abre la tabla completa dentro de Resumen con «Volver al resumen». Se retiró Movimientos de los dos menús y se conservó el acceso directo privado. Se ajustaron los accesos a los gráficos para que no interfieran con Atrás y se sincronizó el mes con la dirección al navegar y guardar.

Pasaron la compilación, la comprobación de tipos y las 83 pruebas locales. En Chrome local se revisaron privado y demo a 320, 390 y 1440 px, los siete accesos del menú móvil, teclado, foco, Atrás, Adelante, cambio de mes y «Todos los meses». En demo se verificaron búsqueda, filtro de tipo y contenido del XLSX filtrado. En privado se comprobaron el estado vacío, el mes tras recargar, el alta, la edición, el regreso al Resumen en un paso, el borrado y la ruta directa con período. Se cerraron las sesiones y se eliminaron las cuentas ficticias de la base de pruebas. Sin publicación. Pendientes el dispositivo físico y el lector de pantalla.

## 29/12/2026 · Entrega autorizada a main

El propietario confirmó el funcionamiento y autorizó integrar todo el trabajo local y la documentación desde `d479e3a`. La entrega reúne el tablero y los filtros de tareas (`ab739fb`) y el Resumen con ambos gráficos y el detalle de Movimientos (`a6b857d`). Se actualizaron el README, el contexto, el estado y la guía de QA.

Antes de publicar pasaron `npm test` (83/83), `npm run build`, `npm run typecheck` y `git diff --check`. Pasaron 13/13 pruebas de integración en `integration.mjs`, `tasks-integration.mjs`, `profile-integration.mjs` y `balance-visibility-integration.mjs` por TLS en `u519053982_finanzas_test`. La entrega no cambia el esquema ni las dependencias. La confirmación de la migración 029 en producción sigue pendiente por separado.
