package com.easyjob.easyjob.Controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;

import com.easyjob.easyjob.Model.Usuario;
import com.easyjob.easyjob.Repository.UsuarioRepository;
import com.easyjob.easyjob.Strategy.LoginStrategy;
import com.easyjob.easyjob.Strategy.LoginStrategyFactory;

import jakarta.servlet.http.HttpSession;

@Controller
public class LoginController {

    @Autowired
    private UsuarioRepository usuarioRepository;

    @GetMapping("/login")
    public String mostrarLogin(@RequestParam(required = false) String error,
                               @RequestParam(required = false) String logout,
                               Model model) {

        if (error != null) model.addAttribute("errorMensaje", error);
        if (logout != null) model.addAttribute("mensaje", "Sesión cerrada correctamente");

        return "login";
    }

    @PostMapping("/login")
    public String doLogin(@RequestParam String correo,
                          @RequestParam String password,
                          HttpSession session) {
    	if (!correo.contains("@")) {
    		System.out.println("❌ Correo no válido: " + correo);
            return "redirect:/login?error=Correo+inválido";
    	} else {
    	    System.out.println("✅ Correo válido: " + correo);
    	}
            
        
        Usuario usuario = usuarioRepository.findByCorreo(correo).orElse(null);

        if (usuario == null)
            return "redirect:/login?error=Correo+no+registrado";

        if (!usuario.getContrasena().equals(password))
            return "redirect:/login?error=Contraseña+incorrecta";

        if (!"ACTIVO".equalsIgnoreCase(usuario.getEstado()))
            return "redirect:/login?error=Usuario+inactivo.+Contacte+al+administrador";

        // Guardar usuario y sucursal en sesión
        session.setAttribute("usuarioLogueado", usuario);
        session.setAttribute("sucursalId", usuario.getSucursal().getId_sucursal());

        // Obtener rol
        String tipoRol = usuario.getRol().getTipo_rol();

        LoginStrategy strategy = LoginStrategyFactory.getStrategy(tipoRol, session);

        if (strategy == null)
            return "redirect:/login?error=Rol+no+válido";

        return strategy.redirigir(usuario);
    }

    @GetMapping("/logout")
    public String logout(HttpSession session) {
        session.invalidate();
        return "redirect:/login?logout=true";
    }
}
