package com.drc.genstore.service;

import com.drc.genstore.dto.cart.CartResponse;
import com.drc.genstore.dto.order.CreateOrderRequest;
import com.drc.genstore.dto.order.OrderResponse;
import com.drc.genstore.entity.User;
import com.drc.genstore.enums.OrderStatus;

import java.time.Duration;
import java.util.List;

public interface OrderService {
    OrderResponse placeOrder(User user, CreateOrderRequest request);
    List<OrderResponse> myOrders(User user);
    OrderResponse myOrder(User user, Long id);
    OrderResponse cancelMyOrder(User user, Long id);
    CartResponse reorder(User user, Long id);

    List<OrderResponse> allOrders(OrderStatus status);
    OrderResponse adminOrder(Long id);
    /** Cancelled orders whose payment was received and must be refunded. */
    List<OrderResponse> refundPendingOrders();
    OrderResponse updateStatus(Long id, OrderStatus newStatus);

    /** Cancels online orders still unpaid after the given time (payment becomes FAILED) and puts the stock back. Returns how many. */
    int cancelExpiredUnpaid(Duration olderThan);
}
