package com.easyjob.easyjob.Controller;

import com.easyjob.easyjob.Model.Documento;
import com.easyjob.easyjob.Model.Usuario;
import com.easyjob.easyjob.Repository.DocumentoRepository;
import com.easyjob.easyjob.Repository.UsuarioRepository;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.File;
import java.io.IOException;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Controller
@RequestMapping("/documentos")
public class DocumentoController {

    @Autowired
    private DocumentoRepository documentoRepository;

    @Autowired
    private UsuarioRepository usuarioRepository;

    // ===============================
    // 1️⃣ EMPLEADO SUBE DOCUMENTO
    // ===============================
    @PostMapping("/subir")
    @ResponseBody
    public ResponseEntity<?> subirDocumento(
            @RequestParam("idUsuario") Long idUsuario,
            @RequestParam("nombreDocumento") String nombreDocumento,
            @RequestParam("archivo") MultipartFile archivo) {

        try {

            Optional<Usuario> usuarioOptional = usuarioRepository.findById(idUsuario);

            if (usuarioOptional.isEmpty()) {
                return ResponseEntity.badRequest().body("Usuario no encontrado");
            }

            // Crear nombre único para evitar duplicados
            String nombreArchivo = UUID.randomUUID() + "_" + archivo.getOriginalFilename();

            // Ruta donde se guardará (puedes cambiarla)
            String rutaCarpeta = "uploads/";
            File carpeta = new File(rutaCarpeta);
            if (!carpeta.exists()) {
                carpeta.mkdirs();
            }

            File destino = new File(rutaCarpeta + nombreArchivo);
            archivo.transferTo(destino);

            Documento documento = new Documento();
            documento.setUsuario(usuarioOptional.get());
            documento.setNombreDocumento(nombreDocumento);
            documento.setRutaArchivo(destino.getAbsolutePath());

            documentoRepository.save(documento);

            return ResponseEntity.ok("Documento subido correctamente");

        } catch (IOException e) {
            return ResponseEntity.internalServerError().body("Error al subir archivo");
        }
    }

    // ==========================================
    // 2️⃣ ADMINISTRADOR VE TODOS LOS DOCUMENTOS
    // ==========================================
    @GetMapping("/todos")
    @ResponseBody
    public List<Documento> listarTodos() {
        return documentoRepository.findAll();
    }

    // ==========================================
    // 3️⃣ ADMIN VE DOCUMENTOS POR USUARIO
    // ==========================================
    @GetMapping("/usuario/{idUsuario}")
    @ResponseBody
    public List<Documento> listarPorUsuario(@PathVariable Long idUsuario) {
        return documentoRepository.findByUsuario_Idusuarios(idUsuario);
    }

    // ==========================================
    // 4️⃣ ADMIN ELIMINA DOCUMENTO
    // ==========================================
    @DeleteMapping("/eliminar/{id}")
    @ResponseBody
    public ResponseEntity<?> eliminarDocumento(@PathVariable Integer id) {

        if (!documentoRepository.existsById(id)) {
            return ResponseEntity.badRequest().body("Documento no encontrado");
        }

        documentoRepository.deleteById(id);
        return ResponseEntity.ok("Documento eliminado");
    }
}
