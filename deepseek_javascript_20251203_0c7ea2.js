// Configuración de porcentajes
const PORCENTAJES = {
    necesidades: 55,
    libertad: 10,
    educacion: 10,
    diversion: 10,
    donaciones: 5,
    gastosFuturos: 10
};

// Colores para cada jarrón
const COLORES = {
    necesidades: '#FF6B6B',
    libertad: '#4ECDC4',
    educacion: '#FFD166',
    diversion: '#06D6A0',
    donaciones: '#118AB2',
    gastosFuturos: '#9D4EDD'
};

// Nombres y descripciones
const JARRONES_INFO = {
    necesidades: {
        nombre: 'Necesidades Básicas',
        icono: 'fas fa-home',
        descripcion: 'Vivienda, comida, transporte, servicios básicos, salud.'
    },
    libertad: {
        nombre: 'Libertad Financiera',
        icono: 'fas fa-chart-line',
        descripcion: 'Inversiones para generar ingresos pasivos. ¡No tocar este dinero!'
    },
    educacion: {
        nombre: 'Educación',
        icono: 'fas fa-graduation-cap',
        descripcion: 'Cursos, libros, capacitaciones para aumentar tus ingresos.'
    },
    diversion: {
        nombre: 'Diversión',
        icono: 'fas fa-glass-cheers',
        descripcion: 'Salir, hobbies, viajes. ¡Disfruta el presente!'
    },
    donaciones: {
        nombre: 'Donaciones',
        icono: 'fas fa-hands-helping',
        descripcion: 'Ayudar a otros. Cultiva gratitud y mentalidad de abundancia.'
    },
    gastosFuturos: {
        nombre: 'Gastos Futuros',
        icono: 'fas fa-calendar-alt',
        descripcion: 'Vacaciones, mantenimiento del auto, impuestos anuales.'
    }
};

// Variables globales
let modoActual = 'normal';
let totalAcumulado = 0;
let entradas = [];
let historial = [];
let chart = null;
let ultimoMontoIngresado = 0;

// Elementos DOM
const elementos = {
    ingreso: document.getElementById('ingreso'),
    concepto: document.getElementById('concepto'),
    conceptoGroup: document.getElementById('concepto-group'),
    calcularBtn: document.getElementById('calcular'),
    limpiarBtn: document.getElementById('limpiar'),
    resultadosSection: document.getElementById('resultados'),
    jarronesContainer: document.getElementById('jarrones-container'),
    totalIngresosEl: document.getElementById('total-ingresos'),
    totalDistribuidoEl: document.getElementById('total-distribuido'),
    modoDesc: document.getElementById('modo-desc'),
    infoCalculo: document.getElementById('info-calculo'),
    modoActualEl: document.getElementById('modo-actual'),
    montoActualEl: document.getElementById('monto-actual'),
    conceptoActualEl: document.getElementById('concepto-actual'),
    conceptoActualItem: document.getElementById('concepto-actual-item'),
    incrementoContainer: document.getElementById('incremento-container'),
    incrementoGrid: document.getElementById('incremento-grid'),
    totalAcumuladoInfo: document.getElementById('total-acumulado-info'),
    totalAcumuladoText: document.getElementById('total-acumulado-text'),
    totalEntradasText: document.getElementById('total-entradas'),
    entradasLista: document.getElementById('entradas-lista'),
    historialLista: document.getElementById('historial-lista'),
    resumenGeneral: document.getElementById('resumen-general')
};

// Inicialización
document.addEventListener('DOMContentLoaded', function() {
    cargarDatos();
    configurarEventos();
    configurarModos();
    actualizarUI();
});

// Cargar datos desde localStorage
function cargarDatos() {
    const datos = JSON.parse(localStorage.getItem('6jarrones_datos')) || {};
    totalAcumulado = datos.totalAcumulado || 0;
    entradas = datos.entradas || [];
    historial = datos.historial || [];
    modoActual = datos.modoActual || 'normal';
    
    console.log('Datos cargados:', { totalAcumulado, entradas: entradas.length });
}

// Guardar datos en localStorage
function guardarDatos() {
    const datos = {
        totalAcumulado,
        entradas,
        historial,
        modoActual,
        fechaActualizacion: new Date().toISOString()
    };
    localStorage.setItem('6jarrones_datos', JSON.stringify(datos));
}

