package com.neusoft.ithome.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.neusoft.ithome.entity.WanghlCategory;
import com.neusoft.ithome.entity.WanghlNews;
import com.neusoft.ithome.mapper.WanghlCategoryMapper;
import com.neusoft.ithome.mapper.WanghlCommentMapper;
import com.neusoft.ithome.mapper.WanghlNewsMapper;
import com.neusoft.ithome.mapper.WanghlUserMapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * 统计业务：仪表盘数据（全部来自数据库真实统计）
 * 姓名：Wanghl（王慧琳）  学号：0731  日期：2026-12-04
 */
@Slf4j
@Service
public class WanghlStatService {

    @Autowired
    private WanghlUserMapper userMapper;

    @Autowired
    private WanghlNewsMapper newsMapper;

    @Autowired
    private WanghlCommentMapper commentMapper;

    @Autowired
    private WanghlCategoryMapper categoryMapper;

    /** 总览：数量统计 + 栏目分布 + 近 7 天发文趋势 */
    public Map<String, Object> overview() {
        Map<String, Object> data = new HashMap<>();
        data.put("userCount", userMapper.selectCount(null));
        data.put("newsCount", newsMapper.selectCount(null));
        data.put("commentCount", commentMapper.selectCount(null));

        List<WanghlCategory> categories = categoryMapper.selectList(null);
        List<Map<String, Object>> categoryStats = new ArrayList<>();
        for (WanghlCategory category : categories) {
            Long count = newsMapper.selectCount(new LambdaQueryWrapper<WanghlNews>()
                    .eq(WanghlNews::getCategoryId, category.getId()));
            Map<String, Object> item = new HashMap<>();
            item.put("name", category.getName());
            item.put("value", count);
            categoryStats.add(item);
        }
        data.put("categoryStats", categoryStats);

        List<Map<String, Object>> trend = new ArrayList<>();
        for (int i = 6; i >= 0; i--) {
            LocalDate day = LocalDate.now().minusDays(i);
            LocalDateTime start = day.atStartOfDay();
            LocalDateTime end = day.plusDays(1).atStartOfDay();
            Long count = newsMapper.selectCount(new LambdaQueryWrapper<WanghlNews>()
                    .ge(WanghlNews::getCreateTime, start)
                    .lt(WanghlNews::getCreateTime, end));
            Map<String, Object> item = new HashMap<>();
            item.put("date", day.toString().substring(5));
            item.put("count", count);
            trend.add(item);
        }
        data.put("trend", trend);

        log.debug("仪表盘统计完成");
        return data;
    }
}
