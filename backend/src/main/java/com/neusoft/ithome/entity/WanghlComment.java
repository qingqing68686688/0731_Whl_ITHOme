package com.neusoft.ithome.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

import java.io.Serializable;
import java.time.LocalDateTime;

/**
 * 评论表实体
 * 姓名：Wanghl（王慧琳）  学号：0731  日期：2026-11-30
 */
@Data
@TableName("wanghl_comment")
@Schema(description = "文章评论")
public class WanghlComment implements Serializable {

    @TableId(type = IdType.AUTO)
    @Schema(description = "主键ID")
    private Long id;

    @Schema(description = "资讯ID")
    private Long newsId;

    @Schema(description = "评论用户ID")
    private Long userId;

    @Schema(description = "评论用户昵称")
    private String nickname;

    @Schema(description = "评论用户头像")
    private String avatar;

    @Schema(description = "评论内容")
    private String content;

    @Schema(description = "父评论ID，0 表示一级评论")
    private Long parentId;

    @Schema(description = "点赞数")
    private Integer likeCount;

    @Schema(description = "反对数")
    private Integer dislikeCount;

    @Schema(description = "当前用户投票：1 支持，0 反对，-1 未投票")
    @TableField(exist = false)
    private Integer myVote;

    @Schema(description = "状态：1 正常，0 已删除")
    private Integer status;

    @Schema(description = "评论用户等级（关联用户表查询，非评论表字段）")
    @TableField(exist = false)
    private Integer userLevel;

    @Schema(description = "所属资讯标题（后台列表展示，非评论表字段）")
    @TableField(exist = false)
    private String newsTitle;

    @Schema(description = "评论时间")
    private LocalDateTime createTime;
}
