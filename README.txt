LA CASA ANGLESA STUDIO 2.0 — PRIMERA VERSIÓN PARA IPHONE
========================================================
22 de diciembre de 2026

QUÉ CONTIENE
- PWA instalable desde Safari (icono en el iPhone).
- Inicio con pendientes, cobros, trabajos y avisos.
- Calendario mensual, semanal y diario; sesiones manualmente realizadas.
- Clientes y grupos con fichas e historial.
- Trabajos con servicios, cantidades, precios y descuentos editables.
- Límite configurable de sesiones y revisiones (V1 sin consumo).
- Presupuesto PDF en catalán con el logotipo original.
- Pagos parciales en efectivo o Bizum.
- Estadísticas de cobros mensuales/anuales y trabajos terminados.
- Archivo automático de trabajos finalizados.
- Copias JSON: exportar y restaurar.
- PIN de 6 cifras.

IMPORTANTE: CLIENTES PRIVADOS
El archivo privado LaCasaAnglesa_Clientes_Iniciales_PRIVADO.json se entrega POR
SEPARADO. Incluye las cuatro fichas solicitadas. NO lo publiques en el hosting,
ni lo subas a un repositorio público, ni lo pongas en la misma carpeta que
index.html. Dentro de la app, usa Ajustes > Importar clientes para leerlo
LOCALMENTE desde Archivos en tu iPhone. Se pueden importar varias veces sin
crear duplicados si el nombre es el mismo.

INSTALACIÓN EN IPHONE
1. Publica SOLAMENTE los archivos de este ZIP en un alojamiento de ficheros
   estáticos con HTTPS. No hace falta backend, base de datos ni cuentas.
2. Una opción es GitHub Pages: crea un repositorio solo con estos archivos,
   y, en Settings > Pages, publica la rama main y la carpeta / (root).
   Atención: si el repositorio es público, el CÓDIGO y el LOGO serán públicos;
   nunca subas la ficha privada de clientes ni archivos JSON de copias.
3. Abre la dirección HTTPS de la app en Safari del iPhone.
4. Safari > Compartir > Añadir a pantalla de inicio > Añadir.
5. Abre la aplicación DESDE EL ICONO de pantalla de inicio (no dentro de Safari).
6. Configura el PIN de 6 cifras que elijas.
7. Guarda el archivo de clientes privado en Archivos del iPhone, entra en
   Ajustes > Importar clientes y selecciónalo.
8. Para comprobar el modo offline, termina la carga una primera vez, activa
   el modo avión y abre la aplicación. Comprueba que sigan tus datos.

DATOS Y SEGURIDAD
- La aplicación funciona sin red tras su instalación y la carga de recursos.
- Toda la información de clientes/trabajos/cobros se guarda en IndexedDB,
  dentro del almacenamiento web del iPhone, no en el alojamiento estático.
- No hay sincronización ni envío de datos del estudio a servidores.
- El PIN controla la interfaz; NO cifra criptográficamente la base de datos
  local. Se presupone que el iPhone ya está protegido con bloqueo del sistema.
- Face ID no está activado en esta versión: su compatibilidad real con una PWA
  offline requiere prueba específica. Se utiliza el PIN como alternativa.
- Las copias JSON no guardan el hash del PIN (seguridad específica del equipo).
- Las copias JSON incluyen toda la INFORMACIÓN de gestión, pero NO incluyen
  PDFs que hayas guardado por separado en la app Archivos. Los presupuestos
  pueden regenerarse desde sus datos.
- El almacenamiento web puede borrarse al eliminar la app o por eventos del
  navegador/sistema. ¡EXPORTA Y GUARDA COPIAS JSON EN ARCHIVOS REGULARMENTE!
- La restauración REEMPLAZA todo el contenido actual tras pedir confirmación.

TRABAJO POR PROYECTOS
- Los servicios tienen precio y límites predeterminados opcionales.
- Al crear un trabajo, los precios se copian al encargo; editarlos después en
  el catálogo NO altera los trabajos ya presupuestados.
- Los trabajos se cobran por encargo, nunca por horas.
- Al reservar una sesión NO cuenta como consumida: hay que marcarla realizada.
- V1 es la primera entrega y no consume revisión. Cada versión V2, V3, etc.
  consume una revisión. Si se alcanza el límite, se avisa sin bloquear.
- Marcar un trabajo Terminado lo archiva. Cobros pendientes permanecen activos.

PRUEBA EN UN ORDENADOR (OPCIONAL)
Descomprime el ZIP; con Python instalado, abre una terminal en esa carpeta y
escribe: python3 -m http.server 8765
Visita http://localhost:8765 desde el navegador del MISMO ordenador.
La PWA se puede probar en localhost sin HTTPS, pero en el iPhone se necesita
HTTPS para instalarla de la forma indicada.

ACTUALIZACIONES
Sustituye los archivos publicados; para nuevas versiones del código, cambia
la constante VERSION de sw.js para que se actualice la caché. Los datos se
mantienen en el mismo origen y almacenamiento, pero haz una copia JSON antes
de cualquier actualización. Cambiar dominio/origen NO transfiere los datos:
restaura una copia JSON desde la nueva instalación.

ESTADO DE PRUEBAS
- Probada la interfaz y los formularios en Chromium con almacenamiento simulado.
- Generador PDF probado y PDF visualmente verificado, con varias páginas.
- Sin dependencias externas en tiempo de ejecución.
- NO probada todavía en Safari de un iPhone real ni instalada en un alojamiento
  HTTPS. Estas pruebas son necesarias antes de usarla como única base de datos.

VERSIÓN
2.0 — primera entrega funcional e iterativa.