// Configurar eventos
function configurarEventos() {
    elementos.calcularBtn.addEventListener('click', ejecutarCalculo);
    elementos.limpiarBtn.addEventListener('click', limpiarFormulario);
    
    elementos.ingreso.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') ejecutarCalculo();
    });
    
    // Tabs
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const tabId = this.getAttribute('data-tab');
            cambiarTab(tabId);
        });
    });
    
    // Botones del footer
    document.getElementById('exportar-pdf').addEventListener('click', exportarPDF);
    document.getElementById('compartir').addEventListener('click', compartirApp);
    document.getElementById('resetear-app').addEventListener('click', resetearApp);
    document.getElementById('ver-totales').addEventListener('click', mostrarTotales);
    document.getElementById('exportar-entradas').addEventListener('click', exportarEntradas);
    document.getElementById('limpiar-entradas').addEventListener('click', limpiarEntradas);
}

// Configurar selección de modos
function configurarModos() {
    document.querySelectorAll('.modo-card').forEach(card => {
        card.addEventListener('click', function() {
            const modo = this.getAttribute('data-modo');
            seleccionarModo(modo);
        });
    });
    
    // Seleccionar modo guardado o normal por defecto
    seleccionarModo(modoActual);
}

// Seleccionar modo
function seleccionarModo(modo) {
    modoActual = modo;
    
    // Actualizar UI de modos
    document.querySelectorAll('.modo-card').forEach(card => {
        card.classList.remove('modo-activo');
        if (card.getAttribute('data-modo') === modo) {
            card.classList.add('modo-activo');
        }
    });
    
    // Mostrar/ocultar campo concepto
    elementos.conceptoGroup.style.display = modo === 'multiples' ? 'block' : 'none';
    
    // Actualizar descripción
    const descripciones = {
        normal: 'Cálculo individual independiente',
        acumular: 'Sumará este monto al total acumulado y recalculará distribución',
        multiples: 'Registrará esta entrada por separado en tu historial'
    };
    elementos.modoDesc.textContent = descripciones[modo];
    
    // Guardar preferencia
    guardarDatos();
}

// Función principal de cálculo
function ejecutarCalculo() {
    const monto = parseFloat(elementos.ingreso.value);
    const concepto = elementos.concepto.value.trim();
    
    if (!monto || monto <= 0) {
        alert('Por favor ingresa un monto válido mayor a 0');
        return;
    }
    
    if (modoActual === 'multiples' && !concepto) {
        alert('En modo múltiples, debes ingresar un concepto');
        return;
    }
    
    ultimoMontoIngresado = monto;
    
    // Ejecutar según modo
    switch(modoActual) {
        case 'normal':
            calcularNormal(monto);
            break;
        case 'acumular':
            calcularAcumular(monto);
            break;
        case 'multiples':
            registrarEntrada(monto, concepto);
            break;
    }
    
    // Mostrar resultados
    elementos.resultadosSection.style.display = 'block';
    elementos.resultadosSection.scrollIntoView({ behavior: 'smooth' });
    
    // Actualizar UI general
    actualizarUI();
}

// Modo Normal: Cálculo individual
function calcularNormal(monto) {
    // Calcular distribución
    const montos = calcularDistribucion(monto);
    
    // Actualizar UI
    elementos.modoActualEl.textContent = 'Normal';
    elementos.montoActualEl.textContent = formatMoneda(monto);
    elementos.conceptoActualItem.style.display = 'none';
    elementos.incrementoContainer.style.display = 'none';
    
    elementos.totalIngresosEl.textContent = formatMoneda(monto);
    elementos.totalDistribuidoEl.textContent = formatMoneda(monto);
    
    generarTarjetasJarrones(montos);
    crearGrafico(montos, monto);
    
    // Guardar en historial
    guardarEnHistorial('normal', monto, montos);
}

// Modo Acumular: Sumar al total
function calcularAcumular(monto) {
    totalAcumulado += monto;
    
    // Calcular distribución del total acumulado
    const montos = calcularDistribucion(totalAcumulado);
    
    // Actualizar UI
    elementos.modoActualEl.textContent = 'Acumular';
    elementos.montoActualEl.textContent = formatMoneda(totalAcumulado);
    elementos.conceptoActualItem.style.display = 'none';
    
    elementos.totalIngresosEl.textContent = formatMoneda(totalAcumulado) + ' (Acumulado)';
    elementos.totalDistribuidoEl.textContent = formatMoneda(totalAcumulado);
    
    generarTarjetasJarrones(montos);
    crearGrafico(montos, totalAcumulado);
    
    // Mostrar incremento
    mostrarIncremento(monto);
    
    // Guardar en historial
    guardarEnHistorial('acumular', monto, montos);
    
    // Guardar datos
    guardarDatos();
}

