package com.drc.genstore.service.impl;

import com.drc.genstore.config.StoreProperties;
import com.drc.genstore.dto.cart.AddToCartRequest;
import com.drc.genstore.dto.cart.CartResponse;
import com.drc.genstore.dto.order.CreateOrderRequest;
import com.drc.genstore.dto.order.OrderResponse;
import com.drc.genstore.entity.*;
import com.drc.genstore.enums.InteractionType;
import com.drc.genstore.enums.OrderStatus;
import com.drc.genstore.enums.PaymentMethod;
import com.drc.genstore.enums.PaymentStatus;
import com.drc.genstore.enums.StockMovementType;
import com.drc.genstore.exception.ApiException;
import com.drc.genstore.exception.InsufficientStockException;
import com.drc.genstore.exception.OrderNotFoundException;
import com.drc.genstore.exception.ProductNotFoundException;
import com.drc.genstore.repository.*;
import com.drc.genstore.service.CartService;
import com.drc.genstore.service.DeliveryService;
import com.drc.genstore.service.OrderService;
import com.drc.genstore.service.PushNotificationService;
import com.drc.genstore.util.DistanceUtil;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;

@Service
public class OrderServiceImpl implements OrderService {

    private static final Logger log = LoggerFactory.getLogger(OrderServiceImpl.class);

    /** Normal order flow. CANCELLED is handled separately. */
    private static final List<OrderStatus> FLOW = List.of(
            OrderStatus.PLACED, OrderStatus.ACCEPTED, OrderStatus.PACKING,
            OrderStatus.OUT_FOR_DELIVERY, OrderStatus.DELIVERED);

    private final OrderRepository orders;
    private final CartRepository carts;
    private final AddressRepository addresses;
    private final ProductRepository products;
    private final PaymentRepository payments;
    private final DeliveryService deliveries;
    private final StoreProperties store;
    private final TransactionTemplate tx;
    private final PushNotificationService notifications;
    private final InventoryMovementRepository movements;
    private final ProductInteractionRepository interactions;
    private final ProductVariantRepository variants;
    private final CartService cartService;

    public OrderServiceImpl(OrderRepository orders, CartRepository carts, AddressRepository addresses,
                            ProductRepository products, PaymentRepository payments,
                            DeliveryService deliveries, StoreProperties store, TransactionTemplate tx,
                            PushNotificationService notifications,
                            InventoryMovementRepository movements,
                            ProductInteractionRepository interactions,
                            ProductVariantRepository variants,
                            CartService cartService) {
        this.orders = orders;
        this.carts = carts;
        this.addresses = addresses;
        this.products = products;
        this.payments = payments;
        this.deliveries = deliveries;
        this.store = store;
        this.tx = tx;
        this.notifications = notifications;
        this.movements = movements;
        this.interactions = interactions;
        this.variants = variants;
        this.cartService = cartService;
    }

    // ---------------- Customer ----------------

