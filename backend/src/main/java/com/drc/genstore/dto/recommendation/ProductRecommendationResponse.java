package com.drc.genstore.dto.recommendation;

import com.drc.genstore.entity.Product;

import java.math.BigDecimal;

public record ProductRecommendationResponse(
        Long productId,
        String name,
        String description,
        BigDecimal price,
        int stock,
        boolean inStock,
        String imageUrl,
        Long categoryId,
        String categoryName,
        String unit,
        double score,
        String reason
) {
    public static ProductRecommendationResponse from(Product p, double score, String reason) {
        return new ProductRecommendationResponse(
                p.getId(),
                p.getName(),
                p.getDescription(),
                p.getPrice(),
                p.getStock(),
                p.getStock() > 0,
                p.getImageUrl(),
                p.getCategory() == null ? null : p.getCategory().getId(),
                p.getCategory() == null ? null : p.getCategory().getName(),
                p.getUnit(),
                Math.round(score * 100.0) / 100.0,
                reason
        );
    }
}
