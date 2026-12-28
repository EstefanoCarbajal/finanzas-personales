# Estado del proyecto

**Revisión local del 28/12/2026** · [Guía de trabajo](../README.md) · [Reglas del producto](PROJECT_CONTEXT.md) · [Cómo probar](QA.md) · [Historial completo hasta el 24/12](STATUS_HISTORY.md)

## Uso actual

El 28/12/2026 el propietario confirmó que usa producción para registrar sus ingresos y gastos reales del día a día. El acceso está previsto para él y algunas personas de su grupo. La aplicación sigue en evaluación privada, sin lanzamiento para clientes. También confirmó la paridad funcional entre producción y local, incluidos movimientos futuros, proyecciones mensuales y ajustes de saldo. Esta confirmación no identifica el commit servido ni acredita el registro de migraciones en MySQL.

## Punto de partida

Al actualizar las referencias el 28/12, ambas ramas de GitHub apuntaban a `351a255`. Se incorporó ese avance desde `930f3f5` a la copia local. La diferencia con `origin/main` para esta entrega se limita a documentación.

| Entrega | Evidencia registrada en su fecha | Qué queda por confirmar |
| --- | --- | --- |
| 24/12 · Proyección por categoría | 351a255. Gastos en privado verificado en localhost a 320, 390 y 1440 px. | Revisión interactiva de Ingresos y demo. |
| 24/12 · Dos ramas | `930f3f5` fija desarrollo local y publicación con permiso expreso por entrega. | La regla se documentó en el repositorio. No consta una protección equivalente en GitHub. |
| 24/12 · Proyección mensual | `eddb569`. Compilación, tipos, 82 pruebas y Chrome local con identidad ficticia a 320, 390 y 1440 px. | Recursos servidos por HTTPS tras esa entrega y prueba en móvil físico. |
| 24/12 · Movimientos futuros | `7fc9334`. 78 pruebas locales, integración selectiva de cinco archivos y revisión de confirmación, edición y borrado en localhost. | Cambio de día real en Lima con la pestaña abierta y suite completa de integración. |
| 23/12 · Ajustes de saldo | Migración 028 en pruebas, integración selectiva y comprobación de reservas e historial. | Tabla de ajustes en producción y revisión con lector de pantalla. |
| 23/12 · Tareas | Migración 027 ensayada en pruebas, incluida la compatibilidad sin categoría. | Presencia de la columna en producción. |

## Pendientes para la próxima revisión

1. **Esquema y despliegue.** Antes de una publicación autorizada, cotejar el historial de migraciones con el esquema efectivo, en especial 027 y 028. La lectura de ajustes requiere la tabla de 028. Verificar respaldo y restauración antes de aplicar cambios incrementales. Git no actualiza MySQL.
2. **Regresión local.** Seguir [QA](QA.md) con datos ficticios. Revisar también la redirección tras iniciar sesión reportada el 22/12 y actualizar las aserciones antiguas de `scripts/check-access.mjs` antes de reutilizarlo.
3. **Operación y acceso.** Validar recuperación de acceso, cookies bajo HTTPS, entorno Node del alojamiento y ejecución del proceso de pagos en el entorno correspondiente.

## 28/12/2026 · Reorganización documental

Se contrastaron las guías con las rutas, scripts, migraciones y lógica del repositorio. Se separaron los acuerdos vigentes, el estado de las entregas y los procedimientos de QA de sus registros históricos. Se mantuvieron las dos ramas y el requisito de autorización por entrega.

`npm test` pasó **82 de 82** en Node 26.13.0. Se comprobaron 63 enlaces internos y se cotejaron los tres archivos históricos con sus originales en Git. Solo se modificó documentación. Tras sincronizar el código, se repitieron las 82 pruebas con éxito y pasaron la compilación y la comprobación de tipos. Sin integración MySQL ni QA interactivo. El propietario autorizó aplicar los cambios pendientes a `main`. Al preparar el commit queda por verificar la publicación.

Para registrar otra entrega, indicar fecha, alcance, entorno, pruebas efectivamente ejecutadas y pendientes. Actualizar también [el contexto](PROJECT_CONTEXT.md) si cambian decisiones o comportamiento.
