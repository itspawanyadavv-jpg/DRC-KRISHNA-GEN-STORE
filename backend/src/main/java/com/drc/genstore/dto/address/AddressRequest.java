package com.drc.genstore.dto.address;

import jakarta.validation.constraints.*;

public record AddressRequest(
        @NotBlank String fullName,
        @NotBlank @Pattern(regexp = "^[0-9]{10}$", message = "Phone must be 10 digits") String phone,
        @NotBlank String line1,
        String line2,
        @NotBlank String city,
        @NotBlank @Pattern(regexp = "^[0-9]{6}$", message = "Pincode must be 6 digits") String pincode,
        @NotNull Double latitude,
        @NotNull Double longitude) {
}
