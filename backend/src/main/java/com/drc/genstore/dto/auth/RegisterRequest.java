package com.drc.genstore.dto.auth;

import jakarta.validation.constraints.*;

public record RegisterRequest(
        @NotBlank String name,
        @NotBlank @Email String email,
        @Pattern(regexp = "^[0-9]{10}$", message = "Phone must be 10 digits") String phone,
        @NotBlank @Size(min = 8, message = "Password must be at least 8 characters") String password) {
}
