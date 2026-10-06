package com.drc.genstore.dto.inventory;

import com.drc.genstore.enums.StockMovementType;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record StockAdjustmentRequest(
        @NotNull StockMovementType movementType,
        @Positive int quantity,
        String reason
) {}
