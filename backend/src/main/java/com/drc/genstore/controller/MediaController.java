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
    private static final long MAX_FILE_BYTES = 10L * 1024 * 1024;
    private static final Map<String, String> CONTENT_TYPE_EXTENSIONS = Map.ofEntries(
            Map.entry("image/jpeg", ".jpg"),
            Map.entry("image/jpg", ".jpg"),
            Map.entry("image/pjpeg", ".jpg"),
            Map.entry("image/png", ".png"),
            Map.entry("image/x-png", ".png"),
            Map.entry("image/webp", ".webp"),
            Map.entry("image/heic", ".heic"),
            Map.entry("image/heif", ".heif"),
            Map.entry("image/gif", ".gif")
    );
    private static final Map<String, String> FILENAME_EXTENSIONS = Map.of(
            ".jpg", ".jpg",
            ".jpeg", ".jpg",
            ".png", ".png",
            ".webp", ".webp",
            ".heic", ".heic",
            ".heif", ".heif",
            ".gif", ".gif"
    );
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
        if (file.getSize() > MAX_FILE_BYTES)
            throw ApiException.badRequest("Image must be 10 MB or smaller");
        String ext = resolveExtension(file.getContentType(), file.getOriginalFilename());
        if (ext == null)
            throw ApiException.badRequest("Only JPG, PNG, WEBP, GIF or HEIC images are supported");
        String name = UUID.randomUUID() + ext;
        Path target = root.resolve(name).normalize();
        if (!target.getParent().equals(root))
            throw ApiException.badRequest("Invalid file name");
        Files.copy(file.getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);
        String url = (publicBaseUrl.isBlank() ? "/uploads/" + name
                : publicBaseUrl.replaceAll("/$", "") + "/uploads/" + name);
        return Map.of("url", url, "name", name);
    }

    private static String resolveExtension(String rawContentType, String originalFilename) {
        if (rawContentType != null) {
            String normalized = rawContentType.split(";")[0].trim().toLowerCase(Locale.ROOT);
            String ext = CONTENT_TYPE_EXTENSIONS.get(normalized);
            if (ext != null) return ext;
            if (!normalized.isEmpty() && !"application/octet-stream".equals(normalized)) {
                return null;
            }
        }
        if (originalFilename != null) {
            String lower = originalFilename.trim().toLowerCase(Locale.ROOT);
            int dot = lower.lastIndexOf('.');
            if (dot >= 0) {
                return FILENAME_EXTENSIONS.get(lower.substring(dot));
            }
        }
        return null;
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
