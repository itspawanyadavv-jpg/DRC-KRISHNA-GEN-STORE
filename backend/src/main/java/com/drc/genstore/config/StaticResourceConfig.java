package com.drc.genstore.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class StaticResourceConfig implements WebMvcConfigurer {
    @Value("${media.upload-dir:./uploads}") String uploadDir;
    @Override public void addResourceHandlers(ResourceHandlerRegistry registry) {
        String location = new java.io.File(uploadDir).getAbsoluteFile().toURI().toString();
        registry.addResourceHandler("/uploads/**").addResourceLocations(location).setCachePeriod(2592000);
    }
}
