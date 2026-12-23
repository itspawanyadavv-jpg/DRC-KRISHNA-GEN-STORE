package com.drc.genstore.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;

@Entity
@Getter @Setter @NoArgsConstructor
public class Product {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Column(length = 1000)
    private String description;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal price;

    @Column(precision = 10, scale = 2)
    private BigDecimal mrp;

    @Column(nullable = false)
    private int stock;

    @Column(length = 1000)
    private String imageUrl;
    private boolean active = true;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "category_id")
    private Category category;

    @Column(nullable = false)
    private int reservedQuantity = 0;

    @Column(nullable = false)
    private int reorderLevel = 10;

    private Integer maxStockLevel = 100;

    @Column(length = 30)
    private String unit = "pcs";

    @Column(length = 150)
    private String supplierName;

    private java.time.LocalDateTime lastRestockedAt;

    private java.time.LocalDateTime lastStockMovementAt;

    @OneToMany(mappedBy = "product", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("price ASC")
    private java.util.List<ProductVariant> variants = new java.util.ArrayList<>();

    public int getAvailableQuantity() {
        return Math.max(0, stock - reservedQuantity);
    }

    public com.drc.genstore.enums.StockStatus getStockStatus() {
        if (stock <= 0) {
            return com.drc.genstore.enums.StockStatus.OUT_OF_STOCK;
        }
        if (stock <= reorderLevel) {
            return com.drc.genstore.enums.StockStatus.LOW_STOCK;
        }
        if (maxStockLevel != null && maxStockLevel > 0 && stock > maxStockLevel) {
            return com.drc.genstore.enums.StockStatus.OVERSTOCKED;
        }
        return com.drc.genstore.enums.StockStatus.HEALTHY;
    }
}
