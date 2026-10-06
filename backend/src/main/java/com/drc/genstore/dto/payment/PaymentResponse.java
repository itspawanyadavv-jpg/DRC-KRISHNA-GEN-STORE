package com.drc.genstore.dto.payment;

/** What the frontend needs to open the Razorpay checkout popup. amount is in paise. */
public record PaymentResponse(Long orderId, String razorpayOrderId, long amount,
                              String currency, String keyId) {
}
