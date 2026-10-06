package com.drc.genstore.repository;

import com.drc.genstore.entity.Product;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface ProductRepository extends JpaRepository<Product, Long> {

    @Query("""
           select p from Product p
           where p.active = true
             and (:q is null or lower(p.name) like lower(concat('%', :q, '%')))
             and (:categoryId is null or p.category.id = :categoryId)
           """)
    Page<Product> search(@Param("q") String q, @Param("categoryId") Long categoryId, Pageable pageable);

    long countByActiveTrue();

    long countByActiveTrueAndStockLessThanEqual(int stock);

    long countByActiveTrueAndStock(int stock);

    java.util.List<Product> findByActiveTrueAndStockGreaterThan(int minStock);

    java.util.List<Product> findByActiveTrueAndCategoryIdAndStockGreaterThan(Long categoryId, int minStock);

    @Query("select p from Product p where p.active = true and p.stock <= p.reorderLevel order by p.stock asc")
    java.util.List<Product> findLowStockProducts();

    @Query("select count(p) from Product p where p.active = true and p.stock <= 0")
    long countOutOfStock();

    @Query("select count(p) from Product p where p.active = true and p.stock > 0 and p.stock <= p.reorderLevel")
    long countLowStock();

    @Query("select count(p) from Product p where p.active = true and p.maxStockLevel is not null and p.maxStockLevel > 0 and p.stock > p.maxStockLevel")
    long countOverstocked();

    @Query("select count(p) from Product p where p.active = true and p.stock > p.reorderLevel and (p.maxStockLevel is null or p.maxStockLevel <= 0 or p.stock <= p.maxStockLevel)")
    long countHealthy();

    @Query("select coalesce(sum(p.price * p.stock), 0) from Product p where p.active = true and p.stock > 0")
    java.math.BigDecimal sumTotalStockValue();

    @Query("""
           select p from Product p
           where p.active = true
             and (:q is null or lower(p.name) like lower(concat('%', :q, '%')))
             and (:categoryId is null or p.category.id = :categoryId)
             and (
               :status is null or :status = 'ALL' or
               (:status = 'OUT_OF_STOCK' and p.stock <= 0) or
               (:status = 'LOW_STOCK' and p.stock > 0 and p.stock <= p.reorderLevel) or
               (:status = 'OVERSTOCKED' and p.maxStockLevel is not null and p.maxStockLevel > 0 and p.stock > p.maxStockLevel) or
               (:status = 'HEALTHY' and p.stock > p.reorderLevel and (p.maxStockLevel is null or p.maxStockLevel <= 0 or p.stock <= p.maxStockLevel))
             )
           """)
    Page<Product> searchInventory(
            @Param("q") String q,
            @Param("categoryId") Long categoryId,
            @Param("status") String status,
            Pageable pageable);

    /** Row lock so two customers can't buy the last item at the same time. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Product p where p.id = :id")
    Optional<Product> findByIdForUpdate(@Param("id") Long id);
}
