package com.neusoft.ithome.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

import java.io.Serializable;
import java.time.LocalDateTime;

/**
 * 大模型调用日志表实体
 * 姓名：Wanghl（王慧琳）  学号：0731  日期：2026-12-08
 */
@Data
@TableName("wanghl_ai_log")
@Schema(description = "大模型调用日志")
public class WanghlAiLog implements Serializable {

    @TableId(type = IdType.AUTO)
    @Schema(description = "主键ID")
    private Long id;

    @Schema(description = "调用类型：chat/summary/comments/polish/term")
    private String type;

    @Schema(description = "关联资讯ID，可为空")
    private Long newsId;

    @Schema(description = "调用用户ID，可为空（公开接口无用户）")
    private Long userId;

    @Schema(description = "调用结果：SUCCESS/FAIL")
    private String status;

    @Schema(description = "耗时（毫秒）")
    private Integer durationMs;

    @Schema(description = "调用时间")
    private LocalDateTime createTime;
}
