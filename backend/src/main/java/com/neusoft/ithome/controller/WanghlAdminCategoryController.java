package com.neusoft.ithome.controller;

import com.neusoft.ithome.annotation.WanghlRequireRole;
import com.neusoft.ithome.common.WanghlPageResult;
import com.neusoft.ithome.common.WanghlResult;
import com.neusoft.ithome.dto.WanghlCategorySaveDTO;
import com.neusoft.ithome.entity.WanghlCategory;
import com.neusoft.ithome.service.WanghlCategoryService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.beans.BeanUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * 后台栏目管理（RESTful 主接口）
 * 姓名：Wanghl（王慧琳）  学号：0731  日期：2026-12-09
 */
@Tag(name = "后台栏目管理", description = "RESTful 风格的栏目增删改查")
@RestController
@RequestMapping("/admin/categories")
public class WanghlAdminCategoryController {

    @Autowired
    private WanghlCategoryService categoryService;

    @Operation(summary = "栏目分页列表（管理员，含隐藏栏目，支持名称/编码搜索；下拉框传 size=100 取全量）")
    @WanghlRequireRole
    @GetMapping
    public WanghlResult<WanghlPageResult<WanghlCategory>> list(
            @RequestParam(required = false) String kw,
            @RequestParam(defaultValue = "1") long page,
            @RequestParam(defaultValue = "10") long size) {
        return WanghlResult.success(categoryService.pageAllCategories(kw, page, size));
    }

    @Operation(summary = "新增栏目（管理员）")
    @WanghlRequireRole
    @PostMapping
    public WanghlResult<WanghlCategory> add(@Valid @RequestBody WanghlCategorySaveDTO dto) {
        return WanghlResult.success("新增成功", categoryService.addCategory(toEntity(dto)));
    }

    @Operation(summary = "修改栏目（管理员）")
    @WanghlRequireRole
    @PutMapping("/{id}")
    public WanghlResult<WanghlCategory> update(@PathVariable Long id, @Valid @RequestBody WanghlCategorySaveDTO dto) {
        dto.setId(id);
        return WanghlResult.success("修改成功", categoryService.updateCategory(toEntity(dto)));
    }

    @Operation(summary = "删除栏目（管理员）")
    @WanghlRequireRole
    @DeleteMapping("/{id}")
    public WanghlResult<Void> delete(@PathVariable Long id) {
        categoryService.deleteCategory(id);
        return WanghlResult.success("删除成功", null);
    }

    private WanghlCategory toEntity(WanghlCategorySaveDTO dto) {
        WanghlCategory category = new WanghlCategory();
        BeanUtils.copyProperties(dto, category);
        return category;
    }
}
