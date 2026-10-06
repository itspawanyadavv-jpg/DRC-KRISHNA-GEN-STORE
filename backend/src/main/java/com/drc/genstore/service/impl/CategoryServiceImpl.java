package com.drc.genstore.service.impl;

import com.drc.genstore.dto.category.CategoryRequest;
import com.drc.genstore.entity.Category;
import com.drc.genstore.exception.ApiException;
import com.drc.genstore.repository.CategoryRepository;
import com.drc.genstore.service.CategoryService;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class CategoryServiceImpl implements CategoryService {

    private final CategoryRepository repo;

    public CategoryServiceImpl(CategoryRepository repo) {
        this.repo = repo;
    }

    @Override
    public List<Category> getAll() {
        return repo.findAll();
    }

    @Override
    public Category create(CategoryRequest request) {
        if (repo.existsByNameIgnoreCase(request.name().trim())) {
            throw ApiException.conflict("Category already exists");
        }
        Category c = new Category();
        c.setName(request.name().trim());
        return repo.save(c);
    }

    @Override
    public Category update(Long id, CategoryRequest request) {
        Category c = repo.findById(id).orElseThrow(() -> ApiException.notFound("Category not found"));
        c.setName(request.name().trim());
        return repo.save(c);
    }

    @Override
    public void delete(Long id) {
        if (!repo.existsById(id)) throw ApiException.notFound("Category not found");
        try {
            repo.deleteById(id);
            repo.flush();
        } catch (DataIntegrityViolationException e) {
            throw ApiException.conflict("Category still has products. Move or remove them first.");
        }
    }
}
