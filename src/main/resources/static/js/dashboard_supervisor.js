// ================= DASHBOARD SUPERVISOR - CONFIGURACIÓN DEFINITIVA ==================

// ====== CONFIGURACIÓN DE API ======
// ✅ Tu backend usa /api/programacion, /api/usuarios, etc.
window.API_BASE_URL = '/api';

window.ENDPOINTS = {
  usuarios: '/usuarios',
  buscarUsuario: '/usuarios/buscar',
  programacion: '/programacion',
  empleados: '/empleados',
  zonas: '/zonas'
};
function obtenerSupervisorLogueado() {
  // Opción 1: Desde sessionStorage (si guardas el ID al hacer login)
  const idSupervisor = sessionStorage.getItem('idUsuario');
  
  // Opción 2: Desde localStorage
  // const idSupervisor = localStorage.getItem('idUsuario');
  
  // Opción 3: Desde una cookie
  // const idSupervisor = document.cookie.split('; ').find(row => row.startsWith('idUsuario='))?.split('=')[1];
  
  if (idSupervisor) {
    supervisorActual = parseInt(idSupervisor);
    console.log('✅ Supervisor logueado:', supervisorActual);
  } else {
    console.warn('⚠️ No se encontró ID de supervisor. Usando valor por defecto: 1');
    supervisorActual = 1; // Valor por defecto para desarrollo
  }
  
  return supervisorActual;
}
// ====== WRAPPER DE API CON LOGGING DETALLADO ======
window.API = {
  async get(url) {
    console.log('🔍 API GET:', url);
    try {
      const response = await fetch(url);
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error(`❌ Error ${response.status} en GET ${url}:`, errorText);
        throw new Error(`Error ${response.status}: ${errorText || response.statusText}`);
      }
      
      const data = await response.json();
      console.log('✅ Respuesta exitosa GET:', data);
      return data;
    } catch (error) {
      console.error('❌ Excepción en GET:', error);
      throw error;
    }
  },

  async post(url, data) {
    console.log('📤 API POST:', url);
    console.log('📦 Datos enviados:', data);
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error(`❌ Error ${response.status} en POST ${url}:`, errorText);
        throw new Error(`Error ${response.status}: ${errorText || response.statusText}`);
      }
      
      const result = await response.json();
      console.log('✅ Respuesta exitosa POST:', result);
      return result;
    } catch (error) {
      console.error('❌ Excepción en POST:', error);
      throw error;
    }
  },

  async put(url, data) {
    console.log('📝 API PUT:', url);
    console.log('📦 Datos enviados:', data);
    try {
      const response = await fetch(url, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error(`❌ Error ${response.status} en PUT ${url}:`, errorText);
        throw new Error(`Error ${response.status}: ${errorText || response.statusText}`);
      }
      
      const result = await response.json();
      console.log('✅ Respuesta exitosa PUT:', result);
      return result;
    } catch (error) {
      console.error('❌ Excepción en PUT:', error);
      throw error;
    }
  },

  async delete(url) {
    console.log('🗑️ API DELETE:', url);
    try {
      const response = await fetch(url, { method: 'DELETE' });
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error(`❌ Error ${response.status} en DELETE ${url}:`, errorText);
        throw new Error(`Error ${response.status}: ${errorText || response.statusText}`);
      }
      
      const result = await response.json();
      console.log('✅ Respuesta exitosa DELETE:', result);
      return result;
    } catch (error) {
      console.error('❌ Excepción en DELETE:', error);
      throw error;
    }
  }
};

