package com.neusoft.ithome.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.metadata.IPage;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.neusoft.ithome.common.WanghlBusinessException;
import com.neusoft.ithome.common.WanghlPageResult;
import com.neusoft.ithome.entity.WanghlNews;
import com.neusoft.ithome.entity.WanghlNewsVote;
import com.neusoft.ithome.mapper.WanghlNewsMapper;
import com.neusoft.ithome.mapper.WanghlNewsVoteMapper;
import com.neusoft.ithome.util.WanghlRedisUtil;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.TimeUnit;

/**
 * 资讯业务：列表、详情、搜索、热门、后台增删改
 * 姓名：Wanghl（王慧琳）  学号：0731  日期：2026-12-04
 */
@Slf4j
@Service
public class WanghlNewsService {

    private static final String CACHE_NEWS_DETAIL = "wanghl:news:detail:";
    private static final String CACHE_NEWS_HOT = "wanghl:news:hot";

    @Autowired
    private WanghlNewsMapper newsMapper;

    @Autowired
    private WanghlRedisUtil redisUtil;

    @Autowired
    private WanghlNewsVoteMapper voteMapper;

    /** 文章价值投票统计：有价值数、无价值数、我的投票（未登录为 -1） */
    public Map<String, Object> voteStats(Long newsId, Long viewerId) {
        long valuable = voteMapper.selectCount(new LambdaQueryWrapper<WanghlNewsVote>()
                .eq(WanghlNewsVote::getNewsId, newsId).eq(WanghlNewsVote::getVoteType, 1));
        long worthless = voteMapper.selectCount(new LambdaQueryWrapper<WanghlNewsVote>()
                .eq(WanghlNewsVote::getNewsId, newsId).eq(WanghlNewsVote::getVoteType, 0));
        int myVote = -1;
        if (viewerId != null) {
            WanghlNewsVote mine = voteMapper.selectOne(new LambdaQueryWrapper<WanghlNewsVote>()
                    .eq(WanghlNewsVote::getNewsId, newsId).eq(WanghlNewsVote::getUserId, viewerId));
            if (mine != null && mine.getVoteType() != null) myVote = mine.getVoteType();
        }
        Map<String, Object> data = new HashMap<>();
        data.put("newsId", newsId);
        data.put("valuable", valuable);
        data.put("worthless", worthless);
        data.put("myVote", myVote);
        return data;
    }

    /** 文章价值投票：同一用户同一文章只保留一票，可取消或切换 */
    /** 文章价值投票：同一用户同一文章只保留一票，可取消或切换 */
    public Map<String, Object> vote(Long newsId, Long userId, int type) {
        WanghlNews news = newsMapper.selectById(newsId);
        if (news == null || (news.getStatus() != null && news.getStatus() == 0)) {
            throw new WanghlBusinessException(404, "资讯不存在");
        }
        WanghlNewsVote existing = voteMapper.selectOne(new LambdaQueryWrapper<WanghlNewsVote>()
                .eq(WanghlNewsVote::getNewsId, newsId).eq(WanghlNewsVote::getUserId, userId));
        if (existing == null) {
            WanghlNewsVote v = new WanghlNewsVote();
            v.setNewsId(newsId);
            v.setUserId(userId);
            v.setVoteType(type);
            v.setCreateTime(LocalDateTime.now());
            voteMapper.insert(v);
        } else if (existing.getVoteType() != null && existing.getVoteType() == type) {
            voteMapper.deleteById(existing.getId());
        } else {
            existing.setVoteType(type);
            voteMapper.updateById(existing);
        }
        log.info("文章价值投票: newsId={}, userId={}, type={}", newsId, userId, type);
        return voteStats(newsId, userId);
    }

    /** 分页列表（可按栏目过滤） */
    public WanghlPageResult<WanghlNews> page(long page, long size, Long categoryId, String kw) {
        IPage<WanghlNews> result = newsMapper.selectNewsPage(new Page<>(page, size), categoryId, kw);
        return new WanghlPageResult<>(result.getTotal(), result.getCurrent(), result.getSize(), result.getRecords());
    }

