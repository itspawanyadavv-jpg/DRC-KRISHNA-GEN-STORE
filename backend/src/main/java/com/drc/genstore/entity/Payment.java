package com.drc.genstore.entity;
import com.drc.genstore.enums.*;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Getter @Setter @NoArgsConstructor
public class Payment {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(optional = false, fetch = FetchType.LAZY)
    private Order order;

    @Enumerated(EnumType.STRING)
    private PaymentMethod method;

    @Enumerated(EnumType.STRING)
    private PaymentStatus status = PaymentStatus.PENDING;

    @Column(precision = 10, scale = 2)
    private BigDecimal amount;

    // Filled in when online payment (Razorpay etc.) is added
    @Column(unique = true)
    private String gatewayOrderId;
    @Column(unique = true)
    private String gatewayPaymentId;

    @CreationTimestamp
    private LocalDateTime createdAt;
}
