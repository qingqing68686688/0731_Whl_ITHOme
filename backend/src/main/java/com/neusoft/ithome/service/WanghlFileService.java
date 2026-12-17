package com.neusoft.ithome.service;

import com.neusoft.ithome.common.WanghlBusinessException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * 文件上传业务：限制图片类型、大小与真实文件头
 * 姓名：Wanghl（王慧琳）  学号：0731  日期：2026-11-30
 */
@Slf4j
@Service
public class WanghlFileService {

    /** 允许的图片扩展名 */
    private static final List<String> ALLOW_EXT = List.of("jpg", "jpeg", "png", "gif", "webp");

    /** 扩展名对应的允许 MIME */
    private static final Map<String, List<String>> MIME_BY_EXT = Map.of(
            "jpg", List.of("image/jpeg", "image/jpg"),
            "jpeg", List.of("image/jpeg", "image/jpg"),
            "png", List.of("image/png"),
            "gif", List.of("image/gif"),
            "webp", List.of("image/webp"));

    /** 单张图片最大 2MB */
    private static final long MAX_SIZE = 2L * 1024 * 1024;

    /** 文件头读取长度 */
    private static final int HEADER_LENGTH = 12;

    @Value("${wanghl.upload.path}")
    private String uploadPath;

    @Value("${wanghl.upload.url-prefix}")
    private String urlPrefix;

    /** 保存文件并返回可访问 URL */
    public String upload(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new WanghlBusinessException(400, "请选择要上传的图片");
        }
        if (file.getSize() > MAX_SIZE) {
            throw new WanghlBusinessException(400, "图片大小不能超过 2MB");
        }
        String original = file.getOriginalFilename();
        if (original == null || !original.contains(".")) {
            throw new WanghlBusinessException(400, "文件名不合法");
        }
        String ext = original.substring(original.lastIndexOf('.') + 1).toLowerCase();
        if (!ALLOW_EXT.contains(ext)) {
            throw new WanghlBusinessException(400, "仅支持 jpg/jpeg/png/gif/webp 格式");
        }
        String contentType = file.getContentType();
        if (contentType == null || !MIME_BY_EXT.get(ext).contains(contentType.toLowerCase())) {
            throw new WanghlBusinessException(400, "文件类型不合法，请上传真实图片");
        }
        if (!matchesImageHeader(file, ext)) {
            throw new WanghlBusinessException(400, "文件内容不是有效的图片");
        }
        File dir = new File(uploadPath).getAbsoluteFile();
        if (!dir.exists() && !dir.mkdirs()) {
            throw new WanghlBusinessException(500, "创建上传目录失败");
        }
        String filename = UUID.randomUUID().toString().replace("-", "") + "." + ext;
        Path target = new File(dir, filename).toPath();
        try (InputStream in = file.getInputStream()) {
            Files.copy(in, target, StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException e) {
            log.error("文件保存失败: {}", e.getMessage(), e);
            throw new WanghlBusinessException(500, "文件上传失败");
        }
        String url = urlPrefix + filename;
        log.info("文件上传成功: {}", url);
        return url;
    }

    /** 校验真实文件头，防止改扩展名伪装图片 */
    private boolean matchesImageHeader(MultipartFile file, String ext) {
        byte[] head = new byte[HEADER_LENGTH];
        int len;
        try (InputStream in = file.getInputStream()) {
            len = in.readNBytes(head, 0, HEADER_LENGTH);
        } catch (IOException e) {
            log.error("读取上传文件失败: {}", e.getMessage(), e);
            throw new WanghlBusinessException(500, "文件上传失败");
        }
        if (len < 4) {
            return false;
        }
        return switch (ext) {
            case "jpg", "jpeg" -> len >= 3
                    && (head[0] & 0xFF) == 0xFF && (head[1] & 0xFF) == 0xD8 && (head[2] & 0xFF) == 0xFF;
            case "png" -> len >= 8
                    && (head[0] & 0xFF) == 0x89 && head[1] == 'P' && head[2] == 'N' && head[3] == 'G'
                    && (head[4] & 0xFF) == 0x0D && (head[5] & 0xFF) == 0x0A
                    && (head[6] & 0xFF) == 0x1A && (head[7] & 0xFF) == 0x0A;
            case "gif" -> head[0] == 'G' && head[1] == 'I' && head[2] == 'F' && head[3] == '8';
            case "webp" -> len >= 12
                    && head[0] == 'R' && head[1] == 'I' && head[2] == 'F' && head[3] == 'F'
                    && head[8] == 'W' && head[9] == 'E' && head[10] == 'B' && head[11] == 'P';
            default -> false;
        };
    }
}
