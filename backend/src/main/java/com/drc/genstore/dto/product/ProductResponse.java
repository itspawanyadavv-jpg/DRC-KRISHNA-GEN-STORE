package com.drc.genstore.dto.product;

import com.drc.genstore.entity.Product;
import com.drc.genstore.enums.StockStatus;

import java.math.BigDecimal;

public record ProductResponse(
        Long id,
        String name,
        String description,
        BigDecimal price,
        int stock,
        boolean inStock,
        String imageUrl,
        Long categoryId,
        String categoryName,
        int reorderLevel,
        String unit,
        StockStatus stockStatus) {

    public ProductResponse(Long id, String name, String description, BigDecimal price,
                           int stock, boolean inStock, String imageUrl,
                           Long categoryId, String categoryName) {
        this(id, name, description, price, stock, inStock, imageUrl, categoryId, categoryName, 10, "pcs",
                stock <= 0 ? StockStatus.OUT_OF_STOCK : (stock <= 10 ? StockStatus.LOW_STOCK : StockStatus.HEALTHY));
    }

    public static ProductResponse from(Product p) {
        return new ProductResponse(
                p.getId(),
                p.getName(),
                p.getDescription(),
                p.getPrice(),
                p.getStock(),
                p.getStock() > 0,
                p.getImageUrl(),
                p.getCategory() == null ? null : p.getCategory().getId(),
                p.getCategory() == null ? null : p.getCategory().getName(),
                p.getReorderLevel(),
                p.getUnit(),
                p.getStockStatus()
        );
    }
}
