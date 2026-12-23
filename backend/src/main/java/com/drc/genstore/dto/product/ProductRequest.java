package com.drc.genstore.dto.product;

import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.util.List;

public record ProductRequest(
        @NotBlank String name,
        String description,
        @NotNull @Positive BigDecimal price,
        @Positive BigDecimal mrp,
        @PositiveOrZero int stock,
        String imageUrl,
        Long categoryId,
        Integer reorderLevel,
        Integer maxStockLevel,
        String unit,
        String supplierName,
        List<VariantInput> variants) {

    public record VariantInput(
            Long id,
            @NotBlank String label,
            @NotNull @Positive BigDecimal price,
            @Positive BigDecimal mrp,
            @PositiveOrZero int stock) {}

    public ProductRequest(String name, String description, BigDecimal price, int stock, String imageUrl, Long categoryId) {
        this(name, description, price, null, stock, imageUrl, categoryId, 10, 100, "pcs", null, null);
    }
}
