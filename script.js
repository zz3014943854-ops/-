/* ================================================================
   同路搭子 V0 — 数据 & 逻辑层
   所有数据存储在 localStorage，无后端依赖
   ================================================================ */

// ── 数据层 ──────────────────────────────────────────────────────
const STORAGE_KEY = 'carpool_data';

function loadData() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw) return JSON.parse(raw);
  // 首次加载：写入假数据
  const seed = getSeedData();
  saveData(seed);
  return seed;
}

function saveData(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function getSeedData() {
  const now = Date.now();
  const h = (d, t) => new Date(d + 'T' + t).getTime();
  const today = new Date().toISOString().slice(0, 10);
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);

  return {
    currentUser: null,  // { id, nickname, inviteCode }
    inviteCodes: ['TONGXUE2024', 'CAMPUS666', 'PINTEST01', 'BETA2024', 'TESTER01'],
    usedInviteCodes: {},  // { 'TONGXUE2024': 'u_xxx' }
    nextId: 100,
    trips: [
      {
        id: '1', departureTime: h(today, '18:30'), departurePlace: '学校正门',
        destination: '武汉站（高铁站）', publisherGender: 'female',
        neededCount: 2, companionRequirement: '仅女生', contact: 'xiaomei@wechat',
        note: '仅女生，准时出发，AA分摊', status: 'recruiting',
        publisherId: 'u1', publisherName: '小美',
        createdAt: now - 3600000
      },
      {
        id: '2', departureTime: h(today, '16:00'), departurePlace: '南苑宿舍楼下',
        destination: '天河机场', publisherGender: 'male',
        neededCount: 1, companionRequirement: '不限', contact: '13800001111',
        note: '赶飞机，行李不多', status: 'recruiting',
        publisherId: 'u2', publisherName: '大刘',
        createdAt: now - 7200000
      },
      {
        id: '3', departureTime: h(tomorrow, '10:00'), departurePlace: '北门公交站',
        destination: '光谷广场', publisherGender: 'hidden',
        neededCount: 3, companionRequirement: '同校即可', contact: 'zhang@wechat',
        note: '下课一起走', status: 'recruiting',
        publisherId: 'u3', publisherName: '小张同学',
        createdAt: now - 18000000
      },
      {
        id: '4', departureTime: h(today, '08:30'), departurePlace: '东区食堂',
        destination: '武昌火车站', publisherGender: 'male',
        neededCount: 0, companionRequirement: '不限', contact: '13811112222',
        note: '已满，谢谢', status: 'full',
        publisherId: 'u4', publisherName: '阿强',
        createdAt: now - 86400000
      },
      {
        id: '5', departureTime: h('2026-06-08', '21:00'), departurePlace: '图书馆',
        destination: '汉口站', publisherGender: 'female',
        neededCount: 1, companionRequirement: '仅女生', contact: '13833334444',
        note: '晚自习结束走', status: 'expired',
        publisherId: 'u5', publisherName: '思思',
        createdAt: now - 259200000
      }
    ],
    applications: [
      { id: 'a1', tripId: '1', nickname: '小鹿', gender: 'female', description: '我也是女生，同去武汉站', contact: 'lulu@wechat', status: 'pending', applicantId: 'ua1', createdAt: now - 1800000 },
      { id: 'a2', tripId: '1', nickname: '阿杰', gender: 'male', description: '赶高铁，时间合适', contact: '13822223333', status: 'pending', applicantId: 'ua2', createdAt: now - 900000 },
      { id: 'a3', tripId: '2', nickname: '圆圆', gender: 'female', description: '同去机场，一个人', contact: 'yy@wechat', status: 'approved', applicantId: 'ua3', createdAt: now - 3600000 }
    ],
    reports: [
      { id: 'r1', tripId: '4', reason: '垃圾广告信息', detail: '发布内容与拼车无关', createdAt: now - 43200000, status: 'pending' }
    ]
  };
}

// ── 全局状态 ──────────────────────────────────────────────────
let DATA = loadData();
let pageStack = ['home'];   // 页面栈，用于返回
let currentTripId = null;   // 当前查看的行程 ID
let modalCallback = null;   // 弹窗回调

// ── 页面路由 ──────────────────────────────────────────────────
function goPage(page, params) {
  if (params && params.tripId) currentTripId = params.tripId;
  pageStack.push(page);
  render(page);
}

function goBack() {
  if (pageStack.length <= 1) return;
  pageStack.pop();
  const prev = pageStack[pageStack.length - 1];
  render(prev);
}

function render(page) {
  const main = document.getElementById('main-content');
  const backBtn = document.getElementById('btn-back');
  const title = document.getElementById('header-title');

  // 返回按钮
  if (page === 'home' || page === 'invite') {
    backBtn.classList.remove('show');
  } else {
    backBtn.classList.add('show');
  }

  // 标题
  const titles = {
    home: '同路搭子', trips: '行程列表', publish: '发布行程',
    detail: '行程详情', apply: '申请加入', my: '我的',
    rules: '使用规则', admin: '管理员', invite: '邀请码'
  };
  title.textContent = titles[page] || '同路搭子';

  // 渲染内容
  main.innerHTML = '';
  switch (page) {
    case 'home': renderHome(main); break;
    case 'trips': renderTrips(main); break;
    case 'publish': renderPublish(main); break;
    case 'detail': renderDetail(main); break;
    case 'apply': renderApply(main); break;
    case 'my': renderMy(main); break;
    case 'rules': renderRules(main); break;
    case 'admin': renderAdmin(main); break;
    case 'invite': renderInvite(main); break;
  }

  window.scrollTo(0, 0);
}

// ── 邀请码验证页 ─────────────────────────────────────────────
function renderInvite(main) {
  main.innerHTML = `
    <div class="home-hero">
      <div class="home-logo">🎫</div>
      <div class="home-title">测试邀请</div>
      <div class="home-subtitle">输入邀请码进入测试版</div>
    </div>
    <div style="padding:0 16px;">
      <div class="form-group">
        <input class="form-input" id="invite-code-input" type="text" placeholder="请输入邀请码" autocomplete="off" style="text-align:center;font-size:18px;letter-spacing:4px;text-transform:uppercase;">
      </div>
      <button class="btn btn-primary btn-block" onclick="verifyInviteCode()" style="margin-top:8px;">进入测试版</button>
      <p style="text-align:center;font-size:12px;color:var(--gray-400);margin-top:12px;">
        没有邀请码？请联系管理员获取
      </p>
      <p style="text-align:center;margin-top:24px;">
        <a href="javascript:void(0)" onclick="goPage('admin')" style="color:var(--gray-400);font-size:12px;">管理员入口</a>
        <span style="color:var(--gray-200);margin:0 6px;">|</span>
        <a href="javascript:void(0)" onclick="goPage('rules')" style="color:var(--gray-400);font-size:12px;">使用规则</a>
      </p>
    </div>
  `;
}

