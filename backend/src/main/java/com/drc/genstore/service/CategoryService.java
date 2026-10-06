package com.drc.genstore.service;

import com.drc.genstore.dto.category.CategoryRequest;
import com.drc.genstore.entity.Category;

import java.util.List;

public interface CategoryService {
    List<Category> getAll();
    Category create(CategoryRequest request);
    Category update(Long id, CategoryRequest request);
    void delete(Long id);
}
