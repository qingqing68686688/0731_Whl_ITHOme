package com.neusoft.ithome.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Swagger / OpenAPI 配置
 * 姓名：Wanghl（王慧琳）  学号：0731  日期：2026-11-30
 */
@Configuration
public class WanghlSwaggerConfig {

    private static final String SCHEME = "BearerAuth";

    @Bean
    public OpenAPI IthomeOpenAPI() {
        return new OpenAPI()
                .info(new Info()
                        .title("IT之家 PC 端模仿 —— 后端接口文档")
                        .description("Web 架构技术大作业 + 高级网页设计 I 三级项目")
                        .version("1.0.0")
                        .contact(new Contact().name("Wanghl 0731")))
                .components(new Components().addSecuritySchemes(SCHEME,
                        new SecurityScheme()
                                .type(SecurityScheme.Type.HTTP)
                                .scheme("bearer")
                                .bearerFormat("JWT")))
                .addSecurityItem(new SecurityRequirement().addList(SCHEME));
    }
}
