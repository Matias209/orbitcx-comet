/* =========================================================
   COMET — Páginas
   ---------------------------------------------------------
   Cómo funciona (igual que Nebula):

   1. Cada página HTML tiene <body data-page="...">.
   2. Este archivo lee ese atributo y llama a la función que
      dibuja esa página.
   3. Las reglas de los tickets (guardar, SLA, escalar...)
      están en comet-tickets.js; acá solo se arma la pantalla
      y se conectan los clics.

   Las piezas de pantalla (tarjetas, tablas, tablero, línea de
   tiempo) vienen de orbitcx-ui/v2. Ver orbitcx-ui/patrones.html.

   Orden del archivo:
     1. Utilidades de pantalla
     2. Lista de páginas (arma el menú)
     3. Bandeja
     4. Detalle del ticket
     5. Nuevo ticket
     6. Tablero
     7. Reportes
     8. Arranque
   ========================================================= */


/* =========================================================
   1. UTILIDADES DE PANTALLA
   ========================================================= */

const esc = OrbitCX.esc;
const icono = OrbitCX.icono;
const contenido = () => document.getElementById('contenido');

function badgeEstado(idEstado) {
  const estado = buscarEstado(idEstado);
  return `<span class="ox-badge ${estado.clase}">${esc(estado.nombre)}</span>`;
}

function badgePrioridad(idPrioridad) {
  const prioridad = buscarPrioridad(idPrioridad);
  return `<span class="ox-badge ${prioridad.clase}">${esc(prioridad.nombre)}</span>`;
}

/* Categoría con su ícono, ej: [wifi] Técnico.
   Si un ticket guardado en el navegador tiene una categoría que ya no
   existe en comet-data.js, se muestra su id con un ícono genérico en
   lugar de romper toda la página. */
function textoCategoria(idCategoria) {
  const categoria = buscarCategoria(idCategoria) || { icon: 'ticket', nombre: idCategoria || 'Sin categoría' };
  return `<span class="cm-categoria">${icono(categoria.icon)}${esc(categoria.nombre)}</span>`;
}

/* Color del borde de una fila o tarjeta: solo se marcan los
   tickets que necesitan atención (en riesgo o vencidos). */
function colorUrgencia(ticket) {
  const sla = calcularSla(ticket);
  return sla.estado === 'riesgo' || sla.estado === 'vencido' ? COLOR_SLA[sla.estado] : '';
}

/* Barra fina de SLA con su texto abajo. */
function barraSla(ticket) {
  const sla = calcularSla(ticket);
  const color = COLOR_SLA[sla.estado];
  return `
    <div class="cm-sla">
      <div class="ox-bar" style="--w: ${sla.porcentaje}%; --c: ${color}"><i></i></div>
      <small style="color: ${color}">${esc(textoSla(sla))}</small>
    </div>`;
}

/* Arma las <option> de un <select> a partir de una lista. */
function opciones(lista, elegido, texto = item => item.nombre, valor = item => item.id) {
  return lista.map(item => {
    const v = valor(item);
    return `<option value="${esc(v)}" ${v === elegido ? 'selected' : ''}>${esc(texto(item))}</option>`;
  }).join('');
}

/* Indicador con ícono y color (ver .ox-kpi en orbitcx-ui). */
function indicador(titulo, nombreIcono, color, valor, detalle = '') {
  return `
    <div class="ox-kpi" style="--c: ${color}">
      <small>${icono(nombreIcono)}${esc(titulo)}</small>
      <b>${esc(valor)}</b>
      ${detalle ? `<span class="ox-delta is-flat">${esc(detalle)}</span>` : ''}
    </div>`;
}

function linkTicket(id) {
  return `ticket.html?id=${encodeURIComponent(id)}`;
}

/* Promedio de una lista de números (0 si está vacía). */
function promedio(numeros) {
  return numeros.length ? numeros.reduce((a, b) => a + b, 0) / numeros.length : 0;
}

