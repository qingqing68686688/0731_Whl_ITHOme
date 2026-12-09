package com.neusoft.ithome.service;

import com.neusoft.ithome.entity.WanghlComment;
import com.neusoft.ithome.entity.WanghlCommentVote;
import com.neusoft.ithome.entity.WanghlNews;
import com.neusoft.ithome.entity.WanghlUser;
import com.neusoft.ithome.mapper.WanghlCommentMapper;
import com.neusoft.ithome.mapper.WanghlCommentVoteMapper;
import com.neusoft.ithome.mapper.WanghlNewsMapper;
import com.neusoft.ithome.mapper.WanghlUserMapper;
import com.neusoft.ithome.util.WanghlRedisUtil;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.MockitoAnnotations;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * 评论 Service 单元测试：评论数同步 + 投票幂等
 * 姓名：Wanghl（王慧琳）  学号：0731  日期：2026-12-09
 */
class WanghlCommentServiceTest {

    @Mock
    private WanghlCommentMapper commentMapper;

    @Mock
    private WanghlNewsMapper newsMapper;

    @Mock
    private WanghlUserMapper userMapper;

    @Mock
    private WanghlCommentVoteMapper voteMapper;

    @Mock
    private WanghlRedisUtil redisUtil;

    @InjectMocks
    private WanghlCommentService commentService;

    @BeforeEach
    void setUp() {
        MockitoAnnotations.openMocks(this);
    }

    @Test
    void add_同步文章评论数并失效详情缓存() {
        WanghlNews news = new WanghlNews();
        news.setId(3L);
        when(newsMapper.selectById(3L)).thenReturn(news);

        WanghlUser user = new WanghlUser();
        user.setId(10L);
        user.setNickname("小明");
        when(userMapper.selectById(10L)).thenReturn(user);
        when(commentMapper.insert(any())).thenReturn(1);

        WanghlComment comment = commentService.add(3L, 10L, "测试评论", null);

        assertNotNull(comment);
        assertEquals("测试评论", comment.getContent());
        // 原子 +1，而非内存读写
        verify(newsMapper).incCommentCount(3L, 1);
        // 详情缓存失效，保证前台立即看到最新评论数
        verify(redisUtil).delete("wanghl:news:detail:3");
    }

    @Test
    void vote_同类型重复投票为幂等切换() {
        WanghlComment comment = new WanghlComment();
        comment.setId(5L);
        comment.setStatus(1);
        comment.setLikeCount(0);
        comment.setDislikeCount(0);
        when(commentMapper.selectById(5L)).thenReturn(comment);
        when(voteMapper.selectOne(any())).thenReturn(null);

        // 第一次：无票 -> 投支持
        Map<String, Object> first = commentService.vote(5L, 10L, 1);
        assertEquals(1, first.get("myVote"));
        assertEquals(1, first.get("likeCount"));
        verify(voteMapper).insert(any());

        // 第二次：已有同类型票 -> 取消，计数回到原值，保证幂等
        WanghlCommentVote existing = new WanghlCommentVote();
        existing.setId(99L);
        existing.setCommentId(5L);
        existing.setUserId(10L);
        existing.setVoteType(1);
        when(voteMapper.selectOne(any())).thenReturn(existing);

        Map<String, Object> second = commentService.vote(5L, 10L, 1);
        assertEquals(-1, second.get("myVote"));
        assertEquals(0, second.get("likeCount"));
        verify(voteMapper).deleteById(99L);
    }
}
