package com.easyjob.easyjob.Service;

import com.easyjob.easyjob.Model.Documento;
import com.easyjob.easyjob.Model.Usuario;
import com.easyjob.easyjob.Repository.DocumentoRepository;
import com.easyjob.easyjob.Repository.UsuarioRepository;

import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
public class DocumentoService {

    @Autowired
    private DocumentoRepository documentoRepository;

    @Autowired
    private UsuarioRepository usuarioRepository;

    // ✅ INYECTAR LA RUTA DESDE application.properties
    @Value("${file.documentos-dir}")
    private String uploadDir;

    // ✅ INICIALIZAR Y VERIFICAR DIRECTORIO AL ARRANCAR
    @PostConstruct
    public void init() {
        File directory = new File(uploadDir);
        
        System.out.println("========================================");
        System.out.println("📁 CONFIGURACIÓN DE UPLOADS - DOCUMENTOS");
        System.out.println("   Ruta configurada: " + uploadDir);
        System.out.println("   Ruta absoluta: " + directory.getAbsolutePath());
        System.out.println("   ¿Existe?: " + directory.exists());
        System.out.println("========================================");
        
        // Crear directorio si no existe
        if (!directory.exists()) {
            boolean created = directory.mkdirs();
            if (created) {
                System.out.println("✅ Directorio creado exitosamente");
            } else {
                System.err.println("❌ No se pudo crear el directorio");
            }
        }
    }

    // =============================
    // EMPLEADO SUBE DOCUMENTO
    // =============================
    public Documento subirDocumento(Long idUsuario, String nombreDocumento, MultipartFile archivo) {

        Optional<Usuario> usuarioOptional = usuarioRepository.findById(idUsuario);

        if (usuarioOptional.isEmpty()) {
            throw new RuntimeException("Usuario no encontrado con ID: " + idUsuario);
        }

        // Validar que el archivo no esté vacío
        if (archivo.isEmpty()) {
            throw new RuntimeException("El archivo está vacío");
        }

        try {
            // Guardar archivo físico
            String nombreArchivoGuardado = guardarArchivo(archivo);

            // Crear registro en BD
            Documento documento = new Documento();
            documento.setUsuario(usuarioOptional.get());
            documento.setNombreDocumento(nombreDocumento);
            documento.setRutaArchivo(nombreArchivoGuardado); // ✅ Solo guardamos el nombre, no la ruta completa

            Documento guardado = documentoRepository.save(documento);
            
            System.out.println("✅ Documento registrado en BD:");
            System.out.println("   ID: " + guardado.getIdDocumento());
            System.out.println("   Usuario: " + usuarioOptional.get().getNombre());
            System.out.println("   Nombre: " + nombreDocumento);
            System.out.println("   Archivo: " + nombreArchivoGuardado);

            return guardado;

        } catch (IOException e) {
            System.err.println("❌ Error al guardar el archivo: " + e.getMessage());
            throw new RuntimeException("Error al guardar el archivo: " + e.getMessage());
        }
    }

    // =============================
    // ADMIN VE TODOS
    // =============================
    public List<Documento> listarTodos() {
        List<Documento> documentos = documentoRepository.findAll();
        System.out.println("📋 Listando todos los documentos: " + documentos.size() + " encontrados");
        return documentos;
    }

    // =============================
    // ADMIN VE POR USUARIO
    // =============================
    public List<Documento> listarPorUsuario(Long idUsuario) {
        List<Documento> documentos = documentoRepository.findByUsuario_Idusuarios(idUsuario);
        System.out.println("📋 Listando documentos del usuario " + idUsuario + ": " + documentos.size() + " encontrados");
        return documentos;
    }



    // =============================
    // MÉTODOS PRIVADOS DE MANEJO DE ARCHIVOS
    // =============================

    /**
     * Guarda un archivo en el sistema de archivos
     */
    private String guardarArchivo(MultipartFile archivo) throws IOException {
        // Crear directorio si no existe
        File directory = new File(uploadDir);
        if (!directory.exists()) {
            directory.mkdirs();
            System.out.println("📁 Directorio creado: " + directory.getAbsolutePath());
        }

        // Generar nombre único
        String nombreOriginal = archivo.getOriginalFilename();
        String extension = "";
        if (nombreOriginal != null && nombreOriginal.contains(".")) {
            extension = nombreOriginal.substring(nombreOriginal.lastIndexOf("."));
        }
        
        String nombreUnico = UUID.randomUUID().toString() + extension;
        
        // Guardar archivo usando Files.copy (más eficiente)
        Path destinoPath = Paths.get(uploadDir, nombreUnico);
        Files.copy(archivo.getInputStream(), destinoPath, StandardCopyOption.REPLACE_EXISTING);
        
        System.out.println("✅ Archivo guardado exitosamente:");
        System.out.println("   Nombre original: " + nombreOriginal);
        System.out.println("   Nombre único: " + nombreUnico);
        System.out.println("   Ruta completa: " + destinoPath.toString());
        System.out.println("   Tamaño: " + archivo.getSize() + " bytes");
        
        return nombreUnico;
    }

    /**
     * Obtiene el contenido de un archivo
     */
    public byte[] obtenerArchivo(String nombreArchivo) throws IOException {
        Path archivoPath = Paths.get(uploadDir, nombreArchivo);
        
        System.out.println("📥 Buscando archivo: " + archivoPath.toString());
        
        if (!Files.exists(archivoPath)) {
            System.err.println("❌ Archivo no encontrado: " + nombreArchivo);
            throw new IOException("Archivo no encontrado: " + nombreArchivo);
        }
        
        System.out.println("✅ Archivo encontrado, leyendo contenido...");
        return Files.readAllBytes(archivoPath);
    }

    /**
     * Elimina un archivo del sistema de archivos
     */
    private void eliminarArchivo(String nombreArchivo) throws IOException {
        if (nombreArchivo != null && !nombreArchivo.isEmpty()) {
            Path archivoPath = Paths.get(uploadDir, nombreArchivo);
            if (Files.exists(archivoPath)) {
                Files.delete(archivoPath);
                System.out.println("🗑️ Archivo físico eliminado: " + nombreArchivo);
            } else {
                System.out.println("⚠️ Archivo no existe en el sistema: " + nombreArchivo);
            }
        }
    }

    /**
     * Verifica si un archivo existe
     */
    public boolean existeArchivo(String nombreArchivo) {
        Path archivoPath = Paths.get(uploadDir, nombreArchivo);
        return Files.exists(archivoPath);
    }

    /**
     * Obtiene la ruta completa de un archivo
     */
    public String getRutaCompleta(String nombreArchivo) {
        return Paths.get(uploadDir, nombreArchivo).toString();
    }
}