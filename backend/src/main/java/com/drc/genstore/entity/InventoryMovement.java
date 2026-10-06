package com.drc.genstore.entity;

import com.drc.genstore.enums.StockMovementType;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

@Entity
@Table(name = "inventory_movements", indexes = {
        @Index(name = "idx_inv_product", columnList = "product_id"),
        @Index(name = "idx_inv_created_at", columnList = "createdAt"),
        @Index(name = "idx_inv_type", columnList = "movementType")
})
@Getter @Setter @NoArgsConstructor
public class InventoryMovement {

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "product_id", nullable = false)
    private Product product;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private StockMovementType movementType;

    @Column(nullable = false)
    private int quantity;

    @Column(nullable = false)
    private int previousStock;

    @Column(nullable = false)
    private int newStock;

    @Column(length = 500)
    private String reason;

    private Long orderId;

    private String performedBy;

    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    public InventoryMovement(Product product, StockMovementType movementType, int quantity,
                             int previousStock, int newStock, String reason, Long orderId, String performedBy) {
        this.product = product;
        this.movementType = movementType;
        this.quantity = quantity;
        this.previousStock = previousStock;
        this.newStock = newStock;
        this.reason = reason;
        this.orderId = orderId;
        this.performedBy = performedBy;
    }
}
