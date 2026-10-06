package com.drc.genstore.repository;

import com.drc.genstore.entity.OrderItem;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

public interface OrderItemRepository extends JpaRepository<OrderItem, Long> {

    /**
     * Frequently bought together: pairs of items appearing in the same non-cancelled orders.
     */
    @Query("""
           select oi2.product.id, count(distinct oi2.order.id)
           from OrderItem oi1
           join OrderItem oi2 on oi1.order.id = oi2.order.id
           where oi1.product.id = :productId
             and oi2.product.id <> :productId
             and oi1.order.status <> 'CANCELLED'
             and oi2.order.status <> 'CANCELLED'
           group by oi2.product.id
           order by count(distinct oi2.order.id) desc
           """)
    List<Object[]> findFrequentlyBoughtTogetherIds(@Param("productId") Long productId, Pageable pageable);

    /**
     * Customer's past purchased products ranked by frequency of purchase.
     */
    @Query("""
           select oi.product.id, count(oi.id), max(oi.order.createdAt)
           from OrderItem oi
           where oi.order.user.id = :userId
             and oi.order.status <> 'CANCELLED'
           group by oi.product.id
           order by count(oi.id) desc, max(oi.order.createdAt) desc
           """)
    List<Object[]> findUserPurchasedProductIds(@Param("userId") Long userId, Pageable pageable);

    /**
     * Total quantity sold for each product since a specific timestamp.
     */
    @Query("""
           select oi.product.id, coalesce(sum(oi.quantity), 0)
           from OrderItem oi
           where oi.order.createdAt >= :since
             and oi.order.status <> 'CANCELLED'
           group by oi.product.id
           """)
    List<Object[]> findProductSalesSince(@Param("since") LocalDateTime since);

    /**
     * Single product sales count in last N days.
     */
    @Query("""
           select coalesce(sum(oi.quantity), 0)
           from OrderItem oi
           where oi.product.id = :productId
             and oi.order.createdAt >= :since
             and oi.order.status <> 'CANCELLED'
           """)
    int sumProductSalesSince(@Param("productId") Long productId, @Param("since") LocalDateTime since);

    /**
     * Store-wide top selling products since date.
     */
    @Query("""
           select oi.product.id, sum(oi.quantity)
           from OrderItem oi
           where oi.order.createdAt >= :since
             and oi.order.status <> 'CANCELLED'
           group by oi.product.id
           order by sum(oi.quantity) desc
           """)
    List<Object[]> findTopSellingProductIds(@Param("since") LocalDateTime since, Pageable pageable);
}
