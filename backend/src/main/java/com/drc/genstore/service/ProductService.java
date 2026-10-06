package com.drc.genstore.service;

import com.drc.genstore.dto.product.ProductRequest;
import com.drc.genstore.dto.product.ProductResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface ProductService {
    Page<ProductResponse> search(String q, Long categoryId, Pageable pageable);
    ProductResponse get(Long id);
    ProductResponse create(ProductRequest request);
    ProductResponse update(Long id, ProductRequest request);
    void delete(Long id);
}
