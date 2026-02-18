// ====== MÓDULO DE GESTIÓN DE HORARIOS======

const HorariosSupervisorModule = {
  vistaActual: null,
  datosActuales: [],
  _boundBuscarEmpleado: null,
  _inicializado: false,
  
  /**
   * Inicializa el módulo de horarios
   */
  init() {
    console.log('🔧 Inicializando HorariosSupervisorModule...');
    
    // Vincular evento de búsqueda con función arrow para mantener contexto
    const formBuscar = document.getElementById('formBuscarHorario');
    if (formBuscar) {
      // Remover listener previo si existe
      formBuscar.removeEventListener('submit', this._boundBuscarEmpleado);
      
      // Crear función bound
      this._boundBuscarEmpleado = (e) => this.buscarEmpleado(e);
      
      // Añadir listener
      formBuscar.addEventListener('submit', this._boundBuscarEmpleado);
      console.log('✅ Evento submit vinculado al formulario de búsqueda');
    } else {
      console.warn('⚠️ No se encontró el formulario formBuscarHorario');
    }

    // Establecer mes y año actual
    const mesActual = new Date().getMonth() + 1;
    const anioActual = new Date().getFullYear();
    const filtroMonth = document.getElementById('filtroMonth');
    const filtroYear = document.getElementById('filtroYear');
    
    if (filtroMonth) {
      filtroMonth.value = mesActual;
      console.log('✅ Mes actual configurado:', mesActual);
    }
    if (filtroYear) {
      filtroYear.value = anioActual;
      console.log('✅ Año actual configurado:', anioActual);
    }
    
    this._inicializado = true;
    console.log('✅ HorariosSupervisorModule inicializado correctamente');
  },

  /**
   * Re-vincula eventos cuando se muestra la sección
   * Útil cuando el DOM puede haber cambiado
   */
  revincularEventos() {
    console.log('🔄 Re-vinculando eventos de HorariosSupervisorModule...');
    this.init();
  },

  /**
   * Muestra una alerta mejorada tipo toast
   * @param {string} mensaje - Mensaje principal
   * @param {string} tipo - Tipo de alerta: success, warning, danger, info
   * @param {Array} errores - Array opcional de errores detallados
   */
  mostrarAlertaToast(mensaje, tipo = 'info', errores = null) {
    // Mapeo de tipos a íconos
    const iconos = {
      success: 'check-circle',
      warning: 'exclamation-triangle',
      danger: 'exclamation-circle',
      info: 'info-circle'
    };
    
    const icono = iconos[tipo] || 'info-circle';
    
    // Crear contenedor si no existe
    let container = document.querySelector('.alert-toast-container');
    if (!container) {
      container = document.createElement('div');
      container.className = 'alert-toast-container';
      document.body.appendChild(container);
    }
    
    // Crear alerta
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert-toast alert-${tipo}`;
    
    let alertaHTML = `
      <div class="alert-toast-header">
        <i class="fas fa-${icono}"></i>
        ${tipo.charAt(0).toUpperCase() + tipo.slice(1)}
      </div>
      <div class="alert-toast-body">
        ${mensaje}
      </div>
    `;
    
    // Agregar lista de errores si existe
    if (errores && errores.length > 0) {
      alertaHTML += `
        <div class="alert-errors-list">
          ${errores.map(e => `<div>${e}</div>`).join('')}
        </div>
      `;
    }
    
    alertaHTML += `
      <div class="alert-additional-info">
        <i class="fas fa-info-circle"></i>
        ${errores && errores.length > 3 ? 'Ver consola (F12) para más detalles' : 'Mensaje del sistema'}
      </div>
      <button class="alert-toast-close" onclick="this.parentElement.remove()">&times;</button>
      <div class="alert-progress-bar"></div>
    `;
    
    alertDiv.innerHTML = alertaHTML;
    container.appendChild(alertDiv);
    
    // Auto-cerrar después de 5 segundos
    setTimeout(() => {
      alertDiv.classList.add('alert-fade-out');
      setTimeout(() => alertDiv.remove(), 300);
    }, 5000);
  },

  /**
   * Busca un empleado por cédula para asignarle horario
   * @param {Event} e - Evento del formulario
   */
  async buscarEmpleado(e) {
    e.preventDefault();
    console.log('🔍 Función buscarEmpleado ejecutada');

    const inputElement = document.getElementById('idHorarioEmpleado');
    const resultado = document.getElementById('resultadoHorario');

    if (!inputElement) {
      console.error('❌ No se encontró el input idHorarioEmpleado');
      this.mostrarAlertaToast('Error en el formulario. Recargue la página.', 'danger');
      return;
    }

    const idHorarioEmpleado = inputElement.value.trim();
    console.log('📝 Cédula ingresada:', idHorarioEmpleado);

    if (!idHorarioEmpleado) {
      this.mostrarAlertaToast('Por favor ingrese la cédula del empleado', 'warning');
      return;
    }

    if (!/^\d+$/.test(idHorarioEmpleado)) {
      this.mostrarAlertaToast('La cédula debe contener solo números', 'warning');
      return;
    }

    this.mostrarLoading(resultado);

    try {
      const url = `${window.API_BASE_URL}${window.ENDPOINTS.buscarUsuario}/${idHorarioEmpleado}`;
      console.log('🌐 Buscando en URL:', url);

      const data = await window.API.get(url);
      console.log('📦 Datos recibidos:', data);

      if (!data.success || !data.usuario) {
        throw new Error('Empleado no encontrado');
      }

      window.empleadoSeleccionado = data.usuario;
      console.log('✅ Empleado seleccionado:', window.empleadoSeleccionado);

      this.mostrarFormularioAsignacion(window.empleadoSeleccionado);

    } catch (error) {
      console.error('❌ Error en búsqueda:', error);
      resultado.style.display = 'none';

      if (error.response?.status === 400) {
        this.mostrarAlertaToast(
          'Formato de cédula inválido. Use solo números.',
          'danger'
        );
      } else if (error.response?.status === 404) {
        this.mostrarAlertaToast(
          'Empleado no encontrado. Verifique la cédula ingresada.',
          'danger'
        );
      } else {
        this.mostrarAlertaToast(
          'Error al buscar empleado. Intente nuevamente.',
          'danger'
        );
      }
    }
  },


  /**
   * Muestra indicador de carga
   * @param {HTMLElement} elemento - Elemento donde mostrar el loading
   */
  mostrarLoading(elemento) {
    elemento.style.display = 'block';
    elemento.innerHTML = `
      <div class="text-center py-4">
        <div class="spinner-border text-primary" role="status">
          <span class="visually-hidden">Buscando...</span>
        </div>
        <p class="mt-3 text-muted">Buscando empleado...</p>
      </div>
    `;
  },

  /**
   * Muestra el formulario de asignación de horario con diseño mejorado
   * @param {Object} usuario - Datos del usuario seleccionado
   */
  mostrarFormularioAsignacion(usuario) {
    const resultado = document.getElementById('resultadoHorario');
    const hoy = window.Utils?.obtenerFechaHoy() || new Date().toISOString().split('T')[0];

    resultado.style.display = 'block';
    resultado.innerHTML = `
      <div class="card card-custom p-4 mb-4 employee-card fade-in">
        <h4 class="mb-3 text-primary">
          Empleado Seleccionado
        </h4>
        <div class="employee-info">
          <div class="info-item">
            <strong><i class="fas fa-id-card me-1"></i>Cédula</strong>
            <span>${usuario.idusuarios}</span>
          </div>
          <div class="info-item">
            <strong><i class="fas fa-user me-1"></i>Nombre Completo</strong>
            <span>${usuario.nombre} ${usuario.apellido}</span>
          </div>
          <div class="info-item">
            <strong><i class="fas fa-envelope me-1"></i>Email</strong>
            <span>${usuario.correo || 'N/A'}</span>
          </div>
        </div>
      </div>
      
      <!-- Selector de tipo de asignación -->
      <div class="mb-4">
        <div class="btn-group w-100" role="group">
          <input type="radio" class="btn-check" name="tipoAsignacion" id="radioIndividual" value="individual" checked>
          <label class="btn btn-outline-primary btn-lg" for="radioIndividual">
            <i class="fas fa-calendar-day me-2"></i>Asignación Individual
          </label>
          
          <input type="radio" class="btn-check" name="tipoAsignacion" id="radioMensual" value="mensual">
          <label class="btn btn-outline-primary btn-lg" for="radioMensual">
            <i class="fas fa-calendar-alt me-2"></i>Asignación Mensual
          </label>
        </div>
      </div>

      <!-- Formulario Individual -->
      <div id="formIndividual" class="card card-custom">
        <div class="form-section">
          <h5><i class="fas fa-clock me-2"></i>Configurar Horario Individual</h5>
          <form id="formAsignarHorario">
            <div class="row g-3">
              <div class="col-md-6">
                <label class="form-label"><i class="fas fa-calendar-day me-1"></i>Fecha *</label>
                <input type="date" id="fechaHorario" class="form-control" value="${hoy}" required/>
              </div>
              <div class="col-md-3">
                <label class="form-label"><i class="fas fa-sign-in-alt me-1"></i>Hora entrada *</label>
                <input type="time" id="horaEntrada" class="form-control" value="08:00" required/>
              </div>
              <div class="col-md-3">
                <label class="form-label"><i class="fas fa-sign-out-alt me-1"></i>Hora salida *</label>
                <input type="time" id="horaSalida" class="form-control" value="17:00" required/>
              </div>
              <div class="col-md-3">
                <label class="form-label"><i class="fas fa-stopwatch me-1"></i>Horas extra</label>
                <input type="number" id="horasExtra" class="form-control" min="0" step="0.5" value="0"/>
              </div>
              <div class="col-md-3">
                <label class="form-label"><i class="fas fa-bed me-1"></i>¿Es descanso?</label>
                <select id="esDescanso" class="form-select">
                  <option value="false">No</option>
                  <option value="true">Sí</option>
                </select>
              </div>
              <div class="col-md-3">
                <label class="form-label"><i class="fas fa-church me-1"></i>¿Es dominical?</label>
                <select id="esDominical" class="form-select">
                  <option value="false">No</option>
                  <option value="true">Sí</option>
                </select>
              </div>
              <div class="col-md-12">
                <label class="form-label"><i class="fas fa-comment me-1"></i>Descripción</label>
                <textarea id="descripcionHorario" class="form-control" rows="2" 
                  placeholder="Ej: Turno diurno, incluye almuerzo de 1 hora"></textarea>
              </div>
            </div>
            <div class="mt-4 d-flex gap-2">
              <button type="submit" class="btn btn-success">
                <i class="fas fa-check me-2"></i>Guardar Horario
              </button>
              <button type="button" class="btn btn-secondary" onclick="window.Horarios.cancelarAsignacion()">
                <i class="fas fa-times me-2"></i>Cancelar
              </button>
            </div>
          </form>
        </div>
      </div>

      <!-- Formulario Mensual -->
      <div id="formMensual" style="display: none;" class="card card-custom">
        <div class="form-section">
          <h5><i class="fas fa-calendar-alt me-2"></i>Asignación Mensual Completa</h5>
          
          <!-- Campos ocultos para almacenar valores por defecto -->
          <input type="hidden" id="mesAsignacion" value="${new Date().getMonth() + 1}"/>
          <input type="hidden" id="anioAsignacion" value="${new Date().getFullYear()}"/>
          <input type="hidden" id="horaEntradaDefecto" value="08:00"/>
          <input type="hidden" id="horaSalidaDefecto" value="17:00"/>
          <input type="hidden" id="descripcionDefecto" value=""/>

          <div id="calendarioMensual"></div>

          <div class="mt-3 d-flex gap-2">
            <button type="button" class="btn btn-success" onclick="window.Horarios.guardarMensual()">
              <i class="fas fa-check me-2"></i>Guardar Mes Completo
            </button>
            <button type="button" class="btn btn-secondary" onclick="window.Horarios.cancelarAsignacion()">
              <i class="fas fa-times me-2"></i>Cancelar
            </button>
          </div>
        </div>
      </div>
    `;

    // Event listeners para cambiar entre formularios
    document.getElementById('radioIndividual').addEventListener('change', () => {
      document.getElementById('formIndividual').style.display = 'block';
      document.getElementById('formMensual').style.display = 'none';
      // Mostrar el card de búsqueda
      const searchCard = document.querySelector('.search-card');
      if (searchCard) searchCard.style.display = 'block';
    });

    document.getElementById('radioMensual').addEventListener('change', () => {
      document.getElementById('formIndividual').style.display = 'none';
      document.getElementById('formMensual').style.display = 'block';
      // Ocultar el card de búsqueda
      const searchCard = document.querySelector('.search-card');
      if (searchCard) searchCard.style.display = 'none';
      // Generar calendario automáticamente
      setTimeout(() => {
        this.generarCalendarioMensual();
      }, 100);
    });

    document.getElementById('formAsignarHorario').addEventListener('submit', (e) => this.guardar(e));
    
    // Establecer mes actual
    const mesActual = new Date().getMonth() + 1;
    document.getElementById('mesAsignacion').value = mesActual;
    
    // Scroll suave al resultado
    resultado.scrollIntoView({ behavior: 'smooth', block: 'start' });
  },

  /**
   * Genera el calendario mensual interactivo
   */
  generarCalendarioMensual() {
    const mes = parseInt(document.getElementById('mesAsignacion').value);
    const anio = parseInt(document.getElementById('anioAsignacion').value);
    const horaEntradaDefecto = document.getElementById('horaEntradaDefecto').value;
    const horaSalidaDefecto = document.getElementById('horaSalidaDefecto').value;
    const descripcionDefecto = document.getElementById('descripcionDefecto').value;

    const primerDia = new Date(anio, mes - 1, 1);
    const ultimoDia = new Date(anio, mes, 0);
    const diasEnMes = ultimoDia.getDate();
    const primerDiaSemana = primerDia.getDay();

    const calendarioDiv = document.getElementById('calendarioMensual');

    // Calcular número de semana ISO 8601
    function getWeekNumber(date) {
      const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
      const dayNum = d.getUTCDay() || 7;
      d.setUTCDate(d.getUTCDate() + 4 - dayNum);
      const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
      return Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
    }

    let html = `
      <div class="card">
        <div class="card-header" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white;">
          <h6 class="mb-0 text-white">
            <i class="fas fa-calendar me-2"></i>
            Calendario Visual - ${new Date(anio, mes - 1).toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })}
          </h6>
        </div>
        <div class="card-body">
          <p class="text-muted mb-3">
            <i class="fas fa-info-circle me-2"></i>
            Haz clic en cada día para configurar el horario. Los cambios se guardarán al hacer clic en "Guardar Mes Completo".
          </p>
          
          <!-- Controles para cambiar mes/año y horarios por defecto -->
          <div class="calendar-controls mb-3">
            <div class="row g-3">
              <div class="col-md-3">
                <label class="form-label"><i class="fas fa-calendar me-1"></i>Mes</label>
                <select class="form-select form-select-sm" onchange="document.getElementById('mesAsignacion').value = this.value; window.Horarios.generarCalendarioMensual();">
                  <option value="1" ${mes === 1 ? 'selected' : ''}>Enero</option>
                  <option value="2" ${mes === 2 ? 'selected' : ''}>Febrero</option>
                  <option value="3" ${mes === 3 ? 'selected' : ''}>Marzo</option>
                  <option value="4" ${mes === 4 ? 'selected' : ''}>Abril</option>
                  <option value="5" ${mes === 5 ? 'selected' : ''}>Mayo</option>
                  <option value="6" ${mes === 6 ? 'selected' : ''}>Junio</option>
                  <option value="7" ${mes === 7 ? 'selected' : ''}>Julio</option>
                  <option value="8" ${mes === 8 ? 'selected' : ''}>Agosto</option>
                  <option value="9" ${mes === 9 ? 'selected' : ''}>Septiembre</option>
                  <option value="10" ${mes === 10 ? 'selected' : ''}>Octubre</option>
                  <option value="11" ${mes === 11 ? 'selected' : ''}>Noviembre</option>
                  <option value="12" ${mes === 12 ? 'selected' : ''}>Diciembre</option>
                </select>
              </div>
              <div class="col-md-3">
                <label class="form-label"><i class="fas fa-calendar-year me-1"></i>Año</label>
                <input type="number" class="form-control form-control-sm" value="${anio}" min="2024" max="2030" 
                  onchange="document.getElementById('anioAsignacion').value = this.value; window.Horarios.generarCalendarioMensual();" />
              </div>
              <div class="col-md-2">
                <label class="form-label">Hora entrada</label>
                <input type="time" class="form-control form-control-sm" value="${horaEntradaDefecto}" 
                  onchange="document.getElementById('horaEntradaDefecto').value = this.value; window.Horarios.aplicarHorariosDefecto();" />
              </div>
              <div class="col-md-2">
                <label class="form-label">Hora salida</label>
                <input type="time" class="form-control form-control-sm" value="${horaSalidaDefecto}" 
                  onchange="document.getElementById('horaSalidaDefecto').value = this.value; window.Horarios.aplicarHorariosDefecto();" />
              </div>
              <div class="col-md-2">
                <label class="form-label">Descripción</label>
                <input type="text" class="form-control form-control-sm" value="${descripcionDefecto}" placeholder="Opcional"
                  onchange="document.getElementById('descripcionDefecto').value = this.value; window.Horarios.aplicarDescripcionDefecto();" />
              </div>
            </div>
          </div>
          
          <div class="calendar-grid">
            <div class="week-number" style="background: #6c757d;">N°</div>
            <div class="calendar-header">Lunes</div>
            <div class="calendar-header">Martes</div>
            <div class="calendar-header">Miércoles</div>
            <div class="calendar-header">Jueves</div>
            <div class="calendar-header">Viernes</div>
            <div class="calendar-header">Sábado</div>
            <div class="calendar-header">Domingo</div>
    `;

    let diaActual = 1;
    let semanaActual = getWeekNumber(primerDia);
    const primerDiaAjustado = primerDiaSemana === 0 ? 7 : primerDiaSemana;

    // Generar semanas y días
    for (let semana = 0; semana < 6; semana++) {
      if (diaActual > diasEnMes) break;

      html += `<div class="week-number">${semanaActual}</div>`;
      semanaActual++;

      for (let dia = 1; dia <= 7; dia++) {
        if (semana === 0 && dia < primerDiaAjustado) {
          html += `<div class="calendar-day empty"></div>`;
          continue;
        }

        if (diaActual > diasEnMes) {
          html += `<div class="calendar-day empty"></div>`;
          continue;
        }

        const fechaActual = new Date(anio, mes - 1, diaActual);
        const esDomingo = fechaActual.getDay() === 0;
        const fechaISO = `${anio}-${String(mes).padStart(2, '0')}-${String(diaActual).padStart(2, '0')}`;

        html += `
          <div class="calendar-day ${esDomingo ? 'dominical' : ''}" 
               data-dia="${diaActual}" 
               data-fecha="${fechaISO}">
            
            <div class="day-number">${diaActual}</div>
            
            <div class="day-inputs">
              <input type="time" class="mini-input hora-entrada" value="${horaEntradaDefecto}" title="Hora entrada" />
              <input type="time" class="mini-input hora-salida" value="${horaSalidaDefecto}" title="Hora salida" />
              <input type="number" class="mini-input horas-extra" min="0" step="0.5" value="0" placeholder="H. Extra" />
              <select class="mini-select tipo-dia">
                <option value="normal" ${!esDomingo ? 'selected' : ''}>Turno Normal</option>
                <option value="descanso">Descanso</option>
                <option value="dominical" ${esDomingo ? 'selected' : ''}>Dominical</option>
              </select>
              <input type="text" class="mini-input descripcion" value="${descripcionDefecto}" placeholder="Descripción" />
            </div>
            
            <div class="day-summary">
              <span class="day-badge badge-${esDomingo ? 'dominical' : 'normal'}">
                ${horaEntradaDefecto} - ${horaSalidaDefecto}
              </span>
            </div>
          </div>
        `;

        diaActual++;
      }
    }

    html += `
          </div>
        </div>
      </div>
    `;

    calendarioDiv.innerHTML = html;

    // Agregar event listeners después de insertar HTML
    setTimeout(() => {
      // Click en días para expandir/contraer
      document.querySelectorAll('.calendar-day:not(.empty)').forEach(dayElement => {
        dayElement.addEventListener('click', function(e) {
          if (e.target.classList.contains('mini-input') || 
              e.target.classList.contains('mini-select')) {
            return;
          }
          this.classList.toggle('selected');
          if (this.classList.contains('selected')) {
            this.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          }
        });
      });

      // Cambio de tipo de día
      document.querySelectorAll('.tipo-dia').forEach(select => {
        select.addEventListener('change', function() {
          const dayElement = this.closest('.calendar-day');
          const tipo = this.value;
          
          dayElement.classList.remove('descanso', 'dominical');
          if (tipo === 'descanso') {
            dayElement.classList.add('descanso');
          } else if (tipo === 'dominical') {
            dayElement.classList.add('dominical');
          }
          
          const badge = dayElement.querySelector('.day-badge');
          badge.className = 'day-badge badge-' + tipo;
          
          const horaEntrada = dayElement.querySelector('.hora-entrada').value;
          const horaSalida = dayElement.querySelector('.hora-salida').value;
          badge.textContent = horaEntrada + ' - ' + horaSalida;
        });
      });

      // Actualizar badges cuando cambien las horas
      document.querySelectorAll('.hora-entrada, .hora-salida').forEach(input => {
        input.addEventListener('change', function() {
          const dayElement = this.closest('.calendar-day');
          const horaEntrada = dayElement.querySelector('.hora-entrada').value;
          const horaSalida = dayElement.querySelector('.hora-salida').value;
          const badge = dayElement.querySelector('.day-badge');
          badge.textContent = horaEntrada + ' - ' + horaSalida;
        });
      });

      // Prevenir que clicks en inputs cierren el día
      document.querySelectorAll('.mini-input, .mini-select').forEach(input => {
        input.addEventListener('click', function(e) {
          e.stopPropagation();
        });
      });

    }, 100);

    this.mostrarAlertaToast(`Calendario generado: ${diasEnMes} días`, 'success');
  },

  /**
   * Aplica horarios por defecto a todos los días no modificados
   */
  aplicarHorariosDefecto() {
    const horaEntrada = document.getElementById('horaEntradaDefecto').value;
    const horaSalida = document.getElementById('horaSalidaDefecto').value;
    
    document.querySelectorAll('.calendar-day:not(.empty)').forEach(dayElement => {
      const horaEntradaInput = dayElement.querySelector('.hora-entrada');
      const horaSalidaInput = dayElement.querySelector('.hora-salida');
      const badge = dayElement.querySelector('.day-badge');
      
      horaEntradaInput.value = horaEntrada;
      horaSalidaInput.value = horaSalida;
      badge.textContent = horaEntrada + ' - ' + horaSalida;
    });
    
    this.mostrarAlertaToast('Horarios actualizados en todos los días', 'info');
  },

  /**
   * Aplica descripción por defecto a todos los días no modificados
   */
  aplicarDescripcionDefecto() {
    const descripcion = document.getElementById('descripcionDefecto').value;
    
    document.querySelectorAll('.calendar-day:not(.empty)').forEach(dayElement => {
      const descripcionInput = dayElement.querySelector('.descripcion');
      descripcionInput.value = descripcion;
    });
    
    this.mostrarAlertaToast('Descripción actualizada en todos los días', 'info');
  },

  /**
   * Guarda todos los horarios del mes
   */
  async guardarMensual() {
    const calendarioDays = document.querySelectorAll('.calendar-day:not(.empty)');

    if (calendarioDays.length === 0) {
      this.mostrarAlertaToast('Primero genera el calendario', 'warning');
      return;
    }

    const programaciones = [];

    // ===== Construir array de programaciones =====
    calendarioDays.forEach(dayElement => {
      const fecha = dayElement.dataset.fecha;

      const horaEntradaInput = dayElement.querySelector('.hora-entrada');
      const horaSalidaInput = dayElement.querySelector('.hora-salida');
      const horasExtraInput = dayElement.querySelector('.horas-extra');
      const tipoDiaSelect = dayElement.querySelector('.tipo-dia');
      const descripcionInput = dayElement.querySelector('.descripcion');

      if (!horaEntradaInput || !horaSalidaInput) {
        console.warn('Elementos no encontrados para fecha:', fecha);
        return;
      }

      const horaEntrada = horaEntradaInput.value + ':00';
      const horaSalida = horaSalidaInput.value + ':00';
      const horasExtra = parseFloat(horasExtraInput?.value || 0);
      const tipoDia = tipoDiaSelect?.value || 'normal';
      const descripcion = descripcionInput?.value || '';

      programaciones.push({
        idUsuario: window.empleadoSeleccionado.idusuarios,
        idSupervisor: window.supervisorActual,
        fecha,
        horaEntrada,
        horaSalida,
        horasExtra,
        esDescanso: tipoDia === 'descanso',
        esDominical: tipoDia === 'dominical',
        descripcion: descripcion.trim() || null
      });
    });

    if (programaciones.length === 0) {
      this.mostrarAlertaToast('No hay horarios para guardar', 'warning');
      return;
    }

    console.log(`📅 Guardando ${programaciones.length} días...`);
    console.log('📦 Datos a guardar:', programaciones);

    const errores = [];
    let guardados = 0;

    this.mostrarAlertaToast(`Guardando ${programaciones.length} días...`, 'info');

    // ===== Guardar cada programación y capturar errores =====
    for (const prog of programaciones) {
      try {
        await window.API.post(`${window.API_BASE_URL}${window.ENDPOINTS.programacion}/guardar`, prog);
        guardados++;
        console.log(`✅ Guardado día ${prog.fecha}`);
      } catch (error) {
        // Capturar mensaje del backend de forma más limpia
        let mensajeError = 'Error desconocido';
        if (error.response && error.response.data) {
          mensajeError = error.response.data;
        } else if (error.message) {
          mensajeError = error.message;
        }

        // Extraer solo la parte esencial del error (sin stack traces)
        const mensajeCorto = mensajeError.split('\n')[0].substring(0, 100);
        
        errores.push(`${prog.fecha}: ${mensajeCorto}`);
        console.error(`❌ Error en ${prog.fecha}:`, mensajeError);

        // Marcar el día en rojo en el calendario
        const dayEl = document.querySelector(`.calendar-day[data-fecha="${prog.fecha}"]`);
        if (dayEl) {
          dayEl.classList.add('error-day');
          dayEl.title = `Error: ${mensajeCorto}`;
        }
      }
    }

    // ===== Mostrar resumen mejorado =====
    if (errores.length === 0) {
      this.mostrarAlertaToast(`Todos los días guardados correctamente (${guardados})`, 'success');
    } else {
      // Mostrar solo los primeros 3 errores
      const erroresParaMostrar = errores.slice(0, 3);
      const mensaje = `Guardados: ${guardados}, Errores: ${errores.length}`;
      
      this.mostrarAlertaToast(mensaje, 'danger', erroresParaMostrar);
      
      // Imprimir todos los errores en consola para referencia completa
      console.error('📋 RESUMEN COMPLETO DE ERRORES:');
      console.error(`   Total guardados: ${guardados}`);
      console.error(`   Total errores: ${errores.length}`);
      console.error('-----------------------------------');
      errores.forEach((error, index) => {
        console.error(`${index + 1}. ${error}`);
      });
      console.error('-----------------------------------');
    }

    // ===== Limpiar y recargar =====
    this.cancelarAsignacion();
    const idUsuario = document.getElementById('filtroIdUsuario')?.value;
    const year = document.getElementById('filtroYear')?.value;
    const month = document.getElementById('filtroMonth')?.value;
    
    if (idUsuario && year && month) {
      this.aplicarFiltros();
    }
  },

  /**
   * Guarda un horario individual
   * @param {Event} e - Evento del formulario
   */
  async guardar(e) {
    e.preventDefault();

    const fecha = document.getElementById('fechaHorario').value;
    const horaEntrada = document.getElementById('horaEntrada').value;
    const horaSalida = document.getElementById('horaSalida').value;
    const horasExtra = parseFloat(document.getElementById('horasExtra').value) || 0;
    const esDescanso = document.getElementById('esDescanso').value === 'true';
    const esDominical = document.getElementById('esDominical').value === 'true';
    const descripcion = document.getElementById('descripcionHorario').value;

    if (!fecha || !horaEntrada || !horaSalida) {
      this.mostrarAlertaToast('Complete todos los campos obligatorios (*)', 'warning');
      return;
    }

    if (!window.supervisorActual) {
      this.mostrarAlertaToast('Error: No se ha identificado el supervisor. Por favor, inicie sesión nuevamente.', 'danger');
      console.error('supervisorActual es null o undefined');
      return;
    }

    const horaEntradaCompleta = horaEntrada.includes(':') && horaEntrada.split(':').length === 2 
      ? `${horaEntrada}:00` 
      : horaEntrada;
    
    const horaSalidaCompleta = horaSalida.includes(':') && horaSalida.split(':').length === 2 
      ? `${horaSalida}:00` 
      : horaSalida;

    const datos = {
      idUsuario: window.empleadoSeleccionado.idusuarios,
      idSupervisor: window.supervisorActual,
      fecha,
      horaEntrada: horaEntradaCompleta,
      horaSalida: horaSalidaCompleta,
      horasExtra,
      esDescanso,
      esDominical,
      descripcion: descripcion?.trim() || null
    };

    console.log('📤 Datos a enviar:', JSON.stringify(datos, null, 2));

    try {
      const response = await window.API.post(`${window.API_BASE_URL}${window.ENDPOINTS.programacion}/guardar`, datos);
      console.log('✅ Respuesta del servidor:', response);
      this.mostrarAlertaToast('Horario guardado correctamente', 'success');
      
      // Guardar filtros actuales antes de cancelar
      const idUsuario = document.getElementById('filtroIdUsuario')?.value;
      const year = document.getElementById('filtroYear')?.value;
      const month = document.getElementById('filtroMonth')?.value;
      
      this.cancelarAsignacion();
      
      // Recargar los datos si hay filtros aplicados
      if (idUsuario && year && month) {
        console.log('🔄 Recargando calendario con filtros:', { idUsuario, year, month });
        
        // Restaurar valores de filtros (por si acaso se perdieron)
        document.getElementById('filtroIdUsuario').value = idUsuario;
        document.getElementById('filtroYear').value = year;
        document.getElementById('filtroMonth').value = month;
        
        // Recargar aplicando filtros
        this.aplicarFiltros();
      }
    } catch (error) {
      console.error('❌ Error completo:', error);    
      const mensajeError = error.message || 'Error desconocido al guardar';
      this.mostrarAlertaToast('Error al guardar: ' + mensajeError, 'danger');
    }
  },

  /**
   * Carga el formulario de edición de un horario
   * @param {number} id - ID de la programación a editar
   */
  async editar(id) {
    try {
      const horario = await window.API.get(`${window.API_BASE_URL}${window.ENDPOINTS.programacion}/${id}`);
      window.empleadoSeleccionado = horario.usuario;
      
      const resultado = document.getElementById('resultadoHorario');
      resultado.style.display = 'block';
      resultado.innerHTML = `
        <div class="card card-custom p-4 mb-4 employee-card fade-in">
          <h4 class="mb-3 text-warning">
            <i class="fas fa-edit me-2"></i>Editar Horario #${horario.idProgramacion}
          </h4>
          <div class="employee-info">
            <div class="info-item">
              <strong><i class="fas fa-id-card me-1"></i> Cédula</strong>
              <span>${horario.usuario.idusuarios}</span>
            </div>
            <div class="info-item">
              <strong><i class="fas fa-user me-1"></i> Nombre Completo</strong>
              <span>${horario.usuario.nombre} ${horario.usuario.apellido}</span>
            </div>
            <div class="info-item">
              <strong><i class="fas fa-envelope me-1"></i> Email</strong>
              <span>${horario.usuario.correo || 'N/A'}</span>
            </div>
          </div>
        </div>
        
        <div class="card card-custom">
          <div class="form-section">
            <h5><i class="fas fa-clock me-2"></i>Modificar Horario</h5>
            <form id="formEditarHorario">
              <input type="hidden" id="idProgramacionEditar" value="${horario.idProgramacion}"/>
              <div class="row g-3">
                <div class="col-md-6">
                  <label class="form-label"><i class="fas fa-calendar-day me-1"></i>Fecha *</label>
                  <input type="date" id="fechaHorarioEditar" class="form-control" value="${horario.fecha}" required/>
                </div>
                <div class="col-md-3">
                  <label class="form-label"><i class="fas fa-sign-in-alt me-1"></i>Hora entrada *</label>
                  <input type="time" id="horaEntradaEditar" class="form-control" value="${horario.horaEntrada}" required/>
                </div>
                <div class="col-md-3">
                  <label class="form-label"><i class="fas fa-sign-out-alt me-1"></i>Hora salida *</label>
                  <input type="time" id="horaSalidaEditar" class="form-control" value="${horario.horaSalida}" required/>
                </div>
                <div class="col-md-3">
                  <label class="form-label"><i class="fas fa-stopwatch me-1"></i>Horas extra</label>
                  <input type="number" id="horasExtraEditar" class="form-control" min="0" step="0.5" value="${horario.horasExtra || 0}"/>
                </div>
                <div class="col-md-3">
                  <label class="form-label"><i class="fas fa-bed me-1"></i>¿Es descanso?</label>
                  <select id="esDescansoEditar" class="form-select">
                    <option value="false" ${!horario.esDescanso ? 'selected' : ''}>No</option>
                    <option value="true" ${horario.esDescanso ? 'selected' : ''}>Sí</option>
                  </select>
                </div>
                <div class="col-md-3">
                  <label class="form-label"><i class="fas fa-church me-1"></i>¿Es dominical?</label>
                  <select id="esDominicalEditar" class="form-select">
                    <option value="false" ${!horario.esDominical ? 'selected' : ''}>No</option>
                    <option value="true" ${horario.esDominical ? 'selected' : ''}>Sí</option>
                  </select>
                </div>
                <div class="col-md-12">
                  <label class="form-label"><i class="fas fa-comment me-1"></i>Descripción</label>
                  <textarea id="descripcionHorarioEditar" class="form-control" rows="2">${horario.descripcion || ''}</textarea>
                </div>
              </div>
              <div class="mt-4 d-flex gap-2">
                <button type="submit" class="btn btn-warning">
                  <i class="fas fa-save me-2"></i>Actualizar Horario
                </button>
                <button type="button" class="btn btn-secondary" onclick="window.Horarios.cancelarAsignacion()">
                  <i class="fas fa-times me-2"></i>Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>
      `;

      document.getElementById('formEditarHorario').addEventListener('submit', (e) => this.actualizar(e));
      resultado.scrollIntoView({ behavior: 'smooth' });
    } catch (error) {
      this.mostrarAlertaToast('Error al cargar horario: ' + error.message, 'danger');
      console.error('Error:', error);
    }
  },

  /**
   * Actualiza un horario existente
   * @param {Event} e - Evento del formulario
   */
  async actualizar(e) {
    e.preventDefault();

    const id = document.getElementById('idProgramacionEditar').value;
    const fecha = document.getElementById('fechaHorarioEditar').value;
    const horaEntrada = document.getElementById('horaEntradaEditar').value;
    const horaSalida = document.getElementById('horaSalidaEditar').value;
    const horasExtra = parseFloat(document.getElementById('horasExtraEditar').value) || 0;
    const esDescanso = document.getElementById('esDescansoEditar').value === 'true';
    const esDominical = document.getElementById('esDominicalEditar').value === 'true';
    const descripcion = document.getElementById('descripcionHorarioEditar').value;

    const horaEntradaCompleta = horaEntrada.includes(':') && horaEntrada.split(':').length === 2 
      ? `${horaEntrada}:00` 
      : horaEntrada;
    
    const horaSalidaCompleta = horaSalida.includes(':') && horaSalida.split(':').length === 2 
      ? `${horaSalida}:00` 
      : horaSalida;

    const datos = {
      idProgramacion: id,
      idUsuario: window.empleadoSeleccionado.idusuarios,
      idSupervisor: window.supervisorActual,
      fecha,
      horaEntrada: horaEntradaCompleta,
      horaSalida: horaSalidaCompleta,
      horasExtra,
      esDescanso,
      esDominical,
      descripcion: descripcion?.trim() || null
    };

    console.log('📤 Datos de actualización:', JSON.stringify(datos, null, 2));

    try {
      await window.API.put(`${window.API_BASE_URL}${window.ENDPOINTS.programacion}/actualizar/${id}`, datos);
      this.mostrarAlertaToast('Horario actualizado correctamente', 'success');
      
      // Guardar filtros actuales antes de cancelar
      const idUsuario = document.getElementById('filtroIdUsuario')?.value;
      const year = document.getElementById('filtroYear')?.value;
      const month = document.getElementById('filtroMonth')?.value;
      
      this.cancelarAsignacion();
      
      // Recargar los datos si hay filtros aplicados
      if (idUsuario && year && month) {
        console.log('🔄 Recargando calendario con filtros:', { idUsuario, year, month });
        
        // Restaurar valores de filtros (por si acaso se perdieron)
        document.getElementById('filtroIdUsuario').value = idUsuario;
        document.getElementById('filtroYear').value = year;
        document.getElementById('filtroMonth').value = month;
        
        // Recargar aplicando filtros
        this.aplicarFiltros();
      }
    } catch (error) {
      console.error('❌ Error al actualizar:', error);
      this.mostrarAlertaToast('Error al actualizar: ' + error.message, 'danger');
    }
  },

  /**
   * Elimina un horario
   * @param {number} id - ID de la programación a eliminar
   */
  async eliminar(id) {
    if (!confirm('¿Está seguro de eliminar este horario?')) return;

    try {
      await window.API.delete(`${window.API_BASE_URL}${window.ENDPOINTS.programacion}/eliminar/${id}`);
      this.mostrarAlertaToast('Horario eliminado correctamente', 'success');
      
      // Guardar filtros actuales
      const idUsuario = document.getElementById('filtroIdUsuario')?.value;
      const year = document.getElementById('filtroYear')?.value;
      const month = document.getElementById('filtroMonth')?.value;
      
      // Recargar los datos si hay filtros aplicados
      if (idUsuario && year && month) {
        console.log('🔄 Recargando calendario después de eliminar');
        this.aplicarFiltros();
      }
    } catch (error) {
      this.mostrarAlertaToast('Error al eliminar: ' + error.message, 'danger');
      console.error('Error:', error);
    }
  },

  /**
   * Cancela la asignación y limpia el formulario
   */
  cancelarAsignacion() {
    const resultado = document.getElementById('resultadoHorario');
    if (resultado) {
      resultado.style.display = 'none';
      resultado.innerHTML = '';
    }
    
    // Mostrar nuevamente el card de búsqueda
    const searchCard = document.querySelector('.search-card');
    if (searchCard) searchCard.style.display = 'block';
    
    window.empleadoSeleccionado = null;
    
    const form = document.getElementById('formBuscarHorario');
    if (form) form.reset();
  },

  /**
   * Cambia la vista de los filtros
   */
  cambiarVista() {
    const vista = document.getElementById('filtroVista')?.value;
    const idContainer = document.getElementById('filtroIdContainer');
    const yearContainer = document.getElementById('filtroYearContainer');
    const monthContainer = document.getElementById('filtroMonthContainer');
    const tipoIdLabel = document.getElementById('tipoIdLabel');

    if (!vista) return;

    [idContainer, yearContainer, monthContainer].forEach(el => {
      if (el) el.style.display = 'none';
    });

    switch(vista) {
      case 'empleado':
        if (idContainer) idContainer.style.display = 'block';
        if (tipoIdLabel) tipoIdLabel.textContent = 'ID Empleado';
        break;
      case 'supervisor':
        if (idContainer) idContainer.style.display = 'block';
        if (tipoIdLabel) tipoIdLabel.textContent = 'ID Supervisor';
        break;
      case 'mes':
        if (idContainer) idContainer.style.display = 'block';
        if (yearContainer) yearContainer.style.display = 'block';
        if (monthContainer) monthContainer.style.display = 'block';
        if (tipoIdLabel) tipoIdLabel.textContent = 'ID Empleado';
        break;
    }
  },

  /**
   * Aplica los filtros seleccionados
   */
  async aplicarFiltros() {
      const idUsuario = document.getElementById('filtroIdUsuario')?.value;
      const year = document.getElementById('filtroYear')?.value;
      const month = document.getElementById('filtroMonth')?.value;
      const infoFiltros = document.getElementById('infoFiltros');
      const textoFiltros = document.getElementById('textoFiltros');

      if (!idUsuario || !year || !month) {
          this.mostrarAlertaToast('Complete todos los campos para buscar por mes', 'warning');
          return;
      }

      const nombreMes = document.querySelector(`#filtroMonth option[value="${month}"]`)?.textContent;

      // 🔍 Buscar automáticamente al empleado si no está seleccionado
      if (!window.empleadoSeleccionado || window.empleadoSeleccionado.idusuarios != idUsuario) {
          try {
              const urlEmpleado = `${window.API_BASE_URL}${window.ENDPOINTS.buscarUsuario}/${idUsuario}`;
              const response = await window.API.get(urlEmpleado);

              if (response.success && response.usuario) {
                  window.empleadoSeleccionado = response.usuario;
              } else {
                  window.empleadoSeleccionado = null;
                  this.mostrarAlertaToast('Empleado no encontrado. Se mostrará solo ID.', 'warning');
              }
          } catch (error) {
              console.error('Error al buscar empleado:', error);
              window.empleadoSeleccionado = null;
              this.mostrarAlertaToast('Error al obtener información del empleado', 'danger');
          }
      }

      // ⚡ Mostrar nombre y apellido si existe
      if (infoFiltros && textoFiltros) {
          if (window.empleadoSeleccionado) {
              const usuario = window.empleadoSeleccionado;
              textoFiltros.textContent = `Mostrando horarios de: ${usuario.nombre} ${usuario.apellido} - ${nombreMes} ${year}`;
          } else {
              textoFiltros.textContent = `Mostrando horarios del empleado ID: ${idUsuario} - ${nombreMes} ${year}`;
          }
          infoFiltros.style.display = 'block';
      }

      // Cargar los horarios desde la API
      const url = `${window.API_BASE_URL}${window.ENDPOINTS.programacion}/empleado/${idUsuario}/mes?year=${year}&month=${month}`;
      this.vistaActual = 'mes';
      this.cargarDesdeURL(url, { year, month, idUsuario });
  },

  limpiarFiltros() {
    // Limpiar campos de filtro
    const filtroIdUsuario = document.getElementById('filtroIdUsuario');
    const filtroYear = document.getElementById('filtroYear');
    const filtroMonth = document.getElementById('filtroMonth');
    const infoFiltros = document.getElementById('infoFiltros');
    const contenedorResultados = document.getElementById('contenedorResultados');

    if (filtroIdUsuario) filtroIdUsuario.value = '';
    
    // Restaurar al año actual
    const anioActual = new Date().getFullYear();
    if (filtroYear) filtroYear.value = anioActual;
    
    // Restaurar al mes actual
    const mesActual = new Date().getMonth() + 1;
    if (filtroMonth) filtroMonth.value = mesActual;

    // Ocultar información de filtros
    if (infoFiltros) infoFiltros.style.display = 'none';

    // Restaurar estado inicial del contenedor
    if (contenedorResultados) {
      contenedorResultados.innerHTML = `
        <div class="empty-state fade-in">
          <i class="fas fa-filter"></i>
          <h5>Seleccione un filtro para ver los horarios</h5>
          <p>Use los filtros superiores para buscar y visualizar horarios</p>
        </div>
      `;
    }

    // Limpiar datos actuales
    this.datosActuales = [];
    this.vistaActual = null;

    this.mostrarAlertaToast('Filtros limpiados correctamente', 'info');
    console.log('🧹 Filtros limpiados');
  },

  /**
   * Carga horarios desde una URL específica
   * @param {string} url - URL del endpoint
   * @param {Object} mesInfo - Información del mes si es vista mensual
   */
  async cargarDesdeURL(url, mesInfo = null) {
    const contenedor = document.getElementById('contenedorResultados');
    
    if (!contenedor) return;

    contenedor.innerHTML = `
      <div class="text-center py-5">
        <div class="spinner-border text-primary" role="status" style="width: 3rem; height: 3rem;">
          <span class="visually-hidden">Cargando...</span>
        </div>
        <p class="mt-3 text-muted">Cargando horarios...</p>
      </div>
    `;

    try {
      const data = await fetch(url).then(res => res.json());
      this.datosActuales = data || [];
      
      if (!data || data.length === 0) {
        contenedor.innerHTML = `
          <div class="empty-state fade-in">
            <i class="fas fa-inbox"></i>
            <h5>No se encontraron horarios</h5>
            <p>No hay horarios registrados con los filtros seleccionados</p>
          </div>
        `;
        return;
      }

      // Si es vista mensual, mostrar calendario
      if (mesInfo && this.vistaActual === 'mes') {
        this.mostrarVistaCalendario(data, mesInfo);
      } else {
        // Mostrar vista de tabla
        this.mostrarVistaTabla(data);
      }

    } catch (error) {
      contenedor.innerHTML = `
        <div class="empty-state fade-in">
          <i class="fas fa-exclamation-triangle" style="color: var(--danger-color);"></i>
          <h5>Error al cargar horarios</h5>
          <p>${error.message}</p>
        </div>
      `;
      console.error('Error:', error);
    }
  },

  /**
   * Muestra los horarios en formato de tabla
   * @param {Array} datos - Array de horarios
   */
  mostrarVistaTabla(datos) {
    const contenedor = document.getElementById('contenedorResultados');
    
    let html = `
      <div class="card card-custom fade-in">
        <div class="card-header d-flex justify-content-between align-items-center">
          <h5 class="mb-0">
            <i class="fas fa-list me-2"></i>Lista de Horarios
          </h5>
          <span class="badge bg-primary" style="font-size: 1rem; padding: 8px 16px;">
            ${datos.length} horario${datos.length !== 1 ? 's' : ''}
          </span>
        </div>
        <div class="card-body p-0">
          <div class="table-responsive">
            <table class="table table-hover mb-0">
              <thead>
                <tr>
                  <th>Empleado</th>
                  <th>Fecha</th>
                  <th>Hora Entrada</th>
                  <th>Hora Salida</th>
                  <th>Horas Extra</th>
                  <th>Tipo</th>
                  <th>Descripción</th>
                  <th class="text-center">Acciones</th>
                </tr>
              </thead>
              <tbody>
    `;

    datos.forEach(p => {
      const tipoLabels = [];
      if (p.esDescanso) tipoLabels.push('<span class="badge badge-rest">Descanso</span>');
      if (p.esDominical) tipoLabels.push('<span class="badge badge-sunday">Dominical</span>');
      if (tipoLabels.length === 0) tipoLabels.push('<span class="badge badge-normal">Normal</span>');

      html += `
        <tr>
          <td>
            <div>
              <strong>${p.usuario?.nombre || 'N/A'} ${p.usuario?.apellido || ''}</strong>
              <br>
              <small class="text-muted">ID: ${p.usuario?.idusuarios || 'N/A'}</small>
            </div>
          </td>
          <td>${window.Utils?.formatearFechaCorta(p.fecha) || p.fecha}</td>
          <td>
            <span class="badge bg-success">
              <i class="fas fa-clock me-1"></i>${p.horaEntrada || 'N/A'}
            </span>
          </td>
          <td>
            <span class="badge bg-danger">
              <i class="fas fa-clock me-1"></i>${p.horaSalida || 'N/A'}
            </span>
          </td>
          <td>
            ${p.horasExtra > 0 ? 
              `<span class="badge bg-warning text-dark">+${p.horasExtra}h</span>` : 
              '<span class="text-muted">-</span>'}
          </td>
          <td>${tipoLabels.join(' ')}</td>
          <td>
            <small class="text-muted">${p.descripcion || '<em>Sin descripción</em>'}</small>
          </td>
          <td class="text-center">
            <button 
              class="btn btn-warning btn-sm me-1" 
              onclick="window.Horarios.editar(${p.idProgramacion})"
              title="Editar">
              <i class="fas fa-edit"></i>
            </button>
          </td>
        </tr>
      `;
    });

    html += `
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    contenedor.innerHTML = html;
  },

  /**
   * Muestra los horarios en formato de calendario mensual
   * @param {Array} datos - Array de horarios
   * @param {Object} mesInfo - Información del mes {year, month, idUsuario}
   */
  mostrarVistaCalendario(datos, mesInfo) {
    const contenedor = document.getElementById('contenedorResultados');
    const mes = parseInt(mesInfo.month);
    const anio = parseInt(mesInfo.year);

    const primerDia = new Date(anio, mes - 1, 1);
    const ultimoDia = new Date(anio, mes, 0);
    const diasEnMes = ultimoDia.getDate();
    const primerDiaSemana = primerDia.getDay();

    // Crear mapa de horarios por fecha
    const horariosPorFecha = {};
    datos.forEach(h => {
      horariosPorFecha[h.fecha] = h;
    });

    let html = `
      <div class="card card-custom calendar-view-container fade-in">
        <div class="card-header" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white;">
          <h5 class="mb-0 text-white">
            <i class="fas fa-calendar me-2"></i>
            Calendario de Horarios - ${new Date(anio, mes - 1).toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })}
          </h5>
        </div>
        <div class="card-body">
          <div class="info-message">
            <i class="fas fa-info-circle me-2"></i>
            Haz clic en un día para editar su horario
          </div>
          
          <div class="calendar-month-grid">
            <div class="calendar-day-header">Lunes</div>
            <div class="calendar-day-header">Martes</div>
            <div class="calendar-day-header">Miércoles</div>
            <div class="calendar-day-header">Jueves</div>
            <div class="calendar-day-header">Viernes</div>
            <div class="calendar-day-header">Sábado</div>
            <div class="calendar-day-header">Domingo</div>
    `;

    let diaActual = 1;
    const primerDiaAjustado = primerDiaSemana === 0 ? 7 : primerDiaSemana;

    for (let semana = 0; semana < 6; semana++) {
      if (diaActual > diasEnMes) break;

      for (let dia = 1; dia <= 7; dia++) {
        if (semana === 0 && dia < primerDiaAjustado) {
          html += `<div class="calendar-day-cell empty-day"></div>`;
          continue;
        }

        if (diaActual > diasEnMes) {
          html += `<div class="calendar-day-cell empty-day"></div>`;
          continue;
        }

        const fechaISO = `${anio}-${String(mes).padStart(2, '0')}-${String(diaActual).padStart(2, '0')}`;
        const horario = horariosPorFecha[fechaISO];
        const esDomingo = new Date(anio, mes - 1, diaActual).getDay() === 0;

        let clases = 'calendar-day-cell';
        if (horario) {
          clases += ' has-schedule';
          if (horario.esDescanso) clases += ' is-rest';
          if (horario.esDominical) clases += ' is-sunday';
        }

        html += `
          <div class="${clases}" ${horario ? `onclick="window.Horarios.editar(${horario.idProgramacion})"` : ''}>
            <div class="day-number">${diaActual}</div>
        `;

        if (horario) {
          html += `
            <div class="day-schedule-info">
              <div class="schedule-time">
                <i class="fas fa-sign-in-alt"></i>
                ${horario.horaEntrada}
              </div>
              <div class="schedule-time">
                <i class="fas fa-sign-out-alt"></i>
                ${horario.horaSalida}
              </div>
              ${horario.horasExtra > 0 ? `
                <div class="schedule-time" style="background: #fff3e0;">
                  <i class="fas fa-stopwatch"></i>
                  +${horario.horasExtra}h extra
                </div>
              ` : ''}
              <span class="schedule-badge ${
                horario.esDescanso ? 'badge-rest' : 
                horario.esDominical ? 'badge-sunday' : 
                'badge-normal'
              }">
                ${horario.esDescanso ? 'Descanso' : 
                  horario.esDominical ? 'Dominical' : 
                  'Normal'}
              </span>
            </div>
          `;
        }

        html += `</div>`;
        diaActual++;
      }
    }

    html += `
          </div>
        </div>
      </div>
    `;

    contenedor.innerHTML = html;
  }
};

// Exponer módulo globalmente
if (typeof window !== 'undefined') {
  window.Horarios = HorariosSupervisorModule;
  console.log('✅ HorariosSupervisorModule expuesto como window.Horarios');
  console.log('   - Funciones disponibles:', Object.keys(window.Horarios));
}