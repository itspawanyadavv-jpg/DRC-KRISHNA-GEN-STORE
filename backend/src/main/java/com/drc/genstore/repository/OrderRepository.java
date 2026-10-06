package com.drc.genstore.repository;

import com.drc.genstore.entity.Order;
import com.drc.genstore.enums.OrderStatus;
import com.drc.genstore.enums.PaymentMethod;
import com.drc.genstore.enums.PaymentStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface OrderRepository extends JpaRepository<Order, Long> {
    List<Order> findByUserIdOrderByCreatedAtDesc(Long userId);
    List<Order> findAllByOrderByCreatedAtDesc();
    List<Order> findByStatusOrderByCreatedAtDesc(OrderStatus status);
    List<Order> findByPaymentStatusOrderByCreatedAtDesc(PaymentStatus paymentStatus);

    long countByCreatedAtGreaterThanEqual(LocalDateTime start);

    long countByStatus(OrderStatus status);

    List<Order> findByCreatedAtGreaterThanEqualAndStatusNot(LocalDateTime start, OrderStatus status);

    @Query("""
            SELECT COALESCE(SUM(o.total), 0)
            FROM Order o
            WHERE o.createdAt >= :start
              AND o.paymentStatus = :paymentStatus
            """)
    java.math.BigDecimal sumSalesFrom(
            @Param("start") LocalDateTime start,
            @Param("paymentStatus") PaymentStatus paymentStatus
    );

    /** Candidates for the expiry job. Always re-checked after taking the lock. */
    List<Order> findByStatusAndPaymentMethodAndPaymentStatusAndCreatedAtBefore(
            OrderStatus status, PaymentMethod method, PaymentStatus paymentStatus, LocalDateTime before);

    /**
     * Row lock on the order. Every order/payment state change (payment confirmed, expiry, cancel,
     * admin update) takes this lock FIRST, so these changes happen one at a time per order.
     * Must be the first read of the order in the transaction, so the state read is the latest.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<Order> findWithLockById(Long id);
}
