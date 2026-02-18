// ===============================================
//  MÓDULO: HOME DEL SUPERVISOR - SIMPLIFICADO
//  Solo muestra total de empleados asignados
// ===============================================
const HomesupervisorModule = {
    inicializado: false,
    idSupervisor: null,
    datosCache: {
        zonas: null,
        sucursales: null
    },

    async init() {
        if (this.inicializado) {
            console.warn('⚠️ Módulo HomeSupervisor ya está inicializado');
            return;
        }

        console.log('🚀 Inicializando módulo HomeSupervisor...');

        // ============================
        // 1. OBTENER ID DEL SUPERVISOR
        // ============================
        this.idSupervisor = window.ID_SUPERVISOR;

        if (!this.idSupervisor) {
            console.error("❌ Error: No se recibió el ID del supervisor desde el backend.");
            this.mostrarError("No se pudo cargar la información del supervisor");
            return;
        }

        console.log("✅ Supervisor logueado:", this.idSupervisor);

        // ============================
        // 2. CARGAR DATOS
        // ============================
        await this.cargarZonas();
        
        this.inicializado = true;
        console.log('✅ Módulo HomeSupervisor inicializado correctamente');
    },

    async cargarZonas() {
        try {
            // Mostrar indicador de carga
            this.mostrarCargando();

            // 1️⃣ Obtener zonas del supervisor
            const zonasResponse = await fetch(`/api/zonas/supervisor/${this.idSupervisor}`);
            
            if (!zonasResponse.ok) {
                throw new Error(`Error HTTP: ${zonasResponse.status}`);
            }
            
            const zonas = await zonasResponse.json();
            this.datosCache.zonas = zonas;

            console.log("📍 Zonas asignadas:", zonas);

            const dashboardZone = document.getElementById("dashboardZone");
            if (dashboardZone) {
                if (!zonas || zonas.length === 0) {
                    dashboardZone.innerHTML = '<i class="fas fa-exclamation-triangle me-1"></i>Sin zona asignada';
                } else {
                    const zona = zonas[0];
                    dashboardZone.textContent = zona.nombreZona;
                }
            }

            // 2️⃣ Obtener sucursales de la zona
            const sucursalesResponse = await fetch(`/sucursales/supervisor/${this.idSupervisor}`);
            
            if (!sucursalesResponse.ok) {
                throw new Error(`Error HTTP: ${sucursalesResponse.status}`);
            }
            
            const sucursales = await sucursalesResponse.json();
            this.datosCache.sucursales = sucursales;

            console.log("🏢 Sucursales de la zona:", sucursales);

            // 3️⃣ Obtener empleados de la zona
            await this.cargarTotalEmpleados();

            // Actualizar estadísticas de sucursales
            this.actualizarEstadisticas(sucursales);

            // Renderizar las sucursales
            this.renderSucursales(sucursales);

        } catch (error) {
            console.error("❌ Error cargando zonas y sucursales:", error);
            this.mostrarError("Error al cargar la información. Por favor, intenta recargar la página.");
        }
    },

    async cargarTotalEmpleados() {
        try {
            // Obtener empleados de la zona
            const response = await fetch(`/api/usuarios/zona/${this.idSupervisor}`);
            
            if (!response.ok) {
                console.warn("No se pudieron cargar los empleados");
                return;
            }

            const empleados = await response.json();
            console.log("👥 Empleados de la zona:", empleados);

            // Actualizar el contador de empleados
            const totalEmpleadosElement = document.getElementById('totalEmpleados');
            if (totalEmpleadosElement) {
                totalEmpleadosElement.textContent = empleados.length;
            }

        } catch (error) {
            console.error("❌ Error cargando empleados:", error);
            const totalEmpleadosElement = document.getElementById('totalEmpleados');
            if (totalEmpleadosElement) {
                totalEmpleadosElement.textContent = '-';
            }
        }
    },

    mostrarCargando() {
        const sucursalesDiv = document.getElementById("dashboardSucursales");
        if (sucursalesDiv) {
            sucursalesDiv.innerHTML = `
                <div class="loading">
                    <div class="spinner-border text-primary" role="status">
                        <span class="visually-hidden">Cargando...</span>
                    </div>
                    <p class="mt-3 mb-0">Cargando información de sucursales...</p>
                </div>
            `;
        }
    },

    mostrarError(mensaje) {
        const dashboardZone = document.getElementById("dashboardZone");
        if (dashboardZone) {
            dashboardZone.innerHTML = '<i class="fas fa-exclamation-triangle me-1"></i>Error';
        }

        const sucursalesDiv = document.getElementById("dashboardSucursales");
        if (sucursalesDiv) {
            sucursalesDiv.innerHTML = `
                <div class="no-sucursales">
                    <i class="fas fa-exclamation-triangle"></i>
                    <h4>Error al cargar información</h4>
                    <p>${this.escapeHtml(mensaje)}</p>
                    <button class="btn btn-primary mt-3" onclick="HomesupervisorModule.recargar()">
                        <i class="fas fa-sync-alt me-2"></i>Reintentar
                    </button>
                </div>
            `;
        }
    },

    actualizarEstadisticas(sucursales) {
        // Total de sucursales
        const totalElement = document.getElementById('totalSucursales');
        if (totalElement) {
            totalElement.textContent = sucursales ? sucursales.length : 0;
        }

        // Sucursales activas
        const activasElement = document.getElementById('sucursalesActivas');
        if (activasElement && sucursales) {
            const activas = sucursales.filter(s => s.activa !== false && s.estado !== 'inactiva').length;
            activasElement.textContent = activas;
        }
    },

    renderSucursales(sucursales) {
        const container = document.getElementById('dashboardSucursales');
        
        if (!container) {
            console.error('❌ Contenedor de sucursales no encontrado');
            return;
        }

        // Mostrar mensaje si no hay sucursales
        if (!sucursales || sucursales.length === 0) {
            container.innerHTML = `
                <div class="no-sucursales">
                    <i class="fas fa-store-slash"></i>
                    <h4>No hay sucursales asignadas</h4>
                    <p>No se encontraron sucursales en tu zona de supervisión</p>
                </div>
            `;
            return;
        }

        // Crear el grid de sucursales
        const grid = document.createElement('div');
        grid.className = 'sucursales-grid';

        // Ordenar sucursales: activas primero
        const sucursalesOrdenadas = [...sucursales].sort((a, b) => {
            const aActiva = a.activa !== false && a.estado !== 'inactiva';
            const bActiva = b.activa !== false && b.estado !== 'inactiva';
            return bActiva - aActiva;
        });

        sucursalesOrdenadas.forEach(sucursal => {
            const card = document.createElement('div');
            card.className = 'sucursal-card';
            
            // Determinar si la sucursal está activa
            const estaActiva = sucursal.activa !== false && sucursal.estado !== 'inactiva';
            
            card.innerHTML = `
                <div class="sucursal-header">
                    <div class="sucursal-icon">
                        <i class="fas fa-store"></i>
                    </div>
                    <div class="sucursal-info">
                        <div class="sucursal-nombre">${this.escapeHtml(sucursal.nombreSucursal || 'Sin nombre')}</div>
                        <div class="sucursal-codigo">COD-${this.escapeHtml(sucursal.idSucursal || 'N/A')}</div>
                    </div>
                </div>
                
                <div class="sucursal-detalles">
                    ${sucursal.direccion ? `
                        <div class="sucursal-detalle">
                            <i class="fas fa-map-marker-alt"></i>
                            <span>${this.escapeHtml(sucursal.direccion)}</span>
                        </div>
                    ` : ''}
                    
                    ${sucursal.ciudad ? `
                        <div class="sucursal-detalle">
                            <i class="fas fa-city"></i>
                            <span>${this.escapeHtml(sucursal.ciudad)}</span>
                        </div>
                    ` : ''}
                    
                    ${sucursal.telefono ? `
                        <div class="sucursal-detalle">
                            <i class="fas fa-phone"></i>
                            <span>${this.escapeHtml(sucursal.telefono)}</span>
                        </div>
                    ` : ''}
                    
                    ${sucursal.correo ? `
                        <div class="sucursal-detalle">
                            <i class="fas fa-envelope"></i>
                            <span>${this.escapeHtml(sucursal.correo)}</span>
                        </div>
                    ` : ''}
                </div>
                
                <span class="sucursal-status ${estaActiva ? 'activa' : 'inactiva'}">
                    <i class="fas fa-circle"></i>
                    ${estaActiva ? 'Activa' : 'Inactiva'}
                </span>
            `;
            
            grid.appendChild(card);
        });

        // Limpiar contenedor y agregar el grid
        container.innerHTML = '';
        container.appendChild(grid);

        console.log(`✅ Se renderizaron ${sucursales.length} sucursales`);
    },

    // Función auxiliar para escapar HTML y prevenir XSS
    escapeHtml(text) {
        if (text === null || text === undefined) return '';
        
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
            await this.init();
            return;
        }
        
        console.log('🔄 Recargando datos del supervisor...');
        await this.cargarZonas();
    }
};

// Exportar para uso global
window.HomesupervisorModule = HomesupervisorModule;

// Auto-inicializar cuando el DOM esté listo
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        HomesupervisorModule.init();
    });
} else {
    HomesupervisorModule.init();
}