    /** 详情：先查缓存，未命中查库并回写；同时累加阅读量 */
    public WanghlNews detail(Long id) {
        String key = CACHE_NEWS_DETAIL + id;
        Object cached = redisUtil.get(key);
        if (cached instanceof WanghlNews news) {
            log.debug("资讯详情缓存命中: id={}", id);
            return news;
        }
        WanghlNews news = newsMapper.selectById(id);
        if (news == null || (news.getStatus() != null && news.getStatus() == 0)) {
            throw new WanghlBusinessException(404, "资讯不存在");
        }
        news.setViewCount((news.getViewCount() == null ? 0 : news.getViewCount()) + 1);
        newsMapper.updateById(news);
        redisUtil.set(key, news, 30, TimeUnit.MINUTES);
        log.info("资讯详情写入缓存: id={}", id);
        return news;
    }

    /** 搜索 */
    public WanghlPageResult<WanghlNews> search(String kw, long page, long size) {
        if (kw == null || kw.isBlank()) {
            throw new WanghlBusinessException(400, "搜索关键词不能为空");
        }
        return page(page, size, null, kw.trim());
    }

    /** 热门资讯（按阅读量） */
    @SuppressWarnings("unchecked")
    public List<WanghlNews> hot(int limit) {
        Object cached = redisUtil.get(CACHE_NEWS_HOT);
        if (cached instanceof List<?> list) {
            log.debug("热门资讯缓存命中");
            return (List<WanghlNews>) list;
        }
        List<WanghlNews> list = newsMapper.selectList(new LambdaQueryWrapper<WanghlNews>()
                .eq(WanghlNews::getStatus, 1)
                .orderByDesc(WanghlNews::getViewCount)
                .last("LIMIT " + Math.max(1, Math.min(limit, 20))));
        redisUtil.set(CACHE_NEWS_HOT, list, 10, TimeUnit.MINUTES);
        return list;
    }

    /** 后台：新增 */
    public WanghlNews add(WanghlNews news) {
        news.setId(null);
        news.setViewCount(0);
        news.setLikeCount(0);
        news.setCommentCount(0);
        if (news.getStatus() == null) {
            news.setStatus(1);
        }
        if (news.getPublishTime() == null) {
            news.setPublishTime(LocalDateTime.now());
        }
        news.setCreateTime(LocalDateTime.now());
        newsMapper.insert(news);
        clearCache(news.getId());
        log.info("新增资讯成功: id={}, title={}", news.getId(), news.getTitle());
        return news;
    }

    /** 后台：修改 */
    public WanghlNews update(WanghlNews news) {
        if (news.getId() == null) {
            throw new WanghlBusinessException(400, "资讯ID不能为空");
        }
        newsMapper.updateById(news);
        clearCache(news.getId());
        log.info("修改资讯成功: id={}", news.getId());
        return newsMapper.selectById(news.getId());
    }

    /** 后台：删除 */
    public void delete(Long id) {
        newsMapper.deleteById(id);
        clearCache(id);
        log.info("删除资讯成功: id={}", id);
    }

    /** 后台：按 ID 查询（含草稿） */
    public WanghlNews getForAdmin(Long id) {
        WanghlNews news = newsMapper.selectById(id);
        if (news == null) {
            throw new WanghlBusinessException(404, "资讯不存在");
        }
        return news;
    }

    /** 后台：所有资讯分页（含草稿） */
    public WanghlPageResult<WanghlNews> pageForAdmin(long page, long size, String kw) {
        LambdaQueryWrapper<WanghlNews> wrapper = new LambdaQueryWrapper<>();
        if (kw != null && !kw.isBlank()) {
            wrapper.like(WanghlNews::getTitle, kw);
        }
        wrapper.orderByDesc(WanghlNews::getCreateTime);
        IPage<WanghlNews> result = newsMapper.selectPage(new Page<>(page, size), wrapper);
        return new WanghlPageResult<>(result.getTotal(), result.getCurrent(), result.getSize(), result.getRecords());
    }

    private void clearCache(Long id) {
        redisUtil.delete(CACHE_NEWS_DETAIL + id);
        redisUtil.delete(CACHE_NEWS_HOT);
    }
}
