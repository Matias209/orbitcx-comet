/* =========================================================
   COMET — Configuración y tickets de ejemplo
   ---------------------------------------------------------
   Acá está todo lo que se puede cambiar sin tocar la lógica:
   estados, prioridades, categorías, agentes y los tickets con
   los que arranca la demo.

   Big Tower es una empresa ficticia de telecomunicaciones.
   Clientes, agentes y casos son de ejemplo.

   Las fechas de los tickets de ejemplo NO son fijas: se
   escriben como "hace cuántas horas" (hace: 3.5) y al cargar
   se convierten en fechas reales contando desde ahora. Así la
   demo siempre parece en vivo, la abras cuando la abras.
   ========================================================= */

const COMET = {

  empresa: 'Big Tower',
  area: 'Soporte técnico',
  version: '2.0.0',

  /* ---------- Estados ----------
     activo:  cuenta como ticket abierto (bandeja y SLA)
     pausa:   el reloj del SLA se detiene mientras está en este estado
     clase:   color del estado (clases de .ox-badge en orbitcx-ui) */
  estados: [
    { id: 'abierto',   nombre: 'Abierto',           clase: 'is-neutral', activo: true },
    { id: 'progreso',  nombre: 'En progreso',       clase: '',           activo: true },
    { id: 'esperando', nombre: 'Esperando cliente', clase: 'is-warn',    activo: true, pausa: true },
    { id: 'escalado',  nombre: 'Escalado',          clase: 'is-danger',  activo: true },
    { id: 'resuelto',  nombre: 'Resuelto',          clase: 'is-ok',      activo: false },
    { id: 'cerrado',   nombre: 'Cerrado',           clase: 'is-neutral', activo: false }
  ],

  /* ---------- Prioridades ----------
     slaHoras: tiempo máximo para resolver el ticket */
  prioridades: [
    { id: 'alta',  nombre: 'Alta',  slaHoras: 4,  clase: 'is-danger' },
    { id: 'media', nombre: 'Media', slaHoras: 24, clase: 'is-warn' },
    { id: 'baja',  nombre: 'Baja',  slaHoras: 72, clase: 'is-neutral' }
  ],

  /* ---------- Categorías ----------
     Los id son los mismos que usa Nebula para abrir tickets
     (?categoria=Tecnico). Si se cambia uno acá, hay que
     cambiarlo también en orbitcx-nebula.
     icon: nombre de un ícono de orbitcx-ui (ver OrbitCX.iconos) */
  categorias: [
    { id: 'Tecnico',     nombre: 'Técnico',     icon: 'wifi' },
    { id: 'Campo',       nombre: 'Campo',       icon: 'herramienta' },
    { id: 'Facturacion', nombre: 'Facturación', icon: 'documento' },
    { id: 'Movil',       nombre: 'Móvil',       icon: 'telefono' },
    { id: 'Calidad',     nombre: 'Calidad',     icon: 'estrella' },
    { id: 'Redes',       nombre: 'Redes',       icon: 'canales' }
  ],

  canales: ['WhatsApp', 'Teléfono', 'Mail', 'Redes sociales'],

  niveles: ['N1', 'N2', 'N3'],

  /* ---------- Agentes ----------
     El mismo equipo aparece en Mission Control y Constellation. */
  agentes: [
    { id: 'ag-01', nombre: 'Sofía Martínez' },
    { id: 'ag-02', nombre: 'Lucas Benítez' },
    { id: 'ag-03', nombre: 'Valentina Rojas' },
    { id: 'ag-04', nombre: 'Tomás Ferreira' },
    { id: 'ag-05', nombre: 'Camila Ortiz' },
    { id: 'ag-06', nombre: 'Bruno Castillo' }
  ],

  /* ---------- Artículos sugeridos de Nebula ----------
     Comet sugiere el artículo cuyas palabras aparezcan en el
     asunto o la descripción del ticket. Si ninguna coincide,
     usa el primero de la misma categoría. */
  articulosNebula: [
    { categoria: 'Tecnico',     palabras: ['sin internet', 'sin servicio', 'corte'], titulo: 'Cliente sin internet',       link: '../orbitcx-nebula/procedimientos.html#proc-sinservicio' },
    { categoria: 'Tecnico',     palabras: ['lento', 'velocidad', 'wi-fi', 'wifi'],    titulo: 'Wi-Fi lento',                link: '../orbitcx-nebula/procedimientos.html#proc-lento' },
    { categoria: 'Tecnico',     palabras: ['router', 'decodificador', 'equipo'],      titulo: 'Equipos en comodato',        link: '../orbitcx-nebula/planes.html#eq-router6' },
    { categoria: 'Campo',       palabras: ['visita', 'técnico', 'instalación'],       titulo: 'Visitas técnicas',           link: '../orbitcx-nebula/visitas.html' },
    { categoria: 'Campo',       palabras: ['mudanza', 'cobertura'],                   titulo: 'Mudanza',                    link: '../orbitcx-nebula/procedimientos.html#proc-mudanza' },
    { categoria: 'Facturacion', palabras: ['factura', 'cobro', 'cargo', 'débito'],    titulo: 'Reclamo de factura',         link: '../orbitcx-nebula/procedimientos.html#proc-factura' },
    { categoria: 'Movil',       palabras: ['portabilidad'],                           titulo: 'Portabilidad numérica',      link: '../orbitcx-nebula/procedimientos.html#proc-portabilidad' },
    { categoria: 'Movil',       palabras: ['chip', 'roaming', 'sms'],                 titulo: 'Escalamiento a Móvil',       link: '../orbitcx-nebula/escalamientos.html#esc-movil' },
    { categoria: 'Calidad',     palabras: ['reclamo', 'llamada'],                     titulo: 'Escalamiento a Calidad',     link: '../orbitcx-nebula/escalamientos.html#esc-calidad' },
    { categoria: 'Redes',       palabras: ['instagram', 'redes', 'comentario'],       titulo: 'Escalamiento a Redes',       link: '../orbitcx-nebula/escalamientos.html#esc-redes' }
  ],

  /* ---------- Tickets de ejemplo ----------
     hace:          horas desde que se creó
     resueltoHace:  horas desde que se resolvió (solo resueltos y cerrados)
     esperandoHace: horas desde que se puso en "Esperando cliente"
     comentarios:   [{ hace, texto, interno }]  interno = solo lo ve el equipo
     Los eventos de "creado", "asignado", "escalado" y "resuelto"
     se arman solos a partir de estos datos (ver comet-tickets.js). */
  ejemplos: [
    { id: 'TK-1048', asunto: 'No puede entrar a la app Mi Cuenta', cliente: 'Ana Suárez', numeroCliente: 'BT-20931', canal: 'WhatsApp',
      categoria: 'Tecnico', prioridad: 'media', estado: 'abierto', nivel: 'N1', agente: null, hace: 0.5,
      descripcion: 'La app le dice "usuario o contraseña incorrectos" aunque restableció la contraseña dos veces.' },

    { id: 'TK-1047', asunto: 'Sin internet desde la mañana', cliente: 'Martín Gómez', numeroCliente: 'BT-18822', canal: 'Teléfono',
      categoria: 'Tecnico', prioridad: 'alta', estado: 'progreso', nivel: 'N1', agente: 'ag-01', hace: 3.4,
      descripcion: 'Luz LOS en rojo en el router. Se hizo el reinicio guiado sin resultado. No está en zona de incidente.',
      comentarios: [{ hace: 2.8, texto: 'Se hizo el reinicio guiado: sigue la luz LOS en rojo.', interno: true }] },

    { id: 'TK-1046', asunto: 'Factura con cargo de roaming no reconocido', cliente: 'Lucía Pereyra', numeroCliente: 'BT-15570', canal: 'Mail',
      categoria: 'Facturacion', prioridad: 'media', estado: 'progreso', nivel: 'N1', agente: 'ag-02', hace: 5,
      descripcion: 'La clienta dice que no viajó en octubre y le cobraron $ 640 de roaming.' },

    { id: 'TK-1045', asunto: 'El técnico no llegó a la visita', cliente: 'Diego Fernández', numeroCliente: 'BT-11208', canal: 'Teléfono',
      categoria: 'Campo', prioridad: 'alta', estado: 'escalado', nivel: 'N2', agente: 'ag-03', hace: 6,
      descripcion: 'Visita de reparación agendada en la franja de la mañana. Nadie se presentó ni avisó.',
      comentarios: [{ hace: 5, texto: 'Pedimos disculpas al cliente y reagendamos con prioridad.', interno: false }] },

    { id: 'TK-1044', asunto: 'Portabilidad demorada más de 48 h', cliente: 'Paula Ríos', numeroCliente: 'BT-22014', canal: 'WhatsApp',
      categoria: 'Movil', prioridad: 'media', estado: 'esperando', nivel: 'N1', agente: 'ag-04', hace: 20, esperandoHace: 6,
      descripcion: 'El número sigue en la otra compañía. Se le pidió foto de la cédula para reenviar la solicitud.' },

    { id: 'TK-1043', asunto: 'Wi-Fi lento en el segundo piso', cliente: 'Federico Silva', numeroCliente: 'BT-19947', canal: 'WhatsApp',
      categoria: 'Tecnico', prioridad: 'baja', estado: 'abierto', nivel: 'N1', agente: 'ag-05', hace: 10,
      descripcion: 'Por cable el test da 380 Mb. En el segundo piso el Wi-Fi baja a 40 Mb.' },

    { id: 'TK-1042', asunto: 'Reclamo formal: tercera llamada sin solución', cliente: 'Gabriela Núñez', numeroCliente: 'BT-10456', canal: 'Teléfono',
      categoria: 'Calidad', prioridad: 'alta', estado: 'escalado', nivel: 'N3', agente: 'ag-01', hace: 2,
      descripcion: 'La clienta llamó tres veces por cortes intermitentes y pide hablar con un supervisor.' },

    { id: 'TK-1041', asunto: 'Queja pública en Instagram por un corte', cliente: 'Usuario @noche.azul', numeroCliente: 'BT-17733', canal: 'Redes sociales',
      categoria: 'Redes', prioridad: 'alta', estado: 'progreso', nivel: 'N1', agente: 'ag-06', hace: 1,
      descripcion: 'Comentario con más de 40 respuestas. El cliente está en la zona del incidente de fibra.' },

    { id: 'TK-1040', asunto: 'El decodificador 4K no enciende', cliente: 'Hernán Vidal', numeroCliente: 'BT-14390', canal: 'Teléfono',
      categoria: 'Tecnico', prioridad: 'media', estado: 'progreso', nivel: 'N1', agente: 'ag-02', hace: 22,
      descripcion: 'No prende ninguna luz. Se probó con otro enchufe y otro cable de corriente.' },

    { id: 'TK-1039', asunto: 'Cambio de titular del servicio', cliente: 'Rosa Medina', numeroCliente: 'BT-12251', canal: 'Mail',
      categoria: 'Facturacion', prioridad: 'baja', estado: 'esperando', nivel: 'N1', agente: 'ag-03', hace: 30, esperandoHace: 20,
      descripcion: 'Falta la firma del nuevo titular en el formulario.' },

    { id: 'TK-1038', asunto: 'Chip bloqueado después de cambiar el celular', cliente: 'Joaquín Torres', numeroCliente: 'BT-21180', canal: 'WhatsApp',
      categoria: 'Movil', prioridad: 'alta', estado: 'progreso', nivel: 'N2', agente: 'ag-04', hace: 5,
      descripcion: 'El chip pide PUK. El cliente no lo tiene.' },

    { id: 'TK-1037', asunto: 'Mudanza: verificar cobertura en la dirección nueva', cliente: 'Carla Duarte', numeroCliente: 'BT-16604', canal: 'Mail',
      categoria: 'Campo', prioridad: 'baja', estado: 'abierto', nivel: 'N1', agente: null, hace: 40,
      descripcion: 'Se muda el 20 de este mes a Calle Cometa 1200.' },

    { id: 'TK-1036', asunto: 'Doble cobro en débito automático', cliente: 'Sergio Molina', numeroCliente: 'BT-13392', canal: 'Teléfono',
      categoria: 'Facturacion', prioridad: 'alta', estado: 'resuelto', nivel: 'N1', agente: 'ag-05', hace: 26, resueltoHace: 23,
      descripcion: 'Se debitó dos veces la factura de octubre.',
      comentarios: [{ hace: 23.5, texto: 'Se generó la devolución del segundo débito. Se acredita en 48 h.', interno: false }] },

    { id: 'TK-1035', asunto: 'El router se reinicia solo', cliente: 'Natalia Herrera', numeroCliente: 'BT-19015', canal: 'WhatsApp',
      categoria: 'Tecnico', prioridad: 'media', estado: 'resuelto', nivel: 'N1', agente: 'ag-01', hace: 50, resueltoHace: 30,
      descripcion: 'Se reinicia cada 20 minutos aproximadamente.' },

    { id: 'TK-1034', asunto: 'El roaming no funciona durante un viaje', cliente: 'Pablo Acuña', numeroCliente: 'BT-20877', canal: 'WhatsApp',
      categoria: 'Movil', prioridad: 'alta', estado: 'resuelto', nivel: 'N2', agente: 'ag-04', hace: 52, resueltoHace: 46,
      descripcion: 'El cliente está en el exterior y no tiene datos ni llamadas.' },

    { id: 'TK-1033', asunto: 'Instalación reprogramada dos veces', cliente: 'Mariana Castro', numeroCliente: 'BT-22408', canal: 'Teléfono',
      categoria: 'Campo', prioridad: 'media', estado: 'resuelto', nivel: 'N2', agente: 'ag-03', hace: 70, resueltoHace: 40,
      descripcion: 'La cuadrilla canceló dos veces por falta de materiales.' },

    { id: 'TK-1032', asunto: 'Pedido de nota de crédito por el corte de fibra', cliente: 'Ricardo Luna', numeroCliente: 'BT-11930', canal: 'Mail',
      categoria: 'Facturacion', prioridad: 'media', estado: 'cerrado', nivel: 'N1', agente: 'ag-02', hace: 96, resueltoHace: 80,
      descripcion: 'Estuvo dos días sin servicio y pide que no se le cobren.' },

    { id: 'TK-1031', asunto: 'Canales HD sin señal', cliente: 'Elena Sosa', numeroCliente: 'BT-14862', canal: 'Teléfono',
      categoria: 'Tecnico', prioridad: 'alta', estado: 'resuelto', nivel: 'N1', agente: 'ag-06', hace: 75, resueltoHace: 73,
      descripcion: 'Asociado al incidente de la actualización nocturna de los decodificadores.' },

    { id: 'TK-1030', asunto: 'Comentario negativo en X por demora en la atención', cliente: 'Usuario @bit.marino', numeroCliente: 'BT-18120', canal: 'Redes sociales',
      categoria: 'Redes', prioridad: 'media', estado: 'resuelto', nivel: 'N1', agente: 'ag-06', hace: 100, resueltoHace: 95,
      descripcion: 'Se quejó de esperar 25 minutos en la línea.' },

    { id: 'TK-1029', asunto: 'No llegan los SMS de verificación', cliente: 'Andrea Paz', numeroCliente: 'BT-16077', canal: 'WhatsApp',
      categoria: 'Movil', prioridad: 'media', estado: 'cerrado', nivel: 'N1', agente: 'ag-04', hace: 120, resueltoHace: 110,
      descripcion: 'No recibe los códigos del banco.' },

    { id: 'TK-1028', asunto: 'Sin servicio después de un corte de luz', cliente: 'Gustavo Rey', numeroCliente: 'BT-12719', canal: 'Teléfono',
      categoria: 'Tecnico', prioridad: 'alta', estado: 'cerrado', nivel: 'N1', agente: 'ag-05', hace: 130, resueltoHace: 127,
      descripcion: 'El router quedó con todas las luces apagadas.' },

    { id: 'TK-1027', asunto: 'El cliente pide la grabación de una llamada', cliente: 'Laura Benavídez', numeroCliente: 'BT-10988', canal: 'Mail',
      categoria: 'Calidad', prioridad: 'baja', estado: 'resuelto', nivel: 'N2', agente: 'ag-01', hace: 150, resueltoHace: 100,
      descripcion: 'Quiere la grabación de la llamada del 12 de octubre.' },

    { id: 'TK-1026', asunto: 'La factura no llegó por mail', cliente: 'Oscar Méndez', numeroCliente: 'BT-15306', canal: 'Mail',
      categoria: 'Facturacion', prioridad: 'baja', estado: 'cerrado', nivel: 'N1', agente: 'ag-02', hace: 160, resueltoHace: 150,
      descripcion: 'El mail registrado tenía un error de tipeo.' },

    { id: 'TK-1025', asunto: 'Velocidad menor a la contratada', cliente: 'Verónica Cabrera', numeroCliente: 'BT-21562', canal: 'WhatsApp',
      categoria: 'Tecnico', prioridad: 'media', estado: 'resuelto', nivel: 'N2', agente: 'ag-05', hace: 170, resueltoHace: 140,
      descripcion: 'Contrató Fibra 600 y por cable el test da 210 Mb.' }
  ]
};
