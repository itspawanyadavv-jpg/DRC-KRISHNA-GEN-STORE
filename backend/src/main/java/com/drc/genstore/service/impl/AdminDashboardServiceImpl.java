package com.drc.genstore.service.impl;

import com.drc.genstore.dto.admin.AnalyticsResponse;
import com.drc.genstore.dto.admin.CustomerSummaryResponse;
import com.drc.genstore.dto.admin.DashboardResponse;
import com.drc.genstore.entity.Order;
import com.drc.genstore.entity.OrderItem;
import com.drc.genstore.entity.User;
import com.drc.genstore.enums.OrderStatus;
import com.drc.genstore.enums.PaymentStatus;
import com.drc.genstore.enums.Role;
import com.drc.genstore.repository.OrderRepository;
import com.drc.genstore.repository.ProductRepository;
import com.drc.genstore.repository.UserRepository;
import com.drc.genstore.service.AdminDashboardService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

@Service
public class AdminDashboardServiceImpl implements AdminDashboardService {
    private static final int LOW_STOCK_THRESHOLD = 5;
    private final OrderRepository orders;
    private final ProductRepository products;
    private final UserRepository users;

    public AdminDashboardServiceImpl(OrderRepository orders, ProductRepository products, UserRepository users) {
        this.orders = orders;
        this.products = products;
        this.users = users;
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

    @Override
    @Transactional(readOnly = true)
    public List<CustomerSummaryResponse> getCustomers() {
        List<Order> allOrders = orders.findAllByOrderByCreatedAtDesc();
        Map<Long, List<Order>> ordersByUser = new HashMap<>();
        for (Order o : allOrders) {
            if (o.getUser() != null) {
                ordersByUser.computeIfAbsent(o.getUser().getId(), k -> new ArrayList<>()).add(o);
            }
        }
        return users.findAll().stream()
                .filter(u -> u.getRole() == Role.CUSTOMER)
                .map(u -> {
                    List<Order> userOrders = ordersByUser.getOrDefault(u.getId(), List.of());
                    BigDecimal spent = userOrders.stream()
                            .filter(o -> o.getStatus() != OrderStatus.CANCELLED && o.getTotal() != null)
                            .map(Order::getTotal)
                            .reduce(BigDecimal.ZERO, BigDecimal::add);
                    LocalDateTime lastOrderAt = userOrders.isEmpty() ? null : userOrders.get(0).getCreatedAt();
                    return new CustomerSummaryResponse(
                            u.getId(),
                            u.getName(),
                            u.getEmail(),
                            u.getPhone(),
                            userOrders.size(),
                            spent,
                            lastOrderAt,
                            null
                    );
                })
                .sorted(Comparator.comparing(CustomerSummaryResponse::totalSpent).reversed())
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public AnalyticsResponse getAnalytics() {
        List<Order> allOrders = orders.findAllByOrderByCreatedAtDesc();
        BigDecimal totalRevenue = BigDecimal.ZERO;
        long validOrdersCount = 0;
        Map<String, Long> statusBreakdown = new LinkedHashMap<>();
        for (OrderStatus s : OrderStatus.values()) {
            statusBreakdown.put(s.name(), 0L);
        }

        LocalDate today = LocalDate.now();
        Map<LocalDate, BigDecimal> dailyRev = new LinkedHashMap<>();
        Map<LocalDate, Long> dailyOrd = new LinkedHashMap<>();
        for (int i = 6; i >= 0; i--) {
            LocalDate d = today.minusDays(i);
            dailyRev.put(d, BigDecimal.ZERO);
            dailyOrd.put(d, 0L);
        }

        Map<Long, long[]> productUnits = new HashMap<>();
        Map<Long, BigDecimal> productRev = new HashMap<>();
        Map<Long, String> productNames = new HashMap<>();

        for (Order o : allOrders) {
            statusBreakdown.merge(o.getStatus().name(), 1L, Long::sum);
            if (o.getStatus() != OrderStatus.CANCELLED) {
                BigDecimal orderTotal = o.getTotal() == null ? BigDecimal.ZERO : o.getTotal();
                totalRevenue = totalRevenue.add(orderTotal);
                validOrdersCount++;
                LocalDate orderDate = o.getCreatedAt().toLocalDate();
                if (dailyRev.containsKey(orderDate)) {
                    dailyRev.put(orderDate, dailyRev.get(orderDate).add(orderTotal));
                    dailyOrd.put(orderDate, dailyOrd.get(orderDate) + 1);
                }
                for (OrderItem item : o.getItems()) {
                    Long pid = item.getProduct().getId();
                    productNames.putIfAbsent(pid, item.getProductName());
                    productUnits.computeIfAbsent(pid, k -> new long[1])[0] += item.getQuantity();
                    BigDecimal line = item.getPrice().multiply(BigDecimal.valueOf(item.getQuantity()));
                    productRev.merge(pid, line, BigDecimal::add);
                }
            }
        }

        BigDecimal aov = validOrdersCount == 0
                ? BigDecimal.ZERO
                : totalRevenue.divide(BigDecimal.valueOf(validOrdersCount), 2, RoundingMode.HALF_UP);

        List<AnalyticsResponse.DailySales> dailySales = dailyRev.entrySet().stream()
                .map(e -> new AnalyticsResponse.DailySales(e.getKey().toString(), e.getValue(), dailyOrd.get(e.getKey())))
                .toList();

        List<AnalyticsResponse.TopProduct> topProducts = productUnits.entrySet().stream()
                .map(e -> new AnalyticsResponse.TopProduct(
                        e.getKey(),
                        productNames.get(e.getKey()),
                        e.getValue()[0],
                        productRev.getOrDefault(e.getKey(), BigDecimal.ZERO)))
                .sorted(Comparator.comparingLong(AnalyticsResponse.TopProduct::unitsSold).reversed())
                .limit(8)
                .toList();

        long totalCustomers = users.findAll().stream().filter(u -> u.getRole() == Role.CUSTOMER).count();

        return new AnalyticsResponse(
                totalRevenue,
                allOrders.size(),
                totalCustomers,
                aov,
                dailySales,
                topProducts,
                statusBreakdown
        );
    }
}
