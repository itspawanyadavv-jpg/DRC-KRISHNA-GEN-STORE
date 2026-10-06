package com.drc.genstore.dto.inventory;

import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;

public record InventorySettingsRequest(
        @PositiveOrZero Integer reorderLevel,
        @Positive Integer maxStockLevel,
        String unit,
        String supplierName
) {}
