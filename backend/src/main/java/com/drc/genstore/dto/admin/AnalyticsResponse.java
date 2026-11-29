package com.drc.genstore.dto.admin;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

public record AnalyticsResponse(
        BigDecimal totalRevenue,
        long totalOrders,
        long totalCustomers,
        BigDecimal averageOrderValue,
        List<DailySales> dailySales,
        List<TopProduct> topProducts,
        Map<String, Long> statusBreakdown) {

    public record DailySales(String date, BigDecimal revenue, long orders) {
    }

    public record TopProduct(Long productId, String name, long unitsSold, BigDecimal revenue) {
    }
}
