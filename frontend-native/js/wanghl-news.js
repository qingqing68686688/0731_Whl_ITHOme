/*
 * IT之家「IT资讯」列表页 —— 原生 JS（无框架、无 CDN）
 * 姓名：Wanghl（王慧琳）  学号：0731  日期：2026-12-06
 * 对接接口：/news（分页） /news/hot?limit=12 /banner/list /categories
 * 渲染：顶部快讯条 → 标题+搜索 → 分类Tab → 左资讯列表(+加载更多) / 右热榜+软媒产品
 */
(function () {
  var WHL = window.WHL;
  var main = document.getElementById('home-main');
  var state = document.getElementById('page-state');
  var topbar = document.getElementById('topbar');

  // 分类 Tab（与截图一致）：首项「IT资讯最新」= 全部
  var NEWS_TABS = ['IT资讯最新', '业界', '网络', '评论', '人物', '活动互动', '阳台',
    '囧科技', '创业', '通信', '电商', '微软', '苹果', '动态'];
  var HOT_WORDS = ['华为', '小米', '特斯拉', '苹果', '鸿蒙', '英特尔'];

  var PAGE_SIZE = 15;
  var data = { list: [], hot: [], banners: [], categories: [] };
  var activeTab = 'IT资讯最新';
  var rankType = 'day';
  var productType = 'products';
  var currentPage = 1;
  var noMore = false;
  var loading = false;
  var currentCategoryId = null;   // 当前 Tab 对应的真实栏目 ID
  var currentKeyword = null;      // 没有对应栏目时用搜索兜底

  var PRODUCTS = {
    products: [
      ['最会买App（返利+神券）', '最会买', '#f8c301', '#222'],
      ['要知（多平台）', '要知', '#111', '#fff'],
      ['软媒魔方（电脑版）', '魔方', '#28a9e8', '#fff'],
      ['IT之家App客户端（多平台）', 'IT', '#d22222', '#fff']
    ],
    resources: [
      ['IT之家学院', '学院', '#4976ba', '#fff'],
      ['软媒常用下载', '下载', '#28a9e8', '#fff'],
      ['Win11 使用指南', 'Win', '#4976ba', '#fff'],
      ['科技人物库', '人物', '#888', '#fff']
    ]
  };

  function pad(n) { return String(n).padStart(2, '0'); }
  // 按原站交互：IT资讯页的具体内容点击后进入首页
  function detailUrl() { return 'index.html'; }
  function searchUrl(kw) { return 'list.html?kw=' + encodeURIComponent(kw); }

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  // 中文日期：今日 HH:MM ；否则 MM月DD日
  function formatDateCn(ts) {
    if (!ts) return '';
    var d = new Date(ts);
    if (isNaN(d.getTime())) return String(ts);
    var now = new Date();
    var sameDay = d.getFullYear() === now.getFullYear() &&
      d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
    if (sameDay) return '今日 ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
    return pad(d.getMonth() + 1) + '月' + pad(d.getDate()) + '日';
  }

  /* ---------- 顶部快讯条（前 2 条 banner） ---------- */
  function renderTicker() {
    var box = document.getElementById('ticker');
    if (!box) return;
    var items = (data.banners && data.banners.length) ? data.banners.slice(0, 2) : [];
    if (!items.length) return; // 保留 HTML 默认文案
    box.innerHTML = '';
    items.forEach(function (b, i) {
      var a = el('a');
      var m = /[?&]id=(\d+)/.exec(b.linkUrl || '');
      a.href = m ? detailUrl(Number(m[1])) : (b.linkUrl || '#');
      a.appendChild(el('b', '', String(i + 1)));
      a.appendChild(el('strong', '', b.title));
      box.appendChild(a);
    });
  }

  /* ---------- 标题 + 搜索 + 热搜 ---------- */
  function renderNewsHead() {
    var head = el('div', 'news-head');
    head.appendChild(el('h2', 'news-title', 'IT资讯'));

    var wrap = el('div', 'search-wrap');
    var form = el('form', 'search-box');
    form.id = 'search-form';
    var input = el('input');
    input.id = 'search-input';
    input.type = 'search';
    input.placeholder = '请输入关键词';
    input.setAttribute('aria-label', '搜索关键词');
    var btn = el('button', 'search-btn', '搜索');
    btn.type = 'submit';
    form.appendChild(input);
    form.appendChild(btn);
    wrap.appendChild(form);

    var hw = el('div', 'hot-words');
    hw.appendChild(el('span', 'hw-label', '热搜：'));
    HOT_WORDS.forEach(function (w) {
      var a = el('a', '', w);
      a.href = searchUrl(w);
      hw.appendChild(a);
    });
    wrap.appendChild(hw);
    head.appendChild(wrap);
    return head;
  }

  /* ---------- 分类 Tab ---------- */
  function renderTabs() {
    var tabs = el('nav', 'news-tabs');
    NEWS_TABS.forEach(function (name) {
      var a = el('a', name === activeTab ? 'active' : '', name);
      a.href = '#';
      a.addEventListener('click', function (e) {
        e.preventDefault();
        if (activeTab === name) return;
        var links = tabs.querySelectorAll('a');
        for (var i = 0; i < links.length; i++) {
          links[i].classList.toggle('active', links[i].textContent === name);
        }
        switchTab(name);
      });
      tabs.appendChild(a);
    });
    return tabs;
  }

  /* ---------- 分类 Tab 切换（按真实栏目请求，栏目不存在则用搜索兜底） ---------- */
  async function switchTab(name) {
    activeTab = name;
    currentPage = 1;
    noMore = false;

    var cat = null;
    if (name !== 'IT资讯最新') {
      cat = (data.categories || []).find(function (c) { return c.name === name; });
    }
    currentCategoryId = cat ? cat.id : null;
    currentKeyword = (name !== 'IT资讯最新' && !cat) ? name : null;

    var btn = document.getElementById('load-more-btn');
    if (btn) { btn.disabled = true; btn.textContent = '加载中…'; }

    renderSkeleton();
    var startedAt = Date.now();

    try {
      var list;
      if (currentKeyword) {
        var sres = await WHL.request('/news/search?kw=' + encodeURIComponent(currentKeyword));
        list = (sres && sres.list) ? sres.list : (Array.isArray(sres) ? sres : []);
        noMore = true;
      } else {
        var res = await WHL.request('/news?page=1&size=' + PAGE_SIZE +
          (currentCategoryId ? '&categoryId=' + currentCategoryId : ''));
        list = (res && (res.list || res.records)) || [];
        noMore = list.length < PAGE_SIZE;
      }
      data.list = list;
    } catch (err) {
      data.list = [];
      WHL.toast(err.message || '加载失败');
    }

    // 骨架屏至少展示 350ms，避免接口响应过快导致一闪而过
    var elapsed = Date.now() - startedAt;
    if (elapsed < 350) {
      await new Promise(function (resolve) { setTimeout(resolve, 350 - elapsed); });
    }

    renderNewsList();
    if (btn) { btn.disabled = false; btn.textContent = noMore ? '没有更多了' : '加载更多…'; }
  }

  /* ---------- 资讯列表过滤 ---------- */
  function filteredList() {
    return data.list;
  }

  function renderNewsItem(item, index) {
    var card = el('article', 'news-item');
    var thumb = el('a', 'thumb');
    thumb.href = detailUrl(item.id);
    var im = el('img');
    im.src = WHL.img(item.coverImage);
    im.alt = item.title;
    im.loading = 'lazy';
    thumb.appendChild(im);
    card.appendChild(thumb);

    var body = el('div', 'body');
    var titleRow = el('div', 'title-row');
    if (index < 2) titleRow.appendChild(el('span', 'ding', '顶'));
    var title = el('a', 'title', item.title);
    title.href = detailUrl(item.id);
    title.title = item.title;
    titleRow.appendChild(title);
    body.appendChild(titleRow);

    if (item.summary) body.appendChild(el('p', 'summary', item.summary));

    var meta = el('div', 'meta');
    meta.appendChild(el('span', 'tags-label', 'Tags：'));
    if (item.categoryName) {
      var tag = el('a', 'tag-link', item.categoryName);
      tag.href = 'list.html?category=' + encodeURIComponent(item.categoryName);
      meta.appendChild(tag);
    }
    var t = el('time', '', formatDateCn(item.publishTime));
    var isToday = formatDateCn(item.publishTime).indexOf('今日') === 0;
    if (isToday) t.classList.add('today');
    meta.appendChild(t);
    body.appendChild(meta);
    card.appendChild(body);
    return card;
  }

  /* ---------- 加载骨架屏：仅在真实请求期间显示 ---------- */
  function renderSkeleton() {
    var wrap = el('div', 'news-list news-skeleton');
    wrap.id = 'news-list';
    for (var i = 0; i < 5; i++) {
      var row = el('div', 'sk-row');
      row.appendChild(el('div', 'sk-thumb'));
      var lines = el('div', 'sk-lines');
      lines.appendChild(el('div', 'sk-line w80'));
      lines.appendChild(el('div', 'sk-line w60'));
      lines.appendChild(el('div', 'sk-line w40'));
      row.appendChild(lines);
      wrap.appendChild(row);
    }
    var old = document.getElementById('news-list');
    if (old) old.replaceWith(wrap);
    return wrap;
  }

  function renderNewsList() {    var wrap = el('div', 'news-list');
    wrap.id = 'news-list';
    var list = filteredList();
    if (!list.length) {
      wrap.appendChild(el('p', 'inline-empty', '暂无相关资讯'));
    } else {
      list.forEach(function (item, i) { wrap.appendChild(renderNewsItem(item, i)); });
    }
    var old = document.getElementById('news-list');
    if (old) old.replaceWith(wrap);
    return wrap;
  }

  /* ---------- 加载更多（分页追加） ---------- */
  async function loadMore() {
    if (loading || noMore || currentKeyword) return;
    var btn = document.getElementById('load-more-btn');
    if (btn) { btn.disabled = true; btn.textContent = '加载中…'; }
    loading = true;
    try {
      var res = await WHL.request('/news?page=' + (currentPage + 1) + '&size=' + PAGE_SIZE +
        (currentCategoryId ? '&categoryId=' + currentCategoryId : ''));
      var more = (res && (res.list || res.records)) || [];
      currentPage += 1;
      if (more.length) {
        data.list = data.list.concat(more);
        // 仅追加新条目，保留现有滚动位置
        var host = document.getElementById('news-list');
        if (host) {
          var base = filteredList().length - more.length;
          more.forEach(function (item, i) {
            host.appendChild(renderNewsItem(item, base + i));
          });
        }
      }
      if (!more.length || more.length < PAGE_SIZE) {
        noMore = true;
        if (btn) { btn.textContent = '没有更多了'; }
      } else if (btn) {
        btn.disabled = false; btn.textContent = '加载更多…';
      }
    } catch (e) {
      WHL.toast(e.message || '加载失败');
      if (btn) { btn.disabled = false; btn.textContent = '加载更多…'; }
    }
    loading = false;
  }

  function renderLoadMore() {
    var wrap = el('div', 'load-more-wrap');
    var btn = el('button', 'load-more', '加载更多…');
    btn.id = 'load-more-btn';
    btn.type = 'button';
    btn.addEventListener('click', loadMore);
    wrap.appendChild(btn);
    return wrap;
  }

  /* ---------- 热榜（12 条） ---------- */
  function ranked() {
    var list = data.hot.slice();
    if (rankType === 'week') list.sort(function (a, b) { return (b.likeCount || 0) - (a.likeCount || 0); });
    else if (rankType === 'month') list.sort(function (a, b) { return (b.commentCount || 0) - (a.commentCount || 0); });
    return list.slice(0, 12);
  }

  function renderRank() {
    var sec = el('section', 'side-card');
    sec.id = 'rank-sec';
    var head = el('div', 'card-head');
    head.appendChild(el('h2', '', 'IT资讯热榜'));
    var tabs = el('div', 'card-tabs');
    [['day', '日榜'], ['week', '周榜'], ['month', '月榜']].forEach(function (def) {
      var b = el('button', rankType === def[0] ? 'active' : '', def[1]);
      b.type = 'button';
      b.addEventListener('click', function () { rankType = def[0]; refreshRank(); });
      tabs.appendChild(b);
    });
    head.appendChild(tabs);
    sec.appendChild(head);

    var ol = el('ol', 'rank-list');
    ranked().forEach(function (item, index) {
      var li = el('li', 'rank-item');
      li.appendChild(el('span', 'rank-num', String(index + 1)));
      var a = el('a', 'rank-title', item.title);
      a.href = detailUrl(item.id);
      a.title = item.title;
      li.appendChild(a);
      ol.appendChild(li);
    });
    sec.appendChild(ol);
    if (!ranked().length) sec.appendChild(el('p', 'inline-empty', '暂无热榜数据'));
    return sec;
  }

  function refreshRank() {
    var old = document.getElementById('rank-sec');
    if (old) old.replaceWith(renderRank());
  }

  /* ---------- 软媒产品 ---------- */
  function renderProducts() {
    var sec = el('section', 'side-card');
    sec.id = 'products-sec';
    var head = el('div', 'card-head');
    var tabs = el('div', 'card-tabs');
    [['products', '软媒产品'], ['resources', '常用资源']].forEach(function (def) {
      var b = el('button', productType === def[0] ? 'active' : '', def[1]);
      b.type = 'button';
      b.addEventListener('click', function () { productType = def[0]; refreshProducts(); });
      tabs.appendChild(b);
    });
    head.appendChild(tabs);
    sec.appendChild(head);

    var list = el('div', 'product-list');
    PRODUCTS[productType].forEach(function (item) {
      var a = el('a', 'product-item');
      a.href = '#';
      a.addEventListener('click', function (e) { e.preventDefault(); WHL.toast(item[0] + '：课程演示入口'); });
      var i = el('i');
      i.style.background = item[2];
      i.style.color = item[3] || '#fff';
      if (item[1] === '魔方') {
        // 软媒魔方：白色立方体图形（Windows 风格）
        i.innerHTML = '<svg viewBox="0 0 24 24" fill="#fff"><path d="M3 5.5 10 4.5v7H3zM11 4.3 21 3v8.5H11zM3 12.5h7v7l-7-1zM11 12.5h10V21l-10-1.3z"/></svg>';
      } else {
        i.textContent = item[1];
      }
      a.appendChild(i);
      a.appendChild(el('span', 'pro-name', item[0]));
      var arrow = el('span', 'arrow');
      arrow.innerHTML = '<svg viewBox="0 0 24 24"><path d="M5 12h13M13 6l6 6-6 6"/></svg>';
      a.appendChild(arrow);
      list.appendChild(a);
    });
    sec.appendChild(list);
    var more = el('a', 'product-more', '软媒全部产品 >>');
    more.href = '#';
    more.addEventListener('click', function (e) { e.preventDefault(); WHL.toast('软媒全部产品：课程演示入口'); });
    sec.appendChild(more);
    return sec;
  }

  function refreshProducts() {
    var old = document.getElementById('products-sec');
    if (old) old.replaceWith(renderProducts());
  }

  /* ---------- 总渲染 ---------- */
  function render() {
    main.innerHTML = '';
    renderTicker();

    // 标题+搜索、分类Tab 为通栏；下方才是左右两栏
    main.appendChild(renderNewsHead());
    main.appendChild(renderTabs());

    var grid = el('section', 'home-grid');

    var col = el('div', 'main-col');
    col.appendChild(renderNewsList());
    col.appendChild(renderLoadMore());
    grid.appendChild(col);

    var side = el('aside', 'side-col');
    side.appendChild(renderRank());
    side.appendChild(renderProducts());
    grid.appendChild(side);

    main.appendChild(grid);
    bindSearchForm();
  }

  /* ---------- 搜索 ---------- */
  function bindSearchForm() {
    var form = document.getElementById('search-form');
    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var kw = document.getElementById('search-input').value.trim();
        if (kw) location.href = searchUrl(kw);
      });
    }
  }

  /* ---------- 顶栏滚动收缩 + 返回顶部显隐 ---------- */
  function onScroll() {
    if (topbar) {
      if (window.scrollY > 30) topbar.classList.add('compact');
      else topbar.classList.remove('compact');
    }
    // 「顶部」按钮：滚动超过 300px 才显示
    var backTop = document.getElementById('back-top');
    if (backTop) {
      if (window.scrollY > 300) backTop.classList.add('show');
      else backTop.classList.remove('show');
    }
  }

  function bindBackTop() {
    var btn = document.getElementById('back-top');
    if (btn) btn.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
  }

  /* ---------- 用户态 ---------- */
  function renderUser() {
    var u = WHL.currentUser();
    var nameEl = document.getElementById('user-name');
    var avatarEl = document.getElementById('user-avatar');
    var entry = document.getElementById('user-entry');
    if (u) {
      var name = u.nickname || u.username || '用户';
      if (nameEl) nameEl.textContent = name + ' ▾';
      if (avatarEl) avatarEl.textContent = WHL.avatar(name);
      if (entry) entry.href = 'profile.html';
    }
  }

  /* ---------- 错误态 ---------- */
  function showError(msg) {
    main.innerHTML = '';
    var wrap = el('div', 'page-state');
    wrap.appendChild(el('p', '', msg));
    var btn = el('button', '', '重新加载');
    btn.type = 'button';
    btn.addEventListener('click', load);
    wrap.appendChild(btn);
    main.appendChild(wrap);
  }

  /* ---------- 加载数据 ---------- */
  async function load() {
    state.textContent = '正在读取科技资讯…';
    try {
      var results = await Promise.all([
        WHL.request('/news?page=1&size=' + PAGE_SIZE),
        WHL.request('/news/hot?limit=12'),
        WHL.request('/banner/list'),
        WHL.request('/categories')
      ]);
      data.list = results[0].list || results[0].records || [];
      data.hot = results[1] || [];
      data.banners = results[2] || [];
      data.categories = results[3] || [];
      currentPage = 1;
      noMore = data.list.length < PAGE_SIZE;
      render();
      applyDebugScroll();
      // 自测用：?debug_skeleton=1 时保留骨架屏，便于截图（对普通访客无影响）
      if (/[?&]debug_skeleton=1/.test(location.search)) {
        renderSkeleton();
      }
    } catch (err) {
      showError(err.message || '加载失败');
    }
  }

  renderUser();
  bindBackTop();
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  load();

  // 自测用：URL 带 ?debug_scroll=700 或 ?debug_scroll=max 时，渲染后自动滚动（验证吸顶/收缩，对普通访客无影响）
  function applyDebugScroll() {
    var m = /[?&]debug_scroll=(\d+|max)/.exec(location.search);
    if (!m) return;
    setTimeout(function () {
      var y = m[1] === 'max' ? document.documentElement.scrollHeight : Number(m[1]);
      window.scrollTo(0, y);
    }, 150);
  }
})();
