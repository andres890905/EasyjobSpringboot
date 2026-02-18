const IncapacidadSupervisorModule = {
    inicializado: false,
    filtroActual: 'TODAS', // TODAS, PENDIENTE, APROBADA, RECHAZADA

    init() {
        if (this.inicializado) {
            console.log('⚠️ IncapacidadSupervisorModule ya estaba inicializado');
            return;
        }
        
        console.log('🚀 Inicializando IncapacidadSupervisorModule...');
        this.setupEventListeners();
        this.loadIncapacidades();
        this.inicializado = true;
        console.log('✅ IncapacidadSupervisorModule inicializado correctamente');
    },

    setupEventListeners() {
        // Event delegation para los botones de acción
        document.addEventListener('click', (e) => {
            // Buscar el botón más cercano
            const button = e.target.closest('button');
            if (!button) return;

            // Filtros
            if (button.classList.contains('btn-filtro-incapacidades')) {
                const filtro = button.dataset.filtro;
                this.aplicarFiltro(filtro);
                return;
            }

            // Botón de actualizar
            if (button.classList.contains('btn-actualizar-incapacidades')) {
                this.loadIncapacidades();
                return;
            }

            // Botón aprobar
            if (button.classList.contains('btn-aprobar')) {
                e.stopPropagation();
                const id = button.dataset.id;
                this.aprobarIncapacidad(id);
                return;
            }

            // Botón rechazar
            if (button.classList.contains('btn-rechazar')) {
                e.stopPropagation();
                const id = button.dataset.id;
                this.mostrarModalRechazo(id);
                return;
            }

            // Botón pendiente
            if (button.classList.contains('btn-pendiente')) {
                e.stopPropagation();
                const id = button.dataset.id;
                this.marcarPendiente(id);
                return;
            }

            // Botón ver detalles
            if (button.classList.contains('btn-ver-detalles')) {
                e.stopPropagation();
                const id = button.dataset.id;
                this.mostrarDetalles(id);
                return;
            }

            // Botón ver archivo (⭐ IMPORTANTE: No cerrar modal)
            if (button.classList.contains('btn-ver-archivo')) {
                e.preventDefault();
                e.stopPropagation();
                const archivo = button.dataset.archivo;
                this.descargarArchivo(archivo);
                return;
            }

            // Botón confirmar rechazo
            if (button.classList.contains('btn-confirmar-rechazo')) {
                e.stopPropagation();
                this.confirmarRechazo();
                return;
            }
        });
    },

    aplicarFiltro(filtro) {
        this.filtroActual = filtro;
        
        // Actualizar botones activos
        document.querySelectorAll('.btn-filtro-incapacidades').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelector(`[data-filtro="${filtro}"]`)?.classList.add('active');
        
        this.loadIncapacidades();
    },

    async loadIncapacidades() {
        try {
            const idSupervisor = this.getIdSupervisorActual();
            console.log('📋 Cargando incapacidades para supervisor:', idSupervisor);
            
            const response = await fetch(`/api/incapacidades/zona/${idSupervisor}`);
            
            if (!response.ok) {
                throw new Error('Error al cargar incapacidades');
            }
            
            let incapacidades = await response.json();
            console.log('✅ Incapacidades cargadas:', incapacidades);
            
            // Aplicar filtro
            if (this.filtroActual !== 'TODAS') {
                incapacidades = incapacidades.filter(inc => inc.estado === this.filtroActual);
            }
            
            this.renderIncapacidades(incapacidades);
        } catch (error) {
            console.error('❌ Error cargando incapacidades:', error);
            this.showNotification('Error al cargar las incapacidades', 'error');
        }
    },

    getIdSupervisorActual() {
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

    renderIncapacidades(incapacidades) {
        const container = document.getElementById('incapacidades-container');
        
        if (!container) {
            console.error('❌ No se encontró el contenedor #incapacidades-container');
            return;
        }
        
        if (!incapacidades || incapacidades.length === 0) {
            container.innerHTML = `
                <div class="alert alert-info">
                    <i class="fas fa-info-circle"></i> No hay incapacidades ${this.filtroActual === 'TODAS' ? '' : this.filtroActual.toLowerCase() + 's'} en tu zona
                </div>
            `;
            return;
        }

        const html = `
            <div class="table-responsive">
                <table class="table table-hover">
                    <thead>
                        <tr>
                            <th>Empleado</th>
                            <th>EPS</th>
                            <th>Motivo</th>
                            <th>Fecha Inicio</th>
                            <th>Fecha Fin</th>
                            <th>Días</th>
                            <th>Estado</th>
                            <th>Archivo</th>
                            <th>Acciones</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${incapacidades.map(inc => this.renderIncapacidadRow(inc)).join('')}
                    </tbody>
                </table>
            </div>
        `;
        
        container.innerHTML = html;
    },

    renderIncapacidadRow(inc) {
        const dias = this.calcularDias(inc.fechaInicio, inc.fechaFin);
        const estadoBadge = this.getEstadoBadge(inc.estado);
        
        return `
            <tr>
                <td>
                    <strong>${inc.nombreEmpleado || 'N/A'}</strong>
                    <br>
                    <small class="text-muted">ID: ${inc.idusuarios}</small>
                </td>
                <td>${inc.nombreEps || 'N/A'}</td>
                <td>
                    <div style="max-width: 200px; overflow: hidden; text-overflow: ellipsis;">
                        ${inc.motivo || 'N/A'}
                    </div>
                </td>
                <td>${this.formatDate(inc.fechaInicio)}</td>
                <td>${this.formatDate(inc.fechaFin)}</td>
                <td><strong>${dias}</strong></td>
                <td>${estadoBadge}</td>
                <td class="text-center">
                    ${inc.archivoSoporte 
                        ? `<button class="btn btn-sm btn-info btn-ver-archivo" 
                                   data-archivo="${inc.archivoSoporte}"
                                   title="Descargar archivo">
                               <i class="fas fa-file-download"></i>
                           </button>`
                        : '<span class="text-muted">-</span>'
                    }
                </td>
                <td>
                    ${this.renderAcciones(inc)}
                </td>
            </tr>
        `;
    },

    renderAcciones(inc) {
        const btnDetalles = `
            <button class="btn btn-sm btn-outline-primary btn-ver-detalles me-1" 
                    data-id="${inc.idIncapacidad}" 
                    title="Ver detalles">
                <i class="fas fa-eye"></i>
            </button>
        `;

        if (inc.estado === 'PENDIENTE') {
            return `
                <div class="btn-group" role="group">
                    ${btnDetalles}
                    <button class="btn btn-sm btn-success btn-aprobar" 
                            data-id="${inc.idIncapacidad}" 
                            title="Aprobar">
                        <i class="fas fa-check"></i>
                    </button>
                    <button class="btn btn-sm btn-danger btn-rechazar" 
                            data-id="${inc.idIncapacidad}" 
                            title="Rechazar">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
            `;
        } else if (inc.estado === 'APROBADA') {
            return `
                <div class="btn-group" role="group">
                    ${btnDetalles}
                    <button class="btn btn-sm btn-warning btn-pendiente" 
                            data-id="${inc.idIncapacidad}" 
                            title="Marcar como pendiente">
                        <i class="fas fa-clock"></i>
                    </button>
                    <button class="btn btn-sm btn-danger btn-rechazar" 
                            data-id="${inc.idIncapacidad}" 
                            title="Rechazar">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
            `;
        } else if (inc.estado === 'RECHAZADA') {
            return `
                <div class="btn-group" role="group">
                    ${btnDetalles}
                    <button class="btn btn-sm btn-success btn-aprobar" 
                            data-id="${inc.idIncapacidad}" 
                            title="Aprobar">
                        <i class="fas fa-check"></i>
                    </button>
                    <button class="btn btn-sm btn-warning btn-pendiente" 
                            data-id="${inc.idIncapacidad}" 
                            title="Marcar como pendiente">
                        <i class="fas fa-clock"></i>
                    </button>
                </div>
            `;
        }
        
        return btnDetalles;
    },

    getEstadoBadge(estado) {
        const badges = {
            'PENDIENTE': '<span class="badge bg-warning text-dark"><i class="fas fa-clock me-1"></i>Pendiente</span>',
            'APROBADA': '<span class="badge bg-success"><i class="fas fa-check me-1"></i>Aprobada</span>',
            'RECHAZADA': '<span class="badge bg-danger"><i class="fas fa-times me-1"></i>Rechazada</span>'
        };
        return badges[estado] || `<span class="badge bg-secondary">${estado}</span>`;
    },

    calcularDias(fechaInicio, fechaFin) {
        if (!fechaInicio || !fechaFin) return 'N/A';
        
        const inicio = new Date(fechaInicio);
        const fin = new Date(fechaFin);
        const diffTime = Math.abs(fin - inicio);
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
        
        return diffDays;
    },

    formatDate(dateString) {
        if (!dateString) return 'N/A';
        
        const date = new Date(dateString);
        return date.toLocaleDateString('es-CO', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
        });
    },

    async aprobarIncapacidad(id) {
        if (!confirm('¿Está seguro de aprobar esta incapacidad?')) {
            return;
        }

        try {
            console.log('✅ Aprobando incapacidad:', id);
            
            const response = await fetch(`/api/incapacidades/${id}/aprobar`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                }
            });

            if (!response.ok) {
                throw new Error('Error al aprobar la incapacidad');
            }

            const resultado = await response.json();
            console.log('✅ Respuesta del servidor:', resultado);

            this.showNotification('Incapacidad aprobada exitosamente', 'success');
            this.loadIncapacidades();
        } catch (error) {
            console.error('❌ Error:', error);
            this.showNotification('Error al aprobar la incapacidad', 'error');
        }
    },

    async marcarPendiente(id) {
        if (!confirm('¿Está seguro de marcar esta incapacidad como pendiente?')) {
            return;
        }

        try {
            console.log('⏰ Marcando como pendiente:', id);
            
            const response = await fetch(`/api/incapacidades/${id}/pendiente`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                }
            });

            if (!response.ok) {
                throw new Error('Error al marcar la incapacidad como pendiente');
            }

            const resultado = await response.json();
            console.log('✅ Respuesta del servidor:', resultado);

            this.showNotification('Incapacidad marcada como pendiente', 'success');
            this.loadIncapacidades();
        } catch (error) {
            console.error('❌ Error:', error);
            this.showNotification('Error al actualizar la incapacidad', 'error');
        }
    },

    mostrarModalRechazo(id) {
        const modalHtml = `
            <div class="modal fade" id="modalRechazo" tabindex="-1" aria-labelledby="modalRechazoLabel">
                <div class="modal-dialog">
                    <div class="modal-content">
                        <div class="modal-header bg-danger text-white">
                            <h5 class="modal-title" id="modalRechazoLabel">
                                <i class="fas fa-times-circle me-2"></i>
                                Rechazar Incapacidad
                            </h5>
                            <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Cerrar"></button>
                        </div>
                        <div class="modal-body">
                            <div class="alert alert-warning">
                                <i class="fas fa-exclamation-triangle me-2"></i>
                                Por favor, especifique el motivo del rechazo. Este será visible para el empleado.
                            </div>
                            <div class="mb-3">
                                <label for="motivoRechazo" class="form-label">
                                    Motivo del rechazo <span class="text-danger">*</span>
                                </label>
                                <textarea class="form-control" 
                                          id="motivoRechazo" 
                                          rows="4" 
                                          placeholder="Ej: Documentación incompleta, fechas incorrectas, etc."
                                          required></textarea>
                            </div>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">
                                <i class="fas fa-arrow-left me-2"></i>Cancelar
                            </button>
                            <button type="button" class="btn btn-danger btn-confirmar-rechazo" 
                                    data-id="${id}">
                                <i class="fas fa-times me-2"></i>Rechazar Incapacidad
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;

        // Remover modal anterior si existe
        const modalExistente = document.getElementById('modalRechazo');
        if (modalExistente) {
            const instanceExistente = bootstrap.Modal.getInstance(modalExistente);
            if (instanceExistente) {
                instanceExistente.dispose();
            }
            modalExistente.remove();
        }

        // Agregar nuevo modal
        document.body.insertAdjacentHTML('beforeend', modalHtml);

        // Mostrar modal
        const modalElement = document.getElementById('modalRechazo');
        const modal = new bootstrap.Modal(modalElement);
        
        // Limpiar al cerrar
        modalElement.addEventListener('hidden.bs.modal', function () {
            this.remove();
        }, { once: true });

        modal.show();
    },

    async confirmarRechazo() {
        const id = document.querySelector('.btn-confirmar-rechazo').dataset.id;
        const motivo = document.getElementById('motivoRechazo').value.trim();

        if (!motivo) {
            this.showNotification('Debe ingresar un motivo de rechazo', 'warning');
            return;
        }

        try {
            console.log('❌ Rechazando incapacidad:', id);
            console.log('📝 Motivo:', motivo);
            
            const response = await fetch(`/api/incapacidades/${id}/rechazar`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ motivo: motivo })
            });

            if (!response.ok) {
                throw new Error('Error al rechazar la incapacidad');
            }

            const resultado = await response.json();
            console.log('✅ Respuesta del servidor:', resultado);

            const modalElement = document.getElementById('modalRechazo');
            const modal = bootstrap.Modal.getInstance(modalElement);
            if (modal) {
                modal.hide();
            }

            this.showNotification('Incapacidad rechazada exitosamente', 'success');
            this.loadIncapacidades();
        } catch (error) {
            console.error('❌ Error:', error);
            this.showNotification('Error al rechazar la incapacidad', 'error');
        }
    },

    async mostrarDetalles(id) {
        try {
            console.log('🔍 Cargando detalles de incapacidad:', id);
            
            const response = await fetch(`/api/incapacidades/${id}`);
            
            if (!response.ok) {
                throw new Error('Error al cargar detalles');
            }
            
            const inc = await response.json();
            console.log('✅ Detalles cargados:', inc);
            
            const modalHtml = `
                <div class="modal fade" id="modalDetalles" tabindex="-1" aria-labelledby="modalDetallesLabel">
                    <div class="modal-dialog modal-lg">
                        <div class="modal-content">
                            <div class="modal-header">
                                <h5 class="modal-title" id="modalDetallesLabel">
                                    <i class="fas fa-info-circle me-2"></i>
                                    Detalles de la Incapacidad
                                </h5>
                                <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Cerrar"></button>
                            </div>
                            <div class="modal-body">
                                <div class="row">
                                    <div class="col-md-6 mb-3">
                                        <label class="text-muted">ID Incapacidad:</label>
                                        <p class="fw-bold">${inc.idIncapacidad || 'N/A'}</p>
                                    </div>
                                    <div class="col-md-6 mb-3">
                                        <label class="text-muted">Estado:</label>
                                        <p>${this.getEstadoBadge(inc.estado)}</p>
                                    </div>
                                    <div class="col-md-6 mb-3">
                                        <label class="text-muted">Empleado:</label>
                                        <p class="fw-bold">${inc.nombreEmpleado || 'N/A'}</p>
                                    </div>
                                    <div class="col-md-6 mb-3">
                                        <label class="text-muted">ID Usuario:</label>
                                        <p class="fw-bold">${inc.idusuarios}</p>
                                    </div>
                                    <div class="col-md-6 mb-3">
                                        <label class="text-muted">EPS:</label>
                                        <p class="fw-bold">${inc.nombreEps || 'N/A'}</p>
                                    </div>
                                    <div class="col-md-6 mb-3">
                                        <label class="text-muted">Días Totales:</label>
                                        <p class="fw-bold">${this.calcularDias(inc.fechaInicio, inc.fechaFin)} días</p>
                                    </div>
                                    <div class="col-md-6 mb-3">
                                        <label class="text-muted">Fecha Inicio:</label>
                                        <p class="fw-bold">${this.formatDate(inc.fechaInicio)}</p>
                                    </div>
                                    <div class="col-md-6 mb-3">
                                        <label class="text-muted">Fecha Fin:</label>
                                        <p class="fw-bold">${this.formatDate(inc.fechaFin)}</p>
                                    </div>
                                    <div class="col-12 mb-3">
                                        <label class="text-muted">Motivo:</label>
                                        <p class="border p-2 rounded bg-light">${inc.motivo || 'N/A'}</p>
                                    </div>
                                    ${inc.archivoSoporte ? `
                                        <div class="col-12 mb-3">
                                            <label class="text-muted">Archivo de Soporte:</label>
                                            <br>
                                            <button class="btn btn-info btn-ver-archivo" 
                                                    data-archivo="${inc.archivoSoporte}"
                                                    type="button">
                                                <i class="fas fa-file-download me-2"></i>
                                                Descargar ${inc.archivoSoporte}
                                            </button>
                                        </div>
                                    ` : ''}
                                </div>
                            </div>
                            <div class="modal-footer">
                                <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">
                                    <i class="fas fa-times me-2"></i>Cerrar
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            `;
            
            // Remover modal anterior si existe
            const modalExistente = document.getElementById('modalDetalles');
            if (modalExistente) {
                const instanceExistente = bootstrap.Modal.getInstance(modalExistente);
                if (instanceExistente) {
                    instanceExistente.dispose();
                }
                modalExistente.remove();
            }
            
            // Agregar nuevo modal
            document.body.insertAdjacentHTML('beforeend', modalHtml);
            
            // Mostrar modal
            const modalElement = document.getElementById('modalDetalles');
            const modal = new bootstrap.Modal(modalElement);
            
            // Limpiar al cerrar
            modalElement.addEventListener('hidden.bs.modal', function () {
                this.remove();
            }, { once: true });
            
            modal.show();
            
        } catch (error) {
            console.error('❌ Error:', error);
            this.showNotification('Error al cargar los detalles', 'error');
        }
    },

    async descargarArchivo(nombreArchivo) {
        try {
            console.log('📥 Descargando archivo:', nombreArchivo);
            
            // Abrir en nueva pestaña sin cerrar el modal
            const url = `/api/incapacidades/archivo/${nombreArchivo}`;
            window.open(url, '_blank', 'noopener,noreferrer');
            
            // Mostrar notificación de descarga iniciada
            this.showNotification('Descarga iniciada', 'info');
        } catch (error) {
            console.error('❌ Error:', error);
            this.showNotification('Error al descargar el archivo', 'error');
        }
    },

    showNotification(message, type = 'info') {
        if (window.Utils && window.Utils.mostrarAlerta) {
            const tipoBootstrap = {
                'success': 'success',
                'error': 'danger',
                'warning': 'warning',
                'info': 'info'
            };
            window.Utils.mostrarAlerta(message, tipoBootstrap[type] || 'info');
        } else {
            const icons = {
                success: '✓',
                error: '✗',
                warning: '⚠',
                info: 'ℹ'
            };
            alert(`${icons[type]} ${message}`);
        }
    }
};