function verifyInviteCode() {
  const code = document.getElementById('invite-code-input').value.trim().toUpperCase();
  if (!code) { showToast('请输入邀请码', 'warn'); return; }

  // 检查邀请码是否存在
  if (!DATA.inviteCodes.includes(code)) {
    showToast('邀请码无效', 'error'); return;
  }

  // 检查是否已被使用
  if (DATA.usedInviteCodes[code]) {
    showToast('该邀请码已被使用', 'error'); return;
  }

  // 邀请码有效，设置昵称
  const nickname = prompt('邀请码验证通过！\n请设置你的昵称：');
  if (!nickname || !nickname.trim()) return;

  const userId = 'u_' + Date.now();
  DATA.currentUser = { id: userId, nickname: nickname.trim(), inviteCode: code };
  DATA.usedInviteCodes[code] = userId;
  saveData(DATA);
  showToast('欢迎加入测试！', 'success');
  pageStack = ['home'];
  render('home');
}

// ── 首页 ──────────────────────────────────────────────────────
function renderHome(main) {
  const uname = DATA.currentUser ? DATA.currentUser.nickname : '同学';
  main.innerHTML = `
    <div class="home-hero">
      <div class="home-logo">🚗</div>
      <div class="home-title">同路搭子</div>
      <div class="home-subtitle">同校同路，正规打车，AA 分摊</div>
      <div style="font-size:13px;color:var(--gray-400);">你好，${escHtml(uname)} 👋</div>
    </div>
    <div class="home-menu">
      <button class="btn btn-primary" onclick="goPage('trips')">
        <span class="menu-icon">📋</span> 查看行程
      </button>
      <button class="btn btn-outline" onclick="ensureUser(() => goPage('publish'))">
        <span class="menu-icon">✏️</span> 发布行程
      </button>
      <button class="btn btn-outline" onclick="ensureUser(() => goPage('my'))">
        <span class="menu-icon">👤</span> 我的申请
      </button>
      <button class="btn btn-gray" onclick="goPage('rules')">
        <span class="menu-icon">📖</span> 使用规则
      </button>
    </div>
    <div class="home-rules-link" onclick="goPage('rules')">
      使用前请阅读规则 → 保障出行安全
    </div>
    <div style="text-align:center;margin-top:16px;font-size:12px;color:var(--gray-400);">
      <a href="javascript:void(0)" onclick="logout()" style="color:var(--gray-400);">退出登录</a>
    </div>
  `;
}

// ── 行程列表 ──────────────────────────────────────────────────
function renderTrips(main) {
  const trips = DATA.trips.filter(t => t.status !== 'expired' && t.status !== 'cancelled');
  const expired = DATA.trips.filter(t => t.status === 'expired' || t.status === 'cancelled');

  let html = `<div class="filter-bar">
    <span class="filter-chip active" onclick="filterTrips('all',this)">全部</span>
    <span class="filter-chip" onclick="filterTrips('recruiting',this)">招募中</span>
    <span class="filter-chip" onclick="filterTrips('仅女生',this)">仅女生</span>
    <span class="filter-chip" onclick="filterTrips('仅男生',this)">仅男生</span>
  </div><div id="trip-list">`;

  if (trips.length === 0) {
    html += `<div class="empty-state"><div class="empty-icon">📭</div><p>暂无行程</p></div>`;
  } else {
    trips.forEach(t => { html += tripCardHTML(t); });
  }

  if (expired.length > 0) {
    html += `<p style="color:var(--gray-400);font-size:13px;margin:16px 0 8px;">已过期</p>`;
    expired.forEach(t => { html += tripCardHTML(t); });
  }

  html += `</div>`;
  main.innerHTML = html;
}

function tripCardHTML(t) {
  const time = new Date(t.departureTime);
  const dateStr = `${time.getMonth()+1}/${time.getDate()} ${time.getHours().toString().padStart(2,'0')}:${time.getMinutes().toString().padStart(2,'0')}`;
  const statusMap = { recruiting: ['recruiting','招募中'], full: ['full','已满'], expired: ['expired','已过期'], cancelled: ['expired','已取消'] };
  const [statusClass, statusText] = statusMap[t.status] || ['expired', '已过期'];
  const genderTag = t.publisherGender === 'female'
    ? '<span class="tag female">♀ 女</span>'
    : t.publisherGender === 'male'
      ? '<span class="tag male">♂ 男</span>'
      : '<span class="tag">性别不公开</span>';
  const reqTag = t.companionRequirement !== '不限'
    ? `<span class="tag">${t.companionRequirement}</span>` : '';

  return `
    <div class="trip-card" onclick="goPage('detail',{tripId:'${t.id}'})">
      <div class="tc-top">
        <span class="tc-time">${dateStr}</span>
        <span class="tc-status ${statusClass}">${statusText}</span>
      </div>
      <div class="tc-route">
        ${escHtml(t.departurePlace)} <span class="arrow">→</span> ${escHtml(t.destination)}
      </div>
      <div class="tc-tags">
        ${genderTag}
        ${reqTag}
        <span class="tag">还缺 ${t.neededCount} 人</span>
      </div>
    </div>`;
}

function filterTrips(type, el) {
  document.querySelectorAll('.filter-chip').forEach(c => c.classList.remove('active'));
  el.classList.add('active');
  const list = document.getElementById('trip-list');
  const trips = DATA.trips;
  let filtered = type === 'all' ? trips.filter(t => t.status !== 'cancelled')
    : type === 'recruiting' ? trips.filter(t => t.status === 'recruiting')
    : trips.filter(t => t.companionRequirement === type && t.status === 'recruiting');
  let html = '';
  if (filtered.length === 0) {
    html = `<div class="empty-state"><div class="empty-icon">📭</div><p>暂无符合条件的行程</p></div>`;
  } else {
    filtered.forEach(t => { html += tripCardHTML(t); });
  }
  list.innerHTML = html;
}

