package com.drc.genstore;

import com.drc.genstore.dto.admin.AnalyticsResponse;
import com.drc.genstore.dto.admin.CustomerSummaryResponse;
import com.drc.genstore.dto.cart.CartResponse;
import com.drc.genstore.dto.coupon.CouponRequest;
import com.drc.genstore.dto.coupon.CouponResponse;
import com.drc.genstore.dto.coupon.CouponValidationResponse;
import com.drc.genstore.dto.order.CreateOrderRequest;
import com.drc.genstore.dto.order.OrderResponse;
import com.drc.genstore.dto.product.ProductRequest;
import com.drc.genstore.dto.product.ProductResponse;
import com.drc.genstore.entity.Product;
import com.drc.genstore.entity.User;
import com.drc.genstore.enums.DiscountType;
import com.drc.genstore.enums.PaymentMethod;
import com.drc.genstore.service.AdminDashboardService;
import com.drc.genstore.service.CouponService;
import com.drc.genstore.service.ProductService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

class NewFeaturesIntegrationTest extends IntegrationTestSupport {

    @Autowired
    private ProductService productService;
    @Autowired
    private CouponService couponService;
    @Autowired
    private AdminDashboardService adminDashboardService;

    @Test
    void mrpDiscountPercentCouponsReorderAndAnalyticsWorkEndToEnd() {
        // 1. Product MRP & discount percentage
        ProductResponse prod = productService.create(new ProductRequest(
                "Organic Atta 5kg",
                "Stone ground wheat",
                new BigDecimal("240.00"),
                new BigDecimal("300.00"),
                25,
                null,
                null,
                5,
                50,
                "5 kg",
                null
        ));
        assertEquals(20, prod.discountPercent());
        assertEquals(new BigDecimal("300.00"), prod.mrp());

        // 2. Coupon create & validate
        String code = "SAVE" + UUID.randomUUID().toString().substring(0, 5).toUpperCase();
        CouponResponse coupon = couponService.create(new CouponRequest(
                code,
                "10% off above 100",
                DiscountType.PERCENTAGE,
                new BigDecimal("10"),
                new BigDecimal("100"),
                new BigDecimal("50"),
                true,
                null,
                null,
                10
        ));
        assertEquals(code, coupon.code());
        assertTrue(couponService.listActive().stream().anyMatch(c -> c.code().equals(code)));

        CouponValidationResponse validation = couponService.validate(code, new BigDecimal("240.00"));
        assertTrue(validation.valid());
        assertEquals(0, new BigDecimal("24.00").compareTo(validation.discountAmount()));

        // 3. Place order with coupon
        User customer = newCustomer();
        Product entity = products.findById(prod.id()).orElseThrow();
        addToCart(customer, entity, 1);
        Long addrId = newAddress(customer);

        OrderResponse order = orderService.placeOrder(customer, new CreateOrderRequest(addrId, PaymentMethod.COD, code));
        assertEquals(code, order.couponCode());
        assertEquals(0, new BigDecimal("24.00").compareTo(order.discountAmount()));
        assertTrue(order.total().compareTo(order.subtotal().add(order.deliveryFee())) < 0);

        // 4. 1-Click Reorder
        CartResponse reordered = orderService.reorder(customer, order.id());
        assertEquals(1, reordered.items().size());
        assertEquals(prod.id(), reordered.items().get(0).productId());

        // 5. Admin Customers & Analytics
        List<CustomerSummaryResponse> customers = adminDashboardService.getCustomers();
        assertTrue(customers.stream().anyMatch(c -> c.id().equals(customer.getId()) && c.orderCount() >= 1));

        AnalyticsResponse analytics = adminDashboardService.getAnalytics();
        assertTrue(analytics.totalOrders() >= 1);
        assertTrue(analytics.totalRevenue().compareTo(BigDecimal.ZERO) > 0);
        assertFalse(analytics.dailySales().isEmpty());
        assertFalse(analytics.topProducts().isEmpty());
    }
}
