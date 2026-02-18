package com.easyjob.easyjob.Controller;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.when;
import static org.mockito.Mockito.verify;

import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.easyjob.easyjob.Model.Rol;
import com.easyjob.easyjob.Model.Sucursal;
import com.easyjob.easyjob.Model.Usuario;
import com.easyjob.easyjob.Repository.UsuarioRepository;

import jakarta.servlet.http.HttpSession;

@ExtendWith(MockitoExtension.class)
public class LoginControllerTest {

    @InjectMocks
    private LoginController loginController;

    @Mock
    private UsuarioRepository usuarioRepository;

    @Mock
    private HttpSession session;

    

    // 🧪 2️⃣ Correo sin @
    @Test
    void loginCorreoSinArroba() {

        String resultado = loginController.doLogin(
                "gomezoscar89outlook.com",   // ❌ sin @
                "1234",
                session);

        assertEquals("redirect:/login?error=Correo+inválido", resultado);
    }

    @Test
    void loginCorreoConArroba() {

        when(usuarioRepository.findByCorreo("gomezoscar89@outlook.com"))
                .thenReturn(Optional.empty()); // para que no falle después

        String resultado = loginController.doLogin(
                "gomezoscar89@outlook.com",
                "1234",
                session);

        assertEquals("redirect:/login?error=Correo+no+registrado", resultado);
    }


}
