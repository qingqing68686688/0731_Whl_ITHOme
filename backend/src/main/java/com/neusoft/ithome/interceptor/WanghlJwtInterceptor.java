package com.neusoft.ithome.interceptor;

import com.neusoft.ithome.util.WanghlJwtUtil;
import com.neusoft.ithome.util.WanghlUserContext;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

import java.nio.charset.StandardCharsets;

/**
 * JWT 登录拦截器：校验 token 并写入用户上下文；
 * 管理员权限由 @WanghlRequireRole + WanghlRoleAspect 统一校验
 * 姓名：Wanghl（王慧琳）  学号：0731  日期：2026-12-04
 */
@Component
public class WanghlJwtInterceptor implements HandlerInterceptor {

    @Autowired
    private WanghlJwtUtil jwtUtil;

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) throws Exception {
        // 放行预检请求
        if ("OPTIONS".equalsIgnoreCase(request.getMethod())) {
            return true;
        }

        // 公开 GET 动态路径：资讯详情、投票统计、评论列表（仅 GET，不影响同路径的写操作）
        String method = request.getMethod();
        String path = request.getRequestURI();
        String contextPath = request.getContextPath();
        if (!contextPath.isEmpty() && path.startsWith(contextPath)) {
            path = path.substring(contextPath.length());
        }
        if ("GET".equalsIgnoreCase(method)
                && (path.matches("/news/\\d+")
                || path.matches("/news/\\d+/vote")
                || path.matches("/news/\\d+/comments"))) {
            return true;
        }

        String header = request.getHeader("Authorization");
        if (header == null || !header.startsWith("Bearer ")) {
            writeJson(response, 401, "未登录，请先登录");
            return false;
        }

        String token = header.substring(7);
        Long userId = jwtUtil.getUserId(token);
        if (userId == null) {
            writeJson(response, 401, "登录已过期，请重新登录");
            return false;
        }

        String role = jwtUtil.getRole(token);
        WanghlUserContext.set(userId, role);
        return true;
    }

    @Override
    public void afterCompletion(HttpServletRequest request, HttpServletResponse response,
                                Object handler, Exception ex) {
        WanghlUserContext.clear();
    }

    private void writeJson(HttpServletResponse response, int code, String message) throws Exception {
        response.setStatus(200);
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        response.setContentType("application/json;charset=UTF-8");
        response.getWriter().write("{\"code\":" + code + ",\"message\":\"" + message + "\",\"data\":null}");
    }
}
