package com.neusoft.ithome.common;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

import java.io.Serializable;

/**
 * 统一响应结构
 * 姓名：Wanghl（王慧琳）  学号：0731  日期：2026-11-30
 */
@Data
@Schema(description = "统一响应结构")
public class WanghlResult<T> implements Serializable {

    @Schema(description = "状态码：0 成功，400 参数错误，401 未登录，403 无权限，500 服务器异常")
    private Integer code;

    @Schema(description = "提示信息")
    private String message;

    @Schema(description = "业务数据")
    private T data;

    public WanghlResult() {
    }

    public WanghlResult(Integer code, String message, T data) {
        this.code = code;
        this.message = message;
        this.data = data;
    }

    public static <T> WanghlResult<T> success(T data) {
        return new WanghlResult<>(0, "ok", data);
    }

    public static <T> WanghlResult<T> success(String message, T data) {
        return new WanghlResult<>(0, message, data);
    }

    public static <T> WanghlResult<T> error(Integer code, String message) {
        return new WanghlResult<>(code, message, null);
    }

    public static <T> WanghlResult<T> error(String message) {
        return new WanghlResult<>(500, message, null);
    }
}
