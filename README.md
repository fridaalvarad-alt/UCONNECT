# UConnect · Eventos de la UCA

UConnect reúne en un solo lugar los eventos, experiencias y talleres de la Universidad Centroamericana José Simeón Cañas (UCA), en El Salvador. Con la app puedes explorar y buscar actividades, guardarlas como favoritas y reservar tu cupo. También recibes tu ticket, te unes a listas de espera y te llegan avisos de cambios.

Este repositorio contiene el **MVP funcional**: un sitio web responsivo hecho con **HTML5, CSS3 (Flexbox y Grid) y JavaScript puro**, sin frameworks. Está basado en el prototipo de **Alta fidelidad** y en el **Design System** de Figma.

- **Curso:** A. Introducción a la Programación · METACampus · Ciclo II-2026
- **Docente:** Alvaro Torres
- **Equipo:** Frida Umaña, Diego Gutierrez y Shanti Suarez
- **Sitio publicado:** `https://<usuario>.github.io/<repositorio>/` (reemplazar al publicar)

---

## Cómo probarlo

### En línea (GitHub Pages)
Abre el enlace del sitio publicado. La primera vez verás la bienvenida. Después, la app abre directo en **Explorar**.

### En tu computadora
No necesita instalar nada.

1. Descarga o clona el repositorio.
2. Abre `index.html` en el navegador con doble clic.

Si prefieres un servidor local (recomendado, se comporta igual que GitHub Pages):

```bash
# Con Python 3
python3 -m http.server 8000
# y abre http://localhost:8000
```

Con VS Code también puedes usar la extensión **Live Server**.

### Cuenta de prueba

| Correo | Contraseña |
|---|---|
| `prueba@uca.edu.sv` | `Uconnect2026` |

La cuenta pertenece a María López, de la comunidad UCA, y ya trae un historial de reservas de ejemplo. También puedes crear tu propia cuenta. El registro, el correo y Microsoft UCA son simulados: el código de verificación acepta cualquier combinación de 6 dígitos.

> **Importante:** el MVP no tiene servidor. Las cuentas, reservas, favoritos y notificaciones se guardan en el navegador con `localStorage`. Si borras los datos del navegador, la app vuelve a su estado inicial.

---

## Flujos que puedes recorrer

| Flujo | Cómo probarlo |
|---|---|
| Bienvenida | Abre `index.html` en una ventana privada. Verás la pantalla de carga y los pasos P1 y P2. |
| Explorar como invitado | Inicio → destacados, categorías, recomendados, talleres y experiencias. Usa los chips Eventos, Experiencias y Talleres. |
| Categorías | En Inicio, toca una categoría. Dentro, filtra por tipo. |
| Buscar | Toca el buscador. Puedes elegir intereses, escribir (por ejemplo, “jazz”), usar los filtros y elegir un rango de fechas en el calendario. Si escribes algo que no existe, verás la pantalla “Sin resultados”. |
| Detalle de actividad | Abre cualquier actividad. Tiene tres pestañas (Información, Galería y Ubicación con mapa), un visor de fotos y el botón de favorito. |
| Reservar sin cuenta | En una actividad con cupo (por ejemplo, **Sivartango UCA**), toca “Reserva tu cupo”. Se abre “Inicia sesión para reservar”. |
| Registro | Elige UCA o externo. Con UCA puedes usar Microsoft o tu correo institucional. Luego completas tus datos UCA, verificas el código, creas tu @usuario y decides sobre las notificaciones. |
| Reserva confirmada | Con sesión iniciada, reserva **Sivartango UCA**. Luego toca “Agregar a mi calendario” (descarga un `.ics`) y “Ver ticket”. |
| Lista de espera | Reserva **Bootcamp de Diseño UCA** (cupo lleno). Al minuto se “libera” un cupo y llega la notificación “¡Se liberó un cupo!”. |
| Mis reservas | Pestañas **Próximas** y **Pasadas**, el ticket, el calendario y la opción de cancelar la reserva. |
| Favoritos | Toca el corazón de una actividad. Funciona sin cuenta. |
| Notificaciones | Desliza una notificación a la izquierda para eliminarla. También puedes deshacer el borrado o usar “Borrar todas”. |
| Avisos de cambios | En Notificaciones, abre “Cambio de horario” o “Actividad cancelada”. |
| Perfil | Muestra tu perfil y tiene opciones para editar (incluida la foto), Configuración, Ayuda, Historial de eventos y Cerrar sesión. |
| Sin conexión | En las herramientas del navegador (F12 → Network → Offline), desconéctate y verás la pantalla “Sin conexión”. |

---

## Estructura de carpetas