// ── 发布行程 ──────────────────────────────────────────────────
function renderPublish(main) {
  main.innerHTML = `
    <form id="publish-form" onsubmit="submitPublish(event)">
      <div class="form-group">
        <label class="form-label">出发时间 <span class="required">*</span></label>
        <input class="form-input" type="datetime-local" id="pub-time" required>
      </div>
      <div class="form-group">
        <label class="form-label">出发地点 <span class="required">*</span></label>
        <input class="form-input" type="text" id="pub-from" placeholder="如：学校正门、南苑宿舍楼下" required>
      </div>
      <div class="form-group">
        <label class="form-label">目的地 <span class="required">*</span></label>
        <input class="form-input" type="text" id="pub-to" placeholder="如：武汉站、天河机场" required>
      </div>
      <div class="form-group">
        <label class="form-label">我的性别</label>
        <div class="radio-group" id="pub-gender">
          <div class="radio-item" onclick="selectRadio(this,'pub-gender','female')">♀ 女</div>
          <div class="radio-item selected" onclick="selectRadio(this,'pub-gender','hidden')">不公开</div>
          <div class="radio-item" onclick="selectRadio(this,'pub-gender','male')">♂ 男</div>
        </div>
      </div>
      <div class="form-group">
        <label class="form-label">还缺人数 <span class="required">*</span></label>
        <select class="form-select" id="pub-need">
          <option value="1">1 人</option><option value="2" selected>2 人</option>
          <option value="3">3 人</option><option value="4">4 人</option>
        </select>
      </div>
      <div class="form-group">
        <label class="form-label">同行要求</label>
        <div class="radio-group" id="pub-require">
          <div class="radio-item selected" onclick="selectRadio(this,'pub-require','不限')">不限</div>
          <div class="radio-item" onclick="selectRadio(this,'pub-require','仅女生')">仅女生</div>
          <div class="radio-item" onclick="selectRadio(this,'pub-require','仅男生')">仅男生</div>
          <div class="radio-item" onclick="selectRadio(this,'pub-require','同校即可')">同校即可</div>
        </div>
      </div>
      <div class="form-group">
        <label class="form-label">联系方式（默认不公开）</label>
        <input class="form-input" type="text" id="pub-contact" placeholder="手机号或微信号" required>
        <div style="font-size:12px;color:var(--gray-400);margin-top:4px;">仅对方申请被你同意后才显示</div>
      </div>
      <div class="form-group">
        <label class="form-label">备注</label>
        <textarea class="form-textarea" id="pub-note" maxlength="30" placeholder="如：仅女生，准时出发，AA分摊" oninput="updateCharCount(this,'pub-note-count')"></textarea>
        <div class="char-count"><span id="pub-note-count">0</span>/30</div>
      </div>
      <button type="submit" class="btn btn-primary btn-block">发布行程</button>
    </form>
  `;
}

function selectRadio(el, groupId, value) {
  const parent = document.getElementById(groupId);
  parent.querySelectorAll('.radio-item').forEach(r => r.classList.remove('selected'));
  el.classList.add('selected');
  el.dataset.value = value;
}

function getRadioValue(groupId) {
  const parent = document.getElementById(groupId);
  const sel = parent.querySelector('.radio-item.selected');
  return sel ? sel.dataset.value : '不限';
}

function submitPublish(e) {
  e.preventDefault();
  const timeVal = document.getElementById('pub-time').value;
  const from = document.getElementById('pub-from').value.trim();
  const to = document.getElementById('pub-to').value.trim();
  const gender = getRadioValue('pub-gender');
  const need = parseInt(document.getElementById('pub-need').value);
  const require = getRadioValue('pub-require');
  const contact = document.getElementById('pub-contact').value.trim();
  const note = document.getElementById('pub-note').value.trim();

  if (!timeVal || !from || !to || !contact) {
    showToast('请填写所有必填项', 'warn'); return;
  }
  if (note.length > 30) { showToast('备注最多30字', 'warn'); return; }

  const trip = {
    id: String(DATA.nextId++),
    departureTime: new Date(timeVal).getTime(),
    departurePlace: from,
    destination: to,
    publisherGender: gender,
    neededCount: need,
    companionRequirement: require,
    contact: contact,
    note: note,
    status: 'recruiting',
    publisherId: DATA.currentUser.id,
    publisherName: DATA.currentUser.nickname,
    createdAt: Date.now()
  };
  DATA.trips.unshift(trip);
  saveData(DATA);
  showToast('发布成功！', 'success');
  pageStack = ['home', 'trips'];
  render('trips');
}

function updateCharCount(input, countId) {
  document.getElementById(countId).textContent = input.value.length;
}

// ── 行程详情 ──────────────────────────────────────────────────
function renderDetail(main) {
  const t = DATA.trips.find(tr => tr.id === currentTripId);
  if (!t) { main.innerHTML = '<p>行程不存在或已删除</p>'; return; }

  const time = new Date(t.departureTime);
  const timeStr = `${time.getFullYear()}/${time.getMonth()+1}/${time.getDate()} ${time.getHours().toString().padStart(2,'0')}:${time.getMinutes().toString().padStart(2,'0')}`;
  const genderText = t.publisherGender === 'female' ? '女' : t.publisherGender === 'male' ? '男' : '不公开';
  const statusMap = { recruiting: '招募中', full: '已满', expired: '已过期', cancelled: '已取消' };
  const statusText = statusMap[t.status] || t.status;
  const canApply = t.status === 'recruiting' && (!DATA.currentUser || t.publisherId !== DATA.currentUser.id);
  const isOwner = DATA.currentUser && t.publisherId === DATA.currentUser.id;
  const canManage = isOwner && (t.status === 'recruiting' || t.status === 'full');

  const statusCls = t.status === 'recruiting' ? 'recruiting' : t.status === 'full' ? 'full' : t.status === 'cancelled' ? 'expired' : 'expired';

  main.innerHTML = `
    <div class="detail-section"><h3>出发时间</h3><div class="val">${timeStr}</div></div>
    <div class="detail-section"><h3>出发地点</h3><div class="val">${escHtml(t.departurePlace)}</div></div>
    <div class="detail-section"><h3>目的地</h3><div class="val">${escHtml(t.destination)}</div></div>
    <div class="detail-section"><h3>发布者性别</h3><div class="val">${genderText}</div></div>
    <div class="detail-section"><h3>同行要求</h3><div class="val">${t.companionRequirement}</div></div>
    <div class="detail-section"><h3>还缺人数</h3><div class="val">${t.neededCount} 人</div></div>
    <div class="detail-section"><h3>备注</h3><div class="val">${escHtml(t.note || '无')}</div></div>
    <div class="detail-section"><h3>状态</h3><div class="val"><span class="tc-status ${statusCls}">${statusText}</span></div></div>
    <div class="detail-notice">
      ⚠️ 费用方式：AA 分摊正规网约车/出租车费用<br>
      ⚠️ 本平台不参与线下运输，请自行核实对方身份<br>
      ⚠️ 联系方式在对方同意申请后才会显示
    </div>
    <div class="detail-actions">
      ${canApply
        ? `<button class="btn btn-primary btn-block" onclick="ensureUser(() => goPage('apply',{tripId:'${t.id}'}))">申请加入</button>`
        : (isOwner
          ? `<button class="btn btn-gray btn-block" disabled>这是你发布的行程</button>`
          : `<button class="btn btn-gray btn-block" disabled>${t.status === 'full' ? '已满员' : t.status === 'cancelled' ? '已取消' : '已过期'}</button>`)
      }
      <button class="btn btn-danger-outline btn-sm" onclick="reportTrip('${t.id}')">举报</button>
    </div>
    ${canManage ? `
      <div style="margin-top:12px;display:flex;gap:8px;">
        <button class="btn btn-outline btn-sm" onclick="markTripFull('${t.id}')" style="flex:1;">标记已满</button>
        <button class="btn btn-danger-outline btn-sm" onclick="cancelTrip('${t.id}')" style="flex:1;">取消行程</button>
      </div>` : ''}
  `;
}

