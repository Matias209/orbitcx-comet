# Comet: helpdesk de soporte técnico

> Parte de **OrbitCX**, una suite de herramientas para Customer Experience.
> Comet es el planeta de la *atención*: cada caso de un cliente es un ticket con su trayectoria, su prioridad y su reloj de SLA.

**[Ver la demo en vivo](https://matias209.github.io/orbitcx-comet/)**

![Captura de la bandeja de Comet](docs/captura.webp)

---

## El problema

Cuando los casos se siguen por chat, mail o planillas, nadie sabe con certeza cuáles están por vencer, quién tiene cada uno ni qué se le dijo al cliente. Los casos urgentes se pierden entre los demás y los reclamos se repiten.

## La solución

Un helpdesk donde cada caso queda registrado como ticket:

| Página | Qué hace |
|---|---|
| **Bandeja** | Todos los tickets ordenados por urgencia de SLA, con filtros por estado, prioridad, categoría y agente |
| **Ticket** | El detalle del caso con su trayectoria completa, comentarios públicos o internos, cambios de estado, prioridad y agente, escalamiento N1 → N2 → N3 y el artículo sugerido de Nebula |
| **Nuevo ticket** | Formulario de alta. Si se llega desde Nebula, viene con la categoría y el asunto cargados |
| **Tablero** | Vista Kanban: se arrastra una tarjeta a otra columna para cambiar el estado |
| **Reportes** | SLA cumplido por categoría, tickets por canal, tiempo medio de resolución y carga por agente |

### Reglas del negocio

- **SLA según prioridad:** Alta 4 h, Media 24 h, Baja 72 h. La barra se pone ámbar cuando queda menos del 25 % del tiempo y roja cuando vence.
- **"Esperando cliente" pausa el reloj:** el tiempo que se espera una respuesta del cliente no cuenta para el SLA.
- **Cada cambio queda registrado** en la trayectoria del ticket, con autor y hora.
- **Escalar** sube un nivel y pasa el ticket a "Escalado".

> Basado en la gestión de reclamos de un contact center real. Esta versión usa una empresa ficticia, **Big Tower** (telecomunicaciones), y todos los datos son de ejemplo. Las fechas de los tickets se calculan desde el momento en que se abre la demo, para que siempre parezca en vivo.

## Tecnologías

- **HTML, CSS y JavaScript**, sin frameworks ni dependencias
- **localStorage** para guardar los tickets en el navegador (con un botón para restaurar los ejemplos)
- **Drag and drop nativo de HTML5** para el tablero
- **GitHub Pages** para publicarlo
- **[OrbitCX UI](https://github.com/matias209/orbitcx-ui)**, el sistema de diseño compartido de la suite (versión `v2`)

## Cómo está organizado el código

```
orbitcx-comet/
├── index.html, ticket.html, ...   una página por sección (casi vacías)
└── assets/
    ├── js/
    │   ├── comet-data.js          configuración (estados, prioridades, SLA, agentes) y tickets de ejemplo
    │   ├── comet-tickets.js       las reglas: guardar, cambiar estado, escalar, calcular el SLA
    │   └── comet.js               las pantallas: arma cada página y conecta los clics
    ├── css/comet.css              estilos propios de Comet (prefijo cm-)
    └── img/favicon.svg
```

El código está separado en tres capas, y cada una se puede leer sola:

1. **Datos** (`comet-data.js`): qué estados, prioridades y categorías existen. Para cambiar un SLA se cambia un número acá.
2. **Reglas** (`comet-tickets.js`): no dibuja nada. Solo sabe cómo cambia un ticket. Por ejemplo, `calcularSla(ticket)` devuelve cuánto tiempo le queda.
3. **Pantallas** (`comet.js`): cada página tiene una función `dibujar` que arma el HTML y una función `activar` que conecta los botones.

## Integración con la suite

- **Desde Nebula** se abre un ticket con `index.html?nuevo=1&categoria=Tecnico&asunto=...`, y el formulario llega precargado.
- **Hacia Nebula:** cada ticket sugiere el procedimiento que lo resuelve, según su categoría y las palabras del asunto.
- El equipo de agentes es el mismo que usan Mission Control y Constellation.

## Cómo correrlo en tu computadora

Comet usa el sistema de diseño de la carpeta hermana `orbitcx-ui`:

```bash
git clone https://github.com/matias209/orbitcx-ui.git
git clone https://github.com/matias209/orbitcx-comet.git
python -m http.server 8000
```

Y se abre `http://localhost:8000/orbitcx-comet/`.

## La suite OrbitCX

| Módulo | Qué hace | Links |
|---|---|---|
| **Nebula** | Base de conocimiento | [Demo](https://matias209.github.io/orbitcx-nebula/) · [Código](https://github.com/matias209/orbitcx-nebula) |
| **Comet** | Helpdesk de tickets con prioridad y SLA (este repo) | [Demo](https://matias209.github.io/orbitcx-comet/) · [Código](https://github.com/matias209/orbitcx-comet) |
| **Mission Control** | Panel de supervisión del contact center | [Demo](https://matias209.github.io/orbitcx-mission-control/) · [Código](https://github.com/matias209/orbitcx-mission-control) |
| **Constellation** | Puntaje y evaluación de agentes | [Demo](https://matias209.github.io/orbitcx-constellation/) · [Código](https://github.com/matias209/orbitcx-constellation) |

La portada de la suite, con cómo se conectan los módulos, está en **[matias209.github.io/orbitcx-ui](https://matias209.github.io/orbitcx-ui/)**.

---

Hecho por **Matías Samuel Díaz**. [Portfolio](https://matias209.github.io/portfolio/) | [LinkedIn](https://linkedin.com/in/matias-díaz-sánchez)
