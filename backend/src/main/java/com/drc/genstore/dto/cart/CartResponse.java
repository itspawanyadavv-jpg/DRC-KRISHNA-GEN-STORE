package com.drc.genstore.dto.cart;

import java.math.BigDecimal;
import java.util.List;

public record CartResponse(List<Item> items, BigDecimal total) {
    public record Item(Long itemId, Long productId, String name, BigDecimal price,
                       int quantity, BigDecimal lineTotal, int availableStock) {
    }
}