// ── 举报（增强版：分类弹窗） ──────────────────────────────────
let _reportTripId = null;

function reportTrip(tripId) {
  _reportTripId = tripId;
  const modal = document.getElementById('modal');
  document.getElementById('modal-msg').innerHTML = `
    <div style="text-align:left;">
      <p style="font-weight:600;margin-bottom:12px;">🚨 举报该行程</p>
      <div id="report-cats" style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px;">
        <span class="report-cat" onclick="selectReportCat(this,'虚假信息')">虚假信息</span>
        <span class="report-cat" onclick="selectReportCat(this,'骚扰不适')">骚扰不适</span>
        <span class="report-cat" onclick="selectReportCat(this,'诈骗风险')">诈骗风险</span>
        <span class="report-cat" onclick="selectReportCat(this,'垃圾广告')">垃圾广告</span>
        <span class="report-cat selected" onclick="selectReportCat(this,'其他')">其他</span>
      </div>
      <textarea id="report-detail" class="form-textarea" placeholder="请简要描述举报原因（选填）" style="height:60px;width:100%;"></textarea>
      <input type="hidden" id="report-category" value="其他">
    </div>
  `;
  modal.style.display = 'flex';
  document.getElementById('modal-confirm-btn').textContent = '提交举报';
  modalCallback = submitReport;
}

function selectReportCat(el, cat) {
  document.querySelectorAll('#report-cats .report-cat').forEach(c => c.classList.remove('selected'));
  el.classList.add('selected');
  document.getElementById('report-category').value = cat;
}

function submitReport() {
  const category = document.getElementById('report-category').value;
  const detail = document.getElementById('report-detail').value.trim();
  DATA.reports.push({
    id: 'r' + Date.now(),
    tripId: _reportTripId,
    category: category,
    reason: category,
    detail: detail,
    createdAt: Date.now(),
    status: 'pending'
  });
  saveData(DATA);
  showToast('举报已提交，管理员会审核', 'success');
  _reportTripId = null;
}

// ── 申请加入 ──────────────────────────────────────────────────
function renderApply(main) {
  const t = DATA.trips.find(tr => tr.id === currentTripId);
  if (!t) { main.innerHTML = '<p>行程不存在</p>'; return; }

  const isFemaleOnly = t.companionRequirement === '仅女生';
  const isMaleOnly = t.companionRequirement === '仅男生';

  main.innerHTML = `
    <p style="color:var(--gray-600);font-size:14px;margin-bottom:16px;">
      申请加入：${escHtml(t.departurePlace)} → ${escHtml(t.destination)}
    </p>
    <form id="apply-form" onsubmit="submitApply(event,'${t.id}')">
      <div class="form-group">
        <label class="form-label">你的昵称 <span class="required">*</span></label>
        <input class="form-input" type="text" id="apply-nickname" placeholder="如何称呼你" required>
      </div>
      <div class="form-group">
        <label class="form-label">你的性别</label>
        <div class="radio-group" id="apply-gender">
          <div class="radio-item ${isFemaleOnly?'selected':''}" onclick="selectRadio(this,'apply-gender','female')">♀ 女</div>
          <div class="radio-item ${!isFemaleOnly&&!isMaleOnly?'selected':''}" onclick="selectRadio(this,'apply-gender','hidden')">不公开</div>
          <div class="radio-item ${isMaleOnly?'selected':''}" onclick="selectRadio(this,'apply-gender','male')">♂ 男</div>
        </div>
        ${isFemaleOnly ? '<p style="font-size:12px;color:var(--orange);margin-top:4px;">该行程仅限女生同行</p>' : ''}
        ${isMaleOnly ? '<p style="font-size:12px;color:var(--orange);margin-top:4px;">该行程仅限男生同行</p>' : ''}
      </div>
      <div class="form-group">
        <label class="form-label">简短说明 <span class="required">*</span></label>
        <textarea class="form-textarea" id="apply-desc" maxlength="30" placeholder="如：我也是女生，也去高铁站" required oninput="updateCharCount(this,'apply-desc-count')"></textarea>
        <div class="char-count"><span id="apply-desc-count">0</span>/30</div>
      </div>
      <div class="form-group">
        <label class="form-label">你的联系方式（默认不公开）</label>
        <input class="form-input" type="text" id="apply-contact" placeholder="手机号或微信号" required>
        <div style="font-size:12px;color:var(--gray-400);margin-top:4px;">仅对方同意后才显示</div>
      </div>
      <button type="submit" class="btn btn-primary btn-block">提交申请</button>
    </form>
  `;
}

