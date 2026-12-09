package com.neusoft.ithome.controller;

import com.neusoft.ithome.annotation.WanghlRequireRole;
import com.neusoft.ithome.common.WanghlBusinessException;
import com.neusoft.ithome.common.WanghlPageResult;
import com.neusoft.ithome.common.WanghlResult;
import com.neusoft.ithome.dto.WanghlNewsSaveDTO;
import com.neusoft.ithome.entity.WanghlNews;
import com.neusoft.ithome.service.WanghlNewsService;
import com.neusoft.ithome.util.WanghlJwtUtil;
import com.neusoft.ithome.util.WanghlUserContext;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.beans.BeanUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * 资讯接口（列表、详情、搜索、热门公开；增删改需管理员）
 * 姓名：Wanghl（王慧琳）  学号：0731  日期：2026-12-04
 */
@Tag(name = "资讯模块", description = "列表、详情、搜索、热门、后台增删改")
@RestController
@RequestMapping("/news")
public class WanghlNewsController {

    @Autowired
    private WanghlNewsService newsService;

    @Autowired
    private WanghlJwtUtil jwtUtil;

    /** 公开接口里可选解析当前登录用户（未登录返回 null） */
    private Long viewerId(HttpServletRequest request) {
        String header = request.getHeader("Authorization");
        if (header != null && header.startsWith("Bearer ")) {
            return jwtUtil.getUserId(header.substring(7));
        }
        return null;
    }

    @Operation(summary = "文章价值投票统计（RESTful 主路径 GET /news/{id}/vote，兼容旧路径 /news/vote/stat）")
    @GetMapping({"/{id}/vote", "/vote/stat"})
    public WanghlResult<Map<String, Object>> voteStat(
            @PathVariable(value = "id", required = false) Long pathId,
            @RequestParam(value = "newsId", required = false) Long newsId,
            HttpServletRequest request) {
        Long id = pathId != null ? pathId : newsId;
        if (id == null) {
            throw new WanghlBusinessException(400, "资讯ID不能为空");
        }
        return WanghlResult.success(newsService.voteStats(id, viewerId(request)));
    }

    @Operation(summary = "文章价值投票（RESTful 主路径 POST /news/{id}/vote，兼容旧路径 /news/vote）")
    @PostMapping({"/{id}/vote", "/vote"})
    public WanghlResult<Map<String, Object>> vote(
            @PathVariable(value = "id", required = false) Long pathId,
            @RequestBody Map<String, Object> body) {
        Long newsId = pathId != null ? pathId : Long.valueOf(String.valueOf(body.get("newsId")));
        int type = Integer.parseInt(String.valueOf(body.getOrDefault("type", 1)));
        return WanghlResult.success(newsService.vote(newsId, WanghlUserContext.getUserId(), type));
    }

    @Operation(summary = "资讯分页列表（RESTful 主路径 GET /news，兼容旧路径 /news/list）")
    @GetMapping({"", "/list"})
    public WanghlResult<WanghlPageResult<WanghlNews>> list(
            @Parameter(description = "页码") @RequestParam(defaultValue = "1") long page,
            @Parameter(description = "每页条数") @RequestParam(defaultValue = "10") long size,
            @Parameter(description = "栏目ID，可选") @RequestParam(required = false) Long categoryId) {
        return WanghlResult.success(newsService.page(page, size, categoryId, null));
    }

    @Operation(summary = "资讯详情（RESTful 主路径 GET /news/{id}，兼容旧路径 /news/detail?id=）")
    @GetMapping({"/{id}", "/detail"})
    public WanghlResult<WanghlNews> detail(
            @Parameter(description = "资讯ID（路径参数）") @PathVariable(value = "id", required = false) Long pathId,
            @Parameter(description = "资讯ID（兼容旧查询参数）") @RequestParam(value = "id", required = false) Long queryId) {
        Long id = pathId != null ? pathId : queryId;
        if (id == null) {
            throw new WanghlBusinessException(400, "资讯ID不能为空");
        }
        return WanghlResult.success(newsService.detail(id));
    }

    @Operation(summary = "资讯关键词搜索")
    @GetMapping("/search")
    public WanghlResult<WanghlPageResult<WanghlNews>> search(
            @Parameter(description = "关键词") @RequestParam String kw,
            @RequestParam(defaultValue = "1") long page,
            @RequestParam(defaultValue = "10") long size) {
        return WanghlResult.success(newsService.search(kw, page, size));
    }

    @Operation(summary = "热门资讯")
    @GetMapping("/hot")
    public WanghlResult<List<WanghlNews>> hot(@RequestParam(defaultValue = "5") int limit) {
        return WanghlResult.success(newsService.hot(limit));
    }

    @Operation(summary = "后台资讯分页列表（管理员，含草稿）")
    @WanghlRequireRole
    @GetMapping("/admin/list")
    public WanghlResult<WanghlPageResult<WanghlNews>> adminList(
            @RequestParam(required = false) String kw,
            @RequestParam(defaultValue = "1") long page,
            @RequestParam(defaultValue = "10") long size) {
        return WanghlResult.success(newsService.pageForAdmin(page, size, kw));
    }

    @Operation(summary = "新增资讯（管理员）")
    @WanghlRequireRole
    @PostMapping("/add")
    public WanghlResult<WanghlNews> add(@Valid @RequestBody WanghlNewsSaveDTO dto) {
        return WanghlResult.success("新增成功", newsService.add(toEntity(dto)));
    }

    @Operation(summary = "修改资讯（管理员）")
    @WanghlRequireRole
    @PutMapping("/update")
    public WanghlResult<WanghlNews> update(@Valid @RequestBody WanghlNewsSaveDTO dto) {
        return WanghlResult.success("修改成功", newsService.update(toEntity(dto)));
    }

    @Operation(summary = "删除资讯（管理员）")
    @WanghlRequireRole
    @DeleteMapping("/delete")
    public WanghlResult<Void> delete(@RequestParam Long id) {
        newsService.delete(id);
        return WanghlResult.success("删除成功", null);
    }

    @Operation(summary = "修改资讯（RESTful 别名，管理员）")
    @WanghlRequireRole
    @PutMapping("/{id}")
    public WanghlResult<WanghlNews> updateById(@PathVariable Long id, @Valid @RequestBody WanghlNewsSaveDTO dto) {
        dto.setId(id);
        return WanghlResult.success("修改成功", newsService.update(toEntity(dto)));
    }

    @Operation(summary = "删除资讯（RESTful 别名，管理员）")
    @WanghlRequireRole
    @DeleteMapping("/{id}")
    public WanghlResult<Void> deleteById(@PathVariable Long id) {
        newsService.delete(id);
        return WanghlResult.success("删除成功", null);
    }

    /** 保存 DTO 转实体 */
    private WanghlNews toEntity(WanghlNewsSaveDTO dto) {
        WanghlNews news = new WanghlNews();
        BeanUtils.copyProperties(dto, news);
        return news;
    }
}
