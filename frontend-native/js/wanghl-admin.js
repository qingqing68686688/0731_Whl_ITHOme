/*
 * IT之家 内容管理后台 —— 原生 JS（无框架、无 CDN）
 * 姓名：Wanghl（王慧琳）  学号：0731  日期：2026-12-09
 * 对接接口：/stat/dashboard  /admin/news /admin/news/{id}
 *           /admin/categories /admin/categories/{id}
 *           /admin/comments /comments/{id} /file/upload（旧路径保留兼容）
 * 说明：全部数据来自真实后端与 MySQL，无 mock；仅 ADMIN 角色可进入。
 */
(function () {
  'use strict';

  var WHL = window.WHL;
  if (!WHL) return;

  var $ = function (id) { return document.getElementById(id); };

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function num(v) {
    var n = Number(v);
    return isNaN(n) ? 0 : n;
  }

  // 上传图片地址：后端返回 /api/uploads/xxx，本地静态图为 /images/xxx
  function imageUrl(path) {
    if (!path) return 'images/info-1.jpg';
    if (/^https?:\/\//.test(path)) return path;
    if (path.indexOf('/api/') === 0) return WHL.API.replace(/\/api$/, '') + path;
    if (path.indexOf('/uploads/') === 0) return WHL.API + path;
    return WHL.img(path);
  }

  /* =====================================================================
   * 登录与角色守卫：未登录跳登录页，非管理员显示 403
   * ===================================================================== */
  var user = WHL.currentUser();
  if (!WHL.getToken() || !user) {
    location.replace('login.html');
    return;
  }
  if (user.role !== 'ADMIN') {
    document.body.innerHTML =
      '<div class="admin-denied">' +
      '<h1>403 · 无权限访问</h1>' +
      '<p>后台管理仅对管理员开放，当前账号角色为「' + esc(user.role || 'USER') + '」。</p>' +
      '<a href="index.html">返回前台首页</a>' +
      '</div>';
    return;
  }

  $('admin-user').textContent = (user.nickname || user.username || '管理员') + ' · 管理员';
  $('admin-logout').addEventListener('click', function () {
    WHL.logout();
    location.replace('login.html');
  });

  var state = {
    categories: [],
    charts: {},
    news: { page: 1, size: 10, total: 0, kw: '', rows: {} },
    category: { page: 1, size: 10, total: 0, kw: '' },
    comment: { page: 1, size: 10, total: 0, kw: '', newsId: '', rows: {} }
  };
  var categoriesPromise = null;

  /* =====================================================================
   * 菜单与视图切换
   * ===================================================================== */
  var MENU = Array.prototype.slice.call(document.querySelectorAll('.admin-menu'));

  MENU.forEach(function (btn) {
    btn.addEventListener('click', function () { switchView(btn.getAttribute('data-view')); });
  });

  function switchView(view) {
    MENU.forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-view') === view);
    });
    Array.prototype.forEach.call(document.querySelectorAll('.admin-view'), function (v) {
      v.classList.toggle('active', v.id === 'view-' + view);
    });
    if (view === 'dashboard') {
      loadDashboard();
      setTimeout(resizeCharts, 40);
    } else if (view === 'news') {
      loadNews();
    } else if (view === 'category') {
      loadCategories();
    } else if (view === 'comment') {
      loadComments();
    }
  }

  /* =====================================================================
   * 仪表盘（真实 /stat/dashboard 数据）
   * ===================================================================== */
  async function loadDashboard() {
    try {
      var data = await WHL.request('/stat/dashboard');
      $('stat-users').textContent = num(data.userCount);
      $('stat-news').textContent = num(data.newsCount);
      $('stat-comments').textContent = num(data.commentCount);
      $('stat-categories').textContent = (data.categoryStats || []).length;
      renderCharts(data);
    } catch (err) {
      WHL.toast(err.message || '仪表盘数据加载失败');
    }
  }

  function renderCharts(data) {
    var catEl = $('chart-category');
    var trendEl = $('chart-trend');

    if (!window.echarts) {
      catEl.innerHTML = '<p class="table-empty">图表库未加载，请检查 js/vendor/echarts.min.js</p>';
      trendEl.innerHTML = '<p class="table-empty">图表库未加载</p>';
      return;
    }

    var cats = (data.categoryStats || []).filter(function (x) { return num(x.value) > 0; });
    if (!state.charts.category) state.charts.category = echarts.init(catEl);
    if (!state.charts.trend) state.charts.trend = echarts.init(trendEl);

    state.charts.category.setOption({
      color: ['#d22222', '#4a7fb5', '#6b8f45', '#b5893a', '#8a5fa8', '#3f8c8c', '#a3546b', '#5a6fae'],
      tooltip: { trigger: 'item', formatter: '{b}<br/>资讯 {c} 篇（{d}%）' },
      legend: { bottom: 0, type: 'scroll', textStyle: { color: '#6b7280' } },
      series: [{
        type: 'pie',
        radius: ['40%', '64%'],
        center: ['50%', '45%'],
        avoidLabelOverlap: true,
        itemStyle: { borderColor: '#fff', borderWidth: 2 },
        label: { show: false },
        emphasis: { label: { show: true, formatter: '{b}\n{c} 篇', fontWeight: 'bold' } },
        data: cats.map(function (x) { return { name: x.name, value: num(x.value) }; })
      }],
      graphic: cats.length ? [] : [{
        type: 'text', left: 'center', top: 'middle',
        style: { text: '暂无栏目数据', fill: '#9aa1a9', fontSize: 14 }
      }]
    }, true);

    var trend = data.trend || [];
    state.charts.trend.setOption({
      tooltip: { trigger: 'axis' },
      grid: { left: 42, right: 20, top: 24, bottom: 30 },
      xAxis: {
        type: 'category', boundaryGap: false,
        data: trend.map(function (t) { return t.date; }),
        axisLine: { lineStyle: { color: '#d9dde3' } },
        axisLabel: { color: '#6b7280' }
      },
      yAxis: {
        type: 'value', minInterval: 1,
        splitLine: { lineStyle: { color: '#eef0f2' } },
        axisLabel: { color: '#6b7280' }
      },
      series: [{
        type: 'line', smooth: true, symbolSize: 7,
        data: trend.map(function (t) { return num(t.count); }),
        lineStyle: { width: 3, color: '#d22222' },
        itemStyle: { color: '#d22222' },
        areaStyle: { color: 'rgba(210,34,34,.12)' }
      }]
    }, true);
  }

  function resizeCharts() {
    Object.keys(state.charts).forEach(function (k) {
      try { state.charts[k].resize(); } catch (e) { /* 隐藏状态下忽略 */ }
    });
  }
  window.addEventListener('resize', resizeCharts);

  $('dash-refresh').addEventListener('click', loadDashboard);

  /* =====================================================================
   * 栏目数据（含隐藏栏目）与选择项
   * ===================================================================== */
  function fetchCategories() {
    if (!categoriesPromise) {
      // 资讯表单下拉框需要全量栏目：统一分页接口传 size=100 一次取全
      categoriesPromise = WHL.request('/admin/categories?page=1&size=100').then(function (res) {
        state.categories = (res && res.list) || [];
        return state.categories;
      }).catch(function (err) {
        categoriesPromise = null;
        throw err;
      });
    }
    return categoriesPromise;
  }

  function categoryName(id) {
    var hit = state.categories.find(function (c) { return num(c.id) === num(id); });
    return hit ? hit.name : ('#' + id);
  }

  function categoryOptions(selected) {
    if (!state.categories.length) return '<option value="">请先新增栏目</option>';
    return state.categories.map(function (c) {
      var sel = num(selected) === num(c.id) ? ' selected' : '';
      return '<option value="' + c.id + '"' + sel + '>' + esc(c.name) + '</option>';
    }).join('');
  }

  /* =====================================================================
   * 资讯管理
   * ===================================================================== */
  async function loadNews() {
    var st = state.news;
    try {
      if (!state.categories.length) await fetchCategories();
      var url = '/admin/news?page=' + st.page + '&size=' + st.size;
      if (st.kw) url += '&kw=' + encodeURIComponent(st.kw);
      var res = await WHL.request(url);
      st.total = num(res.total);
      var list = res.list || [];
      if (!list.length && st.page > 1) {
        st.page -= 1;
        return loadNews();
      }
      st.rows = {};
      list.forEach(function (n) { st.rows[n.id] = n; });
      renderNewsTable(list);
      renderPager('news-pager', st, loadNews);
    } catch (err) {
      $('news-tbody').innerHTML =
        '<tr><td colspan="9" class="table-empty">' + esc(err.message || '加载失败') + '</td></tr>';
    }
  }

  function renderNewsTable(list) {
    var tbody = $('news-tbody');
    if (!list.length) {
      tbody.innerHTML = '<tr><td colspan="9" class="table-empty">暂无资讯，点击右上角「新增资讯」</td></tr>';
      return;
    }
    tbody.innerHTML = list.map(function (n) {
      var status = num(n.status) === 1
        ? '<span class="tag on">已发布</span>'
        : '<span class="tag draft">草稿</span>';
      return '<tr>' +
        '<td>' + num(n.id) + '</td>' +
        '<td><a class="title-link" href="detail.html?id=' + num(n.id) + '" target="_blank" rel="noopener" title="' + esc(n.title) + '">' + esc(n.title) + '</a></td>' +
        '<td>' + esc(n.categoryName || categoryName(n.categoryId)) + '</td>' +
        '<td>' + esc(n.author || '-') + '</td>' +
        '<td>' + status + '</td>' +
        '<td>' + num(n.viewCount) + '</td>' +
        '<td>' + num(n.commentCount) + '</td>' +
        '<td>' + esc(WHL.fullTime(n.publishTime)) + '</td>' +
        '<td>' +
        '<button type="button" class="link-btn" data-act="edit" data-id="' + num(n.id) + '">编辑</button>' +
        '<button type="button" class="link-btn danger" data-act="delete" data-id="' + num(n.id) + '">删除</button>' +
        '</td>' +
        '</tr>';
    }).join('');
  }

  $('news-tbody').addEventListener('click', function (e) {
    var btn = e.target.closest ? e.target.closest('button[data-act]') : null;
    if (!btn) return;
    var row = state.news.rows[btn.getAttribute('data-id')];
    if (!row) return;
    if (btn.getAttribute('data-act') === 'edit') openNewsModal(row);
    else deleteNews(row);
  });

  async function deleteNews(row) {
    if (!window.confirm('确定删除资讯《' + row.title + '》吗？删除后前台不可恢复。')) return;
    try {
      await WHL.request('/admin/news/' + row.id, { method: 'DELETE' });
      WHL.toast('资讯已删除');
      await loadNews();
    } catch (err) {
      WHL.toast(err.message || '删除失败');
    }
  }

  async function openNewsModal(row) {
    if (!state.categories.length) {
      try { await fetchCategories(); } catch (e) { /* 忽略，选择框会提示 */ }
    }
    var n = row || {};
    var status = n.status == null ? 1 : num(n.status);
    var html =
      '<div class="form-row"><label>标题 <i>*</i><input name="title" maxlength="120" required value="' + esc(n.title || '') + '"></label></div>' +
      '<div class="form-row two">' +
      '<label>所属栏目 <i>*</i><select name="categoryId" required>' + categoryOptions(n.categoryId) + '</select></label>' +
      '<label>状态<select name="status">' +
      '<option value="1"' + (status === 1 ? ' selected' : '') + '>已发布</option>' +
      '<option value="0"' + (status === 0 ? ' selected' : '') + '>草稿</option>' +
      '</select></label>' +
      '</div>' +
      '<div class="form-row two">' +
      '<label>作者<input name="author" maxlength="40" value="' + esc(n.author || '') + '"></label>' +
      '<label>来源<input name="source" maxlength="40" value="' + esc(n.source || '') + '"></label>' +
      '</div>' +
      '<div class="form-row"><label>封面图（上传后自动填入地址）</label><div class="cover-field">' +
      '<input type="hidden" name="coverImage" value="' + esc(n.coverImage || '') + '">' +
      '<input type="file" id="cover-file" accept="image/*">' +
      '<span class="cover-preview" id="cover-preview">' +
      (n.coverImage ? '<img src="' + imageUrl(n.coverImage) + '" alt="封面">' : '') +
      '</span></div></div>' +
      '<div class="form-row"><label>摘要<textarea name="summary" rows="2">' + esc(n.summary || '') + '</textarea></label></div>' +
      '<div class="form-row"><label>正文（支持 HTML） <i>*</i><textarea name="content" rows="9" required>' + esc(n.content || '') + '</textarea></label></div>' +
      '<div class="form-actions">' +
      '<button type="button" class="btn" data-cancel>取消</button>' +
      '<button type="submit" class="btn primary">保存</button>' +
      '</div>';

    openModal(row ? '编辑资讯 #' + row.id : '新增资讯', html, async function (form) {
      var payload = readNewsForm(form);
      if (!payload.title) throw new Error('请填写标题');
      if (!payload.categoryId) throw new Error('请选择所属栏目');
      if (!payload.content) throw new Error('请填写正文');
      if (row) {
        payload.id = row.id;
        await WHL.request('/admin/news/' + row.id, { method: 'PUT', body: payload });
        WHL.toast('资讯已更新，前台缓存已刷新');
      } else {
        await WHL.request('/admin/news', { method: 'POST', body: payload });
        WHL.toast('资讯已新增，前台即可查看');
      }
      closeModal();
      loadNews();
    });

    var file = $('cover-file');
    if (file) {
      file.addEventListener('change', async function () {
        var f = file.files && file.files[0];
        if (!f) return;
        try {
          var url = await WHL.upload(f);
          $('modal-form').querySelector('input[name="coverImage"]').value = url;
          $('cover-preview').innerHTML = '<img src="' + imageUrl(url) + '" alt="封面">';
          WHL.toast('封面上传成功');
        } catch (err) {
          WHL.toast(err.message || '上传失败');
        }
      });
    }
  }

  function readNewsForm(form) {
    return {
      title: form.querySelector('[name="title"]').value.trim(),
      categoryId: num(form.querySelector('[name="categoryId"]').value),
      status: num(form.querySelector('[name="status"]').value),
      author: form.querySelector('[name="author"]').value.trim(),
      source: form.querySelector('[name="source"]').value.trim(),
      coverImage: form.querySelector('[name="coverImage"]').value,
      summary: form.querySelector('[name="summary"]').value.trim(),
      content: form.querySelector('[name="content"]').value.trim()
    };
  }

  /* =====================================================================
   * 栏目管理
   * ===================================================================== */
  async function loadCategories() {
    var st = state.category;
    try {
      var url = '/admin/categories?page=' + st.page + '&size=' + st.size;
      if (st.kw) url += '&kw=' + encodeURIComponent(st.kw);
      var res = await WHL.request(url);
      st.total = num(res.total);
      var list = res.list || [];
      if (!list.length && st.page > 1) {
        st.page -= 1;
        return loadCategories();
      }
      renderCategoryTable(list);
      renderPager('category-pager', st, loadCategories);
    } catch (err) {
      $('category-tbody').innerHTML =
        '<tr><td colspan="8" class="table-empty">' + esc(err.message || '加载失败') + '</td></tr>';
    }
  }

  /** 栏目变更后：刷新下拉框全量缓存 + 表格当前页 */
  async function refreshCategories() {
    categoriesPromise = null;
    await fetchCategories();
    await loadCategories();
  }

  function renderCategoryTable(list) {
    var tbody = $('category-tbody');
    if (!list.length) {
      tbody.innerHTML = '<tr><td colspan="8" class="table-empty">暂无栏目，点击右上角「新增栏目」</td></tr>';
      return;
    }
    tbody.innerHTML = list.map(function (c) {
      var status = num(c.status) === 1
        ? '<span class="tag on">显示</span>'
        : '<span class="tag off">隐藏</span>';
      return '<tr>' +
        '<td>' + num(c.id) + '</td>' +
        '<td>' + esc(c.name || '') + '</td>' +
        '<td>' + esc(c.code || '-') + '</td>' +
        '<td>' + esc(c.icon || '-') + '</td>' +
        '<td>' + num(c.sort) + '</td>' +
        '<td>' + status + '</td>' +
        '<td>' + esc(WHL.fullTime(c.createTime)) + '</td>' +
        '<td>' +
        '<button type="button" class="link-btn" data-act="edit" data-id="' + num(c.id) + '">编辑</button>' +
        '<button type="button" class="link-btn danger" data-act="delete" data-id="' + num(c.id) + '">删除</button>' +
        '</td>' +
        '</tr>';
    }).join('');
  }

  $('category-tbody').addEventListener('click', function (e) {
    var btn = e.target.closest ? e.target.closest('button[data-act]') : null;
    if (!btn) return;
    var id = num(btn.getAttribute('data-id'));
    var row = state.categories.find(function (c) { return num(c.id) === id; });
    if (!row) return;
    if (btn.getAttribute('data-act') === 'edit') openCategoryModal(row);
    else deleteCategory(row);
  });

  async function deleteCategory(row) {
    if (!window.confirm('确定删除栏目「' + row.name + '」吗？\n若仍有资讯使用该栏目，请先调整资讯。')) return;
    try {
      await WHL.request('/admin/categories/' + row.id, { method: 'DELETE' });
      WHL.toast('栏目已删除');
      await refreshCategories();
    } catch (err) {
      WHL.toast(err.message || '删除失败');
    }
  }

  function openCategoryModal(row) {
    var c = row || {};
    var status = c.status == null ? 1 : num(c.status);
    var html =
      '<div class="form-row two">' +
      '<label>栏目名称 <i>*</i><input name="name" maxlength="30" required value="' + esc(c.name || '') + '"></label>' +
      '<label>栏目编码<input name="code" maxlength="30" value="' + esc(c.code || '') + '"></label>' +
      '</div>' +
      '<div class="form-row two">' +
      '<label>图标名称<input name="icon" maxlength="30" value="' + esc(c.icon || '') + '"></label>' +
      '<label>排序号<input name="sort" type="number" min="0" value="' + (c.sort == null ? 0 : num(c.sort)) + '"></label>' +
      '</div>' +
      '<div class="form-row"><label>状态<select name="status">' +
      '<option value="1"' + (status === 1 ? ' selected' : '') + '>显示</option>' +
      '<option value="0"' + (status === 0 ? ' selected' : '') + '>隐藏</option>' +
      '</select></label></div>' +
      '<div class="form-actions">' +
      '<button type="button" class="btn" data-cancel>取消</button>' +
      '<button type="submit" class="btn primary">保存</button>' +
      '</div>';

    openModal(row ? '编辑栏目 #' + row.id : '新增栏目', html, async function (form) {
      var payload = {
        name: form.querySelector('[name="name"]').value.trim(),
        code: form.querySelector('[name="code"]').value.trim(),
        icon: form.querySelector('[name="icon"]').value.trim(),
        sort: num(form.querySelector('[name="sort"]').value),
        status: num(form.querySelector('[name="status"]').value)
      };
      if (!payload.name) throw new Error('请填写栏目名称');
      if (row) {
        payload.id = row.id;
        await WHL.request('/admin/categories/' + row.id, { method: 'PUT', body: payload });
        WHL.toast('栏目已更新');
      } else {
        await WHL.request('/admin/categories', { method: 'POST', body: payload });
        WHL.toast('栏目已新增');
      }
      closeModal();
      await refreshCategories();
    });
  }

  /* =====================================================================
   * 评论管理
   * ===================================================================== */
  async function loadComments() {
    var st = state.comment;
    try {
      var url = '/admin/comments?page=' + st.page + '&size=' + st.size;
      if (st.kw) url += '&kw=' + encodeURIComponent(st.kw);
      if (st.newsId) url += '&newsId=' + encodeURIComponent(st.newsId);
      var res = await WHL.request(url);
      st.total = num(res.total);
      var list = res.list || [];
      if (!list.length && st.page > 1) {
        st.page -= 1;
        return loadComments();
      }
      st.rows = {};
      list.forEach(function (c) { st.rows[c.id] = c; });
      renderCommentTable(list);
      renderPager('comment-pager', st, loadComments);
    } catch (err) {
      $('comment-tbody').innerHTML =
        '<tr><td colspan="7" class="table-empty">' + esc(err.message || '加载失败') + '</td></tr>';
    }
  }

  function renderCommentTable(list) {
    var tbody = $('comment-tbody');
    if (!list.length) {
      tbody.innerHTML = '<tr><td colspan="7" class="table-empty">暂无评论</td></tr>';
      return;
    }
    tbody.innerHTML = list.map(function (c) {
      var newsHtml = c.newsTitle
        ? '<a class="title-link" href="detail.html?id=' + num(c.newsId) + '" target="_blank" rel="noopener" title="' + esc(c.newsTitle) + '">' + esc(c.newsTitle) + '</a>'
        : '<span class="clip">资讯 #' + num(c.newsId) + '</span>';
      return '<tr>' +
        '<td>' + num(c.id) + '</td>' +
        '<td>' + newsHtml + '</td>' +
        '<td>' + esc(c.nickname || '匿名用户') + '<br><span class="tag off">Lv.' + num(c.userLevel || 1) + '</span></td>' +
        '<td><span class="clip" title="' + esc(c.content) + '">' + esc(c.content) + '</span></td>' +
        '<td>' + num(c.likeCount) + '</td>' +
        '<td>' + esc(WHL.fullTime(c.createTime)) + '</td>' +
        '<td><button type="button" class="link-btn danger" data-act="delete" data-id="' + num(c.id) + '">删除</button></td>' +
        '</tr>';
    }).join('');
  }

  $('comment-tbody').addEventListener('click', function (e) {
    var btn = e.target.closest ? e.target.closest('button[data-act]') : null;
    if (!btn) return;
    var row = state.comment.rows[btn.getAttribute('data-id')];
    if (row) deleteComment(row);
  });

  async function deleteComment(row) {
    if (!window.confirm('确定删除这条评论吗？\n\n' + row.content)) return;
    try {
      await WHL.request('/comments/' + row.id, { method: 'DELETE' });
      WHL.toast('评论已删除，文章评论数已同步');
      await loadComments();
    } catch (err) {
      WHL.toast(err.message || '删除失败');
    }
  }

  /* =====================================================================
   * 分页组件
   * ===================================================================== */
  function renderPager(elId, st, loader) {
    var el = $(elId);
    var pages = Math.max(1, Math.ceil(num(st.total) / st.size));
    el.innerHTML =
      '<button type="button" data-page="prev"' + (st.page <= 1 ? ' disabled' : '') + '>上一页</button>' +
      '<span>第 ' + st.page + ' / ' + pages + ' 页 · 共 ' + num(st.total) + ' 条</span>' +
      '<button type="button" data-page="next"' + (st.page >= pages ? ' disabled' : '') + '>下一页</button>';
    el.querySelectorAll('button').forEach(function (b) {
      b.addEventListener('click', function () {
        if (b.getAttribute('data-page') === 'prev') st.page = Math.max(1, st.page - 1);
        else st.page = Math.min(pages, st.page + 1);
        loader();
      });
    });
  }

  /* =====================================================================
   * 通用弹窗
   * ===================================================================== */
  function openModal(title, html, onSubmit) {
    var modal = $('admin-modal');
    var form = $('modal-form');
    $('modal-title').textContent = title;
    form.innerHTML = html;
    modal.hidden = false;
    document.body.style.overflow = 'hidden';

    form.onsubmit = async function (e) {
      e.preventDefault();
      var btns = form.querySelectorAll('button');
      Array.prototype.forEach.call(btns, function (b) { b.disabled = true; });
      try {
        await onSubmit(form);
      } catch (err) {
        WHL.toast(err.message || '操作失败');
      } finally {
        Array.prototype.forEach.call(btns, function (b) { b.disabled = false; });
      }
    };
  }

  function closeModal() {
    var form = $('modal-form');
    $('admin-modal').hidden = true;
    form.innerHTML = '';
    form.onsubmit = null;
    document.body.style.overflow = '';
  }

  $('modal-close').addEventListener('click', closeModal);
  $('admin-modal').addEventListener('click', function (e) {
    if (e.target === this) closeModal();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' || e.key === 'Esc') closeModal();
  });
  $('modal-form').addEventListener('click', function (e) {
    var cancel = e.target.closest ? e.target.closest('[data-cancel]') : null;
    if (cancel) closeModal();
  });

  /* =====================================================================
   * 顶部操作绑定
   * ===================================================================== */
  $('news-add').addEventListener('click', function () { openNewsModal(null); });
  $('category-add').addEventListener('click', function () { openCategoryModal(null); });

  $('news-search').addEventListener('submit', function (e) {
    e.preventDefault();
    state.news.kw = $('news-kw').value.trim();
    state.news.page = 1;
    loadNews();
  });

  $('category-search').addEventListener('submit', function (e) {
    e.preventDefault();
    state.category.kw = $('category-kw').value.trim();
    state.category.page = 1;
    loadCategories();
  });

  $('comment-search').addEventListener('submit', function (e) {
    e.preventDefault();
    state.comment.kw = $('comment-kw').value.trim();
    state.comment.newsId = $('comment-news').value.trim();
    state.comment.page = 1;
    loadComments();
  });

  /* =====================================================================
   * 启动
   * ===================================================================== */
  var initial = (location.hash || '#dashboard').replace('#', '');
  if (['dashboard', 'news', 'category', 'comment'].indexOf(initial) === -1) initial = 'dashboard';
  switchView(initial);
  fetchCategories().catch(function () { /* 视图加载时会再次提示 */ });
})();
