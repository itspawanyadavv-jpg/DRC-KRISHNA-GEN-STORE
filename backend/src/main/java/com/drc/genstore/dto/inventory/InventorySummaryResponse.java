package com.drc.genstore.dto.inventory;

import java.math.BigDecimal;

public record InventorySummaryResponse(
        long totalProducts,
        long healthyCount,
        long lowStockCount,
        long outOfStockCount,
        long overstockedCount,
        BigDecimal totalStockValue
) {}
