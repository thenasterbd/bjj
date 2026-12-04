// ===================== MÚSICA LOCAL MP3 =====================
var pistasMusica = [];
var musicaSeleccionada = null;
var colaIndex = -1;
var musicaPausada = true;
var entrenamientoActivo = false;
var audioLocal = document.getElementById('local-audio');
var volumenActual = 70;
var intervaloRecuperacionAudio = null;
var MUSIC_REPO_OWNER = 'thenasterbd';
var MUSIC_REPO_NAME = 'artesuaveSC';
var MUSIC_REPO_BRANCH = 'main';

function mostrarEstadoMusica(mensaje) {
    var estado = document.getElementById('search-estado');
    if (estado) estado.textContent = mensaje;
    var estadoBarra = document.getElementById('music-bar-estado');
    if (estadoBarra) estadoBarra.textContent = mensaje;
}

function cargarPlaylistLocal() {
    var selector = document.getElementById('music-track-select');
    if (!selector) return;
    var apiUrl = 'https://api.github.com/repos/' + MUSIC_REPO_OWNER + '/' + MUSIC_REPO_NAME +
        '/contents/musica?ref=' + encodeURIComponent(MUSIC_REPO_BRANCH) + '&_=' + Date.now();
    selector.innerHTML = '<option value="">Cargando canciones...</option>';
    fetch(apiUrl, {
        cache: 'no-store',
        headers: { 'Accept': 'application/vnd.github+json' }
    })
        .then(function(respuesta) {
            if (!respuesta.ok) throw new Error('No se pudo consultar la carpeta musica del repositorio.');
            return respuesta.json();
        })
        .then(function(lista) {
            if (!Array.isArray(lista)) throw new Error('GitHub no devolvió una lista de archivos.');
            pistasMusica = lista.filter(function(item) {
                return item.type === 'file' && /\.(mp3|m4a|ogg|wav)$/i.test(item.name);
            }).map(function(item) {
                return {
                    archivo: item.name,
                    titulo: item.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '),
                    ruta: item.download_url || ('https://raw.githubusercontent.com/' + MUSIC_REPO_OWNER + '/' +
                        MUSIC_REPO_NAME + '/' + MUSIC_REPO_BRANCH + '/musica/' + encodeURIComponent(item.name))
                };
            });
            selector.innerHTML = '';
            var opcionInicial = document.createElement('option');
            opcionInicial.value = '';
            opcionInicial.textContent = pistasMusica.length ? 'Elige una canción' : 'No hay canciones en la lista';
            selector.appendChild(opcionInicial);
            pistasMusica.forEach(function(pista, indice) {
                var opcion = document.createElement('option');
                opcion.value = String(indice);
                opcion.textContent = pista.titulo;
                selector.appendChild(opcion);
            });
            mostrarEstadoMusica(pistasMusica.length
                ? pistasMusica.length + ' MP3 disponibles.'
                : 'Aún no hay MP3. Súbelos a musica/ en GitHub y recarga esta página.');
        })
        .catch(function(error) {
            if (selector) selector.innerHTML = '<option value="">No se pudo cargar la lista</option>';
            mostrarEstadoMusica(error.message + ' Revisa la carpeta musica/.');
        });
}

function seleccionarMusica(valor) {
    var indice = Number(valor);
    if (valor === '' || !Number.isInteger(indice) || !pistasMusica[indice]) {
        musicaSeleccionada = null;
        colaIndex = -1;
        if (audioLocal) { audioLocal.pause(); audioLocal.removeAttribute('src'); audioLocal.load(); }
        document.getElementById('musica-seleccionada').style.display = 'none';
        document.getElementById('sin-musica-msg').style.display = 'block';
        return;
    }
    colaIndex = indice;
    musicaSeleccionada = pistasMusica[indice];
    if (audioLocal) {
        audioLocal.pause();
        audioLocal.src = musicaSeleccionada.ruta;
        audioLocal.load();
    }
    document.getElementById('musica-seleccionada').style.display = 'flex';
    document.getElementById('sin-musica-msg').style.display = 'none';
    document.getElementById('musica-sel-titulo').textContent = musicaSeleccionada.titulo;
    mostrarEstadoMusica('Seleccionada: ' + musicaSeleccionada.titulo);
}