/* Porcentaje de SLA cumplido entre los tickets ya resueltos. */
function porcentajeSlaCumplido(tickets) {
  const terminados = tickets.filter(t => !esActivo(t));
  if (!terminados.length) return 0;
  const cumplidos = terminados.filter(t => calcularSla(t).estado === 'cumplido');
  return Math.round((cumplidos.length / terminados.length) * 100);
}


/* =========================================================
   2. LISTA DE PÁGINAS
   icon: nombre de un ícono de orbitcx-ui (ver OrbitCX.iconos)
   ========================================================= */

const PAGINAS = [
  { id: 'bandeja',  archivo: 'index.html',    icon: 'bandeja',  titulo: 'Bandeja',      enMenu: true },
  { id: 'nuevo',    archivo: 'nuevo.html',    icon: 'mas',      titulo: 'Nuevo ticket', enMenu: true },
  { id: 'tablero',  archivo: 'tablero.html',  icon: 'tablero',  titulo: 'Tablero',      enMenu: true },
  { id: 'reportes', archivo: 'reportes.html', icon: 'reportes', titulo: 'Reportes',     enMenu: true },
  { id: 'ticket',   archivo: 'ticket.html',   icon: 'ticket',   titulo: 'Ticket',       enMenu: false }
];

function armarMenu() {
  const activos = leerTickets().filter(esActivo).length;

  OrbitCX.shell({
    module: 'comet',
    title: 'Comet',
    org: `${COMET.empresa}, ${COMET.area.toLowerCase()}`,
    nav: PAGINAS.filter(p => p.enMenu).map(pagina => ({
      icon: pagina.icon,
      label: pagina.titulo,
      href: pagina.archivo,
      count: pagina.id === 'bandeja' ? activos : null
    }))
  });
}

function armarEncabezado(titulo, bajada, acciones = '') {
  document.getElementById('encabezado').innerHTML = `
    <button class="ox-btn ox-btn-secondary ox-menu-btn" type="button" data-ox-menu>${icono('menu')}Menú</button>
    <div class="ox-page-head">
      <div>
        <h1>${esc(titulo)}</h1>
        <p>${esc(bajada)}</p>
      </div>
      ${acciones ? `<div class="ox-row">${acciones}</div>` : ''}
    </div>`;
}

const BOTON_NUEVO = `<a class="ox-btn ox-btn-primary" href="nuevo.html">${icono('mas')}Nuevo ticket</a>`;


/* =========================================================
   3. BANDEJA
   ========================================================= */

/* Lo que eligió el usuario en los filtros. */
const filtros = { estado: 'activos', prioridad: '', categoria: '', agente: '', texto: '' };

/* Un <select> de filtro, con su etiqueta oculta para lectores de pantalla. */
function selectFiltro(id, etiqueta, opcionesHtml) {
  return `<div class="ox-field"><label class="ox-sr" for="${id}">${etiqueta}</label><select id="${id}">${opcionesHtml}</select></div>`;
}

