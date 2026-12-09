package com.neusoft.ithome;

import org.mybatis.spring.annotation.MapperScan;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/**
 * IT之家 PC 端模仿 —— 启动类
 * 姓名：Wanghl（王慧琳）  学号：0731  日期：2026-11-30
 */
@SpringBootApplication
@MapperScan("com.neusoft.ithome.mapper")
public class WanghlIthomeApplication {

    public static void main(String[] args) {
        SpringApplication.run(WanghlIthomeApplication.class, args);
        System.out.println("=== IT之家后端启动成功（Wanghl 0731）===");
    }
}
