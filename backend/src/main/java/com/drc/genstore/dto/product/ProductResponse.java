package com.drc.genstore.dto.product;

import com.drc.genstore.entity.Product;
import com.drc.genstore.enums.StockStatus;

import java.math.BigDecimal;
import java.math.RoundingMode;

public record ProductResponse(
        Long id,
        String name,
        String description,
        BigDecimal price,
        BigDecimal mrp,
        int discountPercent,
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
        this(id, name, description, price, null, 0, stock, inStock, imageUrl, categoryId, categoryName, 10, "pcs",
                stock <= 0 ? StockStatus.OUT_OF_STOCK : (stock <= 10 ? StockStatus.LOW_STOCK : StockStatus.HEALTHY));
    }

    public static ProductResponse from(Product p) {
        int discount = 0;
        if (p.getMrp() != null && p.getPrice() != null && p.getMrp().compareTo(p.getPrice()) > 0) {
            discount = p.getMrp().subtract(p.getPrice())
                    .multiply(BigDecimal.valueOf(100))
                    .divide(p.getMrp(), 0, RoundingMode.HALF_UP)
                    .intValue();
        }
        return new ProductResponse(
                p.getId(),
                p.getName(),
                p.getDescription(),
                p.getPrice(),
                p.getMrp(),
                discount,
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
