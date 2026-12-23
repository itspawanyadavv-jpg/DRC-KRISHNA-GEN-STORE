package com.drc.genstore.dto.product;

import com.drc.genstore.entity.Product;
import com.drc.genstore.entity.ProductVariant;
import com.drc.genstore.enums.StockStatus;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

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
        StockStatus stockStatus,
        List<VariantResponse> variants) {

    public record VariantResponse(
            Long id,
            String label,
            BigDecimal price,
            BigDecimal mrp,
            int discountPercent,
            int stock,
            boolean inStock) {

        public static VariantResponse from(ProductVariant v) {
            return new VariantResponse(
                    v.getId(),
                    v.getLabel(),
                    v.getPrice(),
                    v.getMrp(),
                    computeDiscount(v.getPrice(), v.getMrp()),
                    v.getStock(),
                    v.getStock() > 0
            );
        }
    }

    public ProductResponse(Long id, String name, String description, BigDecimal price,
                           int stock, boolean inStock, String imageUrl,
                           Long categoryId, String categoryName) {
        this(id, name, description, price, null, 0, stock, inStock, imageUrl, categoryId, categoryName, 10, "pcs",
                stock <= 0 ? StockStatus.OUT_OF_STOCK : (stock <= 10 ? StockStatus.LOW_STOCK : StockStatus.HEALTHY),
                List.of());
    }

    private static int computeDiscount(BigDecimal price, BigDecimal mrp) {
        if (mrp != null && price != null && mrp.compareTo(price) > 0) {
            return mrp.subtract(price)
                    .multiply(BigDecimal.valueOf(100))
                    .divide(mrp, 0, RoundingMode.HALF_UP)
                    .intValue();
        }
        return 0;
    }

    public static ProductResponse from(Product p) {
        List<VariantResponse> variantList = p.getVariants() == null ? List.of() : p.getVariants().stream()
                .filter(ProductVariant::isActive)
                .map(VariantResponse::from)
                .toList();
        return new ProductResponse(
                p.getId(),
                p.getName(),
                p.getDescription(),
                p.getPrice(),
                p.getMrp(),
                computeDiscount(p.getPrice(), p.getMrp()),
                p.getStock(),
                p.getStock() > 0,
                p.getImageUrl(),
                p.getCategory() == null ? null : p.getCategory().getId(),
                p.getCategory() == null ? null : p.getCategory().getName(),
                p.getReorderLevel(),
                p.getUnit(),
                p.getStockStatus(),
                variantList
        );
    }
}
