package com.neusoft.ithome.controller;

import com.neusoft.ithome.common.WanghlResult;
import com.neusoft.ithome.dto.WanghlLoginDTO;
import com.neusoft.ithome.dto.WanghlLoginVO;
import com.neusoft.ithome.dto.WanghlRegisterDTO;
import com.neusoft.ithome.entity.WanghlUser;
import com.neusoft.ithome.service.WanghlUserService;
import com.neusoft.ithome.util.WanghlUserContext;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/**
 * 用户接口
 * 姓名：Wanghl（王慧琳）  学号：0731  日期：2026-11-30
 */
@Tag(name = "用户模块", description = "注册、登录、个人资料")
@RestController
@RequestMapping("/user")
public class WanghlUserController {

    @Autowired
    private WanghlUserService userService;

    @Operation(summary = "用户注册")
    @PostMapping("/register")
    public WanghlResult<WanghlUser> register(@Valid @RequestBody WanghlRegisterDTO dto) {
        return WanghlResult.success("注册成功", userService.register(dto));
    }

    @Operation(summary = "用户登录")
    @PostMapping("/login")
    public WanghlResult<WanghlLoginVO> login(@Valid @RequestBody WanghlLoginDTO dto) {
        return WanghlResult.success("登录成功", userService.login(dto));
    }

    @Operation(summary = "获取当前登录用户资料")
    @GetMapping("/info")
    public WanghlResult<WanghlUser> info() {
        return WanghlResult.success(userService.getById(WanghlUserContext.getUserId()));
    }

    @Operation(summary = "修改个人资料")
    @PutMapping("/info")
    public WanghlResult<WanghlUser> updateInfo(@RequestBody WanghlUser form) {
        return WanghlResult.success("修改成功", userService.updateProfile(WanghlUserContext.getUserId(), form));
    }

    @Operation(summary = "修改密码")
    @PutMapping("/password")
    public WanghlResult<Void> changePassword(@RequestBody Map<String, String> body) {
        userService.changePassword(WanghlUserContext.getUserId(),
                body.get("oldPassword"), body.get("newPassword"));
        return WanghlResult.success("密码修改成功", null);
    }
}
