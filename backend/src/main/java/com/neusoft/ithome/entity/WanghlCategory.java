package com.neusoft.ithome.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

import java.io.Serializable;
import java.time.LocalDateTime;

/**
 * 栏目分类表实体
 * 姓名：Wanghl（王慧琳）  学号：0731  日期：2026-11-30
 */
@Data
@TableName("wanghl_category")
@Schema(description = "栏目分类")
public class WanghlCategory implements Serializable {

    @TableId(type = IdType.AUTO)
    @Schema(description = "主键ID")
    private Long id;

    @Schema(description = "栏目名称")
    private String name;

    @Schema(description = "栏目编码，用于前端路由")
    private String code;

    @Schema(description = "图标名称")
    private String icon;

    @Schema(description = "排序号")
    private Integer sort;

    @Schema(description = "状态：1 显示，0 隐藏")
    private Integer status;

    @Schema(description = "创建时间")
    private LocalDateTime createTime;
}
