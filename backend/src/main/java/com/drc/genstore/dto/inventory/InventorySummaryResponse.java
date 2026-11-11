package com.drc.genstore.dto.inventory;

import com.fasterxml.jackson.annotation.JsonGetter;

import java.math.BigDecimal;

public record InventorySummaryResponse(
        long totalProducts,
        long healthyCount,
        long lowStockCount,
        long outOfStockCount,
        long overstockedCount,
        BigDecimal totalStockValue
) {
    @JsonGetter("healthyStock")
    public long healthyStock() { return healthyCount; }

    @JsonGetter("lowStock")
    public long lowStock() { return lowStockCount; }

    @JsonGetter("outOfStock")
    public long outOfStock() { return outOfStockCount; }

    @JsonGetter("overstocked")
    public long overstocked() { return overstockedCount; }
}
