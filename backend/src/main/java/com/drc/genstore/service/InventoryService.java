package com.drc.genstore.service;

import com.drc.genstore.dto.inventory.*;
import com.drc.genstore.enums.StockMovementType;
import com.drc.genstore.enums.StockStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;

public interface InventoryService {

    InventorySummaryResponse getSummary();

    Page<ProductInventoryResponse> searchInventory(String q, StockStatus status, Long categoryId, String sortBy, Pageable pageable);

    List<ProductInventoryResponse> getLowStockProducts();

    ProductInventoryResponse adjustStock(Long productId, StockAdjustmentRequest req, String performedBy);

    ProductInventoryResponse updateSettings(Long productId, InventorySettingsRequest req);

    Page<InventoryMovementResponse> getProductMovements(Long productId, Pageable pageable);

    InventoryAnalyticsResponse getAnalytics();

    void recordStockMovement(Long productId, StockMovementType type, int quantity, String reason, Long orderId, String performedBy);
}