// Modo Múltiples: Registrar entrada
function registrarEntrada(monto, concepto) {
    const entrada = {
        id: Date.now(),
        fecha: new Date().toLocaleDateString('es-ES', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        }),
        hora: new Date().toLocaleTimeString('es-ES', {
            hour: '2-digit',
            minute: '2-digit'
        }),
        concepto: concepto,
        monto: monto,
        distribucion: calcularDistribucion(monto)
    };
    
    entradas.push(entrada);
    
    // Calcular total general de todas las entradas
    const totalGeneral = entradas.reduce((sum, e) => sum + e.monto, 0);
    const montosGenerales = calcularDistribucion(totalGeneral);
    
    // Actualizar UI
    elementos.modoActualEl.textContent = 'Múltiples';
    elementos.montoActualEl.textContent = formatMoneda(totalGeneral);
    elementos.conceptoActualEl.textContent = concepto;
    elementos.conceptoActualItem.style.display = 'flex';
    elementos.incrementoContainer.style.display = 'none';
    
    elementos.totalIngresosEl.textContent = formatMoneda(totalGeneral) + ' (Total General)';
    elementos.totalDistribuidoEl.textContent = formatMoneda(totalGeneral);
    
    generarTarjetasJarrones(montosGenerales);
    crearGrafico(montosGenerales, totalGeneral);
    
    // Actualizar lista de entradas
    actualizarListaEntradas();
    
    // Guardar datos
    guardarDatos();
}

// Calcular distribución básica
function calcularDistribucion(monto) {
    const montos = {};
    for (const [key, porcentaje] of Object.entries(PORCENTAJES)) {
        montos[key] = (monto * porcentaje) / 100;
    }
    return montos;
}

// Mostrar incremento (modo acumular)
function mostrarIncremento(montoIncremento) {
    elementos.incrementoContainer.style.display = 'block';
    elementos.incrementoGrid.innerHTML = '';
    
    for (const [key, porcentaje] of Object.entries(PORCENTAJES)) {
        const incremento = (montoIncremento * porcentaje) / 100;
        const info = JARRONES_INFO[key];
        
        const item = document.createElement('div');
        item.className = 'incremento-item';
        item.innerHTML = `
            <div>
                <strong>${info.nombre}</strong>
                <div style="font-size: 0.9rem; color: #666;">+${porcentaje}%</div>
            </div>
            <div style="font-weight: 700; color: #06D6A0;">
                +${formatMoneda(incremento)}
            </div>
        `;
        
        elementos.incrementoGrid.appendChild(item);
    }
}

// Generar tarjetas de jarrones
function generarTarjetasJarrones(montos) {
    elementos.jarronesContainer.innerHTML = '';
    
    for (const [key, monto] of Object.entries(montos)) {
        const info = JARRONES_INFO[key];
        const porcentaje = PORCENTAJES[key];
        const color = COLORES[key];
        
        const jarronHTML = `
            <div class="jarron-card" style="border-color: ${color};">
                <div class="jarron-header">
                    <div class="jarron-title">
                        <i class="${info.icono}"></i>
                        <h3>${info.nombre}</h3>
                    </div>
                    <span class="jarron-percentage" style="background-color: ${color}20; color: ${color};">
                        ${porcentaje}%
                    </span>
                </div>
                <div class="jarron-amount" style="color: ${color};">
                    ${formatMoneda(monto)}
                </div>
                <p class="jarron-desc">${info.descripcion}</p>
                <div class="jarron-progress">
                    <div class="progress-bar">
                        <div class="progress-fill" style="width: ${porcentaje}%; background-color: ${color};"></div>
                    </div>
                </div>
            </div>
        `;
        
        elementos.jarronesContainer.innerHTML += jarronHTML;
    }
}

