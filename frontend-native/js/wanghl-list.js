/*
 * IT之家 栏目的列表页（首页“查看更多”落地页）—— 原生 JS
 * 姓名：Wanghl（王慧琳）  学号：0731  日期：2026-12-08
 * 对接：/categories /news /news/search
 */
(function () {
  var WHL = window.WHL;
  var PAGE_SIZE = 12;

  var params = new URLSearchParams(location.search);
  var categoryName = (params.get('category') || '').trim();
  var keyword = (params.get('kw') || '').trim();

  var state = {
    mode: 'all',        // all | category | search
    categoryId: null,
    keyword: null,
    page: 1,
    total: 0,
    loading: false,
    noMore: false
  };

  var box = document.getElementById('list-box');
  var titleEl = document.getElementById('list-title');
  var countEl = document.getElementById('list-count');
  var moreBtn = document.getElementById('load-more');
  var doneEl = document.getElementById('list-done');
  var rankList = document.getElementById('rank-list');
  var rankTabs = document.getElementById('rank-tabs');

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function fmtCn(ts) {
    if (!ts) return '';
    var s = String(ts);
    var d = new Date(s.indexOf('T') >= 0 ? s : s.replace(/-/g, '/'));
    if (isNaN(d.getTime())) return s;
    return (d.getMonth() + 1) + '月' + String(d.getDate()).padStart(2, '0') + '日';
  }

  function itemHtml(a) {
    var id = a.id;
    var cat = a.categoryName || '';
    var tags = cat ? cat : '资讯';
    var tagLink = cat ? 'list.html?category=' + encodeURIComponent(cat) : 'list.html';
    return '<article class="list-item">' +
      '<a class="cover" href="detail.html?id=' + id + '"><img src="' + esc(WHL.img(a.coverImage)) + '" alt=""></a>' +
      '<div class="body">' +
        '<h2><a href="detail.html?id=' + id + '">' + esc(a.title) + '</a></h2>' +
        '<p class="summary">' + esc(a.summary || '') + '</p>' +
        '<div class="list-meta">' +
          '<span class="tags">Tags：<a href="' + tagLink + '">' + esc(tags) + '</a>' +
            (a.author ? ', <a href="list.html?kw=' + encodeURIComponent(a.author) + '">' + esc(a.author) + '</a>' : '') +
          '</span>' +
          '<time>' + esc(fmtCn(a.publishTime)) + '</time>' +
        '</div>' +
      '</div>' +
    '</article>';
  }

  function render(items, append) {
    if (!append) box.innerHTML = '';
    if (!items.length && !append) {
      box.innerHTML = '<p class="list-done">暂无相关资讯</p>';
      return;
    }
    var html = items.map(itemHtml).join('');
    if (append) box.insertAdjacentHTML('beforeend', html);
    else box.innerHTML = html;
  }

  function updateFoot() {
    moreBtn.hidden = state.noMore;
    doneEl.hidden = !state.noMore;
    countEl.textContent = state.total ? '共 ' + state.total + ' 条' : '';
  }

  async function fetchPage(page) {
    var url;
    if (state.mode === 'search') {
      url = '/news/search?kw=' + encodeURIComponent(state.keyword);
    } else {
      url = '/news?page=' + page + '&size=' + PAGE_SIZE +
        (state.mode === 'category' ? '&categoryId=' + state.categoryId : '');
    }
    var res = await WHL.request(url);
    var list = (res && (res.list || res.records)) || (Array.isArray(res) ? res : []);
    if (res && typeof res.total === 'number') state.total = res.total;
    else if (!page || page === 1) state.total = list.length;
    return list;
  }

  async function loadFirst() {
    try {
      var list = await fetchPage(1);
      state.page = 1;
      state.noMore = state.mode === 'search' ? true : list.length < PAGE_SIZE;
      if (state.mode === 'category' && state.total < list.length) state.total = list.length;
      render(list, false);
    } catch (e) {
      box.innerHTML = '<p class="list-done">' + esc(e.message || '加载失败') + '</p>';
      state.noMore = true;
    }
    updateFoot();
  }

  async function loadMore() {
    if (state.loading || state.noMore || state.mode === 'search') return;
    state.loading = true;
    moreBtn.disabled = true;
    moreBtn.textContent = '加载中…';
    try {
      var list = await fetchPage(state.page + 1);
      state.page += 1;
      state.noMore = list.length < PAGE_SIZE;
      render(list, true);
    } catch (e) {
      WHL.toast(e.message || '加载失败');
    }
    state.loading = false;
    moreBtn.disabled = false;
    moreBtn.textContent = '加载更多…';
    updateFoot();
  }

  /* ---------- 右栏榜单 ---------- */
  var rankData = [];
  var rankType = 'day';

  function sortRank(type) {
    var arr = rankData.slice();
    arr.sort(function (a, b) {
      if (type === 'week') return (b.likeCount || 0) - (a.likeCount || 0);
      if (type === 'month') return (b.commentCount || 0) - (a.commentCount || 0);
      return (b.viewCount || 0) - (a.viewCount || 0);
    });
    return arr.slice(0, 12);
  }

  function renderRank() {
    var arr = sortRank(rankType);
    rankList.innerHTML = arr.map(function (a, i) {
      return '<li><i class="num' + (i < 3 ? ' top' : '') + '">' + (i + 1) + '</i>' +
        '<a href="detail.html?id=' + a.id + '" title="' + esc(a.title) + '">' + esc(a.title) + '</a></li>';
    }).join('');
  }

  if (rankTabs) {
    rankTabs.addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-rank]');
      if (!btn) return;
      rankType = btn.dataset.rank;
      Array.prototype.forEach.call(rankTabs.children, function (b) {
        b.classList.toggle('active', b === btn);
      });
      renderRank();
    });
  }

  async function loadRank() {
    try {
      var res = await WHL.request('/news?page=1&size=15');
      rankData = (res && (res.list || res.records)) || [];
      renderRank();
    } catch (e) { /* 榜单失败不影响列表 */ }
  }

  /* ---------- 初始化 ---------- */
  async function init() {
    var cats = [];
    try { cats = await WHL.request('/categories') || []; } catch (e) { cats = []; }

    if (categoryName) {
      var cat = cats.find(function (c) { return c.name === categoryName; });
      if (cat) {
        state.mode = 'category';
        state.categoryId = cat.id;
      } else {
        state.mode = 'search';
        state.keyword = categoryName;
      }
      titleEl.textContent = categoryName;
      document.title = categoryName + ' - IT之家';
    } else if (keyword) {
      state.mode = 'search';
      state.keyword = keyword;
      titleEl.textContent = '搜索：' + keyword;
      document.title = '搜索 ' + keyword + ' - IT之家';
    } else {
      state.mode = 'all';
      titleEl.textContent = 'IT资讯最新';
      document.title = 'IT资讯 - IT之家';
    }

    await loadFirst();
    loadRank();
  }

  moreBtn.addEventListener('click', loadMore);

  var searchForm = document.getElementById('search-form');
  if (searchForm) {
    searchForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = document.getElementById('search-input').value.trim();
      if (v) location.href = 'list.html?kw=' + encodeURIComponent(v);
    });
  }

  /* 顶栏滚动收缩 + 返回顶部 */
  var topbar = document.getElementById('topbar');
  var backTop = document.getElementById('back-top');
  window.addEventListener('scroll', function () {
    if (topbar) topbar.classList.toggle('compact', window.scrollY > 60);
  }, { passive: true });
  if (backTop) {
    backTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  init();
})();
