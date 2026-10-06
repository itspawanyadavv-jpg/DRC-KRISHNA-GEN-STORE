package com.drc.genstore.controller;

import com.drc.genstore.dto.order.OrderResponse;
import com.drc.genstore.dto.payment.PaymentResponse;
import com.drc.genstore.dto.payment.VerifyPaymentRequest;
import com.drc.genstore.entity.User;
import com.drc.genstore.service.PaymentService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/payments")
public class PaymentController {

    private final PaymentService service;

    public PaymentController(PaymentService service) {
        this.service = service;
    }

    // 1. After placing an ONLINE order, the frontend calls this and opens Razorpay checkout
    @PostMapping("/create/{orderId}")
    public PaymentResponse create(@AuthenticationPrincipal User user, @PathVariable Long orderId) {
        return service.createRazorpayOrder(user, orderId);
    }

    // 2. After the customer pays, the frontend sends Razorpay's result here
    @PostMapping("/verify")
    public OrderResponse verify(@AuthenticationPrincipal User user, @Valid @RequestBody VerifyPaymentRequest r) {
        return service.verifyPayment(user, r);
    }

    // 3. Razorpay calls this itself (public, protected by signature). Needs the raw body.
    @PostMapping("/webhook")
    public ResponseEntity<Void> webhook(@RequestBody String body,
                                        @RequestHeader(value = "X-Razorpay-Signature", required = false) String signature) {
        service.handleWebhook(body, signature);
        return ResponseEntity.ok().build();
    }
}