// Crear gráfico
function crearGrafico(montos, total) {
    const ctx = document.getElementById('distribucionChart').getContext('2d');
    
    if (chart) chart.destroy();
    
    const labels = Object.keys(montos).map(key => JARRONES_INFO[key].nombre);
    const data = Object.values(montos);
    const backgroundColors = Object.keys(montos).map(key => COLORES[key]);
    
    chart = new Chart(ctx, {
        type: 'pie',
        data: {
            labels: labels,
            datasets: [{
                data: data,
                backgroundColor: backgroundColors,
                borderWidth: 2,
                borderColor: '#fff'
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    position: 'right',
                    labels: {
                        padding: 20,
                        font: {
                            size: 14
                        }
                    }
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const value = context.raw;
                            const porcentaje = ((value / total) * 100).toFixed(1);
                            return `${context.label}: ${formatMoneda(value)} (${porcentaje}%)`;
                        }
                    }
                }
            }
        }
    });
}

// Actualizar lista de entradas
function actualizarListaEntradas() {
    elementos.entradasLista.innerHTML = '';
    
    if (entradas.length === 0) {
        elementos.entradasLista.innerHTML = '<p class="no-data">No hay entradas registradas</p>';
        return;
    }
    
    // Ordenar por fecha más reciente primero
    entradas.sort((a, b) => b.id - a.id);
    
    entradas.forEach((entrada, index) => {
        const item = document.createElement('div');
        item.className = 'entrada-item';
        item.innerHTML = `
            <div class="entrada-info">
                <h4>${entrada.concepto}</h4>
                <p>${entrada.fecha} • ${entrada.hora} • ${formatMoneda(entrada.monto)}</p>
            </div>
            <div class="entrada-actions">
                <button class="btn-small btn-view" onclick="verDetalleEntrada(${index})">
                    <i class="fas fa-eye"></i> Ver
                </button>
                <button class="btn-small btn-delete" onclick="eliminarEntrada(${index})">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        `;
        elementos.entradasLista.appendChild(item);
    });
}

// Ver detalle de entrada
function verDetalleEntrada(index) {
    const entrada = entradas[index];
    const montos = entrada.distribucion;
    
    elementos.modoActualEl.textContent = 'Entrada individual';
    elementos.montoActualEl.textContent = formatMoneda(entrada.monto);
    elementos.conceptoActualEl.textContent = entrada.concepto;
    elementos.conceptoActualItem.style.display = 'flex';
    elementos.incrementoContainer.style.display = 'none';
    
    elementos.totalIngresosEl.textContent = formatMoneda(entrada.monto);
    elementos.totalDistribuidoEl.textContent = formatMoneda(entrada.monto);
    
    generarTarjetasJarrones(montos);
    crearGrafico(montos, entrada.monto);
    
    // Cambiar a tab de resultados
    elementos.resultadosSection.style.display = 'block';
    elementos.resultadosSection.scrollIntoView({ behavior: 'smooth' });
}

// Eliminar entrada
function eliminarEntrada(index) {
    if (confirm('¿Eliminar esta entrada?')) {
        entradas.splice(index, 1);
        actualizarListaEntradas();
        guardarDatos();
        actualizarUI();
        alert('Entrada eliminada');
    }
}

// Actualizar UI general
function actualizarUI() {
    // Mostrar total acumulado si hay datos
    if (totalAcumulado > 0 || entradas.length > 0) {
        elementos.totalAcumuladoInfo.style.display = 'grid';
        elementos.totalAcumuladoText.textContent = formatMoneda(totalAcumulado);
        elementos.totalEntradasText.textContent = entradas.length;
    }
    
    // Actualizar tabs
    actualizarTabHistorial();
    actualizarTabResumen();
}

// Actualizar tab de historial
function actualizarTabHistorial() {
    elementos.historialLista.innerHTML = '';
    
    if (historial.length === 0) {
        elementos.historialLista.innerHTML = '<p class="no-data">No hay cálculos en el historial</p>';
        return;
    }
    
    historial.slice(0, 10).forEach((item, index) => {
        const div = document.createElement('div');
        div.className = 'history-item';
        div.innerHTML = `
            <div>
                <strong>${item.fecha}</strong><br>
                <small>Modo: ${item.modo} • Monto: ${formatMoneda(item.monto)}</small>
            </div>
            <button class="btn-small" onclick="recuperarDelHistorial(${index})">
                <i class="fas fa-redo"></i>
            </button>
        `;
        elementos.historialLista.appendChild(div);
    });
}