function paginaBandeja() {
  armarEncabezado('Bandeja', 'Todos los tickets, ordenados por lo que vence primero.', BOTON_NUEVO);

  const tickets = leerTickets();
  const activos = tickets.filter(esActivo);
  const enRiesgo = activos.filter(t => ['riesgo', 'vencido'].includes(calcularSla(t).estado));
  const sinAsignar = activos.filter(t => !t.agente);

  const opcionesEstado = [
    { id: 'activos', nombre: 'Activos' },
    { id: 'todos', nombre: 'Todos los estados' },
    ...COMET.estados
  ];

  return `
    <div class="ox-kpis">
      ${indicador('Activos', 'bandeja', 'var(--ox-brand)', activos.length)}
      ${indicador('En riesgo o vencidos', 'alerta', 'var(--ox-danger)', enRiesgo.length, 'Vencen pronto o ya vencieron')}
      ${indicador('Sin asignar', 'usuario', 'var(--ox-warn)', sinAsignar.length)}
      ${indicador('SLA cumplido', 'escudo', 'var(--ox-ok)', `${porcentajeSlaCumplido(tickets)}%`, 'Sobre los tickets resueltos')}
    </div>

    <div class="ox-toolbar">
      <label class="ox-search">${icono('buscar')}<span class="ox-sr">Buscar</span>
        <input id="fTexto" type="search" placeholder="Buscar por número, asunto o cliente" value="${esc(filtros.texto)}"></label>
      ${selectFiltro('fEstado', 'Estado', opciones(opcionesEstado, filtros.estado))}
      ${selectFiltro('fPrioridad', 'Prioridad', `<option value="">Todas las prioridades</option>${opciones(COMET.prioridades, filtros.prioridad)}`)}
      ${selectFiltro('fCategoria', 'Categoría', `<option value="">Todas las categorías</option>${opciones(COMET.categorias, filtros.categoria)}`)}
      ${selectFiltro('fAgente', 'Agente', `<option value="">Todos los agentes</option><option value="sin" ${filtros.agente === 'sin' ? 'selected' : ''}>Sin asignar</option>${opciones(COMET.agentes, filtros.agente)}`)}
    </div>

    <div class="ox-table-wrap">
      <table class="ox-table cm-tabla">
        <thead><tr><th>Ticket</th><th>Asunto</th><th>Categoría</th><th>Prioridad</th><th>Agente</th><th>SLA</th><th>Estado</th></tr></thead>
        <tbody id="filasBandeja"></tbody>
      </table>
    </div>

    <div class="ox-row" style="justify-content: space-between">
      <small class="ox-muted" id="cantidadBandeja"></small>
      <button class="ox-btn ox-btn-ghost is-small" type="button" id="restaurar">${icono('recargar')}Restaurar tickets de ejemplo</button>
    </div>`;
}

/* Ordena por urgencia: primero los activos con menos SLA
   restante; los pausados después; los resueltos al final. */
function ordenarPorUrgencia(a, b) {
  const peso = ticket => {
    const sla = calcularSla(ticket);
    if (!esActivo(ticket)) return 1e9 - new Date(ticket.resuelto).getTime() / 60000;
    if (sla.estado === 'pausado') return 1e8 + sla.restantes;
    return sla.restantes;
  };
  return peso(a) - peso(b);
}

function cumpleFiltros(ticket) {
  if (filtros.estado === 'activos' && !esActivo(ticket)) return false;
  if (!['activos', 'todos'].includes(filtros.estado) && ticket.estado !== filtros.estado) return false;
  if (filtros.prioridad && ticket.prioridad !== filtros.prioridad) return false;
  if (filtros.categoria && ticket.categoria !== filtros.categoria) return false;
  if (filtros.agente === 'sin' && ticket.agente) return false;
  if (filtros.agente && filtros.agente !== 'sin' && ticket.agente !== filtros.agente) return false;

  const texto = filtros.texto.toLowerCase();
  if (texto) {
    const dondeBuscar = `${ticket.id} ${ticket.asunto} ${ticket.cliente}`.toLowerCase();
    if (!dondeBuscar.includes(texto)) return false;
  }
  return true;
}

function mostrarFilasBandeja() {
  const tickets = leerTickets().filter(cumpleFiltros).sort(ordenarPorUrgencia);

  document.getElementById('filasBandeja').innerHTML = tickets.map(ticket => {
    const color = colorUrgencia(ticket);
    return `
      <tr data-id="${esc(ticket.id)}"${color ? ` style="--c: ${color}"` : ''}>
        <td class="ox-mono ox-muted">${esc(ticket.id)}</td>
        <td><a href="${linkTicket(ticket.id)}">${esc(ticket.asunto)}</a><small class="cm-sub">${esc(ticket.cliente)}, por ${esc(ticket.canal.toLowerCase())}</small></td>
        <td>${textoCategoria(ticket.categoria)}</td>
        <td>${badgePrioridad(ticket.prioridad)}</td>
        <td>${ticket.agente ? esc(nombreAgente(ticket.agente)) : '<span class="ox-muted">Sin asignar</span>'}</td>
        <td>${barraSla(ticket)}</td>
        <td>${badgeEstado(ticket.estado)}</td>
      </tr>`;
  }).join('') || `<tr><td colspan="7"><div class="ox-empty-state">${icono('bandeja')}<b>No hay tickets con estos filtros</b><p>Pruebe con otro estado o busque por el número de cliente.</p></div></td></tr>`;

  document.getElementById('cantidadBandeja').textContent = `${tickets.length} ${tickets.length === 1 ? 'ticket' : 'tickets'}`;
}

