package com.neusoft.ithome.util;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * JWT 工具类单元测试：生成、解析、角色、过期与篡改
 * 姓名：Wanghl（王慧琳）  学号：0731  日期：2026-12-09
 */
class WanghlJwtUtilTest {

    /** 测试用密钥，长度满足 HS256 要求 */
    private static final String TEST_SECRET = "wanghl-ithome-jwt-secret-key-2026-neusoft-0731-unit-test";

    private final WanghlJwtUtil jwtUtil = new WanghlJwtUtil();

    @BeforeEach
    void setUp() {
        ReflectionTestUtils.setField(jwtUtil, "secret", TEST_SECRET);
        ReflectionTestUtils.setField(jwtUtil, "expire", 3_600_000L);
    }

    @Test
    void generateToken_可解析出用户ID账号与角色() {
        String token = jwtUtil.generateToken(2L, "wanghl", "USER");

        assertTrue(jwtUtil.isValid(token));
        assertEquals(2L, jwtUtil.getUserId(token));
        assertEquals("wanghl", jwtUtil.getUsername(token));
        assertEquals("USER", jwtUtil.getRole(token));
    }

    @Test
    void token过期_校验失败且解析返回null() {
        ReflectionTestUtils.setField(jwtUtil, "expire", -1_000L);
        String expired = jwtUtil.generateToken(1L, "admin", "ADMIN");

        assertFalse(jwtUtil.isValid(expired));
        assertNull(jwtUtil.getUserId(expired));
        assertNull(jwtUtil.getRole(expired));
    }

    @Test
    void token被篡改_校验失败() {
        String token = jwtUtil.generateToken(3L, "zhangsan", "USER");
        String tampered = token.substring(0, token.length() - 2) + "ab";

        assertFalse(jwtUtil.isValid(tampered));
        assertNull(jwtUtil.getUserId(tampered));
    }
}
