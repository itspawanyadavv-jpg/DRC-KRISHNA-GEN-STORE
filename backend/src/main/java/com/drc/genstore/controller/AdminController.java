package com.drc.genstore.controller;

import com.drc.genstore.dto.admin.AnalyticsResponse;
import com.drc.genstore.dto.admin.CustomerSummaryResponse;
import com.drc.genstore.dto.admin.DashboardResponse;
import com.drc.genstore.dto.order.DeliveryResponse;
import com.drc.genstore.dto.order.OrderResponse;
import com.drc.genstore.dto.order.UpdateStatusRequest;
import com.drc.genstore.enums.OrderStatus;
import com.drc.genstore.service.AdminDashboardService;
import com.drc.genstore.service.DeliveryService;
import com.drc.genstore.service.OrderService;
import com.drc.genstore.service.PaymentService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/** Everything under /api/admin needs an ADMIN login (enforced in SecurityConfig). */
@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final OrderService orders;
    private final PaymentService payments;
    private final DeliveryService deliveries;
    private final AdminDashboardService dashboard;

    public AdminController(OrderService orders, PaymentService payments, DeliveryService deliveries, AdminDashboardService dashboard) {
        this.orders = orders;
        this.payments = payments;
        this.deliveries = deliveries;
        this.dashboard = dashboard;
    }

    @GetMapping("/dashboard")
    public DashboardResponse dashboard() {
        return dashboard.getDashboard();
    }

    @GetMapping("/customers")
    public List<CustomerSummaryResponse> customers() {
        return dashboard.getCustomers();
    }

    @GetMapping("/analytics")
    public AnalyticsResponse analytics() {
        return dashboard.getAnalytics();
    }

    // GET /api/admin/orders?status=PLACED -> Filter orders by fulfillment status
    @GetMapping("/orders")
    public List<OrderResponse> allOrders(@RequestParam(required = false) OrderStatus status) {
        return orders.allOrders(status);
    }

    @GetMapping("/orders/{id}")
    public OrderResponse order(@PathVariable Long id) {
        return orders.adminOrder(id);
    }

    // Cancelled orders paid online requiring payment gateway refund processing
    @GetMapping("/orders/refund-pending")
    public List<OrderResponse> refundPending() { return orders.refundPendingOrders(); }

    @PatchMapping("/orders/{id}/status")
    public OrderResponse updateStatus(@PathVariable Long id, @Valid @RequestBody UpdateStatusRequest r) {
        return orders.updateStatus(id, r.status());
    }

    // Cash on Delivery: confirm order payment upon physical cash receipt
    @PostMapping("/orders/{id}/paid")
    public OrderResponse markPaid(@PathVariable Long id) { return payments.markCodPaid(id); }

    // Online payment: mark order refunded after confirming refund in payment gateway dashboard
    @PostMapping("/orders/{id}/refunded")
    public OrderResponse markRefunded(@PathVariable Long id) { return payments.markRefunded(id); }

    @GetMapping("/orders/{id}/delivery")
    public DeliveryResponse delivery(@PathVariable Long id) { return deliveries.getByOrderId(id); }
}
