package com.neusoft.ithome.util;

/**
 * 当前登录用户上下文（ThreadLocal）
 * 姓名：Wanghl（王慧琳）  学号：0731  日期：2026-11-30
 */
public class WanghlUserContext {

    private static final ThreadLocal<Long> USER_ID = new ThreadLocal<>();
    private static final ThreadLocal<String> ROLE = new ThreadLocal<>();

    public static void set(Long userId, String role) {
        USER_ID.set(userId);
        ROLE.set(role);
    }

    public static Long getUserId() {
        return USER_ID.get();
    }

    public static String getRole() {
        return ROLE.get();
    }

    public static void clear() {
        USER_ID.remove();
        ROLE.remove();
    }
}
