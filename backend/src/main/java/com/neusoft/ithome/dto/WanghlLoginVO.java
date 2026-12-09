package com.neusoft.ithome.dto;

import com.neusoft.ithome.entity.WanghlUser;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

/**
 * 登录响应数据
 * 姓名：Wanghl（王慧琳）  学号：0731  日期：2026-11-30
 */
@Data
@Schema(description = "登录响应数据")
public class WanghlLoginVO {

    @Schema(description = "JWT token")
    private String token;

    @Schema(description = "用户信息")
    private WanghlUser user;

    public WanghlLoginVO(String token, WanghlUser user) {
        this.token = token;
        this.user = user;
    }
}
