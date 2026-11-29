package com.drc.genstore.dto.coupon;

import java.math.BigDecimal;

public record CouponValidationResponse(
        boolean valid,
        String code,
        BigDecimal discountAmount,
        String message) {
}
