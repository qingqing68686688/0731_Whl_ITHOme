package com.neusoft.ithome.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

import java.io.Serializable;
import java.time.LocalDateTime;

/**
 * 评论投票实体
 * 姓名：Wanghl（王慧琳）  学号：0731  日期：2026-12-08
 */
@Data
@TableName("wanghl_comment_vote")
@Schema(description = "评论支持/反对投票")
public class WanghlCommentVote implements Serializable {

    @TableId(type = IdType.AUTO)
    private Long id;

    @Schema(description = "评论ID")
    private Long commentId;

    @Schema(description = "投票用户ID")
    private Long userId;

    @Schema(description = "投票类型：1 支持，0 反对")
    private Integer voteType;

    @Schema(description = "投票时间")
    private LocalDateTime createTime;
}
