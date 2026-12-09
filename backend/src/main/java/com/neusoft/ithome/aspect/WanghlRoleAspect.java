package com.neusoft.ithome.aspect;

import com.neusoft.ithome.annotation.WanghlRequireRole;
import com.neusoft.ithome.common.WanghlBusinessException;
import com.neusoft.ithome.util.WanghlUserContext;
import lombok.extern.slf4j.Slf4j;
import org.aspectj.lang.JoinPoint;
import org.aspectj.lang.annotation.Aspect;
import org.aspectj.lang.annotation.Before;
import org.aspectj.lang.reflect.MethodSignature;
import org.springframework.stereotype.Component;

/**
 * 角色权限切面：在标注 @WanghlRequireRole 的接口执行前校验当前用户角色
 * 姓名：Wanghl（王慧琳）  学号：0731  日期：2026-12-09
 */
@Slf4j
@Aspect
@Component
public class WanghlRoleAspect {

    @Before("@annotation(com.neusoft.ithome.annotation.WanghlRequireRole)")
    public void checkRole(JoinPoint joinPoint) {
        MethodSignature signature = (MethodSignature) joinPoint.getSignature();
        WanghlRequireRole requireRole = signature.getMethod().getAnnotation(WanghlRequireRole.class);
        String required = requireRole == null ? "ADMIN" : requireRole.value();
        String current = WanghlUserContext.getRole();

        // 管理员拥有全部权限
        if ("ADMIN".equals(current)) {
            return;
        }
        if (!required.equals(current)) {
            log.warn("权限校验失败: 需要={}, 当前={}, 方法={}", required, current, signature.toShortString());
            throw new WanghlBusinessException(403, "无权限访问后台管理接口");
        }
    }
}
