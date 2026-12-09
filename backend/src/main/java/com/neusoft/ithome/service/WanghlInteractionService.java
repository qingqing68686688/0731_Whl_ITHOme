package com.neusoft.ithome.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.neusoft.ithome.entity.WanghlFavorite;
import com.neusoft.ithome.entity.WanghlNews;
import com.neusoft.ithome.mapper.WanghlFavoriteMapper;
import com.neusoft.ithome.mapper.WanghlNewsMapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

/**
 * 互动业务：收藏
 * 姓名：Wanghl（王慧琳）  学号：0731  日期：2026-12-04
 */
@Slf4j
@Service
public class WanghlInteractionService {

    @Autowired private WanghlFavoriteMapper favoriteMapper;
    @Autowired private WanghlNewsMapper newsMapper;

    /* ---------------- 收藏 ---------------- */

    /** 切换收藏状态，返回 true 表示已收藏 */
    public boolean toggleFavorite(Long userId, Long newsId) {
        WanghlFavorite exist = favoriteMapper.selectOne(new LambdaQueryWrapper<WanghlFavorite>()
                .eq(WanghlFavorite::getUserId, userId)
                .eq(WanghlFavorite::getNewsId, newsId));
        if (exist != null) {
            favoriteMapper.deleteById(exist.getId());
            log.info("取消收藏: userId={}, newsId={}", userId, newsId);
            return false;
        }
        WanghlFavorite favorite = new WanghlFavorite();
        favorite.setUserId(userId);
        favorite.setNewsId(newsId);
        favorite.setCreateTime(LocalDateTime.now());
        favoriteMapper.insert(favorite);
        log.info("添加收藏: userId={}, newsId={}", userId, newsId);
        return true;
    }

    public List<WanghlNews> listFavorites(Long userId) {
        List<WanghlFavorite> favorites = favoriteMapper.selectList(new LambdaQueryWrapper<WanghlFavorite>()
                .eq(WanghlFavorite::getUserId, userId)
                .orderByDesc(WanghlFavorite::getCreateTime));
        if (favorites.isEmpty()) {
            return List.of();
        }
        List<Long> ids = favorites.stream().map(WanghlFavorite::getNewsId).toList();
        return newsMapper.selectBatchIds(ids);
    }

    public boolean isFavorite(Long userId, Long newsId) {
        Long count = favoriteMapper.selectCount(new LambdaQueryWrapper<WanghlFavorite>()
                .eq(WanghlFavorite::getUserId, userId)
                .eq(WanghlFavorite::getNewsId, newsId));
        return count != null && count > 0;
    }
}
