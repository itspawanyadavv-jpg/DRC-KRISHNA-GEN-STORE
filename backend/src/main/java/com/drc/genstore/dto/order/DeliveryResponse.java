package com.drc.genstore.dto.order;

import com.drc.genstore.enums.DeliveryStatus;

import java.time.LocalDateTime;

public record DeliveryResponse(Long orderId, DeliveryStatus status, String deliveryPerson,
                               String notes, LocalDateTime deliveredAt) {
}
