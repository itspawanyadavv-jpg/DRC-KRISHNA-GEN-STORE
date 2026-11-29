package com.drc.genstore.service.impl;

import com.drc.genstore.dto.admin.DashboardResponse;
import com.drc.genstore.enums.OrderStatus;
import com.drc.genstore.enums.PaymentStatus;
import com.drc.genstore.repository.OrderRepository;
import com.drc.genstore.repository.ProductRepository;
import com.drc.genstore.service.AdminDashboardService;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Service
public class AdminDashboardServiceImpl implements AdminDashboardService {
    private static final int LOW_STOCK_THRESHOLD = 5;
    private final OrderRepository orders;
    private final ProductRepository products;

    public AdminDashboardServiceImpl(OrderRepository orders, ProductRepository products) {
        this.orders = orders;
        this.products = products;
    }

    @Override
    public DashboardResponse getDashboard() {
        LocalDateTime startOfToday = LocalDate.now().atStartOfDay();
        BigDecimal todaySales = orders.sumSalesFrom(startOfToday, PaymentStatus.PAID);
        long todayOrders = orders.countByCreatedAtGreaterThanEqual(startOfToday);
        long pendingOrders = orders.countByStatus(OrderStatus.PLACED);
        long totalProducts = products.countByActiveTrue();
        long lowStockProducts = products.countByActiveTrueAndStockLessThanEqual(LOW_STOCK_THRESHOLD);
        long outOfStockProducts = products.countByActiveTrueAndStock(0);
        return new DashboardResponse(todaySales, todayOrders, pendingOrders, totalProducts, lowStockProducts, outOfStockProducts);
    }
}