function activarBandeja() {
  mostrarFilasBandeja();

  // Cada filtro guarda su valor y vuelve a dibujar la tabla
  const campos = { fTexto: 'texto', fEstado: 'estado', fPrioridad: 'prioridad', fCategoria: 'categoria', fAgente: 'agente' };
  Object.entries(campos).forEach(([idCampo, filtro]) => {
    document.getElementById(idCampo).addEventListener('input', evento => {
      filtros[filtro] = evento.target.value;
      mostrarFilasBandeja();
    });
  });

  // Un clic en cualquier parte de la fila abre el ticket
  document.getElementById('filasBandeja').addEventListener('click', evento => {
    const fila = evento.target.closest('tr[data-id]');
    if (fila) location.href = linkTicket(fila.dataset.id);
  });

  document.getElementById('restaurar').addEventListener('click', () => {
    restaurarEjemplos();
    location.reload();
  });
}


/* =========================================================
   4. DETALLE DEL TICKET
   ========================================================= */

function idDeLaUrl() {
  return new URLSearchParams(location.search).get('id');
}

/* Color del punto de cada evento en la línea de tiempo. */
const COLOR_EVENTO = {
  creado: 'var(--ox-brand)',
  asignado: 'var(--ox-constellation)',
  escalado: 'var(--ox-danger)',
  comentario: 'var(--ox-text)'
};

/* Los comentarios se muestran como mensaje; los cambios
   automáticos (estado, prioridad, asignación) como una línea. */
function eventoDeLaTrayectoria(evento) {
  const color = evento.interno ? 'var(--ox-warn)' : (COLOR_EVENTO[evento.tipo] || 'var(--ox-faint)');
  const esMensaje = evento.tipo === 'comentario';
  const etiqueta = evento.interno ? '<span class="ox-muted">nota interna</span>' : '';

  return `
    <li style="--c: ${color}">
      <div class="ox-timeline-head"><b>${esc(evento.autor)}</b>${etiqueta}<time>${fechaYHora(evento.fecha)}</time></div>
      ${esMensaje
        ? `<div class="ox-timeline-body ${evento.interno ? 'is-note' : ''}">${esc(evento.texto)}</div>`
        : `<div class="cm-evento-sistema">${esc(evento.texto)}</div>`}
    </li>`;
}

