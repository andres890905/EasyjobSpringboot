const DocumentosModule = {

    inicializado: false,
    documentos: [],
    documentosFiltrados: [],

    init() {
        if (this.inicializado) {
            console.log('⚠️ DocumentosModule ya estaba inicializado');
            return;
        }

        console.log('🚀 Inicializando DocumentosModule...');
        this.setupEventListeners();
        this.loadDocumentos();
        this.inicializado = true;
        console.log('✅ DocumentosModule inicializado correctamente');
    },

    setupEventListeners() {
        document.addEventListener('click', (e) => {

            const button = e.target.closest('button');
            if (!button) return;

            if (button.classList.contains('btn-actualizar-documentos')) {
                this.loadDocumentos();
                return;
            }

            if (button.classList.contains('btn-ver-documento')) {
                e.preventDefault();
                e.stopPropagation();

                const archivo = button.dataset.archivo;
                const nombreDoc = button.dataset.nombre;
                this.previsualizarDocumento(archivo, nombreDoc);
                return;
            }

            if (button.classList.contains('btn-descargar-documento')) {
                e.preventDefault();
                e.stopPropagation();

                const archivo = button.dataset.archivo;
                this.descargarDocumento(archivo);
                return;
            }

        });

        const searchInput = document.getElementById('buscar-documento');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                this.filtrarDocumentos(e.target.value);
            });
        }
    },

    async loadDocumentos() {
        try {
            console.log('📂 Cargando documentos...');

            const response = await fetch('/documentos/todos');

            if (!response.ok) {
                throw new Error('Error al cargar documentos');
            }

            this.documentos = await response.json();
            this.documentosFiltrados = [...this.documentos];
            console.log('✅ Documentos cargados:', this.documentos);

            this.renderDocumentos(this.documentosFiltrados);

        } catch (error) {
            console.error('❌ Error:', error);
            this.showNotification('Error al cargar los documentos', 'error');
        }
    },

    filtrarDocumentos(searchTerm) {
        const busqueda = searchTerm.toLowerCase().trim();

        if (!busqueda) {
            this.documentosFiltrados = [...this.documentos];
        } else {
            this.documentosFiltrados = this.documentos.filter(doc => {
                const nombreCompleto = `${doc.usuario?.nombre || ''} ${doc.usuario?.apellido || ''}`.toLowerCase();
                const nombreDocumento = (doc.nombreDocumento || '').toLowerCase();
                const idEmpleado = (doc.usuario?.idusuarios || '').toString();

                return nombreCompleto.includes(busqueda) || 
                       nombreDocumento.includes(busqueda) ||
                       idEmpleado.includes(busqueda);
            });
        }

        this.renderDocumentos(this.documentosFiltrados);
        this.actualizarContador();
    },

    actualizarContador() {
        const contadorEl = document.getElementById('contador-documentos');
        if (contadorEl) {
            contadorEl.textContent = this.documentosFiltrados.length;
        }

        const totalEl = document.getElementById('total-documentos');
        if (totalEl) {
            totalEl.textContent = this.documentos.length;
        }
    },

    renderDocumentos(documentos) {

        const container = document.getElementById('documentos-container');

        if (!container) {
            console.error('❌ No existe #documentos-container');
            return;
        }

        if (!documentos || documentos.length === 0) {
            container.innerHTML = `
                <div class="alert alert-info">
                    <i class="fas fa-folder-open me-2"></i>
                    ${this.documentos.length === 0 ? 'No hay documentos registrados' : 'No se encontraron documentos con ese criterio de búsqueda'}
                </div>
            `;
            return;
        }

        container.innerHTML = `
            <div class="table-responsive">
                <table class="table table-hover">
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Empleado</th>
                            <th>Documento</th>
                            <th>Fecha Subida</th>
                            <th>Acciones</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${documentos.map(doc => this.renderRow(doc)).join('')}
                    </tbody>
                </table>
            </div>
        `;

        this.actualizarContador();
    },

    renderRow(doc) {
        return `
            <tr>
                <td>${doc.idDocumento}</td>
                <td>
                    <strong>${doc.usuario?.nombre || ''} ${doc.usuario?.apellido || ''}</strong>
                    <br>
                    <small class="text-muted">ID: ${doc.usuario?.idusuarios || ''}</small>
                </td>
                <td>${doc.nombreDocumento}</td>
                <td>${this.formatDate(doc.fechaSubida)}</td>
                <td>
                    <div class="btn-group-docs">
                        <button class="btn btn-sm btn-ver-documento"
                                data-archivo="${doc.rutaArchivo}"
                                data-nombre="${doc.nombreDocumento}"
                                title="Vista previa">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button class="btn btn-sm btn-descargar-documento"
                                data-archivo="${doc.rutaArchivo}"
                                title="Descargar">
                            <i class="fas fa-download"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    },

    formatDate(dateString) {
        if (!dateString) return 'N/A';

        return new Date(dateString).toLocaleDateString('es-CO', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
        });
    },

    previsualizarDocumento(rutaArchivo, nombreDoc) {
        console.log('👁️ Previsualizando documento:', rutaArchivo);

        // ✅ Extraer solo el nombre del archivo y construir URL correcta
        const nombreArchivo = rutaArchivo.split('\\').pop().split('/').pop();
        const url = `/uploads/documentos/${nombreArchivo}`;
        const extension = rutaArchivo.split('.').pop().toLowerCase();

        console.log('📂 URL generada:', url);

        this.mostrarModalPrevia(url, nombreDoc, extension);
    },

    mostrarModalPrevia(url, nombreDoc, extension) {
        const modal = document.createElement('div');
        modal.className = 'modal-preview-overlay';
        modal.innerHTML = `
            <div class="modal-preview-content">
                <div class="modal-preview-header">
                    <div class="modal-preview-title">
                        <i class="fas fa-file-alt"></i>
                        <div>
                            <h5>${nombreDoc}</h5>
                            <small>Vista previa del documento</small>
                        </div>
                    </div>
                    <button class="btn-close-preview" title="Cerrar">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-preview-body">
                    ${this.generarVistaPrevia(url, extension)}
                </div>
                <div class="modal-preview-footer">
                    <button class="btn btn-secondary btn-cerrar-preview">
                        <i class="fas fa-times me-2"></i>
                        Cerrar
                    </button>
                    <a href="${url}" download class="btn btn-primary">
                        <i class="fas fa-download me-2"></i>
                        Descargar
                    </a>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        modal.querySelector('.btn-close-preview').addEventListener('click', () => {
            modal.remove();
        });

        modal.querySelector('.btn-cerrar-preview').addEventListener('click', () => {
            modal.remove();
        });

        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.remove();
            }
        });

        setTimeout(() => {
            modal.classList.add('show');
        }, 10);
    },

    generarVistaPrevia(url, extension) {
        if (extension === 'pdf') {
            return `
                <iframe src="${url}" 
                        class="preview-iframe"
                        title="Vista previa PDF"></iframe>
            `;
        }

        if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'].includes(extension)) {
            return `
                <div class="preview-image-container">
                    <img src="${url}" alt="Vista previa" class="preview-image">
                </div>
            `;
        }

        if (['doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx'].includes(extension)) {
            const fullUrl = window.location.origin + url;
            return `
                <iframe src="https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(fullUrl)}" 
                        class="preview-iframe"
                        title="Vista previa documento Office"></iframe>
            `;
        }

        if (['txt', 'csv', 'log'].includes(extension)) {
            return `
                <iframe src="${url}" 
                        class="preview-iframe"
                        title="Vista previa texto"></iframe>
            `;
        }

        return `
            <div class="preview-no-disponible">
                <i class="fas fa-file-alt"></i>
                <h5>Vista previa no disponible</h5>
                <p>Este tipo de archivo (${extension}) no puede ser previsualizado.</p>
                <p>Por favor, descarga el archivo para verlo.</p>
            </div>
        `;
    },

    descargarDocumento(rutaArchivo) {
        console.log('📥 Descargando documento:', rutaArchivo);

        // ✅ Extraer solo el nombre del archivo y construir URL correcta
        const nombreArchivo = rutaArchivo.split('\\').pop().split('/').pop();
        const url = `/uploads/documentos/${nombreArchivo}`;
        
        console.log('📂 URL de descarga:', url);
        
        const link = document.createElement('a');
        link.href = url;
        link.download = nombreArchivo;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        this.showNotification('Descargando documento...', 'info');
    },

    showNotification(message, type = 'info') {
        const icons = {
            success: 'fa-check-circle',
            error: 'fa-exclamation-circle',
            warning: 'fa-exclamation-triangle',
            info: 'fa-info-circle'
        };

        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.innerHTML = `
            <i class="fas ${icons[type]}"></i>
            <span>${message}</span>
        `;

        document.body.appendChild(notification);

        setTimeout(() => {
            notification.style.opacity = '0';
            setTimeout(() => notification.remove(), 300);
        }, 3000);
    }
};