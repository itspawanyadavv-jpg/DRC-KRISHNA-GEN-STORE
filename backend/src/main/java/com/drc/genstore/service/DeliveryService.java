package com.drc.genstore.service;

import com.drc.genstore.dto.order.DeliveryResponse;
import com.drc.genstore.entity.Order;

public interface DeliveryService {
    void createForOrder(Order order);
    /** Keeps the delivery record in step with the order status. */
    void syncWithOrder(Order order);
    DeliveryResponse getByOrderId(Long orderId);
}
