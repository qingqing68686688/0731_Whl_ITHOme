/*
 * IT之家 原生前端 —— IT圈 / 最会买 页面交互（无框架、无 CDN）
 * 姓名：Wanghl（王慧琳）  学号：0731  日期：2026-12-08
 */
(function () {
  var WHL = window.WHL;
  var $ = function (id) { return document.getElementById(id); };

  function toast(msg) {
    if (WHL && WHL.toast) WHL.toast(msg);
  }

  /* 登录态与登录弹窗由 wanghl-auth.js 统一处理 */

  /* ---------- 顶栏收缩 + 返回顶部 ---------- */
  var topbar = $('topbar');
  var backTop = $('back-top');

  function onScroll() {
    if (topbar) topbar.classList.toggle('compact', window.scrollY > 30);
    if (backTop) backTop.classList.toggle('show', window.scrollY > 300);
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  if (backTop) {
    backTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  /* ---------- IT圈 ---------- */
  var circleDownload = $('circle-download');
  if (circleDownload) {
    circleDownload.addEventListener('click', function (e) {
      e.preventDefault();
      toast('课程演示：请使用手机扫描上方二维码下载 IT之家 App');
    });
  }

  /* ---------- 最会买：下载入口 ---------- */
  document.querySelectorAll('.zhm-btn').forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      toast('课程演示：请在应用商店搜索「最会买」下载 ' + (btn.dataset.store || '') + ' 版');
    });
  });

  var zhmDownload = $('zhm-download');
  if (zhmDownload) {
    zhmDownload.addEventListener('click', function (e) {
      e.preventDefault();
      toast('课程演示：请使用手机扫描二维码下载最会买 App');
    });
  }

  var zhmMore = $('zhm-more');
  if (zhmMore) {
    zhmMore.addEventListener('click', function (e) {
      e.preventDefault();
      toast('课程演示：软媒全部产品入口');
    });
  }

  /* ---------- 最会买：极速转链 ---------- */
  var input = $('zhm-input');
  var convert = $('zhm-convert');
  var paste = $('zhm-paste');
  var result = $('zhm-result');

  function syncConvert() {
    if (convert && input) convert.disabled = !input.value.trim();
  }

  if (input) {
    input.addEventListener('input', syncConvert);
    syncConvert();
  }

  if (paste && input) {
    paste.addEventListener('click', function () {
      if (!navigator.clipboard || !navigator.clipboard.readText) {
        toast('当前浏览器不支持读取剪贴板，请手动粘贴');
        input.focus();
        return;
      }
      navigator.clipboard.readText().then(function (text) {
        if (!text) {
          toast('剪贴板为空');
          return;
        }
        input.value = text;
        syncConvert();
        toast('已从剪贴板粘贴');
      }).catch(function () {
        toast('浏览器未授权读取剪贴板，请手动粘贴');
        input.focus();
      });
    });
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    }
    var tmp = document.createElement('textarea');
    tmp.value = text;
    tmp.style.position = 'fixed';
    tmp.style.opacity = '0';
    document.body.appendChild(tmp);
    tmp.select();
    try { document.execCommand('copy'); } catch (e) { /* ignore */ }
    document.body.removeChild(tmp);
    return Promise.resolve();
  }

  if (convert && input && result) {
    convert.addEventListener('click', function () {
      var value = input.value.trim();
      if (!value) {
        toast('请先粘贴商品链接或口令');
        input.focus();
        return;
      }

      var link = 'https://u.zuihuimai.com/rebate?url=' + encodeURIComponent(value);

      result.hidden = false;
      result.innerHTML = '';

      var title = document.createElement('b');
      title.textContent = '转链成功（演示数据）';
      result.appendChild(title);

      var linkEl = document.createElement('p');
      linkEl.className = 'zhm-link';
      linkEl.textContent = link;
      result.appendChild(linkEl);

      var meta = document.createElement('span');
      meta.className = 'zhm-rebate';
      meta.textContent = '预计返利 ¥12.80，下单后可提现';
      result.appendChild(meta);

      var copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'zhm-copy';
      copyBtn.textContent = '复制返利链接';
      copyBtn.addEventListener('click', function () {
        copyText(link).then(function () {
          toast('返利链接已复制');
        }).catch(function () {
          toast('复制失败，请手动选择链接');
        });
      });
      result.appendChild(copyBtn);

      toast('已生成返利链接（演示）');
    });
  }
})();
