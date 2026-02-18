package com.easyjob.easyjob.Controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.*;

import com.easyjob.easyjob.Model.Programacion;
import com.easyjob.easyjob.Model.Usuario;
import com.easyjob.easyjob.Service.ProgramacionService;
import com.easyjob.easyjob.Observer.SupervisorObserver;
import com.easyjob.easyjob.Observer.SupervisorObserver.Notificacion;
import com.easyjob.easyjob.Repository.UsuarioRepository;

import jakarta.servlet.http.HttpSession;
import java.util.List;
import java.util.Map;

@Controller
public class SupervisorController {

    @Autowired
    private ProgramacionService programacionService;

    @Autowired
    private UsuarioRepository usuarioRepository;

    @Autowired
    private SupervisorObserver supervisorObserver;

    // ========================= DASHBOARD ==============================
    @GetMapping("/dashboard_supervisor")
    public String dashboardSupervisor(HttpSession session, Model model) {

        Usuario usuario = (Usuario) session.getAttribute("usuarioLogueado");

        if (usuario == null || !"Supervisor".equalsIgnoreCase(usuario.getRol().getTipo_rol())) {
            return "redirect:/login?error=Debe+iniciar+sesión+como+Supervisor";
        }

        // 🔥 Obtener solo empleados de la zona del supervisor
        List<Usuario> empleadosZona = usuarioRepository.findByZonaSupervisor(usuario.getIdusuarios());
        model.addAttribute("empleadosZona", empleadosZona);

        // 🧍 Datos básicos del supervisor
        model.addAttribute("usuario", usuario);
        model.addAttribute("usuarioId", usuario.getIdusuarios());
        model.addAttribute("usuarioNombre", usuario.getNombre());
        model.addAttribute("usuarioApellido", usuario.getApellido());
        model.addAttribute("usuarioCorreo", usuario.getCorreo());

        // 🔔 Notificaciones no leídas
        int notificacionesNoLeidas = supervisorObserver.contarNoLeidas(usuario.getIdusuarios());
        model.addAttribute("notificacionesNoLeidas", notificacionesNoLeidas);

        return "dashboard_supervisor";
    }

    // ========================= VER HORARIOS ==============================
    @GetMapping("/supervisor/horarios")
    public String verHorariosSupervisor(HttpSession session, Model model) {

        Usuario usuario = (Usuario) session.getAttribute("usuarioLogueado");

        if (usuario == null || !"Supervisor".equalsIgnoreCase(usuario.getRol().getTipo_rol())) {
            return "redirect:/login?error=Debe+iniciar+sesión+como+Supervisor";
        }

        List<Programacion> programaciones = programacionService.listarPorSupervisor(usuario.getIdusuarios());

        model.addAttribute("programaciones", programaciones);
        model.addAttribute("usuario", usuario);
        model.addAttribute("totalHorarios", programaciones.size());

        return "horarios_supervisor";
    }

    // ========================= NOTIFICACIONES ==============================
    @GetMapping("/supervisor/notificaciones")
    public String verNotificaciones(HttpSession session, Model model) {

        Usuario usuario = (Usuario) session.getAttribute("usuarioLogueado");

        if (usuario == null || !"Supervisor".equalsIgnoreCase(usuario.getRol().getTipo_rol())) {
            return "redirect:/login?error=Debe+iniciar+sesión+como+Supervisor";
        }

        List<Notificacion> notificaciones = supervisorObserver.obtenerNotificaciones(usuario.getIdusuarios());
        int noLeidas = supervisorObserver.contarNoLeidas(usuario.getIdusuarios());

        model.addAttribute("notificaciones", notificaciones);
        model.addAttribute("totalNotificaciones", notificaciones.size());
        model.addAttribute("notificacionesNoLeidas", noLeidas);
        model.addAttribute("usuario", usuario);

        return "notificaciones_supervisor";
    }

    // ========================= API: NOTIFICACIONES (AJAX) ==============================
    @GetMapping("/api/supervisor/notificaciones")
    @ResponseBody
    public ResponseEntity<?> obtenerNotificaciones(HttpSession session) {

        Usuario usuario = (Usuario) session.getAttribute("usuarioLogueado");

        if (usuario == null || !"Supervisor".equalsIgnoreCase(usuario.getRol().getTipo_rol())) {
            return ResponseEntity.status(403).body(Map.of("error", "No autorizado"));
        }

        List<Notificacion> notificaciones = supervisorObserver.obtenerNotificaciones(usuario.getIdusuarios());
        int noLeidas = supervisorObserver.contarNoLeidas(usuario.getIdusuarios());

        return ResponseEntity.ok(Map.of(
                "notificaciones", notificaciones,
                "total", notificaciones.size(),
                "noLeidas", noLeidas
        ));
    }

    // ========================= API: MARCAR UNA NOTIFICACIÓN ==============================
    @PostMapping("/api/supervisor/notificaciones/leer")
    @ResponseBody
    public ResponseEntity<?> marcarComoLeida(
            @RequestParam int indice,
            HttpSession session) {

        Usuario usuario = (Usuario) session.getAttribute("usuarioLogueado");

        if (usuario == null || !"Supervisor".equalsIgnoreCase(usuario.getRol().getTipo_rol())) {
            return ResponseEntity.status(403).body(Map.of("error", "No autorizado"));
        }

        supervisorObserver.marcarComoLeida(usuario.getIdusuarios(), indice);

        return ResponseEntity.ok(Map.of(
                "mensaje", "Notificación marcada como leída",
                "noLeidas", supervisorObserver.contarNoLeidas(usuario.getIdusuarios())
        ));
    }

    // ========================= API: MARCAR TODAS ==============================
    @PostMapping("/api/supervisor/notificaciones/leer-todas")
    @ResponseBody
    public ResponseEntity<?> marcarTodasComoLeidas(HttpSession session) {

        Usuario usuario = (Usuario) session.getAttribute("usuarioLogueado");

        if (usuario == null || !"Supervisor".equalsIgnoreCase(usuario.getRol().getTipo_rol())) {
            return ResponseEntity.status(403).body(Map.of("error", "No autorizado"));
        }

        supervisorObserver.marcarTodasComoLeidas(usuario.getIdusuarios());

        return ResponseEntity.ok(Map.of(
                "mensaje", "Todas las notificaciones marcadas como leídas",
                "noLeidas", 0
        ));
    }
}
