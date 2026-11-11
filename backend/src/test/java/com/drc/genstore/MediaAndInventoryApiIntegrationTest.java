package com.drc.genstore;

import com.drc.genstore.entity.Product;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import java.nio.file.Path;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class MediaAndInventoryApiIntegrationTest extends IntegrationTestSupport {

    @TempDir
    static Path tempUploadDir;

    @DynamicPropertySource
    static void mediaProps(DynamicPropertyRegistry registry) {
        registry.add("media.upload-dir", () -> tempUploadDir.toAbsolutePath().toString());
    }

    @Autowired
    private MockMvc mvc;

    @Autowired
    private ObjectMapper objectMapper;

    private String loginAsAdmin() throws Exception {
        String body = mvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"test-admin@test.local","password":"TestPass123"}
                                """))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();
        JsonNode json = objectMapper.readTree(body);
        return json.get("token").asText();
    }

    @Test
    void uploadImage_acceptsImageJpgMimeAndOctetStreamWithJpgExtension() throws Exception {
        String token = loginAsAdmin();

        MockMultipartFile jpgMimeFile = new MockMultipartFile(
                "file", "photo.jpg", "image/jpg", new byte[]{1, 2, 3, 4});
        mvc.perform(multipart("/api/media/images")
                        .file(jpgMimeFile)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.url").isString())
                .andExpect(jsonPath("$.name").isString());

        MockMultipartFile octetFile = new MockMultipartFile(
                "file", "camera.webp", "application/octet-stream", new byte[]{1, 2, 3, 4});
        mvc.perform(multipart("/api/media/images")
                        .file(octetFile)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.url").isString());

        MockMultipartFile invalidFile = new MockMultipartFile(
                "file", "notes.txt", "text/plain", "hello".getBytes());
        mvc.perform(multipart("/api/media/images")
                        .file(invalidFile)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").exists());
    }

    @Test
    void inventoryEndpoints_workOnBothPathsAndExposeFrontendAliases() throws Exception {
        Product p = newProduct(8);
        String token = loginAsAdmin();

        for (String path : new String[]{"/api/admin/inventory", "/api/admin/inventory/products"}) {
            mvc.perform(get(path)
                            .param("q", p.getName())
                            .header("Authorization", "Bearer " + token))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.content[0].id").value(p.getId()))
                    .andExpect(jsonPath("$.content[0].productId").value(p.getId()))
                    .andExpect(jsonPath("$.content[0].stock").value(8))
                    .andExpect(jsonPath("$.content[0].currentStock").value(8))
                    .andExpect(jsonPath("$.content[0].status").value("LOW_STOCK"))
                    .andExpect(jsonPath("$.content[0].stockStatus").value("LOW_STOCK"));
        }

        mvc.perform(get("/api/admin/inventory/summary")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.healthyStock").isNumber())
                .andExpect(jsonPath("$.lowStock").isNumber())
                .andExpect(jsonPath("$.outOfStock").isNumber())
                .andExpect(jsonPath("$.overstocked").isNumber());
    }
}

