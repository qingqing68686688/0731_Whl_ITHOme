/*
 * IT之家 原生前端 —— 投稿页交互
 * 姓名：Wanghl（王慧琳）  学号：0731  日期：2026-12-08
 */
(function () {
  'use strict';

  function toast(msg) {
    if (window.WHL && WHL.toast) WHL.toast(msg);
    else window.alert(msg);
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        toast('群号已复制：' + text);
      }, function () {
        fallbackCopy(text);
      });
    } else {
      fallbackCopy(text);
    }
  }

  function fallbackCopy(text) {
    var input = document.createElement('textarea');
    input.value = text;
    input.style.position = 'fixed';
    input.style.opacity = '0';
    document.body.appendChild(input);
    input.select();
    try { document.execCommand('copy'); } catch (e) { /* ignore */ }
    document.body.removeChild(input);
    toast('群号已复制：' + text);
  }

  var qq = document.getElementById('tg-qq');
  if (qq) {
    qq.addEventListener('click', function () {
      copyText('429540192');
    });
  }

  Array.prototype.forEach.call(document.querySelectorAll('.js-tg-tip'), function (link) {
    link.addEventListener('click', function (e) {
      e.preventDefault();
      toast('该页面为课程演示占位');
    });
  });

  /* 左栏左边缘与页头红色分隔线垂直对齐 */
  var mainEl = document.querySelector('.tg-main');
  var dividerEl = document.querySelector('.tg-divider');

  function alignMainToDivider() {
    if (!mainEl || !dividerEl) return;
    if (window.innerWidth <= 1260) {
      mainEl.style.paddingLeft = '';
      return;
    }
    var left = dividerEl.getBoundingClientRect().left;
    mainEl.style.paddingLeft = Math.max(0, left) + 'px';
  }

  alignMainToDivider();
  window.addEventListener('load', alignMainToDivider);
  window.addEventListener('resize', alignMainToDivider);
})();
