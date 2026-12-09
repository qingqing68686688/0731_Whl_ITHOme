package com.neusoft.ithome.controller;

import com.neusoft.ithome.annotation.WanghlRequireRole;
import com.neusoft.ithome.common.WanghlPageResult;
import com.neusoft.ithome.common.WanghlResult;
import com.neusoft.ithome.dto.WanghlBannerSaveDTO;
import com.neusoft.ithome.dto.WanghlCategorySaveDTO;
import com.neusoft.ithome.entity.WanghlBanner;
import com.neusoft.ithome.entity.WanghlCategory;
import com.neusoft.ithome.service.WanghlCategoryService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.beans.BeanUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * 栏目与轮播图接口
 * 姓名：Wanghl（王慧琳）  学号：0731  日期：2026-12-04
 */
@Tag(name = "栏目与轮播", description = "前台导航与首页轮播、后台增删改")
@RestController
public class WanghlCategoryController {

    @Autowired
    private WanghlCategoryService categoryService;

    /* ---------- 公开：栏目 ---------- */

    @Operation(summary = "栏目列表（RESTful 主路径 GET /categories，兼容旧路径 /category/list）")
    @GetMapping({"/categories", "/category/list"})
    public WanghlResult<List<WanghlCategory>> categories() {
        return WanghlResult.success(categoryService.listCategories());
    }

    /* ---------- 管理员：栏目增删改 ---------- */

    @Operation(summary = "栏目分页列表（管理员，含隐藏栏目，支持名称/编码搜索；下拉框传 size=100 取全量）")
    @WanghlRequireRole
    @GetMapping("/category/admin/list")
    public WanghlResult<WanghlPageResult<WanghlCategory>> allCategories(
            @RequestParam(required = false) String kw,
            @RequestParam(defaultValue = "1") long page,
            @RequestParam(defaultValue = "10") long size) {
        return WanghlResult.success(categoryService.pageAllCategories(kw, page, size));
    }

    @Operation(summary = "新增栏目（管理员）")
    @WanghlRequireRole
    @PostMapping("/category/add")
    public WanghlResult<WanghlCategory> addCategory(@Valid @RequestBody WanghlCategorySaveDTO dto) {
        return WanghlResult.success("新增成功", categoryService.addCategory(toCategory(dto)));
    }

    @Operation(summary = "修改栏目（管理员）")
    @WanghlRequireRole
    @PutMapping("/category/update")
    public WanghlResult<WanghlCategory> updateCategory(@Valid @RequestBody WanghlCategorySaveDTO dto) {
        return WanghlResult.success("修改成功", categoryService.updateCategory(toCategory(dto)));
    }

    @Operation(summary = "删除栏目（管理员）")
    @WanghlRequireRole
    @DeleteMapping("/category/delete")
    public WanghlResult<Void> deleteCategory(@RequestParam Long id) {
        categoryService.deleteCategory(id);
        return WanghlResult.success("删除成功", null);
    }

    @Operation(summary = "修改栏目（RESTful 别名，管理员）")
    @WanghlRequireRole
    @PutMapping("/category/{id}")
    public WanghlResult<WanghlCategory> updateCategoryById(@PathVariable Long id,
                                                          @Valid @RequestBody WanghlCategorySaveDTO dto) {
        dto.setId(id);
        return WanghlResult.success("修改成功", categoryService.updateCategory(toCategory(dto)));
    }

    @Operation(summary = "删除栏目（RESTful 别名，管理员）")
    @WanghlRequireRole
    @DeleteMapping("/category/{id}")
    public WanghlResult<Void> deleteCategoryById(@PathVariable Long id) {
        categoryService.deleteCategory(id);
        return WanghlResult.success("删除成功", null);
    }

    /* ---------- 公开：轮播 ---------- */

    @Operation(summary = "轮播图列表")
    @GetMapping("/banner/list")
    public WanghlResult<List<WanghlBanner>> banners() {
        return WanghlResult.success(categoryService.listBanners());
    }

    /* ---------- 管理员：轮播增删改 ---------- */

    @Operation(summary = "新增轮播图（管理员）")
    @WanghlRequireRole
    @PostMapping("/banner/add")
    public WanghlResult<WanghlBanner> addBanner(@Valid @RequestBody WanghlBannerSaveDTO dto) {
        return WanghlResult.success("新增成功", categoryService.addBanner(toBanner(dto)));
    }

    @Operation(summary = "修改轮播图（管理员）")
    @WanghlRequireRole
    @PutMapping("/banner/update")
    public WanghlResult<WanghlBanner> updateBanner(@Valid @RequestBody WanghlBannerSaveDTO dto) {
        return WanghlResult.success("修改成功", categoryService.updateBanner(toBanner(dto)));
    }

    @Operation(summary = "删除轮播图（管理员）")
    @WanghlRequireRole
    @DeleteMapping("/banner/delete")
    public WanghlResult<Void> deleteBanner(@RequestParam Long id) {
        categoryService.deleteBanner(id);
        return WanghlResult.success("删除成功", null);
    }

    /** 栏目 DTO 转实体 */
    private WanghlCategory toCategory(WanghlCategorySaveDTO dto) {
        WanghlCategory category = new WanghlCategory();
        BeanUtils.copyProperties(dto, category);
        return category;
    }

    /** 轮播 DTO 转实体 */
    private WanghlBanner toBanner(WanghlBannerSaveDTO dto) {
        WanghlBanner banner = new WanghlBanner();
        BeanUtils.copyProperties(dto, banner);
        return banner;
    }
}
