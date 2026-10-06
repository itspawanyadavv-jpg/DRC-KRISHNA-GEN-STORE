package com.drc.genstore.service.impl;

import com.drc.genstore.config.RazorpayProperties;
import com.drc.genstore.dto.order.OrderResponse;
import com.drc.genstore.dto.payment.PaymentResponse;
import com.drc.genstore.dto.payment.VerifyPaymentRequest;
import com.drc.genstore.entity.Order;
import com.drc.genstore.entity.Payment;
import com.drc.genstore.entity.User;
import com.drc.genstore.enums.OrderStatus;
import com.drc.genstore.enums.PaymentMethod;
import com.drc.genstore.enums.PaymentStatus;
import com.drc.genstore.exception.ApiException;
import com.drc.genstore.exception.OrderNotFoundException;
import com.drc.genstore.repository.OrderRepository;
import com.drc.genstore.repository.PaymentRepository;
import com.drc.genstore.service.PaymentService;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.util.HexFormat;
import java.util.Map;

/**
 * Locking rule for this class: every method that changes an order or its payment first reads the order
 * with {@code findWithLockById} (row lock). The expiry job in OrderServiceImpl follows the same rule,
 * so a payment and an expiry for the same order can never run at the same time.
 */
@Service
public class PaymentServiceImpl implements PaymentService {

    private static final Logger log = LoggerFactory.getLogger(PaymentServiceImpl.class);

    private final OrderRepository orders;
    private final PaymentRepository payments;
    private final RazorpayProperties razorpay;
    private final ObjectMapper mapper;
    private final TransactionTemplate tx;

    public PaymentServiceImpl(OrderRepository orders, PaymentRepository payments,
                              RazorpayProperties razorpay, ObjectMapper mapper, TransactionTemplate tx) {
        this.orders = orders;
        this.payments = payments;
        this.razorpay = razorpay;
        this.mapper = mapper;
        this.tx = tx;
    }

    // ---------------- Online payment (Razorpay) ----------------