function paginaTicket() {
  const ticket = buscarTicket(idDeLaUrl());

  if (!ticket) {
    armarEncabezado('Ticket no encontrado', 'Puede que el número esté mal o que se hayan restaurado los ejemplos.');
    return `<a class="ox-btn ox-btn-secondary" href="index.html" style="justify-self: start">${icono('anterior')}Volver a la bandeja</a>`;
  }

  armarEncabezado(ticket.asunto, `${ticket.id}. Lo abrió ${ticket.cliente} por ${ticket.canal.toLowerCase()}, ${haceCuanto(ticket.creado)}.`,
    `<a class="ox-btn ox-btn-secondary" href="index.html">${icono('anterior')}Bandeja</a>`);

  const sla = calcularSla(ticket);
  const prioridad = buscarPrioridad(ticket.prioridad);
  const articulo = articuloSugerido(ticket);
  const siguienteNivel = COMET.niveles[COMET.niveles.indexOf(ticket.nivel) + 1];
  const puedeEscalar = esActivo(ticket) && Boolean(siguienteNivel);

  return `
    <div class="ox-split">
      <section class="ox-card is-solid">
        <div class="ox-row">${badgeEstado(ticket.estado)}${badgePrioridad(ticket.prioridad)}<span class="ox-chip">${textoCategoria(ticket.categoria)}</span><span class="ox-chip">Nivel ${esc(ticket.nivel)}</span></div>
        <p class="cm-descripcion">${esc(ticket.descripcion)}</p>

        <div class="ox-card-head cm-trayectoria-titulo"><h3>${icono('reloj')}Trayectoria</h3><small class="ox-muted">${ticket.eventos.length} eventos</small></div>
        <ol class="ox-timeline">${ticket.eventos.map(eventoDeLaTrayectoria).join('')}</ol>

        <form class="cm-comentar" id="formComentario">
          <div class="ox-field">
            <label for="textoComentario">Responder</label>
            <textarea id="textoComentario" rows="3" placeholder="Escriba una respuesta para el cliente o una nota para el equipo" required></textarea>
          </div>
          <div class="ox-row" style="justify-content: space-between">
            <label class="cm-check"><input type="checkbox" id="esInterno"> Nota interna (el cliente no la ve)</label>
            <button class="ox-btn ox-btn-primary" type="submit">Agregar comentario</button>
          </div>
        </form>
      </section>

      <aside class="cm-costado">
        <section class="ox-card">
          <div class="ox-card-head"><h3>${icono('escudo')}SLA</h3><small class="ox-muted">${prioridad.slaHoras} h por ser prioridad ${esc(prioridad.nombre.toLowerCase())}</small></div>
          ${barraSla(ticket)}
          ${sla.estado === 'pausado' ? '<p class="cm-ayuda">El reloj está detenido mientras se espera al cliente.</p>' : ''}
        </section>

        <form class="ox-card cm-gestion" id="formGestion">
          <div class="ox-card-head"><h3>${icono('editar')}Gestión</h3></div>
          <div class="ox-field"><label for="gEstado">Estado</label><select id="gEstado">${opciones(COMET.estados, ticket.estado)}</select></div>
          <div class="ox-field"><label for="gPrioridad">Prioridad</label><select id="gPrioridad">${opciones(COMET.prioridades, ticket.prioridad)}</select></div>
          <div class="ox-field"><label for="gAgente">Agente</label>
            <select id="gAgente"><option value="">Sin asignar</option>${opciones(COMET.agentes, ticket.agente)}</select></div>
          <dl class="ox-props">
            <dt>Cliente</dt><dd>${esc(ticket.cliente)}</dd>
            <dt>Número</dt><dd class="ox-mono">${esc(ticket.numeroCliente)}</dd>
            <dt>Creado</dt><dd>${fechaYHora(ticket.creado)}</dd>
          </dl>
          <div class="ox-row">
            <button class="ox-btn ox-btn-secondary" type="submit">Guardar cambios</button>
            <button class="ox-btn ox-btn-ghost" type="button" id="escalar" ${puedeEscalar ? '' : 'disabled'}>${icono('escalar')}Escalar a ${puedeEscalar ? esc(siguienteNivel) : 'otro nivel'}</button>
          </div>
        </form>

        ${articulo ? `
          <a class="ox-card cm-nebula" href="${esc(articulo.link)}">
            ${icono('libro')}
            <span><small>Artículo sugerido de Nebula</small><b>${esc(articulo.titulo)}</b></span>
          </a>` : ''}
      </aside>
    </div>`;
}

function activarTicket() {
  const id = idDeLaUrl();
  if (!buscarTicket(id)) return;

  // Después de cada cambio se vuelve a dibujar la página entera
  const redibujar = () => iniciar();

  document.getElementById('formGestion').addEventListener('submit', evento => {
    evento.preventDefault();
    actualizarTicket(id, ticket => {
      cambiarEstado(ticket, document.getElementById('gEstado').value);
      cambiarPrioridad(ticket, document.getElementById('gPrioridad').value);
      cambiarAgente(ticket, document.getElementById('gAgente').value || null);
    });
    redibujar();
  });

  document.getElementById('escalar').addEventListener('click', () => {
    actualizarTicket(id, escalar);
    redibujar();
  });

  document.getElementById('formComentario').addEventListener('submit', evento => {
    evento.preventDefault();
    const texto = document.getElementById('textoComentario').value.trim();
    if (!texto) return;
    actualizarTicket(id, ticket => comentar(ticket, texto, document.getElementById('esInterno').checked));
    redibujar();
  });
}


