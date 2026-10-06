package com.drc.genstore.dto.product;

import jakarta.validation.constraints.*;

import java.math.BigDecimal;

public record ProductRequest(
        @NotBlank String name,
        String description,
        @NotNull @Positive BigDecimal price,
        @PositiveOrZero int stock,
        String imageUrl,
        Long categoryId,
        Integer reorderLevel,
        Integer maxStockLevel,
        String unit,
        String supplierName) {

    public ProductRequest(String name, String description, BigDecimal price, int stock, String imageUrl, Long categoryId) {
        this(name, description, price, stock, imageUrl, categoryId, 10, 100, "pcs", null);
    }
}
