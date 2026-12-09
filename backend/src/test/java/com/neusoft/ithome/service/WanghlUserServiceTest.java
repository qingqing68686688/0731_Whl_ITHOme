package com.neusoft.ithome.service;

import com.neusoft.ithome.common.WanghlBusinessException;
import com.neusoft.ithome.dto.WanghlLoginDTO;
import com.neusoft.ithome.dto.WanghlRegisterDTO;
import com.neusoft.ithome.mapper.WanghlUserMapper;
import com.neusoft.ithome.util.WanghlJwtUtil;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.MockitoAnnotations;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

/**
 * 用户 Service 单元测试
 * 姓名：Wanghl（王慧琳）  学号：0731  日期：2026-12-04
 */
class WanghlUserServiceTest {

    @Mock
    private WanghlUserMapper userMapper;

    @Mock
    private WanghlJwtUtil jwtUtil;

    @InjectMocks
    private WanghlUserService userService;

    @BeforeEach
    void setUp() {
        MockitoAnnotations.openMocks(this);
    }

    @Test
    void register_用户名已存在_抛400() {
        WanghlRegisterDTO dto = new WanghlRegisterDTO();
        dto.setUsername("wanghl");
        dto.setPassword("123456");
        when(userMapper.selectCount(any())).thenReturn(1L);
        assertThrows(WanghlBusinessException.class, () -> userService.register(dto));
    }

    @Test
    void login_用户不存在_抛400() {
        WanghlLoginDTO dto = new WanghlLoginDTO();
        dto.setUsername("wanghl");
        dto.setPassword("wrong");
        when(userMapper.selectOne(any())).thenReturn(null);
        assertThrows(WanghlBusinessException.class, () -> userService.login(dto));
    }
}