/* =========================================================
   5. NUEVO TICKET
   Si se llega desde Nebula, la URL trae la categoría y el
   asunto: nuevo.html?nuevo=1&categoria=Tecnico&asunto=...
   ========================================================= */

function paginaNuevo() {
  armarEncabezado('Nuevo ticket', 'Registre el caso del cliente. El SLA empieza a correr al crearlo.');

  const parametros = new URLSearchParams(location.search);
  const desdeNebula = parametros.get('nuevo') === '1';
  const categoria = buscarCategoria(parametros.get('categoria')) ? parametros.get('categoria') : 'Tecnico';
  const asunto = parametros.get('asunto') || '';

  return `
    ${desdeNebula ? `
      <div class="ox-item cm-aviso-nebula" style="--c: var(--ox-nebula)">${icono('libro')}
        <span>Viene desde Nebula: la categoría y el asunto ya están cargados.</span></div>` : ''}

    <div class="ox-split">
      <form class="ox-card is-solid ox-form" id="formNuevo">
        <h3 class="cm-grupo">Cliente</h3>
        <div class="ox-field"><label for="nCliente">Nombre y apellido</label><input id="nCliente" required maxlength="80"></div>
        <div class="ox-field"><label for="nNumero">Número de cliente</label><input id="nNumero" placeholder="BT-00000" maxlength="12"></div>
        <div class="ox-field"><label for="nCanal">Canal</label><select id="nCanal">${opciones(COMET.canales, 'WhatsApp', c => c, c => c)}</select></div>

        <h3 class="cm-grupo">Caso</h3>
        <div class="ox-field"><label for="nCategoria">Categoría</label><select id="nCategoria">${opciones(COMET.categorias, categoria)}</select></div>
        <div class="ox-field"><label for="nPrioridad">Prioridad</label><select id="nPrioridad">${opciones(COMET.prioridades, 'media', p => `${p.nombre} (SLA de ${p.slaHoras} h)`)}</select></div>
        <div class="ox-field"><label for="nAgente">Asignar a</label><select id="nAgente"><option value="">Sin asignar</option>${opciones(COMET.agentes, '')}</select></div>
        <div class="ox-field is-wide"><label for="nAsunto">Asunto</label><input id="nAsunto" required maxlength="90" value="${esc(asunto)}" placeholder="Qué le pasa al cliente, en una línea"></div>
        <div class="ox-field is-wide"><label for="nDescripcion">Descripción</label>
          <textarea id="nDescripcion" rows="4" required maxlength="600" placeholder="Qué pasó, desde cuándo y qué se probó"></textarea></div>

        <div class="ox-form-actions">
          <a class="ox-btn ox-btn-secondary" href="index.html">Cancelar</a>
          <button class="ox-btn ox-btn-primary" type="submit">Crear ticket</button>
        </div>
      </form>

      <aside class="ox-card">
        <div class="ox-card-head"><h3>${icono('reloj')}Tiempos de resolución</h3></div>
        <dl class="ox-props">
          ${COMET.prioridades.map(p => `<dt>${badgePrioridad(p.id)}</dt><dd>${p.slaHoras} horas</dd>`).join('')}
        </dl>
        <p class="cm-ayuda">El reloj se detiene mientras el ticket está esperando al cliente.</p>
      </aside>
    </div>`;
}

function activarNuevo() {
  document.getElementById('formNuevo').addEventListener('submit', evento => {
    evento.preventDefault();
    const valor = id => document.getElementById(id).value.trim();

    const ticket = crearTicket({
      cliente: valor('nCliente'),
      numeroCliente: valor('nNumero') || 'BT-00000',
      canal: valor('nCanal'),
      categoria: valor('nCategoria'),
      prioridad: valor('nPrioridad'),
      agente: valor('nAgente'),
      asunto: valor('nAsunto'),
      descripcion: valor('nDescripcion')
    });
    location.href = linkTicket(ticket.id);
  });
}


