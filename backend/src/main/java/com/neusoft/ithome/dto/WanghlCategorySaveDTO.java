package com.neusoft.ithome.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

/**
 * 栏目新增 / 修改请求参数
 * 姓名：Wanghl（王慧琳）  学号：0731  日期：2026-12-09
 */
@Data
@Schema(description = "栏目新增/修改请求参数")
public class WanghlCategorySaveDTO {

    @Schema(description = "主键ID，修改时必填")
    private Long id;

    @NotBlank(message = "栏目名称不能为空")
    @Size(max = 20, message = "栏目名称长度不能超过20")
    @Schema(description = "栏目名称", example = "数码")
    private String name;

    @NotBlank(message = "栏目编码不能为空")
    @Size(max = 30, message = "栏目编码长度不能超过30")
    @Schema(description = "栏目编码，用于前端路由", example = "digital")
    private String code;

    @Size(max = 50, message = "图标名称长度不能超过50")
    @Schema(description = "图标名称", example = "icon-digital")
    private String icon;

    @Schema(description = "排序号，越小越靠前", example = "1")
    private Integer sort;

    @Schema(description = "状态：1 显示，0 隐藏", example = "1")
    private Integer status;
}
