/* 姓名：Wanghl（王慧琳）  学号：0731  日期：2026-12-07 */
/* 顶栏「设置」下拉：日夜间模式 + 主题色（拨动开关），localStorage 记忆 */
(function () {
  var KEY_MODE = 'wanghl-mode';
  var KEY_THEME = 'wanghl-theme';

  function readMode() { return localStorage.getItem(KEY_MODE) || 'auto'; }
  function readTheme() { return localStorage.getItem(KEY_THEME) || 'black'; }

  function apply() {
    var body = document.body;
    var mode = readMode();
    var theme = readTheme();
    var light = mode === 'light' ||
      (mode === 'auto' && window.matchMedia('(prefers-color-scheme: light)').matches);
    body.classList.toggle('theme-light', light);
    body.classList.toggle('theme-red', theme === 'red');
    syncUI();
  }

  function syncUI() {
    var mode = readMode();
    var theme = readTheme();

    var segs = document.querySelectorAll('.seg[data-key="mode"]');
    for (var i = 0; i < segs.length; i++) {
      var items = segs[i].querySelectorAll('span');
      for (var j = 0; j < items.length; j++) {
        items[j].classList.toggle('on', items[j].getAttribute('data-val') === mode);
      }
    }

    var sw = document.querySelector('.switch[data-key="theme"]');
    if (sw) {
      sw.setAttribute('data-val', theme);
      sw.setAttribute('aria-checked', theme === 'red' ? 'true' : 'false');
      var knob = sw.querySelector('.knob');
      if (knob) knob.textContent = theme === 'red' ? '红色' : '黑色';
    }
  }

  function init() {
    var segs = document.querySelectorAll('.seg[data-key="mode"]');
    for (var i = 0; i < segs.length; i++) {
      (function (seg) {
        seg.addEventListener('click', function (e) {
          var item = e.target.closest ? e.target.closest('span') : null;
          if (!item || !seg.contains(item)) return;
          var val = item.getAttribute('data-val');
          if (!val) return;
          localStorage.setItem(KEY_MODE, val);
          apply();
        });
      })(segs[i]);
    }

    var sw = document.querySelector('.switch[data-key="theme"]');
    if (sw) {
      sw.addEventListener('click', function () {
        localStorage.setItem(KEY_THEME, readTheme() === 'red' ? 'black' : 'red');
        apply();
      });
    }

    var mq = window.matchMedia('(prefers-color-scheme: light)');
    if (mq.addEventListener) mq.addEventListener('change', apply);
    apply();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
