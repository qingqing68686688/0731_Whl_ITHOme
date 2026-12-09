/*
 * IT之家「文章详情页」—— 原生 JS（无框架、无 CDN）
 * 姓名：Wanghl（王慧琳）  学号：0731  日期：2026-12-08
 * 对接接口：/news/{id} /news /news/hot /news/{newsId}/comments /comments/{id}
 *           /news/{id}/vote /favorites/{newsId} /favorites/{newsId}/toggle
 *           /ai/article/summary /ai/comments/summary /ai/comment/polish /ai/term/explain
 *           /ai/article/ask（本文智能问答）
 * 说明：页面不产生任何假数据；无独立接口的模块（评分、分享、下载 App、评论投票）
 *       均由真实字段派生或仅做交互提示。
 */
(function () {
  'use strict';

  var WHL = window.WHL;
  if (!WHL) return;

  var $ = function (id) { return document.getElementById(id); };
  var newsId = Number(new URLSearchParams(location.search).get('id'));

  var state = {
    news: null,
    votes: null,
    favorite: false,
    comments: { page: 1, size: 20, total: 0, all: [], tree: null, expanded: {}, hotOpened: false },
    replyTo: null,
    rankBase: [],
    rankType: 'day',
    watched: { pool: [], offset: 0 }
  };

  /* ---------------- 工具 ---------------- */
  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function openLogin() {
    if (window.WHL_AUTH && window.WHL_AUTH.openLogin) window.WHL_AUTH.openLogin();
    else location.href = 'login.html';
  }

  function requireLogin() {
    if (WHL.isLoggedIn()) return true;
    WHL.toast('请先登录');
    openLogin();
    return false;
  }

  function avatarHtml(avatar, name, size) {
    var px = size || 32;
    var letter = esc((name || '匿').charAt(0));
    var palette = ['#c0623a', '#4a7fb5', '#6b8f45', '#8a5fa8', '#b5893a', '#3f8c8c', '#a3546b', '#5a6fae'];
    var key = String(name || '匿'), h = 0;
    for (var i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) % 997;
    return '<span class="c-avatar" style="width:' + px + 'px;height:' + px + 'px;background:' + palette[h % palette.length] + '">' +
      '<span class="c-face" style="font-size:' + Math.round(px * 0.42) + 'px">' + letter + '</span></span>';
  }

  function imageOf(path) {
    return esc(WHL.img(path));
  }

  // 原站时间格式：2026/12/07 15:19:39
  function fmtFull(ts) {
    if (!ts) return '';
    var d = new Date(String(ts).replace(/-/g, '/').replace('T', ' '));
    if (isNaN(d.getTime())) return String(ts);
    var p = function (n) { return String(n).padStart(2, '0'); };
    return d.getFullYear() + '/' + p(d.getMonth() + 1) + '/' + p(d.getDate()) + ' ' +
      p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds());
  }

  /* ---------------- 文章主体 ---------------- */
  function renderArticle(news) {
    state.news = news;
    document.title = news.title + ' - IT之家';

    $('d-title').textContent = news.title;
    $('d-time').textContent = fmtFull(news.publishTime);
    $('d-author').textContent = news.author || news.source || 'IT之家';
    $('d-editor').textContent = news.author || 'IT之家';
    $('d-source').textContent = news.source || 'IT之家';
    var leadSource = $('d-source-lead');
    if (leadSource) leadSource.textContent = news.source || 'IT之家';
    $('d-comment-count').textContent = news.commentCount == null ? 0 : news.commentCount;
    updateCommentSummaryBtn();

    // 面包屑：首页 > 栏目 > 正文
    var crumb = $('d-crumb');
    var catName = news.categoryName || '资讯';
    var catLink = 'list.html?category=' + encodeURIComponent(catName);
    crumb.innerHTML = '<a href="index.html">首页</a><span class="crumb-sep">&gt;</span>' +
      '<a href="' + catLink + '">' + esc(catName) + '</a>' +
      '<span class="crumb-sep">&gt;</span><span>正文</span>';

    // 正文（coverImage 作为首图，真实字段）
    var content = news.content || '<p>该文章暂无正文内容。</p>';
    if (news.coverImage) {
      content = '<p><img src="' + imageOf(news.coverImage) + '" alt="' + esc(news.title) + '"></p>' + content;
    }
    $('d-content').innerHTML = content;

    renderValue(news);
    renderKeywords(news);
    loadVoteStats(news.id);
    loadFavorite(news.id);
  }

  /* ---------------- 文章价值（真实投票优先，无投票时按阅读/点赞派生） ---------------- */
  function renderValue(news) {
    state.news = news;
    var votes = state.votes;
    var views = Number(news.viewCount) || 0;
    var likes = Number(news.likeCount) || 0;
    var totalVotes = votes ? (Number(votes.valuable) || 0) + (Number(votes.worthless) || 0) : 0;
    var score;
    if (totalVotes > 0) {
      score = 1 + 4 * (Number(votes.valuable) || 0) / totalVotes;
    } else {
      score = views > 0 ? Math.min(5, likes / views * 100) : 0;
    }
    score = Math.round(score * 10) / 10;

    $('d-score').textContent = score.toFixed(1);
    var full = Math.round(score);
    var stars = '';
    for (var i = 1; i <= 5; i++) stars += '<i class="' + (i <= full ? 'on' : '') + '"></i>';
    $('d-stars').innerHTML = stars;

    var upBtn = $('d-value').querySelector('[data-vote="up"]');
    var downBtn = $('d-value').querySelector('[data-vote="down"]');
    var myVote = votes ? Number(votes.myVote) : -1;
    upBtn.textContent = '有价值' + (votes && votes.valuable ? ' (' + votes.valuable + ')' : '');
    downBtn.textContent = '无价值' + (votes && votes.worthless ? ' (' + votes.worthless + ')' : '');
    upBtn.classList.toggle('voted', myVote === 1);
    downBtn.classList.toggle('voted', myVote === 0);
  }

  /* ---------------- 收藏状态（真实接口，需登录） ---------------- */
  function renderFav() {
    var btn = $('d-fav');
    if (!btn) return;
    btn.classList.toggle('active', !!state.favorite);
    btn.textContent = state.favorite ? '已收藏' : '收藏';
  }

  async function loadFavorite(newsId) {
    state.favorite = false;
    renderFav();
    if (!WHL.isLoggedIn()) return;
    try {
      state.favorite = !!(await WHL.request('/favorites/' + newsId));
    } catch (e) {
      state.favorite = false;
    }
    renderFav();
  }

  /* ---------------- 文章价值投票统计（公开接口） ---------------- */
  async function loadVoteStats(newsId) {
    try {
      state.votes = await WHL.request('/news/' + newsId + '/vote');
      if (state.news) renderValue(state.news);
    } catch (e) {
      // 投票统计失败不影响正文
    }
  }

  /* ---------------- 关键词（栏目 / 来源） ---------------- */
  function renderKeywords(news) {
    var words = [];
    [news.categoryName, news.author, news.source].forEach(function (w) {
      if (w && words.indexOf(w) === -1) words.push(w);
    });
    $('d-keywords').innerHTML = words.map(function (w) {
      return '<a href="list.html?kw=' + encodeURIComponent(w) + '">' + esc(w) + '</a>';
    }).join('，');
  }

  /* ---------------- 相关文章 ---------------- */
  async function loadRelated(news) {
    var box = $('d-related');
    try {
      var query = '/news?page=1&size=8' + (news.categoryId ? '&categoryId=' + news.categoryId : '');
      var res = await WHL.request(query);
      var list = (res.list || []).filter(function (n) { return n.id !== news.id; });

      if (list.length < 5) {
        var all = await WHL.request('/news?page=1&size=10');
        (all.list || []).forEach(function (n) {
          var exists = list.some(function (x) { return x.id === n.id; });
          if (n.id !== news.id && !exists) list.push(n);
        });
      }
      list = list.slice(0, 6);

      if (!list.length) { box.innerHTML = '<li class="d-empty">暂无相关文章</li>'; return; }
      box.innerHTML = list.map(function (n) {
        return '<li><span class="dot">·</span>' +
          '<a href="detail.html?id=' + n.id + '" title="' + esc(n.title) + '">' + esc(n.title) + '</a></li>';
      }).join('');
    } catch (e) {
      box.innerHTML = '<li class="d-empty">相关文章加载失败</li>';
    }
  }

  /* ---------------- 大家都在看（两行，上图下文，支持换一换） ---------------- */
  function renderWatched() {
    var box = $('d-watched');
    var pool = state.watched.pool;
    if (!pool.length) { box.innerHTML = '<p class="d-empty">暂无内容</p>'; return; }
    var off = state.watched.offset % pool.length;
    var list = pool.slice(off).concat(pool.slice(0, off)).slice(0, 10);
    box.innerHTML = list.map(function (n) {
      return '<a class="watched-item" href="detail.html?id=' + n.id + '">' +
        '<span class="pic"><img src="' + imageOf(n.coverImage) + '" alt="' + esc(n.title) + '"></span>' +
        '<span class="t">' + esc(n.title) + '</span></a>';
    }).join('');
  }

  async function loadWatched() {
    try {
      var res = await WHL.request('/news?page=1&size=20');
      state.watched.pool = (res.list || []).filter(function (n) { return n.id !== newsId; });
      state.watched.offset = 0;
      renderWatched();
    } catch (e) {
      $('d-watched').innerHTML = '<p class="d-empty">加载失败</p>';
    }
  }

  /* ---------------- 右栏榜单：同一批 12 条，按不同真实字段重排 ---------------- */
  function renderRank() {
    var list = $('rank-list');
    var data = state.rankBase.slice(0, 12);
    if (!data.length) { list.innerHTML = '<li class="d-empty">暂无榜单数据</li>'; return; }

    if (state.rankType === 'week') {
      data.sort(function (a, b) { return (b.likeCount || 0) - (a.likeCount || 0); });
    } else if (state.rankType === 'month') {
      data.sort(function (a, b) { return (b.commentCount || 0) - (a.commentCount || 0); });
    } else {
      data.sort(function (a, b) { return (b.viewCount || 0) - (a.viewCount || 0); });
    }

    list.innerHTML = data.map(function (n, i) {
      return '<li><i class="num' + (i < 3 ? ' top' : '') + '">' + (i + 1) + '</i>' +
        '<a href="detail.html?id=' + n.id + '" title="' + esc(n.title) + '">' + esc(n.title) + '</a></li>';
    }).join('');
  }

  async function loadRank() {
    try {
      var res = await WHL.request('/news?page=1&size=12');
      state.rankBase = (res && res.list) || [];
      renderRank();
    } catch (e) {
      $('rank-list').innerHTML = '<li class="d-empty">榜单加载失败</li>';
    }
  }

  /* ---------------- 评论 ---------------- */
  function timeVal(c) {
    var d = new Date(String(c.createTime).replace(/-/g, '/').replace('T', ' '));
    return isNaN(d.getTime()) ? 0 : d.getTime();
  }

  // 楼中楼：一级评论按时间倒序，回复挂在父评论下
  function buildCommentTree(all) {
    var tops = [], byParent = {}, floorMap = {};
    all.forEach(function (c) {
      if (c.parentId && c.parentId !== 0) {
        (byParent[c.parentId] = byParent[c.parentId] || []).push(c);
      } else {
        tops.push(c);
      }
    });
    tops.sort(function (a, b) { return timeVal(b) - timeVal(a); });
    tops.slice().reverse().forEach(function (c, i) { floorMap[c.id] = (i + 1) + '楼'; });
    Object.keys(byParent).forEach(function (pid) {
      byParent[pid].sort(function (a, b) { return timeVal(a) - timeVal(b); });
      byParent[pid].forEach(function (c, i) { floorMap[c.id] = (i + 1) + '#'; });
    });
    return { tops: tops, byParent: byParent, floorMap: floorMap };
  }

  function commentItemHtml(c, tree, isChild) {
    var isReply = !!(c.parentId && c.parentId !== 0);
    var parent = isReply ? state.comments.all.find(function (x) { return x.id === c.parentId; }) : null;
    var at = '';
    if (isReply) {
      at = parent
        ? '<span class="c-at">回复 ' + (tree.floorMap[parent.id] || '') + ' ' + esc(parent.nickname) + '：</span>'
        : '<span class="c-at">回复的评论已删除：</span>';
    }

    var children = (!isReply && tree.byParent[c.id]) ? tree.byParent[c.id] : [];
    var expanded = !!state.comments.expanded[c.id];
    var expandBtn = children.length
      ? '<button type="button" class="c-expand" data-expand="' + c.id + '">' +
        (expanded ? '折叠' : '展开(' + children.length + ')') + '</button>'
      : '';

    // 删除权限：管理员可删任意评论，普通用户仅能删自己的
    var me = WHL.currentUser();
    var canDelete = !!(me && (me.role === 'ADMIN' || Number(me.id) === Number(c.userId)));
    var deleteBtn = canDelete
      ? '<button type="button" data-act="delete" class="del">删除</button>'
      : '';

    var html = '<div class="c-item' + (isChild ? ' child' : '') + '" data-id="' + c.id + '">' +
      '<span class="c-avatar-col">' + avatarHtml(c.avatar, c.nickname, isChild ? 36 : 44) +
        (c.userLevel ? '<b class="c-level">Lv.' + c.userLevel + '</b>' : '') +
      '</span>' +
      '<div class="c-main">' +
        '<div class="c-top">' +
          '<span class="c-name">' + esc(c.nickname || '匿名用户') + '</span>' +
          '<span class="c-tag">IT之家网友</span>' +
          '<span class="c-time">' + fmtFull(c.createTime) + '</span>' +
          '<span class="c-floor">' + (tree.floorMap[c.id] || '') + '</span>' +
        '</div>' +
        '<div class="c-text' + (isReply ? ' reply' : '') + '">' + at + esc(c.content) + '</div>' +
        '<div class="c-actions">' + expandBtn +
          '<button type="button" data-act="report">举报</button>' +
          '<button type="button" data-act="up" class="up' + (Number(c.myVote) === 1 ? ' voted' : '') + '">支持 (' + (c.likeCount || 0) + ')</button>' +
          '<button type="button" data-act="down" class="down' + (Number(c.myVote) === 0 ? ' voted' : '') + '">反对 (' + (c.dislikeCount || 0) + ')</button>' +
          '<button type="button" data-act="reply" data-name="' + esc(c.nickname || '匿名用户') + '">回复</button>' +
          deleteBtn +
        '</div>' +
      '</div></div>';

    if (children.length && expanded) {
      html = '<div class="c-thread">' + html +
        '<div class="c-replies">' +
        children.map(function (ch) { return commentItemHtml(ch, tree, true); }).join('') +
        '</div></div>';
    }
    return html;
  }

  function renderComments() {
    var all = state.comments.all;
    var tree = buildCommentTree(all);
    state.comments.tree = tree;

    // 热门评论：一级评论按真实点赞数取前 2 条；回复默认折叠，需点“展开”才显示
    var hot = tree.tops.filter(function (c) { return (c.likeCount || 0) > 0; })
      .sort(function (a, b) { return (b.likeCount || 0) - (a.likeCount || 0); })
      .slice(0, 2);

    $('hot-total').textContent = hot.length ? '共 ' + hot.length + ' 条' : '';
    $('hot-list').innerHTML = hot.length
      ? hot.map(function (c) { return commentItemHtml(c, tree); }).join('')
      : '<p class="d-empty">暂无热门评论</p>';
    $('hot-group').hidden = !hot.length;

    // 全部评论：只展示一级评论，回复通过“展开”查看
    $('all-total').textContent = '共 ' + state.comments.total + ' 条';
    $('all-list').innerHTML = tree.tops.length
      ? tree.tops.map(function (c) { return commentItemHtml(c, tree); }).join('')
      : '<p class="d-empty">暂无评论，快来抢沙发</p>';

    $('comment-more').hidden = all.length >= state.comments.total;

    if (state.news) {
      $('d-comment-count').textContent = state.comments.total;
    }
  }

  async function loadComments(reset) {
    if (reset) { state.comments.page = 1; state.comments.all = []; }
    try {
      var res = await WHL.request('/news/' + newsId + '/comments?page=' + state.comments.page + '&size=' + state.comments.size);
      state.comments.total = res.total || 0;
      state.comments.all = reset ? (res.list || []) : state.comments.all.concat(res.list || []);
      renderComments();
    } catch (e) {
      $('all-list').innerHTML = '<p class="d-empty">评论加载失败</p>';
    }
  }

  function setReply(c) {
    if (!c || (state.replyTo && state.replyTo.id === c.id)) {
      state.replyTo = null;
    } else {
      state.replyTo = c;
    }
    var tip = $('cf-user');
    if (state.replyTo) {
      tip.classList.add('on');
      tip.textContent = '正在回复 @' + (state.replyTo.nickname || '匿名用户') + '（再次点击该条“回复”可取消）';
    } else {
      tip.classList.remove('on');
      tip.textContent = '文明上网，理性发言';
    }
    if (state.replyTo) $('comment-input').focus();
  }

  /* ---------------- AI 能力 ---------------- */
  // 接口字段容错取值：后端可能用不同字段名返回同一含义
  function aiField(obj, keys) {
    if (!obj || typeof obj !== 'object') return '';
    for (var i = 0; i < keys.length; i++) {
      var v = obj[keys[i]];
      if (v !== undefined && v !== null && v !== '') return v;
    }
    return '';
  }

  function aiText(value) {
    if (value === undefined || value === null) return '';
    if (typeof value === 'string') return value;
    if (typeof value === 'number') return String(value);
    if (Array.isArray(value)) {
      return value.map(function (v) { return aiText(v); }).filter(Boolean).join('\n');
    }
    if (typeof value === 'object') {
      return aiText(aiField(value, ['text', 'content', 'summary', 'explanation', 'explain',
        'point', 'view', 'opinion', 'answer', 'result', 'value', 'word', 'keyword', 'name']));
    }
    return '';
  }

  function aiClamp(str, n) {
    var s = String(str || '').replace(/\s+/g, ' ').trim();
    return s.length > n ? s.slice(0, n) + '…' : s;
  }

  function aiKeywords(raw) {
    if (!raw) return [];
    var arr = Array.isArray(raw) ? raw : String(raw).split(/[,，、;；\s]+/);
    var out = [];
    arr.forEach(function (item) {
      var w = aiText(item).replace(/\s+/g, ' ').trim();
      if (w && out.indexOf(w) === -1) out.push(w);
    });
    return out.slice(0, 3);
  }

  function aiPoints(raw) {
    if (!raw) return [];
    var arr = Array.isArray(raw) ? raw : String(raw).split(/\r?\n|；|;/);
    var out = [];
    arr.forEach(function (item) {
      var t = aiText(item).replace(/^[\s•·\-*]+/, '').replace(/\s+/g, ' ').trim();
      if (t) out.push(t);
    });
    return out.slice(0, 3);
  }

  function sentimentOf(raw) {
    var s = String(raw || '').toLowerCase();
    if (/吐槽|差评|负面|贬|neg|bad|angry|dislike/.test(s)) return { text: '吐槽', cls: 'bad' };
    if (/好评|正面|赞|pos|good|happy|like/.test(s)) return { text: '好评', cls: 'good' };
    return { text: '中性', cls: 'neutral' };
  }

  function extractArticleSummary(res) {
    var summary = '', keywords = [];
    if (typeof res === 'string') {
      summary = res;
    } else if (res && typeof res === 'object') {
      summary = aiText(aiField(res, ['summary', 'articleSummary', 'content', 'text', 'answer', 'result']));
      keywords = aiKeywords(aiField(res, ['keywords', 'tags', 'words', 'keyword']));
    }
    return { summary: aiClamp(summary, 100), keywords: keywords };
  }

  function extractCommentSummary(res) {
    if (typeof res === 'string') {
      return { sentiment: sentimentOf(''), points: aiPoints(res) };
    }
    var sentimentRaw = aiField(res, ['sentiment', 'mood', 'emotion', 'attitude', 'tone', 'label', 'feeling']);
    var pointsRaw = aiField(res, ['points', 'views', 'opinions', 'list', 'items', 'highlights', 'content', 'summary', 'text']);
    return { sentiment: sentimentOf(sentimentRaw), points: aiPoints(pointsRaw) };
  }

  function extractPolish(res) {
    if (typeof res === 'string') return res.trim();
    if (res && typeof res === 'object') {
      return aiText(aiField(res, ['content', 'polished', 'polishedContent', 'suggestion', 'text', 'result', 'answer'])).trim();
    }
    return '';
  }

  function extractTerm(res, term) {
    if (typeof res === 'string') return { term: term, explanation: res };
    var t = aiText(aiField(res, ['term', 'word', 'title', 'name'])) || term;
    var explanation = aiText(aiField(res, ['explanation', 'explain', 'definition', 'meaning',
      'content', 'text', 'answer', 'result']));
    return { term: t, explanation: explanation };
  }

  function renderCommentSummary(data) {
    var box = $('ai-comment-summary');
    if (!box) return;
    var s = data.sentiment || sentimentOf('');
    var html = '<div class="ai-comment-head"><b>评论情绪</b>' +
      '<span class="ai-senti ' + s.cls + '">' + esc(s.text) + '</span></div>';
    if (data.points.length) {
      html += '<div class="ai-points">' + data.points.map(function (p) {
        return '<span class="ai-point">• ' + esc(p) + '</span>';
      }).join('') + '</div>';
    }
    html += '<p class="ai-note">AI 总结，仅供参考</p>';
    box.innerHTML = html;
    box.hidden = false;
  }

  function renderPolish(text) {
    var box = $('ai-polish-box');
    if (!box) return;
    box.innerHTML = '<div class="ai-polish-label">AI 润色建议</div>' +
      '<div class="ai-polish-text">' + esc(text) + '</div>' +
      '<div class="ai-polish-actions">' +
      '<button type="button" class="ai-btn adopt" data-polish="adopt">采用</button>' +
      '<button type="button" class="ai-btn" data-polish="retry">重写</button>' +
      '</div>';
    box.hidden = false;
  }

  function updateCommentSummaryBtn() {
    var btn = $('ai-comment-btn');
    if (!btn) return;
    if (!state.news) {
      btn.disabled = true;
      btn.title = '评论太少';
      return;
    }
    var count = Number(state.news.commentCount) || 0;
    btn.disabled = count < 5;
    btn.title = count < 5 ? '评论太少' : '';
  }

  /* ---------------- AI 悬浮助手：速览 / 问答 / 语音 ---------------- */
  var aiPanelState = { mode: 'summary', busy: false, history: [], summaryHtml: '' };
  var voice = { rec: null, active: false, ready: false };

  function aiPanelEl() { return $('ai-panel'); }
  function aiBodyEl() { return $('ai-panel-body'); }

  function aiSetBusy(on, hint) {
    aiPanelState.busy = on;
    var fab = $('ai-fab');
    if (fab) fab.classList.toggle('is-loading', on);
    var st = $('ai-panel-state');
    if (st) {
      st.hidden = !on;
      if (on && hint) st.textContent = hint;
    }
  }

  function aiOpen(mode) {
    var panel = aiPanelEl();
    if (!panel) return;
    aiPanelState.mode = mode;
    var title = $('ai-panel-title');
    if (title) title.textContent = mode === 'ask' ? 'AI 问答' : 'AI 速览';
    var fab = $('ai-fab');
    var ball = $('ai-fab-ball');
    if (fab) { fab.classList.remove('menu-open'); fab.classList.add('is-open'); }
    if (ball) { ball.classList.add('is-open'); ball.setAttribute('aria-expanded', 'false'); }
    panel.classList.add('is-open');
    panel.classList.toggle('mode-ask', mode === 'ask');
    panel.classList.toggle('mode-summary', mode !== 'ask');
    panel.setAttribute('aria-hidden', 'false');

    if (mode === 'ask') { renderAskView(); return; }
    // 速览：已生成过直接展示，否则立即生成，无需在面板里再点一次
    if (aiPanelState.summaryHtml) {
      var body = aiBodyEl();
      if (body) body.innerHTML = aiPanelState.summaryHtml;
      return;
    }
    doSummary();
  }

  function aiClose() {
    var panel = aiPanelEl();
    if (panel) { panel.classList.remove('is-open'); panel.setAttribute('aria-hidden', 'true'); }
    var fab = $('ai-fab');
    var ball = $('ai-fab-ball');
    if (fab) fab.classList.remove('is-open');
    if (ball) { ball.classList.remove('is-open'); ball.setAttribute('aria-expanded', 'false'); }
    stopVoice();
  }

  async function doSummary() {
    if (!state.news) { WHL.toast('文章尚未加载完成'); return; }
    if (aiPanelState.busy) return;
    var body = aiBodyEl();
    if (!body) return;
    aiSetBusy(true, '生成中…');
    body.innerHTML = '<div class="ai-skel"><span></span><span></span><span></span></div>';
    try {
      var res = await WHL.request('/ai/article/summary?newsId=' + state.news.id);
      var data = extractArticleSummary(res);
      if (!data.summary) throw new Error('暂无速览内容');
      var html = '<p class="ai-p-text">' + esc(data.summary) + '</p>';
      if (data.keywords.length) {
        html += '<div class="ai-keywords">' + data.keywords.map(function (w) {
          return '<span class="ai-keyword">' + esc(w) + '</span>';
        }).join('') + '</div>';
      }
      html += '<div class="ai-p-actions"><button type="button" class="ai-btn" id="ai-do-summary">重新生成</button></div>';
      aiPanelState.summaryHtml = html;
      body.innerHTML = html;
    } catch (err) {
      body.innerHTML = '<div class="ai-p-error">' + esc(err.message || '生成失败') + '</div>' +
        '<div class="ai-p-actions"><button type="button" class="ai-btn ai-btn-red" id="ai-do-summary">重试</button></div>';
    } finally {
      aiSetBusy(false);
    }
  }

  function userName() {
    var u = (WHL.currentUser && WHL.currentUser()) || null;
    return (u && (u.nickname || u.username)) || '游客';
  }

  function userColor(name) {
    var palette = ['#c0623a', '#4a7fb5', '#6b8f45', '#8a5fa8', '#b5893a', '#3f8c8c', '#a3546b', '#5a6fae'];
    var key = String(name || '匿'), h = 0;
    for (var i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) % 997;
    return palette[h % palette.length];
  }

  function aiAvatarSvg() {
    return '<svg viewBox="0 0 43 36" aria-hidden="true">' +
      '<rect x="7.5" y="3.5" width="29.5" height="23.5" fill="#ffffff"/>' +
      '<path fill="#d22222" fill-rule="evenodd" clip-rule="evenodd" d="M41.1,0H1.8C0.8,0,0,0.8,0,1.9v26.3c0,1,0.9,2,1.9,2l22.7-0.1l7.8,5.9v-5.8H41c1,0,1.9-0.9,1.9-1.9V1.9C43,0.9,42.1,0,41.1,0z M14.3,26.3H7.7V3.9h6.7L14.3,26.3L14.3,26.3z M36.3,9.7h-5.7v16.5h-6.7V9.7h-5.7V3.9h18.2L36.3,9.7z"/>' +
      '</svg>';
  }

  function appendAskMsg(role, text, pending) {
    var chat = $('ai-chat');
    if (!chat) return null;
    var row = document.createElement('div');
    row.className = 'ai-row ' + (role === 'user' ? 'user' : 'ai') + (pending ? ' pending' : '');

    var av = document.createElement('span');
    av.className = 'ai-avatar' + (role === 'user' ? '' : ' ai-avatar-ai');
    if (role === 'user') {
      var name = userName();
      av.textContent = name.charAt(0).toUpperCase();
      av.style.background = userColor(name);
      av.title = name;
    } else {
      av.innerHTML = aiAvatarSvg();
    }

    var bubble = document.createElement('div');
    bubble.className = 'ai-msg ' + (role === 'user' ? 'user' : 'ai') + (pending ? ' pending' : '');
    bubble.textContent = text;

    if (role === 'user') { row.appendChild(bubble); row.appendChild(av); }
    else { row.appendChild(av); row.appendChild(bubble); }
    chat.appendChild(row);
    chat.scrollTop = chat.scrollHeight;
    return bubble;
  }

  function renderAskView() {
    var body = aiBodyEl();
    if (!body) return;
    body.innerHTML =
      '<div class="ai-chat" id="ai-chat"></div>' +
      '<div class="ai-ask-bar">' +
      '<button type="button" class="ai-mic" id="ai-mic" title="语音输入" aria-label="语音输入">' +
      '<svg viewBox="0 0 24 24"><path d="M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V22h2v-3.08A7 7 0 0 0 19 12z"/></svg>' +
      '</button>' +
      '<input type="text" class="ai-ask-input" id="ai-ask-input" maxlength="200" placeholder="就本文提问，例如：这篇文章的核心结论是什么？">' +
      '<button type="button" class="ai-send" id="ai-send">发送</button>' +
      '</div>';
    if (!aiPanelState.history.length) {
      appendAskMsg('ai', '你好，我可以基于本文内容回答你的问题。');
    } else {
      aiPanelState.history.forEach(function (m) { appendAskMsg(m.role, m.text); });
    }
    initVoice();
    var input = $('ai-ask-input');
    if (input) input.focus();
  }

  async function doAsk() {
    if (!state.news) { WHL.toast('文章尚未加载完成'); return; }
    if (aiPanelState.busy) return;
    var input = $('ai-ask-input');
    if (!input) return;
    var question = input.value.trim();
    if (!question) { WHL.toast('请输入问题'); return; }
    if (question.length > 200) { WHL.toast('问题不能超过 200 个字符'); return; }
    input.value = '';
    aiPanelState.history.push({ role: 'user', text: question });
    appendAskMsg('user', question);
    var bubble = appendAskMsg('ai', '思考中…', true);
    aiSetBusy(true, '思考中…');
    try {
      var res = await WHL.request('/ai/article/ask', {
        method: 'POST',
        body: { newsId: state.news.id, question: question }
      });
      var answer = aiText(typeof res === 'string' ? res : aiField(res, ['answer', 'content', 'text', 'result']));
      if (!answer) throw new Error('暂无回答');
      if (bubble) {
        bubble.classList.remove('pending');
        bubble.textContent = answer;
        if (bubble.parentNode) bubble.parentNode.classList.remove('pending');
      }
      aiPanelState.history.push({ role: 'ai', text: answer });
    } catch (err) {
      var tip = '抱歉，回答失败：' + (err.message || '请稍后再试');
      if (bubble) {
        bubble.classList.remove('pending');
        bubble.textContent = tip;
        if (bubble.parentNode) bubble.parentNode.classList.remove('pending');
      }
      aiPanelState.history.push({ role: 'ai', text: tip });
    } finally {
      aiSetBusy(false);
      var chat = $('ai-chat');
      if (chat) chat.scrollTop = chat.scrollHeight;
    }
  }

  function updateMicUI(on) {
    var btn = $('ai-mic');
    if (btn) btn.classList.toggle('is-rec', on);
  }

  function initVoice() {
    if (voice.ready) return;
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return;
    voice.ready = true;
    var rec = new SR();
    rec.lang = 'zh-CN';
    rec.continuous = false;
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    rec.onresult = function (ev) {
      var txt = '';
      for (var i = ev.resultIndex; i < ev.results.length; i++) txt += ev.results[i][0].transcript;
      var input = $('ai-ask-input');
      if (input) input.value = txt;
    };
    rec.onerror = function (ev) {
      voice.active = false;
      updateMicUI(false);
      if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') WHL.toast('麦克风权限被拒绝');
      else if (ev.error !== 'aborted') WHL.toast('语音识别失败，请重试');
    };
    rec.onend = function () { voice.active = false; updateMicUI(false); };
    voice.rec = rec;
  }

  function stopVoice() {
    if (voice.rec && voice.active) {
      try { voice.rec.stop(); } catch (e) { /* ignore */ }
    }
    voice.active = false;
    updateMicUI(false);
  }

  function toggleVoice() {
    initVoice();
    if (!voice.rec) { WHL.toast('当前浏览器不支持语音输入'); return; }
    if (voice.active) { stopVoice(); return; }
    try {
      voice.rec.start();
      voice.active = true;
      updateMicUI(true);
    } catch (e) {
      voice.active = false;
      updateMicUI(false);
      WHL.toast('语音输入启动失败');
    }
  }

  var AI_POS_KEY = 'whl_ai_fab_pos';

  function clampFabPos(x, y) {
    var vw = window.innerWidth, vh = window.innerHeight;
    var w = 60, h = 52, pad = 8;
    var panelW = Math.min(380, vw - 40);
    var panelH = Math.min(460, vh - 190);
    var maxX = Math.max(pad, vw - w - pad);
    var maxY = Math.max(pad, vh - h - pad);
    var minX = Math.min(Math.max(pad, panelW - w + pad), maxX);
    var minY = Math.min(Math.max(pad, panelH + 70 + pad), maxY);
    return {
      x: Math.min(Math.max(x, minX), maxX),
      y: Math.min(Math.max(y, minY), maxY)
    };
  }

  function restoreFabPos(fab) {
    var raw = null;
    try { raw = JSON.parse(localStorage.getItem(AI_POS_KEY) || 'null'); } catch (e) { /* ignore */ }
    if (!raw || typeof raw.x !== 'number' || typeof raw.y !== 'number') return;
    var p = clampFabPos(raw.x, raw.y);
    fab.style.left = p.x + 'px';
    fab.style.top = p.y + 'px';
    fab.style.right = 'auto';
    fab.style.bottom = 'auto';
  }

  function saveFabPos(fab) {
    try {
      localStorage.setItem(AI_POS_KEY, JSON.stringify({
        x: parseFloat(fab.style.left) || 0,
        y: parseFloat(fab.style.top) || 0
      }));
    } catch (e) { /* ignore */ }
  }

  function bindAiFab() {
    var fab = $('ai-fab');
    var ball = $('ai-fab-ball');
    var panel = $('ai-panel');
    var menu = $('ai-fab-menu');
    if (!fab || !ball || !panel) return;

    restoreFabPos(fab);

    /* --- 悬停展开/收起菜单 --- */
    var menuTimer = null;
    function openMenu() {
      if (panel.classList.contains('is-open')) return;
      clearTimeout(menuTimer);
      fab.classList.add('menu-open');
    }
    function closeMenu(delay) {
      clearTimeout(menuTimer);
      menuTimer = setTimeout(function () { fab.classList.remove('menu-open'); }, delay == null ? 160 : delay);
    }
    ball.addEventListener('mouseenter', openMenu);
    if (menu) menu.addEventListener('mouseenter', openMenu);
    ball.addEventListener('mouseleave', function () { closeMenu(160); });
    if (menu) menu.addEventListener('mouseleave', function () { closeMenu(160); });

    /* --- 拖动悬浮球（指针事件，区分拖动与点击） --- */
    var drag = { on: false, moved: false, sx: 0, sy: 0, ox: 0, oy: 0 };
    ball.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      var r = fab.getBoundingClientRect();
      fab.style.left = r.left + 'px';
      fab.style.top = r.top + 'px';
      fab.style.right = 'auto';
      fab.style.bottom = 'auto';
      drag.on = true; drag.moved = false;
      drag.sx = e.clientX; drag.sy = e.clientY;
      drag.ox = r.left; drag.oy = r.top;
      try { ball.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    });
    ball.addEventListener('pointermove', function (e) {
      if (!drag.on) return;
      var dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
      if (!drag.moved && Math.abs(dx) + Math.abs(dy) > 4) {
        drag.moved = true;
        closeMenu(0);
        fab.classList.remove('menu-open');
      }
      if (!drag.moved) return;
      var p = clampFabPos(drag.ox + dx, drag.oy + dy);
      fab.style.left = p.x + 'px';
      fab.style.top = p.y + 'px';
    });
    function endDrag(e) {
      if (!drag.on) return;
      drag.on = false;
      try { ball.releasePointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      if (drag.moved) { saveFabPos(fab); return; }
      // 未移动视为点击：面板开着就关闭，否则切换菜单
      if (panel.classList.contains('is-open')) { aiClose(); return; }
      var open = !fab.classList.contains('menu-open');
      fab.classList.toggle('menu-open', open);
      ball.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
    ball.addEventListener('pointerup', endDrag);
    ball.addEventListener('pointercancel', function (e) {
      drag.on = false;
      try { ball.releasePointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    });

    window.addEventListener('resize', function () {
      if (!fab.style.left) return;
      var p = clampFabPos(parseFloat(fab.style.left) || 0, parseFloat(fab.style.top) || 0);
      fab.style.left = p.x + 'px';
      fab.style.top = p.y + 'px';
    });

    /* --- 菜单项：点击直接进入对应功能 --- */
    Array.prototype.forEach.call(fab.querySelectorAll('.ai-fab-item'), function (item) {
      item.addEventListener('click', function (e) {
        e.stopPropagation();
        aiOpen(item.getAttribute('data-ai'));
      });
    });

    var closeBtn = $('ai-panel-close');
    if (closeBtn) closeBtn.addEventListener('click', aiClose);

    panel.addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('button') : null;
      if (!btn) return;
      if (btn.id === 'ai-do-summary') { aiPanelState.summaryHtml = ''; doSummary(); }
      else if (btn.id === 'ai-send') doAsk();
      else if (btn.id === 'ai-mic') toggleVoice();
    });

    panel.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && e.target && e.target.id === 'ai-ask-input') {
        e.preventDefault();
        doAsk();
      }
    });

    document.addEventListener('click', function (e) {
      if (fab.contains(e.target)) return;
      fab.classList.remove('menu-open');
      ball.setAttribute('aria-expanded', 'false');
      if (panel.classList.contains('is-open')) aiClose();
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && panel.classList.contains('is-open')) aiClose();
    });
  }

  function bindCommentSummary() {
    var btn = $('ai-comment-btn');
    if (!btn) return;
    btn.addEventListener('click', async function () {
      if (!state.news) { WHL.toast('文章尚未加载完成'); return; }
      if ((Number(state.news.commentCount) || 0) < 5) return;
      btn.disabled = true;
      btn.textContent = '总结中…';
      try {
        var res = await WHL.request('/ai/comments/summary?newsId=' + state.news.id);
        var data = extractCommentSummary(res);
        if (!data.points.length) throw new Error('暂无总结内容');
        renderCommentSummary(data);
      } catch (err) {
        WHL.toast(err.message || '总结失败');
      } finally {
        btn.textContent = 'AI 总结评论';
        updateCommentSummaryBtn();
      }
    });
  }

  function bindCommentPolish() {
    var btn = $('ai-polish-btn');
    var input = $('comment-input');
    var box = $('ai-polish-box');
    if (!btn || !input || !box) return;

    async function requestPolish() {
      if (!state.news) { WHL.toast('文章尚未加载完成'); return; }
      var content = input.value.trim();
      if (!content) { WHL.toast('请先写点内容'); return; }
      btn.disabled = true;
      btn.textContent = '润色中…';
      try {
        var res = await WHL.request('/ai/comment/polish', {
          method: 'POST',
          body: { content: content }
        });
        var text = extractPolish(res);
        if (!text) throw new Error('暂无润色结果');
        renderPolish(text);
      } catch (err) {
        WHL.toast(err.message || '润色失败');
      } finally {
        btn.disabled = false;
        btn.textContent = 'AI 润色';
      }
    }

    btn.addEventListener('click', function () {
      if (!WHL.isLoggedIn()) {
        WHL.toast('请先登录');
        openLogin();
        return;
      }
      if (!input.value.trim()) { WHL.toast('请先写点内容'); return; }
      box.hidden = true;
      requestPolish();
    });

    box.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-polish]') : null;
      if (!b) return;
      if (b.getAttribute('data-polish') === 'adopt') {
        var t = box.querySelector('.ai-polish-text');
        input.value = t ? t.textContent : '';
        input.dispatchEvent(new Event('input'));
        box.hidden = true;
        WHL.toast('已采用润色建议');
        input.focus();
      } else {
        requestPolish();
      }
    });
  }

  var termState = null;

  function hideTermBtn() {
    var btn = $('ai-term-btn');
    if (!btn) return;
    btn.hidden = true;
    btn.disabled = false;
    btn.textContent = 'AI 解释';
  }

  function hideTermPop() {
    var pop = $('ai-term-pop');
    if (pop) pop.hidden = true;
  }

  // 仅取 #d-content 内 1~30 字、无空白的选中文字
  function selectedTerm() {
    var content = $('d-content');
    var sel = window.getSelection();
    if (!content || !sel || sel.rangeCount === 0 || sel.isCollapsed) return null;
    var text = sel.toString().replace(/\s+/g, ' ').trim();
    if (!text || text.length > 30 || /\s/.test(text)) return null;
    var node = sel.anchorNode;
    if (!node || !content.contains(node)) return null;
    var range = sel.getRangeAt(0);
    if (!content.contains(range.commonAncestorContainer)) return null;
    return { text: text, range: range, rect: range.getBoundingClientRect() };
  }

  function buildTermContext(range, text) {
    var content = $('d-content');
    if (!content) return text;
    var before = '', after = '';
    try {
      var pre = document.createRange();
      pre.selectNodeContents(content);
      pre.setEnd(range.startContainer, range.startOffset);
      before = pre.toString().slice(-60);

      var post = document.createRange();
      post.selectNodeContents(content);
      post.setStart(range.endContainer, range.endOffset);
      after = post.toString().slice(0, 60);
    } catch (e) { /* 选区异常时退化为纯文本 */ }
    return (before + text + after).replace(/\s+/g, ' ').trim();
  }

  function showTermBtn(sel) {
    var btn = $('ai-term-btn');
    if (!btn) return;
    var rect = sel.rect;
    if (!rect || (!rect.width && !rect.height)) return;
    btn.hidden = false;
    var bw = btn.offsetWidth || 78;
    var bh = btn.offsetHeight || 30;
    var left = rect.left + rect.width / 2;
    left = Math.max(14 + bw / 2, Math.min(left, window.innerWidth - 14 - bw / 2));
    btn.style.left = left + 'px';
    if (rect.top - bh - 8 < 6) {
      btn.style.transform = 'translate(-50%, 0)';
      btn.style.top = (rect.bottom + 8) + 'px';
    } else {
      btn.style.transform = 'translate(-50%, -100%)';
      btn.style.top = (rect.top - 8) + 'px';
    }
  }

  function renderTermPop(data, rect) {
    var pop = $('ai-term-pop');
    var title = $('ai-term-title');
    var body = $('ai-term-body');
    if (!pop || !title || !body) return;
    title.textContent = data.term;
    body.textContent = data.explanation;
    pop.hidden = false;
    var w = pop.offsetWidth;
    var h = pop.offsetHeight;
    var left = rect.left + rect.width / 2 - w / 2;
    left = Math.max(14, Math.min(left, window.innerWidth - w - 14));
    var top = rect.bottom + 10;
    if (top + h > window.innerHeight - 14) top = Math.max(14, rect.top - h - 10);
    pop.style.left = left + 'px';
    pop.style.top = top + 'px';
  }

  function bindTermExplain() {
    var btn = $('ai-term-btn');
    var pop = $('ai-term-pop');
    var close = $('ai-term-close');
    var content = $('d-content');
    if (!btn || !pop || !content) return;

    function evaluate() {
      var sel = selectedTerm();
      if (!sel) { hideTermBtn(); return; }
      termState = { text: sel.text, context: buildTermContext(sel.range, sel.text), rect: sel.rect };
      showTermBtn(sel);
    }

    content.addEventListener('mouseup', function () { setTimeout(evaluate, 0); });
    content.addEventListener('touchend', function () { setTimeout(evaluate, 0); });
    content.addEventListener('mousedown', function (e) {
      if (e.target.closest && e.target.closest('#ai-term-btn')) return;
      hideTermBtn();
    });

    window.addEventListener('scroll', function () {
      hideTermBtn();
      hideTermPop();
    }, { passive: true });

    btn.addEventListener('click', async function () {
      if (!state.news) { WHL.toast('文章尚未加载完成'); return; }
      if (!termState) return;
      btn.disabled = true;
      btn.textContent = '解释中…';
      try {
        var res = await WHL.request('/ai/term/explain', {
          method: 'POST',
          body: { term: termState.text, context: termState.context }
        });
        var data = extractTerm(res, termState.text);
        if (!data.explanation) throw new Error('暂无解释内容');
        renderTermPop(data, termState.rect);
      } catch (err) {
        WHL.toast(err.message || '解释失败');
      } finally {
        hideTermBtn();
      }
    });

    if (close) close.addEventListener('click', hideTermPop);

    document.addEventListener('click', function (e) {
      if (pop.hidden) return;
      if (pop.contains(e.target)) return;
      if (e.target.closest && e.target.closest('#ai-term-btn')) return;
      hideTermPop();
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' || e.key === 'Esc') {
        hideTermPop();
        hideTermBtn();
      }
    });
  }

  function bindAi() {
    bindAiFab();
    bindCommentSummary();
    bindCommentPolish();
    bindTermExplain();
  }

  /* ---------------- 交互绑定 ---------------- */
  function bindBase() {
    var form = $('search-form');
    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var kw = $('search-input').value.trim();
        if (kw) location.href = 'list.html?kw=' + encodeURIComponent(kw);
      });
    }

    var topbar = $('topbar');
    var backTop = $('back-top');
    window.addEventListener('scroll', function () {
      if (topbar) topbar.classList.toggle('compact', window.scrollY > 30);
      if (backTop) backTop.classList.toggle('show', window.scrollY > 300);
    });
    if (backTop) {
      backTop.addEventListener('click', function () {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }

    // 评论输入计数
    var input = $('comment-input');
    input.addEventListener('input', function () {
      $('cf-count').textContent = input.value.length;
    });

    // 发表评论
    $('comment-submit').addEventListener('click', async function () {
      if (!requireLogin()) return;
      var content = input.value.trim();
      if (!content) { WHL.toast('请输入评论内容'); return; }
      var btn = this;
      btn.disabled = true;
      try {
        await WHL.request('/news/' + newsId + '/comments', {
          method: 'POST',
          body: { newsId: newsId, content: content, parentId: state.replyTo ? state.replyTo.id : 0 }
        });
        WHL.toast('评论成功');
        input.value = '';
        $('cf-count').textContent = '0';
        setReply(null);
        await loadComments(true);
      } catch (err) {
        WHL.toast(err.message || '评论失败');
      } finally {
        btn.disabled = false;
      }
    });

    // 加载更多评论
    $('comment-more').addEventListener('click', async function () {
      state.comments.page += 1;
      await loadComments(false);
    });

    // 评论操作（事件委托）
    document.addEventListener('click', async function (e) {
      var ex = e.target.closest ? e.target.closest('[data-expand]') : null;
      if (ex) {
        var eid = Number(ex.getAttribute('data-expand'));
        state.comments.expanded[eid] = !state.comments.expanded[eid];
        renderComments();
        return;
      }
      var btn = e.target.closest ? e.target.closest('.c-actions button') : null;
      if (!btn) return;
      var act = btn.getAttribute('data-act');
      var item = btn.closest('.c-item');
      var cid = item ? Number(item.getAttribute('data-id')) : 0;
      var target = state.comments.all.find(function (x) { return x.id === cid; });
      if (act === 'reply') {
        if (!target) return;
        setReply(target);
      } else if (act === 'delete') {
        if (!requireLogin()) return;
        if (!window.confirm('确定删除这条评论吗？')) return;
        try {
          await WHL.request('/comments/' + cid, { method: 'DELETE' });
          WHL.toast('评论已删除');
          await loadComments(true);
          if (state.news) {
            state.news.commentCount = state.comments.total;
            updateCommentSummaryBtn();
          }
        } catch (err) {
          WHL.toast(err.message || '删除失败');
        }
      } else if (act === 'up' || act === 'down') {
        if (!requireLogin()) return;
        try {
          var voted = await WHL.request('/comments/' + cid + '/vote', {
            method: 'POST',
            body: { commentId: cid, type: act === 'up' ? 1 : 0 }
          });
          if (target) {
            target.likeCount = voted.likeCount;
            target.dislikeCount = voted.dislikeCount;
            target.myVote = voted.myVote;
          }
          renderComments();
        } catch (err) {
          WHL.toast(err.message || '操作失败');
        }
      } else if (act === 'report') {
        WHL.toast('举报已提交（演示）');
      }
    });

    // 文章价值投票（真实接口：一人一票，可取消或切换）
    $('d-value').addEventListener('click', async function (e) {
      var btn = e.target.closest ? e.target.closest('.value-btn') : null;
      if (!btn) return;
      if (!requireLogin()) return;
      if (!state.news) return;
      try {
        state.votes = await WHL.request('/news/' + state.news.id + '/vote', {
          method: 'POST',
          body: { newsId: state.news.id, type: btn.getAttribute('data-vote') === 'up' ? 1 : 0 }
        });
        renderValue(state.news);
      } catch (err) {
        WHL.toast(err.message || '操作失败');
      }
    });

    // 收藏（真实接口：一人一条，可取消）
    var favBtn = $('d-fav');
    if (favBtn) {
      favBtn.addEventListener('click', async function () {
        if (!requireLogin() || !state.news) return;
        favBtn.disabled = true;
        try {
          var on = await WHL.request('/favorites/' + state.news.id + '/toggle', {
            method: 'POST',
            body: { newsId: state.news.id }
          });
          state.favorite = !!on;
          renderFav();
          WHL.toast(state.favorite ? '已收藏，可在「我的收藏」查看' : '已取消收藏');
        } catch (err) {
          WHL.toast(err.message || '操作失败');
        } finally {
          favBtn.disabled = false;
        }
      });
    }

    // 分享：四个圆钮统一复制当前页链接
    $('d-share').addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('.share-btn') : null;
      if (!btn) return;
      if (!navigator.clipboard) { WHL.toast('请手动复制地址栏链接'); return; }
      navigator.clipboard.writeText(location.href).then(function () {
        WHL.toast('链接已复制');
      }).catch(function () { WHL.toast('复制失败，请手动复制地址栏'); });
    });
    $('d-download').addEventListener('click', function () {
      WHL.toast('请前往应用商店下载 IT之家 App（演示）');
    });

    // 右栏榜单 tab
    $('rank-tabs').addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('button[data-rank]') : null;
      if (!btn) return;
      Array.prototype.forEach.call(this.querySelectorAll('button'), function (b) {
        b.classList.toggle('active', b === btn);
      });
      state.rankType = btn.getAttribute('data-rank');
      renderRank();
    });

    // 大家都在看：换一换（同一批真实数据轮换）
    var refresh = $('d-refresh');
    if (refresh) {
      refresh.addEventListener('click', function () {
        if (!state.watched.pool.length) return;
        state.watched.offset = (state.watched.offset + 10) % state.watched.pool.length;
        renderWatched();
      });
    }

    bindAi();
  }

  /* ---------------- 错误态 ---------------- */
  function showError(msg) {
    document.title = '文章不存在 - IT之家';
    var layout = document.querySelector('.detail-layout');
    if (!layout) return;
    layout.innerHTML = '<div class="detail-error" style="flex:1">' +
      '<h2>文章暂时无法查看</h2>' +
      '<p>' + esc(msg) + '</p>' +
      '<a href="index.html">返回首页</a></div>';
  }

  /* ---------------- 启动 ---------------- */
  async function init() {
    bindBase();
    if (!newsId || isNaN(newsId)) { showError('地址中缺少有效的文章编号（detail.html?id=…）'); return; }

    var news;
    try {
      news = await WHL.request('/news/' + newsId);
    } catch (e) {
      showError(e.message || '文章加载失败');
      return;
    }
    if (!news || !news.id) { showError('文章不存在或已下线'); return; }

    // 详情接口不带栏目名，用真实栏目接口补齐
    if (!news.categoryName && news.categoryId) {
      try {
        var cats = await WHL.request('/categories');
        var hit = (cats || []).find(function (c) { return Number(c.id) === Number(news.categoryId); });
        if (hit) news.categoryName = hit.name;
      } catch (e) { /* 保持默认文案 */ }
    }

    renderArticle(news);
    await Promise.allSettled([loadRelated(news), loadWatched(), loadRank(), loadComments(true)]);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
