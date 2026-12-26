// 分销管理前端 (原生JS)
// 鉴权：浏览器同源 session cookie 自动携带 + TokenMis-User 头(取自 localStorage.user.id)
(function () {
  'use strict';
  var API = '/api/distribution';
  var SELF_ID = 0;
  try {
    var u = JSON.parse(localStorage.getItem('user') || '{}');
    SELF_ID = Number(u.id || 0);
    var tu = document.getElementById('topbar-user');
    if (tu && u.username) tu.textContent = '当前登录：' + u.username;
  } catch (e) {}

  // ---------- 通用工具 ----------
  function h(tag, attrs, children) {
    var el = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      if (k === 'class') el.className = attrs[k];
      else if (k === 'html') el.innerHTML = attrs[k];
      else if (k.indexOf('on') === 0) el.addEventListener(k.slice(2).toLowerCase(), attrs[k]);
      else if (attrs[k] !== null && attrs[k] !== undefined) el.setAttribute(k, attrs[k]);
    }
    if (children) (Array.isArray(children) ? children : [children]).forEach(function (c) {
      if (c === null || c === undefined) return;
      el.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);
    });
    return el;
  }
  function money(v) { return '¥' + (Number(v) || 0).toFixed(2); }
  function ratio(v) { return (v === 0 || v === undefined || v === null) ? '—' : (Math.round(Number(v) * 10000) / 10000); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function toast(msg, type) {
    var t = h('div', { class: 'toast ' + (type || '') }, msg);
    document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 2400);
  }
  function curMonth() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
  }
  var CH_MAP = {}, CH_LOADED = false;
  function chName(id) { return CH_MAP[id] || ('渠道' + id); }
  function ensureChannels() {
    if (CH_LOADED) return Promise.resolve();
    return fetch('/api/channel/?p=1&page_size=500', { credentials: 'include', headers: { 'TokenMis-User': String(SELF_ID) } })
      .then(function (r) { return r.json(); }).then(function (j) {
        var d = (j.data && (j.data.items || j.data)) || [];
        (Array.isArray(d) ? d : []).forEach(function (c) { CH_MAP[c.id] = c.name || ('渠道' + c.id); });
      }).catch(function () {}).then(function () { CH_LOADED = true; });
  }
  function fillChannelSel(sel, cur) {
    sel.innerHTML = '';
    sel.appendChild(h('option', { value: '0' }, '全部渠道（兜底）'));
    Object.keys(CH_MAP).map(Number).sort(function (a, b) { return a - b; }).forEach(function (id) {
      sel.appendChild(h('option', { value: String(id) }, CH_MAP[id] + ' (ID:' + id + ')'));
    });
    sel.value = String(cur || 0);
  }
  function api(path, opts) {
    opts = opts || {};
    var headers = { 'Content-Type': 'application/json', 'TokenMis-User': String(SELF_ID) };
    return fetch(API + path, {
      method: opts.method || 'GET',
      credentials: 'include',
      headers: headers,
      body: opts.body ? JSON.stringify(opts.body) : undefined
    }).then(function (r) { return r.json(); }).then(function (j) {
      if (j && j.success === false) throw new Error(j.message || '请求失败');
      return j.data;
    });
  }
  function setState(node, msg, isErr) {
    node.innerHTML = '';
    node.appendChild(h('div', { class: 'state-box' + (isErr ? ' err' : '') }, msg));
  }

  var app = document.getElementById('app');

  // ---------- 利润报表表格渲染 (admin/self 共用) ----------
  function renderReportTable(rep) {
    var wrap = h('div');
    if (!rep || (!rep.rows || rep.rows.length === 0)) {
      wrap.appendChild(h('div', { class: 'state-box' }, '该月暂无已设分销折扣模型的消费数据'));
    } else {
      var cols = ['月份', '客户', '模型', '渠道', '牌价额', '客户折扣', '客户收入', '分销商折扣', '分销商成本', '利润'];
      var thead = h('thead', null, h('tr', null, cols.map(function (c, i) {
        return h('th', i >= 4 ? { class: 'num' } : null, c);
      })));
      var tbody = h('tbody');
      function rowCells(r, cls) {
        var profitCls = 'num ' + (r.profit >= 0 ? 'profit-pos' : 'profit-neg');
        return h('tr', cls ? { class: cls } : null, [
          h('td', null, r.month || ''),
          h('td', null, r.customer_name || ''),
          h('td', null, r.model_name || ''),
          h('td', null, r.model_name ? (r.channel_id ? (r.channel_name || ('渠道' + r.channel_id)) : '全部渠道') : ''),
          h('td', { class: 'num' }, money(r.list_amount)),
          h('td', { class: 'num' }, ratio(r.customer_ratio)),
          h('td', { class: 'num' }, money(r.revenue)),
          h('td', { class: 'num' }, ratio(r.distributor_ratio)),
          h('td', { class: 'num' }, money(r.cost)),
          h('td', { class: profitCls }, money(r.profit))
        ]);
      }
      // 明细按客户分组，穿插小计行
      var lastCust = null;
      rep.rows.forEach(function (r) {
        if (lastCust !== null && r.customer_user_id !== lastCust) {
          var sub = (rep.subtotals || []).filter(function (s) { return s.customer_user_id === lastCust; })[0];
          if (sub) tbody.appendChild(rowCells(sub, 'subtotal'));
        }
        tbody.appendChild(rowCells(r));
        lastCust = r.customer_user_id;
      });
      if (lastCust !== null) {
        var subLast = (rep.subtotals || []).filter(function (s) { return s.customer_user_id === lastCust; })[0];
        if (subLast) tbody.appendChild(rowCells(subLast, 'subtotal'));
      }
      if (rep.total) tbody.appendChild(rowCells(rep.total, 'total'));
      var table = h('table', null, [thead, tbody]);
      wrap.appendChild(table);
    }
    // 客户月度收入列表
    if (rep && rep.customer_monthly_revenue && rep.customer_monthly_revenue.length) {
      wrap.appendChild(h('h2', { style: 'margin-top:22px;' }, '客户收入（按月，含全部模型）'));
      var mcols = ['客户', '月份', '收入'];
      var mt = h('table', null, [
        h('thead', null, h('tr', null, mcols.map(function (c, i) { return h('th', i === 2 ? { class: 'num' } : null, c); }))),
        h('tbody', null, rep.customer_monthly_revenue.map(function (m) {
          return h('tr', null, [h('td', null, m.customer_name), h('td', null, m.month), h('td', { class: 'num' }, money(m.revenue))]);
        }))
      ]);
      wrap.appendChild(mt);
    }
    return wrap;
  }

  // ================= 管理员视图 =================
  function renderAdmin(profile) {
    app.innerHTML = '';
    var distributors = [];
    var curDid = 0;
    var curTab = 'discounts';

    var card = h('div', { class: 'card' });
    app.appendChild(card);

    // 顶部：分销商选择 + 新增
    var sel = h('select', { id: 'dist-sel', style: 'min-width:240px;', onchange: function (e) { curDid = Number(e.target.value); loadTab(); } });
    var newUid = h('input', { type: 'text', placeholder: '用户ID', style: 'width:90px;' });
    var newRemark = h('input', { type: 'text', placeholder: '备注', style: 'width:140px;' });
    var addBtn = h('button', { class: 'btn ghost', onclick: function () {
      var uid = Number(newUid.value);
      if (!uid) { toast('请输入用户ID', 'err'); return; }
      api('/distributors', { method: 'POST', body: { user_id: uid, remark: newRemark.value } })
        .then(function () { toast('已指定分销商', 'ok'); newUid.value = ''; newRemark.value = ''; loadDistributors(); })
        .catch(function (e) { toast(e.message, 'err'); });
    } }, '指定为分销商');

    card.appendChild(h('div', { class: 'toolbar' }, [
      h('div', { class: 'field' }, [h('label', null, '选择分销商'), sel]),
      h('div', { class: 'field' }, [h('label', null, '新增分销商用户ID'), newUid]),
      h('div', { class: 'field' }, [h('label', null, '备注'), newRemark]),
      addBtn
    ]));

    // tabs
    var tabsDef = [['discounts', '模型折扣'], ['customers', '发展客户'], ['report', '利润报表']];
    var tabBar = h('div', { class: 'tabs' });
    tabsDef.forEach(function (t) {
      tabBar.appendChild(h('button', { class: 'tab' + (t[0] === curTab ? ' active' : ''), 'data-tab': t[0], onclick: function (e) {
        curTab = t[0];
        Array.prototype.forEach.call(tabBar.children, function (b) { b.className = 'tab' + (b.getAttribute('data-tab') === curTab ? ' active' : ''); });
        loadTab();
      } }, t[1]));
    });
    card.appendChild(tabBar);

    var panel = h('div', { id: 'admin-panel' });
    card.appendChild(panel);

    function loadDistributors() {
      return api('/distributors').then(function (list) {
        distributors = list || [];
        sel.innerHTML = '';
        // 默认不选中任何分销商：首项为占位提示，需手动选择
        sel.appendChild(h('option', { value: '0' }, distributors.length ? '请选择分销商' : '（暂无分销商）'));
        distributors.forEach(function (d) {
          sel.appendChild(h('option', { value: d.user_id }, d.username + ' (ID:' + d.user_id + ', 客户' + (d.customer_count || 0) + ')'));
        });
        if (curDid && !distributors.some(function (d) { return d.user_id === curDid; })) curDid = 0;
        sel.value = String(curDid || 0);
        loadTab();
      }).catch(function (e) { setState(panel, '加载分销商失败：' + e.message, true); });
    }

    function loadTab() {
      if (!curDid) { setState(panel, '请先选择分销商'); return; }
      if (curTab === 'discounts') loadDiscounts();
      else if (curTab === 'customers') loadCustomers();
      else loadReport();
    }

    // ---- Tab: 模型折扣 ----
    function loadDiscounts() {
      setState(panel, '加载中…');
      api('/discounts?distributor_user_id=' + curDid).then(function (list) {
        return ensureChannels().then(function () { return list; });
      }).then(function (list) {
        panel.innerHTML = '';
        // 新增/编辑表单
        var mChan = h('select', { style: 'width:170px;' });
        fillChannelSel(mChan, 0);
        var mModel = h('input', { type: 'text', placeholder: '模型名称', style: 'width:280px;' });
        var mRatio = h('input', { type: 'number', step: '0.0001', min: '0', placeholder: '折扣(0-1)', style: 'width:110px;' });
        var mRemark = h('input', { type: 'text', placeholder: '备注', style: 'width:160px;' });
        var saveBtn = h('button', { class: 'btn', onclick: function () {
          var mn = mModel.value.trim(), r = Number(mRatio.value);
          if (!mn) { toast('请输入模型名称', 'err'); return; }
          if (!(r > 0 && r <= 10)) { toast('折扣需在 (0,10] 区间', 'err'); return; }
          api('/discounts', { method: 'POST', body: { distributor_user_id: curDid, channel_id: Number(mChan.value) || 0, model_name: mn, ratio: r, remark: mRemark.value } })
            .then(function () { toast('已保存', 'ok'); loadDiscounts(); loadDistributorsSilent(); })
            .catch(function (e) { toast(e.message, 'err'); });
        } }, '保存折扣');
        panel.appendChild(h('div', { class: 'toolbar' }, [
          h('div', { class: 'field' }, [h('label', null, '渠道'), mChan]),
          h('div', { class: 'field' }, [h('label', null, '模型名称'), mModel]),
          h('div', { class: 'field' }, [h('label', null, '折扣率'), mRatio]),
          h('div', { class: 'field' }, [h('label', null, '备注'), mRemark]),
          saveBtn
        ]));
        panel.appendChild(h('div', { class: 'muted', style: 'margin-bottom:12px;' }, '折扣率填写小数，如 0.6 表示牌价的 60%。渠道指定折扣适用的渠道：选具体渠道时仅该渠道的消费按此折扣核算，「全部渠道」为兜底折扣。此折扣仅用于利润报表核算，不影响客户实际扣费。'));

        var t = h('table', null, [
          h('thead', null, h('tr', null, [h('th', null, '渠道'), h('th', null, '模型'), h('th', { class: 'num' }, '折扣率'), h('th', null, '备注'), h('th', null, '更新时间'), h('th', null, '操作')])),
          h('tbody', null, (list || []).map(function (d) {
            return h('tr', null, [
              h('td', null, d.channel_id ? chName(d.channel_id) : '全部渠道'),
              h('td', null, d.model_name),
              h('td', { class: 'num' }, ratio(d.ratio)),
              h('td', null, d.remark || ''),
              h('td', null, (d.updated_at || '').replace('T', ' ').slice(0, 19)),
              h('td', null, h('button', { class: 'btn sm danger', onclick: function () {
                if (!confirm('确认删除该模型折扣？')) return;
                api('/discounts/' + d.id, { method: 'DELETE' }).then(function () { toast('已删除', 'ok'); loadDiscounts(); }).catch(function (e) { toast(e.message, 'err'); });
              } }, '删除'))
            ]);
          }))
        ]);
        if (!(list || []).length) t.appendChild(h('tbody', null, h('tr', null, h('td', { colspan: '6', class: 'muted' }, '暂无折扣设置'))));
        panel.appendChild(t);
      }).catch(function (e) { setState(panel, '加载失败：' + e.message, true); });
    }

    // ---- Tab: 发展客户 ----
    function loadCustomers() {
      setState(panel, '加载中…');
      api('/customers?distributor_user_id=' + curDid).then(function (list) {
        panel.innerHTML = '';
        // 绑定客户：搜索框
        var searchInput = h('input', { type: 'text', placeholder: '搜索用户ID/用户名/邮箱/手机号', style: 'width:320px;' });
        var results = h('div', { class: 'search-results hidden' });
        var picked = { id: 0, name: '' };
        var pickedLabel = h('span', { class: 'tag gray' }, '未选择');
        var remarkInput = h('input', { type: 'text', placeholder: '绑定备注', style: 'width:160px;' });
        var timer = null;
        searchInput.addEventListener('input', function () {
          clearTimeout(timer);
          var kw = searchInput.value.trim();
          if (!kw) { results.className = 'search-results hidden'; return; }
          timer = setTimeout(function () {
            fetch('/api/user/search?keyword=' + encodeURIComponent(kw) + '&page=1&page_size=8', {
              credentials: 'include', headers: { 'TokenMis-User': String(SELF_ID) }
            }).then(function (r) { return r.json(); }).then(function (j) {
              var items = (j.data && j.data.items) || [];
              results.innerHTML = '';
              if (!items.length) { results.appendChild(h('div', { class: 'search-item muted' }, '无匹配用户')); }
              items.forEach(function (it) {
                results.appendChild(h('div', { class: 'search-item', onclick: function () {
                  picked.id = it.id; picked.name = it.username;
                  pickedLabel.textContent = it.username + ' (ID:' + it.id + ')';
                  pickedLabel.className = 'tag';
                  results.className = 'search-results hidden';
                  searchInput.value = '';
                } }, [h('span', null, it.display_name || it.username), h('span', { class: 'uid' }, 'ID:' + it.id + ' @' + it.username)]));
              });
              results.className = 'search-results';
            }).catch(function () {});
          }, 300);
        });
        var bindBtn = h('button', { class: 'btn', onclick: function () {
          if (!picked.id) { toast('请先搜索并选择客户', 'err'); return; }
          api('/customers', { method: 'POST', body: { distributor_user_id: curDid, customer_user_id: picked.id, remark: remarkInput.value } })
            .then(function () { toast('已绑定客户', 'ok'); picked = { id: 0, name: '' }; pickedLabel.textContent = '未选择'; pickedLabel.className = 'tag gray'; remarkInput.value = ''; loadCustomers(); loadDistributorsSilent(); })
            .catch(function (e) { toast(e.message, 'err'); });
        } }, '绑定客户');
        panel.appendChild(h('div', { class: 'toolbar' }, [
          h('div', { class: 'field search-box' }, [h('label', null, '搜索候选客户'), searchInput, results]),
          h('div', { class: 'field' }, [h('label', null, '已选'), pickedLabel]),
          h('div', { class: 'field' }, [h('label', null, '备注'), remarkInput]),
          bindBtn
        ]));

        var t = h('table', null, [
          h('thead', null, h('tr', null, [h('th', null, '客户'), h('th', { class: 'num' }, '客户ID'), h('th', null, '备注'), h('th', null, '绑定时间'), h('th', null, '操作')])),
          h('tbody', null, (list || []).map(function (c) {
            return h('tr', null, [
              h('td', null, c.customer_name || ''),
              h('td', { class: 'num' }, c.customer_user_id),
              h('td', null, c.remark || ''),
              h('td', null, c.created_at ? new Date(c.created_at * 1000).toLocaleString('zh-CN') : ''),
              h('td', null, h('button', { class: 'btn sm danger', onclick: function () {
                if (!confirm('确认解绑该客户？')) return;
                api('/customers/' + c.id, { method: 'DELETE' }).then(function () { toast('已解绑', 'ok'); loadCustomers(); loadDistributorsSilent(); }).catch(function (e) { toast(e.message, 'err'); });
              } }, '解绑'))
            ]);
          }))
        ]);
        if (!(list || []).length) t.appendChild(h('tbody', null, h('tr', null, h('td', { colspan: '5', class: 'muted' }, '暂无绑定客户'))));
        panel.appendChild(t);
      }).catch(function (e) { setState(panel, '加载失败：' + e.message, true); });
    }

    // ---- Tab: 利润报表 ----
    function loadReport() {
      panel.innerHTML = '';
      var month = curMonth();
      var monthInput = h('input', { type: 'month', value: month });
      var box = h('div');
      function go() {
        setState(box, '加载中…');
        api('/report?distributor_user_id=' + curDid + '&month=' + (monthInput.value || ''))
          .then(function (rep) { box.innerHTML = ''; box.appendChild(renderReportTable(rep)); })
          .catch(function (e) { setState(box, '加载失败：' + e.message, true); });
      }
      panel.appendChild(h('div', { class: 'toolbar' }, [
        h('div', { class: 'field month-nav' }, [h('label', null, '选择月份'), monthInput]),
        h('button', { class: 'btn', onclick: go }, '查询')
      ]));
      panel.appendChild(box);
      go();
    }

    function loadDistributorsSilent() {
      api('/distributors').then(function (list) {
        distributors = list || [];
        var keep = curDid;
        sel.innerHTML = '';
        sel.appendChild(h('option', { value: '0' }, distributors.length ? '请选择分销商' : '（暂无分销商）'));
        distributors.forEach(function (d) { sel.appendChild(h('option', { value: d.user_id }, d.username + ' (ID:' + d.user_id + ', 客户' + (d.customer_count || 0) + ')')); });
        sel.value = String(keep || 0);
      }).catch(function () {});
    }

    loadDistributors();
  }

  // ================= 分销商自用只读视图 =================
  function renderSelf(profile) {
    app.innerHTML = '';
    var monthInput = h('input', { type: 'month', value: curMonth() });

    // 客户与折扣（只读）
    var custCard = h('div', { class: 'card' });
    custCard.appendChild(h('h2', null, '我发展的客户'));
    var custBox = h('div');
    custCard.appendChild(custBox);
    app.appendChild(custCard);

    // 利润报表
    var repCard = h('div', { class: 'card' });
    repCard.appendChild(h('h2', null, '利润报表'));
    repCard.appendChild(h('div', { class: 'toolbar' }, [
      h('div', { class: 'field month-nav' }, [h('label', null, '选择月份'), monthInput]),
      h('button', { class: 'btn', onclick: loadRep }, '查询')
    ]));
    var repBox = h('div');
    repCard.appendChild(repBox);
    app.appendChild(repCard);

    function loadCust() {
      setState(custBox, '加载中…');
      api('/self/customers').then(function (list) {
        custBox.innerHTML = '';
        if (!list || !list.length) { setState(custBox, '暂无绑定客户'); return; }
        var grid = h('div', { class: 'grid-cust' });
        list.forEach(function (c) {
          var lines = (c.discounts || []).map(function (d) {
            return h('div', { class: 'disc-line' }, [h('span', null, (d.channel_id ? ('渠道' + d.channel_id + ' · ') : '全部渠道 · ') + d.model_name), h('span', null, '折扣 ' + ratio(d.ratio))]);
          });
          if (!lines.length) lines = [h('div', { class: 'disc-line muted' }, '该客户暂无模型折扣')];
          grid.appendChild(h('div', { class: 'cust-card' }, [
            h('div', { class: 'ch' }, [h('span', null, c.customer_name || ('客户' + c.customer_user_id)), h('span', { class: 'tag gray' }, 'ID:' + c.customer_user_id)]),
            h('div', { class: 'muted', style: 'margin-bottom:6px;' }, '客户模型折扣（取自用户模型折扣）：')
          ].concat(lines)));
        });
        custBox.appendChild(grid);
      }).catch(function (e) { setState(custBox, '加载失败：' + e.message, true); });
    }
    function loadRep() {
      setState(repBox, '加载中…');
      api('/self/report?month=' + (monthInput.value || '')).then(function (rep) {
        repBox.innerHTML = ''; repBox.appendChild(renderReportTable(rep));
      }).catch(function (e) { setState(repBox, '加载失败：' + e.message, true); });
    }
    loadCust(); loadRep();
  }

  // ================= 入口 =================
  function boot() {
    if (!SELF_ID) { setState(app, '未登录或登录状态失效，请返回控制台重新登录。', true); return; }
    api('/self/profile').then(function (p) {
      if (p.is_admin) renderAdmin(p);
      else if (p.is_distributor) renderSelf(p);
      else setState(app, '无权限：分销管理仅对管理员和分销商开放。如需成为分销商请联系管理员。', true);
    }).catch(function (e) {
      setState(app, '加载失败：' + e.message + '（请确认已登录）', true);
    });
  }
  boot();
})();
