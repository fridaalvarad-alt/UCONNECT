/* =========================================================
   UCONNECT · componentes.js
   Funciones compartidas por todas las pantallas:
   1. Utilidades (parámetros de URL, textos, fechas, fotos)
   2. Plantillas de tarjetas de actividad (Design System)
   3. Barra de navegación inferior
   4. Avisos breves (toast) y hojas inferiores (<dialog>)
   5. Estado "Sin conexión"
   Se carga después de iconos.js, datos-eventos.js y
   almacenamiento.js, y antes del script propio de cada página.
   ========================================================= */
var UC = window.UC || {};

(function () {
  'use strict';

  /* =======================================================
     1. UTILIDADES
     ======================================================= */
  var util = {};

  /* Lee un parámetro de la URL: util.parametro('id') */
  util.parametro = function (nombre) {
    return new URLSearchParams(window.location.search).get(nombre);
  };

  /* Evita que un texto rompa el HTML al insertarlo con innerHTML. */
  util.escapar = function (texto) {
    return String(texto === null || texto === undefined ? '' : texto)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  };

  /* Minúsculas y sin tildes: para búsquedas tolerantes. */
  util.normalizar = function (texto) {
    return String(texto || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  };

  util.evento = function (id) {
    return UC.EVENTOS.filter(function (e) { return e.id === id; })[0] || null;
  };

  /* Convierte '2027-10-06' o '2027-10-06T09:00' en Date local. */
  util.fecha = function (iso) {
    if (!iso) return null;
    var partes = iso.split('T');
    var d = partes[0].split('-').map(Number);
    var h = (partes[1] || '00:00').split(':').map(Number);
    return new Date(d[0], d[1] - 1, d[2], h[0], h[1]);
  };

  /* Fin real de la actividad (si es "todo el día", termina a las 23:59). */
  util.finDe = function (evento) {
    var fin = util.fecha(evento.fin || evento.inicio);
    if (fin && evento.todoElDia) fin.setHours(23, 59);
    return fin;
  };

  util.finalizado = function (evento) {
    if (!evento.fin) return false; // sin fecha de cierre: sigue vigente
    return util.finDe(evento) < new Date();
  };

  util.cupoLleno = function (evento) {
    return !!(evento.cupos && evento.cupos.ocupados >= evento.cupos.total);
  };

  /* "Hace 5 min", "Hace 2 h", "Ayer", "Lunes"… para notificaciones. */
  util.haceCuanto = function (marca) {
    var minutos = Math.round((Date.now() - marca) / 60000);
    if (minutos < 1) return 'Ahora';
    if (minutos < 60) return 'Hace ' + minutos + ' min';
    var horas = Math.round(minutos / 60);
    if (horas < 24) return 'Hace ' + horas + ' h';
    if (horas < 48) return 'Ayer';
    return ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'][new Date(marca).getDay()];
  };

  /* Ruta de una foto del campus; miniatura = versión de 600 px para tarjetas. */
  util.rutaFoto = function (nombre, miniatura) {
    return 'assets/img/campus/' + (miniatura ? 'miniaturas/' : '') + nombre + '.webp';
  };

  /* Fotos de una actividad según su edificio. Si el edificio tiene
     pocas fotos, se completan con fotos generales del campus. */
  util.fotosDe = function (evento) {
    var propias = (UC.EDIFICIOS[evento.edificio] || []).slice();
    var generales = UC.EDIFICIOS.campus;
    var indice = UC.EVENTOS.indexOf(evento);
    if (evento.edificio === 'campus') {
      // Rotamos la foto genérica para que no todas las tarjetas se vean iguales.
      propias = generales.slice(indice % generales.length).concat(generales.slice(0, indice % generales.length));
    }
    var galeria = propias.slice();
    for (var i = 0; galeria.length < 4 && i < generales.length; i++) {
      var foto = generales[(indice + i) % generales.length];
      if (galeria.indexOf(foto) === -1) galeria.push(foto);
    }
    return { portada: galeria[0], galeria: galeria.slice(0, 4), propia: evento.edificio !== 'campus' };
  };

  /* Nombre de lugar dividido en título y subtítulo (pestaña Ubicación). */
  util.partesLugar = function (evento) {
    var texto = evento.lugarCompleto;
    var coma = texto.indexOf(',');
    if (coma === -1) return { nombre: texto, detalle: 'Campus UCA' };
    return { nombre: texto.slice(0, coma), detalle: texto.slice(coma + 1).trim() };
  };

  /* Inicial(es) para el avatar: "María López" → "ML" */
  util.iniciales = function (nombre) {
    return String(nombre || 'U').split(/\s+/).filter(Boolean).slice(0, 2)
      .map(function (p) { return p.charAt(0).toUpperCase(); }).join('');
  };

  /* Estado visible de una reserva y a dónde lleva su tarjeta.
     Una reserva confirmada de una actividad que ya pasó se muestra como "Asistió". */
  util.estadoReserva = function (reserva, evento) {
    var codigo = encodeURIComponent(reserva.codigo);
    if (reserva.estado === 'cancelada') return { texto: 'Cancelada', clase: 'estado--gris', enlace: 'ticket.html?codigo=' + codigo };
    if (reserva.estado === 'espera') return { texto: 'En espera', clase: 'estado--espera', enlace: 'reservar.html?codigo=' + codigo };
    if (reserva.estado === 'liberado') return { texto: 'Cupo disponible', clase: 'estado--exito', enlace: 'reservar.html?codigo=' + codigo };
    if (util.finalizado(evento)) return { texto: 'Asistió', clase: 'estado--navy', enlace: 'ticket.html?codigo=' + codigo };
    return { texto: 'Confirmada', clase: '', enlace: 'ticket.html?codigo=' + codigo };
  };

  /* ¿La reserva va en "Pasadas"? (actividad terminada o reserva cancelada) */
  util.reservaPasada = function (reserva, evento) {
    return reserva.estado === 'cancelada' || util.finalizado(evento);
  };

  /* Envía al usuario a iniciar sesión y luego lo regresa a la página indicada. */
  util.irAAcceso = function (pagina, volver) {
    var destino = pagina + (volver ? '?volver=' + encodeURIComponent(volver) : '');
    window.location.href = destino;
  };

  UC.util = util;

  /* =======================================================
     2. PLANTILLAS DE TARJETAS (componentes del Design System)
     ======================================================= */
  var ui = {};

  ui.icono = function (nombre, clase) {
    return '<svg class="icono ' + (clase || '') + '" aria-hidden="true" focusable="false"><use href="#i-' + nombre + '"></use></svg>';
  };

  function imagen(evento, miniatura, clase) {
    var foto = util.fotosDe(evento).portada;
    return '<img class="' + (clase || '') + '" src="' + util.rutaFoto(foto, miniatura) + '" alt="" loading="lazy" width="600" height="400">';
  }

  function enlace(evento) { return 'evento.html?id=' + encodeURIComponent(evento.id); }

  /* Tarjeta grande de listados y categorías (UC/Tarjeta | Actividad). */
  ui.tarjetaActividad = function (evento) {
    var e = util.escapar;
    var categoria = UC.CATEGORIAS[evento.categoria];
    return '' +
      '<article class="tarjeta-actividad">' +
        '<a class="tarjeta-actividad__enlace" href="' + enlace(evento) + '">' +
          '<span class="tarjeta-actividad__foto">' + imagen(evento, true) + '</span>' +
          '<h3 class="tarjeta-actividad__titulo">' + e(evento.titulo) + '</h3>' +
        '</a>' +
        '<p class="dato">' + ui.icono('calendario') + e(evento.fechaTexto) + '</p>' +
        '<p class="dato">' + ui.icono('ubicacion') + e(evento.lugar) + '</p>' +
        '<div class="tarjeta-actividad__pie">' +
          '<span class="pastilla">' + e(categoria.nombre) + '</span>' +
          '<a class="boton-ver-mas" href="' + enlace(evento) + '" aria-label="Ver más sobre ' + e(evento.titulo) + '">Ver más ' + ui.icono('flecha-derecha') + '</a>' +
        '</div>' +
      '</article>';
  };

  /* Tarjeta pequeña de Inicio (Talleres / Experiencias / Podría interesarte). */
  ui.tarjetaMini = function (evento) {
    var e = util.escapar;
    return '' +
      '<article class="tarjeta-mini">' +
        '<span class="tarjeta-mini__foto">' + imagen(evento, true) +
          '<span class="insignia-tipo">' + UC.TIPOS[evento.tipo].singular + '</span></span>' +
        '<h3 class="tarjeta-mini__titulo"><a href="' + enlace(evento) + '">' + e(evento.titulo) + '</a></h3>' +
        '<p class="dato dato--mini">' + ui.icono('ubicacion') + e(evento.lugar) + '</p>' +
        '<div class="tarjeta-mini__pie">' +
          '<span class="pastilla pastilla--mini">' + e(UC.CATEGORIAS[evento.categoria].corto) + '</span>' +
          '<span class="boton-ver-mas boton-ver-mas--mini" aria-hidden="true">Ver más ' + ui.icono('flecha-derecha') + '</span>' +
        '</div>' +
      '</article>';
  };

  /* Tarjeta de "Recomendados" en Inicio. */
  ui.tarjetaRecomendada = function (evento) {
    var e = util.escapar;
    return '' +
      '<article class="tarjeta-recomendada">' +
        '<p class="tarjeta-recomendada__categoria">' + e(UC.CATEGORIAS[evento.categoria].corto) + '</p>' +
        '<h3 class="tarjeta-recomendada__titulo"><a href="' + enlace(evento) + '">' + e(evento.titulo) + '</a></h3>' +
        '<p class="dato">' + ui.icono('ubicacion') + e(evento.lugar) + '</p>' +
        '<p class="dato">' + ui.icono('calendario') + e(evento.fechaCorta) + '</p>' +
        '<p class="dato">' + ui.icono('reloj') + e(evento.hora) + '</p>' +
        '<span class="tarjeta-recomendada__foto">' + imagen(evento, true) + '</span>' +
      '</article>';
  };

  /* Fila horizontal: resultados de búsqueda, reservas, historial y favoritos.
     opciones: { estado: {texto, clase}, extra: html, enlace: url } */
  ui.tarjetaFila = function (evento, opciones) {
    opciones = opciones || {};
    var e = util.escapar;
    var estado = opciones.estado ? '<span class="estado ' + (opciones.estado.clase || '') + '">' + e(opciones.estado.texto) + '</span>' : '';
    return '' +
      '<article class="tarjeta-fila">' +
        '<span class="tarjeta-fila__foto">' + imagen(evento, true) + '</span>' +
        '<div class="tarjeta-fila__cuerpo">' +
          '<p class="tarjeta-fila__etiquetas"><span class="etiqueta-tipo etiqueta-tipo--' + evento.tipo + '">' + UC.TIPOS[evento.tipo].singular + '</span>' + estado + '</p>' +
          '<h3 class="tarjeta-fila__titulo"><a href="' + (opciones.enlace || enlace(evento)) + '">' + e(evento.titulo) + '</a></h3>' +
          '<p class="dato">' + ui.icono('calendario') + e(evento.fechaTexto) + '</p>' +
          '<p class="dato">' + ui.icono('ubicacion') + e(evento.lugar) + '</p>' +
          (opciones.extra || '') +
        '</div>' +
      '</article>';
  };

  /* Pinta una lista de tarjetas dentro de un contenedor. */
  ui.pintar = function (contenedor, eventos, plantilla) {
    if (!contenedor) return;
    contenedor.innerHTML = eventos.map(function (ev) { return plantilla(ev); }).join('');
  };

  /* =======================================================
     3. BARRA DE NAVEGACIÓN INFERIOR (Nav bar general)
     Uso en HTML: <nav class="barra-nav" data-activo="explorar"></nav>
     ======================================================= */
  var SECCIONES = [
    { clave: 'explorar', texto: 'Explorar', icono: 'inicio', url: 'inicio.html' },
    { clave: 'favoritos', texto: 'Favoritos', icono: 'favorito', url: 'favoritos.html' },
    { clave: 'reservas', texto: 'Reservas', icono: 'ticket', url: 'reservas.html' },
    { clave: 'perfil', texto: 'Perfil', icono: 'perfil', url: 'perfil.html' }
  ];

  ui.barraNav = function () {
    var nav = document.querySelector('.barra-nav');
    if (!nav) return;
    var activo = nav.getAttribute('data-activo');
    nav.setAttribute('aria-label', 'Navegación principal');
    nav.innerHTML = '<ul class="barra-nav__lista">' + SECCIONES.map(function (s) {
      var actual = s.clave === activo;
      return '<li><a class="barra-nav__enlace' + (actual ? ' es-activo' : '') + '" href="' + s.url + '"' +
        (actual ? ' aria-current="page"' : '') + '>' + ui.icono(s.icono) + '<span>' + s.texto + '</span></a></li>';
    }).join('') + '</ul>';
  };

  /* Punto azul en la campana cuando hay notificaciones sin leer. */
  ui.marcarCampana = function () {
    var campanas = document.querySelectorAll('[data-campana]');
    var pendientes = UC.notificaciones.sinLeer();
    campanas.forEach(function (c) {
      c.classList.toggle('tiene-pendientes', pendientes > 0);
      c.setAttribute('aria-label', pendientes ? 'Notificaciones, ' + pendientes + ' sin leer' : 'Notificaciones');
    });
  };

  /* =======================================================
     4. AVISOS (toast) Y HOJAS INFERIORES
     ======================================================= */
  var temporizador = null;

  /* ui.toast('Texto', { detalle: '…', accion: {texto:'Deshacer', alHacer: fn} }) */
  ui.toast = function (mensaje, opciones) {
    opciones = opciones || {};
    var viejo = document.querySelector('.toast');
    if (viejo) viejo.remove();
    var caja = document.createElement('div');
    caja.className = 'toast';
    caja.setAttribute('role', 'status');
    caja.innerHTML = (opciones.accion ? '' : ui.icono('check', 'toast__icono')) +
      '<p class="toast__texto"><strong>' + util.escapar(mensaje) + '</strong>' +
      (opciones.detalle ? '<span>' + util.escapar(opciones.detalle) + '</span>' : '') + '</p>' +
      (opciones.accion ? '<button type="button" class="toast__accion">' + util.escapar(opciones.accion.texto) + '</button>' : '');
    document.body.appendChild(caja);
    if (opciones.accion) {
      caja.querySelector('.toast__accion').addEventListener('click', function () {
        opciones.accion.alHacer();
        caja.remove();
      });
    }
    clearTimeout(temporizador);
    temporizador = setTimeout(function () { caja.remove(); }, opciones.duracion || 4000);
  };

  /* Las hojas inferiores son <dialog class="hoja">. Se abren con
     ui.abrirHoja('id') o con un botón data-abrir-hoja="id", y se
     cierran con un botón data-cerrar-hoja o tocando el fondo. */
  ui.abrirHoja = function (id) {
    var hoja = document.getElementById(id);
    if (hoja && !hoja.open) hoja.showModal();
    return hoja;
  };

  ui.cerrarHoja = function (id) {
    var hoja = typeof id === 'string' ? document.getElementById(id) : id;
    if (hoja && hoja.open) hoja.close();
  };

  function prepararHojas() {
    document.addEventListener('click', function (evento) {
      var abrir = evento.target.closest('[data-abrir-hoja]');
      if (abrir) { ui.abrirHoja(abrir.getAttribute('data-abrir-hoja')); return; }
      var cerrar = evento.target.closest('[data-cerrar-hoja]');
      if (cerrar) { ui.cerrarHoja(cerrar.closest('dialog')); return; }
      // Clic en el fondo oscuro (fuera del contenido) cierra la hoja.
      if (evento.target.tagName === 'DIALOG' && evento.target.classList.contains('hoja')) {
        ui.cerrarHoja(evento.target);
      }
    });
  }

  /* Botones "volver" (chevron): regresan a la página anterior o a Inicio. */
  function prepararVolver() {
    document.querySelectorAll('[data-volver]').forEach(function (boton) {
      boton.addEventListener('click', function () {
        var respaldo = boton.getAttribute('data-volver') || 'inicio.html';
        if (document.referrer && document.referrer.indexOf(window.location.host) !== -1 && window.history.length > 1) {
          window.history.back();
        } else {
          window.location.href = respaldo;
        }
      });
    });
  }

  /* =======================================================
     5. ESTADO "SIN CONEXIÓN" (Estados y errores)
     ======================================================= */
  function prepararSinConexion() {
    var capa = document.createElement('section');
    capa.className = 'sin-conexion';
    capa.hidden = true;
    capa.setAttribute('aria-labelledby', 'titulo-sin-conexion');
    capa.innerHTML =
      '<div class="estado-vacio">' +
        '<span class="circulo-icono">' + ui.icono('sin-conexion') + '</span>' +
        '<h2 id="titulo-sin-conexion">Sin conexión</h2>' +
        '<p>Revisa tu Wi-Fi o tus datos móviles. Mientras tanto puedes ver los tickets de reserva que ya guardaste.</p>' +
      '</div>' +
      '<div class="acciones-fijas">' +
        '<button type="button" class="boton boton--primario" data-reintentar>Reintentar</button>' +
        '<a class="boton boton--secundario" href="reservas.html">Ver mis reservas</a>' +
      '</div>';
    document.body.appendChild(capa);
    function revisar() { capa.hidden = navigator.onLine; }
    capa.querySelector('[data-reintentar]').addEventListener('click', function () {
      if (navigator.onLine) { capa.hidden = true; } else { ui.toast('Aún no hay conexión'); }
    });
    window.addEventListener('online', revisar);
    window.addEventListener('offline', revisar);
    revisar();
  }

  UC.ui = ui;

  /* Arranque común de todas las páginas. */
  document.addEventListener('DOMContentLoaded', function () {
    ui.barraNav();
    ui.marcarCampana();
    prepararHojas();
    prepararVolver();
    prepararSinConexion();
  });

  window.UC = UC;
})();
