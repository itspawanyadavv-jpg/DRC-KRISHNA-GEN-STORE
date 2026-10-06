package com.drc.genstore.service.impl;

import com.drc.genstore.dto.inventory.*;
import com.drc.genstore.entity.InventoryMovement;
import com.drc.genstore.entity.Order;
import com.drc.genstore.entity.Product;
import com.drc.genstore.enums.OrderStatus;
import com.drc.genstore.enums.StockMovementType;
import com.drc.genstore.enums.StockStatus;
import com.drc.genstore.exception.ApiException;
import com.drc.genstore.exception.ProductNotFoundException;
import com.drc.genstore.repository.InventoryMovementRepository;
import com.drc.genstore.repository.OrderItemRepository;
import com.drc.genstore.repository.OrderRepository;
import com.drc.genstore.repository.ProductRepository;
import com.drc.genstore.service.InventoryService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class InventoryServiceImpl implements InventoryService {

    private final ProductRepository products;
    private final InventoryMovementRepository movements;
    private final OrderItemRepository orderItems;
    private final OrderRepository orders;

    public InventoryServiceImpl(ProductRepository products,
                                InventoryMovementRepository movements,
                                OrderItemRepository orderItems,
                                OrderRepository orders) {
        this.products = products;
        this.movements = movements;
        this.orderItems = orderItems;
        this.orders = orders;
    }

    @Override
    @Transactional(readOnly = true)
    public InventorySummaryResponse getSummary() {
        long total = products.countByActiveTrue();
        long healthy = products.countHealthy();
        long lowStock = products.countLowStock();
        long outOfStock = products.countOutOfStock();
        long overstocked = products.countOverstocked();
        BigDecimal totalValue = products.sumTotalStockValue();
        return new InventorySummaryResponse(total, healthy, lowStock, outOfStock, overstocked, totalValue);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<ProductInventoryResponse> searchInventory(String q, StockStatus status, Long categoryId,
                                                          String sortBy, Pageable pageable) {
        String query = (q == null || q.isBlank()) ? null : q.trim();
        String statusStr = (status == null) ? "ALL" : status.name();

        // Sort configuration
        Sort sort = Sort.by(Sort.Direction.ASC, "name");
        if ("stock_asc".equalsIgnoreCase(sortBy)) {
            sort = Sort.by(Sort.Direction.ASC, "stock");
        } else if ("stock_desc".equalsIgnoreCase(sortBy)) {
            sort = Sort.by(Sort.Direction.DESC, "stock");
        } else if ("restocked_desc".equalsIgnoreCase(sortBy)) {
            sort = Sort.by(Sort.Direction.DESC, "lastRestockedAt");
        }

        Pageable sortedPageable = PageRequest.of(pageable.getPageNumber(), pageable.getPageSize(), sort);
        Page<Product> page = products.searchInventory(query, categoryId, statusStr, sortedPageable);

        LocalDateTime since = LocalDateTime.now().minusDays(30);
        Map<Long, Integer> sales30d = fetchSalesMap(since);

        return page.map(p -> {
            int unitsSold = sales30d.getOrDefault(p.getId(), 0);
            double avgDaily = roundTwo(unitsSold / 30.0);
            double daysRemaining = calcDaysUntilStockout(p.getStock(), avgDaily);
            int suggestedReorder = calcSuggestedReorder(p, avgDaily);
            return ProductInventoryResponse.from(p, avgDaily, daysRemaining, suggestedReorder);
        });
    }

    @Override
    @Transactional(readOnly = true)
    public List<ProductInventoryResponse> getLowStockProducts() {
        List<Product> list = products.findLowStockProducts();
        LocalDateTime since = LocalDateTime.now().minusDays(30);
        Map<Long, Integer> sales30d = fetchSalesMap(since);

        return list.stream().map(p -> {
            int unitsSold = sales30d.getOrDefault(p.getId(), 0);
            double avgDaily = roundTwo(unitsSold / 30.0);
            double daysRemaining = calcDaysUntilStockout(p.getStock(), avgDaily);
            int suggestedReorder = calcSuggestedReorder(p, avgDaily);
            return ProductInventoryResponse.from(p, avgDaily, daysRemaining, suggestedReorder);
        }).toList();
    }

    @Override
    @Transactional
    public ProductInventoryResponse adjustStock(Long productId, StockAdjustmentRequest req, String performedBy) {
        Product p = products.findByIdForUpdate(productId)
                .orElseThrow(ProductNotFoundException::new);

        int oldStock = p.getStock();
        int newStock;
        int qtyChanged = req.quantity();
        LocalDateTime now = LocalDateTime.now();

        switch (req.movementType()) {
            case STOCK_IN -> {
                newStock = oldStock + req.quantity();
                p.setLastRestockedAt(now);
            }
            case STOCK_OUT, DAMAGED -> {
                if (oldStock < req.quantity()) {
                    throw ApiException.badRequest("Cannot deduct " + req.quantity() + ". Current stock is " + oldStock);
                }
                newStock = oldStock - req.quantity();
            }
            case RETURN -> {
                newStock = oldStock + req.quantity();
            }
            case ADJUSTMENT -> {
                // For ADJUSTMENT, req.quantity() is the actual recounted physical quantity
                newStock = req.quantity();
                qtyChanged = Math.abs(newStock - oldStock);
            }
            default -> throw ApiException.badRequest("Unsupported manual adjustment type: " + req.movementType());
        }

        p.setStock(newStock);
        p.setLastStockMovementAt(now);
        Product saved = products.save(p);

        InventoryMovement movement = new InventoryMovement(
                saved,
                req.movementType(),
                qtyChanged,
                oldStock,
                newStock,
                req.reason() == null || req.reason().isBlank() ? "Manual " + req.movementType().name() : req.reason().trim(),
                null,
                performedBy
        );
        movements.save(movement);

        LocalDateTime since = LocalDateTime.now().minusDays(30);
        int unitsSold = orderItems.sumProductSalesSince(p.getId(), since);
        double avgDaily = roundTwo(unitsSold / 30.0);
        double daysRemaining = calcDaysUntilStockout(newStock, avgDaily);
        int suggestedReorder = calcSuggestedReorder(saved, avgDaily);

        return ProductInventoryResponse.from(saved, avgDaily, daysRemaining, suggestedReorder);
    }

    @Override
    @Transactional
    public ProductInventoryResponse updateSettings(Long productId, InventorySettingsRequest req) {
        Product p = products.findByIdForUpdate(productId)
                .orElseThrow(ProductNotFoundException::new);

        if (req.reorderLevel() != null) p.setReorderLevel(req.reorderLevel());
        if (req.maxStockLevel() != null) p.setMaxStockLevel(req.maxStockLevel());
        if (req.unit() != null && !req.unit().isBlank()) p.setUnit(req.unit().trim());
        if (req.supplierName() != null) p.setSupplierName(req.supplierName().trim());

        Product saved = products.save(p);

        LocalDateTime since = LocalDateTime.now().minusDays(30);
        int unitsSold = orderItems.sumProductSalesSince(p.getId(), since);
        double avgDaily = roundTwo(unitsSold / 30.0);
        double daysRemaining = calcDaysUntilStockout(saved.getStock(), avgDaily);
        int suggestedReorder = calcSuggestedReorder(saved, avgDaily);

        return ProductInventoryResponse.from(saved, avgDaily, daysRemaining, suggestedReorder);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<InventoryMovementResponse> getProductMovements(Long productId, Pageable pageable) {
        Pageable sorted = PageRequest.of(pageable.getPageNumber(), pageable.getPageSize(),
                Sort.by(Sort.Direction.DESC, "createdAt"));
        return movements.findByProductIdOrderByCreatedAtDesc(productId, sorted)
                .map(InventoryMovementResponse::from);
    }

    @Override
    @Transactional(readOnly = true)
    public InventoryAnalyticsResponse getAnalytics() {
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime thirtyDaysAgo = now.minusDays(30);
        LocalDateTime sevenDaysAgo = now.minusDays(7);
        LocalDateTime startOfToday = LocalDate.now().atStartOfDay();

        List<Order> validOrders = orders.findByCreatedAtGreaterThanEqualAndStatusNot(thirtyDaysAgo, OrderStatus.CANCELLED);

        BigDecimal last30DaysRevenue = BigDecimal.ZERO;
        BigDecimal last7DaysRevenue = BigDecimal.ZERO;
        BigDecimal todayRevenue = BigDecimal.ZERO;

        Map<String, BigDecimal> dailyRevenueMap = new LinkedHashMap<>();
        Map<String, Integer> dailyOrderCountMap = new LinkedHashMap<>();

        DateTimeFormatter dtf = DateTimeFormatter.ofPattern("yyyy-MM-dd");
        for (int i = 29; i >= 0; i--) {
            String dateKey = LocalDate.now().minusDays(i).format(dtf);
            dailyRevenueMap.put(dateKey, BigDecimal.ZERO);
            dailyOrderCountMap.put(dateKey, 0);
        }

        for (Order o : validOrders) {
            BigDecimal total = o.getTotal() != null ? o.getTotal() : BigDecimal.ZERO;
            last30DaysRevenue = last30DaysRevenue.add(total);

            if (o.getCreatedAt().isAfter(sevenDaysAgo)) {
                last7DaysRevenue = last7DaysRevenue.add(total);
            }
            if (o.getCreatedAt().isAfter(startOfToday)) {
                todayRevenue = todayRevenue.add(total);
            }

            String dateKey = o.getCreatedAt().toLocalDate().format(dtf);
            if (dailyRevenueMap.containsKey(dateKey)) {
                dailyRevenueMap.put(dateKey, dailyRevenueMap.get(dateKey).add(total));
                dailyOrderCountMap.put(dateKey, dailyOrderCountMap.get(dateKey) + 1);
            }
        }

        double avgDailyStoreRev = last30DaysRevenue.divide(BigDecimal.valueOf(30), 2, RoundingMode.HALF_UP).doubleValue();

        List<InventoryAnalyticsResponse.DailySalesPoint> salesTrends = new ArrayList<>();
        dailyRevenueMap.forEach((date, rev) ->
                salesTrends.add(new InventoryAnalyticsResponse.DailySalesPoint(date, rev, dailyOrderCountMap.getOrDefault(date, 0)))
        );

        // Product sales velocity
        Map<Long, Integer> productSales30d = fetchSalesMap(thirtyDaysAgo);
        List<Product> allActive = products.findAll().stream().filter(Product::isActive).toList();

        List<InventoryAnalyticsResponse.ProductVelocityItem> velocityList = new ArrayList<>();
        List<InventoryAnalyticsResponse.ProductVelocityItem> deadStockList = new ArrayList<>();
        List<InventoryAnalyticsResponse.StockoutRiskItem> stockoutRiskList = new ArrayList<>();

        for (Product p : allActive) {
            int sold = productSales30d.getOrDefault(p.getId(), 0);
            double avgDaily = roundTwo(sold / 30.0);
            double daysRemaining = calcDaysUntilStockout(p.getStock(), avgDaily);
            int suggestedReorder = calcSuggestedReorder(p, avgDaily);

            InventoryAnalyticsResponse.ProductVelocityItem item =
                    new InventoryAnalyticsResponse.ProductVelocityItem(p.getId(), p.getName(), sold, avgDaily, p.getStock());

            if (sold > 0) {
                velocityList.add(item);
            } else {
                deadStockList.add(item);
            }

            if (p.getStock() > 0 && avgDaily > 0 && daysRemaining <= 3.5) {
                stockoutRiskList.add(new InventoryAnalyticsResponse.StockoutRiskItem(
                        p.getId(), p.getName(), p.getStock(), avgDaily, daysRemaining, suggestedReorder));
            }
        }

        velocityList.sort((a, b) -> Integer.compare(b.unitsSold(), a.unitsSold()));
        List<InventoryAnalyticsResponse.ProductVelocityItem> fastMoving = velocityList.stream().limit(10).toList();
        List<InventoryAnalyticsResponse.ProductVelocityItem> slowMoving = velocityList.stream()
                .sorted(Comparator.comparingInt(InventoryAnalyticsResponse.ProductVelocityItem::unitsSold))
                .limit(10).toList();

        stockoutRiskList.sort(Comparator.comparingDouble(InventoryAnalyticsResponse.StockoutRiskItem::estimatedDaysRemaining));

        return new InventoryAnalyticsResponse(
                last30DaysRevenue,
                last7DaysRevenue,
                todayRevenue,
                avgDailyStoreRev,
                salesTrends,
                fastMoving,
                slowMoving,
                deadStockList.stream().limit(15).toList(),
                stockoutRiskList
        );
    }

    @Override
    @Transactional
    public void recordStockMovement(Long productId, StockMovementType type, int quantity,
                                    String reason, Long orderId, String performedBy) {
        Product p = products.findById(productId).orElse(null);
        if (p == null) return;

        int previousStock = (type == StockMovementType.SALE) ? p.getStock() + quantity :
                (type == StockMovementType.CANCELLED_ORDER) ? p.getStock() - quantity : p.getStock();
        int newStock = p.getStock();

        InventoryMovement movement = new InventoryMovement(
                p,
                type,
                quantity,
                previousStock,
                newStock,
                reason,
                orderId,
                performedBy
        );
        movements.save(movement);
    }

    // ---------------- Helpers ----------------

    private Map<Long, Integer> fetchSalesMap(LocalDateTime since) {
        List<Object[]> rows = orderItems.findProductSalesSince(since);
        Map<Long, Integer> map = new HashMap<>();
        for (Object[] r : rows) {
            Long pid = (Long) r[0];
            Number qty = (Number) r[1];
            map.put(pid, qty.intValue());
        }
        return map;
    }

    private double calcDaysUntilStockout(int stock, double avgDailySales) {
        if (avgDailySales <= 0.001) return 999.0;
        return roundTwo(stock / avgDailySales);
    }

    private int calcSuggestedReorder(Product p, double avgDailySales) {
        if (p.getStock() > p.getReorderLevel()) {
            return 0;
        }
        int target = (p.getMaxStockLevel() != null && p.getMaxStockLevel() > 0)
                ? p.getMaxStockLevel()
                : Math.max(p.getReorderLevel() * 2, (int) Math.ceil(avgDailySales * 14));
        return Math.max(0, target - p.getStock());
    }

    private double roundTwo(double val) {
        return Math.round(val * 100.0) / 100.0;
    }
}
