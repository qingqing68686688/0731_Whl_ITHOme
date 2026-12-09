package com.neusoft.ithome.controller;

import com.neusoft.ithome.annotation.WanghlRequireRole;
import com.neusoft.ithome.common.WanghlPageResult;
import com.neusoft.ithome.common.WanghlResult;
import com.neusoft.ithome.dto.WanghlNewsSaveDTO;
import com.neusoft.ithome.entity.WanghlNews;
import com.neusoft.ithome.service.WanghlNewsService;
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
 * 后台资讯管理（RESTful 主接口）
 * 姓名：Wanghl（王慧琳）  学号：0731  日期：2026-12-09
 */
@Tag(name = "后台资讯管理", description = "RESTful 风格的资讯增删改查")
@RestController
@RequestMapping("/admin/news")
public class WanghlAdminNewsController {

    @Autowired
    private WanghlNewsService newsService;

    @Operation(summary = "资讯分页列表（管理员，含草稿，支持关键词搜索）")
    @WanghlRequireRole
    @GetMapping
    public WanghlResult<WanghlPageResult<WanghlNews>> list(
            @RequestParam(required = false) String kw,
            @RequestParam(defaultValue = "1") long page,
            @RequestParam(defaultValue = "10") long size) {
        return WanghlResult.success(newsService.pageForAdmin(page, size, kw));
    }

    @Operation(summary = "新增资讯（管理员）")
    @WanghlRequireRole
    @PostMapping
    public WanghlResult<WanghlNews> add(@Valid @RequestBody WanghlNewsSaveDTO dto) {
        return WanghlResult.success("新增成功", newsService.add(toEntity(dto)));
    }

    @Operation(summary = "修改资讯（管理员）")
    @WanghlRequireRole
    @PutMapping("/{id}")
    public WanghlResult<WanghlNews> update(@PathVariable Long id, @Valid @RequestBody WanghlNewsSaveDTO dto) {
        dto.setId(id);
        return WanghlResult.success("修改成功", newsService.update(toEntity(dto)));
    }

    @Operation(summary = "删除资讯（管理员）")
    @WanghlRequireRole
    @DeleteMapping("/{id}")
    public WanghlResult<Void> delete(@PathVariable Long id) {
        newsService.delete(id);
        return WanghlResult.success("删除成功", null);
    }

    private WanghlNews toEntity(WanghlNewsSaveDTO dto) {
        WanghlNews news = new WanghlNews();
        BeanUtils.copyProperties(dto, news);
        return news;
    }
}
