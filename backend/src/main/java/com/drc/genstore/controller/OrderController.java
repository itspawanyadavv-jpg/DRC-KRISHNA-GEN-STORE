package com.drc.genstore.controller;

import com.drc.genstore.dto.cart.CartResponse;
import com.drc.genstore.dto.order.CreateOrderRequest;
import com.drc.genstore.dto.order.OrderResponse;
import com.drc.genstore.entity.User;
import com.drc.genstore.service.OrderService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/** Customer side. Your side is in AdminController. */
@RestController
@RequestMapping("/api/orders")
public class OrderController {

    private final OrderService service;

    public OrderController(OrderService service) {
        this.service = service;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public OrderResponse place(@AuthenticationPrincipal User user, @Valid @RequestBody CreateOrderRequest r) {
        return service.placeOrder(user, r);
    }

    @GetMapping
    public List<OrderResponse> mine(@AuthenticationPrincipal User user) { return service.myOrders(user); }

    @GetMapping("/{id}")
    public OrderResponse one(@AuthenticationPrincipal User user, @PathVariable Long id) {
        return service.myOrder(user, id);
    }

    @PostMapping("/{id}/cancel")
    public OrderResponse cancel(@AuthenticationPrincipal User user, @PathVariable Long id) {
        return service.cancelMyOrder(user, id);
    }

    @PostMapping("/{id}/reorder")
    public CartResponse reorder(@AuthenticationPrincipal User user, @PathVariable Long id) {
        return service.reorder(user, id);
    }
}
