package com.drc.genstore.controller;

import com.drc.genstore.dto.inventory.*;
import com.drc.genstore.entity.User;
import com.drc.genstore.enums.StockStatus;
import com.drc.genstore.service.InventoryService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/inventory")
public class InventoryController {

    private final InventoryService inventory;

    public InventoryController(InventoryService inventory) {
        this.inventory = inventory;
    }

    @GetMapping("/summary")
    public InventorySummaryResponse getSummary() {
        return inventory.getSummary();
    }

    @GetMapping({"", "/products"})
    public Page<ProductInventoryResponse> searchInventory(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) StockStatus status,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false, defaultValue = "name_asc") String sortBy,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        size = Math.min(Math.max(size, 1), 100);
        return inventory.searchInventory(q, status, categoryId, sortBy, PageRequest.of(Math.max(page, 0), size));
    }

    @GetMapping("/low-stock")
    public List<ProductInventoryResponse> getLowStockProducts() {
        return inventory.getLowStockProducts();
    }

    @PostMapping("/{productId}/adjust")
    public ProductInventoryResponse adjustStock(
            @PathVariable Long productId,
            @Valid @RequestBody StockAdjustmentRequest req,
            @AuthenticationPrincipal User user) {
        String performedBy = user != null ? user.getEmail() : "ADMIN";
        return inventory.adjustStock(productId, req, performedBy);
    }

    @PutMapping("/{productId}/settings")
    public ProductInventoryResponse updateSettings(
            @PathVariable Long productId,
            @Valid @RequestBody InventorySettingsRequest req) {
        return inventory.updateSettings(productId, req);
    }

    @GetMapping("/{productId}/movements")
    public Page<InventoryMovementResponse> getMovements(
            @PathVariable Long productId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        size = Math.min(Math.max(size, 1), 100);
        return inventory.getProductMovements(productId, PageRequest.of(Math.max(page, 0), size));
    }

    @GetMapping("/analytics")
    public InventoryAnalyticsResponse getAnalytics() {
        return inventory.getAnalytics();
    }
}
