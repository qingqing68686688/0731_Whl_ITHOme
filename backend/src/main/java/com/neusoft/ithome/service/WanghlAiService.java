package com.neusoft.ithome.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.neusoft.ithome.common.WanghlBusinessException;
import com.neusoft.ithome.entity.WanghlAiLog;
import com.neusoft.ithome.entity.WanghlComment;
import com.neusoft.ithome.entity.WanghlNews;
import com.neusoft.ithome.mapper.WanghlAiLogMapper;
import com.neusoft.ithome.mapper.WanghlCommentMapper;
import com.neusoft.ithome.mapper.WanghlNewsMapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.TimeUnit;

/**
 * 大模型调用业务（OpenAI 兼容接口）
 * 文章速览、评论总结、评论润色、术语解释、本文问答；未配置 Key 或调用失败时直接抛业务异常，不返回任何假内容
 * 姓名：Wanghl（王慧琳）  学号：0731  日期：2026-12-08
 */
@Slf4j
@Service
public class WanghlAiService {

    /** 文章速览缓存 24 小时 */
    private static final String CACHE_ARTICLE_SUMMARY = "wanghl:ai:summary:";
    /** 评论总结缓存 30 分钟（key 带评论数，评论变化后自动失效） */
    private static final String CACHE_COMMENT_SUMMARY = "wanghl:ai:comments:";
    /** 术语解释缓存 7 天 */
    private static final String CACHE_TERM = "wanghl:ai:term:";
    /** 本文问答缓存 6 小时（key 含问题摘要） */
    private static final String CACHE_QA = "wanghl:ai:qa:";
    private static final String CACHE_DAILY_BRIEF = "wanghl:ai:brief:";

    /** 正文送模型的最大字数 */
    private static final int ARTICLE_MAX_CHARS = 3000;
    /** 本文问答送模型的正文最大字数 */
    private static final int QA_ARTICLE_MAX_CHARS = 4000;
    /** 本文问答的问题最大字数 */
    private static final int QA_MAX_QUESTION_CHARS = 200;
    /** 评论总结最少评论数 */
    private static final int COMMENT_MIN_COUNT = 5;
    /** 送给模型的评论条数 */
    private static final int COMMENT_MAX_ITEMS = 30;

    @Value("${wanghl.llm.base-url}")
    private String baseUrl;

    @Value("${wanghl.llm.api-key:}")
    private String apiKey;

    @Value("${wanghl.llm.model}")
    private String model;

    @Value("${wanghl.llm.enabled:true}")
    private boolean enabled;

    /** 连接/读取超时均为 60 秒 */
    private final RestTemplate restTemplate = createRestTemplate();

    @Autowired
    private WanghlNewsMapper newsMapper;

    @Autowired
    private WanghlCommentMapper commentMapper;

    @Autowired
    private WanghlAiLogMapper aiLogMapper;

    @Autowired
    private RedisTemplate<String, Object> redisTemplate;

    @Autowired
    private ObjectMapper objectMapper;

    private static RestTemplate createRestTemplate() {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(60_000);
        factory.setReadTimeout(60_000);
        return new RestTemplate(factory);
    }

    // ==================================================================
    // 对外能力
    // ==================================================================

    /**
     * AI 助手问答（保留原接口，未配置 Key 直接报错，不再本地兜底）
     */
    public Map<String, Object> chat(String question) {
        if (question == null || question.isBlank()) {
            throw new WanghlBusinessException(400, "问题不能为空");
        }
        String answer = chatWithLog("chat", null, null,
                "你是 IT之家的科技资讯助手，请用简洁、准确的中文回答科技相关问题，不要编造事实。",
                question.trim(), 0.7, 800);
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("question", question.trim());
        result.put("answer", answer);
        return result;
    }

