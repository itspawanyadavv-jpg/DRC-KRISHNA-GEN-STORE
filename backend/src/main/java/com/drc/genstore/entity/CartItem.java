package com.drc.genstore.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Getter @Setter @NoArgsConstructor
public class CartItem {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    private Cart cart;

    // LAZY on purpose: OrderService must first load the Product through the row lock,
    // otherwise it could read a stale stock value that was loaded earlier in the transaction.
    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    private Product product;

    private Long variantId;

    @Column(length = 60)
    private String variantLabel;

    private int quantity;
}
