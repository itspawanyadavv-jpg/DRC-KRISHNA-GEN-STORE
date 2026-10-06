package com.drc.genstore.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.math.BigDecimal;

@ConfigurationProperties(prefix = "store")
public record StoreProperties(
        double latitude,
        double longitude,
        double deliveryRadiusKm,
        BigDecimal minOrderValue,
        BigDecimal deliveryFee,
        BigDecimal freeDeliveryAbove) {
}