/* =========================================================
   6. TABLERO
   Una columna por estado. Las tarjetas se arrastran de una
   columna a otra para cambiar el estado del ticket.
   ========================================================= */

/* "Cerrado" no aparece: el tablero muestra el trabajo del día. */
const COLUMNAS_TABLERO = ['abierto', 'progreso', 'esperando', 'escalado', 'resuelto'];

function tarjetaTablero(ticket) {
  const color = colorUrgencia(ticket);
  return `
    <a class="ox-board-card cm-tarjeta" href="${linkTicket(ticket.id)}" draggable="true" data-id="${esc(ticket.id)}"${color ? ` style="--c: ${color}"` : ''}>
      <b>${esc(ticket.asunto)}</b>
      <div class="ox-row">${badgePrioridad(ticket.prioridad)}${textoCategoria(ticket.categoria)}</div>
      ${barraSla(ticket)}
      <footer><span class="ox-mono">${esc(ticket.id)}</span><span>${esc(nombreAgente(ticket.agente))}</span></footer>
    </a>`;
}

function paginaTablero() {
  armarEncabezado('Tablero', 'Arrastre una tarjeta a otra columna para cambiar su estado.', BOTON_NUEVO);

  const tickets = leerTickets().sort(ordenarPorUrgencia);

  return `
    <div class="ox-board" style="--cols: ${COLUMNAS_TABLERO.length}">
      ${COLUMNAS_TABLERO.map(idEstado => {
        const deEstaColumna = tickets.filter(t => t.estado === idEstado);
        return `
          <section class="ox-board-col cm-columna-tablero" data-estado="${idEstado}">
            <header>${badgeEstado(idEstado)}<span class="ox-count">${deEstaColumna.length}</span></header>
            ${deEstaColumna.map(tarjetaTablero).join('') || '<div class="ox-empty">Sin tickets</div>'}
          </section>`;
      }).join('')}
    </div>`;
}

function activarTablero() {
  let idArrastrado = null;

  document.querySelectorAll('.cm-tarjeta').forEach(tarjeta => {
    tarjeta.addEventListener('dragstart', () => {
      idArrastrado = tarjeta.dataset.id;
      tarjeta.classList.add('is-arrastrando');
    });
    tarjeta.addEventListener('dragend', () => tarjeta.classList.remove('is-arrastrando'));
  });

  document.querySelectorAll('.cm-columna-tablero').forEach(columna => {
    // Sin preventDefault el navegador no permite soltar acá
    columna.addEventListener('dragover', evento => {
      evento.preventDefault();
      columna.classList.add('is-destino');
    });
    columna.addEventListener('dragleave', () => columna.classList.remove('is-destino'));
    columna.addEventListener('drop', evento => {
      evento.preventDefault();
      if (!idArrastrado) return;
      actualizarTicket(idArrastrado, ticket => cambiarEstado(ticket, columna.dataset.estado));
      idArrastrado = null;
      iniciar(); // vuelve a dibujar el tablero con el cambio
    });
  });
}


/* =========================================================
   7. REPORTES
   Todo se calcula en el momento a partir de los tickets.
   ========================================================= */

/* Una fila de gráfico: etiqueta, barra y valor.
   "etiqueta" ya viene como HTML seguro (escapado o con ícono). */
function filaGrafico(etiqueta, valor, maximo, textoValor, color = 'var(--ox-comet)') {
  const ancho = maximo ? (valor / maximo) * 100 : 0;
  return `
    <div class="cm-fila-grafico">
      <span>${etiqueta}</span>
      <div class="ox-bar" style="--w: ${ancho}%; --c: ${color}"><i></i></div>
      <b>${esc(textoValor)}</b>
    </div>`;
}

