package com.drc.genstore.service;

import com.drc.genstore.dto.cart.AddToCartRequest;
import com.drc.genstore.dto.cart.CartResponse;
import com.drc.genstore.entity.User;

public interface CartService {
    CartResponse getCart(User user);
    CartResponse addItem(User user, AddToCartRequest request);
    /** quantity 0 removes the item. */
    CartResponse updateItem(User user, Long itemId, int quantity);
    CartResponse clear(User user);
}
