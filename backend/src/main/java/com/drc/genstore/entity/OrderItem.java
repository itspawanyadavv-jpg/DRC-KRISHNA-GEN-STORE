package com.drc.genstore.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;

@Entity
@Getter @Setter @NoArgsConstructor
public class OrderItem {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    private Order order;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    private Product product;

    // Historical price snapshot: protects past orders from future catalog pricing updates
    private String productName;
    @Column(precision = 10, scale = 2)
    private BigDecimal price;
    private int quantity;
}
