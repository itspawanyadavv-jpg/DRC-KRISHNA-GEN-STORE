package com.drc.genstore.dto.inventory;

import com.drc.genstore.entity.Product;
import com.drc.genstore.enums.StockStatus;
import com.fasterxml.jackson.annotation.JsonGetter;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record ProductInventoryResponse(
        Long id,
        String name,
        String description,
        BigDecimal price,
        int stock,
        int reservedQuantity,
        int availableQuantity,
        int reorderLevel,
        Integer maxStockLevel,
        String unit,
        String supplierName,
        StockStatus status,
        LocalDateTime lastRestockedAt,
        LocalDateTime lastStockMovementAt,
        String imageUrl,
        Long categoryId,
        String categoryName,
        double averageDailySales,
        double estimatedDaysUntilStockout,
        int suggestedReorderQuantity
) {
    @JsonGetter("productId")
    public Long productId() { return id; }

    @JsonGetter("currentStock")
    public int currentStock() { return stock; }

    @JsonGetter("stockStatus")
    public StockStatus stockStatus() { return status; }

    public static ProductInventoryResponse from(Product p, double avgDailySales, double daysUntilStockout, int suggestedReorder) {
        return new ProductInventoryResponse(
                p.getId(),
                p.getName(),
                p.getDescription(),
                p.getPrice(),
                p.getStock(),
                p.getReservedQuantity(),
                p.getAvailableQuantity(),
                p.getReorderLevel(),
                p.getMaxStockLevel(),
                p.getUnit(),
                p.getSupplierName(),
                p.getStockStatus(),
                p.getLastRestockedAt(),
                p.getLastStockMovementAt(),
                p.getImageUrl(),
                p.getCategory() == null ? null : p.getCategory().getId(),
                p.getCategory() == null ? null : p.getCategory().getName(),
                avgDailySales,
                daysUntilStockout,
                suggestedReorder
        );
    }
}
