package com.drc.genstore;

import com.drc.genstore.dto.inventory.InventoryAnalyticsResponse;
import com.drc.genstore.dto.inventory.InventorySummaryResponse;
import com.drc.genstore.dto.inventory.ProductInventoryResponse;
import com.drc.genstore.dto.inventory.StockAdjustmentRequest;
import com.drc.genstore.entity.Product;
import com.drc.genstore.entity.User;
import com.drc.genstore.enums.PaymentMethod;
import com.drc.genstore.enums.StockMovementType;
import com.drc.genstore.enums.StockStatus;
import com.drc.genstore.repository.InventoryMovementRepository;
import com.drc.genstore.service.InventoryService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class InventoryIntegrationTest extends IntegrationTestSupport {

    @Autowired
    private InventoryService inventoryService;

    @Autowired
    private InventoryMovementRepository movements;

    @Test
    void placingOrder_recordsSaleStockMovement_andRestoresOnCancel() {
        Product product = newProduct(20);
        User customer = newCustomer();

        // 1. Place order for 5 units
        var orderResponse = placeOrder(customer, product, 5, PaymentMethod.COD);
        assertEquals(15, stockOf(product), "Stock should decrease to 15");

        // Verify movement history
        var prodMovements = movements.findByProductIdOrderByCreatedAtDesc(product.getId(), null).getContent();
        assertFalse(prodMovements.isEmpty(), "Should record stock movement");
        var latestMovement = prodMovements.get(0);
        assertEquals(StockMovementType.SALE, latestMovement.getMovementType());
        assertEquals(5, latestMovement.getQuantity());
        assertEquals(20, latestMovement.getPreviousStock());
        assertEquals(15, latestMovement.getNewStock());
        assertEquals(orderResponse.id(), latestMovement.getOrderId());

        // 2. Cancel order
        orderService.cancelMyOrder(customer, orderResponse.id());
        assertEquals(20, stockOf(product), "Stock should be restored to 20");

        var updatedMovements = movements.findByProductIdOrderByCreatedAtDesc(product.getId(), null).getContent();
        var cancelMovement = updatedMovements.get(0);
        assertEquals(StockMovementType.CANCELLED_ORDER, cancelMovement.getMovementType());
        assertEquals(5, cancelMovement.getQuantity());
        assertEquals(15, cancelMovement.getPreviousStock());
        assertEquals(20, cancelMovement.getNewStock());
    }

    @Test
    void manualStockAdjustment_updatesStockAndLogsMovement() {
        Product product = newProduct(10);

        // Stock in 15 units
        ProductInventoryResponse res1 = inventoryService.adjustStock(
                product.getId(),
                new StockAdjustmentRequest(StockMovementType.STOCK_IN, 15, "Replenishment from supplier"),
                "admin@store.local"
        );
        assertEquals(25, res1.stock());
        assertEquals(25, stockOf(product));

        // Damage write-off 3 units
        ProductInventoryResponse res2 = inventoryService.adjustStock(
                product.getId(),
                new StockAdjustmentRequest(StockMovementType.DAMAGED, 3, "Dropped container"),
                "admin@store.local"
        );
        assertEquals(22, res2.stock());
        assertEquals(22, stockOf(product));

        // Physical recount (ADJUSTMENT to 20)
        ProductInventoryResponse res3 = inventoryService.adjustStock(
                product.getId(),
                new StockAdjustmentRequest(StockMovementType.ADJUSTMENT, 20, "Cycle count adjustment"),
                "admin@store.local"
        );
        assertEquals(20, res3.stock());
        assertEquals(20, stockOf(product));
    }

    @Test
    void lowStockDetection_andSmartReorderCalculations() {
        Product p = newProduct(5); // stock 5
        p.setReorderLevel(10);
        p.setMaxStockLevel(50);
        products.save(p);

        List<ProductInventoryResponse> lowStockList = inventoryService.getLowStockProducts();
        boolean found = lowStockList.stream().anyMatch(item -> item.id().equals(p.getId()));
        assertTrue(found, "Product with stock 5 <= reorderLevel 10 must appear in low-stock list");

        ProductInventoryResponse item = lowStockList.stream().filter(x -> x.id().equals(p.getId())).findFirst().orElseThrow();
        assertEquals(StockStatus.LOW_STOCK, item.status());
        assertTrue(item.suggestedReorderQuantity() > 0, "Suggested reorder should be > 0 when stock <= reorderLevel");
    }

    @Test
    void inventorySummary_andAnalytics_returnAccurateAggregates() {
        InventorySummaryResponse summary = inventoryService.getSummary();
        assertNotNull(summary);
        assertTrue(summary.totalProducts() > 0);

        InventoryAnalyticsResponse analytics = inventoryService.getAnalytics();
        assertNotNull(analytics);
        assertNotNull(analytics.salesTrends());
        assertEquals(30, analytics.salesTrends().size(), "30-day breakdown expected");
    }
}
