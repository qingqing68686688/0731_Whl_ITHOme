package com.neusoft.ithome.service;

import com.neusoft.ithome.common.WanghlBusinessException;
import com.neusoft.ithome.entity.WanghlNews;
import com.neusoft.ithome.mapper.WanghlNewsMapper;
import com.neusoft.ithome.util.WanghlRedisUtil;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.MockitoAnnotations;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

/**
 * 资讯 Service 单元测试
 * 姓名：Wanghl（王慧琳）  学号：0731  日期：2026-12-04
 */
class WanghlNewsServiceTest {

    @Mock
    private WanghlNewsMapper newsMapper;

    @Mock
    private WanghlRedisUtil redisUtil;

    @InjectMocks
    private WanghlNewsService newsService;

    @BeforeEach
    void setUp() {
        MockitoAnnotations.openMocks(this);
    }

    @Test
    void detail_资讯不存在_抛404() {
        when(redisUtil.get(any())).thenReturn(null);
        when(newsMapper.selectById(1L)).thenReturn(null);
        assertThrows(WanghlBusinessException.class, () -> newsService.detail(1L));
    }

    @Test
    void update_id为空_抛400() {
        WanghlNews news = new WanghlNews();
        assertThrows(WanghlBusinessException.class, () -> newsService.update(news));
    }

    @Test
    void add_正常_设置默认值() {
        WanghlNews news = new WanghlNews();
        news.setTitle("测试资讯");
        when(newsMapper.insert(any())).thenReturn(1);
        WanghlNews result = newsService.add(news);
        assertNotNull(result.getCreateTime());
        assertEquals(0, result.getViewCount());
        assertEquals(1, result.getStatus());
        verify(newsMapper).insert(news);
    }

    @Test
    void update_失效详情与热榜缓存() {
        WanghlNews news = new WanghlNews();
        news.setId(7L);
        when(newsMapper.updateById(any())).thenReturn(1);
        when(newsMapper.selectById(7L)).thenReturn(news);

        newsService.update(news);

        verify(redisUtil).delete("wanghl:news:detail:7");
        verify(redisUtil).delete("wanghl:news:hot");
    }
}
