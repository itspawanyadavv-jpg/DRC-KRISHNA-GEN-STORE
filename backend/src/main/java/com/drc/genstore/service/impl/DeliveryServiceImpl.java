package com.drc.genstore.service.impl;

import com.drc.genstore.dto.order.DeliveryResponse;
import com.drc.genstore.entity.Delivery;
import com.drc.genstore.entity.Order;
import com.drc.genstore.enums.DeliveryStatus;
import com.drc.genstore.exception.ApiException;
import com.drc.genstore.repository.DeliveryRepository;
import com.drc.genstore.service.DeliveryService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Service
public class DeliveryServiceImpl implements DeliveryService {

    private final DeliveryRepository repo;

    public DeliveryServiceImpl(DeliveryRepository repo) {
        this.repo = repo;
    }

    @Override
    @Transactional
    public void createForOrder(Order order) {
        Delivery d = new Delivery();
        d.setOrder(order);
        d.setStatus(DeliveryStatus.PENDING);
        d.setDeliveryPerson("Store owner");
        repo.save(d);
    }

    @Override
    @Transactional
    public void syncWithOrder(Order order) {
        repo.findByOrderId(order.getId()).ifPresent(d -> {
            switch (order.getStatus()) {
                case OUT_FOR_DELIVERY -> d.setStatus(DeliveryStatus.OUT_FOR_DELIVERY);
                case DELIVERED -> {
                    d.setStatus(DeliveryStatus.DELIVERED);
                    d.setDeliveredAt(LocalDateTime.now());
                }
                case CANCELLED -> d.setStatus(DeliveryStatus.CANCELLED);
                default -> d.setStatus(DeliveryStatus.PENDING);
            }
        });
    }

    @Override
    @Transactional(readOnly = true)
    public DeliveryResponse getByOrderId(Long orderId) {
        Delivery d = repo.findByOrderId(orderId)
                .orElseThrow(() -> ApiException.notFound("Delivery not found"));
        return new DeliveryResponse(orderId, d.getStatus(), d.getDeliveryPerson(),
                d.getNotes(), d.getDeliveredAt());
    }
}
