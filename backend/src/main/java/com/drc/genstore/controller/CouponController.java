package com.drc.genstore.controller;

import com.drc.genstore.dto.coupon.CouponResponse;
import com.drc.genstore.dto.coupon.CouponValidationResponse;
import com.drc.genstore.service.CouponService;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/coupons")
public class CouponController {

    private final CouponService coupons;

    public CouponController(CouponService coupons) {
        this.coupons = coupons;
    }

    @GetMapping("/active")
    public List<CouponResponse> active() {
        return coupons.listActive();
    }

    @PostMapping("/validate")
    public CouponValidationResponse validate(@RequestBody Map<String, Object> body) {
        String code = body.get("code") == null ? "" : body.get("code").toString();
        BigDecimal subtotal = BigDecimal.ZERO;
        if (body.get("subtotal") != null) {
            subtotal = new BigDecimal(body.get("subtotal").toString());
        }
        return coupons.validate(code, subtotal);
    }
}
