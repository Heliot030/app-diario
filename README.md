# Diario — Escritura terapéutica y detección temprana de bienestar emocional

Aplicación web minimalista diseñada como un espacio seguro y libre de juicios para escribir pensamientos diarios, registrar estados de ánimo y grabar notas de voz, integrando un analizador léxico local que detecta patrones sostenidos de desgaste emocional y conecta con ayuda profesional gratuita en México.

**Demo en vivo:** https://app-diario.amplify.app

---

## El reto que resuelve
1. **Desahogo sin estigma ni vigilancia:** Todo el contenido y el análisis ocurren de forma privada en el navegador (`localStorage`), eliminando la fricción de compartir emociones difíciles.
2. **Detección temprana con control de falsos positivos:** Evalúa tendencias a lo largo de una ventana de 4 entradas (agotamiento, culpa, vacío/aislamiento, desesperanza y lenguaje absolutista) para distinguir un mal día aislado de un patrón persistente, además de activar apoyo inmediato ante expresiones críticas.
3. **Puente con la terapia profesional:** Permite documentar fechas, emociones y reflexiones para compartirlas en consulta con un terapeuta y ofrece contacto directo 24/7 con la **Línea de la Vida (800 911 2000)**.

---

## Arquitectura y servicios de AWS utilizados
* **AWS Amplify Hosting:** Alojamiento web estático con despliegue continuo (CI/CD) conectado directamente al repositorio de GitHub (`amplify.yml`).
* **Certificado SSL/TLS (HTTPS):** Provisto por Amplify para habilitar de forma segura la API de micrófono del navegador (`MediaRecorder`) en las notas de voz.
* **Arquitectura Serverless / Estática de bajo costo:** HTML5, Tailwind CSS y JavaScript modular (`storage.js`, `analyzer.js`, `audio.js`, `app.js`) sin servidores activos 24/7 ni bases de datos expuestas, optimizando el consumo de créditos de AWS.

---

## Estructura del proyecto
```text
├── index.html        # Interfaz editorial responsiva (modo claro/oscuro)
├── css/
│   └── styles.css    # Paleta cálida de papel y tinta
├── js/
│   ├── storage.js    # Persistencia local y gestión de estado
│   ├── analyzer.js   # Motor de análisis léxico ponderado y tendencia
│   ├── audio.js      # Grabación, reproducción y descarga de notas de voz
│   └── app.js        # Controlador de vistas y alertas de acompañamiento
├── amplify.yml       # Especificación de build para AWS Amplify
└── package.json      # Metadatos del proyecto para el agente de build