package com.neusoft.ithome.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

import java.io.Serializable;
import java.time.LocalDateTime;

/**
 * 轮播图表实体
 * 姓名：Wanghl（王慧琳）  学号：0731  日期：2026-11-30
 */
@Data
@TableName("wanghl_banner")
@Schema(description = "首页轮播图")
public class WanghlBanner implements Serializable {

    @TableId(type = IdType.AUTO)
    @Schema(description = "主键ID")
    private Long id;

    @Schema(description = "标题")
    private String title;

    @Schema(description = "图片地址")
    private String image;

    @Schema(description = "跳转链接")
    private String linkUrl;

    @Schema(description = "排序号，越小越靠前")
    private Integer sort;

    @Schema(description = "状态：1 显示，0 隐藏")
    private Integer status;

    @Schema(description = "创建时间")
    private LocalDateTime createTime;
}
