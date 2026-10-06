package com.drc.genstore.controller;

import com.drc.genstore.config.StoreProperties;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;

/** Public delivery rules so the storefront can show fees and limits before checkout. */
@RestController
public class StoreController {

    public record StoreInfo(double deliveryRadiusKm, BigDecimal minOrderValue,
                            BigDecimal deliveryFee, BigDecimal freeDeliveryAbove) {}

    private final StoreProperties store;

    public StoreController(StoreProperties store) {
        this.store = store;
    }

    @GetMapping("/api/store")
    public StoreInfo info() {
        return new StoreInfo(store.deliveryRadiusKm(), store.minOrderValue(),
                store.deliveryFee(), store.freeDeliveryAbove());
    }
}