```text
uconnect/
├── index.html              Pantalla de carga y bienvenida (solo la primera vez)
├── inicio.html             Explorar: Todos / Eventos / Experiencias / Talleres
├── categoria.html          Actividades de una categoría (?id=)
├── buscar.html             Buscador, filtros y calendario
├── evento.html             Detalle de actividad (?id=)
├── login.html              Iniciar sesión (y Microsoft UCA)
├── registro.html           Registro por pasos
├── recuperar.html          Recuperar contraseña
├── reservar.html           Confirmar asistencia, confirmada, lista de espera, cupo liberado
├── reservas.html           Mis reservas (Próximas / Pasadas)
├── ticket.html             Ticket de reserva (?codigo=)
├── aviso.html              Evento reprogramado / cancelado
├── favoritos.html          Mis favoritos
├── notificaciones.html     Mis notificaciones
├── perfil.html             Mi perfil
├── editar-perfil.html      Editar mi perfil
├── configuracion.html      Configuración
├── ayuda.html              Ayuda (preguntas frecuentes)
├── historial.html          Historial de eventos
├── favicon.svg
├── .nojekyll               Evita que GitHub Pages procese el sitio con Jekyll
├── css/
│   ├── base.css            Tokens del Design System, reinicio, tipografía, contenedores
│   ├── componentes.css     Botones, chips, tarjetas, hojas, formularios, estados…
│   ├── explorar.css        Inicio, categorías y buscador
│   ├── evento.css          Detalle de actividad
│   ├── acceso.css          Bienvenida, inicio de sesión y registro
│   ├── reservas.css        Reservar, Mis reservas, ticket y avisos
│   └── cuenta.css          Favoritos, notificaciones y perfil
├── js/
│   ├── iconos.js           Sprite SVG con los íconos del Design System
│   ├── datos-eventos.js    Las 34 actividades reales, categorías, facultades y carreras
│   ├── almacenamiento.js   "Backend" simulado con localStorage
│   ├── componentes.js      Utilidades y plantillas compartidas (tarjetas, barra, hojas)
│   ├── acceso.js           Validaciones y hoja Microsoft UCA (login y registro)
│   ├── calendario-ics.js   Genera el archivo .ics de "Agregar a mi calendario"
│   └── <página>.js         Un script por pantalla (inicio.js, evento.js, …)
├── assets/img/
│   ├── campus/             24 fotos del campus en WebP (1200 px) + miniaturas/ (600 px)
│   ├── ilustraciones/      Ilustraciones 3D del Design System
│   └── marca/              Logo y fondo degradado
└── docs/
    ├── expediente-tecnico.md   Arquitectura, decisiones técnicas y manual de uso
    ├── registro-pruebas.md     Plantilla del registro de pruebas con usuarios y mejoras
    └── reparto-de-trabajo.md   Qué sube cada integrante y en qué orden
```

---

## Publicar en GitHub Pages

1. Crea el repositorio del equipo en GitHub (por ejemplo, `uconnect`) y comparte el acceso con el docente (**Settings → Collaborators**).
2. Sube el código siguiendo el orden de [docs/reparto-de-trabajo.md](docs/reparto-de-trabajo.md), para que cada integrante tenga sus commits.
3. En GitHub ve a **Settings → Pages**.
4. En **Source** elige **Deploy from a branch**. Luego elige la rama `main` y la carpeta `/ (root)`, y guarda.
5. En uno o dos minutos el sitio queda publicado en `https://<usuario>.github.io/uconnect/`.

El sitio usa solo rutas relativas, así que funciona igual en la computadora y en GitHub Pages.

---

## Estándares que seguimos

- **HTML semántico:** `header`, `main`, `nav`, `section`, `article`, `dialog`, `dl` y `details`, con encabezados en orden, textos alternativos, `aria-*` en pestañas, interruptores y chips, y un enlace “Saltar al contenido”.
- **CSS por secciones:** cada archivo empieza con un índice numerado. Los colores, radios y sombras salen de las variables del Design System (`base.css`).
- **Responsive con Flexbox y Grid:** el diseño parte del móvil (393 px, como en Figma) y crece a tableta y escritorio (puntos de corte de 640, 768 y 900 px).
- **JavaScript sin duplicación:** las tarjetas, la barra de navegación, las hojas, los avisos y las validaciones se escriben una sola vez y se reutilizan.
- **Nombres claros en minúsculas:** archivos y clases en español, con guiones. Las clases siguen el estilo `bloque__elemento--variante`.
- **Imágenes optimizadas:** fotos en WebP. Las tarjetas usan miniaturas de 600 px y carga diferida (`loading="lazy"`).

---

## Créditos

- Diseño: prototipo de Alta fidelidad y Design System de UConnect (Figma).
- Fotografías del campus UCA proporcionadas por el equipo.
- Información de las actividades tomada del prototipo de Figma (actividades de la UCA, ciclo 2026–2027).
- Tipografía [Hanken Grotesk](https://fonts.google.com/specimen/Hanken+Grotesk) (Google Fonts).
