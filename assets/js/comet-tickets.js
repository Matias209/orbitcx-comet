/* =========================================================
   COMET — Reglas de los tickets
   ---------------------------------------------------------
   Este archivo no dibuja nada en pantalla. Solo sabe:
     1. Leer y guardar los tickets (en el navegador).
     2. Crear tickets nuevos y registrar cada cambio en su
        "trayectoria" (la lista de eventos).
     3. Calcular el SLA: cuánto tiempo le queda a cada ticket.
     4. Elegir el artículo de Nebula que conviene sugerir.

   Las páginas (comet.js) usan estas funciones. Separar las
   reglas de la pantalla hace que cada parte sea más fácil de
   leer y de cambiar.
   ========================================================= */


/* =========================================================
   1. BUSCAR CONFIGURACIÓN
   ========================================================= */

const buscarEstado    = id => COMET.estados.find(e => e.id === id);
const buscarPrioridad = id => COMET.prioridades.find(p => p.id === id);
const buscarCategoria = id => COMET.categorias.find(c => c.id === id);
const buscarAgente    = id => COMET.agentes.find(a => a.id === id);

/* Un ticket está activo mientras no esté resuelto ni cerrado. */
function esActivo(ticket) {
  return buscarEstado(ticket.estado).activo;
}

function nombreAgente(id) {
  const agente = buscarAgente(id);
  return agente ? agente.nombre : 'Sin asignar';
}


/* =========================================================
   2. LEER Y GUARDAR
   Los tickets se guardan en localStorage, así los cambios
   siguen ahí al recargar la página. La primera vez (o al
   "Restaurar ejemplos") se arman desde COMET.ejemplos.
   ========================================================= */

const CLAVE_TICKETS = 'comet-tickets';

function leerTickets() {
  try {
    const guardados = localStorage.getItem(CLAVE_TICKETS);
    if (guardados) return JSON.parse(guardados);
  } catch (error) { /* sin localStorage: seguimos con los ejemplos */ }

  const ejemplos = COMET.ejemplos.map(armarTicketDeEjemplo);
  guardarTickets(ejemplos);
  return ejemplos;
}

function guardarTickets(tickets) {
  try { localStorage.setItem(CLAVE_TICKETS, JSON.stringify(tickets)); } catch (error) { /* no se pudo guardar */ }
}

function restaurarEjemplos() {
  try { localStorage.removeItem(CLAVE_TICKETS); } catch (error) { /* nada que borrar */ }
}

function buscarTicket(id) {
  return leerTickets().find(ticket => ticket.id === id);
}

/* Aplica un cambio a un ticket y guarda.
   "cambio" es una función que recibe el ticket y lo modifica. */
function actualizarTicket(id, cambio) {
  const tickets = leerTickets();
  const ticket = tickets.find(t => t.id === id);
  if (!ticket) return null;

  cambio(ticket);
  ticket.actualizado = new Date().toISOString();
  guardarTickets(tickets);
  return ticket;
}


/* =========================================================
   3. FECHAS
   ========================================================= */

/* Devuelve la fecha de hace "horas" horas, en formato ISO. */
function horasAtras(horas) {
  return new Date(Date.now() - horas * 60 * 60 * 1000).toISOString();
}

function minutosEntre(desdeISO, hastaISO) {
  return (new Date(hastaISO) - new Date(desdeISO)) / 60000;
}

/* 135 -> "2 h 15 min" */
function textoDuracion(minutos) {
  const total = Math.round(Math.abs(minutos));
  const horas = Math.floor(total / 60);
  const resto = total % 60;
  if (horas >= 48) return `${Math.round(horas / 24)} días`;
  if (horas === 0) return `${resto} min`;
  return resto ? `${horas} h ${resto} min` : `${horas} h`;
}

/* "2026-11-03T10:00" -> "hace 3 h" */
function haceCuanto(fechaISO) {
  const minutos = minutosEntre(fechaISO, new Date().toISOString());
  if (minutos < 1) return 'recién';
  return `hace ${textoDuracion(minutos)}`;
}

/* "2026-11-03T10:00" -> "03/11 10:00" */
function fechaYHora(fechaISO) {
  const fecha = new Date(fechaISO);
  const dosDigitos = n => String(n).padStart(2, '0');
  return `${dosDigitos(fecha.getDate())}/${dosDigitos(fecha.getMonth() + 1)} ${dosDigitos(fecha.getHours())}:${dosDigitos(fecha.getMinutes())}`;
}


/* =========================================================
   4. TRAYECTORIA (EVENTOS)
   Cada cosa que le pasa a un ticket queda registrada.
   tipo: 'creado' | 'asignado' | 'estado' | 'prioridad'
         | 'escalado' | 'comentario'
   ========================================================= */

function nuevoEvento(tipo, texto, { fecha, autor = 'Vos', interno = false } = {}) {
  return { tipo, texto, autor, interno, fecha: fecha || new Date().toISOString() };
}