// ====== NAVEGACIÓN ENTRE SECCIONES ======
const Navegacion = {
  secciones: {},
  botones: {},

  init() {
    this.secciones = {
      dashboard: document.getElementById('seccionDashboard'),
      empleados: document.getElementById('seccionEmpleados'),
      horarios: document.getElementById('seccionHorarios'),
      incapacidades: document.getElementById('seccionIncapacidades'),
      vacaciones: document.getElementById('seccionVacaciones'),
      traslados: document.getElementById('seccionTraslados'),
      reportes: document.getElementById('seccionReportes')
    };

    this.botones = {
      dashboard: document.getElementById('btnDashboard'),
      empleados: document.getElementById('btnEmpleados'),
      horarios: document.getElementById('btnHorarios'),
      incapacidades: document.getElementById('btnIncapacidades'),
      vacaciones: document.getElementById('btnVacaciones'),
      traslados: document.getElementById('btnTraslados'),
      reportes: document.getElementById('btnReportes'),
      cerrarSesion: document.getElementById('btnCerrarSesion')
    };

    this.vincularEventos();
  },

  vincularEventos() {
    Object.keys(this.secciones).forEach(seccion => {
      const boton = this.botones[seccion];
      if (boton) {
        boton.addEventListener('click', (e) => {
          e.preventDefault();
          this.mostrarSeccion(seccion);
        });
      }
    });

    if (this.botones.cerrarSesion) {
      this.botones.cerrarSesion.addEventListener('click', (e) => {
        e.preventDefault();
        this.cerrarSesion();
      });
    }
  },
	
  
  
  mostrarSeccion(nombre) {
    // Ocultar todas las secciones
    Object.values(this.secciones).forEach(seccion => {
      if (seccion) seccion.style.display = 'none';
    });

    // Remover clase active de todos los botones
    document.querySelectorAll('.sidebar .nav-link').forEach(link => {
      link.classList.remove('active');
    });

    const seccion = this.secciones[nombre];
    const boton = this.botones[nombre];

    if (seccion) {
      seccion.style.display = 'block';
      this.animarEntrada(seccion);
    }

    if (boton) {
      boton.classList.add('active');
    }

    // Cargar datos específicos al mostrar secciones
    this.cargarDatosSeccion(nombre);
  },

  cargarDatosSeccion(nombre) {
    console.log(`📂 Cargando datos para sección: ${nombre}`);
    
    switch(nombre) {
      case 'horarios':
        // Re-vincular eventos cuando se muestra la sección
        console.log('ℹ️ Sección de horarios mostrada. Re-vinculando eventos...');
        if (window.Horarios) {
          // Re-vincular eventos por si el DOM cambió
          if (typeof window.Horarios.revincularEventos === 'function') {
            window.Horarios.revincularEventos();
          } else {
            window.Horarios.init();
          }
        } else {
          console.error('❌ window.Horarios no está disponible');
        }
        break;
      
      case 'dashboard':
        if (window.HomeSupervisor && window.HomeSupervisor.cargarDatos) {
          window.HomeSupervisor.cargarDatos();
        }
        break;
      
      case 'empleados':
        if (window.EmpleadosSupervisor && window.EmpleadosSupervisor.cargarEmpleados) {
          window.EmpleadosSupervisor.cargarEmpleados();
        }
        break;
      
      // Agregar otros casos según necesites
    }
  },

  animarEntrada(elemento) {
    elemento.style.opacity = '0';
    elemento.style.transform = 'translateY(20px)';
    setTimeout(() => {
      elemento.style.transition = 'all 0.5s ease';
      elemento.style.opacity = '1';
      elemento.style.transform = 'translateY(0)';
    }, 10);
  },

  cerrarSesion() {
    if (confirm('¿Está seguro que desea cerrar sesión?')) {
      sessionStorage.clear();
      localStorage.removeItem('idUsuario');
      window.location.href = '/logout';
    }
  }
};

