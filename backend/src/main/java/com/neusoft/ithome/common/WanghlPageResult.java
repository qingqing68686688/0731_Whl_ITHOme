package com.neusoft.ithome.common;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

import java.io.Serializable;
import java.util.List;

/**
 * 分页响应结构
 * 姓名：Wanghl（王慧琳）  学号：0731  日期：2026-11-30
 */
@Data
@Schema(description = "分页响应结构")
public class WanghlPageResult<T> implements Serializable {

    @Schema(description = "总记录数")
    private Long total;

    @Schema(description = "当前页码")
    private Long page;

    @Schema(description = "每页条数")
    private Long size;

    @Schema(description = "数据列表")
    private List<T> list;

    public WanghlPageResult() {
    }

    public WanghlPageResult(Long total, Long page, Long size, List<T> list) {
        this.total = total;
        this.page = page;
        this.size = size;
        this.list = list;
    }
}