    /**
     * 文章速览：100 字内摘要 + 3 个关键词
     */
    @SuppressWarnings("unchecked")
    public Map<String, Object> articleSummary(Long newsId) {
        WanghlNews news = newsMapper.selectById(newsId);
        if (news == null || (news.getStatus() != null && news.getStatus() == 0)) {
            throw new WanghlBusinessException(404, "资讯不存在");
        }

        String cacheKey = CACHE_ARTICLE_SUMMARY + newsId;
        Object cached = redisTemplate.opsForValue().get(cacheKey);
        if (cached instanceof Map<?, ?> cachedMap) {
            log.info("文章速览缓存命中: newsId={}", newsId);
            return buildArticleResult(newsId, (Map<String, Object>) cachedMap, true);
        }

        String plainText = truncate(stripHtml(news.getContent() == null ? news.getSummary() : news.getContent()),
                ARTICLE_MAX_CHARS);
        if (plainText.isBlank()) {
            throw new WanghlBusinessException(400, "该文章暂无正文，无法生成速览");
        }

        String systemPrompt = "你是 IT之家的资深科技编辑，擅长把长文章压缩成客观、准确的短摘要。";
        String userPrompt = "请阅读下面这篇科技资讯，输出严格的 JSON（不要输出 JSON 以外的任何文字）：\n"
                + "{\"summary\":\"100 字以内的中文摘要，客观概括核心信息\",\"keywords\":[\"关键词1\",\"关键词2\",\"关键词3\"]}\n"
                + "要求：关键词 3 个，每个 2~8 个字，能代表文章主题；摘要不夸大、不编造。\n"
                + "标题：" + news.getTitle() + "\n正文：\n" + plainText;

        String content = chatWithLog("summary", newsId, null, systemPrompt, userPrompt, 0.3, 500);

        String summary = null;
        List<String> keywords = new ArrayList<>();
        JsonNode node = readJsonObject(content);
        if (node != null) {
            String parsed = node.path("summary").asText("").trim();
            if (!parsed.isEmpty()) {
                summary = parsed;
            }
            JsonNode keywordNode = node.path("keywords");
            if (keywordNode.isArray()) {
                keywordNode.forEach(k -> {
                    String word = k.asText("").trim();
                    if (!word.isEmpty() && keywords.size() < 5) {
                        keywords.add(word);
                    }
                });
            }
        }
        if (summary == null) {
            // 模型没有按 JSON 输出时，把整段文本当作摘要，关键词留空，绝不编造
            summary = content.trim();
        }

        Map<String, Object> cacheValue = new LinkedHashMap<>();
        cacheValue.put("summary", summary);
        cacheValue.put("keywords", keywords);
        redisTemplate.opsForValue().set(cacheKey, cacheValue, 24, TimeUnit.HOURS);

        return buildArticleResult(newsId, cacheValue, false);
    }

    /**
     * 评论总结：提炼 3 个观点 + 整体情绪
     */
    @SuppressWarnings("unchecked")
    public Map<String, Object> commentSummary(Long newsId) {
        WanghlNews news = newsMapper.selectById(newsId);
        if (news == null || (news.getStatus() != null && news.getStatus() == 0)) {
            throw new WanghlBusinessException(404, "资讯不存在");
        }

        long commentCount = commentMapper.selectCount(new LambdaQueryWrapper<WanghlComment>()
                .eq(WanghlComment::getNewsId, newsId)
                .eq(WanghlComment::getStatus, 1));
        if (commentCount < COMMENT_MIN_COUNT) {
            throw new WanghlBusinessException(400, "评论太少，暂不生成总结");
        }

        String cacheKey = CACHE_COMMENT_SUMMARY + newsId + ":" + commentCount;
        Object cached = redisTemplate.opsForValue().get(cacheKey);
        if (cached instanceof Map<?, ?> cachedMap) {
            log.info("评论总结缓存命中: newsId={}, commentCount={}", newsId, commentCount);
            return buildCommentResult(newsId, (Map<String, Object>) cachedMap, commentCount, true);
        }

        List<WanghlComment> comments = commentMapper.selectPage(new Page<>(1, COMMENT_MAX_ITEMS),
                new LambdaQueryWrapper<WanghlComment>()
                        .eq(WanghlComment::getNewsId, newsId)
                        .eq(WanghlComment::getStatus, 1)
                        .orderByDesc(WanghlComment::getLikeCount)
                        .orderByDesc(WanghlComment::getCreateTime)).getRecords();

        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < comments.size(); i++) {
            String nickname = disguiseNickname(i);
            sb.append(nickname).append("：").append(oneLine(comments.get(i).getContent())).append('\n');
        }

        String systemPrompt = "你是 IT之家的评论运营编辑，擅长从网友评论中提炼共识、分歧和整体情绪。";
        String userPrompt = "下面是《" + news.getTitle() + "》的热门评论，请输出严格的 JSON（不要输出 JSON 以外的任何文字）：\n"
                + "{\"points\":[\"观点1\",\"观点2\",\"观点3\"],\"sentiment\":\"好评\"}\n"
                + "要求：points 正好 3 条，每条 20~40 字，概括网友的主要看法（含支持与质疑），不编造评论里没有的内容；"
                + "sentiment 只能取 好评、中性、吐槽 三者之一。\n评论：\n" + sb;