function paginaReportes() {
  armarEncabezado('Reportes', 'Indicadores calculados con los tickets actuales.');

  const tickets = leerTickets();
  const terminados = tickets.filter(t => !esActivo(t));
  const tiempoMedio = promedio(terminados.map(t => calcularSla(t).usados));

  // SLA cumplido por categoría
  const porCategoria = COMET.categorias.map(categoria => {
    const deLaCategoria = tickets.filter(t => t.categoria === categoria.id);
    return { categoria, total: deLaCategoria.length, cumplido: porcentajeSlaCumplido(deLaCategoria) };
  });

  // Cantidad de tickets por canal
  const porCanal = COMET.canales.map(canal => ({ canal, total: tickets.filter(t => t.canal === canal).length }));
  const maximoCanal = Math.max(...porCanal.map(c => c.total));

  // Carga de cada agente
  const porAgente = COMET.agentes.map(agente => {
    const suyos = tickets.filter(t => t.agente === agente.id);
    return { agente, activos: suyos.filter(esActivo).length, resueltos: suyos.filter(t => !esActivo(t)).length };
  });
  const maximoAgente = Math.max(...porAgente.map(a => a.activos + a.resueltos));

  return `
    <div class="ox-kpis">
      ${indicador('Tickets', 'ticket', 'var(--ox-brand)', tickets.length)}
      ${indicador('Resueltos', 'check', 'var(--ox-ok)', terminados.length)}
      ${indicador('Tiempo medio de resolución', 'reloj', 'var(--ox-nebula)', textoDuracion(tiempoMedio))}
      ${indicador('SLA cumplido', 'escudo', 'var(--ox-constellation)', `${porcentajeSlaCumplido(tickets)}%`, 'Meta del equipo: 80%')}
    </div>

    <div class="ox-grid" style="--min: 320px">
      <section class="ox-card">
        <div class="ox-card-head"><h3>SLA cumplido por categoría</h3></div>
        ${porCategoria.map(fila => filaGrafico(textoCategoria(fila.categoria.id), fila.cumplido, 100,
          fila.total ? `${fila.cumplido}%` : '–', fila.cumplido >= 80 ? 'var(--ox-ok)' : 'var(--ox-warn)')).join('')}
        <p class="cm-ayuda">Sobre los tickets ya resueltos. Meta del equipo: 80%.</p>
      </section>

      <section class="ox-card">
        <div class="ox-card-head"><h3>Tickets por canal</h3></div>
        ${porCanal.map(fila => filaGrafico(esc(fila.canal), fila.total, maximoCanal, String(fila.total))).join('')}
      </section>

      <section class="ox-card">
        <div class="ox-card-head"><h3>Carga por agente</h3><small class="ox-muted">Activos y resueltos</small></div>
        ${porAgente.map(fila => filaGrafico(esc(fila.agente.nombre), fila.activos + fila.resueltos, maximoAgente,
          `${fila.activos} y ${fila.resueltos}`)).join('')}
      </section>
    </div>`;
}


/* =========================================================
   8. ARRANQUE
   ========================================================= */

const RENDER = {
  bandeja:  { dibujar: paginaBandeja,  activar: activarBandeja },
  ticket:   { dibujar: paginaTicket,   activar: activarTicket },
  nuevo:    { dibujar: paginaNuevo,    activar: activarNuevo },
  tablero:  { dibujar: paginaTablero,  activar: activarTablero },
  reportes: { dibujar: paginaReportes }
};

function iniciar() {
  const idPagina = document.body.dataset.page;

  // Nebula abre Comet con index.html?nuevo=1&...: lo mandamos al formulario
  if (idPagina === 'bandeja' && new URLSearchParams(location.search).get('nuevo') === '1') {
    location.replace(`nuevo.html${location.search}`);
    return;
  }

  const render = RENDER[idPagina];
  // Cada "dibujar" también arma su encabezado, por eso va antes del menú
  contenido().innerHTML = render.dibujar();
  armarMenu();
  if (render.activar) render.activar();

  document.getElementById('pie').textContent =
    `Comet v${COMET.version}. ${COMET.empresa} es una empresa ficticia: todos los datos son de ejemplo y se guardan solo en este navegador. Imagen de fondo generada con IA.`;
}

iniciar();
