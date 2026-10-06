package com.drc.genstore.dto.admin;

import java.math.BigDecimal;

public record DashboardResponse(
        BigDecimal todaySales,
        long todayOrders,
        long pendingOrders,
        long totalProducts,
        long lowStockProducts,
        long outOfStockProducts
) {}
