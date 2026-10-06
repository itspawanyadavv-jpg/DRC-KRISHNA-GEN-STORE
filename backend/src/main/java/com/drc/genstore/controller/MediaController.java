package com.drc.genstore.controller;

import com.drc.genstore.exception.ApiException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.net.MalformedURLException;
import java.nio.file.*;
import java.util.*;

@RestController
@RequestMapping("/api/media")
public class MediaController {
    private static final Set<String> ALLOWED = Set.of("image/jpeg", "image/png", "image/webp", "image/heic",
            "image/heif");
    private final Path root;
    private final String publicBaseUrl;

    public MediaController(@Value("${media.upload-dir:./uploads}") String dir,
            @Value("${media.public-base-url:}") String publicBaseUrl) throws IOException {
        this.root = Paths.get(dir).toAbsolutePath().normalize();
        Files.createDirectories(root);
        this.publicBaseUrl = publicBaseUrl == null ? "" : publicBaseUrl.trim();
    }

    @PostMapping(value = "/images", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public Map<String, String> upload(@RequestParam("file") MultipartFile file) throws IOException {
        if (file == null || file.isEmpty())
            throw ApiException.badRequest("Image is required");
        if (file.getSize() > 5 * 1024 * 1024)
            throw ApiException.badRequest("Image must be 5 MB or smaller");
        String contentType = Optional.ofNullable(file.getContentType()).orElse("").toLowerCase(Locale.ROOT);
        if (!ALLOWED.contains(contentType))
            throw ApiException.badRequest("Only JPG, PNG, WEBP or HEIC images are supported");
        String ext = switch (contentType) {
            case "image/png" -> ".png";
            case "image/webp" -> ".webp";
            case "image/heic" -> ".heic";
            case "image/heif" -> ".heif";
            default -> ".jpg";
        };
        String name = UUID.randomUUID() + ext;
        Path target = root.resolve(name).normalize();
        if (!target.getParent().equals(root))
            throw ApiException.badRequest("Invalid file name");
        Files.copy(file.getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);
        String url = (publicBaseUrl.isBlank() ? "/uploads/" + name
                : publicBaseUrl.replaceAll("/$", "") + "/uploads/" + name);
        return Map.of("url", url, "name", name);
    }

    @GetMapping("/images/{name}")
    public ResponseEntity<Resource> get(@PathVariable String name) throws MalformedURLException {
        if (!name.matches("[A-Za-z0-9._-]+"))
            return ResponseEntity.badRequest().build();
        Path file = root.resolve(name).normalize();
        if (!file.getParent().equals(root) || !Files.exists(file))
            return ResponseEntity.notFound().build();
        Resource resource = new UrlResource(file.toUri());
        String type = "application/octet-stream";
        try {
            type = Optional.ofNullable(Files.probeContentType(file)).orElse(type);
        } catch (IOException ignored) {
        }
        return ResponseEntity.ok().contentType(MediaType.parseMediaType(type))
                .cacheControl(CacheControl.maxAge(java.time.Duration.ofDays(30)).cachePublic()).body(resource);
    }
}
