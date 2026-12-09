package com.neusoft.ithome.controller;

import com.neusoft.ithome.annotation.WanghlRequireRole;
import com.neusoft.ithome.common.WanghlBusinessException;
import com.neusoft.ithome.common.WanghlPageResult;
import com.neusoft.ithome.common.WanghlResult;
import com.neusoft.ithome.entity.WanghlComment;
import com.neusoft.ithome.service.WanghlCommentService;
import com.neusoft.ithome.util.WanghlJwtUtil;
import com.neusoft.ithome.util.WanghlUserContext;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/**
 * 评论接口（RESTful 主路径 + 旧路径兼容）
 * 姓名：Wanghl（王慧琳）  学号：0731  日期：2026-12-04
 */
@Tag(name = "评论模块", description = "资讯评论列表、发表、删除与投票")
@RestController
public class WanghlCommentController {

    @Autowired
    private WanghlCommentService commentService;

    @Autowired
    private WanghlJwtUtil jwtUtil;

    @Operation(summary = "资讯评论分页列表（RESTful 主路径 GET /news/{newsId}/comments，兼容旧路径 /comment/list）")
    @GetMapping({"/news/{newsId}/comments", "/comment/list"})
    public WanghlResult<WanghlPageResult<WanghlComment>> list(
            @PathVariable(value = "newsId", required = false) Long pathNewsId,
            @RequestParam(value = "newsId", required = false) Long queryNewsId,
            @RequestParam(defaultValue = "1") long page,
            @RequestParam(defaultValue = "10") long size,
            HttpServletRequest request) {
        Long newsId = pathNewsId != null ? pathNewsId : queryNewsId;
        if (newsId == null) {
            throw new WanghlBusinessException(400, "资讯ID不能为空");
        }
        Long viewerId = null;
        String header = request.getHeader("Authorization");
        if (header != null && header.startsWith("Bearer ")) {
            viewerId = jwtUtil.getUserId(header.substring(7));
        }
        return WanghlResult.success(commentService.pageByNews(newsId, page, size, viewerId));
    }

    @Operation(summary = "评论支持/反对（RESTful 主路径 POST /comments/{id}/vote，兼容旧路径 /comment/vote）")
    @PostMapping({"/comments/{id}/vote", "/comment/vote"})
    public WanghlResult<Map<String, Object>> vote(
            @PathVariable(value = "id", required = false) Long pathId,
            @RequestBody Map<String, Object> body) {
        Long commentId = pathId != null ? pathId : Long.valueOf(String.valueOf(body.get("commentId")));
        int type = Integer.parseInt(String.valueOf(body.getOrDefault("type", 1)));
        return WanghlResult.success(commentService.vote(commentId, WanghlUserContext.getUserId(), type));
    }

    @Operation(summary = "发表评论（RESTful 主路径 POST /news/{newsId}/comments，兼容旧路径 /comment/add）")
    @PostMapping({"/news/{newsId}/comments", "/comment/add"})
    public WanghlResult<WanghlComment> add(
            @PathVariable(value = "newsId", required = false) Long pathNewsId,
            @RequestBody Map<String, Object> body) {
        Long newsId = pathNewsId != null ? pathNewsId : Long.valueOf(String.valueOf(body.get("newsId")));
        String content = String.valueOf(body.getOrDefault("content", ""));
        Long parentId = body.get("parentId") == null ? 0L : Long.valueOf(String.valueOf(body.get("parentId")));
        return WanghlResult.success("评论成功",
                commentService.add(newsId, WanghlUserContext.getUserId(), content, parentId));
    }

    @Operation(summary = "后台评论分页列表（RESTful 主路径 GET /admin/comments，兼容旧路径 /comment/admin/list）")
    @WanghlRequireRole
    @GetMapping({"/admin/comments", "/comment/admin/list"})
    public WanghlResult<WanghlPageResult<WanghlComment>> adminList(
            @RequestParam(required = false) String kw,
            @RequestParam(required = false) Long newsId,
            @RequestParam(defaultValue = "1") long page,
            @RequestParam(defaultValue = "10") long size) {
        return WanghlResult.success(commentService.pageForAdmin(page, size, kw, newsId));
    }

    @Operation(summary = "删除评论（RESTful 主路径 DELETE /comments/{id}，本人或管理员）")
    @DeleteMapping({"/comments/{id}", "/comment/{id}"})
    public WanghlResult<Void> delete(@PathVariable Long id) {
        commentService.delete(id, WanghlUserContext.getUserId(), WanghlUserContext.getRole());
        return WanghlResult.success("删除成功", null);
    }
}
