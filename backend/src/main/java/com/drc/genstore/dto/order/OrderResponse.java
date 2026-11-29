package com.drc.genstore.dto.order;

import com.drc.genstore.entity.Order;
import com.drc.genstore.enums.OrderStatus;
import com.drc.genstore.enums.PaymentMethod;
import com.drc.genstore.enums.PaymentStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record OrderResponse(
        Long id, OrderStatus status, PaymentMethod paymentMethod, PaymentStatus paymentStatus,
        BigDecimal subtotal, BigDecimal discountAmount, String couponCode, BigDecimal deliveryFee, BigDecimal total,
        String customerName, String customerPhone, String deliveryAddress,
        double deliveryLatitude, double deliveryLongitude,
        LocalDateTime createdAt, List<Item> items) {

    public record Item(Long productId, String name, BigDecimal price, int quantity, BigDecimal lineTotal) {
    }

    public static OrderResponse from(Order o) {
        List<Item> items = o.getItems().stream()
                .map(i -> new Item(i.getProduct().getId(), i.getProductName(), i.getPrice(),
                        i.getQuantity(), i.getPrice().multiply(BigDecimal.valueOf(i.getQuantity()))))
                .toList();
        return new OrderResponse(o.getId(), o.getStatus(), o.getPaymentMethod(), o.getPaymentStatus(),
                o.getSubtotal(),
                o.getDiscountAmount() == null ? BigDecimal.ZERO : o.getDiscountAmount(),
                o.getCouponCode(),
                o.getDeliveryFee(), o.getTotal(),
                o.getCustomerName(), o.getCustomerPhone(), o.getDeliveryAddress(),
                o.getDeliveryLatitude(), o.getDeliveryLongitude(), o.getCreatedAt(), items);
    }
}
