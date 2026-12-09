package com.neusoft.ithome.common;

import lombok.Getter;

/**
 * 业务异常
 * 姓名：Wanghl（王慧琳）  学号：0731  日期：2026-11-30
 */
@Getter
public class WanghlBusinessException extends RuntimeException {

    private final Integer code;

    public WanghlBusinessException(Integer code, String message) {
        super(message);
        this.code = code;
    }

    public WanghlBusinessException(String message) {
        super(message);
        this.code = 500;
    }
}