function submitApply(e, tripId) {
  e.preventDefault();
  const nickname = document.getElementById('apply-nickname').value.trim();
  const gender = getRadioValue('apply-gender');
  const desc = document.getElementById('apply-desc').value.trim();
  const contact = document.getElementById('apply-contact').value.trim();
  if (!nickname || !desc || !contact) { showToast('请填写所有必填项', 'warn'); return; }
  if (desc.length > 30) { showToast('说明最多30字', 'warn'); return; }

  if (!DATA.currentUser) {
    DATA.currentUser = { id: 'u_' + Date.now(), nickname: nickname };
  }

  // 风控1：检查是否已申请过同一行程
  const alreadyApplied = DATA.applications.some(a =>
    a.tripId === tripId && a.applicantId === DATA.currentUser.id
  );
  if (alreadyApplied) { showToast('你已经申请过该行程，请等待发布者审核', 'warn'); return; }

  // 风控2：检查待审核申请数上限（最多5条）
  const pendingCount = DATA.applications.filter(a =>
    a.applicantId === DATA.currentUser.id && a.status === 'pending'
  ).length;
  if (pendingCount >= 5) { showToast('你有太多待审核的申请，请等待结果后再试', 'warn'); return; }

  // 风控3：性别不匹配提醒
  const trip = DATA.trips.find(t => t.id === tripId);
  if (trip) {
    if (trip.companionRequirement === '仅女生' && gender === 'male') {
      showConfirm('该行程仅限女生同行，你选择的性别为男。确定仍要申请吗？', () => doSubmitApply(tripId, nickname, gender, desc, contact));
      return;
    }
    if (trip.companionRequirement === '仅男生' && gender === 'female') {
      showConfirm('该行程仅限男生同行，你选择的性别为女。确定仍要申请吗？', () => doSubmitApply(tripId, nickname, gender, desc, contact));
      return;
    }
  }

  doSubmitApply(tripId, nickname, gender, desc, contact);
}

function doSubmitApply(tripId, nickname, gender, desc, contact) {
  DATA.applications.push({
    id: 'a' + Date.now(),
    tripId: tripId,
    nickname: nickname,
    gender: gender,
    description: desc,
    contact: contact,
    status: 'pending',
    applicantId: DATA.currentUser.id,
    createdAt: Date.now()
  });
  saveData(DATA);
  showToast('申请已提交！', 'success');
  pageStack = ['home', 'my'];
  render('my');
}