// Actualizar tab de resumen
function actualizarTabResumen() {
    elementos.resumenGeneral.innerHTML = '';
    
    const totalGeneral = totalAcumulado > 0 ? totalAcumulado : 
                        entradas.reduce((sum, e) => sum + e.monto, 0);
    
    if (totalGeneral === 0) {
        elementos.resumenGeneral.innerHTML = '<p class="no-data">No hay datos para mostrar</p>';
        return;
    }
    
    const montosGenerales = calcularDistribucion(totalGeneral);
    
    for (const [key, monto] of Object.entries(montosGenerales)) {
        const info = JARRONES_INFO[key];
        const color = COLORES[key];
        const porcentaje = PORCENTAJES[key];
        
        const item = document.createElement('div');
        item.className = 'resumen-item';
        item.style.borderTopColor = color;
        item.innerHTML = `
            <h4>${info.nombre}</h4>
            <div class="amount">${formatMoneda(monto)}</div>
            <div class="percentage">${porcentaje}% del total</div>
            <p style="font-size: 0.9rem; color: #666; margin-top: 10px;">
                ${info.descripcion}
            </p>
        `;
        elementos.resumenGeneral.appendChild(item);
    }
}

// Guardar en historial
function guardarEnHistorial(modo, monto, distribucion) {
    const registro = {
        id: Date.now(),
        fecha: new Date().toLocaleString('es-ES'),
        modo: modo,
        monto: monto,
        distribucion: distribucion
    };
    
    historial.unshift(registro);
    if (historial.length > 20) historial.pop();
    
    guardarDatos();
}

// Recuperar del historial
function recuperarDelHistorial(index) {
    const item = historial[index];
    elementos.ingreso.value = item.monto;
    seleccionarModo(item.modo);
    ejecutarCalculo();
}

// Cambiar tab
function cambiarTab(tabId) {
    // Actualizar botones
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.getAttribute('data-tab') === tabId) {
            btn.classList.add('active');
        }
    });
    
    // Actualizar contenido
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.remove('active');
        if (content.id === `${tabId}-tab`) {
            content.classList.add('active');
        }
    });
}

// Mostrar totales
function mostrarTotales() {
    cambiarTab('resumen');
    elementos.resultadosSection.style.display = 'block';
    elementos.resultadosSection.scrollIntoView({ behavior: 'smooth' });
}

// Limpiar entradas
function limpiarEntradas() {
    if (confirm('¿Eliminar todas las entradas registradas?')) {
        entradas = [];
        actualizarListaEntradas();
        guardarDatos();
        actualizarUI();
        alert('Todas las entradas han sido eliminadas');
    }
}

// Exportar entradas
function exportarEntradas() {
    if (entradas.length === 0) {
        alert('No hay entradas para exportar');
        return;
    }
    
    let csv = 'Fecha,Hora,Concepto,Monto,Necesidades,Libertad,Educación,Diversión,Donaciones,Gastos Futuros\n';
    
    entradas.forEach(entrada => {
        const fila = [
            entrada.fecha,
            entrada.hora,
            `"${entrada.concepto}"`,
            entrada.monto,
            ...Object.values(entrada.distribucion)
        ].join(',');
        csv += fila + '\n';
    });
    
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `6jarrones_entradas_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    alert('Entradas exportadas como CSV');
}

// Limpiar formulario
function limpiarFormulario() {
    elementos.ingreso.value = '';
    elementos.concepto.value = '';
    elementos.resultadosSection.style.display = 'none';
    elementos.ingreso.focus();
}

// Exportar PDF
function exportarPDF() {
    alert('Para exportar como PDF, usa la función de imprimir de tu navegador y selecciona "Guardar como PDF"');
    window.print();
}

// Compartir app
function compartirApp() {
    if (navigator.share) {
        navigator.share({
            title: 'App 6 Jarrones',
            text: 'Controla tus finanzas con el método de los 6 jarrones',
            url: window.location.href
        });
    } else {
        navigator.clipboard.writeText(window.location.href)
            .then(() => alert('Enlace copiado al portapapeles'))
            .catch(() => prompt('Copia este enlace:', window.location.href));
    }
}

// Resetear app
function resetearApp() {
    if (confirm('¿Restablecer toda la aplicación? Se perderán todos los datos.')) {
        localStorage.clear();
        location.reload();
    }
}

// Formatear moneda
function formatMoneda(monto) {
    return new Intl.NumberFormat('es-ES', {
        style: 'currency',
        currency: 'USD',
        minimumFractionDigits: 2
    }).format(monto);
}