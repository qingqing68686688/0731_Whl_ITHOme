package com.neusoft.ithome.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

/**
 * 资讯新增 / 修改请求参数
 * 姓名：Wanghl（王慧琳）  学号：0731  日期：2026-12-09
 */
@Data
@Schema(description = "资讯新增/修改请求参数")
public class WanghlNewsSaveDTO {

    @Schema(description = "主键ID，修改时必填")
    private Long id;

    @NotNull(message = "请选择所属栏目")
    @Schema(description = "所属栏目ID", example = "2")
    private Long categoryId;

    @NotBlank(message = "标题不能为空")
    @Size(max = 100, message = "标题长度不能超过100")
    @Schema(description = "标题", example = "苹果 iOS 27 RC 推送")
    private String title;

    @Size(max = 300, message = "摘要长度不能超过300")
    @Schema(description = "摘要")
    private String summary;

    @Size(max = 255, message = "封面图地址长度不能超过255")
    @Schema(description = "封面图地址")
    private String coverImage;

    @NotBlank(message = "正文不能为空")
    @Schema(description = "正文（HTML）")
    private String content;

    @Size(max = 50, message = "作者长度不能超过50")
    @Schema(description = "作者")
    private String author;

    @Size(max = 50, message = "来源长度不能超过50")
    @Schema(description = "来源")
    private String source;

    @Schema(description = "状态：1 已发布，0 草稿", example = "1")
    private Integer status;
}
