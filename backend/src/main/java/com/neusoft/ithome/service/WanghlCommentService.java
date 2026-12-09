package com.neusoft.ithome.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.metadata.IPage;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.neusoft.ithome.common.WanghlBusinessException;
import com.neusoft.ithome.common.WanghlPageResult;
import com.neusoft.ithome.entity.WanghlComment;
import com.neusoft.ithome.entity.WanghlCommentVote;
import com.neusoft.ithome.entity.WanghlNews;
import com.neusoft.ithome.entity.WanghlUser;
import com.neusoft.ithome.mapper.WanghlCommentMapper;
import com.neusoft.ithome.mapper.WanghlCommentVoteMapper;
import com.neusoft.ithome.mapper.WanghlNewsMapper;
import com.neusoft.ithome.mapper.WanghlUserMapper;
import com.neusoft.ithome.util.WanghlRedisUtil;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * 评论业务
 * 姓名：Wanghl（王慧琳）  学号：0731  日期：2026-12-04
 */
@Slf4j
@Service
public class WanghlCommentService {

    private static final String CACHE_NEWS_DETAIL = "wanghl:news:detail:";

    @Autowired
    private WanghlCommentMapper commentMapper;

    @Autowired
    private WanghlNewsMapper newsMapper;

    @Autowired
    private WanghlUserMapper userMapper;

    @Autowired
    private WanghlCommentVoteMapper voteMapper;

    @Autowired
    private WanghlRedisUtil redisUtil;

    public WanghlPageResult<WanghlComment> pageByNews(Long newsId, long page, long size, Long viewerId) {
        IPage<WanghlComment> result = commentMapper.selectPage(new Page<>(page, size),
                new LambdaQueryWrapper<WanghlComment>()
                        .eq(WanghlComment::getNewsId, newsId)
                        .eq(WanghlComment::getStatus, 1)
                        .orderByDesc(WanghlComment::getCreateTime));
        fillUserLevel(result.getRecords());
        fillMyVote(result.getRecords(), viewerId);
        return new WanghlPageResult<>(result.getTotal(), result.getCurrent(), result.getSize(), result.getRecords());
    }

    /** 批量填充当前用户对评论的投票状态 */
    private void fillMyVote(List<WanghlComment> records, Long viewerId) {
        if (records == null || records.isEmpty()) return;
        Map<Long, Integer> mine = Map.of();
        if (viewerId != null) {
            List<Long> ids = records.stream().map(WanghlComment::getId).collect(Collectors.toList());
            mine = voteMapper.selectList(new LambdaQueryWrapper<WanghlCommentVote>()
                            .eq(WanghlCommentVote::getUserId, viewerId)
                            .in(WanghlCommentVote::getCommentId, ids))
                    .stream()
                    .collect(Collectors.toMap(WanghlCommentVote::getCommentId,
                            v -> v.getVoteType() == null ? -1 : v.getVoteType(), (a, b) -> a));
        }
        Map<Long, Integer> finalMine = mine;
        records.forEach(c -> c.setMyVote(finalMine.getOrDefault(c.getId(), -1)));
    }

    /** 评论支持/反对：同一用户同一评论只保留一票，可取消或切换 */
    public Map<String, Object> vote(Long commentId, Long userId, int type) {
        WanghlComment comment = commentMapper.selectById(commentId);
        if (comment == null || (comment.getStatus() != null && comment.getStatus() == 0)) {
            throw new WanghlBusinessException(404, "评论不存在");
        }
        int like = comment.getLikeCount() == null ? 0 : comment.getLikeCount();
        int dislike = comment.getDislikeCount() == null ? 0 : comment.getDislikeCount();

        WanghlCommentVote existing = voteMapper.selectOne(new LambdaQueryWrapper<WanghlCommentVote>()
                .eq(WanghlCommentVote::getCommentId, commentId)
                .eq(WanghlCommentVote::getUserId, userId));

        int myVote;
        if (existing == null) {
            WanghlCommentVote v = new WanghlCommentVote();
            v.setCommentId(commentId);
            v.setUserId(userId);
            v.setVoteType(type);
            v.setCreateTime(LocalDateTime.now());
            voteMapper.insert(v);
            if (type == 1) like++; else dislike++;
            myVote = type;
        } else if (existing.getVoteType() != null && existing.getVoteType() == type) {
            voteMapper.deleteById(existing.getId());
            if (type == 1) like = Math.max(0, like - 1); else dislike = Math.max(0, dislike - 1);
            myVote = -1;
        } else {
            existing.setVoteType(type);
            voteMapper.updateById(existing);
            if (type == 1) { like++; dislike = Math.max(0, dislike - 1); }
            else { dislike++; like = Math.max(0, like - 1); }
            myVote = type;
        }

        comment.setLikeCount(like);
        comment.setDislikeCount(dislike);
        commentMapper.updateById(comment);
        log.info("评论投票: commentId={}, userId={}, type={}", commentId, userId, type);

        Map<String, Object> data = new java.util.HashMap<>();
        data.put("commentId", commentId);
        data.put("likeCount", like);
        data.put("dislikeCount", dislike);
        data.put("myVote", myVote);
        return data;
    }

