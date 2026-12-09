/*
 * IT之家 原生前端 —— 登录弹窗 / 收藏提示
 * 姓名：Wanghl（王慧琳）  学号：0731  日期：2026-12-08
 */
(function () {
  'use strict';

  var WHL = window.WHL;
  if (!WHL || document.getElementById('login-mask')) return;

  var tpl = `
  <div class="login-mask" id="login-mask" hidden>
    <div class="login-modal" role="dialog" aria-modal="true" aria-label="登录 IT之家">
      <button type="button" class="login-close" id="login-close" aria-label="关闭">×</button>

      <div class="login-left">
        <div class="login-tabs">
          <button type="button" class="login-tab active" data-tab="phone">手机登录</button>
          <button type="button" class="login-tab" data-tab="password">密码登录</button>
        </div>

        <form class="login-form" id="login-phone-form">
          <div class="login-field login-phone-field">
            <select id="login-area" aria-label="国家区号">
              <option>+86</option>
            </select>
            <input id="login-phone" type="tel" maxlength="11" placeholder="手机号" autocomplete="tel">
          </div>
          <div class="login-field login-code-field">
            <input id="login-code" type="text" maxlength="6" placeholder="短信验证码" autocomplete="one-time-code">
            <button type="button" id="login-send-code">获取验证码</button>
          </div>
          <label class="login-agree">
            <input type="checkbox" id="login-agree-phone">
            <span>我已阅读并同意 <a href="#">《用户协议》</a> 和 <a href="#">《隐私政策》</a></span>
          </label>
          <p class="login-demo">短信登录为演示功能，请切换「密码登录」（admin / 123456）</p>
          <button type="submit" class="login-submit">登录/注册</button>
        </form>

        <form class="login-form" id="login-password-form" hidden>
          <div class="login-field">
            <input id="login-username" type="text" placeholder="昵称 / 用户名" autocomplete="username">
          </div>
          <div class="login-field">
            <input id="login-password" type="password" placeholder="密码" autocomplete="current-password">
          </div>
          <label class="login-agree">
            <input type="checkbox" id="login-agree-password">
            <span>我已阅读并同意 <a href="#">《用户协议》</a> 和 <a href="#">《隐私政策》</a></span>
          </label>
          <button type="submit" class="login-submit">登录</button>
          <p class="login-demo">还没有账号？<a href="register.html" class="login-register">立即注册</a></p>
          <p class="login-demo">演示账号：admin / 123456（管理员）　user11 / 123456（普通用户）</p>
        </form>

        <div class="login-social">
          <button type="button" class="social-item" data-social="微信"><span class="social-icon wechat">微</span>微信登录</button>
          <button type="button" class="social-item" data-social="QQ"><span class="social-icon qq">Q</span>QQ登录</button>
          <button type="button" class="social-item" data-social="微博"><span class="social-icon weibo">博</span>微博登录</button>
        </div>
      </div>

      <div class="login-right">
        <h3>微信扫码登录</h3>
        <div class="login-qr">
          <img src="images/ithome-login-qr.png" alt="微信扫码登录">
        </div>
        <p>微信扫一扫，关注公众号<br>即可登录/注册</p>
        <a href="#" class="login-switch">切换IT之家App扫码 &gt;</a>
        <p class="login-app-link">「下载IT之家App，赚金币兑好礼」</p>
      </div>
    </div>
  </div>

  <div class="browser-dialog" id="bookmark-dialog" hidden>
    <div class="browser-dialog-title">www.ithome.com 显示</div>
    <p class="browser-dialog-text">请按下Ctrl+D将IT之家添加到收藏夹</p>
    <div class="browser-dialog-actions">
      <button type="button" id="bookmark-ok">确定</button>
    </div>
  </div>`;

  document.body.insertAdjacentHTML('beforeend', tpl);

  var loginItem = document.querySelector('.login-item');
  var loginDrop = loginItem ? loginItem.querySelector('.dropdown-login') : null;
  var loginDropHtml = loginDrop ? loginDrop.innerHTML : '';

  var mask = document.getElementById('login-mask');
  var dialog = document.getElementById('bookmark-dialog');
  var phoneForm = document.getElementById('login-phone-form');
  var passwordForm = document.getElementById('login-password-form');
  var tabs = Array.prototype.slice.call(mask.querySelectorAll('.login-tab'));

  function toast(msg) { WHL.toast(msg); }

  // 管理员顶栏入口：仅管理员登录后显示「后台管理」
  function syncAdminEntry(user) {
    var nav = document.querySelector('.user-nav');
    if (!nav) return;
    var link = nav.querySelector('.admin-entry');
    if (user && user.role === 'ADMIN') {
      if (!link) {
        link = document.createElement('a');
        link.className = 'admin-entry';
        link.href = 'admin.html';
        link.textContent = '后台管理';
        var login = nav.querySelector('.login-item');
        if (login) nav.insertBefore(link, login);
        else nav.appendChild(link);
      }
      link.hidden = false;
    } else if (link) {
      link.hidden = true;
    }
  }

  // 登录后把顶栏下拉切换为「退出登录」，避免仍显示登录前的推广面板
  function renderLoginDropdown(user) {
    if (!loginItem) loginItem = document.querySelector('.login-item');
    if (!loginItem) return;
    var drop = loginItem.querySelector('.dropdown-login');
    if (user) {
      if (!drop) {
        drop = document.createElement('div');
        drop.className = 'dropdown dropdown-login';
        loginItem.appendChild(drop);
      }
      drop.classList.add('dropdown-login-user');
      drop.innerHTML = '<button type="button" class="user-logout-btn">退出登录</button>';
      var btn = drop.querySelector('.user-logout-btn');
      if (btn) {
        btn.addEventListener('click', function () {
          WHL.logout();
          location.href = 'index.html';
        });
      }
    } else if (drop && drop.classList.contains('dropdown-login-user')) {
      drop.classList.remove('dropdown-login-user');
      drop.innerHTML = loginDropHtml;
    }
  }

  function refreshUser() {
    var user = WHL.currentUser();
    syncAdminEntry(user);
    renderLoginDropdown(user);
    var zhm = document.getElementById('zhm-login');
    if (zhm) zhm.textContent = user ? (user.nickname || user.username || '我的') : '登录';
    var nameEl = document.getElementById('user-name');
    if (!nameEl) return;
    nameEl.textContent = user
      ? ((user.nickname || user.username || '用户') + ' ▾')
      : '登录';
  }

  function switchTab(name) {
    tabs.forEach(function (tab) {
      tab.classList.toggle('active', tab.getAttribute('data-tab') === name);
    });
    phoneForm.hidden = name !== 'phone';
    passwordForm.hidden = name !== 'password';
  }

  function openLogin() {
    hideBookmark();
    mask.hidden = false;
    document.body.classList.add('login-open');
    document.body.style.overflow = 'hidden';
    switchTab('password');
  }

  function closeLogin() {
    mask.hidden = true;
    document.body.classList.remove('login-open');
    document.body.style.overflow = '';
  }

  function showBookmark() {
    dialog.hidden = false;
    document.body.classList.add('bookmark-open');
    positionBookmark();
  }

  function hideBookmark() {
    dialog.hidden = true;
    document.body.classList.remove('bookmark-open');
  }

  /* 弹窗下边缘：与顶栏下方“第二行字”的上沿齐平（频道栏第二行 / 快讯条） */
  function secondLineTop(fallback) {
    var rows = document.querySelectorAll('.category-bar .cat-row');
    if (rows.length > 1) {
      var row = rows[1];
      var rowRect = row.getBoundingClientRect();
      var text = row.querySelector('a');
      var textRect = text ? text.getBoundingClientRect() : rowRect;
      return (textRect.top > rowRect.top && textRect.top < rowRect.bottom) ? textRect.top : rowRect.top;
    }

    var ticker = document.querySelector('.ticker');
    if (ticker) {
      var links = ticker.querySelectorAll('a');
      if (links.length > 1) {
        var first = links[0].getBoundingClientRect();
        var second = links[1].getBoundingClientRect();
        if (second.top > first.bottom - 4) return second.top;
      }
      return ticker.getBoundingClientRect().bottom;
    }
    return fallback;
  }

  function positionBookmark() {
    var wm = document.querySelector('a[href^="zuihuimai.html"]');
    var tg = document.querySelector('a[href^="tougao.html"]');
    var topbar = document.querySelector('.topbar');
    if (!wm || !tg || !topbar) {
      dialog.style.transform = 'translateX(-50%)';
      dialog.style.left = '50%';
      dialog.style.top = '96px';
      dialog.style.width = '520px';
      dialog.style.height = '140px';
      return;
    }
    var a = wm.getBoundingClientRect();
    var b = tg.getBoundingClientRect();
    var t = topbar.getBoundingClientRect();
    var bottom = secondLineTop(t.top + 168);
    var height = bottom - t.top;
    if (!(height > 100 && height < 320)) height = 140;

    var left = a.right + 6;
    var width = b.left - a.right - 12;
    if (width < 320) {
      width = 320;
      left = (a.right + b.left - width) / 2;
    }

    dialog.style.transform = 'none';
    dialog.style.left = Math.max(8, left) + 'px';
    dialog.style.top = Math.max(0, t.top) + 'px';
    dialog.style.width = width + 'px';
    dialog.style.height = Math.max(120, height) + 'px';
  }

  window.addEventListener('resize', function () {
    if (!dialog.hidden) positionBookmark();
  });

  /* 登录入口：顶栏登录、下拉“立即登录”、最会买页登录 */
  document.addEventListener('click', function (e) {
    var login = e.target.closest ? e.target.closest('#user-entry, #zhm-login, a[href="login.html"]') : null;
    if (login) {
      e.preventDefault();
      // 已登录时点击昵称进入个人中心，不再弹出登录框
      if (WHL.currentUser()) {
        if (!/profile\.html$/.test(location.pathname)) location.href = 'profile.html';
        return;
      }
      openLogin();
      return;
    }
    var bookmark = e.target.closest ? e.target.closest('.js-bookmark') : null;
    if (bookmark) {
      e.preventDefault();
      showBookmark();
    }
  });

  document.getElementById('login-close').addEventListener('click', closeLogin);
  mask.addEventListener('click', function (e) {
    if (e.target === mask) closeLogin();
  });

  tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      switchTab(tab.getAttribute('data-tab'));
    });
  });

  document.getElementById('bookmark-ok').addEventListener('click', hideBookmark);

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      hideBookmark();
      closeLogin();
    }
  });

  /* 短信验证码：演示倒计时 */
  var sendBtn = document.getElementById('login-send-code');
  var countdown = null;
  sendBtn.addEventListener('click', function () {
    var phone = document.getElementById('login-phone').value.trim();
    if (!/^1\d{10}$/.test(phone)) {
      toast('请输入正确的 11 位手机号');
      return;
    }
    toast('验证码已发送（演示环境）');
    var left = 60;
    sendBtn.disabled = true;
    sendBtn.textContent = left + 's';
    clearInterval(countdown);
    countdown = setInterval(function () {
      left -= 1;
      if (left <= 0) {
        clearInterval(countdown);
        sendBtn.disabled = false;
        sendBtn.textContent = '获取验证码';
      } else {
        sendBtn.textContent = left + 's';
      }
    }, 1000);
  });

  phoneForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var phone = document.getElementById('login-phone').value.trim();
    var code = document.getElementById('login-code').value.trim();
    var agree = document.getElementById('login-agree-phone').checked;
    if (!/^1\d{10}$/.test(phone)) { toast('请输入正确的 11 位手机号'); return; }
    if (!/^\d{6}$/.test(code)) { toast('请输入 6 位短信验证码'); return; }
    if (!agree) { toast('请先阅读并同意用户协议和隐私政策'); return; }
    toast('短信登录为演示功能，请使用密码登录（admin / 123456）');
    switchTab('password');
    document.getElementById('login-username').focus();
  });

  passwordForm.addEventListener('submit', async function (e) {
    e.preventDefault();
    var username = document.getElementById('login-username').value.trim();
    var password = document.getElementById('login-password').value;
    var agree = document.getElementById('login-agree-password').checked;
    if (!username) { toast('请输入用户名'); return; }
    if (!password) { toast('请输入密码'); return; }
    if (!agree) { toast('请先阅读并同意用户协议和隐私政策'); return; }

    var btn = passwordForm.querySelector('.login-submit');
    var oldText = btn.textContent;
    btn.disabled = true;
    btn.textContent = '登录中...';
    try {
      var data = await WHL.request('/user/login', {
        method: 'POST',
        body: { username: username, password: password }
      });
      localStorage.setItem('whl_token', data.token);
      localStorage.setItem('whl_user', JSON.stringify(data.user));
      refreshUser();
      closeLogin();
      var name = (data.user && (data.user.nickname || data.user.username)) || username;
      toast('登录成功，欢迎 ' + name);
    } catch (err) {
      toast(err.message || '登录失败');
    } finally {
      btn.disabled = false;
      btn.textContent = oldText;
    }
  });

  mask.querySelectorAll('.social-item').forEach(function (btn) {
    btn.addEventListener('click', function () {
      toast(btn.getAttribute('data-social') + '登录为演示功能，请使用密码登录');
    });
  });

  mask.querySelectorAll('.login-agree a, .login-switch').forEach(function (link) {
    link.addEventListener('click', function (e) {
      e.preventDefault();
      toast('该页面为课程演示占位');
    });
  });

  refreshUser();
  window.addEventListener('load', refreshUser);

  // 供其他页面脚本调用（如详情页未登录时唤起登录框）
  window.WHL_AUTH = { openLogin: openLogin, closeLogin: closeLogin, refreshUser: refreshUser };
})();
