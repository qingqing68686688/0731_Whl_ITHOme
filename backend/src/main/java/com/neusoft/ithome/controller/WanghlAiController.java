package com.neusoft.ithome.controller;

import com.neusoft.ithome.common.WanghlResult;
import com.neusoft.ithome.service.WanghlAiService;
import com.neusoft.ithome.util.WanghlUserContext;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/**
 * AI 大模型接口：文章速览、评论总结、评论润色、术语解释、本文问答、助手问答
 * 姓名：Wanghl（王慧琳）  学号：0731  日期：2026-12-08
 */
@Tag(name = "AI 大模型", description = "文章速览、评论总结、评论润色、术语解释、本文问答、助手问答")
@RestController
@RequestMapping("/ai")
public class WanghlAiController {

    @Autowired
    private WanghlAiService aiService;

    @Operation(summary = "AI 今日科技简报：聚合热榜前 5 条，生成 3 条要闻与趋势判断（公开，缓存 1 小时）")
    @GetMapping("/daily-brief")
    public WanghlResult<Map<String, Object>> dailyBrief() {
        return WanghlResult.success("AI 生成，仅供参考", aiService.dailyBrief());
    }

    @Operation(summary = "文章速览：AI 生成 100 字摘要与关键词（公开，Redis 缓存 24 小时）")
    @GetMapping("/article/summary")
    public WanghlResult<Map<String, Object>> articleSummary(
            @Parameter(description = "资讯ID") @RequestParam Long newsId) {
        return WanghlResult.success("AI 生成，仅供参考", aiService.articleSummary(newsId));
    }

    @Operation(summary = "评论总结：AI 提炼 3 个观点与整体情绪（公开，评论少于 5 条不生成）")
    @GetMapping("/comments/summary")
    public WanghlResult<Map<String, Object>> commentSummary(
            @Parameter(description = "资讯ID") @RequestParam Long newsId) {
        return WanghlResult.success("AI 生成，仅供参考", aiService.commentSummary(newsId));
    }

    @Operation(summary = "本文智能问答：仅依据当前文章回答（公开，Redis 缓存 6 小时）")
    @PostMapping("/article/ask")
    public WanghlResult<Map<String, Object>> articleAsk(@RequestBody Map<String, Object> body) {
        Object rawId = body.get("newsId");
        Long newsId = null;
        if (rawId != null && !String.valueOf(rawId).isBlank()) {
            try {
                newsId = Long.valueOf(String.valueOf(rawId).trim());
            } catch (NumberFormatException e) {
                newsId = null;
            }
        }
        Object rawQuestion = body.get("question");
        return WanghlResult.success("AI 生成，仅供参考",
                aiService.articleAsk(newsId, rawQuestion == null ? null : String.valueOf(rawQuestion)));
    }

    @Operation(summary = "评论润色（需登录，正文不超过 300 字）")
    @PostMapping("/comment/polish")
    public WanghlResult<Map<String, Object>> polishComment(@RequestBody Map<String, String> body) {
        return WanghlResult.success(aiService.polishComment(body.get("content"), WanghlUserContext.getUserId()));
    }

    @Operation(summary = "科技/网络术语解释（公开，术语不超过 30 字）")
    @PostMapping("/term/explain")
    public WanghlResult<Map<String, Object>> explainTerm(@RequestBody Map<String, String> body) {
        return WanghlResult.success("AI 生成，仅供参考",
                aiService.explainTerm(body.get("term"), body.get("context")));
    }

    @Operation(summary = "AI 助手问答（公开，未配置 Key 时返回服务未配置）")
    @PostMapping("/chat")
    public WanghlResult<Map<String, Object>> chat(@RequestBody Map<String, String> body) {
        return WanghlResult.success(aiService.chat(body.get("question")));
    }
}
