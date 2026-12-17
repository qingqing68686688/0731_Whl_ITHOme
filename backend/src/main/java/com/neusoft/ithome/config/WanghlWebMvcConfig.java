package com.neusoft.ithome.config;

import com.neusoft.ithome.interceptor.WanghlJwtInterceptor;
import com.neusoft.ithome.interceptor.WanghlLoggingInterceptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/**
 * Web 配置：拦截器注册、跨域、上传文件静态映射
 * 姓名：Wanghl（王慧琳）  学号：0731  日期：2026-11-30
 */
@Configuration
public class WanghlWebMvcConfig implements WebMvcConfigurer {

    @Autowired
    private WanghlJwtInterceptor jwtInterceptor;

    @Autowired
    private WanghlLoggingInterceptor loggingInterceptor;

    @Value("${wanghl.upload.path}")
    private String uploadPath;

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        // 日志拦截器优先执行
        registry.addInterceptor(loggingInterceptor)
                .addPathPatterns("/**")
                .excludePathPatterns("/swagger-ui/**", "/v3/api-docs/**");

        // JWT 拦截器，排除登录注册与公开查询接口
        registry.addInterceptor(jwtInterceptor)
                .addPathPatterns("/**")
                .excludePathPatterns(
                        "/user/login",
                        "/user/register",
                        "/banner/list",
                        "/category/list",
                        "/categories",
                        "/news",
                        "/news/list",
                        "/news/detail",
                        "/news/search",
                        "/news/hot",
                        "/news/vote/stat",
                        "/comment/list",
                        "/ai/daily-brief",
                        "/ai/chat",
                        "/ai/article/summary",
                        "/ai/comments/summary",
                        "/ai/article/ask",
                        "/ai/term/explain",
                        "/uploads/**",
                        "/swagger-ui/**",
                        "/swagger-ui.html",
                        "/v3/api-docs/**",
                        "/error"
                );
    }

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping("/**")
                .allowedOriginPatterns("*")
                .allowedMethods("GET", "POST", "PUT", "DELETE", "OPTIONS")
                .allowedHeaders("*")
                .allowCredentials(true)
                .maxAge(3600);
    }

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        // 上传文件访问路径 /api/uploads/xxx
        registry.addResourceHandler("/uploads/**")
                // 用绝对路径，避免相对路径在 Tomcat 临时工作目录下解析失败
                .addResourceLocations("file:" + new java.io.File(uploadPath).getAbsoluteFile() + java.io.File.separator);
    }
}
