package com.drc.genstore.service.impl;

import com.drc.genstore.dto.coupon.CouponRequest;
import com.drc.genstore.dto.coupon.CouponResponse;
import com.drc.genstore.dto.coupon.CouponValidationResponse;
import com.drc.genstore.entity.Coupon;
import com.drc.genstore.enums.DiscountType;
import com.drc.genstore.exception.ApiException;
import com.drc.genstore.repository.CouponRepository;
import com.drc.genstore.service.CouponService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;

@Service
public class CouponServiceImpl implements CouponService {

    private final CouponRepository coupons;

    public CouponServiceImpl(CouponRepository coupons) {
        this.coupons = coupons;
    }

    @Override
    public List<CouponResponse> listActive() {
        LocalDateTime now = LocalDateTime.now();
        return coupons.findByActiveTrueOrderByCreatedAtDesc().stream()
                .filter(c -> c.getValidFrom() == null || !now.isBefore(c.getValidFrom()))
                .filter(c -> c.getValidUntil() == null || !now.isAfter(c.getValidUntil()))
                .filter(c -> c.getUsageLimit() == null || c.getUsedCount() < c.getUsageLimit())
                .map(CouponResponse::from)
                .toList();
    }

    @Override
    public List<CouponResponse> listAll() {
        return coupons.findAllByOrderByCreatedAtDesc().stream()
                .map(CouponResponse::from)
                .toList();
    }

    @Override
    @Transactional
    public CouponResponse create(CouponRequest r) {
        String code = normalizeCode(r.code());
        if (coupons.existsByCodeIgnoreCase(code)) {
            throw ApiException.badRequest("Coupon code already exists");
        }
        Coupon c = new Coupon();
        apply(c, r, code);
        return CouponResponse.from(coupons.save(c));
    }

    @Override
    @Transactional
    public CouponResponse update(Long id, CouponRequest r) {
        Coupon c = coupons.findById(id).orElseThrow(() -> ApiException.notFound("Coupon not found"));
        String code = normalizeCode(r.code());
        coupons.findByCodeIgnoreCase(code).ifPresent(existing -> {
            if (!existing.getId().equals(id)) {
                throw ApiException.badRequest("Coupon code already exists");
            }
        });
        apply(c, r, code);
        return CouponResponse.from(coupons.save(c));
    }

    @Override
    @Transactional
    public void delete(Long id) {
        if (!coupons.existsById(id)) {
            throw ApiException.notFound("Coupon not found");
        }
        coupons.deleteById(id);
    }

    @Override
    public CouponValidationResponse validate(String code, BigDecimal subtotal) {
        if (code == null || code.isBlank()) {
            return new CouponValidationResponse(false, "", BigDecimal.ZERO, "Enter a coupon code");
        }
        String normalized = normalizeCode(code);
        Coupon c = coupons.findByCodeIgnoreCase(normalized).orElse(null);
        if (c == null) {
            return new CouponValidationResponse(false, normalized, BigDecimal.ZERO, "Invalid coupon code");
        }
        String error = checkEligibility(c, subtotal);
        if (error != null) {
            return new CouponValidationResponse(false, normalized, BigDecimal.ZERO, error);
        }
        BigDecimal discount = computeDiscount(c, subtotal);
        return new CouponValidationResponse(true, normalized, discount,
                "Coupon applied! You save \u20B9" + discount.stripTrailingZeros().toPlainString());
    }

    @Override
    @Transactional
    public BigDecimal applyAndConsume(String code, BigDecimal subtotal) {
        String normalized = normalizeCode(code);
        Coupon c = coupons.findByCodeIgnoreCase(normalized)
                .orElseThrow(() -> ApiException.badRequest("Invalid coupon code"));
        String error = checkEligibility(c, subtotal);
        if (error != null) {
            throw ApiException.badRequest(error);
        }
        BigDecimal discount = computeDiscount(c, subtotal);
        c.setUsedCount(c.getUsedCount() + 1);
        coupons.save(c);
        return discount;
    }

    private String checkEligibility(Coupon c, BigDecimal subtotal) {
        if (!c.isActive()) {
            return "This coupon is no longer active";
        }
        LocalDateTime now = LocalDateTime.now();
        if (c.getValidFrom() != null && now.isBefore(c.getValidFrom())) {
            return "This coupon is not active yet";
        }
        if (c.getValidUntil() != null && now.isAfter(c.getValidUntil())) {
            return "This coupon has expired";
        }
        if (c.getUsageLimit() != null && c.getUsedCount() >= c.getUsageLimit()) {
            return "This coupon usage limit has been reached";
        }
        BigDecimal minOrder = c.getMinOrderAmount() == null ? BigDecimal.ZERO : c.getMinOrderAmount();
        if (subtotal.compareTo(minOrder) < 0) {
            return "Minimum order of \u20B9" + minOrder.stripTrailingZeros().toPlainString() + " required";
        }
        return null;
    }

    private BigDecimal computeDiscount(Coupon c, BigDecimal subtotal) {
        BigDecimal discount;
        if (c.getDiscountType() == DiscountType.PERCENTAGE) {
            discount = subtotal.multiply(c.getDiscountValue())
                    .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
            if (c.getMaxDiscountAmount() != null && discount.compareTo(c.getMaxDiscountAmount()) > 0) {
                discount = c.getMaxDiscountAmount();
            }
        } else {
            discount = c.getDiscountValue();
        }
        if (discount.compareTo(subtotal) > 0) {
            discount = subtotal;
        }
        return discount.max(BigDecimal.ZERO);
    }

    private void apply(Coupon c, CouponRequest r, String code) {
        c.setCode(code);
        c.setDescription(r.description() == null ? null : r.description().trim());
        c.setDiscountType(r.discountType());
        c.setDiscountValue(r.discountValue());
        c.setMinOrderAmount(r.minOrderAmount() == null ? BigDecimal.ZERO : r.minOrderAmount());
        c.setMaxDiscountAmount(r.maxDiscountAmount());
        c.setActive(r.active() == null || r.active());
        c.setValidFrom(r.validFrom());
        c.setValidUntil(r.validUntil());
        c.setUsageLimit(r.usageLimit());
    }

    private String normalizeCode(String code) {
        return code.trim().toUpperCase(Locale.ROOT);
    }
}
