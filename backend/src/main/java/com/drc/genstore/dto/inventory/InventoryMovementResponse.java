package com.drc.genstore.dto.inventory;

import com.drc.genstore.entity.InventoryMovement;
import com.drc.genstore.enums.StockMovementType;

import java.time.LocalDateTime;

public record InventoryMovementResponse(
        Long id,
        Long productId,
        String productName,
        StockMovementType movementType,
        int quantity,
        int previousStock,
        int newStock,
        String reason,
        Long orderId,
        String performedBy,
        LocalDateTime createdAt
) {
    public static InventoryMovementResponse from(InventoryMovement m) {
        return new InventoryMovementResponse(
                m.getId(),
                m.getProduct().getId(),
                m.getProduct().getName(),
                m.getMovementType(),
                m.getQuantity(),
                m.getPreviousStock(),
                m.getNewStock(),
                m.getReason(),
                m.getOrderId(),
                m.getPerformedBy(),
                m.getCreatedAt()
        );
    }
}
