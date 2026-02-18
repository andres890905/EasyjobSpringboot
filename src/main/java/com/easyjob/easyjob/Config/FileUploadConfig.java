package com.easyjob.easyjob.Config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.io.File;
import java.nio.file.Paths;

@Configuration
public class FileUploadConfig implements WebMvcConfigurer {

    @Value("${file.upload-dir}")
    private String uploadDir;

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        // Obtener ruta absoluta desde la ruta relativa
        File directory = new File(uploadDir);
        String absolutePath = directory.getAbsolutePath();
        
        // Asegurar que termina con separador
        if (!absolutePath.endsWith(File.separator)) {
            absolutePath += File.separator;
        }
        
        System.out.println("========================================");
        System.out.println("🌐 CONFIGURACIÓN DE RECURSOS ESTÁTICOS");
        System.out.println("   Ruta relativa: " + uploadDir);
        System.out.println("   Ruta absoluta: " + absolutePath);
        System.out.println("   ¿Existe?: " + directory.exists());
        System.out.println("========================================");
        
        // Mapear /uploads/** a la carpeta física
        registry.addResourceHandler("/uploads/**")
                .addResourceLocations("file:" + absolutePath);
    }
}
