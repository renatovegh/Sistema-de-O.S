package com.vegh.osmanager.config;

import com.vegh.osmanager.service.FileStorageService;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class FileStorageWebConfig implements WebMvcConfigurer {
    private final FileStorageService fileStorageService;
    private final EvidenciaAccessInterceptor evidenciaAccessInterceptor;

    public FileStorageWebConfig(
        FileStorageService fileStorageService,
        EvidenciaAccessInterceptor evidenciaAccessInterceptor
    ) {
        this.fileStorageService = fileStorageService;
        this.evidenciaAccessInterceptor = evidenciaAccessInterceptor;
    }

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        registry.addResourceHandler("/uploads/**")
            .addResourceLocations(fileStorageService.getResourceLocation());
    }

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(evidenciaAccessInterceptor).addPathPatterns("/uploads/**");
    }
}
