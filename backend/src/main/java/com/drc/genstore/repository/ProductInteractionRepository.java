package com.drc.genstore.repository;

import com.drc.genstore.entity.ProductInteraction;
import com.drc.genstore.enums.InteractionType;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

public interface ProductInteractionRepository extends JpaRepository<ProductInteraction, Long> {

    @Query("""
           select pi.productId, count(pi.id)
           from ProductInteraction pi
           where pi.interactionType in :types
             and pi.createdAt >= :since
             and pi.productId is not null
           group by pi.productId
           order by count(pi.id) desc
           """)
    List<Object[]> findPopularProductIds(
            @Param("types") List<InteractionType> types,
            @Param("since") LocalDateTime since,
            Pageable pageable);

    @Query("""
           select pi.productId, count(pi.id)
           from ProductInteraction pi
           where pi.user.id = :userId
             and pi.productId is not null
           group by pi.productId
           order by count(pi.id) desc
           """)
    List<Object[]> findUserInteractedProductIds(
            @Param("userId") Long userId,
            Pageable pageable);

    @Query("""
           select p.category.id, count(pi.id)
           from ProductInteraction pi, Product p
           where pi.productId = p.id
             and pi.user.id = :userId
             and p.category is not null
           group by p.category.id
           order by count(pi.id) desc
           """)
    List<Object[]> findUserTopCategoryIds(
            @Param("userId") Long userId,
            Pageable pageable);
}