// ====== UTILIDADES GENERALES ======
const Utils = {
  mostrarAlerta(mensaje, tipo = 'info') {
    const iconos = {
      success: 'check-circle',
      danger: 'exclamation-triangle',
      warning: 'exclamation-circle',
      info: 'info-circle'
    };

    const alertaDiv = document.createElement('div');
    alertaDiv.className = `alert alert-${tipo} alert-dismissible fade show position-fixed`;
    alertaDiv.style.cssText = 'top: 20px; right: 20px; z-index: 9999; min-width: 300px; max-width: 500px; box-shadow: 0 4px 12px rgba(0,0,0,0.15); animation: slideInRight 0.4s ease;';
    alertaDiv.role = 'alert';
    alertaDiv.innerHTML = `
      <i class="fas fa-${iconos[tipo]} me-2"></i>${mensaje}
      <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    `;
    
    // Agregar animación CSS si no existe
    if (!document.getElementById('alertAnimationStyle')) {
      const style = document.createElement('style');
      style.id = 'alertAnimationStyle';
      style.textContent = `
        @keyframes slideInRight {
          from {
            transform: translateX(100%);
            opacity: 0;
          }
          to {
            transform: translateX(0);
            opacity: 1;
          }
        }
      `;
      document.head.appendChild(style);
    }
    
    document.body.appendChild(alertaDiv);
    
    // Auto-cerrar después de 5 segundos
    setTimeout(() => {
      if (alertaDiv.parentElement) {
        alertaDiv.style.animation = 'slideInRight 0.4s ease reverse';
        setTimeout(() => alertaDiv.remove(), 400);
      }
    }, 5000);
  },

  formatearFechaCorta(fecha) {
    if (!fecha) return 'N/A';
    try {
      const f = new Date(fecha + 'T00:00:00'); // Evitar problemas de zona horaria
      return f.toLocaleDateString('es-ES', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      });
    } catch (error) {
      console.error('Error formateando fecha:', fecha, error);
      return fecha;
    }
  },

  formatearFechaLarga(fecha) {
    if (!fecha) return 'N/A';
    try {
      const f = new Date(fecha + 'T00:00:00');
      return f.toLocaleDateString('es-ES', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      });
    } catch (error) {
      console.error('Error formateando fecha:', fecha, error);
      return fecha;
    }
  },

  obtenerFechaHoy() {
    return new Date().toISOString().split('T')[0];
  },

  validarCedula(cedula) {
    // Validación básica de cédula colombiana
    const cedulaStr = String(cedula).trim();
    return cedulaStr.length >= 6 && cedulaStr.length <= 10 && /^\d+$/.test(cedulaStr);
  },

  confirmarAccion(mensaje, titulo = '¿Está seguro?') {
    return confirm(`${titulo}\n\n${mensaje}`);
  },

  mostrarLoading(elemento, mensaje = 'Cargando...') {
    if (!elemento) return;
    elemento.innerHTML = `
      <div class="text-center py-5">
        <div class="spinner-border text-primary" role="status" style="width: 3rem; height: 3rem;">
          <span class="visually-hidden">${mensaje}</span>
        </div>
        <p class="mt-3 text-muted">${mensaje}</p>
      </div>
    `;
  },

  ocultarLoading(elemento) {
    if (!elemento) return;
    elemento.innerHTML = '';
  }
};

// Exponer Utils globalmente
window.Utils = Utils;

// ====== FUNCIONES GLOBALES DE COMPATIBILIDAD ======
window.toggleSidebar = function() {
  const sidebar = document.querySelector('.sidebar');
  if (sidebar) {
    sidebar.classList.toggle('active');
  }
};

window.cargarHorarios = function() {
  console.log('🔄 Función cargarHorarios() llamada');
  console.log('⚠️ NOTA: En la nueva versión, los horarios se cargan al aplicar filtros');
  
  if (window.Horarios) {
    // En lugar de cargar automáticamente, mostrar mensaje
    window.Utils?.mostrarAlerta(
      'Por favor, seleccione un filtro para visualizar los horarios',
      'info'
    );
  } else {
    console.error('❌ window.Horarios no está disponible');
    window.Utils?.mostrarAlerta('Error: Módulo de horarios no cargado', 'danger');
  }
};

// ====== VERIFICACIÓN DE MÓDULOS ======
function verificarModulosCargados() {
  const modulos = {
    'API': window.API,
    'Utils': window.Utils,
    'Navegacion': Navegacion,
    'Horarios': window.Horarios,
    'HomeSupervisor': window.HomeSupervisor,
    'EmpleadosSupervisor': window.EmpleadosSupervisor
  };

  console.log('🔍 Verificando módulos cargados:');
  Object.entries(modulos).forEach(([nombre, modulo]) => {
    if (modulo) {
      console.log(`✅ ${nombre}: Cargado`);
    } else {
      console.warn(`⚠️ ${nombre}: NO cargado`);
    }
  });

  return modulos;
}

