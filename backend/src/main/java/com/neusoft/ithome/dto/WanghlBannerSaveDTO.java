package com.neusoft.ithome.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

/**
 * 轮播图新增 / 修改请求参数
 * 姓名：Wanghl（王慧琳）  学号：0731  日期：2026-12-09
 */
@Data
@Schema(description = "轮播图新增/修改请求参数")
public class WanghlBannerSaveDTO {

    @Schema(description = "主键ID，修改时必填")
    private Long id;

    @NotBlank(message = "轮播标题不能为空")
    @Size(max = 100, message = "轮播标题长度不能超过100")
    @Schema(description = "标题")
    private String title;

    @NotBlank(message = "轮播图片不能为空")
    @Size(max = 255, message = "图片地址长度不能超过255")
    @Schema(description = "图片地址")
    private String image;

    @Size(max = 255, message = "跳转链接长度不能超过255")
    @Schema(description = "跳转链接")
    private String linkUrl;

    @Schema(description = "排序号，越小越靠前", example = "1")
    private Integer sort;

    @Schema(description = "状态：1 显示，0 隐藏", example = "1")
    private Integer status;
}