/* Convierte un ticket de COMET.ejemplos en un ticket completo,
   con fechas reales y su trayectoria armada. */
function armarTicketDeEjemplo(ejemplo) {
  const eventos = [];
  const canal = ejemplo.canal.toLowerCase();
  const agente = nombreAgente(ejemplo.agente);

  eventos.push(nuevoEvento('creado', `Ticket creado desde ${canal}`, { fecha: horasAtras(ejemplo.hace), autor: 'Sistema' }));

  if (ejemplo.agente) {
    eventos.push(nuevoEvento('asignado', `Asignado a ${agente}`, { fecha: horasAtras(ejemplo.hace - 0.1), autor: 'Sistema' }));
  }
  if (ejemplo.estado !== 'abierto') {
    eventos.push(nuevoEvento('estado', 'Estado: En progreso', { fecha: horasAtras(ejemplo.hace - 0.2), autor: agente }));
  }
  if (ejemplo.nivel !== 'N1') {
    eventos.push(nuevoEvento('escalado', `Escalado a ${ejemplo.nivel}`, { fecha: horasAtras(ejemplo.hace * 0.6), autor: agente }));
  }
  (ejemplo.comentarios || []).forEach(comentario => {
    eventos.push(nuevoEvento('comentario', comentario.texto, { fecha: horasAtras(comentario.hace), autor: agente, interno: comentario.interno }));
  });
  if (ejemplo.esperandoHace) {
    eventos.push(nuevoEvento('estado', 'Estado: Esperando cliente', { fecha: horasAtras(ejemplo.esperandoHace), autor: agente }));
  }
  if (ejemplo.resueltoHace) {
    eventos.push(nuevoEvento('estado', 'Estado: Resuelto', { fecha: horasAtras(ejemplo.resueltoHace), autor: agente }));
  }
  if (ejemplo.estado === 'cerrado') {
    eventos.push(nuevoEvento('estado', 'Estado: Cerrado', { fecha: horasAtras(ejemplo.resueltoHace * 0.8), autor: 'Sistema' }));
  }

  // Los eventos van en orden, del más viejo al más nuevo
  eventos.sort((a, b) => a.fecha.localeCompare(b.fecha));

  return {
    id: ejemplo.id,
    asunto: ejemplo.asunto,
    descripcion: ejemplo.descripcion,
    cliente: ejemplo.cliente,
    numeroCliente: ejemplo.numeroCliente,
    canal: ejemplo.canal,
    categoria: ejemplo.categoria,
    prioridad: ejemplo.prioridad,
    estado: ejemplo.estado,
    nivel: ejemplo.nivel,
    agente: ejemplo.agente,
    creado: horasAtras(ejemplo.hace),
    actualizado: eventos[eventos.length - 1].fecha,
    resuelto: ejemplo.resueltoHace ? horasAtras(ejemplo.resueltoHace) : null,
    pausadoDesde: ejemplo.esperandoHace ? horasAtras(ejemplo.esperandoHace) : null,
    minutosEnPausa: 0,
    eventos
  };
}


/* =========================================================
   5. CAMBIOS SOBRE UN TICKET
   Cada función cambia el ticket y deja el evento registrado.
   ========================================================= */

function cambiarEstado(ticket, nuevoEstado) {
  if (ticket.estado === nuevoEstado) return;
  const ahora = new Date().toISOString();

  // Si sale de "Esperando cliente", sumamos el tiempo que estuvo en pausa
  if (ticket.pausadoDesde) {
    ticket.minutosEnPausa += minutosEntre(ticket.pausadoDesde, ahora);
    ticket.pausadoDesde = null;
  }
  // Si entra a "Esperando cliente", el SLA se pausa desde ahora
  if (buscarEstado(nuevoEstado).pausa) {
    ticket.pausadoDesde = ahora;
  }
  // Al resolverlo guardamos la fecha; si se reabre, la borramos
  if (buscarEstado(nuevoEstado).activo) ticket.resuelto = null;
  else if (!ticket.resuelto) ticket.resuelto = ahora;

  ticket.estado = nuevoEstado;
  ticket.eventos.push(nuevoEvento('estado', `Estado: ${buscarEstado(nuevoEstado).nombre}`));
}

function cambiarPrioridad(ticket, nuevaPrioridad) {
  if (ticket.prioridad === nuevaPrioridad) return;
  ticket.prioridad = nuevaPrioridad;
  ticket.eventos.push(nuevoEvento('prioridad', `Prioridad: ${buscarPrioridad(nuevaPrioridad).nombre}`));
}

function cambiarAgente(ticket, nuevoAgente) {
  if (ticket.agente === nuevoAgente) return;
  ticket.agente = nuevoAgente;
  ticket.eventos.push(nuevoEvento('asignado', `Asignado a ${nombreAgente(nuevoAgente)}`));
}

