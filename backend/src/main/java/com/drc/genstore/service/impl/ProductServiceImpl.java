package com.drc.genstore.service.impl;

import com.drc.genstore.dto.product.ProductRequest;
import com.drc.genstore.dto.product.ProductResponse;
import com.drc.genstore.entity.Category;
import com.drc.genstore.entity.Product;
import com.drc.genstore.entity.ProductVariant;
import com.drc.genstore.exception.ApiException;
import com.drc.genstore.exception.ProductNotFoundException;
import com.drc.genstore.repository.CategoryRepository;
import com.drc.genstore.repository.ProductRepository;
import com.drc.genstore.service.ProductService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ProductServiceImpl implements ProductService {

    private final ProductRepository products;
    private final CategoryRepository categories;

    public ProductServiceImpl(ProductRepository products, CategoryRepository categories) {
        this.products = products;
        this.categories = categories;
    }

    @Override
    @Transactional(readOnly = true)
    public Page<ProductResponse> search(String q, Long categoryId, Pageable pageable) {
        String query = (q == null || q.isBlank()) ? null : q.trim();
        return products.search(query, categoryId, pageable).map(ProductResponse::from);
    }

    @Override
    @Transactional(readOnly = true)
    public ProductResponse get(Long id) {
        return products.findById(id).filter(Product::isActive)
                .map(ProductResponse::from)
                .orElseThrow(ProductNotFoundException::new);
    }

    @Override
    @Transactional
    public ProductResponse create(ProductRequest r) {
        Product p = new Product();
        apply(p, r);
        return ProductResponse.from(products.save(p));
    }

    @Override
    @Transactional
    public ProductResponse update(Long id, ProductRequest r) {
        Product p = products.findById(id).orElseThrow(ProductNotFoundException::new);
        apply(p, r);
        return ProductResponse.from(products.save(p));
    }

    /** Soft delete: old orders still point to this product, so we hide it instead of removing it. */
    @Override
    @Transactional
    public void delete(Long id) {
        Product p = products.findById(id).orElseThrow(ProductNotFoundException::new);
        p.setActive(false);
        products.save(p);
    }

    private void apply(Product p, ProductRequest r) {
        p.setName(r.name().trim());
        p.setDescription(r.description() == null || r.description().isBlank() ? null : r.description().trim());
        p.setPrice(r.price());
        p.setMrp(r.mrp() != null && r.mrp().compareTo(r.price()) >= 0 ? r.mrp() : null);
        p.setStock(r.stock());
        p.setImageUrl(r.imageUrl() == null || r.imageUrl().isBlank() ? null : r.imageUrl().trim());
        if (r.reorderLevel() != null) p.setReorderLevel(r.reorderLevel());
        if (r.maxStockLevel() != null) p.setMaxStockLevel(r.maxStockLevel());
        if (r.unit() != null && !r.unit().isBlank()) p.setUnit(r.unit().trim());
        if (r.supplierName() != null) p.setSupplierName(r.supplierName().trim());
        if (p.getLastStockMovementAt() == null) {
            p.setLastStockMovementAt(java.time.LocalDateTime.now());
        }
        if (r.categoryId() != null) {
            Category c = categories.findById(r.categoryId())
                    .orElseThrow(() -> ApiException.badRequest("Category not found"));
            p.setCategory(c);
        } else {
            p.setCategory(null);
        }
        if (r.variants() != null) {
            p.getVariants().clear();
            for (ProductRequest.VariantInput vi : r.variants()) {
                ProductVariant v = new ProductVariant();
                v.setProduct(p);
                v.setLabel(vi.label().trim());
                v.setPrice(vi.price());
                v.setMrp(vi.mrp() != null && vi.mrp().compareTo(vi.price()) >= 0 ? vi.mrp() : null);
                v.setStock(vi.stock());
                v.setActive(true);
                p.getVariants().add(v);
            }
        }
    }
}
