/*
 * IT之家 原生前端 —— 公共工具（无框架、无 CDN）
 * 姓名：Wanghl（王慧琳）  学号：0731  日期：2026-12-04
 */
window.WHL = (function () {
  // 后端接口根地址（Spring Boot 已开启 CORS）
  var API = 'http://localhost:8080/api';
  var LOGIN_URL = 'login.html';

  function getToken() { return localStorage.getItem('whl_token') || ''; }
  function currentUser() { return JSON.parse(localStorage.getItem('whl_user') || 'null'); }

  function pad(n) { return String(n).padStart(2, '0'); }

  // 短日期：MM-DD
  function formatTime(ts) {
    if (!ts) return '';
    var d = new Date(ts);
    if (isNaN(d.getTime())) return String(ts);
    return pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  // 智能时间：今日 HH:MM，否则 MM-DD HH:MM
  function formatTimeSmart(ts) {
    if (!ts) return '';
    var d = new Date(ts);
    if (isNaN(d.getTime())) return String(ts);
    var now = new Date();
    var sameDay = d.getFullYear() === now.getFullYear() &&
      d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
    if (sameDay) return '今日 ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
    return pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }

  // 完整时间：YYYY-MM-DD HH:MM
  function fullTime(ts) {
    if (!ts) return '';
    var d = new Date(ts);
    if (isNaN(d.getTime())) return String(ts);
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) +
      ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }

  // 统一处理登录态错误：401 清理登录态并跳登录页，403 提示无权限
  function handleAuthError(code, message) {
    if (code === 401) {
      logout();
      var page = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
      if (page !== 'login.html' && page !== 'register.html') location.href = LOGIN_URL;
    } else if (code === 403) {
      toast(message || '无权限访问该功能');
    }
  }

  // 统一请求：成功码 0，未登录 401 自动跳登录页
  async function request(path, options) {
    options = options || {};
    var opts = { method: options.method || 'GET', headers: {} };
    if (options.body) {
      opts.headers['Content-Type'] = 'application/json';
      opts.body = JSON.stringify(options.body);
    }
    var tk = getToken();
    if (tk) opts.headers['Authorization'] = 'Bearer ' + tk;

    var res;
    try {
      res = await fetch(API + path, opts);
    } catch (e) {
      throw new Error('无法连接后端，请确认 Spring Boot 已在 8080 端口启动');
    }

    var data = null;
    try { data = await res.json(); } catch (e) { /* 空响应 */ }

    if (!res.ok) throw new Error((data && data.message) || ('HTTP ' + res.status));

    if (data && typeof data.code === 'number' && data.code !== 0) {
      handleAuthError(data.code, data.message);
      throw new Error(data.message || '请求失败');
    }
    return data ? (data.data !== undefined ? data.data : data) : data;
  }

  // 文件上传：后端限制 jpg/jpeg/png/gif/webp、≤2MB，统一处理 401/403
  async function upload(file) {
    if (!file) throw new Error('请选择要上传的图片');
    var fd = new FormData();
    fd.append('file', file);
    var headers = {};
    var tk = getToken();
    if (tk) headers['Authorization'] = 'Bearer ' + tk;
    var res;
    try {
      res = await fetch(API + '/file/upload', { method: 'POST', headers: headers, body: fd });
    } catch (e) {
      throw new Error('无法连接后端，请确认 Spring Boot 已在 8080 端口启动');
    }
    var data = null;
    try { data = await res.json(); } catch (e) { /* 空响应 */ }
    if (!res.ok) throw new Error((data && data.message) || ('HTTP ' + res.status));
    if (data && typeof data.code === 'number' && data.code !== 0) {
      handleAuthError(data.code, data.message);
      throw new Error(data.message || '上传失败');
    }
    var url = data && data.data ? data.data.url : '';
    if (!url) throw new Error('上传返回地址为空');
    return url;
  }

  function logout() {
    localStorage.removeItem('whl_token');
    localStorage.removeItem('whl_user');
  }

  function isLoggedIn() { return Boolean(getToken()); }

  // 当前登录用户是否为管理员（角色来自登录接口返回的 user.role）
  function isAdmin() {
    var u = currentUser();
    return !!(u && u.role === 'ADMIN');
  }

  function toast(msg) {
    var el = document.querySelector('.app-toast');
    if (!el) {
      el = document.createElement('div');
      el.className = 'app-toast';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(el._timer);
    el._timer = setTimeout(function () { el.classList.remove('show'); }, 2400);
  }

  // 图片地址解析：本地 images/ 目录；后台后台上传的 /api/uploads/ 走真实后端
  function img(path) {
    if (!path) return 'images/info-1.jpg';
    if (/^https?:\/\//.test(path)) return path;
    if (path.indexOf('/api/') === 0) return API.replace(/\/api$/, '') + path;
    if (path.indexOf('/uploads/') === 0) return API + path;
    var clean = path.replace(/^\/+/, '').replace(/^images\//, '');
    return 'images/' + clean;
  }

  // 头像：取昵称/用户名首字符
  function avatar(name) { return (name || '人').charAt(0); }

  return {
    API: API,
    request: request,
    upload: upload,
    toast: toast,
    img: img,
    avatar: avatar,
    formatTime: formatTime,
    formatTimeSmart: formatTimeSmart,
    fullTime: fullTime,
    logout: logout,
    isLoggedIn: isLoggedIn,
    isAdmin: isAdmin,
    currentUser: currentUser,
    getToken: getToken
  };
})();
