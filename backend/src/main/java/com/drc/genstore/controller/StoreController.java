package com.drc.genstore.controller;

import com.drc.genstore.config.StoreProperties;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.time.LocalTime;
import java.time.ZoneId;

/** Public delivery rules & store hours so the storefront can show fees, hours, and support before checkout. */
@RestController
public class StoreController {

    public record StoreInfo(
            double deliveryRadiusKm,
            BigDecimal minOrderValue,
            BigDecimal deliveryFee,
            BigDecimal freeDeliveryAbove,
            String openTime,
            String closeTime,
            boolean isOpenNow,
            String whatsappPhone) {}

    private final StoreProperties store;
    private final String openTime;
    private final String closeTime;
    private final String whatsappPhone;

    public StoreController(
            StoreProperties store,
            @Value("${store.open-time:07:00}") String openTime,
            @Value("${store.close-time:22:00}") String closeTime,
            @Value("${store.whatsapp-phone:919625243363}") String whatsappPhone) {
        this.store = store;
        this.openTime = openTime;
        this.closeTime = closeTime;
        this.whatsappPhone = whatsappPhone;
    }

    @GetMapping("/api/store")
    public StoreInfo info() {
        boolean openNow = isWithinHours(openTime, closeTime);
        return new StoreInfo(
                store.deliveryRadiusKm(),
                store.minOrderValue(),
                store.deliveryFee(),
                store.freeDeliveryAbove(),
                openTime,
                closeTime,
                openNow,
                whatsappPhone
        );
    }

    private static boolean isWithinHours(String openStr, String closeStr) {
        try {
            LocalTime now = LocalTime.now(ZoneId.of("Asia/Kolkata"));
            LocalTime open = LocalTime.parse(openStr);
            LocalTime close = LocalTime.parse(closeStr);
            return !now.isBefore(open) && !now.isAfter(close);
        } catch (Exception ignored) {
            return true;
        }
    }
}
