package com.neusoft.ithome.controller;

import com.neusoft.ithome.common.WanghlBusinessException;
import com.neusoft.ithome.common.WanghlResult;
import com.neusoft.ithome.entity.WanghlNews;
import com.neusoft.ithome.service.WanghlInteractionService;
import com.neusoft.ithome.util.WanghlUserContext;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * 互动接口：收藏（RESTful 主路径 + 旧路径兼容）
 * 姓名：Wanghl（王慧琳）  学号：0731  日期：2026-12-04
 */
@Tag(name = "互动模块", description = "资讯收藏")
@RestController
public class WanghlInteractionController {

    @Autowired
    private WanghlInteractionService interactionService;

    @Operation(summary = "切换收藏状态（RESTful 主路径 POST /favorites/{id}/toggle，兼容旧路径 /favorite/toggle）")
    @PostMapping({"/favorites/{id}/toggle", "/favorite/toggle"})
    public WanghlResult<Boolean> toggleFavorite(
            @PathVariable(value = "id", required = false) Long pathId,
            @RequestBody(required = false) Map<String, Long> body) {
        Long newsId = pathId != null ? pathId : (body == null ? null : body.get("newsId"));
        if (newsId == null) {
            throw new WanghlBusinessException(400, "资讯ID不能为空");
        }
        return WanghlResult.success(interactionService.toggleFavorite(WanghlUserContext.getUserId(), newsId));
    }

    @Operation(summary = "我的收藏列表（RESTful 主路径 GET /favorites，兼容旧路径 /favorite/list）")
    @GetMapping({"/favorites", "/favorite/list"})
    public WanghlResult<List<WanghlNews>> myFavorites() {
        return WanghlResult.success(interactionService.listFavorites(WanghlUserContext.getUserId()));
    }

    @Operation(summary = "是否已收藏（RESTful 主路径 GET /favorites/{id}，兼容旧路径 /favorite/check）")
    @GetMapping({"/favorites/{id}", "/favorite/check"})
    public WanghlResult<Boolean> checkFavorite(
            @PathVariable(value = "id", required = false) Long pathId,
            @RequestParam(value = "newsId", required = false) Long newsId) {
        Long id = pathId != null ? pathId : newsId;
        if (id == null) {
            throw new WanghlBusinessException(400, "资讯ID不能为空");
        }
        return WanghlResult.success(interactionService.isFavorite(WanghlUserContext.getUserId(), id));
    }
}
