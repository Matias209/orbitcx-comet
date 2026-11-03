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
const contenido = () => document.getElementById('contenido');

function badgeEstado(idEstado) {
  const estado = buscarEstado(idEstado);
  return `<span class="ox-badge ${estado.clase}">${esc(estado.nombre)}</span>`;
}

function badgePrioridad(idPrioridad) {
  const prioridad = buscarPrioridad(idPrioridad);
  return `<span class="ox-badge ${prioridad.clase}">${esc(prioridad.nombre)}</span>`;
}

/* Barra de SLA con su texto abajo. */
function barraSla(ticket) {
  const sla = calcularSla(ticket);
  const color = COLOR_SLA[sla.estado];
  return `
    <div class="cm-sla">
      <div class="ox-bar" style="--w:${sla.porcentaje}%;--c:${color}"><i></i></div>
      <small style="color:${color}">${esc(textoSla(sla))}</small>
    </div>`;
}

/* Arma las <option> de un <select> a partir de una lista. */
function opciones(lista, elegido, texto = item => item.nombre, valor = item => item.id) {
  return lista.map(item => {
    const v = valor(item);
    return `<option value="${esc(v)}" ${v === elegido ? 'selected' : ''}>${esc(texto(item))}</option>`;
  }).join('');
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
   ========================================================= */

const PAGINAS = [
  { id: 'bandeja',  archivo: 'index.html',    icon: '📥', titulo: 'Bandeja',      enMenu: true },
  { id: 'nuevo',    archivo: 'nuevo.html',    icon: '➕', titulo: 'Nuevo ticket', enMenu: true },
  { id: 'tablero',  archivo: 'tablero.html',  icon: '🗂️', titulo: 'Tablero',      enMenu: true },
  { id: 'reportes', archivo: 'reportes.html', icon: '📊', titulo: 'Reportes',     enMenu: true },
  { id: 'ticket',   archivo: 'ticket.html',   icon: '🎫', titulo: 'Ticket',       enMenu: false }
];

function armarMenu() {
  const activos = leerTickets().filter(esActivo).length;

  OrbitCX.shell({
    module: 'comet',
    title: 'Comet',
    org: `${COMET.empresa} · ${COMET.area}`,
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
    <div class="ox-page-head">
      <div>
        <button class="ox-btn ox-btn-secondary ox-menu-btn" type="button" data-ox-menu>☰ Menú</button>
        <div class="ox-eyebrow">Comet · Helpdesk</div>
        <h1>${esc(titulo)}</h1>
        <p>${esc(bajada)}</p>
      </div>
      <div class="ox-row">${acciones}</div>
    </div>`;
}

const BOTON_NUEVO = '<a class="ox-btn ox-btn-primary" href="nuevo.html">+ Nuevo ticket</a>';


/* =========================================================
   3. BANDEJA
   ========================================================= */

/* Lo que eligió el usuario en los filtros. */
const filtros = { estado: 'activos', prioridad: '', categoria: '', agente: '', texto: '' };

function paginaBandeja() {
  armarEncabezado('Bandeja', 'Todos los tickets, ordenados por urgencia de SLA.', BOTON_NUEVO);

  const tickets = leerTickets();
  const activos = tickets.filter(esActivo);
  const enRiesgo = activos.filter(t => ['riesgo', 'vencido'].includes(calcularSla(t).estado));
  const sinAsignar = activos.filter(t => !t.agente);

  const opcionesEstado = [
    { id: 'activos', nombre: 'Activos' },
    { id: 'todos', nombre: 'Todos' },
    ...COMET.estados
  ];

  return `
    <div class="ox-kpis">
      <div class="ox-kpi"><small>Activos</small><b>${activos.length}</b></div>
      <div class="ox-kpi"><small>En riesgo o vencidos</small><b style="color:var(--ox-danger)">${enRiesgo.length}</b></div>
      <div class="ox-kpi"><small>Sin asignar</small><b style="color:var(--ox-warn)">${sinAsignar.length}</b></div>
      <div class="ox-kpi"><small>SLA cumplido</small><b>${porcentajeSlaCumplido(tickets)}%</b></div>
    </div>

    <div class="cm-filtros">
      <input class="ox-input" id="fTexto" type="search" placeholder="Buscar por número, asunto o cliente" value="${esc(filtros.texto)}">
      <select class="ox-input" id="fEstado">${opciones(opcionesEstado, filtros.estado)}</select>
      <select class="ox-input" id="fPrioridad"><option value="">Todas las prioridades</option>${opciones(COMET.prioridades, filtros.prioridad)}</select>
      <select class="ox-input" id="fCategoria"><option value="">Todas las categorías</option>${opciones(COMET.categorias, filtros.categoria)}</select>
      <select class="ox-input" id="fAgente"><option value="">Todos los agentes</option><option value="sin" ${filtros.agente === 'sin' ? 'selected' : ''}>Sin asignar</option>${opciones(COMET.agentes, filtros.agente)}</select>
    </div>

    <div class="ox-table-wrap">
      <table class="ox-table cm-tabla">
        <thead><tr><th>Ticket</th><th>Asunto</th><th>Categoría</th><th>Prioridad</th><th>Agente</th><th>SLA</th><th>Estado</th></tr></thead>
        <tbody id="filasBandeja"></tbody>
      </table>
    </div>

    <div class="ox-row" style="justify-content:space-between">
      <small class="ox-muted" id="cantidadBandeja"></small>
      <button class="ox-btn ox-btn-ghost" type="button" id="restaurar">Restaurar tickets de ejemplo</button>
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

  document.getElementById('filasBandeja').innerHTML = tickets.map(ticket => `
    <tr data-id="${esc(ticket.id)}">
      <td><a class="ox-mono" href="${linkTicket(ticket.id)}">${esc(ticket.id)}</a></td>
      <td><b>${esc(ticket.asunto)}</b><small class="cm-sub">${esc(ticket.cliente)} · ${esc(ticket.canal)}</small></td>
      <td>${buscarCategoria(ticket.categoria).icon} ${esc(buscarCategoria(ticket.categoria).nombre)}</td>
      <td>${badgePrioridad(ticket.prioridad)}</td>
      <td>${ticket.agente ? esc(nombreAgente(ticket.agente)) : '<span class="ox-chip">Sin asignar</span>'}</td>
      <td>${barraSla(ticket)}</td>
      <td>${badgeEstado(ticket.estado)}</td>
    </tr>`).join('') || '<tr><td colspan="7" class="ox-empty">No hay tickets con estos filtros.</td></tr>';

  document.getElementById('cantidadBandeja').textContent = `${tickets.length} tickets`;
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

function paginaTicket() {
  const ticket = buscarTicket(idDeLaUrl());

  if (!ticket) {
    armarEncabezado('Ticket no encontrado', 'Puede que el número esté mal o que se hayan restaurado los ejemplos.');
    return '<a class="ox-btn ox-btn-secondary" href="index.html">← Volver a la bandeja</a>';
  }

  armarEncabezado(`${ticket.id} · ${ticket.asunto}`, `${ticket.cliente} · ${ticket.numeroCliente} · creado ${haceCuanto(ticket.creado)} por ${ticket.canal.toLowerCase()}`,
    '<a class="ox-btn ox-btn-secondary" href="index.html">← Bandeja</a>');

  const sla = calcularSla(ticket);
  const articulo = articuloSugerido(ticket);
  const puedeEscalar = esActivo(ticket) && ticket.nivel !== COMET.niveles[COMET.niveles.length - 1];

  return `
    <div class="cm-ticket">
      <div class="cm-columna">
        <section class="ox-card">
          <div class="ox-row">${badgeEstado(ticket.estado)} ${badgePrioridad(ticket.prioridad)}
            <span class="ox-chip">${buscarCategoria(ticket.categoria).icon} ${esc(buscarCategoria(ticket.categoria).nombre)}</span>
            <span class="ox-chip">Nivel ${esc(ticket.nivel)}</span></div>
          <p class="cm-descripcion">${esc(ticket.descripcion)}</p>
        </section>

        <section class="ox-card">
          <div class="ox-card-head"><h3>Trayectoria</h3><small class="ox-muted">${ticket.eventos.length} eventos</small></div>
          <ol class="cm-trayectoria">
            ${ticket.eventos.map(evento => `
              <li class="cm-evento is-${esc(evento.tipo)} ${evento.interno ? 'is-interno' : ''}">
                <div class="cm-evento-cabeza"><b>${esc(evento.autor)}</b>
                  <span class="ox-mono">${fechaYHora(evento.fecha)}</span>
                  ${evento.interno ? '<span class="ox-chip">Nota interna</span>' : ''}</div>
                <div>${esc(evento.texto)}</div>
              </li>`).join('')}
          </ol>

          <form class="cm-comentar" id="formComentario">
            <textarea class="ox-input" id="textoComentario" rows="3" placeholder="Escribí una respuesta o una nota..." required></textarea>
            <div class="ox-row" style="justify-content:space-between">
              <label class="cm-check"><input type="checkbox" id="esInterno"> Nota interna (no la ve el cliente)</label>
              <button class="ox-btn ox-btn-primary" type="submit">Agregar comentario</button>
            </div>
          </form>
        </section>
      </div>

      <aside class="cm-columna">
        <section class="ox-card">
          <div class="ox-card-head"><h3>SLA</h3><small class="ox-muted">${buscarPrioridad(ticket.prioridad).slaHoras} h para prioridad ${esc(buscarPrioridad(ticket.prioridad).nombre.toLowerCase())}</small></div>
          ${barraSla(ticket)}
          ${sla.estado === 'pausado' ? '<p class="ox-muted cm-ayuda">El reloj está detenido mientras se espera al cliente.</p>' : ''}
        </section>

        <form class="ox-card cm-gestion" id="formGestion">
          <div class="ox-card-head"><h3>Gestión</h3></div>
          <div class="ox-field"><label for="gEstado">Estado</label><select id="gEstado">${opciones(COMET.estados, ticket.estado)}</select></div>
          <div class="ox-field"><label for="gPrioridad">Prioridad</label><select id="gPrioridad">${opciones(COMET.prioridades, ticket.prioridad)}</select></div>
          <div class="ox-field"><label for="gAgente">Agente</label>
            <select id="gAgente"><option value="">Sin asignar</option>${opciones(COMET.agentes, ticket.agente)}</select></div>
          <button class="ox-btn ox-btn-secondary" type="submit">Guardar cambios</button>
          <button class="ox-btn ox-btn-ghost" type="button" id="escalar" ${puedeEscalar ? '' : 'disabled'}>⬆️ Escalar a ${puedeEscalar ? COMET.niveles[COMET.niveles.indexOf(ticket.nivel) + 1] : 'otro nivel'}</button>
        </form>

        ${articulo ? `
          <a class="ox-card cm-nebula" href="${esc(articulo.link)}">
            <svg class="ox-planet"><use href="#p-nebula"/></svg>
            <span><small>SUGERIDO DESDE NEBULA</small><b>${esc(articulo.titulo)}</b></span>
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
  armarEncabezado('Nuevo ticket', 'Registrá el caso del cliente. El SLA empieza a correr al crearlo.');

  const parametros = new URLSearchParams(location.search);
  const desdeNebula = parametros.get('nuevo') === '1';
  const categoria = buscarCategoria(parametros.get('categoria')) ? parametros.get('categoria') : 'Tecnico';
  const asunto = parametros.get('asunto') || '';

  return `
    ${desdeNebula ? `
      <div class="cm-aviso-nebula"><svg class="ox-planet"><use href="#p-nebula"/></svg>
        <span>Viene desde <b>Nebula</b>: la categoría y el asunto ya están cargados.</span></div>` : ''}

    <form class="ox-card cm-formulario" id="formNuevo">
      <div class="cm-grupo">Cliente</div>
      <div class="ox-field"><label for="nCliente">Nombre y apellido</label><input id="nCliente" required maxlength="80"></div>
      <div class="ox-field"><label for="nNumero">Número de cliente</label><input id="nNumero" placeholder="BT-00000" maxlength="12"></div>
      <div class="ox-field"><label for="nCanal">Canal</label><select id="nCanal">${opciones(COMET.canales, 'WhatsApp', c => c, c => c)}</select></div>

      <div class="cm-grupo">Caso</div>
      <div class="ox-field"><label for="nCategoria">Categoría</label><select id="nCategoria">${opciones(COMET.categorias, categoria)}</select></div>
      <div class="ox-field"><label for="nPrioridad">Prioridad</label><select id="nPrioridad">${opciones(COMET.prioridades, 'media', p => `${p.nombre} · SLA ${p.slaHoras} h`)}</select></div>
      <div class="ox-field"><label for="nAgente">Asignar a</label><select id="nAgente"><option value="">Sin asignar</option>${opciones(COMET.agentes, '')}</select></div>
      <div class="ox-field cm-ancho"><label for="nAsunto">Asunto</label><input id="nAsunto" required maxlength="90" value="${esc(asunto)}"></div>
      <div class="ox-field cm-ancho"><label for="nDescripcion">Descripción</label>
        <textarea id="nDescripcion" rows="4" required maxlength="600" placeholder="Qué pasó, desde cuándo y qué se probó"></textarea></div>

      <div class="cm-ancho ox-row" style="justify-content:flex-end">
        <a class="ox-btn ox-btn-ghost" href="index.html">Cancelar</a>
        <button class="ox-btn ox-btn-primary" type="submit">Crear ticket</button>
      </div>
    </form>`;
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

function paginaTablero() {
  armarEncabezado('Tablero', 'Arrastrá una tarjeta a otra columna para cambiar su estado.', BOTON_NUEVO);

  const tickets = leerTickets().sort(ordenarPorUrgencia);

  return `
    <div class="cm-tablero">
      ${COLUMNAS_TABLERO.map(idEstado => {
        const deEstaColumna = tickets.filter(t => t.estado === idEstado);
        return `
          <section class="cm-columna-tablero" data-estado="${idEstado}">
            <div class="cm-columna-cabeza">${badgeEstado(idEstado)}<span class="ox-mono">${deEstaColumna.length}</span></div>
            <div class="cm-tarjetas">
              ${deEstaColumna.map(ticket => `
                <a class="cm-tarjeta" href="${linkTicket(ticket.id)}" draggable="true" data-id="${esc(ticket.id)}">
                  <div class="ox-row" style="justify-content:space-between"><span class="ox-mono ox-muted">${esc(ticket.id)}</span>${badgePrioridad(ticket.prioridad)}</div>
                  <b>${esc(ticket.asunto)}</b>
                  <small class="ox-muted">${esc(nombreAgente(ticket.agente))}</small>
                  ${barraSla(ticket)}
                </a>`).join('') || '<div class="ox-empty">Sin tickets</div>'}
            </div>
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

/* Una fila de gráfico: etiqueta, barra y valor. */
function filaGrafico(etiqueta, valor, maximo, textoValor, color = 'var(--ox-accent)') {
  const ancho = maximo ? (valor / maximo) * 100 : 0;
  return `
    <div class="cm-fila-grafico">
      <span>${etiqueta}</span>
      <div class="ox-bar" style="--w:${ancho}%;--c:${color}"><i></i></div>
      <b class="ox-mono">${esc(textoValor)}</b>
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
      <div class="ox-kpi"><small>Tickets</small><b>${tickets.length}</b></div>
      <div class="ox-kpi"><small>Resueltos</small><b>${terminados.length}</b></div>
      <div class="ox-kpi"><small>Tiempo medio de resolución</small><b>${esc(textoDuracion(tiempoMedio))}</b></div>
      <div class="ox-kpi"><small>SLA cumplido</small><b>${porcentajeSlaCumplido(tickets)}%</b></div>
    </div>

    <div class="ox-grid" style="--min:320px">
      <section class="ox-card">
        <div class="ox-card-head"><h3>SLA cumplido por categoría</h3></div>
        ${porCategoria.map(fila => filaGrafico(`${fila.categoria.icon} ${esc(fila.categoria.nombre)}`, fila.cumplido, 100,
          fila.total ? `${fila.cumplido}%` : '—', fila.cumplido >= 80 ? 'var(--ox-ok)' : 'var(--ox-warn)')).join('')}
        <p class="ox-muted cm-ayuda">Sobre los tickets ya resueltos. Meta del equipo: 80%.</p>
      </section>

      <section class="ox-card">
        <div class="ox-card-head"><h3>Tickets por canal</h3></div>
        ${porCanal.map(fila => filaGrafico(esc(fila.canal), fila.total, maximoCanal, String(fila.total))).join('')}
      </section>

      <section class="ox-card">
        <div class="ox-card-head"><h3>Carga por agente</h3><small class="ox-muted">activos / resueltos</small></div>
        ${porAgente.map(fila => filaGrafico(esc(fila.agente.nombre), fila.activos + fila.resueltos, maximoAgente,
          `${fila.activos} / ${fila.resueltos}`)).join('')}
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
    `Comet v${COMET.version} · ${COMET.empresa} es una empresa ficticia: todos los datos son de ejemplo y se guardan solo en este navegador.`;
}

iniciar();