/* Sube un nivel (N1 -> N2 -> N3) y pasa el ticket a "Escalado". */
function escalar(ticket) {
  const posicion = COMET.niveles.indexOf(ticket.nivel);
  if (posicion === COMET.niveles.length - 1) return false; // ya está en el nivel más alto

  ticket.nivel = COMET.niveles[posicion + 1];
  ticket.eventos.push(nuevoEvento('escalado', `Escalado a ${ticket.nivel}`));
  cambiarEstado(ticket, 'escalado');
  return true;
}

function comentar(ticket, texto, interno) {
  ticket.eventos.push(nuevoEvento('comentario', texto, { interno }));
}


/* =========================================================
   6. CREAR UN TICKET NUEVO
   ========================================================= */

/* El número sigue al más alto que exista: TK-1048 -> TK-1049. */
function siguienteId(tickets) {
  const numeros = tickets.map(t => Number(t.id.replace('TK-', '')));
  return `TK-${Math.max(1000, ...numeros) + 1}`;
}

function crearTicket(datos) {
  const tickets = leerTickets();
  const ahora = new Date().toISOString();

  const ticket = {
    id: siguienteId(tickets),
    asunto: datos.asunto,
    descripcion: datos.descripcion,
    cliente: datos.cliente,
    numeroCliente: datos.numeroCliente,
    canal: datos.canal,
    categoria: datos.categoria,
    prioridad: datos.prioridad,
    estado: 'abierto',
    nivel: 'N1',
    agente: datos.agente || null,
    creado: ahora,
    actualizado: ahora,
    resuelto: null,
    pausadoDesde: null,
    minutosEnPausa: 0,
    eventos: [nuevoEvento('creado', `Ticket creado desde ${datos.canal.toLowerCase()}`)]
  };
  if (ticket.agente) ticket.eventos.push(nuevoEvento('asignado', `Asignado a ${nombreAgente(ticket.agente)}`));

  tickets.unshift(ticket); // los nuevos van primero
  guardarTickets(tickets);
  return ticket;
}


/* =========================================================
   7. SLA
   El SLA es el tiempo máximo para resolver un ticket, según
   su prioridad. El tiempo en "Esperando cliente" no cuenta.

   Devuelve un objeto con:
     estado:     'ok' | 'riesgo' | 'vencido' | 'pausado'
                 | 'cumplido' | 'incumplido'
     restantes:  minutos que quedan (negativo si venció)
     porcentaje: cuánto del SLA ya se usó (0 a 100)
   ========================================================= */

const UMBRAL_RIESGO = 0.25; // en riesgo cuando queda menos del 25% del tiempo

function calcularSla(ticket) {
  const limite = buscarPrioridad(ticket.prioridad).slaHoras * 60;
  const fin = ticket.resuelto || new Date().toISOString();

  // Minutos que corrió el reloj: desde que se creó, menos las pausas
  let pausas = ticket.minutosEnPausa;
  if (ticket.pausadoDesde) pausas += minutosEntre(ticket.pausadoDesde, fin);
  const usados = minutosEntre(ticket.creado, fin) - pausas;

  const restantes = limite - usados;
  const porcentaje = Math.min(100, Math.max(0, (usados / limite) * 100));

  let estado;
  if (!esActivo(ticket)) estado = restantes >= 0 ? 'cumplido' : 'incumplido';
  else if (ticket.pausadoDesde) estado = 'pausado';
  else if (restantes < 0) estado = 'vencido';
  else if (restantes < limite * UMBRAL_RIESGO) estado = 'riesgo';
  else estado = 'ok';

  return { estado, restantes, porcentaje, limite, usados };
}

/* Texto corto del SLA para mostrar en tablas y tarjetas. */
function textoSla(sla) {
  const textos = {
    ok:         `Quedan ${textoDuracion(sla.restantes)}`,
    riesgo:     `Quedan ${textoDuracion(sla.restantes)}`,
    vencido:    `Vencido hace ${textoDuracion(sla.restantes)}`,
    pausado:    'En pausa',
    cumplido:   `Cumplido (${textoDuracion(sla.usados)})`,
    incumplido: `Fuera de SLA (${textoDuracion(sla.usados)})`
  };
  return textos[sla.estado];
}

/* Color de la barra y del texto según el estado del SLA. */
const COLOR_SLA = {
  ok: 'var(--ox-ok)',
  riesgo: 'var(--ox-warn)',
  vencido: 'var(--ox-danger)',
  pausado: 'var(--ox-faint)',
  cumplido: 'var(--ox-ok)',
  incumplido: 'var(--ox-danger)'
};


/* =========================================================
   8. ARTÍCULO SUGERIDO DE NEBULA
   ========================================================= */

function articuloSugerido(ticket) {
  const texto = `${ticket.asunto} ${ticket.descripcion}`.toLowerCase();
  const deLaCategoria = COMET.articulosNebula.filter(a => a.categoria === ticket.categoria);

  const porPalabra = deLaCategoria.find(articulo =>
    articulo.palabras.some(palabra => texto.includes(palabra))
  );
  return porPalabra || deLaCategoria[0] || null;
}
