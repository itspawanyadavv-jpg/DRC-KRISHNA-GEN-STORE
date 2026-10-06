package com.drc.genstore.controller;

import com.drc.genstore.dto.cart.AddToCartRequest;
import com.drc.genstore.dto.cart.CartResponse;
import com.drc.genstore.dto.cart.UpdateQuantityRequest;
import com.drc.genstore.entity.User;
import com.drc.genstore.service.CartService;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/cart")
public class CartController {

    private final CartService service;

    public CartController(CartService service) {
        this.service = service;
    }

    @GetMapping
    public CartResponse get(@AuthenticationPrincipal User user) { return service.getCart(user); }

    @PostMapping("/items")
    public CartResponse add(@AuthenticationPrincipal User user, @Valid @RequestBody AddToCartRequest r) {
        return service.addItem(user, r);
    }

    // quantity 0 removes the item
    @PutMapping("/items/{itemId}")
    public CartResponse update(@AuthenticationPrincipal User user, @PathVariable Long itemId,
                               @Valid @RequestBody UpdateQuantityRequest r) {
        return service.updateItem(user, itemId, r.quantity());
    }

    @DeleteMapping
    public CartResponse clear(@AuthenticationPrincipal User user) { return service.clear(user); }
}