        String content = chatWithLog("comments", newsId, null, systemPrompt, userPrompt, 0.4, 600);

        List<String> points = new ArrayList<>();
        String sentiment = null;
        JsonNode node = readJsonObject(content);
        if (node != null) {
            JsonNode pointNode = node.path("points");
            if (pointNode.isArray()) {
                pointNode.forEach(p -> {
                    String point = p.asText("").trim();
                    if (!point.isEmpty() && points.size() < 5) {
                        points.add(point);
                    }
                });
            }
            String parsedSentiment = node.path("sentiment").asText("").trim();
            if (parsedSentiment.contains("好评") || parsedSentiment.contains("中性")
                    || parsedSentiment.contains("吐槽")) {
                sentiment = parsedSentiment.contains("好评") ? "好评"
                        : parsedSentiment.contains("吐槽") ? "吐槽" : "中性";
            }
        }
        if (points.isEmpty()) {
            throw new WanghlBusinessException(503, "AI 服务暂时不可用，请稍后再试");
        }
        if (sentiment == null) {
            sentiment = "中性";
        }

        Map<String, Object> cacheValue = new LinkedHashMap<>();
        cacheValue.put("points", points);
        cacheValue.put("sentiment", sentiment);
        redisTemplate.opsForValue().set(cacheKey, cacheValue, 30, TimeUnit.MINUTES);

