/*
 * IT之家「我的收藏」页 —— 原生 JS（无框架、无 CDN）
 * 姓名：Wanghl（王慧琳）  学号：0731  日期：2026-12-08
 * 对接接口：/favorites /favorites/{newsId}/toggle
 */
(function () {
  'use strict';

  var WHL = window.WHL;
  if (!WHL) return;

  var box = document.getElementById('fav-box');
  var countEl = document.getElementById('fav-count');
  if (!box) return;

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function imageOf(path) {
    return esc(WHL.img(path));
  }

  // 原站时间格式：2026/12/07 15:19
  function fmtTime(ts) {
    if (!ts) return '';
    var d = new Date(String(ts).replace(/-/g, '/').replace('T', ' '));
    if (isNaN(d.getTime())) return String(ts);
    var p = function (n) { return String(n).padStart(2, '0'); };
    return d.getFullYear() + '/' + p(d.getMonth() + 1) + '/' + p(d.getDate()) + ' ' +
      p(d.getHours()) + ':' + p(d.getMinutes());
  }

  function itemHtml(n) {
    var cat = n.categoryName ? '<a href="list.html?category=' + encodeURIComponent(n.categoryName) + '">' + esc(n.categoryName) + '</a>' : '';
    var summary = n.summary ? '<p class="summary">' + esc(n.summary) + '</p>' : '';
    return '<article class="list-item">' +
      '<a class="cover" href="detail.html?id=' + n.id + '">' +
      '<img src="' + imageOf(n.coverImage) + '" alt="' + esc(n.title) + '"></a>' +
      '<div class="body">' +
      '<h2><a href="detail.html?id=' + n.id + '">' + esc(n.title) + '</a></h2>' +
      summary +
      '<div class="list-meta"><span class="tags">' + cat +
      (cat ? ' · ' : '') + fmtTime(n.publishTime) + '</span>' +
      '<button type="button" class="fav-remove" data-news="' + n.id + '">取消收藏</button></div>' +
      '</div></article>';
  }

  function renderLogin() {
    countEl.textContent = '';
    box.innerHTML = '<div class="fav-empty"><p>登录后即可查看你收藏的文章</p>' +
      '<button type="button" id="fav-login">立即登录</button></div>';
    var btn = document.getElementById('fav-login');
    if (btn) {
      btn.addEventListener('click', function () {
        if (window.WHL_AUTH && window.WHL_AUTH.openLogin) window.WHL_AUTH.openLogin();
        else location.href = 'login.html';
      });
    }
  }

  function renderList(list) {
    if (!list || !list.length) {
      countEl.textContent = '共 0 条';
      box.innerHTML = '<div class="fav-empty"><p>还没有收藏任何文章</p>' +
        '<a class="fav-more" href="index.html">去首页看看</a></div>';
      return;
    }
    countEl.textContent = '共 ' + list.length + ' 条';
    box.innerHTML = list.map(itemHtml).join('');
  }

  async function load() {
    if (!WHL.isLoggedIn()) { renderLogin(); return; }
    try {
      var list = await WHL.request('/favorites');
      renderList(list || []);
    } catch (e) {
      box.innerHTML = '<p class="fav-empty">收藏列表加载失败，请稍后重试</p>';
    }
  }

  box.addEventListener('click', async function (e) {
    var btn = e.target.closest ? e.target.closest('.fav-remove') : null;
    if (!btn) return;
    btn.disabled = true;
    try {
      await WHL.request('/favorites/' + btn.getAttribute('data-news') + '/toggle', {
        method: 'POST',
        body: {}
      });
      WHL.toast('已取消收藏');
      await load();
    } catch (err) {
      btn.disabled = false;
      WHL.toast(err.message || '操作失败');
    }
  });

  load();
})();
