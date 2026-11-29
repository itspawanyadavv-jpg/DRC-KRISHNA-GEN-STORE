package com.drc.genstore.dto.admin;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record CustomerSummaryResponse(
        Long id,
        String name,
        String email,
        String phone,
        long orderCount,
        BigDecimal totalSpent,
        LocalDateTime lastOrderAt,
        LocalDateTime joinedAt) {
}