// ====== INICIALIZACIÓN PRINCIPAL ======
document.addEventListener('DOMContentLoaded', function() {
  console.log('🚀 Inicializando Dashboard Supervisor...');
  console.log('📡 Configuración de endpoints:', window.ENDPOINTS);
  console.log('🌐 API Base URL:', window.API_BASE_URL);
  
  // ===== PASO 1: Identificar al supervisor =====
  let supervisorId = null;
  
  // Intento 1: Variable global de Thymeleaf
  if (typeof window.ID_SUPERVISOR !== 'undefined' && window.ID_SUPERVISOR) {
    supervisorId = window.ID_SUPERVISOR;
    console.log('✅ Supervisor desde Thymeleaf:', supervisorId);
  }
  // Intento 2: SessionStorage
  else if (sessionStorage.getItem('idUsuario')) {
    supervisorId = sessionStorage.getItem('idUsuario');
    console.log('✅ Supervisor desde sessionStorage:', supervisorId);
  }
  // Intento 3: LocalStorage
  else if (localStorage.getItem('idUsuario')) {
    supervisorId = localStorage.getItem('idUsuario');
    console.log('✅ Supervisor desde localStorage:', supervisorId);
  }
  // Intento 4: Atributo data del body
  else if (document.body.dataset.userId) {
    supervisorId = document.body.dataset.userId;
    console.log('✅ Supervisor desde data-user-id:', supervisorId);
  }
  
  if (supervisorId) {
    window.supervisorActual = supervisorId;
    console.log('👤 Supervisor actual configurado:', window.supervisorActual);
  } else {
    console.error('❌ No se pudo identificar al supervisor');
    window.Utils.mostrarAlerta(
      'No se pudo identificar su sesión. Por favor, inicie sesión nuevamente.',
      'danger'
    );
  }

  // ===== PASO 2: Inicializar módulos =====
  console.log('⚙️ Iniciando módulos...');

  // HomeSupervisor (Dashboard principal)
  if (typeof HomesupervisorModule !== 'undefined' && !HomesupervisorModule.inicializado) { 
    try {
      HomesupervisorModule.init();
      window.HomeSupervisor = HomesupervisorModule;
      console.log('✅ HomeSupervisor inicializado');
    } catch (error) {
      console.error('❌ Error inicializando HomeSupervisor:', error);
    }
  }

  // EmpleadosSupervisor
  if (typeof EmpleadosSupervisor !== 'undefined' && !EmpleadosSupervisor.inicializado) { 
    try {
      EmpleadosSupervisor.init();
      console.log('✅ EmpleadosSupervisor inicializado');
    } catch (error) {
      console.error('❌ Error inicializando EmpleadosSupervisor:', error);
    }
  }

  // HorariosSupervisor (NUEVO MÓDULO)
  if (typeof HorariosSupervisorModule !== 'undefined') { 
    try {
      HorariosSupervisorModule.init();
      window.Horarios = HorariosSupervisorModule;
      console.log('✅ HorariosSupervisor inicializado y expuesto como window.Horarios');
    } catch (error) {
      console.error('❌ Error inicializando HorariosSupervisor:', error);
    }
  } else {
    console.error('❌ HorariosSupervisorModule NO definido');
    console.error('   Verifique que el archivo horariosSupervisor.js esté cargado');
  }
	
  // IncapacidadSupervisor
    if (typeof IncapacidadSupervisorModule !== 'undefined' && !IncapacidadSupervisorModule.inicializado) { 
      try {
        IncapacidadSupervisorModule.init();
        console.log('IncapacidadSupervisorModule inicializado');
      } catch (error) {
        console.error('❌ Error inicializando IncapacidadSupervisorModule:', error);
      }
    }
	
	// VacacionesSupervisor
	   if (typeof VacacionesSupervisorModule !== 'undefined' && !VacacionesSupervisorModule.inicializado) { 
	     try {
	       VacacionesSupervisorModule.init();
	       console.log('VacacionesSupervisorModule inicializado');
	     } catch (error) {
	       console.error('❌ Error inicializando VacacionesSupervisorModule:', error);
	     }
	   }
	
  
  // ===== PASO 3: Inicializar navegación =====
  try {
    Navegacion.init();
    console.log('✅ Sistema de navegación inicializado');
  } catch (error) {
    console.error('❌ Error inicializando navegación:', error);
  }

  // ===== PASO 4: Verificar estado final =====
  const estadoFinal = {
    supervisor: window.supervisorActual,
    api: !!window.API,
    utils: !!window.Utils,
    navegacion: !!Navegacion,
    modulos: verificarModulosCargados()
  };
  
  console.log('📊 Estado final del dashboard:', estadoFinal);
  console.log('✅ Dashboard Supervisor inicializado correctamente');
  
  // ===== PASO 5: Mostrar sección inicial =====
  Navegacion.mostrarSeccion('dashboard');
});

// ====== MANEJO DE ERRORES GLOBAL ======
window.addEventListener('error', function(event) {
  console.error('❌ Error no controlado:', event.error);
});

window.addEventListener('unhandledrejection', function(event) {
  console.error('❌ Promise rechazada no controlada:', event.reason);
  window.Utils?.mostrarAlerta(
    'Ha ocurrido un error. Por favor, recargue la página.',
    'danger'
  );
});

// ====== EXPORT PARA DEBUGGING ======
window.DashboardDebug = {
  API: window.API,
  Utils: window.Utils,
  Navegacion: Navegacion,
  verificarModulos: verificarModulosCargados,
  estado: () => ({
    supervisor: window.supervisorActual,
    modulos: verificarModulosCargados(),
    endpoints: window.ENDPOINTS
  })
};

console.log('🔧 Herramientas de debug disponibles en: window.DashboardDebug');