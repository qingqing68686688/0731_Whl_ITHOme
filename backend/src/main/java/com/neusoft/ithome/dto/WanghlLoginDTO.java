package com.neusoft.ithome.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;

/**
 * 登录请求参数
 * 姓名：Wanghl（王慧琳）  学号：0731  日期：2026-11-30
 */
@Data
@Schema(description = "登录请求参数")
public class WanghlLoginDTO {

    @NotBlank(message = "用户名不能为空")
    @Schema(description = "登录账号", example = "wanghl")
    private String username;

    @NotBlank(message = "密码不能为空")
    @Schema(description = "登录密码", example = "123456")
    private String password;
}
