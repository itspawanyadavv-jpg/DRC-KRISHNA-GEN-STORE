package com.drc.genstore.repository;

import com.drc.genstore.entity.InventoryMovement;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

public interface InventoryMovementRepository extends JpaRepository<InventoryMovement, Long> {

    Page<InventoryMovement> findByProductIdOrderByCreatedAtDesc(Long productId, Pageable pageable);

    List<InventoryMovement> findTop20ByProductIdOrderByCreatedAtDesc(Long productId);

    @Query("select coalesce(sum(im.quantity), 0) from InventoryMovement im where im.product.id = :productId and im.movementType = 'SALE' and im.createdAt >= :since")
    int sumSalesSince(@Param("productId") Long productId, @Param("since") LocalDateTime since);

    @Query("select im from InventoryMovement im where im.movementType = 'STOCK_IN' order by im.createdAt desc")
    List<InventoryMovement> findRecentRestocks(Pageable pageable);
}
