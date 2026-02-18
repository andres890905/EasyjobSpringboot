const VacacionesSupervisorModule = {
    vacaciones: [],
    vacacionesFiltradas: [],
    supervisorId: null,

    init: function() {
        console.log("Inicializando módulo de Vacaciones Supervisor");
        this.supervisorId = this.getIdSupervisorActual();
        
        if (!this.supervisorId) {
            console.error("No se encontró el ID del supervisor");
            return;
        }

        console.log(`ID Supervisor obtenido: ${this.supervisorId}`);
        this.setupEventListeners();
        this.cargarVacaciones();
    },

    getIdSupervisorActual: function() {
        if (window.supervisorActual) {
            return window.supervisorActual;
        }

        const idSession = sessionStorage.getItem('idUsuario');
        if (idSession) {
            return parseInt(idSession);
        }

        const idLocal = localStorage.getItem('idUsuario');
        if (idLocal) {
            return parseInt(idLocal);
        }

        if (typeof window.ID_SUPERVISOR !== 'undefined') {
            return window.ID_SUPERVISOR;
        }

        if (document.body.dataset.userId) {
            return parseInt(document.body.dataset.userId);
        }

        console.warn('⚠️ No se encontró ID de supervisor. Usando valor por defecto: 1');
        return 1;
    },

    setupEventListeners: function() {
        const filtroEstado = document.getElementById('filtro-estado-vacaciones');
        if (filtroEstado) {
            filtroEstado.addEventListener('change', () => this.filtrarVacaciones());
        }

        const busqueda = document.getElementById('buscar-vacacion');
        if (busqueda) {
            busqueda.addEventListener('input', () => this.filtrarVacaciones());
        }

        const btnRefrescar = document.getElementById('btn-refrescar-vacaciones');
        if (btnRefrescar) {
            btnRefrescar.addEventListener('click', () => this.cargarVacaciones());
        }
    },

    cargarVacaciones: async function() {
        try {
            console.log(`Cargando vacaciones para supervisor: ${this.supervisorId}`);
            
            const response = await fetch(`http://localhost:9090/api/vacaciones/zona/${this.supervisorId}`);
            
            if (!response.ok) {
                throw new Error(`Error HTTP: ${response.status}`);
            }

            this.vacaciones = await response.json();
            this.vacacionesFiltradas = [...this.vacaciones];
            
            console.log(`Vacaciones cargadas: ${this.vacaciones.length}`);
            this.renderizarTabla();
            this.actualizarEstadisticas();
            
        } catch (error) {
            console.error("Error al cargar vacaciones:", error);
            this.mostrarMensaje("Error al cargar las vacaciones", "error");
        }
    },

    filtrarVacaciones: function() {
        const filtroEstado = document.getElementById('filtro-estado-vacaciones')?.value || 'todas';
        const busqueda = document.getElementById('buscar-vacacion')?.value.toLowerCase() || '';

        this.vacacionesFiltradas = this.vacaciones.filter(vacacion => {
            const coincideEstado = filtroEstado === 'todas' || vacacion.estado === filtroEstado;
            const coincideNombre = vacacion.nombreEmpleado.toLowerCase().includes(busqueda);
            
            return coincideEstado && coincideNombre;
        });

        this.renderizarTabla();
    },

    renderizarTabla: function() {
        const tbody = document.getElementById('tabla-vacaciones-body');
        if (!tbody) return;

        if (this.vacacionesFiltradas.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="7" style="text-align: center; padding: 20px;">
                        <i class="fas fa-inbox" style="font-size: 48px; color: #ccc;"></i>
                        <p>No hay solicitudes de vacaciones</p>
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = this.vacacionesFiltradas.map(vacacion => `
            <tr>
                <td>${vacacion.nombreEmpleado}</td>
                <td>${this.formatearFecha(vacacion.fechaInicio)}</td>
                <td>${this.formatearFecha(vacacion.fechaFin)}</td>
                <td>${this.calcularDias(vacacion.fechaInicio, vacacion.fechaFin)}</td>
                <td>${this.formatearFecha(vacacion.fechaSolicitud)}</td>
                <td>
                    <span class="estado-badge-vac estado-vac-${vacacion.estado.toLowerCase()}">
                        ${vacacion.estado}
                    </span>
                </td>
                <td class="acciones-cell-vac">
                    ${this.generarBotonesAccion(vacacion)}
                </td>
            </tr>
        `).join('');

        this.setupBotonesAccion();
    },

    generarBotonesAccion: function(vacacion) {
        // Siempre mostrar todos los botones de estado
        return `
            <div class="btn-group-vacaciones">
                <button class="btn-accion-vac btn-aprobar-vac" data-id="${vacacion.idVacacion}" title="Aprobar">
                    <i class="fas fa-check"></i>
                </button>
                <button class="btn-accion-vac btn-rechazar-vac" data-id="${vacacion.idVacacion}" title="Rechazar">
                    <i class="fas fa-times"></i>
                </button>
                <button class="btn-accion-vac btn-pendiente-vac" data-id="${vacacion.idVacacion}" title="Marcar como Pendiente">
                    <i class="fas fa-clock"></i>
                </button>
                <button class="btn-accion-vac btn-ver-vac" data-id="${vacacion.idVacacion}" title="Ver detalles">
                    <i class="fas fa-eye"></i>
                </button>
            </div>
        `;
    },

    setupBotonesAccion: function() {
        // Botones de aprobar
        document.querySelectorAll('.btn-aprobar-vac').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const id = e.currentTarget.dataset.id;
                this.cambiarEstado(id, 'Aprobado');
            });
        });

        // Botones de rechazar
        document.querySelectorAll('.btn-rechazar-vac').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const id = e.currentTarget.dataset.id;
                this.cambiarEstado(id, 'Rechazado');
            });
        });

        // Botones de pendiente
        document.querySelectorAll('.btn-pendiente-vac').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const id = e.currentTarget.dataset.id;
                this.cambiarEstado(id, 'Pendiente');
            });
        });

        // Botones de ver detalles
        document.querySelectorAll('.btn-ver-vac').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const id = e.currentTarget.dataset.id;
                this.verDetalles(id);
            });
        });
    },

    cambiarEstado: async function(idVacacion, nuevoEstado) {
        const acciones = {
            'Aprobado': 'aprobar',
            'Rechazado': 'rechazar',
            'Pendiente': 'marcar como pendiente'
        };
        
        const accion = acciones[nuevoEstado];
        
        if (!confirm(`¿Está seguro de ${accion} esta solicitud de vacaciones?`)) {
            return;
        }

        try {
            const response = await fetch(
                `http://localhost:9090/api/vacaciones/${idVacacion}/estado?estado=${nuevoEstado}`,
                { 
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json'
                    }
                }
            );

            if (!response.ok) {
                throw new Error(`Error HTTP: ${response.status}`);
            }

            const resultado = await response.json();
            console.log('Estado actualizado:', resultado);

            this.mostrarMensaje(`Solicitud ${accion} correctamente`, "success");
            
            // Recargar las vacaciones después de cambiar el estado
            await this.cargarVacaciones();
            
        } catch (error) {
            console.error(`Error al ${accion} vacación:`, error);
            this.mostrarMensaje(`Error al ${accion} la solicitud`, "error");
        }
    },

    verDetalles: function(idVacacion) {
        const vacacion = this.vacaciones.find(v => v.idVacacion == idVacacion);
        if (!vacacion) return;

        const dias = this.calcularDias(vacacion.fechaInicio, vacacion.fechaFin);
        
        const contenido = `
            <div class="detalle-vacacion-modal">
                <h3>Detalles de la Solicitud de Vacaciones</h3>
                <div class="info-grid-vacaciones">
                    <div class="info-item-vac">
                        <label>Empleado:</label>
                        <span>${vacacion.nombreEmpleado}</span>
                    </div>
                    <div class="info-item-vac">
                        <label>Fecha de inicio:</label>
                        <span>${this.formatearFecha(vacacion.fechaInicio)}</span>
                    </div>
                    <div class="info-item-vac">
                        <label>Fecha de fin:</label>
                        <span>${this.formatearFecha(vacacion.fechaFin)}</span>
                    </div>
                    <div class="info-item-vac">
                        <label>Días solicitados:</label>
                        <span>${dias} días</span>
                    </div>
                    <div class="info-item-vac">
                        <label>Fecha de solicitud:</label>
                        <span>${this.formatearFecha(vacacion.fechaSolicitud)}</span>
                    </div>
                    <div class="info-item-vac">
                        <label>Estado:</label>
                        <span class="estado-badge-vac estado-vac-${vacacion.estado.toLowerCase()}">
                            ${vacacion.estado}
                        </span>
                    </div>
                    ${vacacion.comentarios ? `
                    <div class="info-item-vac full-width-vac">
                        <label>Comentarios:</label>
                        <p>${vacacion.comentarios}</p>
                    </div>
                    ` : ''}
                </div>
                <div class="acciones-modal-vac">
                    <button class="btn-modal-vac btn-modal-aprobar" data-id="${vacacion.idVacacion}">
                        <i class="fas fa-check"></i> Aprobar
                    </button>
                    <button class="btn-modal-vac btn-modal-rechazar" data-id="${vacacion.idVacacion}">
                        <i class="fas fa-times"></i> Rechazar
                    </button>
                    <button class="btn-modal-vac btn-modal-pendiente" data-id="${vacacion.idVacacion}">
                        <i class="fas fa-clock"></i> Pendiente
                    </button>
                    <button class="btn-modal-vac btn-modal-cerrar">
                        <i class="fas fa-times"></i> Cerrar
                    </button>
                </div>
            </div>
        `;

        this.mostrarModal(contenido);
        
        // Event listeners para botones del modal
        document.querySelector('.btn-modal-aprobar')?.addEventListener('click', () => {
            this.cambiarEstado(vacacion.idVacacion, 'Aprobado');
            this.cerrarModal();
        });
        
        document.querySelector('.btn-modal-rechazar')?.addEventListener('click', () => {
            this.cambiarEstado(vacacion.idVacacion, 'Rechazado');
            this.cerrarModal();
        });
        
        document.querySelector('.btn-modal-pendiente')?.addEventListener('click', () => {
            this.cambiarEstado(vacacion.idVacacion, 'Pendiente');
            this.cerrarModal();
        });
        
        document.querySelector('.btn-modal-cerrar')?.addEventListener('click', () => {
            this.cerrarModal();
        });
    },

    calcularDias: function(fechaInicio, fechaFin) {
        const inicio = new Date(fechaInicio);
        const fin = new Date(fechaFin);
        const diffTime = Math.abs(fin - inicio);
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
        return diffDays;
    },

    actualizarEstadisticas: function() {
        const stats = {
            total: this.vacaciones.length,
            pendientes: this.vacaciones.filter(v => v.estado === 'Pendiente').length,
            aprobadas: this.vacaciones.filter(v => v.estado === 'Aprobado').length,
            rechazadas: this.vacaciones.filter(v => v.estado === 'Rechazado').length
        };

        const totalEl = document.getElementById('total-vacaciones');
        const pendientesEl = document.getElementById('pendientes-vacaciones');
        const aprobadasEl = document.getElementById('aprobadas-vacaciones');
        const rechazadasEl = document.getElementById('rechazadas-vacaciones');

        if (totalEl) totalEl.textContent = stats.total;
        if (pendientesEl) pendientesEl.textContent = stats.pendientes;
        if (aprobadasEl) aprobadasEl.textContent = stats.aprobadas;
        if (rechazadasEl) rechazadasEl.textContent = stats.rechazadas;
    },

    formatearFecha: function(fecha) {
        if (!fecha) return '-';
        const date = new Date(fecha);
        const opciones = { year: 'numeric', month: '2-digit', day: '2-digit' };
        return date.toLocaleDateString('es-ES', opciones);
    },

    mostrarModal: function(contenido) {
        let modal = document.getElementById('modal-detalle-vacaciones');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'modal-detalle-vacaciones';
            modal.className = 'modal-vacaciones-overlay';
            modal.innerHTML = `
                <div class="modal-vacaciones-content">
                    <span class="close-modal-vacaciones">&times;</span>
                    <div id="modal-body-detalle-vacaciones"></div>
                </div>
            `;
            document.body.appendChild(modal);

            modal.querySelector('.close-modal-vacaciones').addEventListener('click', () => {
                this.cerrarModal();
            });

            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    this.cerrarModal();
                }
            });
        }

        document.getElementById('modal-body-detalle-vacaciones').innerHTML = contenido;
        modal.style.display = 'flex';
    },

    cerrarModal: function() {
        const modal = document.getElementById('modal-detalle-vacaciones');
        if (modal) {
            modal.style.display = 'none';
        }
    },

    mostrarMensaje: function(mensaje, tipo) {
        const msgDiv = document.createElement('div');
        msgDiv.className = `mensaje-notificacion-vacaciones ${tipo}`;
        msgDiv.innerHTML = `
            <i class="fas fa-${tipo === 'success' ? 'check-circle' : 'exclamation-circle'}"></i>
            <span>${mensaje}</span>
        `;
        msgDiv.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 15px 20px;
            background: ${tipo === 'success' ? '#27ae60' : '#e74c3c'};
            color: white;
            border-radius: 5px;
            box-shadow: 0 4px 6px rgba(0,0,0,0.1);
            z-index: 10001;
            display: flex;
            align-items: center;
            gap: 10px;
            animation: slideInRight 0.3s ease-out;
        `;

        document.body.appendChild(msgDiv);

        setTimeout(() => {
            msgDiv.style.animation = 'slideOutRight 0.3s ease-out';
            setTimeout(() => msgDiv.remove(), 300);
        }, 3000);
    }
};

// Inicializar cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', () => {
    VacacionesSupervisorModule.init();
});