    @Override
    @Transactional
    public PaymentResponse createRazorpayOrder(User user, Long orderId) {
        requireConfigured();
        Order o = lockOwned(user, orderId);
        Payment p = payments.findByOrderId(orderId).orElseThrow(OrderNotFoundException::new);
        if (o.getPaymentMethod() != PaymentMethod.ONLINE) {
            throw ApiException.badRequest("This is a Cash on Delivery order");
        }
        if (o.getStatus() != OrderStatus.PLACED || p.getStatus() != PaymentStatus.PENDING) {
            throw ApiException.badRequest("This order is not waiting for payment");
        }
        long paise = toPaise(o.getTotal());

        if (p.getGatewayOrderId() == null) {
            try {
                RestClient client = RestClient.builder()
                        .baseUrl("https://api.razorpay.com/v1")
                        .defaultHeaders(h -> h.setBasicAuth(razorpay.keyId(), razorpay.keySecret()))
                        .build();
                Map<String, Object> resp = client.post().uri("/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .body(Map.of("amount", paise, "currency", "INR", "receipt", "order_" + orderId))
                        .retrieve()
                        .body(new ParameterizedTypeReference<Map<String, Object>>() {});
                if (resp == null || resp.get("id") == null) throw new IllegalStateException("No order id");
                p.setGatewayOrderId(String.valueOf(resp.get("id")));
            } catch (RestClientException | IllegalStateException e) {
                log.error("Razorpay order creation failed for order {}", orderId, e);
                throw new ApiException(HttpStatus.BAD_GATEWAY, "Could not start the payment. Please try again.");
            }
        }
        return new PaymentResponse(orderId, p.getGatewayOrderId(), paise, "INR", razorpay.keyId());
    }

    @Override
    @Transactional
    public OrderResponse verifyPayment(User user, VerifyPaymentRequest r) {
        requireConfigured();
        Order o = lockOwned(user, r.orderId());
        Payment p = payments.findByOrderId(o.getId()).orElseThrow(OrderNotFoundException::new);

        if (p.getGatewayOrderId() == null || !p.getGatewayOrderId().equals(r.razorpayOrderId())) {
            throw ApiException.badRequest("Payment does not match this order");
        }
        String expected = hmacHex(r.razorpayOrderId() + "|" + r.razorpayPaymentId(), razorpay.keySecret());
        if (!safeEquals(expected, r.razorpaySignature())) {
            throw ApiException.badRequest("Payment verification failed");
        }
        applyPaymentSuccess(o, p, r.razorpayPaymentId());
        return OrderResponse.from(o);
    }

    /**
     * Handles "payment.captured" and "order.paid". The two events have different JSON shapes:
     *  - payment.captured: payload.payment.entity  (id, order_id, amount, status)
     *  - order.paid:       payload.payment.entity AND payload.order.entity (id, status)
     * Anything else is acknowledged and ignored. Safe to receive the same event many times.
     */
    @Override
    public void handleWebhook(String rawBody, String signature) {
        if (razorpay.webhookSecret() == null || razorpay.webhookSecret().isBlank()) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "Webhook is not configured");
        }
        if (signature == null || !safeEquals(hmacHex(rawBody, razorpay.webhookSecret()), signature)) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Invalid signature");
        }

        final JsonNode root;
        try {
            root = mapper.readTree(rawBody);
        } catch (JsonProcessingException e) {
            throw ApiException.badRequest("Invalid payload");
        }

        String event = root.path("event").asText("");
        if (!event.equals("payment.captured") && !event.equals("order.paid")) {
            log.debug("Ignoring Razorpay event '{}'", event);
            return;
        }

        JsonNode payment = root.path("payload").path("payment").path("entity");
        JsonNode order = root.path("payload").path("order").path("entity");

        String paymentId = payment.path("id").asText("");
        String gatewayOrderId = payment.path("order_id").asText("");
        if (gatewayOrderId.isEmpty()) gatewayOrderId = order.path("id").asText(""); // order.paid fallback
        long paidPaise = payment.path("amount").asLong(-1);

        String paymentState = payment.path("status").asText("");
        if (event.equals("payment.captured") && !paymentState.isEmpty() && !paymentState.equals("captured")) {
            log.info("Ignoring payment.captured with payment status '{}'", paymentState);
            return;
        }
        if (event.equals("order.paid") && !order.path("status").asText("paid").equals("paid")) {
            log.info("Ignoring order.paid with order status '{}'", order.path("status").asText());
            return;
        }
        if (paymentId.isEmpty() || gatewayOrderId.isEmpty()) {
            log.warn("Razorpay '{}' event is missing payment or order id. Ignored.", event);
            return;
        }

        // Step 1 (short transaction): which of our orders is this? Nothing is changed here.
        final String gwOrderId = gatewayOrderId;
        Long orderId = tx.execute(s -> payments.findByGatewayOrderId(gwOrderId)
                .map(p -> p.getOrder().getId()).orElse(null));
        if (orderId == null) {
            log.warn("Razorpay '{}' for unknown gateway order {}. Ignored.", event, gwOrderId);
            return;
        }

        // Step 2 (own transaction): lock the order first, then apply the payment.
        tx.executeWithoutResult(s -> {
            Order o = orders.findWithLockById(orderId).orElse(null);
            Payment p = (o == null) ? null : payments.findByOrderId(orderId).orElse(null);
            if (p == null) return;
            if (paidPaise >= 0 && paidPaise != toPaise(p.getAmount())) {
                log.error("Amount mismatch for order {}: Razorpay says {} paise, expected {}. NOT marked paid.",
                        orderId, paidPaise, toPaise(p.getAmount()));
                return;
            }
            applyPaymentSuccess(o, p, paymentId);
        });
    }

    // ---------------- Manual updates by you (admin) ----------------

    @Override
    @Transactional
    public OrderResponse markCodPaid(Long orderId) {
        Order o = orders.findWithLockById(orderId).orElseThrow(OrderNotFoundException::new);
        if (o.getPaymentMethod() != PaymentMethod.COD) {
            throw ApiException.badRequest("Only COD orders can be marked paid manually");
        }
        if (o.getStatus() == OrderStatus.CANCELLED) throw ApiException.badRequest("Order is cancelled");
        if (o.getPaymentStatus() != PaymentStatus.PAID) {
            o.setPaymentStatus(PaymentStatus.PAID);
            payments.findByOrderId(orderId).ifPresent(p -> p.setStatus(PaymentStatus.PAID));
        }
        return OrderResponse.from(o);
    }

    /** Use after you refund the customer from the Razorpay dashboard. Only REFUND_PENDING can become REFUNDED. */
    @Override
    @Transactional
    public OrderResponse markRefunded(Long orderId) {
        Order o = orders.findWithLockById(orderId).orElseThrow(OrderNotFoundException::new);
        if (o.getPaymentStatus() == PaymentStatus.REFUNDED) return OrderResponse.from(o); // already done
        if (o.getPaymentStatus() != PaymentStatus.REFUND_PENDING) {
            throw ApiException.badRequest("Only orders with payment REFUND_PENDING can be marked refunded");
        }
        o.setPaymentStatus(PaymentStatus.REFUNDED);
        payments.findByOrderId(orderId).ifPresent(p -> p.setStatus(PaymentStatus.REFUNDED));
        return OrderResponse.from(o);
    }

    // ---------------- helpers ----------------

    /**
     * Single place where a successful payment is applied. Caller must hold the order lock.
     * Idempotent: repeated calls never change anything again and never touch stock or create records.
     *
     *   payment PENDING/FAILED, order active     -> payment PAID
     *   payment PENDING/FAILED, order CANCELLED  -> payment REFUND_PENDING (late payment, gateway id kept)
     *   payment PAID / REFUND_PENDING / REFUNDED -> nothing (already handled)
     */
    private void applyPaymentSuccess(Order o, Payment p, String gatewayPaymentId) {
        switch (p.getStatus()) {
            case PAID, REFUND_PENDING, REFUNDED -> {
                if (p.getGatewayPaymentId() != null && !p.getGatewayPaymentId().equals(gatewayPaymentId)) {
                    log.error("Order {} already has payment {} but Razorpay also reports payment {}. "
                            + "The customer may have paid twice. Check Razorpay and refund the extra one.",
                            o.getId(), p.getGatewayPaymentId(), gatewayPaymentId);
                }
            }
            case PENDING, FAILED -> {
                p.setGatewayPaymentId(gatewayPaymentId); // always keep the id, even for a late payment
                if (o.getStatus() == OrderStatus.CANCELLED) {
                    p.setStatus(PaymentStatus.REFUND_PENDING);
                    o.setPaymentStatus(PaymentStatus.REFUND_PENDING);
                    log.error("LATE PAYMENT: order {} is CANCELLED but Razorpay payment {} was received. "
                            + "Marked REFUND_PENDING. Refund it in Razorpay, then mark the order refunded.",
                            o.getId(), gatewayPaymentId);
                } else {
                    p.setStatus(PaymentStatus.PAID);
                    o.setPaymentStatus(PaymentStatus.PAID);
                }
            }
        }
    }

    private Order lockOwned(User user, Long orderId) {
        return orders.findWithLockById(orderId)
                .filter(o -> o.getUser().getId().equals(user.getId()))
                .orElseThrow(OrderNotFoundException::new);
    }

    private static long toPaise(BigDecimal rupees) {
        return rupees.movePointRight(2).setScale(0, RoundingMode.HALF_UP).longValueExact();
    }

    private void requireConfigured() {
        if (razorpay.keyId() == null || razorpay.keyId().isBlank()
                || razorpay.keySecret() == null || razorpay.keySecret().isBlank()) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "Online payment is not available right now");
        }
    }

    private static String hmacHex(String data, String secret) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            return HexFormat.of().formatHex(mac.doFinal(data.getBytes(StandardCharsets.UTF_8)));
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException(e);
        }
    }

    private static boolean safeEquals(String a, String b) {
        return MessageDigest.isEqual(a.getBytes(StandardCharsets.UTF_8), b.getBytes(StandardCharsets.UTF_8));
    }
}