function reproducirMusicaLocal() {
    if (!audioLocal || !musicaSeleccionada) return;
    volumenActual = parseInt(document.getElementById('music-volume-timer').value, 10) || 0;
    audioLocal.volume = volumenActual / 100;
    var resultado = audioLocal.play();
    if (resultado && typeof resultado.then === 'function') {
        resultado.then(function() {
            musicaPausada = false;
            document.getElementById('music-bar-titulo').textContent = musicaSeleccionada.titulo;
            mostrarEstadoMusica('Reproduciendo');
        }).catch(function() {
            musicaPausada = true;
            mostrarEstadoMusica('El televisor bloqueó la reproducción. Pulsa ACTIVAR.');
        });
    } else {
        musicaPausada = false;
        document.getElementById('music-bar-titulo').textContent = musicaSeleccionada.titulo;
    }
}

function activarMusica() {
    if (!musicaSeleccionada) {
        mostrarEstadoMusica('Selecciona una canción MP3 antes de iniciar.');
        return;
    }
    document.getElementById('btn-activar-musica').style.display = 'none';
    document.getElementById('btn-ant-cancion').style.display = 'inline-flex';
    document.getElementById('btn-music-toggle').style.display = 'inline-flex';
    document.getElementById('btn-sig-cancion').style.display = 'inline-flex';
    reproducirMusicaLocal();
    iniciarRecuperacionAudio();
}

function toggleMusica() {
    if (!audioLocal || !musicaSeleccionada) return;
    if (musicaPausada || audioLocal.paused) {
        reproducirMusicaLocal();
        document.getElementById('btn-music-toggle').textContent = '⏸';
    } else {
        musicaPausada = true;
        audioLocal.pause();
        document.getElementById('btn-music-toggle').textContent = '▶';
        mostrarEstadoMusica('En pausa');
    }
}

function cambiarPistaLocal(indice) {
    if (!pistasMusica.length) return;
    colaIndex = (indice + pistasMusica.length) % pistasMusica.length;
    var selector = document.getElementById('music-track-select');
    if (selector) selector.value = String(colaIndex);
    seleccionarMusica(String(colaIndex));
    if (entrenamientoActivo) reproducirMusicaLocal();
}

function anteriorCancion() { cambiarPistaLocal(colaIndex - 1); }
function siguienteCancion() { cambiarPistaLocal(colaIndex + 1); }
function cambiarVolumen(valor) {
    volumenActual = parseInt(valor, 10) || 0;
    if (audioLocal) audioLocal.volume = volumenActual / 100;
}

function iniciarRecuperacionAudio() {
    if (intervaloRecuperacionAudio) return;
    intervaloRecuperacionAudio = setInterval(function() {
        if (!entrenamientoActivo || musicaPausada || !musicaSeleccionada || !audioLocal) return;
        if (audioLocal.paused && !audioLocal.ended) reproducirMusicaLocal();
    }, 8000);
}

function detenerMusicaLocal() {
    if (intervaloRecuperacionAudio) {
        clearInterval(intervaloRecuperacionAudio);
        intervaloRecuperacionAudio = null;
    }
    if (audioLocal) {
        audioLocal.pause();
        if (audioLocal.currentSrc) audioLocal.currentTime = 0;
    }
    musicaPausada = true;
}

if (audioLocal) {
    audioLocal.addEventListener('ended', function() {
        if (entrenamientoActivo && pistasMusica.length > 1) siguienteCancion();
        else { musicaPausada = true; mostrarEstadoMusica('La canción terminó.'); }
    });
    audioLocal.addEventListener('error', function() {
        mostrarEstadoMusica('No se pudo reproducir el MP3. Confirma que esté publicado en musica/.');
    });
}
cargarPlaylistLocal();
// ===================== RELOJ =====================
function actualizarReloj() {
    var ahora   = new Date();
    var opciones = { timeZone: 'America/Caracas', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true };

    var elHora = document.getElementById('hora-actual');
    if (elHora) {
        var cadena = ahora.toLocaleTimeString('es-VE', opciones).replace(/\./g, '').toUpperCase();
        var partes = cadena.split(' ');
        elHora.innerHTML = partes[0] + '<span class="sufijo">' + partes[1] + '</span>';
    }

    var elHoraTimer = document.getElementById('hora-timer');
    if (elHoraTimer) {
        var mini = ahora.toLocaleTimeString('es-VE', {
            timeZone: 'America/Caracas', hour: '2-digit', minute: '2-digit', hour12: true
        }).replace(/\./g, '').toUpperCase();
        elHoraTimer.textContent = mini;
    }
}
setInterval(actualizarReloj, 1000);
actualizarReloj();

// ===================== MODOS PRESET =====================
var MODOS = {
    clase1: { work: 6,  rest: 1, rounds: 6 },
    clase2: { work: 8,  rest: 2, rounds: 8 },
    comp:   { work: 10, rest: 0, rounds: 1 }
};

