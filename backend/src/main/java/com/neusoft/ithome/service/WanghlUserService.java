package com.neusoft.ithome.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.neusoft.ithome.common.WanghlBusinessException;
import com.neusoft.ithome.dto.WanghlLoginDTO;
import com.neusoft.ithome.dto.WanghlLoginVO;
import com.neusoft.ithome.dto.WanghlRegisterDTO;
import com.neusoft.ithome.entity.WanghlUser;
import com.neusoft.ithome.mapper.WanghlUserMapper;
import com.neusoft.ithome.util.WanghlJwtUtil;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;

/**
 * 用户业务：注册、登录、资料维护
 * 姓名：Wanghl（王慧琳）  学号：0731  日期：2026-11-30
 */
@Slf4j
@Service
public class WanghlUserService {

    @Autowired
    private WanghlUserMapper userMapper;

    @Autowired
    private WanghlJwtUtil jwtUtil;

    private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();

    /** 注册 */
    public WanghlUser register(WanghlRegisterDTO dto) {
        log.info("用户注册请求: username={}", dto.getUsername());
        Long count = userMapper.selectCount(new LambdaQueryWrapper<WanghlUser>()
                .eq(WanghlUser::getUsername, dto.getUsername()));
        if (count != null && count > 0) {
            throw new WanghlBusinessException(400, "该昵称已被使用");
        }
        WanghlUser user = new WanghlUser();
        user.setUsername(dto.getUsername());
        user.setPassword(encoder.encode(dto.getPassword()));
        user.setNickname(dto.getNickname() == null || dto.getNickname().isBlank()
                ? dto.getUsername() : dto.getNickname());
        user.setPhone(dto.getPhone());
        user.setEmail(dto.getEmail());
        user.setAvatar("/images/avatar-default.svg");
        user.setRole("USER");
        user.setStatus(1);
        user.setCreateTime(LocalDateTime.now());
        user.setUpdateTime(LocalDateTime.now());
        userMapper.insert(user);
        user.setPassword(null);
        log.info("用户注册成功: id={}", user.getId());
        return user;
    }

    /** 登录 */
    public WanghlLoginVO login(WanghlLoginDTO dto) {
        log.info("用户登录请求: username={}", dto.getUsername());
        WanghlUser user = userMapper.selectOne(new LambdaQueryWrapper<WanghlUser>()
                .eq(WanghlUser::getUsername, dto.getUsername()));
        if (user == null || !encoder.matches(dto.getPassword(), user.getPassword())) {
            log.warn("登录失败: 用户名或密码错误, username={}", dto.getUsername());
            throw new WanghlBusinessException(400, "用户名或密码错误");
        }
        if (user.getStatus() != null && user.getStatus() == 0) {
            throw new WanghlBusinessException(403, "账号已被禁用");
        }
        String token = jwtUtil.generateToken(user.getId(), user.getUsername(), user.getRole());
        user.setPassword(null);
        log.info("用户登录成功: id={}, role={}", user.getId(), user.getRole());
        return new WanghlLoginVO(token, user);
    }

    /** 查询用户资料 */
    public WanghlUser getById(Long userId) {
        WanghlUser user = userMapper.selectById(userId);
        if (user == null) {
            throw new WanghlBusinessException(404, "用户不存在");
        }
        user.setPassword(null);
        return user;
    }

    /** 更新用户资料 */
    public WanghlUser updateProfile(Long userId, WanghlUser form) {
        WanghlUser user = userMapper.selectById(userId);
        if (user == null) {
            throw new WanghlBusinessException(404, "用户不存在");
        }
        if (form.getNickname() != null) {
            user.setNickname(form.getNickname());
        }
        if (form.getAvatar() != null) {
            user.setAvatar(form.getAvatar());
        }
        if (form.getPhone() != null) {
            user.setPhone(form.getPhone());
        }
        if (form.getEmail() != null) {
            user.setEmail(form.getEmail());
        }
        user.setUpdateTime(LocalDateTime.now());
        userMapper.updateById(user);
        user.setPassword(null);
        return user;
    }

    /** 修改密码 */
    public void changePassword(Long userId, String oldPassword, String newPassword) {
        WanghlUser user = userMapper.selectById(userId);
        if (user == null) {
            throw new WanghlBusinessException(404, "用户不存在");
        }
        if (!encoder.matches(oldPassword, user.getPassword())) {
            throw new WanghlBusinessException(400, "原密码不正确");
        }
        if (newPassword == null || newPassword.length() < 6 || newPassword.length() > 20) {
            throw new WanghlBusinessException(400, "新密码长度必须在6到20之间");
        }
        user.setPassword(encoder.encode(newPassword));
        user.setUpdateTime(LocalDateTime.now());
        userMapper.updateById(user);
    }
}
