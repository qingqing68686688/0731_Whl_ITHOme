package com.neusoft.ithome.controller;

import com.neusoft.ithome.annotation.WanghlRequireRole;
import com.neusoft.ithome.common.WanghlResult;
import com.neusoft.ithome.service.WanghlFileService;
import com.neusoft.ithome.service.WanghlStatService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.Map;

/**
 * 公共能力接口：统计、文件上传
 * 姓名：Wanghl（王慧琳）  学号：0731  日期：2026-11-30
 */
@Tag(name = "公共能力", description = "仪表盘统计、文件上传")
@RestController
public class WanghlCommonController {

    @Autowired
    private WanghlStatService statService;

    @Autowired
    private WanghlFileService fileService;

    @Operation(summary = "仪表盘统计（真实数据库数据）")
    @WanghlRequireRole
    @GetMapping("/stat/dashboard")
    public WanghlResult<Map<String, Object>> dashboard() {
        return WanghlResult.success(statService.overview());
    }

    @Operation(summary = "文件上传")
    @WanghlRequireRole
    @PostMapping(value = "/file/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public WanghlResult<Map<String, String>> upload(@RequestPart("file") MultipartFile file) {
        String url = fileService.upload(file);
        return WanghlResult.success("上传成功", Map.of("url", url));
    }
}
