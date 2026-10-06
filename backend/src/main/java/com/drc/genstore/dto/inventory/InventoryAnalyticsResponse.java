package com.drc.genstore.dto.inventory;

import java.math.BigDecimal;
import java.util.List;

public record InventoryAnalyticsResponse(
        BigDecimal last30DaysRevenue,
        BigDecimal last7DaysRevenue,
        BigDecimal todayRevenue,
        double averageDailyStoreRevenue,
        List<DailySalesPoint> salesTrends,
        List<ProductVelocityItem> fastMovingProducts,
        List<ProductVelocityItem> slowMovingProducts,
        List<ProductVelocityItem> deadStockProducts,
        List<StockoutRiskItem> stockoutRiskProducts
) {
    public record DailySalesPoint(String date, BigDecimal revenue, int orderCount) {}
    public record ProductVelocityItem(Long productId, String productName, int unitsSold, double avgDailySales, int currentStock) {}
    public record StockoutRiskItem(Long productId, String productName, int currentStock, double avgDailySales, double estimatedDaysRemaining, int suggestedReorder) {}
}
