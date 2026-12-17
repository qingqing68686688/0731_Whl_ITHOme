package com.neusoft.ithome.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.baomidou.mybatisplus.core.metadata.IPage;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.neusoft.ithome.entity.WanghlNews;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;
import org.apache.ibatis.annotations.Update;
//继承的是 MyBatis-Plus 的 BaseMapper，然后调 insert 时，接口能返回新 id。
/**
 * 资讯 Mapper
 * 姓名：Wanghl（王慧琳）  学号：0731  日期：2026-12-04
 */
@Mapper
public interface WanghlNewsMapper extends BaseMapper<WanghlNews> {

    /**
     * 分页查询资讯并带出栏目名称
     */
    @Select("<script>" +
            "SELECT a.*, c.name AS category_name FROM wanghl_news a " +
            "LEFT JOIN wanghl_category c ON a.category_id = c.id " +
            "WHERE a.status = 1 " +
            "<if test='categoryId != null'> AND a.category_id = #{categoryId} </if>" +
            "<if test='kw != null and kw != \"\"'> AND (a.title LIKE CONCAT('%', #{kw}, '%') OR a.summary LIKE CONCAT('%', #{kw}, '%')) </if>" +
            "ORDER BY a.publish_time DESC" +
            "</script>")
    IPage<WanghlNews> selectNewsPage(Page<WanghlNews> page,
                                     @Param("categoryId") Long categoryId,
                                     @Param("kw") String kw);

    /**
     * 原子增减文章评论数，避免并发下 select→改→update 丢更新
     */
    @Update("UPDATE wanghl_news SET comment_count = comment_count + #{delta} WHERE id = #{newsId}")
    int incCommentCount(@Param("newsId") Long newsId, @Param("delta") int delta);
}
