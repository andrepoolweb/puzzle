// ============================================
// CONFIGURACIÓN DEL PUZZLE
// ============================================
const TAMANO = 5;
const TOTAL_PIEZAS = TAMANO * TAMANO;

const IMAGENES_DISPONIBLES = [
    { ruta: 'img/imagen1.jpg', nombre: 'Imagen 1' },
    { ruta: 'img/imagen2.jpg', nombre: 'Imagen 2' },
    { ruta: 'img/imagen3.jpg', nombre: 'Imagen 3' }
];

// ============================================
// VARIABLES DE ESTADO
// ============================================
let estadoPuzzle = [];
let posicionVacia = TOTAL_PIEZAS - 1;
let imagenActual = '';
let movimientos = 0;
let tiempoInicio = null;
let intervaloTiempo = null;
let juegoIniciado = false;

// ============================================
// ELEMENTOS DEL DOM
// ============================================
const galeria = document.getElementById('galeria');
const pantallaSeleccion = document.getElementById('seleccion');
const pantallaJuego = document.getElementById('juego');
const puzzleEl = document.getElementById('puzzle');
const imagenPreview = document.getElementById('imagenPreview');
const movimientosEl = document.getElementById('movimientos');
const tiempoEl = document.getElementById('tiempo');
const modalVictoria = document.getElementById('modalVictoria');
const btnMezclar = document.getElementById('btnMezclar');
const btnReiniciar = document.getElementById('btnReiniciar');
const btnVolver = document.getElementById('btnVolver');
const btnJugarOtra = document.getElementById('btnJugarOtra');
const inputImagen = document.getElementById('inputImagen');

// ============================================
// INICIALIZACIÓN
// ============================================
document.addEventListener('DOMContentLoaded', () => {
    cargarGaleria();
    configurarEventos();
});

function cargarGaleria() {
    galeria.innerHTML = '';
    IMAGENES_DISPONIBLES.forEach(img => {
        const tarjeta = document.createElement('div');
        tarjeta.className = 'tarjeta-imagen';
        tarjeta.innerHTML = `
            <img src="${img.ruta}" alt="${img.nombre}" 
                 onerror="this.parentElement.style.display='none'">
            <div class="overlay">${img.nombre}</div>
        `;
        tarjeta.addEventListener('click', () => iniciarJuego(img.ruta));
        galeria.appendChild(tarjeta);
    });
}

function configurarEventos() {
    btnMezclar.addEventListener('click', mezclarPuzzle);
    btnReiniciar.addEventListener('click', () => iniciarJuego(imagenActual));
    btnVolver.addEventListener('click', volverAlMenu);
    btnJugarOtra.addEventListener('click', () => {
        modalVictoria.classList.add('oculto');
        volverAlMenu();
    });
    inputImagen.addEventListener('change', cargarImagenPropia);

    // ✅ FIX: Re-renderiza si cambia el tamaño (rotar pantalla, resize)
    window.addEventListener('resize', () => {
        if (imagenActual) renderizarPuzzle();
    });
}

function cargarImagenPropia(evento) {
    const archivo = evento.target.files[0];
    if (!archivo) return;
    
    const lector = new FileReader();
    lector.onload = (e) => {
        iniciarJuego(e.target.result);
    };
    lector.readAsDataURL(archivo);
}

// ============================================
// LÓGICA DEL JUEGO
// ============================================
function iniciarJuego(rutaImagen) {
    imagenActual = rutaImagen;
    imagenPreview.src = rutaImagen;
    
    pantallaSeleccion.classList.add('oculto');
    pantallaJuego.classList.remove('oculto');
    
    estadoPuzzle = [];
    for (let i = 0; i < TOTAL_PIEZAS; i++) {
        estadoPuzzle.push(i);
    }
    posicionVacia = TOTAL_PIEZAS - 1;
    
    movimientos = 0;
    actualizarMovimientos();
    detenerTiempo();
    tiempoEl.textContent = '00:00';
    juegoIniciado = false;
    
    renderizarPuzzle();
    
    setTimeout(() => mezclarPuzzle(), 500);
}

