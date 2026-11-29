package com.drc.genstore.service;

import com.drc.genstore.dto.coupon.CouponRequest;
import com.drc.genstore.dto.coupon.CouponResponse;
import com.drc.genstore.dto.coupon.CouponValidationResponse;

import java.math.BigDecimal;
import java.util.List;

public interface CouponService {
    List<CouponResponse> listActive();
    List<CouponResponse> listAll();
    CouponResponse create(CouponRequest request);
    CouponResponse update(Long id, CouponRequest request);
    void delete(Long id);
    CouponValidationResponse validate(String code, BigDecimal subtotal);
    BigDecimal applyAndConsume(String code, BigDecimal subtotal);
}