    /** 批量填充评论用户的真实等级（wanghl_user.level） */
    private void fillUserLevel(List<WanghlComment> records) {
        if (records == null || records.isEmpty()) return;
        Set<Long> userIds = records.stream()
                .map(WanghlComment::getUserId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
        if (userIds.isEmpty()) return;
        Map<Long, Integer> levels = userMapper.selectBatchIds(userIds).stream()
                .collect(Collectors.toMap(WanghlUser::getId,
                        u -> u.getLevel() == null ? 1 : u.getLevel(), (a, b) -> a));
        records.forEach(c -> c.setUserLevel(levels.getOrDefault(c.getUserId(), 1)));
    }

    public WanghlComment add(Long newsId, Long userId, String content, Long parentId) {
        if (content == null || content.isBlank()) {
            throw new WanghlBusinessException(400, "评论内容不能为空");
        }
        WanghlNews news = newsMapper.selectById(newsId);
        if (news == null) {
            throw new WanghlBusinessException(404, "资讯不存在");
        }
        WanghlUser user = userMapper.selectById(userId);
        WanghlComment comment = new WanghlComment();
        comment.setNewsId(newsId);
        comment.setUserId(userId);
        comment.setNickname(user == null ? "匿名用户" : user.getNickname());
        comment.setAvatar(user == null ? "/images/avatar-default.svg" : user.getAvatar());
        comment.setUserLevel(user == null || user.getLevel() == null ? 1 : user.getLevel());
        comment.setContent(content.trim());
        comment.setParentId(parentId == null ? 0L : parentId);
        comment.setLikeCount(0);
        comment.setStatus(1);
        comment.setCreateTime(LocalDateTime.now());
        commentMapper.insert(comment);

        // 原子更新文章评论数并失效详情缓存，保证前台列表/详情立即一致
        newsMapper.incCommentCount(newsId, 1);
        redisUtil.delete(CACHE_NEWS_DETAIL + newsId);
        log.info("新增评论: newsId={}, userId={}", newsId, userId);
        return comment;
    }

    public void delete(Long id, Long userId, String role) {
        WanghlComment comment = commentMapper.selectById(id);
        if (comment == null) {
            throw new WanghlBusinessException(404, "评论不存在");
        }
        if (!"ADMIN".equals(role) && !comment.getUserId().equals(userId)) {
            throw new WanghlBusinessException(403, "只能删除自己的评论");
        }
        commentMapper.deleteById(id);

        // 同步文章评论数并失效详情缓存，保证前台立即看到最新数量
        if (comment.getNewsId() != null) {
            newsMapper.incCommentCount(comment.getNewsId(), -1);
            redisUtil.delete(CACHE_NEWS_DETAIL + comment.getNewsId());
        }
        log.info("删除评论: id={}, operator={}", id, role);
    }

    /** 后台评论分页（可按内容关键词、资讯ID筛选） */
    public WanghlPageResult<WanghlComment> pageForAdmin(long page, long size, String kw, Long newsId) {
        LambdaQueryWrapper<WanghlComment> wrapper = new LambdaQueryWrapper<>();
        if (kw != null && !kw.isBlank()) {
            wrapper.like(WanghlComment::getContent, kw);
        }
        if (newsId != null) {
            wrapper.eq(WanghlComment::getNewsId, newsId);
        }
        wrapper.orderByDesc(WanghlComment::getCreateTime);
        IPage<WanghlComment> result = commentMapper.selectPage(new Page<>(page, size), wrapper);
        List<WanghlComment> records = result.getRecords();
        if (!records.isEmpty()) {
            Set<Long> newsIds = records.stream()
                    .map(WanghlComment::getNewsId)
                    .filter(Objects::nonNull)
                    .collect(Collectors.toSet());
            if (!newsIds.isEmpty()) {
                Map<Long, String> titles = newsMapper.selectBatchIds(newsIds).stream()
                        .collect(Collectors.toMap(WanghlNews::getId,
                                n -> n.getTitle() == null ? "" : n.getTitle(), (a, b) -> a));
                records.forEach(c -> c.setNewsTitle(titles.getOrDefault(c.getNewsId(), "")));
            }
            fillUserLevel(records);
        }
        return new WanghlPageResult<>(result.getTotal(), result.getCurrent(), result.getSize(), records);
    }
}
