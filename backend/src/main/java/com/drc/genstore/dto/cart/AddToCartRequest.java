package com.drc.genstore.dto.cart;

import jakarta.validation.constraints.*;

public record AddToCartRequest(@NotNull Long productId, @Min(1) int quantity) {
}
