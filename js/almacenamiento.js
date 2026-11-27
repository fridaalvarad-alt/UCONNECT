/* =========================================================
   UCONNECT · almacenamiento.js
   Simula el "backend" del MVP con localStorage del navegador:
   cuentas y sesión, favoritos, reservas, notificaciones y
   preferencias. Todo queda guardado en el dispositivo.
   IMPORTANTE: es una simulación académica. Las contraseñas se
   guardan con un hash simple (no criptográfico) solo para no
   dejarlas en texto plano; una app real usaría un servidor.
   ========================================================= */
var UC = window.UC || {};

(function () {
  'use strict';

  /* ---------- Claves usadas en localStorage ---------- */
  var CLAVES = {
    onboarding: 'uc-onboarding-visto',
    cuentas: 'uc-cuentas',
    sesion: 'uc-sesion',
    favoritos: 'uc-favoritos',
    reservas: 'uc-reservas',
    notificaciones: 'uc-notificaciones',
    preferencias: 'uc-preferencias',
    registro: 'uc-registro-en-curso'
  };

  /* ---------- Lectura y escritura segura ---------- */
  function leer(clave, porDefecto) {
    try {
      var valor = localStorage.getItem(clave);
      return valor === null ? porDefecto : JSON.parse(valor);
    } catch (error) {
      return porDefecto;
    }
  }

  function guardar(clave, valor) {
    try {
      localStorage.setItem(clave, JSON.stringify(valor));
    } catch (error) {
      /* Modo privado o almacenamiento lleno: la app sigue funcionando sin guardar. */
    }
  }

  function borrar(clave) {
    try { localStorage.removeItem(clave); } catch (error) { /* sin acción */ }
  }

  /* Hash sencillo (djb2) para no guardar contraseñas en texto plano. */
  function hashSimple(texto) {
    var hash = 5381;
    for (var i = 0; i < texto.length; i++) {
      hash = ((hash << 5) + hash) + texto.charCodeAt(i);
      hash = hash & hash;
    }
    return 'h' + (hash >>> 0).toString(16);
  }

  UC.almacen = { CLAVES: CLAVES, leer: leer, guardar: guardar, borrar: borrar };

  /* =======================================================
     ONBOARDING (pantallas de Bienvenida solo la primera vez)
     ======================================================= */
  UC.onboarding = {
    visto: function () { return leer(CLAVES.onboarding, false) === true; },
    marcarVisto: function () { guardar(CLAVES.onboarding, true); }
  };

  /* =======================================================
     CUENTAS Y SESIÓN
     ======================================================= */
  /* Cuenta de prueba para docentes y pruebas con usuarios. */
  var CUENTA_DEMO = {
    correo: 'prueba@uca.edu.sv', clave: hashSimple('Uconnect2026'),
    nombre: 'María López', usuario: 'maria.lopez', tipo: 'uca',
    carne: '00012345', facultad: 'Ciencias Sociales y Humanidades', carrera: 'Diseño',
    telefono: '7000 0000', foto: null, desde: '2024-08-01'
  };

  function cuentas() {
    var lista = leer(CLAVES.cuentas, null);
    if (!lista) {
      lista = [CUENTA_DEMO];
      guardar(CLAVES.cuentas, lista);
    }
    return lista;
  }

  function buscarCuenta(correo) {
    var limpio = String(correo || '').trim().toLowerCase();
    return cuentas().filter(function (c) { return c.correo === limpio; })[0] || null;
  }

  function guardarCuenta(cuenta) {
    var lista = cuentas().filter(function (c) { return c.correo !== cuenta.correo; });
    lista.push(cuenta);
    guardar(CLAVES.cuentas, lista);
  }

  UC.sesion = {
    /* Devuelve el usuario con sesión activa o null (modo invitado). */
    usuario: function () {
      var correo = leer(CLAVES.sesion, null);
      return correo ? buscarCuenta(correo) : null;
    },
    activa: function () { return UC.sesion.usuario() !== null; },

    /* Inicio de sesión con correo y contraseña. */
    iniciar: function (correo, clave) {
      var cuenta = buscarCuenta(correo);
      if (!cuenta || cuenta.clave !== hashSimple(clave)) return false;
      guardar(CLAVES.sesion, cuenta.correo);
      UC.notificaciones.sembrar();
      UC.reservas.sembrarDemo(cuenta.correo);
      return true;
    },

    /* "Continuar con Microsoft UCA": simulado con la cuenta de ejemplo del prototipo. */
    iniciarConMicrosoft: function () {
      var cuenta = buscarCuenta(CUENTA_DEMO.correo) || CUENTA_DEMO;
      guardarCuenta(cuenta);
      guardar(CLAVES.sesion, cuenta.correo);
      UC.notificaciones.sembrar();
      UC.reservas.sembrarDemo(cuenta.correo);
      return cuenta;
    },

    /* Crea la cuenta al terminar el registro y abre sesión. */
    registrar: function (datos) {
      var correo = String(datos.correo).trim().toLowerCase();
      var previa = buscarCuenta(correo); // con Microsoft la cuenta puede existir ya
      var cuenta = {
        correo: correo,
        clave: datos.clave ? hashSimple(datos.clave) : (previa ? previa.clave : null),
        nombre: datos.nombre, usuario: datos.usuario, tipo: datos.tipo,
        carne: datos.carne || '', facultad: datos.facultad || '', carrera: datos.carrera || '',
        telefono: datos.telefono || '', foto: previa ? previa.foto : null,
        desde: previa ? previa.desde : new Date().toISOString().slice(0, 10)
      };
      guardarCuenta(cuenta);
      guardar(CLAVES.sesion, cuenta.correo);
      UC.notificaciones.sembrar();
      return cuenta;
    },

    existeCorreo: function (correo) { return buscarCuenta(correo) !== null; },

    /* "propio": correo de quien pregunta, para no chocar con su propio @usuario. */
    usuarioDisponible: function (usuario, propio) {
      var limpio = String(usuario || '').replace(/^@/, '').toLowerCase();
      return !cuentas().some(function (c) { return c.usuario === limpio && c.correo !== propio; });
    },

    actualizar: function (cambios) {
      var cuenta = UC.sesion.usuario();
      if (!cuenta) return null;
      Object.keys(cambios).forEach(function (k) { cuenta[k] = cambios[k]; });
      guardarCuenta(cuenta);
      return cuenta;
    },

    cambiarClave: function (correo, nuevaClave) {
      var cuenta = buscarCuenta(correo) || UC.sesion.usuario();
      if (!cuenta) return false;
      cuenta.clave = hashSimple(nuevaClave);
      guardarCuenta(cuenta);
      return true;
    },

    cerrar: function () { borrar(CLAVES.sesion); },

    eliminarCuenta: function () {
      var cuenta = UC.sesion.usuario();
      if (!cuenta) return;
      guardar(CLAVES.cuentas, cuentas().filter(function (c) { return c.correo !== cuenta.correo; }));
      var reservas = leer(CLAVES.reservas, []).filter(function (r) { return r.correo !== cuenta.correo; });
      guardar(CLAVES.reservas, reservas);
      borrar(CLAVES.notificaciones);
      borrar(CLAVES.sesion);
    }
  };

  /* Datos temporales mientras se completa el registro por pasos. */
  UC.registroEnCurso = {
    leer: function () { return leer(CLAVES.registro, {}); },
    guardar: function (datos) { guardar(CLAVES.registro, datos); },
    limpiar: function () { borrar(CLAVES.registro); }
  };

  /* =======================================================
     FAVORITOS (funcionan sin cuenta: se guardan en el teléfono)
     ======================================================= */
  UC.favoritos = {
    lista: function () { return leer(CLAVES.favoritos, []); },
    es: function (id) { return UC.favoritos.lista().indexOf(id) !== -1; },
    alternar: function (id) {
      var lista = UC.favoritos.lista();
      var posicion = lista.indexOf(id);
      if (posicion === -1) lista.unshift(id); else lista.splice(posicion, 1);
      guardar(CLAVES.favoritos, lista);
      return posicion === -1; // true si quedó guardado
    }
  };

  /* =======================================================
     RESERVAS
     Estados: 'confirmada' | 'espera' | 'liberado' | 'cancelada'
     ======================================================= */
  function generarCodigo() {
    var hoy = new Date();
    var mmdd = String(hoy.getMonth() + 1).padStart(2, '0') + String(hoy.getDate()).padStart(2, '0');
    return 'UC-' + mmdd + '-' + String(Math.floor(1000 + Math.random() * 9000));
  }

  /* Una reserva en espera pasa a "liberado" cuando llega su hora simulada. */
  function actualizarEstados(lista) {
    var ahora = Date.now();
    var cambio = false;
    lista.forEach(function (r) {
      if (r.estado === 'espera' && r.liberaEn && r.liberaEn <= ahora) {
        r.estado = 'liberado';
        cambio = true;
      }
    });
    if (cambio) guardar(CLAVES.reservas, lista);
    return lista;
  }

  UC.reservas = {
    /* Reservas del usuario con sesión activa (más recientes primero). */
    lista: function () {
      var usuario = UC.sesion.usuario();
      if (!usuario) return [];
      return actualizarEstados(leer(CLAVES.reservas, []))
        .filter(function (r) { return r.correo === usuario.correo; })
        .sort(function (a, b) { return b.creada - a.creada; });
    },
    buscar: function (codigo) {
      return UC.reservas.lista().filter(function (r) { return r.codigo === codigo; })[0] || null;
    },
    /* Reserva vigente (no cancelada) del usuario para una actividad. */
    deEvento: function (eventoId) {
      return UC.reservas.lista().filter(function (r) {
        return r.eventoId === eventoId && r.estado !== 'cancelada';
      })[0] || null;
    },
    crear: function (eventoId, datos, enEspera) {
      var usuario = UC.sesion.usuario();
      var todas = leer(CLAVES.reservas, []);
      var reserva = {
        codigo: generarCodigo(), eventoId: eventoId, correo: usuario.correo,
        asistente: datos.nombre, carne: datos.carne || '', facultad: datos.facultad || '',
        estado: enEspera ? 'espera' : 'confirmada', creada: Date.now(),
        posicion: enEspera ? (datos.posicion || 3) : null,
        /* Simulación: en 1 minuto se "libera" un cupo para mostrar el flujo. */
        liberaEn: enEspera ? Date.now() + 60 * 1000 : null,
        enCalendario: false
      };
      todas.push(reserva);
      guardar(CLAVES.reservas, todas);
      return reserva;
    },
    /* Historial de ejemplo para la cuenta de prueba (pestaña "Pasadas",
       Historial de eventos y estadísticas del perfil). Solo la primera vez. */
    sembrarDemo: function (correo) {
      var todas = leer(CLAVES.reservas, []);
      if (correo !== CUENTA_DEMO.correo || todas.some(function (r) { return r.correo === correo; })) return;
      var dia = 24 * 60 * 60 * 1000;
      var ejemplos = [
        ['UC-1101-2045', 'premiacion-orgullo-uca-2026', 'confirmada', 30],
        ['UC-1102-3381', 'innovaplay-uca', 'confirmada', 25],
        ['UC-0915-1170', 'tertulia-literaria-el-relato', 'cancelada', 70],
        ['UC-1120-5512', 'encuentro-de-jazz-uca-2027', 'confirmada', 7]
      ];
      ejemplos.forEach(function (x) {
        todas.push({
          codigo: x[0], eventoId: x[1], correo: correo, asistente: CUENTA_DEMO.nombre,
          carne: CUENTA_DEMO.carne, facultad: CUENTA_DEMO.facultad, estado: x[2],
          creada: Date.now() - x[3] * dia, posicion: null, liberaEn: null, enCalendario: false
        });
      });
      guardar(CLAVES.reservas, todas);
    },
    actualizar: function (codigo, cambios) {
      var todas = leer(CLAVES.reservas, []);
      todas.forEach(function (r) {
        if (r.codigo === codigo) Object.keys(cambios).forEach(function (k) { r[k] = cambios[k]; });
      });
      guardar(CLAVES.reservas, todas);
    }
  };

  /* =======================================================
     NOTIFICACIONES
     Cada notificación: {id, tipo, titulo, texto, fecha, leida, enlace}
     "fecha" puede estar en el futuro: así se simulan avisos
     programados (por ejemplo, un cupo que se libera).
     ======================================================= */
  function idNotificacion() { return 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

  UC.notificaciones = {
    todas: function () { return leer(CLAVES.notificaciones, []); },
    /* Solo las que ya "llegaron", de la más nueva a la más vieja. */
    lista: function () {
      var ahora = Date.now();
      return UC.notificaciones.todas()
        .filter(function (n) { return n.fecha <= ahora; })
        .sort(function (a, b) { return b.fecha - a.fecha; });
    },
    sinLeer: function () {
      if (!UC.sesion.activa()) return 0;
      return UC.notificaciones.lista().filter(function (n) { return !n.leida; }).length;
    },
    agregar: function (datos) {
      var lista = UC.notificaciones.todas();
      var nueva = {
        id: idNotificacion(), tipo: datos.tipo || 'info', titulo: datos.titulo, texto: datos.texto,
        fecha: datos.fecha || Date.now(), leida: false, enlace: datos.enlace || null
      };
      lista.push(nueva);
      guardar(CLAVES.notificaciones, lista);
      return nueva;
    },
    restaurar: function (notificacion) {
      var lista = UC.notificaciones.todas();
      lista.push(notificacion);
      guardar(CLAVES.notificaciones, lista);
    },
    eliminar: function (id) {
      guardar(CLAVES.notificaciones, UC.notificaciones.todas().filter(function (n) { return n.id !== id; }));
    },
    borrarTodas: function () {
      var ahora = Date.now();
      /* Se conservan las programadas que todavía no llegan. */
      guardar(CLAVES.notificaciones, UC.notificaciones.todas().filter(function (n) { return n.fecha > ahora; }));
    },
    marcarLeida: function (id) {
      var lista = UC.notificaciones.todas();
      lista.forEach(function (n) { if (n.id === id) n.leida = true; });
      guardar(CLAVES.notificaciones, lista);
    },
    /* Avisos de bienvenida la primera vez que alguien inicia sesión en el dispositivo. */
    sembrar: function () {
      if (UC.notificaciones.todas().length) return;
      var hora = 60 * 60 * 1000;
      var ahora = Date.now();
      UC.notificaciones.agregar({ tipo: 'interes', titulo: 'Nuevo taller para ti', texto: 'Talleres de fotografía y escritura creativa ya tiene inscripciones abiertas.', fecha: ahora - 50 * hora, enlace: 'evento.html?id=talleres-de-fotografia-y-escritura-creativa' });
      UC.notificaciones.agregar({ tipo: 'alerta', titulo: 'Actividad cancelada', texto: 'Mercadito UCA Junio 2027 fue cancelada. Tu reserva se liberó.', fecha: ahora - 30 * hora, enlace: 'aviso.html?tipo=cancelado&id=mercadito-uca-junio-2027' });
      UC.notificaciones.agregar({ tipo: 'horario', titulo: 'Cambio de horario', texto: 'Vive la UCA: Humanidades y Ciencias Económicas ahora empieza a las 9:30 a. m.', fecha: ahora - 20 * hora, enlace: 'aviso.html?tipo=reprogramado&id=vive-la-uca-humanidades-y-ciencias-economicas' });
    }
  };

  /* =======================================================
     PREFERENCIAS (pantalla Configuración)
     ======================================================= */
  var PREFERENCIAS_BASE = {
    recordatorios: true, cambios: true, cupos: true, intereses: true, novedades: false,
    calendario: true, intereses_lista: ['Diseño', 'Fotografía', 'Talleres']
  };

  UC.preferencias = {
    leer: function () {
      var guardadas = leer(CLAVES.preferencias, {});
      var resultado = {};
      Object.keys(PREFERENCIAS_BASE).forEach(function (k) {
        resultado[k] = guardadas.hasOwnProperty(k) ? guardadas[k] : PREFERENCIAS_BASE[k];
      });
      return resultado;
    },
    cambiar: function (clave, valor) {
      var actuales = UC.preferencias.leer();
      actuales[clave] = valor;
      guardar(CLAVES.preferencias, actuales);
    }
  };

  window.UC = UC;
})();
