package com.drc.genstore.dto.payment;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record VerifyPaymentRequest(@NotNull Long orderId,
                                   @NotBlank String razorpayOrderId,
                                   @NotBlank String razorpayPaymentId,
                                   @NotBlank String razorpaySignature) {
}
