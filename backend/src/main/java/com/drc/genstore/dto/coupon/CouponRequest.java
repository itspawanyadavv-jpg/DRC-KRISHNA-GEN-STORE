package com.drc.genstore.dto.coupon;

import com.drc.genstore.enums.DiscountType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record CouponRequest(
        @NotBlank String code,
        String description,
        @NotNull DiscountType discountType,
        @NotNull @Positive BigDecimal discountValue,
        @PositiveOrZero BigDecimal minOrderAmount,
        @Positive BigDecimal maxDiscountAmount,
        Boolean active,
        LocalDateTime validFrom,
        LocalDateTime validUntil,
        @Positive Integer usageLimit) {
}
