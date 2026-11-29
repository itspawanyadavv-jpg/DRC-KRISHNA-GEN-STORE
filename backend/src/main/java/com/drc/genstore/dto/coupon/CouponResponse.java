package com.drc.genstore.dto.coupon;

import com.drc.genstore.entity.Coupon;
import com.drc.genstore.enums.DiscountType;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record CouponResponse(
        Long id,
        String code,
        String description,
        DiscountType discountType,
        BigDecimal discountValue,
        BigDecimal minOrderAmount,
        BigDecimal maxDiscountAmount,
        boolean active,
        LocalDateTime validFrom,
        LocalDateTime validUntil,
        Integer usageLimit,
        int usedCount,
        LocalDateTime createdAt) {

    public static CouponResponse from(Coupon c) {
        return new CouponResponse(
                c.getId(),
                c.getCode(),
                c.getDescription(),
                c.getDiscountType(),
                c.getDiscountValue(),
                c.getMinOrderAmount(),
                c.getMaxDiscountAmount(),
                c.isActive(),
                c.getValidFrom(),
                c.getValidUntil(),
                c.getUsageLimit(),
                c.getUsedCount(),
                c.getCreatedAt()
        );
    }
}
