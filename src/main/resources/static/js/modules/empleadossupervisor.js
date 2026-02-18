// ===============================================
//  MÓDULO: EMPLEADOS DEL SUPERVISOR CON FILTROS
// ===============================================
const EmpleadosSupervisorModule = {
    inicializado: false,
    idSupervisor: null,
    empleadosOriginales: [], // Guardar datos originales
    filtros: {
        busqueda: '',
        estado: 'todos'
    },

    async init() {
        if (this.inicializado) {
            console.warn('⚠️ Módulo EmpleadosSupervisor ya está inicializado');
            return;
        }

        console.log('🚀 Inicializando módulo EmpleadosSupervisor...');

        // ============================
        // 1. OBTENER ID DEL SUPERVISOR
        // ============================
        this.idSupervisor = window.ID_SUPERVISOR;

        if (!this.idSupervisor) {
            console.error("❌ No se encontró información del supervisor en window.ID_SUPERVISOR");
            const container = document.getElementById("empleadoContainer");
            if (container) container.textContent = "Supervisor no disponible";
            return;
        }

        console.log("✅ Supervisor logueado:", this.idSupervisor);

        // ============================
        // 2. INICIALIZAR FILTROS
        // ============================
        this.inicializarFiltros();

        // ============================
        // 3. CARGAR EMPLEADOS DE LA ZONA
        // ============================
        await this.cargarEmpleados();
        this.inicializado = true;
        console.log('✅ Módulo EmpleadosSupervisor inicializado correctamente');
    },

    inicializarFiltros() {
        // Filtro de búsqueda
        const inputBusqueda = document.getElementById('busquedaEmpleado');
        if (inputBusqueda) {
            inputBusqueda.addEventListener('input', (e) => {
                this.filtros.busqueda = e.target.value.toLowerCase();
                this.aplicarFiltros();
            });
        }

        // Filtro de estado
        const selectEstado = document.getElementById('filtroEstado');
        if (selectEstado) {
            selectEstado.addEventListener('change', (e) => {
                this.filtros.estado = e.target.value;
                this.aplicarFiltros();
            });
        }

        // Botón limpiar filtros
        const btnLimpiar = document.getElementById('limpiarFiltros');
        if (btnLimpiar) {
            btnLimpiar.addEventListener('click', () => {
                this.limpiarFiltros();
            });
        }
    },

    aplicarFiltros() {
        let empleadosFiltrados = [...this.empleadosOriginales];

        // Filtro de búsqueda (nombre, apellido, correo, teléfono, ID)
        if (this.filtros.busqueda) {
            empleadosFiltrados = empleadosFiltrados.filter(emp => {
                const nombre = `${emp.nombre} ${emp.apellido}`.toLowerCase();
                const correo = (emp.correo || '').toLowerCase();
                const telefono = (emp.telefono || '').toLowerCase();
                const idUsuarios = emp.idusuarios?.toString() || '';
                
                return nombre.includes(this.filtros.busqueda) ||
                       correo.includes(this.filtros.busqueda) ||
                       telefono.includes(this.filtros.busqueda) ||
                       idUsuarios.includes(this.filtros.busqueda);
            });
        }

        // Filtro de estado
        if (this.filtros.estado !== 'todos') {
            empleadosFiltrados = empleadosFiltrados.filter(emp => 
                emp.estado === this.filtros.estado
            );
        }

        this.renderEmpleados(empleadosFiltrados);
        this.actualizarContador(empleadosFiltrados.length);
    },

    limpiarFiltros() {
        // Resetear valores
        this.filtros.busqueda = '';
        this.filtros.estado = 'todos';

        // Limpiar inputs
        const inputBusqueda = document.getElementById('busquedaEmpleado');
        const selectEstado = document.getElementById('filtroEstado');
        
        if (inputBusqueda) inputBusqueda.value = '';
        if (selectEstado) selectEstado.value = 'todos';

        // Mostrar todos
        this.aplicarFiltros();
    },

    actualizarContador(cantidad) {
        const contador = document.getElementById('contadorEmpleados');
        if (contador) {
            const total = this.empleadosOriginales.length;
            contador.textContent = cantidad === total 
                ? `${total} empleado${total !== 1 ? 's' : ''}`
                : `${cantidad} de ${total} empleado${total !== 1 ? 's' : ''}`;
        }
    },

    async cargarEmpleados() {
        try {
            const response = await fetch(`/api/usuarios/zona/${this.idSupervisor}`);
            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

            const empleados = await response.json();
            console.log("👥 Empleados de la zona:", empleados);

            this.empleadosOriginales = empleados;
            this.aplicarFiltros();

        } catch (error) {
            console.error("❌ Error cargando empleados:", error);
            const container = document.getElementById("empleadoContainer");
            if (container) {
                container.innerHTML = `
                    <div class="no-empleados">
                        <i class="fas fa-exclamation-triangle"></i>
                        <h4>Error al cargar empleados</h4>
                        <p>Por favor, intenta recargar la página</p>
                    </div>
                `;
            }
        }
    },

    renderEmpleados(empleados) {
        const lista = document.getElementById('listaEmpleados');
        if (!lista) {
            console.error('❌ Contenedor de lista de empleados no encontrado');
            return;
        }

        if (!empleados || empleados.length === 0) {
            lista.innerHTML = `
                <li class="no-resultados">
                    <i class="fas fa-search"></i>
                    <p>No se encontraron empleados con los filtros seleccionados</p>
                </li>
            `;
            return;
        }

        lista.innerHTML = ''; // limpiar lista

        empleados.forEach(emp => {
            const li = document.createElement('li');
            li.className = 'empleado-item';

            const estadoClase = emp.estado === 'ACTIVO' ? 'activo' : 'inactivo';

            li.innerHTML = `
                <div class="empleado-header">
                    <i class="fas fa-user"></i>
                    <span class="empleado-nombre">${this.escapeHtml(emp.nombre)} ${this.escapeHtml(emp.apellido)}</span>
                </div>
                <div class="empleado-info">
                    <div class="info-item">
                        <i class="fas fa-id-card"></i>
                        <span>${this.escapeHtml(emp.idusuarios || 'Pendiente')}</span>
                    </div>
                    <div class="info-item">
                        <i class="fas fa-envelope"></i>
                        <span>${this.escapeHtml(emp.correo)}</span>
                    </div>
                    <div class="info-item">
                        <i class="fas fa-phone"></i>
                        <span>${this.escapeHtml(emp.telefono || 'Pendiente')}</span>
                    </div>
                </div>
                <span class="empleado-estado ${estadoClase}">
                    ${this.escapeHtml(emp.estado)}
                </span>
                <button class="btn-ver-detalle" data-empleado-id="${emp.idusuarios}" title="Ver detalles completos">
                    <i class="fas fa-eye"></i>
                </button>
            `;

            // Agregar evento al botón de ver detalle
            const btnDetalle = li.querySelector('.btn-ver-detalle');
            btnDetalle.addEventListener('click', (e) => {
                e.stopPropagation();
                this.mostrarDetalleEmpleado(emp);
            });

            lista.appendChild(li);
        });

        console.log(`✅ Se renderizaron ${empleados.length} empleados`);
    },

    mostrarDetalleEmpleado(emp) {
        console.log('🔍 Mostrando detalle de empleado:', emp);
        
        // Crear modal si no existe
        let modal = document.getElementById('modalDetalleEmpleado');
        if (!modal) {
            console.log('📦 Creando modal por primera vez...');
            modal = this.crearModalDetalle();
            document.body.appendChild(modal);
        }

        console.log('✅ Modal encontrado/creado:', modal);

        // Actualizar contenido del modal
        const estadoClase = emp.estado === 'ACTIVO' ? 'activo' : 'inactivo';
        const estadoIcono = emp.estado === 'ACTIVO' ? 'check-circle' : 'times-circle';

        const contenido = `
            <div class="modal-detalle-header">
                <div class="avatar-grande">
                    <i class="fas fa-user"></i>
                </div>
                <div class="info-header">
                    <h2>${this.escapeHtml(emp.nombre)} ${this.escapeHtml(emp.apellido)}</h2>
                    <span class="badge-estado ${estadoClase}">
                        <i class="fas fa-${estadoIcono}"></i>
                        ${this.escapeHtml(emp.estado)}
                    </span>
                </div>
            </div>

            <div class="modal-detalle-body">
                <div class="detalle-seccion">
                    <h3><i class="fas fa-id-badge"></i> Información Personal</h3>
                    <div class="detalle-grid">
                        <div class="detalle-item">
                            <label><i class="fas fa-hashtag"></i>Cedula</label>
                            <span>${this.escapeHtml(emp.idusuarios || 'N/A')}</span>
                        </div>
                        
                        <div class="detalle-item">
                            <label><i class="fas fa-birthday-cake"></i> Fecha de Nacimiento</label>
                            <span>${this.formatearFecha(emp.fecha_nacimiento)}</span>
                        </div>
						<div class="detalle-item">
     					<label><i class="fas fa-dollar-sign"></i> Salario</label>
                       <span>${this.formatearSalario(emp.salario)}</span>
                   </div>
                    </div>
                </div>

                <div class="detalle-seccion">
                    <h3><i class="fas fa-address-book"></i> Información de Contacto</h3>
                    <div class="detalle-grid">
                        <div class="detalle-item">
                            <label><i class="fas fa-envelope"></i> Correo Electrónico</label>
                            <span>${this.escapeHtml(emp.correo || 'N/A')}</span>
                        </div>
                        <div class="detalle-item">
                            <label><i class="fas fa-phone"></i> Teléfono</label>
                            <span>${this.escapeHtml(emp.telefono || 'Pendiente')}</span>
                        </div>
                        <div class="detalle-item full-width">
                            <label><i class="fas fa-map-marker-alt"></i> Dirección</label>
                            <span>${this.escapeHtml(emp.direccion || 'Pendiente')}</span>
                        </div>
                    </div>
                </div>

                <div class="detalle-seccion">
                    <h3><i class="fas fa-briefcase"></i> Información Laboral</h3>
                    <div class="detalle-grid">
                        <div class="detalle-item">
                            <label><i class="fas fa-user-tag"></i> Rol</label>
                            <span>${this.escapeHtml(emp.rol?.tipo_rol || emp.tipo_rol || 'N/A')}</span>
                        </div>
                        <div class="detalle-item">
                            <label><i class="fas fa-map-marked-alt"></i> Zona</label>
                            <span>${this.escapeHtml(emp.sucursal?.nombreSucursal || emp.nombreSucursal || 'N/A')}</span>
                        </div>
                        <div class="detalle-item">
                            <label><i class="fas fa-calendar-check"></i> Fecha de Registro</label>
                            <span>${this.formatearFecha(emp.fechaRegistro)}</span>
                        </div>
                        <div class="detalle-item">
                            <label><i class="fas fa-toggle-on"></i> Estado</label>
                            <span class="badge-mini ${estadoClase}">${this.escapeHtml(emp.estado)}</span>
                        </div>
                    </div>
                </div>
            </div>
        `;

        modal.querySelector('.modal-detalle-contenido').innerHTML = contenido;
        modal.classList.add('show');
        document.body.style.overflow = 'hidden';
        
        console.log('✅ Modal mostrado con clase "show"');
    },

    crearModalDetalle() {
        const modal = document.createElement('div');
        modal.id = 'modalDetalleEmpleado';
        modal.className = 'modal-detalle';
        modal.innerHTML = `
            <div class="modal-detalle-overlay"></div>
            <div class="modal-detalle-container">
                <button class="modal-detalle-close">
                    <i class="fas fa-times"></i>
                </button>
                <div class="modal-detalle-contenido">
                    <!-- Contenido se carga dinámicamente -->
                </div>
            </div>
        `;

        // Cerrar modal al hacer clic en overlay o botón cerrar
        const overlay = modal.querySelector('.modal-detalle-overlay');
        const btnCerrar = modal.querySelector('.modal-detalle-close');

        const cerrarModal = () => {
            modal.classList.remove('show');
            document.body.style.overflow = '';
        };

        overlay.addEventListener('click', cerrarModal);
        btnCerrar.addEventListener('click', cerrarModal);

        // Cerrar con tecla ESC
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && modal.classList.contains('show')) {
                cerrarModal();
            }
        });

        return modal;
    },

    formatearFecha(fecha) {
        if (!fecha) return 'N/A';
        try {
            const date = new Date(fecha);
            return date.toLocaleDateString('es-ES', { 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric' 
            });
        } catch (e) {
            return fecha;
        }
    },
	
	formatearSalario(salario) {
	        if (!salario || salario === 0) return 'Pendiente';
	        try {
	            // Formatear con separador de miles (punto) y decimales (coma)
	            return new Intl.NumberFormat('es-CO', {
	                style: 'currency',
	                currency: 'COP',
	                minimumFractionDigits: 0,
	                maximumFractionDigits: 0
	            }).format(salario);
	        } catch (e) {
	            return salario;
	        }
	    },

    // Escapar HTML para prevenir XSS
    escapeHtml(text) {
        const map = {
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#039;'
        };
        return String(text).replace(/[&<>"']/g, m => map[m]);
    },

    async recargar() {
        if (!this.inicializado) {
            console.warn('⚠️ Módulo no está inicializado');
            return;
        }
        console.log('🔄 Recargando empleados...');
        await this.cargarEmpleados();
    }
};

// Exportar globalmente
window.EmpleadosSupervisorModule = EmpleadosSupervisorModule;

// Auto-inicializar cuando el DOM esté listo
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        EmpleadosSupervisorModule.init();
    });
} else {
    EmpleadosSupervisorModule.init();
}