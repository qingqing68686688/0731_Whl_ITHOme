package com.neusoft.ithome.common;

import lombok.extern.slf4j.Slf4j;
import org.springframework.validation.BindingResult;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.multipart.MaxUploadSizeExceededException;

import java.util.List;
import java.util.stream.Collectors;

/**
 * 全局异常处理器
 * 姓名：Wanghl（王慧琳）  学号：0731  日期：2026-11-30
 */
@Slf4j
@RestControllerAdvice
public class WanghlGlobalExceptionHandler {

    /** 参数校验异常（统一返回纯中文提示，多条用分号连接） */
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public WanghlResult<Void> handleValidation(MethodArgumentNotValidException e) {
        BindingResult bindingResult = e.getBindingResult();
        List<FieldError> errors = bindingResult.getFieldErrors();
        String msg = errors.stream()
                .map(FieldError::getDefaultMessage)
                .distinct()
                .collect(Collectors.joining("；"));
        log.warn("参数校验失败: {}", msg);
        return WanghlResult.error(400, msg);
    }

    /** 上传文件超过容器限制（与业务限制保持一致） */
    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public WanghlResult<Void> handleUploadSize(MaxUploadSizeExceededException e) {
        log.warn("上传文件过大: {}", e.getMessage());
        return WanghlResult.error(400, "图片大小不能超过 2MB");
    }

    /** 业务异常 */
    @ExceptionHandler(WanghlBusinessException.class)
    public WanghlResult<Void> handleBusiness(WanghlBusinessException e) {
        log.warn("业务异常: code={}, message={}", e.getCode(), e.getMessage());
        return WanghlResult.error(e.getCode(), e.getMessage());
    }

    /** 运行时异常 */
    @ExceptionHandler(RuntimeException.class)
    public WanghlResult<Void> handleRuntime(RuntimeException e) {
        log.error("运行时异常: {}", e.getMessage(), e);
        return WanghlResult.error(500, e.getMessage());
    }

    /** 兜底异常 */
    @ExceptionHandler(Exception.class)
    public WanghlResult<Void> handleException(Exception e) {
        log.error("系统异常: {}", e.getMessage(), e);
        return WanghlResult.error(500, "系统异常，请稍后重试");
    }
}
