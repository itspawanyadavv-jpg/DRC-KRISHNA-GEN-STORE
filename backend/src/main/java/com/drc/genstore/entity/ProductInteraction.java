package com.drc.genstore.entity;

import com.drc.genstore.enums.InteractionType;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

@Entity
@Table(name = "product_interactions", indexes = {
        @Index(name = "idx_pi_user", columnList = "user_id"),
        @Index(name = "idx_pi_product", columnList = "productId"),
        @Index(name = "idx_pi_type", columnList = "interactionType"),
        @Index(name = "idx_pi_created_at", columnList = "createdAt")
})
@Getter @Setter @NoArgsConstructor
public class ProductInteraction {

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id")
    private User user;

    private Long productId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private InteractionType interactionType;

    @Column(length = 255)
    private String searchQuery;

    @Column(nullable = false)
    private int quantity = 1;

    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    public ProductInteraction(User user, Long productId, InteractionType interactionType, String searchQuery, int quantity) {
        this.user = user;
        this.productId = productId;
        this.interactionType = interactionType;
        this.searchQuery = searchQuery;
        this.quantity = quantity;
    }
}