// ── 我的发布 / 我的申请 ──────────────────────────────────────
function renderMy(main) {
  if (!DATA.currentUser) {
    main.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">🔐</div>
        <p>请先通过邀请码进入测试版</p>
        <button class="btn btn-primary" onclick="goPage('invite')">输入邀请码</button>
      </div>`;
    return;
  }

  const uid = DATA.currentUser.id;
  const myTrips = DATA.trips.filter(t => t.publisherId === uid);
  const myApps = DATA.applications.filter(a => a.applicantId === uid);

  main.innerHTML = `
    <div class="tabs">
      <div class="tab active" onclick="switchMyTab('publish',this)">我的发布 (${myTrips.length})</div>
      <div class="tab" onclick="switchMyTab('apply',this)">我的申请 (${myApps.length})</div>
    </div>
    <div id="my-tab-content"></div>
    <div style="text-align:center;margin-top:24px;">
      <button class="btn btn-danger-outline btn-sm" onclick="clearMyData()">清空我的数据</button>
    </div>
  `;

  renderMyPublish();
}

function switchMyTab(tab, el) {
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  el.classList.add('active');
  tab === 'publish' ? renderMyPublish() : renderMyApply();
}

function renderMyPublish() {
  const uid = DATA.currentUser.id;
  const myTrips = DATA.trips.filter(t => t.publisherId === uid);
  const container = document.getElementById('my-tab-content');
  if (!container) return;

  if (myTrips.length === 0) {
    container.innerHTML = `<div class="empty-state"><p>你还没有发布行程</p></div>`;
    return;
  }

  let html = '';
  myTrips.forEach(t => {
    const apps = DATA.applications.filter(a => a.tripId === t.id);
    html += `<div class="trip-card">
      <div class="tc-top"><span class="tc-time">${escHtml(t.departurePlace)} → ${escHtml(t.destination)}</span>
      <span class="tc-status ${t.status==='recruiting'?'recruiting':t.status==='cancelled'?'expired':'full'}">${t.status==='recruiting'?'招募中':t.status==='cancelled'?'已取消':'已满'}</span></div>`;

    if (apps.length === 0) {
      html += `<p style="font-size:13px;color:var(--gray-400);">暂无申请</p>`;
    } else {
      html += `<p style="font-size:13px;color:var(--gray-600);margin-bottom:8px;">申请加入的人：</p>`;
      apps.forEach(a => {
        const statusText = a.status === 'pending' ? '待审核' : a.status === 'approved' ? '已同意' : '已拒绝';
        const statusCls = a.status;
        html += `<div class="applicant-card">
          <div class="applicant-info">
            <div class="name">${escHtml(a.nickname)} <span style="font-weight:400;font-size:12px;color:var(--gray-400);">(${a.gender==='female'?'女':a.gender==='male'?'男':'不公开'})</span></div>
            <div class="desc">${escHtml(a.description)}</div>
            ${a.status === 'approved' ? `<div class="contact-reveal" id="contact-${a.id}" onclick="revealContact('${a.id}')" style="cursor:pointer;color:var(--blue);text-decoration:underline;">📞 点击查看对方联系方式</div>` : ''}
            <span class="status-badge ${statusCls}">${statusText}</span>
          </div>
          ${a.status === 'pending' ? `
            <div class="btn-group">
              <button class="btn btn-primary btn-xs" onclick="handleApplication('${a.id}','approved')">同意</button>
              <button class="btn btn-danger-outline btn-xs" onclick="handleApplication('${a.id}','rejected')">拒绝</button>
            </div>` : ''}
        </div>`;
      });
    }
    html += `</div>`;
  });
  container.innerHTML = html;
}

function renderMyApply() {
  const uid = DATA.currentUser.id;
  const myApps = DATA.applications.filter(a => a.applicantId === uid);
  const container = document.getElementById('my-tab-content');
  if (!container) return;

  if (myApps.length === 0) {
    container.innerHTML = `<div class="empty-state"><p>你还没有申请记录</p></div>`;
    return;
  }

  let html = '';
  myApps.forEach(a => {
    const t = DATA.trips.find(tr => tr.id === a.tripId);
    const statusText = a.status === 'pending' ? '待审核' : a.status === 'approved' ? '已同意 ✅' : '已拒绝';
    const statusCls = a.status;
    html += `<div class="trip-card">
      <div style="font-weight:600;margin-bottom:4px;">${t ? escHtml(t.departurePlace) + ' → ' + escHtml(t.destination) : '行程已删除'}</div>
      <div style="font-size:13px;color:var(--gray-600);">我的说明：${escHtml(a.description)}</div>
      <span class="status-badge ${statusCls}">${statusText}</span>
      ${a.status === 'approved' && t ? `<div class="contact-reveal" style="margin-top:4px;color:var(--blue);text-decoration:underline;cursor:pointer;" onclick="revealContact('${a.id}')">📞 点击查看发布者联系方式</div>` : ''}
    </div>`;
  });
  container.innerHTML = html;
}

function handleApplication(appId, newStatus) {
  const app = DATA.applications.find(a => a.id === appId);
  const trip = DATA.trips.find(t => t.id === app.tripId);
  if (!app || !trip) return;

  if (newStatus === 'rejected') {
    showConfirm('确定拒绝该申请吗？', () => {
      app.status = 'rejected';
      saveData(DATA);
      renderMyPublish();
      showToast('已拒绝', 'success');
    });
    return;
  }

  if (newStatus === 'approved') {
    showConfirm('同意后双方将看到联系方式，确认同意？', () => {
      app.status = 'approved';
      // 减少所需人数
      if (trip.neededCount > 0) {
        trip.neededCount--;
        if (trip.neededCount <= 0) trip.status = 'full';
      }
      saveData(DATA);
      renderMyPublish();
      showToast('已同意！双方可查看联系方式', 'success');
    });
  }
}

// ── 使用规则 ──────────────────────────────────────────────────
function renderRules(main) {
  main.innerHTML = `
    <div class="rules-content">
      <h2>📋 使用规则</h2>
      <ol>
        <li>本工具仅提供<strong>同校学生拼正规网约车/出租车</strong>的信息发布与联系。</li>
        <li><strong>不提供车辆，不派单，不代收车费，不参与运输</strong>。本平台仅为信息展示工具。</li>
        <li>建议在<strong>学校门口、宿舍楼下、教学楼门口等公共地点</strong>集合上车。</li>
        <li>请<strong>自行核实对方身份</strong>，建议出发前互相确认学生证。</li>
        <li>拼车费用<strong>AA 分摊</strong>，请自行协商支付方式。</li>
        <li>禁止发布<strong>无关内容、负面信息、骚扰信息、广告、代做作业、搭讪内容</strong>。</li>
        <li>禁止发布<strong>顺风车、私家车载客</strong>等非正规网约车/出租车信息。</li>
        <li>发布者应确保行程信息<strong>真实有效</strong>，出发后及时更新状态。</li>
        <li>如发现异常行为，可<strong>举报或取消行程</strong>。</li>
        <li>仅限同校学生使用，校外人员请勿使用。</li>
      </ol>
      <div class="rules-warning">
        ⚠️ <strong>安全提醒：</strong>本平台无法 100% 验证用户身份。请保持警惕，注意人身和财产安全。夜间出行建议结伴，并告知朋友行程信息。
      </div>
    </div>
  `;
}

// ── 管理员页 ──────────────────────────────────────────────────
let adminAuthed = false;

function renderAdmin(main) {
  if (!adminAuthed) {
    main.innerHTML = `
      <div class="admin-login">
        <h3>管理员验证</h3>
        <input class="form-input" id="admin-pwd" type="password" placeholder="输入管理员密码" style="max-width:200px;margin:12px auto;">
        <button class="btn btn-primary" onclick="adminLogin()" style="margin-top:8px;">进入</button>
        <p style="font-size:12px;color:var(--gray-400);margin-top:8px;">V0 原型密码: admin123</p>
        <p style="font-size:12px;color:var(--gray-400);margin-top:4px;">可用邀请码: ${DATA.inviteCodes.slice(0,3).join(' / ')}</p>
      </div>`;
    return;
  }

  const allSensitive = runSensitiveCheck();

  const pendingReports = DATA.reports.filter(r => r.status === 'pending').length;

  main.innerHTML = `
    <div style="display:flex;gap:8px;margin-bottom:12px;font-size:12px;color:var(--gray-600);">
      <span>👥 用户 ${getAllUsers().length}</span>
      <span>|</span>
      <span>📋 行程 ${DATA.trips.filter(t=>t.status==='recruiting').length}</span>
      <span>|</span>
      <span>🚨 举报 ${pendingReports}</span>
    </div>
    <div class="tabs">
      <div class="tab active" onclick="switchAdminTab('trips',this)">行程管理</div>
      <div class="tab" onclick="switchAdminTab('reports',this)">举报 (${DATA.reports.length})</div>
      <div class="tab" onclick="switchAdminTab('alerts',this)">敏感词提醒</div>
      <div class="tab" onclick="switchAdminTab('users',this)">用户列表</div>
      <div class="tab" onclick="switchAdminTab('invites',this)">邀请码</div>
    </div>
    <div id="admin-tab-content"></div>
  `;

  renderAdminTrips(allSensitive);
}

function adminLogin() {
  const pwd = document.getElementById('admin-pwd').value;
  if (pwd === 'admin123') {
    adminAuthed = true;
    showToast('已进入管理模式', 'success');
    render('admin');
  } else {
    showToast('密码错误', 'error');
  }
}

function switchAdminTab(tab, el) {
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  el.classList.add('active');
  if (tab === 'trips') renderAdminTrips();
  else if (tab === 'reports') renderAdminReports();
  else if (tab === 'alerts') renderAdminAlerts();
  else if (tab === 'users') renderAdminUsers();
  else if (tab === 'invites') renderAdminInvites();
}

function renderAdminTrips(sensitive) {
  const container = document.getElementById('admin-tab-content');
  if (!container) return;
  let html = `<table class="admin-table">
    <tr><th>ID</th><th>出发</th><th>目的地</th><th>发布者</th><th>状态</th><th>操作</th></tr>`;
  DATA.trips.forEach(t => {
    const statusText = t.status === 'recruiting' ? '招募中' : t.status === 'full' ? '已满' : '已过期';
    html += `<tr>
      <td>${t.id}</td><td>${escHtml(t.departurePlace)}</td><td>${escHtml(t.destination)}</td>
      <td>${escHtml(t.publisherName)}</td><td>${statusText}</td>
      <td>
        <button class="btn btn-danger-outline btn-xs" onclick="adminDeleteTrip('${t.id}')">删除</button>
      </td></tr>`;
  });
  html += `</table>`;
  container.innerHTML = html;
}

function renderAdminReports() {
  const container = document.getElementById('admin-tab-content');
  if (!container) return;
  if (DATA.reports.length === 0) {
    container.innerHTML = `<div class="empty-state"><p>暂无举报</p></div>`; return;
  }
  let html = '';
  DATA.reports.forEach(r => {
    const t = DATA.trips.find(tr => tr.id === r.tripId);
    const statusBadge = r.status === 'pending'
      ? '<span class="status-badge pending">待处理</span>'
      : '<span class="status-badge approved">已处理</span>';
    html += `<div class="report-item">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <strong>行程ID:</strong> ${r.tripId}
        ${statusBadge}
      </div>
      <div style="font-size:13px;color:var(--gray-600);">${t ? escHtml(t.departurePlace) + ' → ' + escHtml(t.destination) : '行程已删除'}</div>
      <div class="reason">分类：${escHtml(r.category || r.reason)}</div>
      ${r.detail ? `<div style="font-size:13px;color:var(--gray-600);">详情：${escHtml(r.detail)}</div>` : ''}
      <div style="margin-top:4px;font-size:12px;color:var(--gray-400);">${new Date(r.createdAt).toLocaleString()}</div>
      <div style="margin-top:6px;display:flex;gap:6px;">
        <button class="btn btn-danger-outline btn-xs" onclick="adminDeleteTrip('${r.tripId}')">删除行程</button>
        ${r.status === 'pending' ? `<button class="btn btn-primary btn-xs" onclick="adminHandleReport('${r.id}','reviewed')">标记已处理</button>` : ''}
      </div>
    </div>`;
  });
  container.innerHTML = html;
}

function adminHandleReport(reportId, newStatus) {
  const report = DATA.reports.find(r => r.id === reportId);
  if (!report) return;
  report.status = newStatus;
  saveData(DATA);
  showToast('举报已标记为已处理', 'success');
  renderAdminReports();
}

// ── 全局敏感词检测 ─────────────────────────────────────────────
function runSensitiveCheck() {
  const words = [
    '代做作业','代考','枪手','约吗','加微信私聊','赚钱','刷单','网贷','赌博','招嫖',
    '小姐','投资','返利','加群','私车','顺风车','陪玩','上门','裸聊','兼职刷单',
    '免费领取','扫码加','加我微信','私聊我','稳赚'
  ];
  const found = [];
  const check = (text) => {
    const hits = [];
    words.forEach(w => { if (text && text.includes(w)) hits.push(w); });
    return hits;
  };
  // 检查行程
  DATA.trips.forEach(t => {
    const text = [t.note, t.departurePlace, t.destination, t.publisherName].join(' ');
    const hits = check(text);
    if (hits.length) found.push({ type: '行程', id: t.id, text: t.note || t.departurePlace, words: hits });
  });
  // 检查申请
  DATA.applications.forEach(a => {
    const text = [a.description, a.nickname].join(' ');
    const hits = check(text);
    if (hits.length) found.push({ type: '申请', id: a.id, text: a.description, words: hits });
  });
  return found;
}

function renderAdminAlerts() {
  const container = document.getElementById('admin-tab-content');
  if (!container) return;
  const allFound = runSensitiveCheck();
  if (allFound.length === 0) {
    container.innerHTML = `<div class="empty-state"><p>✅ 未发现敏感词</p></div>`; return;
  }
  let html = `<p style="font-size:13px;color:var(--red);margin-bottom:8px;">⚠️ 检测到以下敏感内容（含行程+申请）：</p>`;
  allFound.forEach(f => {
    html += `<div class="report-item">
      <div><strong>${f.type} #${f.id}</strong></div>
      <div>敏感词：${f.words.map(w => `<span style="color:var(--red);">${w}</span>`).join('、')}</div>
      <div>内容：${escHtml(f.text || '(无内容)')}</div>
      <button class="btn btn-danger-outline btn-xs" style="margin-top:4px;" onclick="${f.type==='行程'?`adminDeleteTrip('${f.id}')`:`showToast('请手动处理该申请','warn')`}">${f.type==='行程'?'删除行程':'需手动处理'}</button>
    </div>`;
  });
  container.innerHTML = html;
}

// ── 用户列表 ──────────────────────────────────────────────────
function getAllUsers() {
  const users = [];
  const seen = {};
  // 当前用户
  if (DATA.currentUser && !seen[DATA.currentUser.id]) {
    seen[DATA.currentUser.id] = true;
    users.push({ id: DATA.currentUser.id, nickname: DATA.currentUser.nickname, inviteCode: DATA.currentUser.inviteCode || '-' });
  }
  // 从行程中提取
  DATA.trips.forEach(t => {
    if (!seen[t.publisherId]) {
      seen[t.publisherId] = true;
      users.push({ id: t.publisherId, nickname: t.publisherName, inviteCode: '-' });
    }
  });
  // 从申请中提取
  DATA.applications.forEach(a => {
    if (!seen[a.applicantId]) {
      seen[a.applicantId] = true;
      users.push({ id: a.applicantId, nickname: a.nickname, inviteCode: '-' });
    }
  });
  // 补充邀请码信息
  users.forEach(u => {
    Object.entries(DATA.usedInviteCodes).forEach(([code, uid]) => {
      if (uid === u.id) u.inviteCode = code;
    });
  });
  return users;
}

function renderAdminUsers() {
  const container = document.getElementById('admin-tab-content');
  if (!container) return;
  const users = getAllUsers();
  if (users.length === 0) {
    container.innerHTML = `<div class="empty-state"><p>暂无用户</p></div>`; return;
  }
  let html = `<table class="admin-table">
    <tr><th>昵称</th><th>邀请码</th><th>发布行程</th><th>提交申请</th></tr>`;
  users.forEach(u => {
    const tripCount = DATA.trips.filter(t => t.publisherId === u.id).length;
    const appCount = DATA.applications.filter(a => a.applicantId === u.id).length;
    html += `<tr>
      <td>${escHtml(u.nickname)}</td>
      <td><code style="background:var(--gray-100);padding:2px 6px;border-radius:3px;font-size:12px;">${escHtml(u.inviteCode)}</code></td>
      <td>${tripCount}</td>
      <td>${appCount}</td>
    </tr>`;
  });
  html += `</table>`;
  container.innerHTML = html;
}

function renderAdminInvites() {
  const container = document.getElementById('admin-tab-content');
  if (!container) return;

  let html = `<p style="font-size:13px;color:var(--gray-600);margin-bottom:12px;">管理邀请码（用于测试版准入控制）</p>`;

  html += `<div style="margin-bottom:16px;">
    <input class="form-input" id="new-invite-code" type="text" placeholder="新邀请码" style="display:inline;width:auto;min-width:160px;" autocomplete="off">
    <button class="btn btn-primary btn-sm" onclick="adminAddInviteCode()" style="margin-left:8px;">生成</button>
  </div>`;

  html += `<table class="admin-table">
    <tr><th>邀请码</th><th>状态</th><th>使用者</th><th>操作</th></tr>`;

  DATA.inviteCodes.forEach(code => {
    const used = DATA.usedInviteCodes[code];
    const status = used ? '已使用' : '未使用';
    const statusCls = used ? 'full' : 'recruiting';
    const user = used ? (() => {
      // 尝试从 currentUser 或 trips 中找到使用者昵称
      if (DATA.currentUser && DATA.currentUser.inviteCode === code) return DATA.currentUser.nickname;
      const trip = DATA.trips.find(t => t.publisherId === used);
      if (trip) return trip.publisherName;
      const app = DATA.applications.find(a => a.applicantId === used);
      if (app) return app.nickname;
      return used;
    })() : '-';

    html += `<tr>
      <td><code style="background:var(--gray-100);padding:2px 6px;border-radius:3px;">${code}</code></td>
      <td><span class="tc-status ${statusCls}">${status}</span></td>
      <td>${escHtml(user)}</td>
      <td><button class="btn btn-danger-outline btn-xs" onclick="adminDeleteInviteCode('${code}')">删除</button></td>
    </tr>`;
  });

  html += `</table>`;
  container.innerHTML = html;
}

function adminAddInviteCode() {
  const input = document.getElementById('new-invite-code');
  const code = input.value.trim().toUpperCase();
  if (!code) { showToast('请输入邀请码', 'warn'); return; }
  if (DATA.inviteCodes.includes(code)) { showToast('邀请码已存在', 'warn'); return; }
  DATA.inviteCodes.push(code);
  saveData(DATA);
  showToast('邀请码已生成！', 'success');
  renderAdminInvites();
}

function adminDeleteInviteCode(code) {
  if (DATA.usedInviteCodes[code]) {
    showToast('该邀请码已被使用，无法删除', 'warn'); return;
  }
  showConfirm(`确定删除邀请码 ${code} 吗？`, () => {
    DATA.inviteCodes = DATA.inviteCodes.filter(c => c !== code);
    saveData(DATA);
    showToast('已删除', 'success');
    renderAdminInvites();
  });
}

function adminDeleteTrip(tripId) {
  showConfirm('确定删除该行程吗？', () => {
    DATA.trips = DATA.trips.filter(t => t.id !== tripId);
    DATA.applications = DATA.applications.filter(a => a.tripId !== tripId);
    DATA.reports = DATA.reports.filter(r => r.tripId !== tripId);
    saveData(DATA);
    showToast('已删除', 'success');
    render('admin');
  });
}

// ── 通用工具 ──────────────────────────────────────────────────
function ensureUser(callback) {
  if (!DATA.currentUser) {
    showToast('请先通过邀请码进入测试版', 'warn');
    render('invite');
    return;
  }
  callback();
}

function showToast(msg, type) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.className = 'toast ' + (type || '') + ' show';
  clearTimeout(toast._timeout);
  toast._timeout = setTimeout(() => { toast.classList.remove('show'); }, 2000);
}

function showConfirm(msg, onConfirm) {
  document.getElementById('modal-msg').textContent = msg;
  document.getElementById('modal').style.display = 'flex';
  modalCallback = onConfirm;
}

function closeModal(confirmed) {
  document.getElementById('modal').style.display = 'none';
  if (confirmed && modalCallback) modalCallback();
  modalCallback = null;
}

function escHtml(str) {
  if (!str) return '';
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// ── 联系方式揭示（安全确认）──────────────────────────────────
function revealContact(appId) {
  const app = DATA.applications.find(a => a.id === appId);
  if (!app) { showToast('申请记录不存在', 'error'); return; }

  const trip = DATA.trips.find(t => t.id === app.tripId);
  const contactText = trip && trip.publisherId === DATA.currentUser?.id
    ? app.contact  // 我是发布者，看申请者的联系方式
    : trip?.contact;  // 我是申请者，看发布者的联系方式

  if (!contactText) { showToast('联系方式不可用', 'error'); return; }

  showConfirm(
    '⚠️ 安全提醒：\n\n请在出发前自行核实对方学生证，建议在校园公共地点（校门口、宿舍楼下）集合上车。\n\n本平台无法100%验证用户身份，请保持警惕。\n\n联系方式：' + contactText + '\n\n确认后该信息将显示在页面上。',
    () => {
      const el = document.getElementById('contact-' + appId);
      if (el) {
        el.textContent = '📞 ' + contactText;
        el.style.color = 'var(--blue)';
        el.style.textDecoration = 'none';
        el.style.cursor = 'default';
        el.onclick = null;
      }
    }
  );
}

// ── 退出登录 ──────────────────────────────────────────────────
function logout() {
  showConfirm('确定退出登录吗？\n\n你的发布和申请记录将保留在本地，重新输入邀请码可恢复。', () => {
    DATA.currentUser = null;
    saveData(DATA);
    adminAuthed = false;
    pageStack = ['invite'];
    render('invite');
    showToast('已退出登录', 'success');
  });
}

// ── 清空我的数据 ──────────────────────────────────────────────
function clearMyData() {
  if (!DATA.currentUser) return;
  showConfirm('确定清空你的所有数据吗？\n\n这将删除你发布的所有行程和提交的所有申请，且无法恢复。', () => {
    const uid = DATA.currentUser.id;
    DATA.trips = DATA.trips.filter(t => t.publisherId !== uid);
    DATA.applications = DATA.applications.filter(a => a.applicantId !== uid);
    saveData(DATA);
    showToast('你的数据已清空', 'success');
    render('my');
  });
}

// ── 取消行程 ──────────────────────────────────────────────────
function cancelTrip(tripId) {
  showConfirm('确定取消该行程吗？已通过的申请将失效。', () => {
    const trip = DATA.trips.find(t => t.id === tripId);
    if (trip) {
      trip.status = 'cancelled';
      // 拒绝所有pending申请
      DATA.applications.filter(a => a.tripId === tripId && a.status === 'pending').forEach(a => { a.status = 'rejected'; });
      saveData(DATA);
      showToast('行程已取消', 'success');
      goBack();
    }
  });
}

// ── 标记已满 ──────────────────────────────────────────────────
function markTripFull(tripId) {
  showConfirm('确定标记为已满吗？标记后其他人将无法申请。', () => {
    const trip = DATA.trips.find(t => t.id === tripId);
    if (trip) {
      trip.neededCount = 0;
      trip.status = 'full';
      saveData(DATA);
      showToast('已标记为满员', 'success');
      render('detail');
    }
  });
}

// ── 启动 ──────────────────────────────────────────────────────
if (DATA.currentUser) {
  pageStack = ['home'];
  render('home');
} else {
  pageStack = ['invite'];
  render('invite');
}
