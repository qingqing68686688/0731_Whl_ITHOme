package com.neusoft.ithome.interceptor;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

/**
 * 请求日志拦截器：记录请求路径、IP、状态码与耗时
 * 姓名：Wanghl（王慧琳）  学号：0731  日期：2026-11-30
 */
@Slf4j
@Component
public class WanghlLoggingInterceptor implements HandlerInterceptor {

    private static final String START = "wanghlStartTime";

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
        request.setAttribute(START, System.currentTimeMillis());
        log.info("====> 请求开始: {} {} | IP: {}", request.getMethod(), request.getRequestURI(), getIp(request));
        return true;
    }

    @Override
    public void afterCompletion(HttpServletRequest request, HttpServletResponse response,
                                Object handler, Exception ex) {
        Object start = request.getAttribute(START);
        long cost = start instanceof Long ? System.currentTimeMillis() - (Long) start : 0;
        log.info("<==== 请求结束: {} {} | 状态: {} | 耗时: {}ms",
                request.getMethod(), request.getRequestURI(), response.getStatus(), cost);
        if (ex != null) {
            log.error("请求异常: {} {}", request.getMethod(), request.getRequestURI(), ex);
        }
    }

    private String getIp(HttpServletRequest request) {
        String ip = request.getHeader("X-Forwarded-For");
        if (ip == null || ip.isEmpty() || "unknown".equalsIgnoreCase(ip)) {
            ip = request.getRemoteAddr();
        }
        if (ip != null && ip.contains(",")) {
            ip = ip.split(",")[0].trim();
        }
        return ip;
    }
}
