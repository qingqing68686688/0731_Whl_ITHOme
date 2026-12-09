package com.neusoft.ithome.annotation;

import java.lang.annotation.Documented;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/**
 * 接口角色要求注解：由 WanghlRoleAspect 统一校验
 * 姓名：Wanghl（王慧琳）  学号：0731  日期：2026-12-09
 */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Documented
public @interface WanghlRequireRole {

    /** 所需角色，默认管理员 */
    String value() default "ADMIN";
}
