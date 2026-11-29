package com.drc.genstore.dto.order;

import com.drc.genstore.enums.PaymentMethod;
import jakarta.validation.constraints.NotNull;

public record CreateOrderRequest(@NotNull Long addressId, @NotNull PaymentMethod paymentMethod) {
}
