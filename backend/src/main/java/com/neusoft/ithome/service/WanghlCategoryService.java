package com.neusoft.ithome.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.neusoft.ithome.common.WanghlBusinessException;
import com.neusoft.ithome.common.WanghlPageResult;
import com.neusoft.ithome.entity.WanghlBanner;
import com.neusoft.ithome.entity.WanghlCategory;
import com.neusoft.ithome.mapper.WanghlBannerMapper;
import com.neusoft.ithome.mapper.WanghlCategoryMapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

/**
 * 栏目与轮播图业务
 * 姓名：Wanghl（王慧琳）  学号：0731  日期：2026-11-30
 */
@Slf4j
@Service
public class WanghlCategoryService {

    @Autowired
    private WanghlCategoryMapper categoryMapper;

    @Autowired
    private WanghlBannerMapper bannerMapper;

    /* ---------------- 栏目 ---------------- */

    public List<WanghlCategory> listCategories() {
        return categoryMapper.selectList(new LambdaQueryWrapper<WanghlCategory>()
                .eq(WanghlCategory::getStatus, 1)
                .orderByAsc(WanghlCategory::getSort));
    }

    /** 后台栏目分页：支持名称/编码模糊搜索，下拉框传 size=100 取全量 */
    public WanghlPageResult<WanghlCategory> pageAllCategories(String kw, long page, long size) {
        LambdaQueryWrapper<WanghlCategory> wrapper = new LambdaQueryWrapper<>();
        if (kw != null && !kw.trim().isEmpty()) {
            String keyword = kw.trim();
            wrapper.and(w -> w.like(WanghlCategory::getName, keyword)
                    .or().like(WanghlCategory::getCode, keyword));
        }
        wrapper.orderByAsc(WanghlCategory::getSort);
        Page<WanghlCategory> p = categoryMapper.selectPage(new Page<>(page, size), wrapper);
        return new WanghlPageResult<>(p.getTotal(), p.getCurrent(), p.getSize(), p.getRecords());
    }

    public WanghlCategory addCategory(WanghlCategory category) {
        category.setId(null);
        category.setCreateTime(LocalDateTime.now());
        if (category.getStatus() == null) {
            category.setStatus(1);
        }
        categoryMapper.insert(category);
        log.info("新增栏目: id={}, name={}", category.getId(), category.getName());
        return category;
    }

    public WanghlCategory updateCategory(WanghlCategory category) {
        if (category.getId() == null) {
            throw new WanghlBusinessException(400, "栏目ID不能为空");
        }
        categoryMapper.updateById(category);
        return categoryMapper.selectById(category.getId());
    }

    public void deleteCategory(Long id) {
        categoryMapper.deleteById(id);
        log.info("删除栏目: id={}", id);
    }

    /* ---------------- 轮播图 ---------------- */

    public List<WanghlBanner> listBanners() {
        return bannerMapper.selectList(new LambdaQueryWrapper<WanghlBanner>()
                .eq(WanghlBanner::getStatus, 1)
                .orderByAsc(WanghlBanner::getSort));
    }

    public List<WanghlBanner> listAllBanners() {
        return bannerMapper.selectList(new LambdaQueryWrapper<WanghlBanner>()
                .orderByAsc(WanghlBanner::getSort));
    }

    public WanghlBanner addBanner(WanghlBanner banner) {
        banner.setId(null);
        banner.setCreateTime(LocalDateTime.now());
        if (banner.getStatus() == null) {
            banner.setStatus(1);
        }
        bannerMapper.insert(banner);
        log.info("新增轮播图: id={}", banner.getId());
        return banner;
    }

    public WanghlBanner updateBanner(WanghlBanner banner) {
        if (banner.getId() == null) {
            throw new WanghlBusinessException(400, "轮播图ID不能为空");
        }
        bannerMapper.updateById(banner);
        return bannerMapper.selectById(banner.getId());
    }

    public void deleteBanner(Long id) {
        bannerMapper.deleteById(id);
        log.info("删除轮播图: id={}", id);
    }
}