function renderizarPuzzle() {
    puzzleEl.innerHTML = '';

    // ✅ FIX: tamaño real del puzzle en pantalla, no fijo 500px
    const tamanoPuzzle = puzzleEl.offsetWidth || 500;
    const tamanoPieza = tamanoPuzzle / TAMANO;
    
    estadoPuzzle.forEach((valorPieza, indiceActual) => {
        const pieza = document.createElement('div');
        pieza.className = 'pieza';
        pieza.dataset.indice = indiceActual;
        
        if (valorPieza === TOTAL_PIEZAS - 1) {
            pieza.classList.add('vacia');
        } else {
            const filaOriginal = Math.floor(valorPieza / TAMANO);
            const colOriginal = valorPieza % TAMANO;
            
            pieza.style.backgroundImage = `url('${imagenActual}')`;
            // ✅ FIX: backgroundSize dinámico según tamaño real
            pieza.style.backgroundSize = `${tamanoPuzzle}px ${tamanoPuzzle}px`;
            pieza.style.backgroundPosition = `-${colOriginal * tamanoPieza}px -${filaOriginal * tamanoPieza}px`;
            
            pieza.textContent = valorPieza + 1;
            pieza.addEventListener('click', () => intentarMover(indiceActual));
        }
        
        puzzleEl.appendChild(pieza);
    });
    
    marcarPiezasMovibles();
}

function marcarPiezasMovibles() {
    const piezas = puzzleEl.querySelectorAll('.pieza');
    const movibles = obtenerVecinos(posicionVacia);
    
    piezas.forEach((pieza, i) => {
        pieza.classList.remove('movible');
        if (movibles.includes(i) && !pieza.classList.contains('vacia')) {
            pieza.classList.add('movible');
        }
    });
}

function obtenerVecinos(posicion) {
    const fila = Math.floor(posicion / TAMANO);
    const col = posicion % TAMANO;
    const vecinos = [];
    
    if (fila > 0) vecinos.push(posicion - TAMANO);
    if (fila < TAMANO - 1) vecinos.push(posicion + TAMANO);
    if (col > 0) vecinos.push(posicion - 1);
    if (col < TAMANO - 1) vecinos.push(posicion + 1);
    
    return vecinos;
}

function intentarMover(indice) {
    const vecinos = obtenerVecinos(posicionVacia);
    if (!vecinos.includes(indice)) return;
    
    [estadoPuzzle[indice], estadoPuzzle[posicionVacia]] = 
        [estadoPuzzle[posicionVacia], estadoPuzzle[indice]];
    posicionVacia = indice;
    
    movimientos++;
    actualizarMovimientos();
    
    if (!juegoIniciado) {
        juegoIniciado = true;
        iniciarTiempo();
    }
    
    renderizarPuzzle();
    
    if (verificarVictoria()) {
        setTimeout(() => mostrarVictoria(), 300);
    }
}

function mezclarPuzzle() {
    const numMovimientos = 500;
    for (let i = 0; i < numMovimientos; i++) {
        const vecinos = obtenerVecinos(posicionVacia);
        const aleatorio = vecinos[Math.floor(Math.random() * vecinos.length)];
        [estadoPuzzle[aleatorio], estadoPuzzle[posicionVacia]] = 
            [estadoPuzzle[posicionVacia], estadoPuzzle[aleatorio]];
        posicionVacia = aleatorio;
    }
    
    movimientos = 0;
    actualizarMovimientos();
    detenerTiempo();
    tiempoEl.textContent = '00:00';
    juegoIniciado = false;
    
    renderizarPuzzle();
}

function verificarVictoria() {
    for (let i = 0; i < TOTAL_PIEZAS; i++) {
        if (estadoPuzzle[i] !== i) return false;
    }
    return true;
}

function mostrarVictoria() {
    detenerTiempo();
    document.getElementById('movFinales').textContent = movimientos;
    document.getElementById('tiempoFinal').textContent = tiempoEl.textContent;
    modalVictoria.classList.remove('oculto');
}

function volverAlMenu() {
    pantallaJuego.classList.add('oculto');
    pantallaSeleccion.classList.remove('oculto');
    modalVictoria.classList.add('oculto');
    detenerTiempo();
}

// ============================================
// CONTADORES
// ============================================
function actualizarMovimientos() {
    movimientosEl.textContent = movimientos;
}

function iniciarTiempo() {
    tiempoInicio = Date.now();
    intervaloTiempo = setInterval(() => {
        const transcurrido = Math.floor((Date.now() - tiempoInicio) / 1000);
        const minutos = String(Math.floor(transcurrido / 60)).padStart(2, '0');
        const segundos = String(transcurrido % 60).padStart(2, '0');
        tiempoEl.textContent = `${minutos}:${segundos}`;
    }, 1000);
}

function detenerTiempo() {
    if (intervaloTiempo) {
        clearInterval(intervaloTiempo);
        intervaloTiempo = null;
    }
}