        return buildCommentResult(newsId, cacheValue, commentCount, false);
    }

    /**
     * 本文智能问答：只依据当前文章回答，不引入文章以外的知识
     */
    public Map<String, Object> articleAsk(Long newsId, String question) {
        WanghlNews news = newsId == null ? null : newsMapper.selectById(newsId);
        if (news == null || (news.getStatus() != null && news.getStatus() == 0)) {
            throw new WanghlBusinessException(404, "资讯不存在");
        }

        String cleanQuestion = question == null ? "" : question.trim();
        if (cleanQuestion.isEmpty()) {
            throw new WanghlBusinessException(400, "问题不能为空");
        }
        if (cleanQuestion.length() > QA_MAX_QUESTION_CHARS) {
            throw new WanghlBusinessException(400, "问题不能超过 200 个字符");
        }

        String cacheKey = CACHE_QA + newsId + ":" + md5(cleanQuestion.toLowerCase());
        Object cached = redisTemplate.opsForValue().get(cacheKey);
        if (cached instanceof String cachedAnswer && !cachedAnswer.isBlank()) {
            log.info("本文问答缓存命中: newsId={}", newsId);
            return buildQaResult(newsId, cleanQuestion, cachedAnswer, true);
        }

        String plainText = truncate(stripHtml(news.getContent() == null ? news.getSummary() : news.getContent()),
                QA_ARTICLE_MAX_CHARS);

        String systemPrompt = "你是 IT之家的文章助手，只能依据给定文章内容回答用户问题，不得使用文章以外的知识。";
        String userPrompt = "文章标题：" + news.getTitle() + "\n文章正文：\n" + plainText
                + "\n\n用户问题：" + cleanQuestion
                + "\n要求：回答简洁准确，优先引用文章中的信息；如果文章没有提及，请直接说明“文章未提及”，不要编造。";

        String answer = chatWithLog("qa", newsId, null, systemPrompt, userPrompt, 0.3, 600).trim();
        redisTemplate.opsForValue().set(cacheKey, answer, 6, TimeUnit.HOURS);
        return buildQaResult(newsId, cleanQuestion, answer, false);
    }

    /**
     * 评论润色：保留原意，改得通顺口语化
     */
    public Map<String, Object> polishComment(String content, Long userId) {
        if (content == null || content.isBlank()) {
            throw new WanghlBusinessException(400, "评论内容不能为空");
        }
        String original = content.trim();
        if (original.length() > 300) {
            throw new WanghlBusinessException(400, "评论内容不能超过 300 字");
        }

        String systemPrompt = "你是中文社交媒体编辑，只负责把网友评论改得更通顺口语化，不改变作者立场。";
        String userPrompt = "请润色下面这条评论：保留原意，语气口语化、通顺、符合中文表达习惯，不添加任何新的事实或观点，"
                + "不加引号、不加解释，只输出润色后的正文。\n原评论：\n" + original;

        String polished = chatWithLog("polish", null, userId, systemPrompt, userPrompt, 0.5, 300);
        polished = cleanPlainAnswer(polished);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("original", original);
        result.put("polished", polished);
        return result;
    }

    /**
     * 术语解释：面向普通读者解释科技/网络术语
     */
    @SuppressWarnings("unchecked")
    public Map<String, Object> explainTerm(String term, String context) {
        if (term == null || term.isBlank()) {
            throw new WanghlBusinessException(400, "术语不能为空");
        }
        String cleanTerm = term.trim();
        if (cleanTerm.length() > 30) {
            throw new WanghlBusinessException(400, "术语不能超过 30 个字符");
        }
        String cleanContext = context == null ? "" : truncate(context.trim(), 200);

        String cacheKey = CACHE_TERM + md5(cleanTerm);
        Object cached = redisTemplate.opsForValue().get(cacheKey);
        if (cached instanceof String explanation && !explanation.isBlank()) {
            log.info("术语解释缓存命中: term={}", cleanTerm);
            return buildTermResult(cleanTerm, explanation, true);
        }

        String systemPrompt = "你是 IT之家的科普编辑，擅长用大白话解释科技与网络术语。";
        String userPrompt = "请面向没有专业背景的普通读者，用 2~3 句话解释术语「" + cleanTerm + "」。"
                + (cleanContext.isEmpty() ? "" : "它出现在这样的语境里：" + cleanContext + "。")
                + "要求：通俗、准确；如果不确定含义就说明不确定，绝不编造；只输出解释正文，不要标题、不要列表。";

        String explanation = cleanPlainAnswer(chatWithLog("term", null, null, systemPrompt, userPrompt, 0.4, 300));
        redisTemplate.opsForValue().set(cacheKey, explanation, 7, TimeUnit.DAYS);
        return buildTermResult(cleanTerm, explanation, false);
    }

    // ==================================================================
    // 大模型调用
    // ==================================================================

    /**
     * 调用 OpenAI 兼容的 chat/completions 接口
     * 未配置 Key → 503「AI 服务未配置」；调用失败/超时/鉴权失败/余额不足 → 503「AI 服务暂时不可用」
     */
    /**
     * AI 今日科技简报：聚合热榜前 5 条，生成 3 条要闻 + 一句趋势判断
     * 公开接口，按小时缓存 1 小时，避免重复调用大模型
     */
    @SuppressWarnings("unchecked")
    public Map<String, Object> dailyBrief() {
        String hourKey = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyyMMddHH"));
        String cacheKey = CACHE_DAILY_BRIEF + hourKey;
        Object cached = redisTemplate.opsForValue().get(cacheKey);
        if (cached instanceof Map<?, ?> cachedMap) {
            log.info("AI 每日简报缓存命中: {}", cacheKey);
            return buildBriefResult((Map<String, Object>) cachedMap, true);
        }

        Page<WanghlNews> page = newsMapper.selectPage(new Page<>(1, 5),
                new LambdaQueryWrapper<WanghlNews>()
                        .eq(WanghlNews::getStatus, 1)
                        .orderByDesc(WanghlNews::getViewCount)
                        .orderByDesc(WanghlNews::getPublishTime));
        List<WanghlNews> topNews = page.getRecords();
        if (topNews == null || topNews.isEmpty()) {
            throw new WanghlBusinessException(404, "暂无可生成简报的资讯");
        }

        StringBuilder newsText = new StringBuilder();
        for (int i = 0; i < topNews.size(); i++) {
            WanghlNews news = topNews.get(i);
            newsText.append(i + 1).append(". ").append(news.getTitle()).append("：")
                    .append(truncate(oneLine(news.getSummary()), 120)).append("\n");
        }

        String systemPrompt = "你是 IT之家的主编，擅长从当天科技资讯中提炼重点，语言客观、简洁，不夸大、不编造。";
        String userPrompt = "以下是当前热榜前 " + topNews.size() + " 条科技资讯：\n" + newsText
                + "请输出严格的 JSON（不要输出 JSON 以外的任何文字）：\n"
                + "{\"headline\":\"今日简报标题，20 字以内\","
                + "\"points\":[\"要闻1\",\"要闻2\",\"要闻3\"],"
                + "\"trend\":\"一句话趋势判断，30 字以内\"}\n"
                + "要求：points 固定 3 条，每条 25 字以内，必须来自上面给出的资讯，不得添加未出现的事实。";

        String content = chatWithLog("brief", null, null, systemPrompt, userPrompt, 0.4, 500);

        String headline = "今日科技简报";
        List<String> points = new ArrayList<>();
        String trend = "";
        JsonNode node = readJsonObject(content);
        if (node != null) {
            String parsedHeadline = node.path("headline").asText("").trim();
            if (!parsedHeadline.isEmpty()) {
                headline = parsedHeadline;
            }
            JsonNode pointNode = node.path("points");
            if (pointNode.isArray()) {
                pointNode.forEach(p -> {
                    String text = p.asText("").trim();
                    if (!text.isEmpty() && points.size() < 5) {
                        points.add(text);
                    }
                });
            }
            trend = node.path("trend").asText("").trim();
        }
        if (points.isEmpty()) {
            // 模型未按 JSON 输出时，按行拆分为要点，内容仍全部来自模型，不编造
            for (String line : content.split("\\r?\\n")) {
                String text = line.replaceFirst("^[\\s\\-*•\\d.、]+", "").trim();
                if (!text.isEmpty() && points.size() < 5) {
                    points.add(text);
                }
            }
        }
        if (points.isEmpty()) {
            throw new WanghlBusinessException(503, "AI 简报生成失败，请稍后重试");
        }

        Map<String, Object> cacheValue = new LinkedHashMap<>();
        cacheValue.put("headline", headline);
        cacheValue.put("points", points);
        cacheValue.put("trend", trend);
        cacheValue.put("newsCount", topNews.size());
        cacheValue.put("generatedAt", LocalDateTime.now().toString());
        redisTemplate.opsForValue().set(cacheKey, cacheValue, 1, TimeUnit.HOURS);

        return buildBriefResult(cacheValue, false);
    }

    private Map<String, Object> buildBriefResult(Map<String, Object> value, boolean cached) {
        Map<String, Object> result = new LinkedHashMap<>(value);
        result.put("cached", cached);
        return result;
    }

    private String chat(String systemPrompt, String userPrompt, double temperature, int maxTokens) {
        if (!enabled) {
            throw new WanghlBusinessException(503, "AI 服务未配置，请联系管理员");
        }
        if (apiKey == null || apiKey.isBlank()) {
            throw new WanghlBusinessException(503, "AI 服务未配置，请联系管理员");
        }
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            headers.setBearerAuth(apiKey.trim());

            Map<String, Object> body = new LinkedHashMap<>();
            body.put("model", model);
            body.put("messages", List.of(
                    Map.of("role", "system", "content", systemPrompt),
                    Map.of("role", "user", "content", userPrompt)
            ));
            body.put("temperature", temperature);
            body.put("max_tokens", maxTokens);

            HttpEntity<Map<String, Object>> entity = new HttpEntity<>(body, headers);
            Map<?, ?> response = restTemplate.postForObject(baseUrl, entity, Map.class);
            if (response == null) {
                throw new IllegalStateException("大模型返回为空");
            }
            List<?> choices = (List<?>) response.get("choices");
            if (choices == null || choices.isEmpty()) {
                throw new IllegalStateException("大模型返回缺少 choices");
            }
            Map<?, ?> message = (Map<?, ?>) ((Map<?, ?>) choices.get(0)).get("message");
            String content = message == null ? null : String.valueOf(message.get("content"));
            if (content == null || content.isBlank() || "null".equals(content)) {
                throw new IllegalStateException("大模型返回内容为空");
            }
            return content.trim();
        } catch (WanghlBusinessException e) {
            throw e;
        } catch (Exception e) {
            log.error("大模型调用失败: {}", e.getMessage());
            throw new WanghlBusinessException(503, "AI 服务暂时不可用，请稍后再试");
        }
    }

    /** 带调用日志的包装：成功/失败都记录一条 wanghl_ai_log，日志异常不影响主流程 */
    private String chatWithLog(String type, Long newsId, Long userId,
                               String systemPrompt, String userPrompt, double temperature, int maxTokens) {
        long start = System.currentTimeMillis();
        String status = "FAIL";
        try {
            String answer = chat(systemPrompt, userPrompt, temperature, maxTokens);
            status = "SUCCESS";
            return answer;
        } finally {
            writeLog(type, newsId, userId, status, (int) (System.currentTimeMillis() - start));
        }
    }

    private void writeLog(String type, Long newsId, Long userId, String status, int durationMs) {
        try {
            WanghlAiLog aiLog = new WanghlAiLog();
            aiLog.setType(type);
            aiLog.setNewsId(newsId);
            aiLog.setUserId(userId);
            aiLog.setStatus(status);
            aiLog.setDurationMs(durationMs);
            aiLog.setCreateTime(LocalDateTime.now());
            aiLogMapper.insert(aiLog);
            log.info("AI 调用: type={}, newsId={}, userId={}, status={}, duration={}ms",
                    type, newsId, userId, status, durationMs);
        } catch (Exception e) {
            log.warn("写入 AI 调用日志失败: {}", e.getMessage());
        }
    }

    // ==================================================================
    // 文本与 JSON 工具
    // ==================================================================

    private Map<String, Object> buildArticleResult(Long newsId, Map<String, Object> value, boolean cached) {
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("newsId", newsId);
        result.put("summary", value.get("summary"));
        result.put("keywords", value.get("keywords") == null ? List.of() : value.get("keywords"));
        result.put("cached", cached);
        return result;
    }

    private Map<String, Object> buildCommentResult(Long newsId, Map<String, Object> value,
                                                   long commentCount, boolean cached) {
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("newsId", newsId);
        result.put("points", value.get("points") == null ? List.of() : value.get("points"));
        result.put("sentiment", value.get("sentiment"));
        result.put("commentCount", commentCount);
        result.put("cached", cached);
        return result;
    }

    private Map<String, Object> buildQaResult(Long newsId, String question, String answer, boolean cached) {
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("newsId", newsId);
        result.put("question", question);
        result.put("answer", answer);
        result.put("cached", cached);
        return result;
    }

    private Map<String, Object> buildTermResult(String term, String explanation, boolean cached) {
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("term", term);
        result.put("explanation", explanation);
        result.put("cached", cached);
        return result;
    }

    /** 昵称脱敏：按出现顺序映射为 网友A、网友B…… */
    private String disguiseNickname(int index) {
        int round = index / 26;
        char letter = (char) ('A' + index % 26);
        return round == 0 ? "网友" + letter : "网友" + letter + (round + 1);
    }

    /** 去掉 HTML 标签与常见实体，保留纯文本 */
    private String stripHtml(String html) {
        if (html == null) {
            return "";
        }
        String text = html.replaceAll("(?is)<script.*?</script>", " ")
                .replaceAll("(?is)<style.*?</style>", " ")
                .replaceAll("(?i)<br\\s*/?>", "\n")
                .replaceAll("(?i)</p>", "\n")
                .replaceAll("<[^>]+>", " ")
                .replace("&nbsp;", " ")
                .replace("&amp;", "&")
                .replace("&lt;", "<")
                .replace("&gt;", ">")
                .replace("&quot;", "\"")
                .replace("&#39;", "'");
        return text.replaceAll("[ \\t\\x0B\\f\\r]+", " ")
                .replaceAll("\\n{3,}", "\n\n")
                .trim();
    }

    private String truncate(String text, int maxChars) {
        if (text == null) {
            return "";
        }
        String trimmed = text.trim();
        return trimmed.length() <= maxChars ? trimmed : trimmed.substring(0, maxChars);
    }

    private String oneLine(String text) {
        return text == null ? "" : text.replaceAll("\\s+", " ").trim();
    }

    /** 去掉模型可能包裹的代码块、引号、多余解释 */
    private String cleanPlainAnswer(String text) {
        if (text == null) {
            return "";
        }
        String result = text.trim();
        if (result.startsWith("```")) {
            int firstLineEnd = result.indexOf('\n');
            if (firstLineEnd > 0) {
                result = result.substring(firstLineEnd + 1);
            }
            int fenceEnd = result.lastIndexOf("```");
            if (fenceEnd >= 0) {
                result = result.substring(0, fenceEnd);
            }
            result = result.trim();
        }
        if (result.length() >= 2 && (result.startsWith("\"") && result.endsWith("\"")
                || result.startsWith("“") && result.endsWith("”"))) {
            result = result.substring(1, result.length() - 1).trim();
        }
        return result;
    }

    private JsonNode readJsonObject(String text) {
        if (text == null) {
            return null;
        }
        int start = text.indexOf('{');
        int end = text.lastIndexOf('}');
        if (start < 0 || end <= start) {
            return null;
        }
        try {
            return objectMapper.readTree(text.substring(start, end + 1));
        } catch (Exception e) {
            log.warn("AI 返回内容不是合法 JSON: {}", e.getMessage());
            return null;
        }
    }

    private String md5(String text) {
        try {
            MessageDigest digest = MessageDigest.getInstance("MD5");
            byte[] bytes = digest.digest(text.getBytes(StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder();
            for (byte b : bytes) {
                sb.append(String.format("%02x", b));
            }
            return sb.toString();
        } catch (Exception e) {
            return Integer.toHexString(text.hashCode());
        }
    }
}