function aplicarModo(modo) {
    var cfg = MODOS[modo];
    document.getElementById('inWork').value   = cfg.work;
    document.getElementById('inRest').value   = cfg.rest;
    document.getElementById('inRounds').value = cfg.rounds;
    document.querySelectorAll('.modo-btn').forEach(function(b) { b.classList.remove('activo'); });
    document.getElementById('modo-' + modo).classList.add('activo');
}

// ===================== NAVEGACIÓN =====================
function mostrarConfiguracion() {
    document.getElementById('pantalla-inicio').style.display = 'none';
    document.getElementById('panel-config').style.display    = 'flex';
    aplicarModo('clase1');
}

// ===================== TIMER =====================
var interval;
var timeSecs;
var countdownDeadline = 0;
var pauseStart = 0;
var roundActual   = 1;
var roundTotal;
var isPaused      = false;
var workTimeFijo, restTimeFijo;
var esFaseTrabajo = true;

// Web Audio API — genera los sonidos con osciladores, sin depender de archivos mp3
var audioCtx = null;

function getAudioCtx() {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
}

function playSound(nombre) {
    var ctx = getAudioCtx();
    var now = ctx.currentTime;

    if (nombre === 'alarma') {
        // Campana de ring de boxeo: 4 golpes metálicos con armónicos
        // Cada golpe usa 3 osciladores desafinados para lograr el timbre metálico
        var parciales = [
            { freq: 820,  gain: 1.0,  decay: 1.6 },
            { freq: 1640, gain: 0.5,  decay: 1.1 },
            { freq: 2257, gain: 0.25, decay: 0.7 }
        ];
        var golpeGap = 0.9; // segundos entre cada golpe

        for (var g = 0; g < 4; g++) {
            var t = now + g * golpeGap;
            parciales.forEach(function(p) {
                var osc  = ctx.createOscillator();
                var gain = ctx.createGain();
                osc.connect(gain); gain.connect(ctx.destination);
                osc.type = 'sine';
                osc.frequency.value = p.freq;
                gain.gain.setValueAtTime(p.gain, t);
                gain.gain.exponentialRampToValueAtTime(0.001, t + p.decay);
                osc.start(t); osc.stop(t + p.decay);
            });
        }

    } else if (nombre === 'pitido') {
        // Pitido corto y agudo
        var osc  = ctx.createOscillator();
        var gain = ctx.createGain();
        osc.connect(gain); gain.connect(ctx.destination);
        osc.frequency.value = 1000;
        gain.gain.setValueAtTime(0.9, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
        osc.start(now); osc.stop(now + 0.25);

    } else if (nombre === 'aplausos') {
        // 3 pitidos ascendentes (aviso de últimos 10 segundos)
        [660, 880, 1100].forEach(function(freq, i) {
            var osc  = ctx.createOscillator();
            var gain = ctx.createGain();
            osc.connect(gain); gain.connect(ctx.destination);
            osc.frequency.value = freq;
            var t = now + i * 0.18;
            gain.gain.setValueAtTime(0.7, t);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
            osc.start(t); osc.stop(t + 0.15);
        });
    }
}

function format(s) {
    var m   = Math.floor(s / 60);
    var seg = s % 60;
    return (m < 10 ? '0' : '') + m + ':' + (seg < 10 ? '0' : '') + seg;
}

function togglePausa() {
    isPaused = !isPaused;
    if (isPaused) pauseStart = performance.now();
    else countdownDeadline += performance.now() - pauseStart;
    var btn = document.getElementById('btn-pausa');
    if (isPaused) {
        btn.textContent = 'REANUDAR';
        btn.className   = 'tbtn tbtn-success';
    } else {
        btn.textContent = 'PAUSA';
        btn.className   = 'tbtn tbtn-primary';
    }
    // La música sigue sonando siempre, independiente del timer
}

function reiniciarRound() {
    if (document.getElementById('btn-reiniciar').disabled) return;
    clearInterval(interval);
    if (isPaused) togglePausa();
    iniciarFase(esFaseTrabajo ? workTimeFijo : restTimeFijo, esFaseTrabajo);
}

function iniciarCuenta(segundos, actualizar, terminar) {
    clearInterval(interval);
    countdownDeadline = performance.now() + segundos * 1000;
    var ultimoSegundo = null;
    function tick() {
        if (isPaused) return;
        var restante = Math.max(0, Math.ceil((countdownDeadline - performance.now()) / 1000));
        if (restante !== ultimoSegundo) {
            ultimoSegundo = restante;
            actualizar(restante);
        }
        if (restante === 0) {
            clearInterval(interval);
            interval = null;
            terminar();
        }
    }
    tick();
    interval = setInterval(tick, 100);
}

function prepararEntrenamiento() {
    var workVal   = Number(document.getElementById('inWork').value);
    var restVal   = Number(document.getElementById('inRest').value);
    var roundsVal = Number(document.getElementById('inRounds').value);
    if (!Number.isFinite(workVal) || workVal <= 0 || workVal > 60 ||
        document.getElementById('inRest').value.trim() === '' ||
        !Number.isFinite(restVal) || restVal < 0 || restVal > 60 ||
        !Number.isSafeInteger(roundsVal) || roundsVal < 1 || roundsVal > 100 ||
        Math.round(workVal * 60) < 1 || (restVal > 0 && Math.round(restVal * 60) < 1)) {
        return alert('¡OSS! Usa tiempos de 1 segundo a 60 minutos, descanso de 0 a 60 minutos y de 1 a 100 peleas.');
    }

    workTimeFijo = Math.round(workVal * 60);
    restTimeFijo = Math.round(restVal * 60);
    roundTotal   = roundsVal;
    roundActual  = 1;
    entrenamientoActivo = true;

    // Desbloquear AudioContext con el clic del usuario
    getAudioCtx();

    document.getElementById('panel-config').style.display = 'none';
    document.getElementById('panel-timer').style.display  = 'flex';
    document.getElementById('btn-reiniciar').disabled     = true;

    // Mostrar controles de la pista local. El sonido empieza con ACTIVAR.
    if (musicaSeleccionada) {
        document.getElementById('music-bar').style.display           = 'flex';
        document.getElementById('btn-activar-musica').style.display  = 'inline-flex';
        document.getElementById('btn-ant-cancion').style.display     = 'none';
        document.getElementById('btn-music-toggle').style.display    = 'none';
        document.getElementById('btn-sig-cancion').style.display     = 'none';
        document.getElementById('music-bar-estado').textContent      = 'Pulsa ACTIVAR para iniciar la música';
    } else {
        document.getElementById('music-bar').style.display = 'none';
    }

    document.getElementById('label-status').textContent = 'PREPÁRATE';
    document.getElementById('label-round').textContent  = 'COMBATE: 1 / ' + roundTotal;
    iniciarCuenta(40, function(restante) {
        document.getElementById('display-time').textContent = format(restante);
        if (restante <= 3 && restante > 0) playSound('pitido');
    }, function() {
        document.getElementById('btn-reiniciar').disabled = false;
        iniciarFase(workTimeFijo, true);
    });
}

function iniciarFase(segundos, esTrabajo) {
    timeSecs      = segundos;
    esFaseTrabajo = esTrabajo;
    document.getElementById('label-round').textContent = 'ROUND: ' + roundActual + ' / ' + roundTotal;
    playSound('alarma');
    document.getElementById('label-status').textContent = esTrabajo ? '¡COMBATE!' : 'DESCANSO';
    iniciarCuenta(segundos, function(restante) {
        timeSecs = restante;
        document.getElementById('display-time').textContent = format(restante);
        if (esTrabajo) {
            document.body.style.background = restante <= 10 ? 'var(--danger-bg)' : 'var(--work-bg)';
            if (restante === 10) playSound('aplausos');
        } else {
            document.body.style.background = 'var(--rest-bg)';
        }
        if (restante <= 3 && restante > 0) playSound('pitido');
    }, function() {
        if (esTrabajo && roundActual < roundTotal && restTimeFijo > 0) iniciarFase(restTimeFijo, false);
        else pasarSiguienteRound();
    });
}

function pasarSiguienteRound() {
    if (roundActual < roundTotal) {
        roundActual++;
        iniciarFase(workTimeFijo, true);
    } else {
        finalizar();
    }
}

function finalizar() {
    entrenamientoActivo = false;
    clearInterval(interval);
    detenerMusicaLocal();
    playSound('alarma');
    document.body.style.background = 'var(--default-bg)';
    document.getElementById('label-status').textContent    = 'COMBATES COMPLETADOS';
    document.getElementById('display-time').textContent    = 'OSS';
    document.getElementById('btn-pausa').style.display     = 'none';
    document.getElementById('btn-reiniciar').style.display = 'none';
    document.getElementById('music-bar').style.display     = 'none';
}

function salirEntrenamiento() {
    entrenamientoActivo = false;
    clearInterval(interval);
    interval = null;
    detenerMusicaLocal();
    isPaused = false;
    document.getElementById('music-bar').style.display = 'none';
    document.getElementById('panel-timer').style.display = 'none';
    document.getElementById('panel-config').style.display = 'none';
    document.getElementById('pantalla-inicio').style.display = 'flex';
    document.body.style.background = 'var(--default-bg)';
    document.getElementById('btn-pausa').textContent = 'PAUSA';
    document.getElementById('btn-pausa').className = 'tbtn tbtn-primary';
}