    @Override
    @Transactional
    public OrderResponse placeOrder(User user, CreateOrderRequest req) {
        Cart cart = carts.findByUserId(user.getId())
                .orElseThrow(() -> ApiException.badRequest("Your cart is empty"));
        if (cart.getItems().isEmpty()) throw ApiException.badRequest("Your cart is empty");

        Address address = addresses.findByIdAndUserId(req.addressId(), user.getId())
                .orElseThrow(() -> ApiException.notFound("Address not found"));

        double km = DistanceUtil.km(store.latitude(), store.longitude(),
                address.getLatitude(), address.getLongitude());
        if (km > store.deliveryRadiusKm()) {
            throw ApiException.badRequest(String.format(
                    "Sorry, we deliver only within %.1f km. This address is %.1f km away.",
                    store.deliveryRadiusKm(), km));
        }

        Order order = new Order();
        order.setUser(user);
        order.setPaymentMethod(req.paymentMethod());
        order.setCustomerName(address.getFullName());
        order.setCustomerPhone(address.getPhone());
        order.setDeliveryAddress(formatAddress(address));
        order.setDeliveryLatitude(address.getLatitude());
        order.setDeliveryLongitude(address.getLongitude());

        // Lock products in a fixed order (by id) so two orders with the same items can never deadlock.
        List<CartItem> cartItems = cart.getItems().stream()
                .sorted(Comparator.comparing((CartItem ci) -> ci.getProduct().getId()))
                .toList();

        BigDecimal subtotal = BigDecimal.ZERO;
        for (CartItem ci : cartItems) {
            // 1. lock the product row  2. read current stock  3. check  4. deduct
            Product p = products.findByIdForUpdate(ci.getProduct().getId())
                    .orElseThrow(ProductNotFoundException::new);
            BigDecimal itemPrice = p.getPrice();
            String itemName = p.getName();
            if (ci.getVariantId() != null) {
                ProductVariant v = variants.findByIdForUpdate(ci.getVariantId())
                        .orElseThrow(() -> ApiException.badRequest("Selected pack option no longer exists"));
                if (!p.isActive() || !v.isActive() || v.getStock() < ci.getQuantity()) {
                    throw new InsufficientStockException(p.getName() + " (" + v.getLabel() + ")", v.isActive() ? v.getStock() : 0);
                }
                v.setStock(v.getStock() - ci.getQuantity());
                itemPrice = v.getPrice();
                itemName = p.getName() + " (" + v.getLabel() + ")";
            } else {
                if (!p.isActive() || p.getStock() < ci.getQuantity()) {
                    throw new InsufficientStockException(p.getName(), p.isActive() ? p.getStock() : 0);
                }
                p.setStock(p.getStock() - ci.getQuantity());
            }
            p.setLastStockMovementAt(LocalDateTime.now());

            OrderItem oi = new OrderItem();
            oi.setOrder(order);
            oi.setProduct(p);
            oi.setProductName(itemName);
            oi.setPrice(itemPrice);
            oi.setQuantity(ci.getQuantity());
            order.getItems().add(oi);

            subtotal = subtotal.add(itemPrice.multiply(BigDecimal.valueOf(ci.getQuantity())));
        }

        if (subtotal.compareTo(store.minOrderValue()) < 0) {
            throw ApiException.badRequest("Minimum order value is ₹" + store.minOrderValue());
        }

        BigDecimal fee = subtotal.compareTo(store.freeDeliveryAbove()) >= 0
                ? BigDecimal.ZERO : store.deliveryFee();
        order.setSubtotal(subtotal);
        order.setDeliveryFee(fee);
        order.setTotal(subtotal.add(fee));
        // Order and payment are separate: an online order is PLACED with payment PENDING until it is paid.
        order.setStatus(OrderStatus.PLACED);
        order.setPaymentStatus(PaymentStatus.PENDING);
        Order saved = orders.save(order);

        for (OrderItem oi : saved.getItems()) {
            movements.save(new InventoryMovement(
                    oi.getProduct(),
                    StockMovementType.SALE,
                    oi.getQuantity(),
                    oi.getProduct().getStock() + oi.getQuantity(),
                    oi.getProduct().getStock(),
                    "Order #" + saved.getId() + " placed",
                    saved.getId(),
                    user.getEmail()
            ));
            interactions.save(new ProductInteraction(
                    user,
                    oi.getProduct().getId(),
                    InteractionType.PURCHASE,
                    null,
                    oi.getQuantity()
            ));
        }

        Payment payment = new Payment();
        payment.setOrder(saved);
        payment.setMethod(saved.getPaymentMethod());
        payment.setStatus(PaymentStatus.PENDING);
        payment.setAmount(saved.getTotal());
        payments.save(payment);

        deliveries.createForOrder(saved);
        cart.getItems().clear();
        notifications.send(user, "Order placed", "Your order #" + saved.getId() + " has been placed.");
        notifications.notifyOwners("New order #" + saved.getId(), "A new grocery order has been placed.");
        return OrderResponse.from(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public List<OrderResponse> myOrders(User user) {
        return orders.findByUserIdOrderByCreatedAtDesc(user.getId())
                .stream().map(OrderResponse::from).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public OrderResponse myOrder(User user, Long id) {
        Order o = orders.findById(id)
                .filter(x -> x.getUser().getId().equals(user.getId()))
                .orElseThrow(OrderNotFoundException::new);
        return OrderResponse.from(o);
    }

    @Override
    @Transactional
    public CartResponse reorder(User user, Long id) {
        Order o = orders.findById(id)
                .filter(x -> x.getUser().getId().equals(user.getId()))
                .orElseThrow(OrderNotFoundException::new);
        int added = 0;
        for (OrderItem item : o.getItems()) {
            Product p = item.getProduct();
            if (p != null && p.isActive() && p.getStock() > 0) {
                int qty = Math.min(item.getQuantity(), p.getStock());
                cartService.addItem(user, new AddToCartRequest(p.getId(), qty));
                added++;
            }
        }
        if (added == 0) {
            throw ApiException.badRequest("None of the items from this order are currently in stock");
        }
        return cartService.getCart(user);
    }

    /** Customers can cancel an order while it remains in PLACED status prior to preparation. */
    @Override
    @Transactional
    public OrderResponse cancelMyOrder(User user, Long id) {
        Order o = orders.findWithLockById(id)
                .filter(x -> x.getUser().getId().equals(user.getId()))
                .orElseThrow(OrderNotFoundException::new);
        if (o.getStatus() == OrderStatus.CANCELLED) {
            return OrderResponse.from(o); // double click / retry: nothing more to do
        }
        if (o.getStatus() != OrderStatus.PLACED) {
            throw ApiException.badRequest("Order can no longer be cancelled. Please call the store.");
        }
        cancel(o);
        return OrderResponse.from(o);
    }

    // ---------------- Admin ----------------

    @Override
    @Transactional(readOnly = true)
    public List<OrderResponse> allOrders(OrderStatus status) {
        List<Order> list = (status == null)
                ? orders.findAllByOrderByCreatedAtDesc()
                : orders.findByStatusOrderByCreatedAtDesc(status);
        return list.stream().map(OrderResponse::from).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public OrderResponse adminOrder(Long id) {
        return orders.findById(id)
                .map(OrderResponse::from)
                .orElseThrow(OrderNotFoundException::new);
    }

    @Override
    @Transactional(readOnly = true)
    public List<OrderResponse> refundPendingOrders() {
        return orders.findByPaymentStatusOrderByCreatedAtDesc(PaymentStatus.REFUND_PENDING)
                .stream().map(OrderResponse::from).toList();
    }

    @Override
    @Transactional
    public OrderResponse updateStatus(Long id, OrderStatus newStatus) {
        Order o = orders.findWithLockById(id).orElseThrow(OrderNotFoundException::new);
        OrderStatus current = o.getStatus();

        if (newStatus == OrderStatus.CANCELLED) {
            if (current == OrderStatus.DELIVERED || current == OrderStatus.CANCELLED) {
                throw ApiException.badRequest("Order is already " + current);
            }
            cancel(o);
        } else {
            int from = FLOW.indexOf(current);
            if (from < 0 || FLOW.indexOf(newStatus) != from + 1) {
                throw ApiException.badRequest("Cannot change status from " + current + " to " + newStatus);
            }
            // Guard: Online orders must confirm payment (PAID) before progression past PLACED status
            if (o.getPaymentMethod() == PaymentMethod.ONLINE && o.getPaymentStatus() != PaymentStatus.PAID) {
                throw ApiException.badRequest("Online payment has not been received for this order yet");
            }
            o.setStatus(newStatus);
            deliveries.syncWithOrder(o);
            notifications.send(o.getUser(), "Order #" + o.getId(), "Your order is now " + newStatus.name().replace("_", " ").toLowerCase() + ".");
        }
        return OrderResponse.from(o);
    }

    /**
     * Cancels online orders that are still unpaid after {@code olderThan}.
     * Each order is handled in its own transaction under the order lock, and re-checked after the lock,
     * so a payment that arrives at the same moment is never overwritten.
     */
    @Override
    public int cancelExpiredUnpaid(Duration olderThan) {
        LocalDateTime cutoff = LocalDateTime.now().minus(olderThan);
        List<Long> candidates = orders.findByStatusAndPaymentMethodAndPaymentStatusAndCreatedAtBefore(
                        OrderStatus.PLACED, PaymentMethod.ONLINE, PaymentStatus.PENDING, cutoff)
                .stream().map(Order::getId).toList();

        int cancelled = 0;
        for (Long id : candidates) {
            Boolean done = tx.execute(status -> cancelIfStillUnpaid(id, cutoff));
            if (Boolean.TRUE.equals(done)) cancelled++;
        }
        return cancelled;
    }

    // ---------------- helpers ----------------

    private boolean cancelIfStillUnpaid(Long id, LocalDateTime cutoff) {
        Order o = orders.findWithLockById(id).orElse(null); // first read of this order in this transaction
        if (o == null) return false;
        boolean stillExpiredAndUnpaid = o.getStatus() == OrderStatus.PLACED
                && o.getPaymentMethod() == PaymentMethod.ONLINE
                && o.getPaymentStatus() == PaymentStatus.PENDING
                && o.getCreatedAt().isBefore(cutoff);
        if (!stillExpiredAndUnpaid) return false; // Double-checked lock: order state transitioned during lock acquisition
        cancel(o);
        return true;
    }

    /**
     * Caller must hold the order lock. Safe to call twice: a cancelled order is never touched again,
     * so stock can only be restored once.
     * Online payment: PENDING becomes FAILED; PAID becomes REFUND_PENDING (you refund it, then mark it refunded).
     */
    private void cancel(Order o) {
        if (o.getStatus() == OrderStatus.CANCELLED) return;

        o.getItems().stream()
                .sorted(Comparator.comparing((OrderItem i) -> i.getProduct().getId()))
                .forEach(i -> products.findByIdForUpdate(i.getProduct().getId())
                        .ifPresent(p -> {
                            int oldStock = p.getStock();
                            int newStock = oldStock + i.getQuantity();
                            p.setStock(newStock);
                            p.setLastStockMovementAt(LocalDateTime.now());
                            movements.save(new InventoryMovement(
                                    p,
                                    StockMovementType.CANCELLED_ORDER,
                                    i.getQuantity(),
                                    oldStock,
                                    newStock,
                                    "Order #" + o.getId() + " cancelled",
                                    o.getId(),
                                    "SYSTEM"
                            ));
                        }));
        o.setStatus(OrderStatus.CANCELLED);

        if (o.getPaymentMethod() == PaymentMethod.ONLINE) {
            PaymentStatus next = switch (o.getPaymentStatus()) {
                case PENDING -> PaymentStatus.FAILED;
                case PAID -> PaymentStatus.REFUND_PENDING;
                default -> o.getPaymentStatus();
            };
            if (next == PaymentStatus.REFUND_PENDING) {
                log.warn("Paid order {} was cancelled. Refund the customer, then mark it refunded.", o.getId());
            }
            o.setPaymentStatus(next);
            PaymentStatus finalNext = next;
            payments.findByOrderId(o.getId()).ifPresent(p -> p.setStatus(finalNext));
        }
        deliveries.syncWithOrder(o);
    }

    private String formatAddress(Address a) {
        StringBuilder sb = new StringBuilder(a.getLine1());
        if (a.getLine2() != null && !a.getLine2().isBlank()) sb.append(", ").append(a.getLine2());
        sb.append(", ").append(a.getCity()).append(" - ").append(a.getPincode());
        return sb.toString();
    }
}
