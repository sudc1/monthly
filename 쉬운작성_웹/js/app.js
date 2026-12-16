(function () {
  'use strict';

  /* ---------- 저장 키 (설정·보관함·추가 이력은 기존 도구와 공유) ---------- */
  var SKEY0 = 'jangan-monthly-report-settings-v1', LKEY0 = 'jangan-monthly-report-library-v1', HEXTRA0 = 'jangan-monthly-report-history-extra-v1';
  var DEPT_KEY = 'jangan-monthly-report-easy-dept-v1';
  var DEF_DEPT = '장안구민회관';   /* 기존 도구 자료와 이어지는 기본 부서 */
  /* 2026년 9~11월 월간업무보고에 실제로 실린 부서 이름. 목록에 없으면 직접 입력할 수 있습니다. */
  var DEPTS_DEFAULT = ['안전감사실', '홍보마케팅실', '기획처', '경영지원처', '사업기획처', '도시개발처', '도시정비처', '주차사업처', '교통약자지원센터', '교통시설사업처', '연화장', '자원순환센터', '장안구민회관', '종합운동장', '체육시설사업처', '가족여성회관', '장기요양지원센터'];
  var SELF = '<!doctype html>\n' + document.documentElement.outerHTML;   /* 한 파일 버전에서 배포판 HTML을 만들 때 씀 */
  var SINGLE = !!window.EASY_SINGLE;
  var DEPT = DEF_DEPT, DEPTCFG = { cur: null, custom: [] }, EMBEDS = [];
  function dk(b) { return DEPT === DEF_DEPT ? b : b + ':' + DEPT; }   /* 부서마다 저장 칸을 따로 씀 */
  function sK() { return dk(SKEY0); } function lK() { return dk(LKEY0); } function hK() { return dk(HEXTRA0); }
  var STAFF_KEY = 'jangan-monthly-report-easy-staff-v1', LEAD_KEY = 'jangan-monthly-report-easy-lead-v1', TOUR_KEY = 'jangan-monthly-report-easy-tour-v1';
  var SET, LIB, HIST = [], HIST_READY = false, EMBED = null;
  var STAFF, LEAD;            /* 저장소 전체 */
  var S = null, L = null;     /* 지금 작성 중인 직원 작업 / 팀장 작업 */
  var UI = { view: 'start', step: 1, showOthers: false, settingsFrom: 'start' };
  var RE_Q = /인원|참여|실적|건수|횟수|만족도|결과|매출|수입|이용/;
  var STEP_NAMES = ['보고월·파트', '지난달 결과', '이번 달 계획', '확인·제출'];

  var $ = function (id) { return document.getElementById(id); };
  function h(tag, attrs) {
    var el = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v == null || v === false) return;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
      else if (k === 'value') el.value = v;
      else if (k === 'checked') el.checked = !!v;
      else el.setAttribute(k, v === true ? '' : v);
    });
    for (var i = 2; i < arguments.length; i++) add(el, arguments[i]);
    return el;
  }
  function add(el, c) {
    if (c == null || c === false) return;
    if (Array.isArray(c)) c.forEach(function (x) { add(el, x); });
    else el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
  }
  function toast(msg) { var t = $('toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove('on'); }, 3200); }
  function loadKey(k, def) { try { var r = localStorage.getItem(k); if (r) return JSON.parse(r); } catch (e) {} return def; }
  var storageOk = true;
  function saveKey(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); storageOk = true; } catch (e) { storageOk = false; } showSaved(); }
  function showSaved() {
    var el = $('saveState');
    if (!storageOk) { el.textContent = '자동 저장 안 됨 — 제출 파일로 보관하세요'; el.className = 'savestate bad'; return; }
    el.textContent = '자동 저장됨 · ' + new Date().toTimeString().slice(0, 5); el.className = 'savestate';
  }
  function norm(l) { return String(l || '').replace(/\s+/g, ''); }
  function hk(y, m) { return y + '-' + m; }
  function ymText(y, m) { return y + '년 ' + m + '월호'; }
  function cmpYM(a, b) { return (a.y * 12 + a.m) - (b.y * 12 + b.m); }
  function nextYM(y, m) { return m === 12 ? { y: y + 1, m: 1 } : { y: y, m: m + 1 }; }

  /* ---------- 설정 ---------- */
  function defaultSettings() {
    return {
      parts: DEPT === DEF_DEPT ? MR.PARTS.slice() : ['전체'],
      dateWords: ['일시', '기간', '일자', '일정', '날짜', '기한'],
      fields: [
        { label: '운영일시', values: [] }, { label: '운영기간', values: [] },
        { label: '운영장소', values: DEPT === DEF_DEPT ? ['장안구민회관 한누리아트홀', '장안구민회관 노송갤러리', '구민회관 2층 회의실', '장안구민회관 3층 헬스장', '푸르내수영장', '능실종합사회복지관'] : [] },
        { label: '운영대상', values: DEPT === DEF_DEPT ? ['수강생', '지역 어르신', '시민', '강사'] : ['시민', '직원'] },
        { label: '참여인원', values: [] }, { label: '운영내용', values: [] }, { label: '추진목적', values: [] }, { label: '추진일정', values: [] },
        { label: '회의일시', values: [] }, { label: '회의장소', values: DEPT === DEF_DEPT ? ['구민회관 2층 회의실'] : [] }, { label: '참석대상', values: [] },
        { label: '주요내용', values: [] }, { label: '모집기간', values: [] }, { label: '모집대상', values: [] }, { label: '소요예산', values: [] },
        { label: '기대효과', values: [] }, { label: '향후계획', values: [] }
      ]
    };
  }
  function saveSet() { saveKey(sK(), SET); buildDatalists(); }
  /* 구형·가져온 보관함 항목에 id·파트가 없어도 고르기가 되도록 보정 */
  function fixLib() {
    LIB = (LIB || []).filter(function (u) { return u && typeof u === 'object'; });
    var seen = {};
    LIB.forEach(function (u, i) {
      if (!u.id || seen[u.id]) u.id = 'lib' + i + '_' + MR.uid();
      seen[u.id] = 1;
      if (!Array.isArray(u.blocks)) u.blocks = [];
      if (!u.title) u.title = '(제목 없음)';
      if (!u.part) u.part = '';
    });
  }
  function saveLib() { saveKey(lK(), LIB); }
  function isDateLabel(t) { var n = norm(t); return !!n && SET.dateWords.some(function (w) { return w && n.indexOf(norm(w)) >= 0; }); }
  /* '장소'처럼 짧은 이름이면 '운영장소', '회의장소'의 자주 쓰는 값을 함께 보여 줌 */
  function valuesFor(label) {
    var n = norm(label); if (!n) return [];
    var out = [];
    SET.fields.forEach(function (f) {
      var fl = norm(f.label);
      if (fl === n || (n.length >= 2 && fl.slice(-n.length) === n)) f.values.forEach(function (v) { if (out.indexOf(v) < 0) out.push(v); });
    });
    return out;
  }
  function buildDatalists() {
    var dl = $('dlLabels'); dl.innerHTML = '';
    ['일정', '장소', '대상', '주요내용'].concat(SET.fields.map(function (f) { return f.label; })).forEach(function (l) { dl.appendChild(h('option', { value: l })); });
  }
  var dlSeq = 0;
  function attachList(input, label) {
    var vals = valuesFor(label);
    var old = input.getAttribute('list'); if (old) { var o = $(old); if (o) o.remove(); input.removeAttribute('list'); }
    if (!vals.length) return;
    var id = 'dlv' + (++dlSeq), d = h('datalist', { id: id });
    vals.forEach(function (v) { d.appendChild(h('option', { value: v })); });
    $('dlValues').appendChild(d); input.setAttribute('list', id);
  }

  /* ---------- 파일 도우미 ---------- */
  function download(name, blob) {
    /* 형식 추정으로 확장자가 바뀌지 않도록 항상 일반 바이너리로 저장한다 */
    var b = new Blob([blob], { type: 'application/octet-stream' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  }
  /* 저장 위치·이름을 직접 고르는 저장창(지원 브라우저) → 확장자 유지. 미지원이면 일반 다운로드 */
  function saveFile(name, blob, ext, desc) {
    if (window.showSaveFilePicker && ext) {
      var acc = {}; acc['application/octet-stream'] = [ext];
      return window.showSaveFilePicker({ suggestedName: name, types: [{ description: desc || '파일', accept: acc }] }).then(function (fh) {
        return fh.createWritable().then(function (w) { return w.write(blob).then(function () { return w.close(); }); });
      }).then(function () { return 'picker'; }, function (e) {
        if (e && e.name === 'AbortError') return 'cancel';
        download(name, blob); return 'download';
      });
    }
    download(name, blob); return Promise.resolve('download');
  }
  function pickFiles(accept, multiple, cb) {
    var fi = $('fileInput'); fi.value = ''; fi.accept = accept; fi.multiple = !!multiple;
    fi.onchange = function () { if (fi.files && fi.files.length) cb(Array.prototype.slice.call(fi.files)); };
    fi.click();
  }
  function readText(f) { return new Promise(function (ok, no) { var r = new FileReader(); r.onload = function () { ok(r.result); }; r.onerror = no; r.readAsText(f, 'utf-8'); }); }
  function readBuf(f) { return new Promise(function (ok, no) { var r = new FileReader(); r.onload = function () { ok(r.result); }; r.onerror = no; r.readAsArrayBuffer(f); }); }
  function parseJson(txt) {
    var o = JSON.parse(txt);
    if (!o || o.app !== 'jangan-monthly-report' || !Array.isArray(o.items)) throw new Error('월간업무보고 작성 도구에서 만든 파일이 아닙니다');
    if (o.dept && o.dept !== DEPT) throw new Error('다른 부서(' + o.dept + ')에서 만든 파일입니다. 부서를 바꾼 뒤 여세요');
    return o;
  }
  function importHwpx(buf) {
    return JSZip.loadAsync(buf).then(function (z) {
      var f = z.file('Contents/section0.xml');
      if (!f) throw new Error('HWPX 본문을 찾지 못했습니다');
      return f.async('string');
    }).then(function (xml) {
      var r = MR.parseHwpxSection(xml, DOMParser, { facility: DEPT, defaultPart: DEPT === DEF_DEPT ? null : (SET.parts[0] || '전체') });
      if (r.facilityFound === false) throw new Error('이 파일에서 「' + DEPT + '」을(를) 찾지 못했습니다. 파일에 있는 부서: ' + (r.boxNames || []).slice(0, 8).join(', ') + ' … 부서를 바꾸거나 다른 파일을 고르세요');
      return r;
    });
  }
  /* 공사 전체 월간업무보고(.hwpx) 여러 개에서 내 부서 부분만 과거 보고서로 보관 */
  function importHistoryFiles(files) {
    var ok = [], bad = [], added = [];
    return files.reduce(function (p, f) {
      return p.then(function () {
        return readBuf(f).then(importHwpx).then(function (r) {
          if (!r.meta.year || !r.meta.month) throw new Error('보고월을 찾지 못했습니다');
          if (!r.items.length) throw new Error('내 부서 항목이 없습니다');
          if (shHasMonth(r.meta.year, r.meta.month)) throw new Error('공용 자료 제' + SHARED.ver.no + '판에 이미 있는 달이라 넣지 않았습니다');
          addHistory({ y: r.meta.year, m: r.meta.month, items: r.items.map(plainCopy) }); ok.push(r.meta.year + '년 ' + r.meta.month + '월');
          added.push({ y: r.meta.year, m: r.meta.month });
        }).catch(function (e) { bad.push(f.name + ' (' + e.message + ')'); });
      });
    }, Promise.resolve()).then(function () {
      toast((ok.length ? DEPT + ' 과거 보고서 ' + ok.length + '개를 보관했습니다: ' + ok.join(', ') : '보관한 파일이 없습니다') + (bad.length ? ' / 못 읽은 파일: ' + bad.join(' · ') : ''));
      return added;
    });
  }
  /* 제출 파일 읽기: .hwpx(제출 자료 내장) / .월보 / .json. 내장 자료가 없는 .hwpx는 본문을 읽어 파트별로 나눔 */
  function readSubmitFile(f) {
    if (!/\.hwpx$/i.test(f.name)) return readText(f).then(parseJson);
    return readBuf(f).then(function (buf) {
      return JSZip.loadAsync(buf).then(function (z) {
        var e = z.file(SUBMIT_ENTRY);
        if (e) return e.async('string').then(parseJson);
        return importHwpx(buf).then(function (r) {
          if (!r.items.length) throw new Error('내 부서 항목이 없습니다');
          return { app: 'jangan-monthly-report', year: r.meta.year || L.year, month: r.meta.month || L.month, part: null, items: r.items, reportDate: '' };
        });
      });
    });
  }
  /* .월보 / .json / .hwpx 를 모두 {meta, items, part}로 읽음 */
  function readReportFile(f) {
    if (/\.hwpx$/i.test(f.name)) return readBuf(f).then(importHwpx).then(function (r) { return { year: r.meta.year, month: r.meta.month, part: null, items: r.items, reportDate: '' }; });
    return readText(f).then(parseJson);
  }
  function confirmBox(title, text, yesLabel, noLabel) {
    return new Promise(function (ok) {
      $('cfTitle').textContent = title; $('cfText').textContent = text; $('cfYes').textContent = yesLabel || '확인'; $('cfNo').textContent = noLabel || '취소';
      var d = $('dlgConfirm');
      $('cfYes').onclick = function () { d.close(); ok(true); };
      $('cfNo').onclick = function () { d.close(); ok(false); };
      d.showModal();
    });
  }

  /* ---------- 작업 저장 ---------- */
  function defaultYM() {
    var d = new Date(), y = d.getFullYear(), m = d.getMonth() + 2;
    if (m > 12) { m = 1; y++; }
    return { y: y, m: m };
  }
  function newWork(y, m, part) {
    var s = MR.newState(y, m); s.part = part || null; s.carry = {}; s.prevPool = null; s.dept = DEPT; return s;
  }
  function wsKey(y, m, part) { return DEPT + '|' + hk(y, m) + '|' + part; }
  function lk(y, m) { return DEPT + '|' + hk(y, m); }
  function openStaffWork(y, m, part) {
    var k = wsKey(y, m, part);
    if (!STAFF.ws[k]) STAFF.ws[k] = newWork(y, m, part);
    S = STAFF.ws[k]; S.carry = S.carry || {};
    STAFF.pref = { y: y, m: m, part: part };
    trimWS(STAFF.ws, 12);
    saveStaffNow();
  }
  function trimWS(ws, keep) {
    var keys = Object.keys(ws).sort(function (a, b) { return (ws[b].updatedAt || '').localeCompare(ws[a].updatedAt || ''); });
    keys.slice(keep).forEach(function (k) { delete ws[k]; });
  }
  var stT, ldT;
  function saveStaff() { if (S) S.updatedAt = new Date().toISOString(); clearTimeout(stT); stT = setTimeout(saveStaffNow, 250); }
  function saveStaffNow() { clearTimeout(stT); saveKey(STAFF_KEY, STAFF); }
  function saveLead() { if (L) L.updatedAt = new Date().toISOString(); clearTimeout(ldT); ldT = setTimeout(saveLeadNow, 250); }
  function saveLeadNow() { clearTimeout(ldT); saveKey(LEAD_KEY, LEAD); }
  function touch() { if (UI.view === 'lead') saveLead(); else saveStaff(); }
  function openLeadWork(y, m) {
    var k = lk(y, m);
    if (!LEAD.ws[k]) { LEAD.ws[k] = MR.newState(y, m); LEAD.ws[k].received = {}; }
    L = LEAD.ws[k]; L.received = L.received || {}; L.dept = DEPT;
    LEAD.cur = k; trimWS(LEAD.ws, 6); saveLeadNow();
  }

  /* 빈 고정 칸(일정·장소 등 비워 둔 칸)은 보고서에서 뺌 */
  function sanitizeItem(it) {
    var c = MR.clone(it), out = [];
    c.blocks.forEach(function (b, i) {
      if (b.k === 'box' && b.opt) {
        var next = c.blocks[i + 1];
        if (!String(b.value || '').trim() && !(next && next.k === 'sub')) return;
      }
      if (b.k === 'sub' && !String(b.text || '').trim()) return;
      var nb = MR.clone(b); delete nb.opt; out.push(nb);
    });
    c.blocks = out;
    return c;
  }
  function sanitized(st) { var c = MR.clone(st); c.items = st.items.map(sanitizeItem); return c; }
  function isBlankItem(it) {
    return !it.blocks.some(function (b) {
      if (b.k === 'box') return String(b.value || '').trim() || (!b.opt && String(b.label || '').trim());
      if (b.k === 'table') return b.rows.some(function (r) { return r.some(function (c) { return String(c.t || '').trim(); }); });
      if (b.k === 'stat') return b.rows.some(function (r) { return r.v.some(function (v) { return v !== ''; }); });
      return String(b.text || '').trim();
    });
  }

  /* ---------- 공사 공용 과거 보고서 자료 (모든 부서 공통) ----------
     원칙: ① 관리 담당 한 곳만 만들고 고친다  ② 한 달은 파일 하나(보고월은 파일 이름이 아니라 본문에서 읽음)
           ③ 발행 번호와 이력(lineage)으로 새 자료만 받아들이고, 옛 자료나 갈라진 자료는 그냥 덮어쓰지 않는다
           ④ 개인이 이 PC에 올린 보고서는 공용 자료에 없는 달만 채운다 */
  var SH_DB = 'jangan-monthly-report-shared', SH_LS = 'jangan-monthly-report-shared-v1';
  var SHARED = null, SHARED_FORK = null, SH_ZIP = null, SH_ZIPSRC = null, SHARED_READY;
  function shVer(s) { return s && s.ver ? s.ver : { no: 0, id: '', lineage: [] }; }
  /* a가 b보다 새것이면 1, 옛것이면 -1, 같으면 0, 따로 갈라졌으면 null */
  function shCompare(a, b) {
    var va = shVer(a), vb = shVer(b);
    if (!a && !b) return 0; if (!b) return 1; if (!a) return -1;
    if (va.id === vb.id) return 0;
    if ((va.lineage || []).indexOf(vb.id) >= 0) return 1;
    if ((vb.lineage || []).indexOf(va.id) >= 0) return -1;
    return null;
  }
  function shValid(o) { return o && o.app === 'jangan-monthly-report-shared' && o.ver && o.ver.id && typeof o.zip === 'string' && o.months && typeof o.months === 'object'; }
  function idbOpen() {
    return new Promise(function (ok, no) {
      if (!window.indexedDB) { no(new Error('no idb')); return; }
      var r = indexedDB.open(SH_DB, 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('kv'); };
      r.onsuccess = function () { ok(r.result); }; r.onerror = function () { no(r.error); };
    });
  }
  function shLoadLocal() {
    return idbOpen().then(function (db) {
      return new Promise(function (ok) {
        var q = db.transaction('kv').objectStore('kv').get('shared');
        q.onsuccess = function () { ok(q.result || null); }; q.onerror = function () { ok(null); };
      });
    }).catch(function () { return loadKey(SH_LS, null); });
  }
  function shSaveLocal(o) {
    return idbOpen().then(function (db) {
      return new Promise(function (ok, no) {
        var t = db.transaction('kv', 'readwrite'); t.objectStore('kv').put(o, 'shared');
        t.oncomplete = function () { ok(); }; t.onerror = function () { no(t.error); };
      });
    }).catch(function () {
      try { localStorage.setItem(SH_LS, JSON.stringify(o)); } catch (e) { throw new Error('이 PC에 저장할 공간이 부족합니다'); }
    });
  }
  /* 시작할 때: 파일에 들어 있는 공용 자료와 이 PC에 받아 둔 공용 자료 중 새것을 씀 */
  function sharedInit() {
    var emb = shValid(window.EASY_SHARED) ? window.EASY_SHARED : null;
    SHARED_READY = shLoadLocal().then(function (loc) {
      loc = shValid(loc) ? loc : null;
      var c = shCompare(emb, loc);
      if (c === null) { SHARED_FORK = { file: emb, pc: loc }; SHARED = shVer(emb).issuedAt >= shVer(loc).issuedAt ? emb : loc; }
      else SHARED = c >= 0 ? emb : loc;
      if (SHARED && SHARED === emb && c === 1) shSaveLocal(emb).catch(function () {});
      return SHARED;
    }).catch(function () { SHARED = emb; return SHARED; });
    return SHARED_READY;
  }
  function shZip() {
    if (!SHARED) return Promise.resolve(null);
    if (SH_ZIP && SH_ZIPSRC === SHARED.ver.id) return Promise.resolve(SH_ZIP);
    var bin = atob(SHARED.zip), u8 = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    return JSZip.loadAsync(u8).then(function (z) { SH_ZIP = z; SH_ZIPSRC = SHARED.ver.id; return z; });
  }
  function shKeyN(k) { var p = String(k).split('-'); return (+p[0]) * 12 + (+p[1]); }
  function shKeyText(k) { var p = String(k).split('-'); return p[0] + '년 ' + (+p[1]) + '월'; }
  function shMonthKeys() { return SHARED ? Object.keys(SHARED.months).sort(function (a, b) { return shKeyN(a) - shKeyN(b); }) : []; }
  function shHasMonth(y, m) { return !!(SHARED && SHARED.months[hk(y, m)]); }
  function shRange() { var k = shMonthKeys(); return k.length ? shKeyText(k[0]) + ' ~ ' + shKeyText(k[k.length - 1]) + ' · ' + k.length + '개월' : '비어 있음'; }
  function shWho(o) { var v = shVer(o); return '제' + v.no + '판 · ' + String(v.issuedAt || '').slice(0, 16).replace('T', ' ') + ' · ' + (v.issuer || '?') + '에서 고침'; }
  function shLabel() { if (!SHARED) return ''; var v = SHARED.ver; return '제' + v.no + '판 · ' + String(v.issuedAt || '').slice(0, 10) + ' · ' + (SHARED.owner || v.issuer || ''); }
  /* 지금 부서의 과거 보고서를 공용 자료에서 꺼냄 */
  function sharedReportsFor(dept) {
    if (!SHARED) return Promise.resolve([]);
    var keys = shMonthKeys().filter(function (k) { return (SHARED.months[k].depts || []).indexOf(dept) >= 0; });
    if (!keys.length) return Promise.resolve([]);
    return shZip().then(function (z) {
      return Promise.all(keys.map(function (k) {
        var f = z.file(k + '/' + dept + '.json'); if (!f) return null;
        return f.async('string').then(function (t) {
          var items = JSON.parse(t), ym = k.split('-');
          if (dept !== DEF_DEPT) items.forEach(function (it) { if (SET.parts.indexOf(it.part) < 0) it.part = SET.parts[0] || it.part; });
          return { y: +ym[0], m: +ym[1], items: items, src: '공용 자료' };
        });
      }));
    }).then(function (l) { return l.filter(Boolean); });
  }
  /* 새 판 만들기: zip 수정 → 발행 번호 올림 → 이 PC 저장 */
  function shPublish(z, months, note, owner) {
    var old = SHARED, ov = shVer(old), id = 'sh' + Date.now().toString(36) + MR.uid();
    return z.generateAsync({ type: 'base64', compression: 'DEFLATE', compressionOptions: { level: 6 } }).then(function (b64) {
      var o = {
        app: 'jangan-monthly-report-shared', version: 1,
        owner: owner || (old && old.owner) || DEPT,
        ver: { no: (ov.no || 0) + 1, id: id, issuedAt: new Date().toISOString(), issuer: DEPT, lineage: (ov.lineage || []).concat([id]).slice(-300) },
        months: months, log: ((old && old.log) || []).concat([{ at: new Date().toISOString().slice(0, 16).replace('T', ' '), by: DEPT, text: note }]).slice(-200), zip: b64
      };
      return shSaveLocal(o).then(function () { SHARED = o; SHARED_FORK = null; SH_ZIP = z; SH_ZIPSRC = id; loadHistory(); return o; });
    });
  }
  function shNewZip() { return SHARED ? shZip().then(function (z) { return z; }) : Promise.resolve(new JSZip()); }
  function sha256(buf) {
    try { return crypto.subtle.digest('SHA-256', buf).then(function (d) { return Array.prototype.map.call(new Uint8Array(d), function (x) { return ('0' + x.toString(16)).slice(-2); }).join('').slice(0, 24); }); }
    catch (e) { return Promise.resolve(''); }
  }
  /* 관리 담당 확인: 공용 자료는 한 곳에서만 고친다 */
  function shGuard() {
    if (!SHARED) return confirmBox('공용 자료 관리 담당 정하기', '이 PC의 「' + DEPT + '」을(를) 공사 공용 과거 보고서의 관리 담당으로 정합니다.\n앞으로 공용 자료는 이 PC에서만 추가·교체하고, 만든 파일을 모든 부서에 나눠 주세요.\n다른 부서에서 따로 만들면 자료가 갈라집니다.', '관리 담당으로 시작', '취소');
    if (SHARED_FORK) return confirmBox('갈라진 공용 자료', '이 PC와 파일에 서로 다른 곳에서 만든 공용 자료가 있습니다. 먼저 아래 ‘공용 자료 상태’에서 하나로 정리한 뒤 고치세요.', '확인', '닫기').then(function () { return false; });
    if (SHARED.owner && SHARED.owner !== DEPT) return confirmBox('관리 담당이 아닙니다', '공용 자료 관리 담당은 「' + SHARED.owner + '」입니다.\n여기서 고치면 관리 담당 자료와 갈라져 나중에 어느 쪽이 맞는지 알 수 없게 됩니다.\n고칠 보고서 파일은 관리 담당에게 보내는 것이 원칙입니다.', '그래도 여기서 고치기', '취소');
    return Promise.resolve(true);
  }
  /* 관리 담당: 공사 전체 월간업무보고 한글 파일 여러 개 → 검토 → 공용 자료 반영 */
  function sharedUpload() {
    shGuard().then(function (ok) {
      if (!ok) return;
      pickFiles('.hwpx', true, function (fs) {
        var res = [], bad = [], n = 0;
        fs.reduce(function (p, f) {
          return p.then(function () {
            n++; toast('공용 자료로 읽는 중 ' + n + '/' + fs.length + ': ' + f.name + ' (파일마다 몇 초 걸립니다)');
            return readBuf(f).then(function (buf) {
              return sha256(buf).then(function (hash) {
                return JSZip.loadAsync(buf).then(function (z) {
                  var e = z.file('Contents/section0.xml'); if (!e) throw new Error('HWPX 본문을 찾지 못했습니다');
                  return e.async('string');
                }).then(function (xml) {
                  var doc = new DOMParser().parseFromString(xml, 'application/xml');
                  var r0 = MR.parseHwpxSection(xml, DOMParser, { facility: '__none__', doc: doc });
                  if (!r0.meta.year || !r0.meta.month) throw new Error('본문에서 보고월(YYYY년 M월 월간업무보고)을 찾지 못했습니다');
                  var boxes = (r0.boxNames || []);
                  if (boxes.length < 3) throw new Error('부서가 ' + boxes.length + '곳뿐입니다. 공용 자료에는 공사 전체 보고서만 넣습니다');
                  var data = {}, cnt = 0;
                  boxes.forEach(function (b) {
                    var r = MR.parseHwpxSection(xml, DOMParser, { facility: b, doc: doc, defaultPart: b === DEF_DEPT ? null : '전체' });
                    if (r.items.length) { data[b] = r.items.map(plainCopy); cnt += r.items.length; }
                  });
                  if (!Object.keys(data).length) throw new Error('항목을 찾지 못했습니다');
                  res.push({ f: f, file: f.name, size: f.size, lastModified: f.lastModified || 0, hash: hash, y: r0.meta.year, m: r0.meta.month, key: hk(r0.meta.year, r0.meta.month), data: data, items: cnt });
                });
              });
            }).catch(function (e) { bad.push(f.name + ' (' + e.message + ')'); });
          });
        }, Promise.resolve()).then(function () { sharedReview(res, bad); });
      });
    });
  }
  function shScore(r) { return (/최종/.test(r.file) ? 4 : 0) + (/수정/.test(r.file) ? 1 : 0); }
  function sharedReview(res, bad) {
    if (!res.length) { confirmBox('공용 자료에 넣을 파일이 없습니다', bad.length ? '못 읽은 파일:\n' + bad.join('\n') : '고른 파일이 없습니다.', '확인', '닫기'); return; }
    var byKey = {};
    res.forEach(function (r) { (byKey[r.key] = byKey[r.key] || []).push(r); });
    var keys = Object.keys(byKey).sort(function (a, b) { return shKeyN(a) - shKeyN(b); }), choice = {}, on = {};
    keys.forEach(function (k) {
      var l = byKey[k].sort(function (a, b) { return shScore(b) - shScore(a) || b.lastModified - a.lastModified || b.size - a.size; });
      choice[k] = l[0];
      var cur = SHARED && SHARED.months[k];
      on[k] = !cur;                      /* 새 달은 넣고, 이미 있는 달은 직접 체크해야 바뀜 */
      if (cur && cur.hash && cur.hash === l[0].hash) on[k] = false;
    });
    var draw = function () {
      $('pkTitle').textContent = '공용 자료에 넣기 전 확인';
      $('pkDesc').textContent = '보고월은 파일 이름이 아니라 본문에서 읽었습니다. 한 달에는 파일 하나만 들어갑니다. 이미 있는 달은 직접 체크해야 바뀝니다.';
      var b = $('pkBody'); b.innerHTML = '';
      if (bad.length) b.appendChild(h('div', { class: 'notice warn', text: '못 읽은 파일 ' + bad.length + '개: ' + bad.join(' · ') }));
      var tb = h('table', { class: 'libtbl' }, h('tr', null, h('th', { text: '넣기' }), h('th', { text: '보고월' }), h('th', { text: '쓸 파일' }), h('th', { text: '부서·항목' }), h('th', { text: '상태' })));
      keys.forEach(function (k) {
        var l = byKey[k], c = choice[k], cur = SHARED && SHARED.months[k], st, cls = '';
        if (cur && cur.hash && cur.hash === c.hash) { st = '이미 같은 파일이 들어 있음'; }
        else if (cur) { st = '교체: 지금은 「' + cur.file + '」(' + String(cur.addedAt || '').slice(0, 10) + ' 추가)'; cls = 'warn'; }
        else st = '새로 추가';
        var fileCell;
        if (l.length > 1) {
          fileCell = h('div', null, h('div', { class: 'chip warn', text: '같은 달 파일 ' + l.length + '개 — 하나를 고르세요' }));
          l.forEach(function (r, i) {
            var id = 'shc' + k + '_' + i;
            fileCell.appendChild(h('label', { for: id, style: 'display:block;margin-top:4px' },
              h('input', { type: 'radio', name: 'shc' + k, id: id, checked: r === c, onchange: function () { choice[k] = r; draw(); } }),
              ' ' + r.file + ' · ' + (r.lastModified ? new Date(r.lastModified).toISOString().slice(0, 10) + ' 수정' : '') + ' · ' + Math.round(r.size / 1024) + 'KB'));
          });
        } else fileCell = h('span', { text: c.file + (c.lastModified ? ' · ' + new Date(c.lastModified).toISOString().slice(0, 10) + ' 수정' : '') });
        var cid = 'sho' + k;
        tb.appendChild(h('tr', null,
          h('td', null, h('input', { type: 'checkbox', id: cid, 'aria-label': k + ' 넣기', checked: !!on[k], onchange: function () { on[k] = this.checked; upd(); } })),
          h('td', null, h('b', { text: ymText(c.y, c.m) })), h('td', null, fileCell),
          h('td', { class: 'lbl', text: Object.keys(c.data).length + '개 부서 · ' + c.items + '건' }),
          h('td', null, h('span', { class: cls ? 'chip warn' : 'lbl', text: st }))));
      });
      b.appendChild(h('div', { style: 'overflow-x:auto' }, tb));
      var f = $('pkFoot'); f.innerHTML = '';
      var go = h('button', { type: 'button', class: 'btn pri', id: 'btnShApply', onclick: function () {
        var sel = keys.filter(function (k) { return on[k]; }); if (!sel.length) return;
        go.disabled = true; go.textContent = '반영하는 중…';
        shNewZip().then(function (z) {
          var months = MR.clone(SHARED ? SHARED.months : {}), now = new Date().toISOString(), add = [], rep = [];
          sel.forEach(function (k) {
            var c = choice[k];
            if (months[k]) { (months[k].depts || []).forEach(function (d) { z.remove(k + '/' + d + '.json'); }); rep.push(k + '(「' + months[k].file + '」→「' + c.file + '」)'); }
            else add.push(k);
            Object.keys(c.data).forEach(function (d) { z.file(k + '/' + d + '.json', JSON.stringify(c.data[d])); });
            months[k] = { file: c.file, size: c.size, hash: c.hash, lastModified: c.lastModified, addedAt: now, by: DEPT, depts: Object.keys(c.data), items: c.items };
          });
          var note = (add.length ? '추가 ' + add.map(shKeyText).join(', ') : '') + (rep.length ? (add.length ? ' / ' : '') + '교체 ' + rep.join(', ') : '');
          return shPublish(z, months, note);
        }).then(function (o) {
          $('dlgPick').close(); render();
          confirmBox('공용 자료 제' + o.ver.no + '판을 만들었습니다', note2(o) + '\n\n아직 이 PC에만 있습니다. 설정 ‘공용 자료 나눠 주기’에서 새 파일을 만들어 모든 부서에 나눠 주세요.', '확인', '닫기');
        }).catch(function (e) { SH_ZIP = null; go.disabled = false; upd(); toast('반영하지 못했습니다: ' + e.message); });
      } });
      var upd = function () { var c = keys.filter(function (k) { return on[k]; }).length; go.textContent = c + '개월 공용 자료에 반영'; go.disabled = !c; };
      f.appendChild(h('span', { class: 'grow' })); f.appendChild(h('button', { type: 'button', class: 'btn', text: '취소', onclick: function () { $('dlgPick').close(); } })); f.appendChild(go); upd();
    };
    draw(); if (!$('dlgPick').open) $('dlgPick').showModal();
  }
  function note2(o) { var l = o.log[o.log.length - 1]; return (l ? l.text : '') + '\n범위: ' + shRange(); }
  function sharedRemoveMonth(k) {
    shGuard().then(function (ok) {
      if (!ok) return;
      confirmBox('공용 자료에서 빼기', ymText(+k.split('-')[0], +k.split('-')[1]) + ' 「' + SHARED.months[k].file + '」을(를) 공용 자료에서 뺍니다. 새 판이 만들어집니다.', '빼기', '취소').then(function (y) {
        if (!y) return;
        shZip().then(function (z) {
          var months = MR.clone(SHARED.months), cur = months[k];
          (cur.depts || []).forEach(function (d) { z.remove(k + '/' + d + '.json'); }); delete months[k];
          return shPublish(z, months, '빼기 ' + shKeyText(k) + '(「' + cur.file + '」)');
        }).then(function () { render(); toast('뺐습니다. 새 판을 나눠 주세요'); }).catch(function (e) { SH_ZIP = null; toast('빼지 못했습니다: ' + e.message); });
      });
    });
  }
  function shEmbedScript(o) { return '<script id="easyShared">window.EASY_SHARED = ' + (o ? JSON.stringify(o).replace(/</g, '\\u003c') : 'null') + ';<\/script>'; }
  function withShared(html, o) { return html.replace(/<script id="easyShared">[\s\S]*?<\/script>/, function () { return shEmbedScript(o); }); }
  /* 나눠 주기: 공용 자료를 넣은 새 HTML(부서별 배포 자료는 빼고) / 자료 파일(.json) */
  function sharedExportHtml() {
    if (!SHARED) return;
    var html = withShared(SELF, SHARED).replace(/<script id="easyDist">[\s\S]*?<\/script>/, function () { return '<script id="easyDist">window.EASY_SINGLE = true;<\/script>'; });
    var fn = '월간업무보고_쉬운작성_공용자료_제' + SHARED.ver.no + '판.html';
    saveFile(fn, new Blob([html], { type: 'text/html;charset=utf-8' }), '.html', '웹 문서(HTML)').then(function (how) {
      if (how !== 'cancel') confirmBox('나눠 줄 파일을 만들었습니다', '「' + fn + '」\n모든 부서에 이 파일을 나눠 주세요. 열면 공용 자료 제' + SHARED.ver.no + '판(' + shRange() + ')이 들어 있습니다.\n이미 쓰던 파일을 바꾸기 어려운 부서에는 ‘자료 파일(.json)’을 보내 ‘공용 자료 받기’로 넣게 하세요.', '확인', '닫기');
    });
  }
  function sharedExportJson() {
    if (!SHARED) return;
    var fn = '월간업무보고_공용자료_제' + SHARED.ver.no + '판.json';
    saveFile(fn, new Blob([JSON.stringify(SHARED)], { type: 'application/json' }), '.json', '공용 자료(JSON)');
  }
  /* 누구나: 받은 공용 자료 파일 넣기 — 새 판만 받아들임 */
  function sharedImport() {
    pickFiles('.json,.html', false, function (fs) {
      var f = fs[0];
      readText(f).then(function (t) {
        var o;
        if (/\.html?$/i.test(f.name)) {
          var m = t.match(/<script id="easyShared">window\.EASY_SHARED = ([\s\S]*?);<\/script>/);
          if (!m || m[1] === 'null') throw new Error('이 HTML에는 공용 자료가 없습니다');
          o = JSON.parse(m[1]);
        } else o = JSON.parse(t);
        if (!shValid(o)) throw new Error('공용 자료 파일이 아닙니다');
        var c = shCompare(o, SHARED);
        if (c === 0) { toast('이미 같은 판(제' + o.ver.no + '판)이 들어 있습니다'); return; }
        if (c === -1) { confirmBox('옛 판입니다', '받은 파일은 제' + o.ver.no + '판(' + String(o.ver.issuedAt).slice(0, 10) + ')이고, 이 PC에는 더 새로운 제' + SHARED.ver.no + '판이 있습니다. 반영하지 않았습니다.', '확인', '닫기'); return; }
        var go = c === 1 ? Promise.resolve(true) : confirmBox('따로 만들어진 공용 자료입니다',
          '지금: ' + shWho(SHARED) + '\n받은 파일: ' + shWho(o) +
          '\n두 자료는 서로 다른 곳에서 고쳐졌습니다. 관리 담당(「' + (o.owner || '?') + '」)에게 어느 쪽이 맞는지 확인하세요. 받은 파일로 바꿀까요?', '받은 파일로 바꾸기', '지금 것 유지');
        return go.then(function (ok) {
          if (!ok) return;
          return shSaveLocal(o).then(function () { SHARED = o; SHARED_FORK = null; SH_ZIP = null; loadHistory(); render(); toast('공용 자료 제' + o.ver.no + '판을 넣었습니다: ' + shRange()); });
        });
      }).catch(function (e) { toast('넣지 못했습니다: ' + e.message); });
    });
  }
  function sharedPanel() {
    var v = h('div', { class: 'panel', id: 'sharedPanel' }, h('h2', { text: '공사 공용 과거 보고서 (모든 부서 공통)' }),
      h('p', { class: 'desc', text: '공사 전체 월간업무보고 한글 파일을 관리 담당 한 곳에서 모아 넣고, 그 파일을 모든 부서에 나눠 씁니다. 각 부서는 여기서 자기 부서 부분을 ‘지난달 결과’, ‘지난 보고서에서’에 씁니다.' }));
    if (SHARED_FORK) v.appendChild(h('div', { class: 'notice warn' },
      h('b', { text: '공용 자료가 두 갈래입니다. ' }),
      h('span', { text: '이 파일: ' + (SHARED_FORK.file ? shWho(SHARED_FORK.file) : '없음') + ' / 이 PC: ' + (SHARED_FORK.pc ? shWho(SHARED_FORK.pc) : '없음') + '. 관리 담당에게 확인한 뒤 맞는 쪽을 고르세요. ' }),
      h('div', { class: 'row', style: 'margin-top:6px' },
        ['file', 'pc'].map(function (w) {
          var o = SHARED_FORK[w]; if (!o) return null;
          return h('button', { type: 'button', class: 'btn sm', text: (w === 'file' ? '이 파일 것' : '이 PC 것') + '(제' + o.ver.no + '판) 쓰기', onclick: function () { shSaveLocal(o).then(function () { SHARED = o; SHARED_FORK = null; SH_ZIP = null; loadHistory(); render(); }); } });
        }))));
    if (!SHARED) v.appendChild(h('div', { class: 'notice info', text: '아직 공용 자료가 없습니다. 관리 담당이 만들어 나눠 준 파일을 쓰거나, 받은 자료 파일(.json)을 ‘공용 자료 받기’로 넣으세요.' }));
    else {
      v.appendChild(h('div', { class: 'row' }, h('span', { class: 'chip part', text: '제' + SHARED.ver.no + '판' }),
        h('span', { text: '관리 담당: ' + (SHARED.owner || '') + ' · 마지막 발행 ' + String(SHARED.ver.issuedAt).slice(0, 16).replace('T', ' ') + ' · ' + shRange() })));
      var tb = h('table', { class: 'libtbl' }, h('tr', null, h('th', { text: '보고월' }), h('th', { text: '원본 파일' }), h('th', { text: '부서·항목' }), h('th', { text: '넣은 날·곳' }), h('th', { text: '' })));
      shMonthKeys().slice().reverse().forEach(function (k) {
        var r = SHARED.months[k], mine = (r.depts || []).indexOf(DEPT) >= 0;
        tb.appendChild(h('tr', null, h('td', null, h('b', { text: shKeyText(k) })), h('td', { text: r.file }),
          h('td', { class: 'lbl', text: (r.depts || []).length + '개 부서 · ' + (r.items || '') + '건' + (mine ? '' : ' · ' + DEPT + ' 없음') }),
          h('td', { class: 'lbl', text: String(r.addedAt || '').slice(0, 10) + ' · ' + (r.by || '') }),
          h('td', null, h('button', { type: 'button', class: 'btn danger sm', text: '빼기', title: '관리 담당만', onclick: function () { sharedRemoveMonth(k); } }))));
      });
      v.appendChild(h('details', { class: 'more' }, h('summary', { text: '들어 있는 달 보기 (' + shMonthKeys().length + '개월)' }), h('div', { style: 'overflow-x:auto' }, tb)));
      if ((SHARED.log || []).length) v.appendChild(h('details', { class: 'more' }, h('summary', { text: '고친 기록' }),
        h('ul', null, SHARED.log.slice().reverse().slice(0, 30).map(function (l) { return h('li', { class: 'lbl', text: l.at + ' · ' + l.by + ' · ' + l.text }); }))));
    }
    v.appendChild(h('div', { class: 'row', style: 'margin-top:10px' },
      h('button', { type: 'button', class: 'btn', id: 'btnShImport', text: '공용 자료 받기 (.json / 나눠 받은 .html)', onclick: sharedImport })));
    var admin = h('div', { class: 'shadmin', id: 'shAdmin' }, h('h3', { text: '관리 담당: 월간업무보고 한글 파일 올리기 · 나눠 주기' + (SHARED && SHARED.owner ? ' (담당: ' + SHARED.owner + ')' : '') }),
      h('ol', { class: 'lbl' },
        h('li', { text: '공사 전체 월간업무보고 한글 파일(.hwpx)을 올립니다. 여러 달을 한꺼번에 골라도 됩니다.' }),
        h('li', { text: '확인 창에서 달마다 쓸 파일을 확인합니다. 같은 달 파일이 여러 개면 하나만 고르고, 이미 있는 달은 직접 체크해야 바뀝니다.' }),
        h('li', { text: '반영하면 발행 번호가 하나 올라갑니다(제N판). ‘나눠 줄 파일 만들기’로 만든 파일을 모든 부서에 보냅니다.' })),
      h('div', { class: 'row' },
        h('button', { type: 'button', class: 'btn pri', id: 'btnShUpload', text: '📄 월간업무보고 한글 파일 올리기', onclick: sharedUpload }),
        SHARED ? h('button', { type: 'button', class: 'btn', id: 'btnShHtml', text: '나눠 줄 파일 만들기 (.html)', onclick: sharedExportHtml }) : null,
        SHARED ? h('button', { type: 'button', class: 'btn', id: 'btnShJson', text: '자료 파일만 저장 (.json)', onclick: sharedExportJson }) : null));
    v.insertBefore(admin, v.children[2] || null);
    return v;
  }

  /* ---------- 과거 보고서 ---------- */
  function histFind(key) { return HIST.filter(function (r) { return hk(r.y, r.m) === key; })[0]; }
  var histTok = 0, BASE_TXT = null;
  function baseText() {
    if (BASE_TXT) return Promise.resolve(BASE_TXT);
    var bin = atob(TPL.history), u8 = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    return JSZip.loadAsync(u8).then(function (z) { return z.file('h.json').async('string'); }).then(function (t) { BASE_TXT = t; return t; });
  }
  function loadHistory() {
    var tok = ++histTok; HIST_READY = false; HIST = [];
    /* 기본 수록 보고서는 장안구민회관 자료입니다. 다른 부서는 가져온 보고서·배포 자료로 채웁니다. */
    var p = DEPT === DEF_DEPT ? baseText() : Promise.resolve('[]'), shr = [];
    return Promise.resolve(SHARED_READY).then(function () { return sharedReportsFor(DEPT); }).then(function (l) { shr = l; return p; }).then(function (t) {
      if (tok !== histTok) return;
      var base = JSON.parse(t), extra = loadKey(hK(), []), map = {};
      base.forEach(function (r) { r.src = '기본 수록'; map[hk(r.y, r.m)] = r; });
      (Array.isArray(extra) ? extra : []).forEach(function (r) { r.src = '이 PC에 추가'; map[hk(r.y, r.m)] = r; });
      ((EMBED && EMBED.hist) || []).forEach(function (r) { r.src = '배포판'; map[hk(r.y, r.m)] = MR.clone(r); });
      shr.forEach(function (r) { map[hk(r.y, r.m)] = r; });   /* 공용 자료가 가장 우선 */
      HIST = Object.keys(map).map(function (k) { return map[k]; }).sort(function (a, b) { return b.y - a.y || b.m - a.m; });
      HIST.forEach(function (r) { r.items.forEach(function (it, i) { it._k = hk(r.y, r.m) + '#' + i; }); });
      HIST_READY = true; render();
    }).catch(function (e) { if (tok !== histTok) return; HIST = []; HIST_READY = true; toast('과거 보고서를 불러오지 못했습니다: ' + e.message); render(); });
  }
  function addHistory(rep) {
    var extra = loadKey(hK(), []); if (!Array.isArray(extra)) extra = [];
    extra = extra.filter(function (r) { return !(r.y === rep.y && r.m === rep.m); }); extra.push(rep);
    saveKey(hK(), extra);
    rep.src = '이 PC에 추가';
    if (shHasMonth(rep.y, rep.m) && HIST.some(function (r) { return r.y === rep.y && r.m === rep.m && r.src === '공용 자료'; })) return;
    HIST = HIST.filter(function (r) { return !(r.y === rep.y && r.m === rep.m); }).concat([rep]).sort(function (a, b) { return b.y - a.y || b.m - a.m; });
    rep.items.forEach(function (it, i) { it._k = hk(rep.y, rep.m) + '#' + i; });
  }
  function plainCopy(i) { var c = MR.clone(i); delete c.id; delete c._k; delete c.needsResult; delete c.needsReview; delete c.fromPrev; delete c.fromHist; return c; }

  /* ---------- 공통: 요약 줄, 날짜 넣기 ---------- */
  function blockLine(b) {
    if (b.k === 'box') return '□ ' + MR.boxText(b);
    if (b.k === 'sub') return '   ○ ' + b.text;
    if (b.k === 'note') return '   ※ ' + b.text;
    if (b.k === 'unit' || b.k === 'plain') return String(b.text || '').trim();
    var t = b.k === 'stat' ? MR.statToTable(b) : b;
    return t.rows.map(function (r) { return '  | ' + r.map(function (c) { return String(c.t || '').replace(/\n/g, ' '); }).join(' | '); }).join('\n');
  }
  function summary(it, n) {
    var lines = [];
    it.blocks.forEach(function (b) {
      if (b.k === 'box' && b.opt && !String(b.value || '').trim()) return;
      if (b.k === 'table' || b.k === 'stat') { lines.push('[표]'); return; }
      var l = blockLine(b); if (l.trim()) lines.push(l);
    });
    return lines.slice(0, n || 3).join('\n');
  }
  function closeDatePop() { var p = $('datePop'); if (p) p.remove(); }
  function fmtRange(a, b) {
    if (!b || b === a) return MR.fmtDate(a);
    var pa = a.split('-').map(Number), pb = b.split('-').map(Number);
    var right = pb[0] !== pa[0] ? MR.fmtDate(b) : pb[1] + '. ' + pb[2] + '.(' + MR.wdOf(pb[0], pb[1], pb[2]) + ')';
    return MR.fmtDate(a) + ' ~ ' + right;
  }
  function datePopover(target) {
    closeDatePop();
    var r = target.getBoundingClientRect();
    var d1 = h('input', { type: 'date', 'aria-label': '시작 날짜' }), d2 = h('input', { type: 'date', 'aria-label': '끝 날짜(기간일 때만)' });
    var pos = { s: target.selectionStart, e: target.selectionEnd };
    var pop = h('div', { class: 'pop-date', id: 'datePop' },
      h('span', { class: 'lbl', text: '날짜' }), d1, h('span', { class: 'lbl', text: '~ (기간이면)' }), d2,
      h('button', { type: 'button', class: 'btn pri sm', text: '넣기', onclick: function () {
        if (!d1.value) { toast('날짜를 고르세요'); return; }
        var txt = fmtRange(d1.value, d2.value), v = target.value, s = pos.s == null ? v.length : pos.s, e = pos.e == null ? v.length : pos.e;
        target.value = v.slice(0, s) + txt + v.slice(e);
        target.dispatchEvent(new Event('input', { bubbles: true }));
        closeDatePop(); target.focus();
      } }), h('button', { type: 'button', class: 'btn sm', text: '닫기', onclick: closeDatePop }));
    var host = target.closest('dialog') || document.body;
    host.appendChild(pop);
    pop.style.left = Math.max(8, Math.min(r.left, window.innerWidth - 430)) + 'px';
    pop.style.top = Math.min(r.bottom + 6, window.innerHeight - 120) + 'px';
    d1.focus();
  }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeDatePop(); });
  function dateBtn(input, labelSrc) {
    var btn = h('button', { type: 'button', class: 'datebtn', title: '달력에서 골라 요일과 함께 넣기', text: '📅 날짜 넣기', onclick: function () { datePopover(input); } });
    var upd = function () { btn.classList.toggle('hidden', !isDateLabel(typeof labelSrc === 'string' ? labelSrc : labelSrc.value)); };
    if (typeof labelSrc !== 'string') labelSrc.addEventListener('input', upd);
    upd();
    return btn;
  }

  /* ---------- 항목 템플릿 ---------- */
  var TEMPLATES = [
    { key: '일반', name: '일반 업무', desc: '일정 · 장소 · 대상 · 주요내용 칸에 쓰기 (대부분 이것)' },
    { key: '정규강좌', name: '정규강좌 모집·운영', desc: '강좌수·정원·등록인원 표, 합계·등록비율 자동 계산' },
    { key: '대관 현황', name: '대관 현황', desc: '공연장·전시실 3개년 비교 표' },
    { key: '시설 공사·관리 성과', name: '시설 공사·관리', desc: '구분·일시·내용·기대효과·소요예산 표' },
    { key: '자원봉사·문화사랑방', name: '자원봉사·문화사랑방', desc: '운영일시·장소·대상·인원 칸' }
  ];
  function optBox(label) { return { k: 'box', label: label, value: '', opt: true }; }
  function newItem(tkey, sec, part, st) {
    var it;
    if (tkey === '일반') {
      it = { id: MR.uid(), sec: sec, part: part, type: '기타', title: '', blocks: [optBox('일정'), optBox('장소'), optBox('대상'), optBox('주요내용')], needsResult: false, fromPrev: false };
    } else {
      it = MR.makeItem(tkey, sec, part, st);
      if (tkey === '자원봉사·문화사랑방') it.blocks = it.blocks.map(function (b) { if (b.k === 'box') b.opt = true; return b; }).filter(function (b) { return !(b.k === 'sub' && !b.text); });
    }
    it.part = part;
    return it;
  }

  /* ======================================================================
     편집 대화상자 — 고정 칸(□ 이름 : 내용 + ○ 세부 줄), 표는 유형별 자동
     ====================================================================== */
  var ED = { it: null, st: null, onDone: null }, OPEN_SUBS = [];
  function toGroups(blocks) {
    var gs = [], cur = null;
    blocks.forEach(function (b) {
      if (b.k === 'box') { cur = { k: 'field', box: b, subs: [] }; gs.push(cur); }
      else if (b.k === 'sub' && cur) cur.subs.push(b.text || '');
      else { cur = null; gs.push({ k: 'other', b: b }); }
    });
    return gs;
  }
  function fromGroups(gs) {
    var out = [];
    gs.forEach(function (g) {
      if (g.k === 'field') { out.push(g.box); g.subs.forEach(function (t) { if (String(t).trim()) out.push({ k: 'sub', text: t }); }); }
      else out.push(g.b);
    });
    return out;
  }
  function openEditor(it, st, onDone) {
    ED.it = it; ED.st = st; ED.onDone = onDone;
    renderEditor();
    var d = $('dlgEdit');
    if (!d.open) d.showModal();
    var ti = d.querySelector('.title-in'); if (ti && !ti.value) ti.focus();
  }
  $('dlgEdit').addEventListener('close', function () { closeDatePop(); var f = ED.onDone; ED.it = null; if (f) f(); });
  function edChanged() { touch(); updatePrev(); }
  function updatePrev() {
    var host = $('edPrevBody'); if (!host || !ED.it) return;
    host.innerHTML = '';
    host.appendChild(paper({ year: ED.st.year, month: ED.st.month, reportDate: '', items: [sanitizeItem(ED.it)] }, { compact: true, part: '-' }));
  }
  function renderEditor() {
    var it = ED.it, st = ED.st; if (!it) return;
    var lead = UI.view === 'lead';
    var pm = MR.prevYM(st.year, st.month);
    $('edTitle').textContent = it.sec === 'plan' ? st.month + '월 계획 항목' : pm.m + '월 성과(결과) 항목';
    $('edDesc').textContent = '칸에 내용만 쓰면 됩니다. 비워 둔 칸(일정·장소 등)은 보고서에서 자동으로 빠집니다. 입력하는 즉시 자동 저장됩니다.';
    var b = $('edBody'); b.innerHTML = '';
    if (lead) {
      var secSel = h('select', { 'aria-label': '구분', onchange: function () { it.sec = this.value; edChanged(); renderEditor(); } },
        h('option', { value: 'plan', text: st.month + '월 계획' }), h('option', { value: 'result', text: pm.m + '월 성과' }));
      secSel.value = it.sec;
      var partSel = h('select', { 'aria-label': '파트', onchange: function () { it.part = this.value; edChanged(); } });
      (SET.parts.indexOf(it.part) < 0 ? SET.parts.concat([it.part]) : SET.parts).forEach(function (p) { partSel.appendChild(h('option', { value: p, text: p })); });
      partSel.value = it.part;
      b.appendChild(h('div', { class: 'row' }, h('span', { class: 'lbl', text: '구분' }), secSel, h('span', { class: 'lbl', text: '파트' }), partSel));
    }
    b.appendChild(h('label', { class: 'lbl', style: 'display:flex;flex-direction:column;gap:6px' }, '제목 (보고서의 번호 옆 굵은 글씨)',
      h('input', { type: 'text', class: 'title-in', value: it.title, placeholder: '예: 2027년 문화강좌 운영 방향 회의', oninput: function () { it.title = this.value; edChanged(); } })));
    if (it.needsResult || it.fromPrev) {
      b.appendChild(flagRow(it.needsResult, '계획 때 쓴 내용입니다. 바뀐 일정·실제 참여인원·결과로 고친 뒤 체크하세요.', '실적 반영 완료', function (on) { it.needsResult = !on; }));
    }
    if (it.needsReview || it.fromHist) {
      b.appendChild(flagRow(it.needsReview, (it.fromHist || '과거') + ' 보고서에서 가져온 내용입니다. 날짜·인원·예산·장소를 이번 달에 맞게 고친 뒤 체크하세요.', '내용 확인 완료 (' + (it.fromHist || '과거 보고서') + '에서 가져옴)', function (on) { it.needsReview = !on; }));
    }
    var wrap = h('div', { class: 'fields' });
    renderFields(it, wrap);
    b.appendChild(wrap);
    var gs = function () { return toGroups(it.blocks); };
    var addG = function (g) { var x = gs(); x.push(g); it.blocks = fromGroups(x); edChanged(); renderEditor(); var ins = $('edBody').querySelectorAll('.flab'); if (ins.length && g.k === 'field') ins[ins.length - 1].focus(); };
    b.appendChild(h('div', { class: 'addbar' },
      h('span', { class: 'lbl', text: '칸 더하기:' }),
      h('button', { type: 'button', class: 'btn sm', text: '+ □ 칸 (이름 : 내용)', onclick: function () { addG({ k: 'field', box: { k: 'box', label: '', value: '' }, subs: [] }); } }),
      h('button', { type: 'button', class: 'btn sm', text: '+ ※ 참고', onclick: function () { addG({ k: 'other', b: { k: 'note', text: '' } }); } }),
      h('button', { type: 'button', class: 'btn sm', text: '+ 표', onclick: function () { addG({ k: 'other', b: { k: 'table', head: 1, widths: [], rows: [[cell('구분'), cell('내용'), cell('비고')], [cell(''), cell(''), cell('')]] } }); } }),
      h('button', { type: 'button', class: 'btn sm', text: '+ 합계 자동 표', onclick: function () { addG({ k: 'other', b: { k: 'stat', unit: '(단위 : 명)', cats: ['구분1', '구분2'], rows: [{ label: '항목', v: ['', ''] }], rate: null } }); } })));
    b.appendChild(simBox(it, st));
    var f = $('edFoot'); f.innerHTML = '';
    f.appendChild(h('button', { type: 'button', class: 'btn', text: '자주 쓰는 업무로 저장', title: '매달 반복되는 업무를 저장해 두고 다음 달에 바로 불러 씁니다', onclick: function () { saveToLib(it); } }));
    f.appendChild(h('button', { type: 'button', class: 'btn danger', text: '이 항목 지우기', onclick: function () {
      confirmBox('항목 지우기', '「' + (it.title || '제목 없음') + '」 항목을 지울까요?', '지우기').then(function (ok) {
        if (!ok) return;
        st.items.splice(st.items.indexOf(it), 1);
        if (st.carry) Object.keys(st.carry).forEach(function (k) { if (st.carry[k].id === it.id) delete st.carry[k]; });
        edChanged(); $('dlgEdit').close();
      });
    } }));
    f.appendChild(h('span', { class: 'grow' }));
    f.appendChild(h('button', { type: 'button', class: 'btn pri lg', text: '다 썼어요', onclick: function () { $('dlgEdit').close(); } }));
    /* 왼쪽 입력 / 오른쪽 보고서 모양(입력하는 대로 바뀜) */
    var left = h('div', { class: 'edleft' }); while (b.firstChild) left.appendChild(b.firstChild);
    b.classList.add('edgrid'); b.appendChild(left);
    b.appendChild(h('aside', { class: 'edprev', 'aria-label': '보고서 모양 미리보기' }, h('div', { class: 'edprev-h', text: '보고서에는 이렇게 나옵니다' }), h('div', { id: 'edPrevBody' })));
    updatePrev();
  }
  function cell(t) { return { t: t, cs: 1, rs: 1 }; }
  function flagRow(pending, text, doneText, set) {
    var id = 'fl' + MR.uid();
    var cb = h('input', { type: 'checkbox', id: id, checked: !pending, onchange: function () { set(this.checked); edChanged(); renderEditor(); } });
    return h('div', { class: 'resflag' + (pending ? '' : ' done') }, cb, h('label', { for: id, text: pending ? text : doneText }));
  }
  function renderFields(it, wrap) {
    var groups = toGroups(it.blocks);
    var commit = function () { it.blocks = fromGroups(groups); edChanged(); };
    var rerender = function () { commit(); renderEditor(); };
    var remove = function (g) { groups.splice(groups.indexOf(g), 1); rerender(); };
    var xbtn = function (g) { return h('button', { type: 'button', class: 'x', 'aria-label': '이 칸 지우기', title: '이 칸 지우기', text: '✕', onclick: function () { remove(g); } }); };
    if (!groups.length) wrap.appendChild(h('p', { class: 'lbl', text: '아래 ‘칸 더하기’로 내용을 넣으세요.' }));
    groups.forEach(function (g) {
      if (g.k === 'field') {
        var bx = g.box;
        var lab = h('input', { type: 'text', class: 'flab', 'aria-label': '칸 이름', list: 'dlLabels', placeholder: '칸 이름', value: bx.label || '' });
        var val = h('input', { type: 'text', 'aria-label': (bx.label || '칸') + ' 내용', value: bx.value || '', placeholder: placeholderFor(bx.label) });
        attachList(val, bx.label);
        lab.addEventListener('input', function () { bx.label = this.value; delete bx.opt; commit(); attachList(val, bx.label); val.placeholder = placeholderFor(bx.label); });
        val.addEventListener('input', function () { bx.value = this.value; commit(); });
        var showSubs = g.subs.length || /내용/.test(bx.label || '') || OPEN_SUBS.indexOf(bx) >= 0;
        var row = h('div', { class: 'fld' }, lab, h('div', { class: 'fval' }, val, dateBtn(val, lab)), xbtn(g));
        if (showSubs) {
          var ta = h('textarea', { 'aria-label': (bx.label || '') + ' 세부 줄', rows: Math.max(3, g.subs.length + 1), placeholder: '한 줄에 하나씩 쓰면 줄마다 ○ 표시가 붙습니다\n예) 강좌발표회 및 새빛 노래자랑 행사', value: g.subs.join('\n') });
          ta.addEventListener('input', function () { g.subs = this.value.split('\n'); commit(); });
          row.appendChild(ta);
          row.appendChild(h('div', { class: 'hint', text: '○ 세부 줄 — 한 줄에 하나씩' }));
        } else if (!(bx.opt && /^(일정|장소|대상)$/.test(norm(bx.label)))) {
          row.appendChild(h('button', { type: 'button', class: 'btn ghost sm addsub', text: '+ 아래에 ○ 세부 줄 쓰기', onclick: function () { OPEN_SUBS.push(bx); renderEditor(); var t = $('edBody').querySelectorAll('textarea'); for (var q = 0; q < t.length; q++) if (!t[q].value) { t[q].focus(); break; } } }));
        }
        wrap.appendChild(row);
      } else {
        var bb = g.b, nm = { sub: '○ 세부', note: '※ 참고', unit: '단위 표기', plain: '문장', table: '표', stat: '표(합계 자동)' }[bb.k] || bb.k;
        if (bb.k === 'table' || bb.k === 'stat') {
          wrap.appendChild(h('div', { class: 'fld' }, h('div', { class: 'lbl', style: 'padding-top:8px;font-weight:700', text: nm }), h('span'), xbtn(g),
            bb.k === 'stat' ? statEditor(bb) : tableEditor(bb, rerender)));
        } else {
          var inp = h('input', { type: 'text', 'aria-label': nm, value: bb.text || '', oninput: function () { bb.text = this.value; commit(); } });
          wrap.appendChild(h('div', { class: 'fld' }, h('div', { class: 'lbl', style: 'padding-top:9px;font-weight:700', text: nm }), h('div', { class: 'fval' }, inp, dateBtn(inp, '날짜')), xbtn(g)));
        }
      }
    });
  }
  function placeholderFor(label) {
    var n = norm(label);
    if (isDateLabel(n)) return '예) 2026. 12. 3.(목) 14:00  — 오른쪽 날짜 넣기 버튼 사용';
    if (/장소/.test(n)) return '목록에서 고르거나 직접 입력';
    if (/대상/.test(n)) return '예) 수강생 및 지역 주민';
    if (/인원/.test(n)) return '예) 45명';
    if (/예산/.test(n)) return '예) 금1,500천원(수선유지비)';
    if (/내용/.test(n)) return '한 줄 요약 (세부는 아래 칸에)';
    return '내용';
  }
  function statEditor(blk) {
    var totals = MR.statTotals(blk);
    var tb = h('table'), rateCells = [];
    tb.appendChild(h('tr', null,
      h('th', { class: 'hd' }, h('input', { type: 'text', 'aria-label': '단위', value: blk.unit || '', placeholder: '(단위)', oninput: function () { blk.unit = this.value; touch(); } })),
      h('th', { class: 'hd calc', style: 'text-align:center', text: '합 계' }),
      blk.cats.map(function (c, i) { return h('th', { class: 'hd' }, h('input', { type: 'text', 'aria-label': '구분명 ' + (i + 1), value: c, oninput: function () { blk.cats[i] = this.value; touch(); } })); })));
    var hasRate = blk.rate && blk.rows[blk.rate.num] && blk.rows[blk.rate.den];
    function rates() {
      var n = blk.rows[blk.rate.num].v, d = blk.rows[blk.rate.den].v, f = function (a, b) { return b > 0 ? (a / b * 100).toFixed(2) : '-'; };
      var tn = n.reduce(function (a, x) { return a + MR.num(x); }, 0), td = d.reduce(function (a, x) { return a + MR.num(x); }, 0);
      return [f(tn, td)].concat(n.map(function (x, i) { return f(MR.num(x), MR.num(d[i])); }));
    }
    blk.rows.forEach(function (r, ri) {
      var totCell = h('td', { class: 'calc', text: MR.fmtNum(totals[ri]) });
      tb.appendChild(h('tr', null,
        h('td', null, h('input', { type: 'text', 'aria-label': '행 이름', value: r.label, oninput: function () { r.label = this.value; touch(); } })),
        totCell,
        r.v.map(function (v, ci) {
          return h('td', { class: 'num' }, h('input', { type: 'number', inputmode: 'numeric', 'aria-label': r.label + ' ' + blk.cats[ci], value: v, oninput: function () {
            r.v[ci] = this.value === '' ? '' : Number(this.value); touch();
            totCell.textContent = MR.fmtNum(MR.statTotals(blk)[ri]);
            if (hasRate) rates().forEach(function (x, i) { rateCells[i].textContent = x; });
          } }));
        })));
    });
    if (hasRate) {
      rateCells = rates().map(function (x) { return h('td', { class: 'calc', text: x }); });
      tb.appendChild(h('tr', null, h('td', { class: 'calc', style: 'text-align:left', text: blk.rate.label + ' · 자동' }), rateCells));
    }
    return h('div', { class: 'tablebox' }, tb);
  }
  function tableEditor(blk, rerender) {
    var g = MR.tableGrid(blk.rows), hasSpan = g.placed.some(function (p) { return p.cs > 1 || p.rs > 1; });
    var tb = h('table');
    blk.rows.forEach(function (row, ri) {
      var tr = h('tr');
      row.forEach(function (c, ci) {
        var isH = ri < (blk.head || 0);
        var td = h(isH ? 'th' : 'td', { class: isH ? 'hd' : null, colspan: c.cs > 1 ? c.cs : null, rowspan: c.rs > 1 ? c.rs : null });
        td.appendChild(h('input', { type: 'text', 'aria-label': (ri + 1) + '행 ' + (ci + 1) + '번째 칸', value: c.t || '', oninput: function () { c.t = this.value; touch(); } }));
        tr.appendChild(td);
      });
      tb.appendChild(tr);
    });
    var cols = g.cols;
    var bar = h('div', { class: 'row', style: 'padding:6px' },
      h('button', { type: 'button', class: 'btn sm', text: '+ 줄 추가', onclick: function () { var r = []; for (var i = 0; i < cols; i++) r.push(cell('')); blk.rows.push(r); rerender(); } }),
      h('button', { type: 'button', class: 'btn sm', text: '− 마지막 줄', onclick: function () { if (blk.rows.length > (blk.head || 0) + 1) { blk.rows.pop(); rerender(); } } }),
      hasSpan ? h('span', { class: 'lbl', text: '병합된 칸이 있어 열 추가·삭제는 막혀 있습니다' }) : [
        h('button', { type: 'button', class: 'btn sm', text: '+ 열', onclick: function () { blk.rows.forEach(function (r) { r.push(cell('')); }); blk.widths = []; rerender(); } }),
        h('button', { type: 'button', class: 'btn sm', text: '− 마지막 열', onclick: function () { if (cols > 1) { blk.rows.forEach(function (r) { r.pop(); }); blk.widths = []; rerender(); } } })]);
    return h('div', { class: 'tablebox' }, tb, bar);
  }
  function simBox(it, st) {
    var d = h('details', { class: 'simbox' });
    var sm = h('summary', { text: '과거 보고서에서 비슷한 항목 찾기 (내용 채우기)' });
    d.appendChild(sm);
    d.addEventListener('toggle', function () {
      if (!d.open) return;
      while (d.childNodes.length > 1) d.removeChild(d.lastChild);
      if (!HIST_READY) { d.appendChild(h('p', { class: 'lbl', text: '과거 보고서를 불러오는 중입니다…' })); return; }
      if (MR.normTitle(it.title).length < 2) { d.appendChild(h('p', { class: 'lbl', text: '제목을 먼저 쓰면 비슷한 제목의 과거 항목을 찾아 드립니다.' })); return; }
      var sims = [];
      HIST.forEach(function (r) { r.items.forEach(function (x) { var sc = MR.similarity(it.title, x.title); if (sc >= 0.35) sims.push({ r: r, it: x, sc: sc }); }); });
      sims.sort(function (a, b) { return b.sc - a.sc || b.r.y - a.r.y || b.r.m - a.r.m; });
      if (!sims.length) { d.appendChild(h('p', { class: 'lbl', text: '비슷한 제목이 없습니다.' })); return; }
      sims.slice(0, 5).forEach(function (x) {
        d.appendChild(h('div', { class: 'hcard' },
          h('div', { class: 'row' }, h('b', { class: 'grow', text: x.it.title }), h('span', { class: 'chip', text: x.r.y + '.' + x.r.m + '월호 ' + (x.it.sec === 'plan' ? '계획' : '성과') }), h('span', { class: 'chip', text: '비슷함 ' + Math.round(x.sc * 100) + '%' }),
            h('button', { type: 'button', class: 'btn sm', text: '이 내용으로 채우기', onclick: function () {
              confirmBox('내용 채우기', '지금 칸 내용을 ' + x.r.y + '년 ' + x.r.m + '월호 「' + x.it.title + '」 내용으로 바꿉니다. 제목은 그대로 둡니다. 날짜의 연도는 올해로 바꿉니다.', '바꾸기').then(function (ok) {
                if (!ok) return;
                var c = histCopy(x, it.sec, st);
                it.blocks = c.blocks; it.needsReview = true; it.fromHist = c.fromHist;
                if (it.type === '기타' && c.type !== '기타') it.type = c.type;
                touch(); renderEditor(); toast('채웠습니다. 날짜·인원을 이번 달에 맞게 고치세요');
              });
            } })),
          h('pre', { text: x.it.blocks.map(blockLine).join('\n') || '(내용 없음)' })));
      });
    });
    return d;
  }
  function histCopy(x, sec, st, noShift) {
    var c = MR.clone(x.it); delete c._k;
    c.id = MR.uid(); c.sec = sec; c.needsResult = false; c.fromPrev = false; c.needsReview = true; c.fromHist = x.r.y + '년 ' + x.r.m + '월호';
    if (SET.parts.indexOf(c.part) < 0) c.part = SET.parts[0];
    return MR.shiftItem(c, noShift ? 0 : st.year - x.r.y, st);
  }

  /* ---------- 자주 쓰는 업무(보관함) ---------- */
  function saveToLib(it) {
    var key = norm(it.title);
    if (!key) { toast('제목을 먼저 쓰세요'); return; }
    var entry = { id: MR.uid(), title: it.title.trim(), part: it.part, type: it.type, blocks: MR.clone(it.blocks), savedAt: new Date().toISOString().slice(0, 10) };
    var dup = LIB.filter(function (u) { return norm(u.title) === key; })[0];
    var go = dup ? confirmBox('자주 쓰는 업무 바꾸기', '「' + entry.title + '」이(가) 이미 저장되어 있습니다. 지금 내용으로 바꿀까요?', '바꾸기') : Promise.resolve(true);
    go.then(function (ok) {
      if (!ok) return;
      if (dup) { entry.id = dup.id; LIB[LIB.indexOf(dup)] = entry; } else LIB.push(entry);
      saveLib(); toast('자주 쓰는 업무로 저장했습니다: ' + entry.title);
    });
  }

  /* ======================================================================
     화면 그리기
     ====================================================================== */
  function render() {
    var app = $('app'); app.innerHTML = '';
    $('navbar').classList.toggle('hidden', UI.view !== 'staff');
    $('btnHome').classList.toggle('hidden', UI.view === 'start' || !DEPTCFG.cur);
    var db = $('btnDept'); db.classList.toggle('hidden', !DEPTCFG.cur); db.textContent = DEPT + ' ▾';
    document.title = '월간업무보고 쉬운 작성 · ' + (DEPTCFG.cur ? DEPT : '수원도시공사');
    $('ctxText').textContent = UI.view === 'staff' && S ? '직원 · ' + ymText(S.year, S.month) + (S.part && SET.parts.length > 1 ? ' · ' + S.part + ' 파트' : '')
      : UI.view === 'lead' && L ? '팀장 · ' + ymText(L.year, L.month) + ' 모아서 보고서 만들기' : UI.view === 'set' ? '설정' : UI.view === 'dept' ? '부서 선택' : '';
    if (UI.view === 'start') renderStart(app);
    else if (UI.view === 'staff') renderStaff(app);
    else if (UI.view === 'lead') renderLead(app);
    else if (UI.view === 'dept') renderDeptPick(app);
    else renderSettings(app);
    addBackBar(app); syncHistory();
  }
  /* 뒤로가기: 화면 위쪽 ‘← 이전’ 버튼 + 브라우저 뒤로가기(마우스 뒤로 버튼 포함) */
  function backTarget() {
    if (UI.view === 'staff') return UI.step > 1 ? { label: '← 이전 단계: ' + STEP_NAMES[UI.step - 2], go: function () { goStep(UI.step - 1); } } : { label: '← 처음 화면', go: function () { saveStaffNow(); UI.view = 'start'; render(); window.scrollTo(0, 0); } };
    if (UI.view === 'lead') return { label: '← 처음 화면', go: function () { saveLeadNow(); UI.view = 'start'; render(); window.scrollTo(0, 0); } };
    if (UI.view === 'set') return { label: '← 돌아가기', go: function () { UI.view = UI.settingsFrom || 'start'; render(); window.scrollTo(0, 0); } };
    if (UI.view === 'dept' && DEPTCFG.cur) return { label: '← 처음 화면', go: function () { UI.view = 'start'; render(); window.scrollTo(0, 0); } };
    return null;
  }
  function addBackBar(app) {
    var t = backTarget(); if (!t) return;
    var bar = h('div', { class: 'backbar' }, h('button', { type: 'button', class: 'btn', id: 'btnBack', text: t.label, onclick: t.go }));
    app.insertBefore(bar, app.firstChild);
  }
  var HIST_LAST = null, FROM_POP = false;
  function syncHistory() {
    var key = UI.view + ':' + (UI.view === 'staff' ? UI.step : '');
    if (HIST_LAST === null) { try { history.replaceState({ v: UI.view, s: UI.step }, ''); } catch (e) {} }
    else if (key !== HIST_LAST && !FROM_POP) { try { history.pushState({ v: UI.view, s: UI.step }, ''); } catch (e) {} }
    HIST_LAST = key; FROM_POP = false;
  }
  window.addEventListener('popstate', function (e) {
    var d = document.querySelector('dialog[open]'); if (d) d.close();
    var st = e.state; if (!st) st = { v: 'start', s: 1 };
    if (st.v === 'staff' && !(S && S.part)) st = { v: 'start', s: 1 };
    if (st.v === 'lead' && !L) st = { v: 'start', s: 1 };
    saveStaffNow(); saveLeadNow();
    UI.view = st.v; UI.step = st.s || 1; FROM_POP = true; render(); window.scrollTo(0, 0);
  });

  /* ---------- 시작 화면 ---------- */
  function deptList() { return DEPTS_DEFAULT.concat(DEPTCFG.custom.filter(function (d) { return DEPTS_DEFAULT.indexOf(d) < 0; })); }
  function pickDept(d) {
    d = String(d || '').trim().replace(/\s+/g, ' ');
    if (d.length < 2 || d.length > 20) { toast('부서 이름은 2~20자로 입력하세요'); return; }
    if (S || L) { saveStaffNow(); saveLeadNow(); }
    if (deptList().indexOf(d) < 0) DEPTCFG.custom.push(d);
    DEPTCFG.cur = d; saveKey(DEPT_KEY, DEPTCFG);
    loadDept(d); UI.view = 'start'; UI.step = 1; render(); window.scrollTo(0, 0);
    toast(d + '(으)로 시작합니다. 부서는 언제든 위 이름을 눌러 바꿀 수 있습니다');
    if (!loadKey(TOUR_KEY, null)) setTimeout(function () { if (UI.view === 'start' && !TOUR) startTour(startTourSteps()); }, 500);
  }
  function renderDeptPick(app) {
    var first = !DEPTCFG.cur, wrap = h('div', { class: 'start deptpick' });
    wrap.appendChild(h('div', null, h('h2', { text: first ? '어느 부서에서 쓰시나요?' : '부서 바꾸기' }),
      h('p', { class: 'intro', text: '수원도시공사 월간업무보고 작성 도구입니다. 부서를 고르면 그 부서의 파트·자주 쓰는 업무·과거 보고서가 따로 저장됩니다. 한 번 고르면 다음에도 기억합니다.' })));
    var grid = h('div', { class: 'deptgrid', role: 'list' });
    var q = h('input', { type: 'search', class: 'deptq', id: 'deptQ', placeholder: '부서 이름 검색 (예: 연화장)', 'aria-label': '부서 검색', oninput: function () { draw(); } });
    var draw = function () {
      grid.innerHTML = ''; var t = norm(q.value);
      var list = deptList().filter(function (d) { return !t || norm(d).indexOf(t) >= 0; });
      list.forEach(function (d) { grid.appendChild(h('button', { type: 'button', role: 'listitem', class: 'dept' + (DEPTCFG.cur === d ? ' cur' : ''), text: d, onclick: function () { pickDept(d); } })); });
      if (!list.length) grid.appendChild(h('div', { class: 'lbl', text: '목록에 없습니다. 아래 칸에 부서 이름을 직접 입력하세요.' }));
    };
    var nm = h('input', { type: 'text', id: 'deptNew', placeholder: '예: 새 부서 이름', maxlength: '20', 'aria-label': '부서 직접 입력', onkeydown: function (e) { if (e.key === 'Enter') pickDept(this.value); } });
    wrap.appendChild(h('div', { class: 'panel' }, q, grid));
    wrap.appendChild(h('div', { class: 'panel' }, h('b', { text: '목록에 없는 부서' }),
      h('div', { class: 'row', style: 'margin-top:8px' }, nm, h('button', { type: 'button', class: 'btn pri', id: 'deptAdd', text: '이 부서로 시작', onclick: function () { pickDept(nm.value); } }))));
    if (!first) wrap.appendChild(h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn', text: '← 그대로 두기', onclick: function () { UI.view = 'start'; render(); } })));
    app.appendChild(wrap); draw();
  }
  function loadDept(d) {
    DEPT = d; S = null; L = null; EMBED = embedFor(d);
    SET = loadKey(sK(), null);
    if (!SET || !SET.parts || !SET.fields || !SET.dateWords) SET = (EMBED && EMBED.settings) ? MR.clone(EMBED.settings) : defaultSettings();
    LIB = loadKey(lK(), []); if (!Array.isArray(LIB)) LIB = [];
    fixLib();
    if (EMBED && Array.isArray(EMBED.library)) {
      var added = 0;
      EMBED.library.forEach(function (u) { if (!LIB.some(function (x) { return norm(x.title) === norm(u.title); })) { LIB.push(u); added++; } });
      if (added) saveKey(lK(), LIB);
    }
    buildDatalists(); loadHistory();
  }
  function embedFor(d) {
    var best = null;
    EMBEDS.forEach(function (e) {
      if ((e.dept || DEF_DEPT) !== d) return;
      if (!best || (e.year * 12 + e.month) > (best.year * 12 + best.month)) best = e;
    });
    return best;
  }
  function renderStart(app) {
    if (!DEPTCFG.cur) { renderDeptPick(app); return; }
    var pref = STAFF.pref, w = pref && STAFF.ws[wsKey(pref.y, pref.m, pref.part)];
    var lw = LEAD.cur && LEAD.ws[LEAD.cur];
    app.appendChild(h('div', { class: 'start' },
      h('div', null, h('h2', { text: '무엇을 하시겠어요?' }), h('p', { class: 'intro', text: DEPT + ' 월간업무보고 — 직원은 내 몫만 쓰고, 팀장은 모아서 한글(HWPX) 보고서를 만듭니다.' })),
      h('div', { class: 'deptbar', id: 'deptBar' }, h('span', { class: 'lbl', text: '내 부서' }), h('b', { text: DEPT }), h('button', { type: 'button', class: 'btn sm', text: '부서 바꾸기', onclick: function () { UI.view = 'dept'; render(); } })),
      EMBED ? h('div', { class: 'embedinfo', text: '지금은 ' + ymText(EMBED.year, EMBED.month) + ' 배포 자료가 들어 있습니다. 지난달(' + (EMBED.base ? EMBED.base.m + '월호' : '') + ') 계획이 들어 있어 ‘지난달 결과’ 단계에 바로 나타납니다.' }) : null,
      h('div', { class: 'embedinfo', id: 'sharedInfo', text: SHARED ? '공사 공용 과거 보고서 ' + shLabel() + ' · ' + shRange() + (SHARED_FORK ? ' — ⚠ 두 갈래가 있습니다. 설정에서 정리하세요' : '') : '공사 공용 과거 보고서: 아직 없음 (설정에서 받을 수 있습니다)' }),
      h('div', { class: 'roles' },
        h('button', { type: 'button', class: 'role', id: 'roleStaff', onclick: goStaff },
          h('span', { class: 'who', text: '직원' }), h('b', { text: '내 파트 작성하기' }),
          h('span', { text: '보고월을 확인하고 4단계로 씁니다. 다 쓰면 ‘제출하기’로 파일 1개를 받아 팀장에게 보냅니다.' }),
          w && w.items.length ? h('span', { class: 'now', text: '이어서 쓰기: ' + ymText(w.year, w.month) + ' ' + w.part + ' 파트 · ' + w.items.length + '건 작성 중' }) : null),
        h('button', { type: 'button', class: 'role', id: 'roleLead', onclick: goLead },
          h('span', { class: 'who', text: '팀장' }), h('b', { text: '모아서 보고서 만들기' }),
          h('span', { text: '직원들이 보낸 제출 파일을 끌어다 놓고, 순서를 정리한 뒤 HWPX 보고서와 다음 달 배포판을 만듭니다.' }),
          lw && lw.items.length ? h('span', { class: 'now', text: '이어서: ' + ymText(lw.year, lw.month) + ' · ' + lw.items.length + '건 모음' }) : null)),
      h('div', { class: 'startlinks' },
        h('button', { type: 'button', class: 'btn sm', id: 'btnGoShared', text: '📄 공용 과거 보고서(월간업무보고 한글 파일) 올리기·받기', onclick: function () { UI.settingsFrom = 'start'; UI.view = 'set'; render(); setTimeout(function () { var p = $('sharedPanel'); if (p) p.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 50); } }),
        h('span', { class: 'lbl', text: '자료는 이 PC에만 저장되고 인터넷으로 보내지 않습니다.' }))));
  }
  function goStaff() {
    var p = STAFF.pref, ym;
    if (EMBED && (!p || cmpYM({ y: p.y, m: p.m }, { y: EMBED.year, m: EMBED.month }) < 0)) ym = { y: EMBED.year, m: EMBED.month };
    else if (p) ym = { y: p.y, m: p.m };
    else ym = defaultYM();
    var part = p && p.part && SET.parts.indexOf(p.part) >= 0 ? p.part : null;
    if (!part && SET.parts.length === 1) part = SET.parts[0];
    if (part) openStaffWork(ym.y, ym.m, part); else { S = newWork(ym.y, ym.m, null); }
    UI.view = 'staff'; UI.step = 1; render(); window.scrollTo(0, 0);
    if (!loadKey(TOUR_KEY + '-staff', null)) setTimeout(function () { startTour(staffTour()); saveKey(TOUR_KEY + '-staff', 1); }, 350);
  }
  function goLead() {
    var k = LEAD.cur, ym;
    if (k && LEAD.ws[k] && LEAD.ws[k].dept === DEPT) { L = LEAD.ws[k]; L.received = L.received || {}; }
    else {
      ym = EMBED ? { y: EMBED.year, m: EMBED.month } : defaultYM();
      openLeadWork(ym.y, ym.m);
    }
    UI.view = 'lead'; render(); window.scrollTo(0, 0);
  }

  /* ---------- 직원: 4단계 ---------- */
  function renderStaff(app) {
    var wz = h('div', { class: 'wiz' });
    var steps = h('div', { class: 'steps', id: 'stepsBar', role: 'navigation', 'aria-label': '작성 단계' });
    STEP_NAMES.forEach(function (nm, i) {
      var n = i + 1;
      steps.appendChild(h('button', { type: 'button', class: (n === UI.step ? 'cur' : (n < UI.step ? 'done' : '')), 'aria-current': n === UI.step ? 'step' : null, onclick: function () { goStep(n); } },
        h('div', { class: 'bar' }), h('span', { text: n + '. ' + nm })));
    });
    wz.appendChild(steps);
    if (UI.step === 1) step1(wz);
    else if (UI.step === 2) step2(wz);
    else if (UI.step === 3) step3(wz);
    else step4(wz);
    app.appendChild(wz);
    $('btnPrev').disabled = UI.step === 1;
    $('btnPrev').textContent = '이전';
    $('btnNext').classList.toggle('hidden', UI.step === 4);
    $('btnNext').textContent = UI.step === 3 ? '다음: 확인하고 제출' : '다음: ' + STEP_NAMES[UI.step];
    $('btnNext').disabled = UI.step === 1 && !(S && S.part);
    $('btnNext').title = '단축키 Alt + →'; $('btnPrev').title = '단축키 Alt + ←';
    $('navInfo').textContent = S && S.part ? ymText(S.year, S.month) + ' · ' + S.part + ' 파트 · 계획 ' + count('plan') + '건 · 결과 ' + count('result') + '건' : '';
  }
  function count(sec) { return S.items.filter(function (i) { return i.sec === sec; }).length; }
  function goStep(n) {
    if (n > 1 && !(S && S.part)) { toast('먼저 내 파트를 고르세요'); UI.step = 1; render(); return; }
    UI.step = n; render(); window.scrollTo(0, 0);
  }
  $('btnPrev').onclick = function () { if (UI.step > 1) goStep(UI.step - 1); };
  $('btnNext').onclick = function () { if (UI.step < 4) goStep(UI.step + 1); };

  document.addEventListener('keydown', function (e) {
    if (UI.view !== 'staff' || !e.altKey || TOUR || document.querySelector('dialog[open]')) return;
    if (e.key === 'ArrowRight' && UI.step < 4) { e.preventDefault(); goStep(UI.step + 1); }
    else if (e.key === 'ArrowLeft' && UI.step > 1) { e.preventDefault(); goStep(UI.step - 1); }
  });
  function stepHead(wz, title, desc) { wz.appendChild(h('div', { class: 'stephead' }, h('h2', { text: title }), h('p', { text: desc }))); }

  function step1(wz) {
    if (!S.part && SET.parts.length === 1) openStaffWork(S.year, S.month, SET.parts[0]);
    stepHead(wz, SET.parts.length > 1 ? '1. 보고월과 내 파트를 고르세요' : '1. 보고월을 확인하세요', '한 번 고르면 다음에 열 때도 기억합니다.');
    var sy = h('select', { 'aria-label': '보고 연도' }), sm = h('select', { 'aria-label': '보고 월' });
    for (var y = 2025; y <= 2030; y++) sy.appendChild(h('option', { value: y, text: y + '년' }));
    for (var m = 1; m <= 12; m++) sm.appendChild(h('option', { value: m, text: m + '월호' }));
    sy.value = S.year; sm.value = S.month;
    var onYM = function () {
      var y2 = +sy.value, m2 = +sm.value;
      if (S.part) openStaffWork(y2, m2, S.part); else S = newWork(y2, m2, null);
      render();
    };
    sy.onchange = onYM; sm.onchange = onYM;
    var pm = MR.prevYM(S.year, S.month);
    var pp = h('div', { class: 'partpick', role: 'group', 'aria-label': '내 파트' });
    SET.parts.forEach(function (p) {
      pp.appendChild(h('button', { type: 'button', 'aria-pressed': S.part === p ? 'true' : 'false', text: p, onclick: function () { openStaffWork(S.year, S.month, p); render(); } }));
    });
    var addIn = h('input', { type: 'text', 'aria-label': '새 파트 이름', placeholder: '예: 운영팀', maxlength: '20' });
    var addBtn = h('button', { type: 'button', class: 'btn sm', text: '파트 추가', onclick: function () {
      var v = addIn.value.trim(); if (!v) return;
      if (SET.parts.indexOf(v) < 0) { SET.parts.push(v); saveSet(); }
      openStaffWork(S.year, S.month, v); render();
    } });
    wz.appendChild(h('div', { class: 'panel formgrid' },
      h('span', { class: 'k', text: '보고월' }), h('div', { class: 'row' }, sy, sm, h('span', { class: 'lbl', text: '→ ' + S.month + '월 계획과 ' + pm.m + '월 결과를 씁니다' })),
      h('span', { class: 'k', text: SET.parts.length > 1 ? '내 파트' : '내 파트(팀)' }), h('div', { style: 'display:flex;flex-direction:column;gap:8px' }, pp,
        h('details', { class: 'more' }, h('summary', { text: '내 파트(팀)가 목록에 없나요?' }), h('div', { class: 'row', style: 'margin-top:8px' }, addIn, addBtn)))));
    if (S.part) {
      var n = S.items.length;
      wz.appendChild(h('div', { class: 'notice ' + (n ? 'ok' : 'info'), text: n ? '이 달·이 파트로 이미 ' + n + '건을 써 두었습니다. ‘다음’을 눌러 이어서 쓰세요.' : '좋습니다. ‘다음’을 눌러 지난달 결과부터 정리합니다.' }));
    }
    wz.appendChild(h('details', { class: 'more' }, h('summary', { text: '예전에 저장한 파일로 이어서 쓰기 (.hwpx / .월보 / .json)' }),
      h('p', { class: 'lbl', text: '다른 PC에서 쓰던 내용이나 예전 작성 도구의 작업 파일을 불러옵니다. 지금 이 달·파트에 쓴 내용은 파일 내용으로 바뀝니다.' }),
      h('button', { type: 'button', class: 'btn', text: '파일 고르기', onclick: function () {
        pickFiles('.hwpx,.월보,.json', false, function (fs) {
          readSubmitFile(fs[0]).then(function (o) {
            var part = o.part || S.part;
            if (!part) { toast('파일에 파트 정보가 없습니다. 먼저 내 파트를 고르세요'); return; }
            var items = o.part ? o.items : o.items.filter(function (i) { return i.part === part; });
            if (!items.length) items = o.items;
            return confirmBox('이어서 쓰기', '「' + fs[0].name + '」(' + ymText(o.year, o.month) + ', ' + part + ' 파트, ' + items.length + '건)을 불러옵니다.', '불러오기').then(function (ok) {
              if (!ok) return;
              if (SET.parts.indexOf(part) < 0) { SET.parts.push(part); saveSet(); }
              openStaffWork(o.year, o.month, part);
              S.items = items.map(function (i) { i.part = part; return i; }); S.carry = o.carry || {};
              saveStaffNow(); render(); toast('불러왔습니다');
            });
          }).catch(function (e) { toast('열 수 없습니다: ' + e.message); });
        });
      } })));
  }

  /* 2단계: 지난달 계획 카드 — 보고서가 있는 아무 달이나 골라 불러온다 */
  function prevDefaultYM() { return MR.prevYM(S.year, S.month); }
  function prevSel() {
    var d = prevDefaultYM(), s = S.prevSel;
    if (!s || !s.y || !s.m) return d;
    var v = { y: +s.y, m: +s.m };
    if (!(v.m >= 1 && v.m <= 12) || !(v.y >= 2000 && v.y <= 2100)) return d;
    return v;
  }
  function isPrevDefault(sel) { var d = prevDefaultYM(); return sel.y === d.y && sel.m === d.m; }
  function setPrevSel(v) {
    var d = prevDefaultYM();
    if (+v.y === d.y && +v.m === d.m) delete S.prevSel; else S.prevSel = { y: +v.y, m: +v.m };
    saveStaff(); render();
  }
  /* 제목에 쓸 달 이름 — 같은 해면 ‘3월’, 다른 해면 ‘2025년 3월’ */
  function monLabel(sel) { return sel.y === S.year ? sel.m + '월' : sel.y + '년 ' + sel.m + '월'; }
  function prevPool() {
    var sel = prevSel(), fp = S.prevPool;
    /* 파일에서 불러온 계획은 불러올 때의 달에서만 쓴다(달을 바꾸면 그 달 보고서를 본다).
       예전 판에서 불러와 둔 자료(연·월 기록 없음)는 기본값인 지난달 것으로 본다. */
    if (fp && fp.items && fp.items.length) {
      var dflt = prevDefaultYM(), fy = fp.y == null ? dflt.y : fp.y, fm = fp.m == null ? dflt.m : fp.m;
      if (fy === sel.y && fm === sel.m) return { src: fp.src, items: fp.items, file: true, y: sel.y, m: sel.m };
    }
    var rep = histFind(hk(sel.y, sel.m));
    if (!rep) return null;
    return { src: ymText(rep.y, rep.m) + (rep.src === '배포판' ? ' (배포판)' : rep.src === '이 PC에 추가' ? ' (이 PC)' : ' (수록 보고서)'), items: rep.items.filter(function (i) { return i.sec === 'plan'; }), y: rep.y, m: rep.m };
  }
  /* 연·월 고르기: ◀ [2026년] [11월호 · 자료 있음] ▶ */
  function pickYears(baseY) {
    var ys = {}, out = [], y;
    HIST.forEach(function (r) { ys[r.y] = 1; });
    for (y = baseY - 6; y <= baseY + 1; y++) ys[y] = 1;
    Object.keys(ys).forEach(function (k) { out.push(+k); });
    out.sort(function (a, b) { return b - a; });
    return out;
  }
  function ymPicker(v, onChange, opt) {
    opt = opt || {};
    var cur = { y: +v.y, m: +v.m };
    var years = pickYears(opt.baseYear || S.year);
    if (years.indexOf(cur.y) < 0) { years.push(cur.y); years.sort(function (a, b) { return b - a; }); }
    var ys = h('select', { 'aria-label': '연도' });
    years.forEach(function (y) { ys.appendChild(h('option', { value: y, text: y + '년' })); });
    ys.value = cur.y;
    var ms = h('select', { 'aria-label': '월' });
    var fill = function () {
      var y = +ys.value, keep = Math.min(12, Math.max(1, +ms.value || cur.m));
      ms.innerHTML = '';
      for (var m = 1; m <= 12; m++) ms.appendChild(h('option', { value: m, text: m + '월호' + (histFind(hk(y, m)) ? ' · 자료 있음' : '') }));
      ms.value = keep;
    };
    fill(); ms.value = cur.m;
    var chip = h('span', { class: 'chip' });
    var updChip = function () {
      var has = !!histFind(hk(+ys.value, +ms.value));
      chip.className = 'chip' + (has ? ' ok' : '');
      chip.textContent = has ? '자료 있음' : '자료 없음';
    };
    updChip();
    var fire = function () { updChip(); onChange({ y: +ys.value, m: +ms.value }); };
    ys.onchange = function () { fill(); fire(); };
    ms.onchange = fire;
    var shift = function (d) {
      var t = (+ys.value) * 12 + (+ms.value - 1) + d;
      onChange({ y: Math.floor(t / 12), m: t % 12 + 1 });
    };
    return h('div', { class: 'row ymbar' },
      h('button', { type: 'button', class: 'btn sm', 'aria-label': '한 달 앞', title: '한 달 앞', text: '◀', onclick: function () { shift(-1); } }),
      ys, ms,
      h('button', { type: 'button', class: 'btn sm', 'aria-label': '한 달 뒤', title: '한 달 뒤', text: '▶', onclick: function () { shift(1); } }),
      chip);
  }
  function step2(wz) {
    var sel = prevSel(), def = isPrevDefault(sel), dm = prevDefaultYM();
    if (!HIST_READY) {
      stepHead(wz, def ? '2. 지난달(' + sel.m + '월) 계획은 어떻게 되었나요?' : '2. ' + ymText(sel.y, sel.m) + ' 계획은 어떻게 되었나요?', '과거 보고서를 찾는 중입니다.');
      wz.appendChild(h('div', { class: 'empty', text: '과거 보고서를 찾는 중입니다…' }));
      return;
    }
    stepHead(wz, def ? '2. 지난달(' + sel.m + '월) 계획은 어떻게 되었나요?' : '2. ' + ymText(sel.y, sel.m) + ' 계획은 어떻게 되었나요?', '카드마다 하나만 누르세요. ‘예정대로 함’이면 참여인원 같은 숫자만 넣으면 됩니다.');
    wz.appendChild(h('div', { class: 'panel', style: 'padding:12px 14px;display:flex;flex-direction:column;gap:8px' },
      h('div', { class: 'row' }, h('b', { class: 'lbl', text: '불러올 달' }), ymPicker(sel, setPrevSel, { baseYear: S.year }),
        def ? null : h('button', { type: 'button', class: 'btn ghost sm', text: '지난달(' + dm.m + '월)로 되돌리기', onclick: function () { setPrevSel(dm); } })),
      h('div', { class: 'lbl', text: '◀ ▶로 달을 넘기면 그 달 보고서의 계획을 바로 불러옵니다. 지난 보고서가 있는 아무 달이나 골라도 됩니다.' + (def ? '' : ' 지난달은 ' + ymText(dm.y, dm.m) + '입니다.') })));
    var pool = prevPool();
    var srcRow = h('div', { class: 'row' });
    if (pool) srcRow.appendChild(h('span', { class: 'lbl', text: '불러온 곳: ' + pool.src + ' · 계획 ' + pool.items.length + '건' }));
    srcRow.appendChild(h('span', { class: 'grow' }));
    srcRow.appendChild(h('button', { type: 'button', class: 'btn sm', text: '다른 파일에서 ' + sel.m + '월 계획 불러오기', title: '.hwpx, .월보, .json', onclick: pickPrevFile }));
    if (pool && pool.file) srcRow.appendChild(h('button', { type: 'button', class: 'btn ghost sm', text: '수록된 보고서로 되돌리기', onclick: function () { S.prevPool = null; saveStaff(); render(); } }));
    wz.appendChild(srcRow);
    if (!pool) {
      wz.appendChild(h('div', { class: 'empty' }, h('div', { text: sel.y + '년 ' + sel.m + '월호 ' + DEPT + ' 보고서가 아직 없습니다.' }),
        h('div', { text: '◀ ▶나 위의 연·월에서 자료가 있는 다른 달을 고르거나, ‘다른 파일에서 ' + sel.m + '월 계획 불러오기’로 그 달 월간업무보고(.hwpx)를 직접 고르세요. 공사 전체 보고서 파일이면 「' + DEPT + '」 부분만 자동으로 가져옵니다. 이번이 첫 달이면 3단계로 넘어가도 됩니다.' }),
        h('div', { class: 'row', style: 'margin-top:8px' }, h('button', { type: 'button', class: 'btn pri', id: 'btnPrevImport', text: sel.m + '월 보고서(.hwpx) 파일에서 가져오기', onclick: function () {
          pickFiles('.hwpx', true, function (fs) { importHistoryFiles(fs).then(function (added) { if (added && added.length) { var a = added[added.length - 1]; setPrevSel({ y: a.y, m: a.m }); } }); });
        } }), h('span', { class: 'lbl', text: '공사 전체 보고서(.hwpx)를 고르면 「' + DEPT + '」 부분만 골라 이 PC의 과거 보고서에 보관하고, 그 달을 ‘자료 있음’으로 바꿉니다.' }))));
    } else {
      var mine = pool.items.filter(function (x) { return x.part === S.part; });
      var others = pool.items.filter(function (x) { return x.part !== S.part; });
      var cards = h('div', { class: 'cards' });
      if (!mine.length) cards.appendChild(h('div', { class: 'notice info', text: S.part + ' 파트로 분류된 지난달 계획이 없습니다. 아래 ‘다른 파트로 분류된 지난달 계획’에서 내 업무를 고르면 이 보고서의 ‘' + S.part + '’ 파트 성과로 들어갑니다.' }));
      mine.forEach(function (x, i) { cards.appendChild(carryCard(x, poolKey(pool, x, i))); });
      if (mine.length) {
        var doneN = mine.filter(function (x, i) { return S.carry[poolKey(pool, x, i)]; }).length;
        wz.appendChild(h('div', { class: 'prog' }, h('div', { class: 'progbar', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(mine.length), 'aria-valuenow': String(doneN) }, h('i', { style: 'width:' + Math.round(doneN / mine.length * 100) + '%' })),
          h('span', { class: 'lbl', text: mine.length + '건 중 ' + doneN + '건 정리' + (doneN === mine.length ? ' — 모두 끝났습니다' : '') })));
      }
      var pend = mine.filter(function (x, i) { return !S.carry[poolKey(pool, x, i)]; });
      if (pend.length > 1) wz.appendChild(h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn', id: 'btnAllDone', text: '남은 ' + pend.length + '건 모두 ‘예정대로 함’으로', onclick: function () {
        pend.forEach(function (x) { setCarry(x, poolKey(pool, x, mine.indexOf(x)), 'done', true); }); render();
        toast(pend.length + '건을 ‘예정대로 함’으로 했습니다. 참여인원 같은 숫자는 각 카드에서 넣으세요');
      } }), h('span', { class: 'lbl', text: '대부분 예정대로 했다면 먼저 누르고, 바뀐 카드만 고르세요.' })));
      wz.appendChild(cards);
      if (others.length) {
        var picked = others.filter(function (x, i) { return S.carry[poolKey(pool, x, 'o' + i)]; }).length;
        var det = h('details', { class: 'more' }, h('summary', { text: '다른 파트로 분류된 지난달 계획 ' + others.length + '건' + (picked ? ' (고른 것 ' + picked + '건)' : '') + ' — 내 업무가 섞여 있으면 여기서 고르세요' }));
        if (UI.showOthers || !mine.length) det.open = true;
        det.addEventListener('toggle', function () { UI.showOthers = det.open; });
        var oc = h('div', { class: 'cards', style: 'margin-top:10px' });
        others.forEach(function (x, i) { oc.appendChild(carryCard(x, poolKey(pool, x, 'o' + i), true)); });
        det.appendChild(oc);
        wz.appendChild(det);
      }
    }
    /* 다른 달 카드에서 정리해 둔 결과도 이 보고서에 들어가므로 숨기지 않고 알린다 */
    var curKey = hk(sel.y, sel.m), otherMon = {};
    S.items.forEach(function (i) { if (i.sec === 'result' && i.fromPrev && i.srcYM && i.srcYM !== curKey) otherMon[i.srcYM] = (otherMon[i.srcYM] || 0) + 1; });
    var otherKeys = Object.keys(otherMon);
    if (otherKeys.length) {
      var otherTot = otherKeys.reduce(function (a, k) { return a + otherMon[k]; }, 0);
      wz.appendChild(h('div', { class: 'notice warn' },
        h('div', { text: '다른 달 카드에서 정리한 결과 ' + otherTot + '건도 이 보고서에 함께 들어갑니다. 그 달로 돌아가 고치거나 취소할 수 있습니다.' }),
        h('div', { class: 'row', style: 'margin-top:6px' }, otherKeys.map(function (k) {
          var p = k.split('-');
          return h('button', { type: 'button', class: 'btn sm', text: ymText(+p[0], +p[1]) + ' ' + otherMon[k] + '건 보기', onclick: function () { setPrevSel({ y: +p[0], m: +p[1] }); } });
        }))));
    }
    var extra = S.items.filter(function (i) { return i.sec === 'result' && !i.fromPrev; });
    var box = h('div', { class: 'panel', style: 'padding:16px 18px;display:flex;flex-direction:column;gap:10px' },
      h('div', { class: 'row' }, h('b', { text: '계획에 없던 ' + monLabel(sel) + ' 성과' }), h('span', { class: 'lbl', text: monLabel(sel) + ' 계획에는 없었지만 한 일이 있으면 더하세요.' }), h('span', { class: 'grow' }),
        h('button', { type: 'button', class: 'btn', text: '+ 성과 새로 쓰기', onclick: function () { chooseTemplate('result'); } })));
    if (extra.length) { var l = h('div', { class: 'cards' }); extra.forEach(function (it) { l.appendChild(itemCard(it, S)); }); box.appendChild(l); }
    wz.appendChild(box);
  }
  function poolKey(pool, x, i) { return (pool.file ? 'f:' : '') + (x._k || ('p' + i)) + ':' + MR.normTitle(x.title).slice(0, 20); }
  function pickPrevFile() {
    pickFiles('.hwpx,.월보,.json', false, function (fs) {
      readReportFile(fs[0]).then(function (o) {
        var items = o.items.filter(function (i) { return i.sec === 'plan'; }).map(function (i, n) { var c = MR.clone(i); c._k = 'file#' + n; return c; });
        if (!items.length) { toast('이 파일에서 계획 항목을 찾지 못했습니다'); return; }
        var sel = prevSel();
        S.prevPool = { src: fs[0].name, items: items, y: sel.y, m: sel.m };
        saveStaff(); render();
        toast('계획 ' + items.length + '건을 불러왔습니다' + (o.month && +o.month !== sel.m ? ' — 주의: ' + o.month + '월호 파일입니다(고른 달은 ' + sel.m + '월)' : ''));
      }).catch(function (e) { toast('읽을 수 없습니다: ' + e.message); });
    });
  }
  function carryCard(x, key, other) {
    var c = S.carry[key], st = c && c.st, res = c && c.id ? S.items.filter(function (i) { return i.id === c.id; })[0] : null;
    if (c && c.st !== 'cancel' && !res) { delete S.carry[key]; c = null; st = null; }
    var card = h('div', { class: 'card' + (st ? ' s-' + st : '') });
    card.appendChild(h('div', { class: 'ct', text: x.title || '(제목 없음)' }));
    card.appendChild(h('div', { class: 'cmeta' }, other ? h('span', { class: 'chip', text: x.part + ' 파트로 분류됨' }) : null,
      st === 'done' ? h('span', { class: 'chip ok', text: '예정대로 함' }) : st === 'changed' ? h('span', { class: 'chip warn', text: res && res.needsResult ? '변경됨 · 고쳐 쓰기 필요' : '변경됨 · 고쳐 씀' }) : st === 'cancel' ? h('span', { class: 'chip', text: '취소 — 보고서에 넣지 않음' }) : h('span', { class: 'chip warn', text: '아직 고르지 않음' })));
    var sm = summary(res || x, 3); if (sm) card.appendChild(h('div', { class: 'csum', text: sm }));
    var set = function (ns) { setCarry(x, key, ns); };
    card.appendChild(h('div', { class: 'choice3' },
      h('button', { type: 'button', class: 'c-done', 'aria-pressed': st === 'done' ? 'true' : 'false', text: '✔ 예정대로 함', onclick: function () { set('done'); } }),
      h('button', { type: 'button', class: 'c-changed', 'aria-pressed': st === 'changed' ? 'true' : 'false', text: '✎ 변경됨', onclick: function () { set('changed'); } }),
      h('button', { type: 'button', class: 'c-cancel', 'aria-pressed': st === 'cancel' ? 'true' : 'false', text: '✕ 취소', onclick: function () { set('cancel'); } }),
      res ? h('button', { type: 'button', class: 'btn ghost', text: '자세히 고치기', onclick: function () { openEditor(res, S, render); } }) : null));
    if (st === 'done' && res) card.appendChild(quickBox(res));
    return card;
  }
  function setCarry(x, key, ns, quiet) {
    var c = S.carry[key], res = c && c.id ? S.items.filter(function (i) { return i.id === c.id; })[0] : null;
    if (ns === 'cancel') {
      if (res) S.items.splice(S.items.indexOf(res), 1);
      S.carry[key] = { st: 'cancel' };
      saveStaff(); if (!quiet) render(); return;
    }
    if (!res) {
      res = MR.clone(x); delete res._k;
      res.id = MR.uid(); res.sec = 'result'; res.part = S.part; res.fromPrev = true; res.needsReview = false; delete res.fromHist;
      var ps = prevSel(); res.srcYM = hk(ps.y, ps.m);   /* 어느 달 카드에서 만든 결과인지 */
      S.items.push(res);
    }
    res.needsResult = ns === 'changed';
    S.carry[key] = { st: ns, id: res.id };
    saveStaff();
    if (quiet) return;
    if (ns === 'changed') openEditor(res, S, render); else render();
  }
  /* '예정대로 함' 카드의 숫자 입력 칸 */
  function quickBox(it) {
    var q = h('div', { class: 'quick' }), n = 0;
    it.blocks.forEach(function (b) {
      if (b.k === 'box' && RE_Q.test(norm(b.label))) {
        n++;
        var inp = h('input', { type: 'text', value: b.value || '', 'aria-label': b.label, placeholder: '예) 45명', oninput: function () { b.value = this.value; saveStaff(); } });
        attachList(inp, b.label);
        q.appendChild(h('label', null, b.label.trim(), inp));
      } else if (b.k === 'plain') {
        var m = String(b.text || '').match(/^(\s*)([^:：]{1,12}?)(\s*[:：]\s*)(.*)$/);
        if (m && RE_Q.test(norm(m[2]))) {
          n++;
          q.appendChild(h('label', null, m[2].trim(), h('input', { type: 'text', value: m[4], 'aria-label': m[2].trim(), oninput: function () { b.text = m[1] + m[2] + m[3] + this.value; saveStaff(); } })));
        }
      } else if (b.k === 'stat') {
        n++;
        var w = h('div', { style: 'flex:1 1 100%' }); w.appendChild(statEditor(b)); q.appendChild(w);
      }
    });
    if (!n) {
      var inp2 = h('input', { type: 'text', placeholder: '예) 45명 (없으면 비워 두기)', 'aria-label': '참여인원' });
      inp2.addEventListener('change', function () {
        var v = this.value.trim(); if (!v) return;
        var lastBox = -1; it.blocks.forEach(function (b, i) { if (b.k === 'box') lastBox = i; });
        var at = lastBox + 1; while (it.blocks[at] && it.blocks[at].k === 'sub') at++;
        it.blocks.splice(at, 0, { k: 'box', label: '참여인원', value: v });
        saveStaff(); render();
      });
      q.appendChild(h('label', null, '참여인원', inp2));
    }
    q.appendChild(h('span', { class: 'lbl', text: '숫자만 고치면 됩니다. 다른 내용이 바뀌었으면 ‘자세히 고치기’' }));
    return q;
  }
  function itemCard(it, st, opts) {
    opts = opts || {};
    var issues = MR.validate(sanitized({ year: st.year, month: st.month, reportDate: 'x', items: [it] })).filter(function (x) { return x.itemId === it.id; });
    var errs = issues.filter(function (x) { return x.level === 'error'; }).length;
    var card = h('div', { class: 'card' });
    card.appendChild(h('div', { class: 'row' }, h('span', { class: 'ct grow', text: it.title || '(제목 없음 — 고치기를 눌러 제목을 쓰세요)' }),
      opts.move ? h('span', { class: 'mv' },
        h('button', { type: 'button', 'aria-label': '위로', text: '▲', onclick: function () { opts.move(it, -1); } }),
        h('button', { type: 'button', 'aria-label': '아래로', text: '▼', onclick: function () { opts.move(it, 1); } })) : null));
    card.appendChild(h('div', { class: 'cmeta' },
      opts.showPart ? h('span', { class: 'chip part', text: it.part }) : null,
      it.needsReview ? h('span', { class: 'chip warn', text: '확인 필요 · ' + (it.fromHist || '과거') + '에서 가져옴' }) : null,
      it.needsResult ? h('span', { class: 'chip warn', text: '실적 고쳐 쓰기 필요' }) : null,
      errs ? h('span', { class: 'chip err', text: '오류 ' + errs }) : null,
      isBlankItem(it) ? h('span', { class: 'chip warn', text: '내용 비어 있음' }) : null));
    var sm = summary(it, 3); if (sm) card.appendChild(h('div', { class: 'csum', text: sm }));
    card.appendChild(h('div', { class: 'row' },
      h('button', { type: 'button', class: 'btn', text: '고치기', onclick: function () { openEditor(it, st, render); } }),
      it.needsReview ? h('button', { type: 'button', class: 'btn ghost', text: '확인했어요', onclick: function () { it.needsReview = false; touch(); render(); } }) : null,
      h('span', { class: 'grow' }),
      h('button', { type: 'button', class: 'btn ghost', style: 'color:var(--err)', text: '지우기', onclick: function () {
        confirmBox('항목 지우기', '「' + (it.title || '제목 없음') + '」 항목을 지울까요?', '지우기').then(function (ok) {
          if (!ok) return; st.items.splice(st.items.indexOf(it), 1);
          if (st.carry) Object.keys(st.carry).forEach(function (k) { if (st.carry[k].id === it.id) delete st.carry[k]; });
          touch(); render();
        });
      } })));
    return card;
  }
  function moveIn(st, sec) {
    return function (it, d) {
      var same = st.items.filter(function (i) { return i.sec === sec; });
      var k = same.indexOf(it), j = k + d;
      if (j < 0 || j >= same.length) return;
      var a = st.items.indexOf(it), b = st.items.indexOf(same[j]);
      st.items[a] = same[j]; st.items[b] = it;
      touch(); render();
    };
  }

  /* 3단계: 이번 달 계획 */
  function step3(wz) {
    stepHead(wz, '3. ' + S.month + '월에 할 일(계획)을 넣으세요', '세 가지 방법 중 편한 것을 고르세요. 여러 번 눌러 섞어 써도 됩니다.');
    var ly = sameMonthReport(S);
    wz.appendChild(h('div', { class: 'big-choices', id: 'planChoices' },
      h('button', { type: 'button', class: 'bigc', onclick: function () { pickFromHist(S, 'plan'); } },
        h('b', { text: '📂 지난 보고서에서' }), h('span', { text: ly ? ymText(ly.y, ly.m) + ' 계획에서 골라 가져옵니다. 연도는 올해로 바뀝니다. 다른 달 보고서도 골라 올 수 있습니다.' : (HIST_READY ? '같은 달 보고서가 없습니다. 눌러서 다른 달 보고서나 지난 보고서(.hwpx)를 가져오세요.' : '과거 보고서를 불러오는 중…') })),
      h('button', { type: 'button', class: 'bigc', onclick: function () { pickFromLib(S, 'plan'); } },
        h('b', { text: '⭐ 자주 쓰는 업무에서' }), h('span', { text: '저장해 둔 반복 업무 ' + LIB.filter(function (u) { return u.part === S.part; }).length + '건 (전체 ' + LIB.length + '건)' })),
      h('button', { type: 'button', class: 'bigc', onclick: function () { chooseTemplate('plan'); } },
        h('b', { text: '✏️ 새로 쓰기' }), h('span', { text: '일정·장소·대상·주요내용 칸에 씁니다. 표가 필요한 업무는 표가 미리 만들어집니다.' }))));
    var list = S.items.filter(function (i) { return i.sec === 'plan'; });
    if (!list.length) wz.appendChild(h('div', { class: 'empty', text: '아직 넣은 계획이 없습니다. 위 세 가지 중 하나를 누르세요.' }));
    else {
      var cards = h('div', { class: 'cards' });
      var mv = moveIn(S, 'plan');
      list.forEach(function (it) { cards.appendChild(itemCard(it, S, { move: mv })); });
      wz.appendChild(h('div', { class: 'row' }, h('b', { text: S.month + '월 계획 ' + list.length + '건' }), h('span', { class: 'lbl', text: '▲▼로 순서를 바꿀 수 있습니다.' })));
      wz.appendChild(cards);
    }
  }
  function sameMonthReport(st) {
    for (var y = st.year - 1; y >= st.year - 5; y--) { var r = histFind(hk(y, st.month)); if (r) return r; }
    return null;
  }
  function chooseTemplate(sec, st, after) {
    st = st || S;
    var pm = MR.prevYM(st.year, st.month);
    var part = UI.view === 'lead' ? null : st.part;
    $('pkTitle').textContent = sec === 'plan' ? st.month + '월 계획 새로 쓰기' : pm.m + '월 성과 새로 쓰기';
    $('pkDesc').textContent = '어떤 모양의 업무인가요? 잘 모르겠으면 ‘일반 업무’를 고르세요.';
    var b = $('pkBody'); b.innerHTML = '';
    var partSel = null;
    if (UI.view === 'lead') {
      partSel = h('select', { 'aria-label': '파트' }); SET.parts.forEach(function (p) { partSel.appendChild(h('option', { value: p, text: p })); });
      b.appendChild(h('div', { class: 'row' }, h('span', { class: 'lbl', text: '파트' }), partSel));
    }
    var g = h('div', { class: 'big-choices' });
    TEMPLATES.forEach(function (t) {
      g.appendChild(h('button', { type: 'button', class: 'bigc', onclick: function () {
        var it = newItem(t.key, sec, part || (partSel && partSel.value) || SET.parts[0], st);
        st.items.push(it); touch(); $('dlgPick').close();
        openEditor(it, st, after || render);
      } }, h('b', { text: t.name }), h('span', { text: t.desc })));
    });
    b.appendChild(g);
    var f = $('pkFoot'); f.innerHTML = '';
    f.appendChild(h('span', { class: 'grow' })); f.appendChild(h('button', { type: 'button', class: 'btn', text: '닫기', onclick: function () { $('dlgPick').close(); } }));
    $('dlgPick').showModal();
  }
  function pickFromHist(st, sec, startYM) {
    if (!HIST_READY) { toast('과거 보고서를 불러오는 중입니다. 잠시 후 다시 누르세요'); return; }
    if (!HIST.length) { histImportDialog(function (added) { pickFromHist(st, sec, added[added.length - 1]); }); return; }
    var def = sameMonthReport(st) || HIST[0];
    if (startYM) { var startRep = histFind(hk(+startYM.y, +startYM.m)); if (startRep) def = startRep; }
    var cur = { y: def.y, m: def.m }, pick = {}, shift = true, showAll = false;
    var draw = function () {
      var key = hk(cur.y, cur.m), rep = histFind(key);
      $('pkTitle').textContent = '지난 보고서에서 가져오기';
      $('pkDesc').textContent = '◀ ▶로 달을 넘겨 아무 달 보고서나 골라 가져올 수 있습니다. 가져온 항목은 ‘확인 필요’ 표시가 붙으니 날짜·인원을 이번 달에 맞게 고치면 됩니다.';
      var b = $('pkBody'); b.innerHTML = '';
      b.appendChild(h('div', { class: 'row' }, h('span', { class: 'lbl', text: '보고서' }),
        ymPicker(cur, function (v) { cur = v; pick = {}; draw(); }, { baseYear: st.year }),
        h('label', { class: 'lbl', style: 'display:flex;gap:6px;align-items:center' }, h('input', { type: 'checkbox', checked: shift, onchange: function () { shift = this.checked; } }), '연도를 올해로 바꾸고 요일 다시 계산')));
      var f = $('pkFoot');
      if (!rep) {
        b.appendChild(h('div', { class: 'empty', text: cur.y + '년 ' + cur.m + '월호 보고서가 아직 없습니다.' }));
        b.appendChild(h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn', text: '보고서(.hwpx) 파일에서 가져오기', onclick: function () { $('dlgPick').close(); histImportDialog(function (added) { pickFromHist(st, sec, added[added.length - 1]); }); } })));
        f.innerHTML = ''; f.appendChild(h('span', { class: 'grow' })); f.appendChild(h('button', { type: 'button', class: 'btn', text: '닫기', onclick: function () { $('dlgPick').close(); } }));
        return;
      }
      var list = rep.items.filter(function (x) { return x.sec === sec; });
      var part = UI.view === 'lead' ? null : st.part;
      var mine = part ? list.filter(function (x) { return x.part === part; }) : list;
      var rest = part ? list.filter(function (x) { return x.part !== part; }) : [];
      var row = function (x) {
        var id = 'pk' + x._k.replace(/\W/g, '_'), have = st.items.some(function (i) { return i.sec === sec && MR.similarity(i.title, x.title) >= 0.6; });
        var pre = h('pre', { class: 'hidden', style: 'white-space:pre-wrap;font-size:13px;background:#F8FAFC;padding:8px;border-radius:6px;margin:0 0 6px 32px', text: x.blocks.map(blockLine).join('\n') });
        return [h('label', { class: 'pick', for: id },
          h('input', { type: 'checkbox', id: id, checked: !!pick[x._k], onchange: function () { if (this.checked) pick[x._k] = x; else delete pick[x._k]; upd(); } }),
          h('span', { class: 'pt', text: x.title }), part ? null : h('span', { class: 'chip part', text: x.part }), have ? h('span', { class: 'chip ok', text: '이미 있음' }) : null,
          h('button', { type: 'button', class: 'btn ghost sm', text: '내용 보기', onclick: function (e) { e.preventDefault(); pre.classList.toggle('hidden'); } })), pre];
      };
      if (part) b.appendChild(h('b', { text: part + ' 파트 ' + mine.length + '건' }));
      var autoAll = !!(part && !mine.length && rest.length);
      if (!mine.length) b.appendChild(h('p', { class: 'lbl', text: '이 보고서에는 ' + (part || '') + ' 파트로 분류된 항목이 없습니다.' + (rest.length ? ' 아래 ‘다른 파트로 분류된 항목’에서 내 업무를 골라 가져오면 ‘' + part + '’ 파트로 들어갑니다.' : '') }));
      mine.forEach(function (x) { add(b, row(x)); });
      if (rest.length) {
        var det = h('details', { class: 'more' }, h('summary', { text: '다른 파트로 분류된 항목 ' + rest.length + '건' + (autoAll ? ' — 내 업무가 있으면 여기서 고르세요' : ' (분류가 틀렸을 수 있습니다)') }));
        det.open = showAll || autoAll; det.addEventListener('toggle', function () { showAll = det.open; });
        rest.forEach(function (x) { add(det, row(x)); });
        b.appendChild(det);
      }
      var f = $('pkFoot'); f.innerHTML = '';
      var go = h('button', { type: 'button', class: 'btn pri', onclick: function () {
        var l = Object.keys(pick).map(function (k) { return pick[k]; }); if (!l.length) return;
        var added = l.map(function (x) { var c = histCopy({ r: rep, it: x }, sec, st, !shift); if (part) c.part = part; return c; });
        st.items = st.items.concat(added); touch(); $('dlgPick').close(); render();
        toast(added.length + '건을 가져왔습니다. ‘확인 필요’ 항목의 날짜·인원을 이번 달에 맞게 고치세요');
      } });
      var upd = function () { var n = Object.keys(pick).length; go.textContent = '선택한 ' + n + '건 가져오기'; go.disabled = !n; };
      f.appendChild(h('span', { class: 'grow' })); f.appendChild(h('button', { type: 'button', class: 'btn', text: '닫기', onclick: function () { $('dlgPick').close(); } })); f.appendChild(go);
      upd();
    };
    draw(); $('dlgPick').showModal();
  }
  function histImportDialog(onDone) {
    $('pkTitle').textContent = '과거 보고서 가져오기';
    $('pkDesc').textContent = '지난 월간업무보고(.hwpx)를 고르면 그 안에서 「' + DEPT + '」 부분만 골라 이 PC에 보관합니다.';
    var b = $('pkBody'); b.innerHTML = '';
    b.appendChild(h('div', { class: 'notice info', text: '공사 전체 보고서 파일을 그대로 고르면 됩니다. 여러 달을 한꺼번에 골라도 됩니다. 파일은 이 PC 안에서만 읽고 어디로도 보내지 않습니다.' }));
    b.appendChild(h('button', { type: 'button', class: 'btn pri lg', id: 'btnHistImport', text: '보고서(.hwpx) 고르기', onclick: function () {
      pickFiles('.hwpx', true, function (fs) { importHistoryFiles(fs).then(function (added) {
        if (added && added.length) { $('dlgPick').close(); render(); if (onDone) onDone(added); }
      }); });
    } }));
    var f = $('pkFoot'); f.innerHTML = '';
    f.appendChild(h('span', { class: 'grow' })); f.appendChild(h('button', { type: 'button', class: 'btn', text: '닫기', onclick: function () { $('dlgPick').close(); } }));
    $('dlgPick').showModal();
  }
  /* 한글 보고서(.hwpx)에서 골라 ‘자주 쓰는 업무’에 넣기 */
  function libImportFromHwpx(done) {
    pickFiles('.hwpx', true, function (fs) {
      var found = [], bad = [];
      fs.reduce(function (p, f) {
        return p.then(function () {
          return readBuf(f).then(importHwpx).then(function (r) {
            var ym = r.meta.year && r.meta.month ? r.meta.year + '년 ' + r.meta.month + '월' : f.name;
            r.items.forEach(function (it) {
              if (!String(it.title || '').trim()) return;
              found.push({ it: it, src: ym, sec: it.sec === 'plan' ? '계획' : '결과' });
            });
          }).catch(function (e) { bad.push(f.name + ' (' + e.message + ')'); });
        });
      }, Promise.resolve()).then(function () {
        if (bad.length) toast('못 읽은 파일: ' + bad.join(' · '));
        if (!found.length) { if (!bad.length) toast('이 파일에서 「' + DEPT + '」 항목을 찾지 못했습니다'); return; }
        /* 같은 제목은 마지막에 읽은 것 하나만 */
        var byKey = {}, order = [];
        found.forEach(function (x) { var k = norm(x.it.title); if (!byKey[k]) order.push(k); byKey[k] = x; });
        var list = order.map(function (k) { return byKey[k]; });
        var pick = {}, partF = '', q = '';
        var draw = function () {
          $('pkTitle').textContent = '한글 파일에서 자주 쓰는 업무 가져오기';
          $('pkDesc').textContent = '「' + DEPT + '」 항목 ' + list.length + '건을 찾았습니다. 매달 반복하는 업무만 골라 넣으세요. 같은 제목이 이미 있으면 새 내용으로 바뀝니다.';
          var b = $('pkBody'); b.innerHTML = '';
          var parts = []; list.forEach(function (x) { var p = x.it.part || ''; if (parts.indexOf(p) < 0) parts.push(p); });
          var ps = h('select', { 'aria-label': '파트로 거르기', onchange: function () { partF = this.value; draw(); } }, h('option', { value: '', text: '모든 파트' }));
          parts.forEach(function (p) { ps.appendChild(h('option', { value: p, text: p || '파트 없음' })); }); ps.value = partF;
          var qi = h('input', { type: 'search', id: 'libImpQ', placeholder: '제목으로 찾기', value: q, oninput: function () { q = this.value; var pos = this.selectionStart; draw(); var n = $('libImpQ'); n.focus(); n.setSelectionRange(pos, pos); } });
          var vis = list.filter(function (x) { return (!partF || (x.it.part || '') === partF) && (!q || norm(x.it.title).indexOf(norm(q)) >= 0); });
          var allOn = vis.length > 0 && vis.every(function (x) { return pick[norm(x.it.title)]; });
          b.appendChild(h('div', { class: 'row', style: 'margin-bottom:8px' }, ps, qi,
            h('button', { type: 'button', class: 'btn sm', text: allOn ? '보이는 것 모두 해제' : '보이는 것 모두 선택', onclick: function () { vis.forEach(function (x) { var k = norm(x.it.title); if (allOn) delete pick[k]; else pick[k] = x; }); draw(); } })));
          if (!vis.length) b.appendChild(h('div', { class: 'empty', text: '조건에 맞는 항목이 없습니다.' }));
          vis.forEach(function (x, idx) {
            var k = norm(x.it.title), id = 'li' + idx, has = LIB.some(function (u) { return norm(u.title) === k; });
            b.appendChild(h('label', { class: 'pick', for: id },
              h('input', { type: 'checkbox', id: id, checked: !!pick[k], onchange: function () { if (this.checked) pick[k] = x; else delete pick[k]; upd(); } }),
              h('span', { class: 'pt', text: x.it.title }), h('span', { class: 'chip part', text: x.it.part || '파트 없음' }),
              h('span', { class: 'lbl', text: x.src + ' ' + x.sec }), has ? h('span', { class: 'chip warn', text: '이미 있음' }) : null));
          });
          var f = $('pkFoot'); f.innerHTML = '';
          var go = h('button', { type: 'button', class: 'btn pri', id: 'btnLibImpGo', onclick: function () {
            var keys = Object.keys(pick); if (!keys.length) return;
            var add = 0, chg = 0, today = new Date().toISOString().slice(0, 10);
            keys.forEach(function (k) {
              var it = pick[k].it;
              var entry = { id: MR.uid(), title: String(it.title).trim(), part: it.part || (SET.parts[0] || ''), type: it.type, blocks: MR.clone(it.blocks || []), savedAt: today };
              var dup = LIB.filter(function (u) { return norm(u.title) === k; })[0];
              if (dup) { entry.id = dup.id; LIB[LIB.indexOf(dup)] = entry; chg++; } else { LIB.push(entry); add++; }
            });
            saveLib(); $('dlgPick').close();
            toast('자주 쓰는 업무에 넣었습니다: 새로 ' + add + '건' + (chg ? ', 바꿈 ' + chg + '건' : ''));
            if (done) done(add + chg);
          } });
          var upd = function () { var n = Object.keys(pick).length; go.textContent = '선택한 ' + n + '건 넣기'; go.disabled = !n; };
          f.appendChild(h('span', { class: 'grow' })); f.appendChild(h('button', { type: 'button', class: 'btn', text: '닫기', onclick: function () { $('dlgPick').close(); if (done) done(0); } })); f.appendChild(go);
          upd();
        };
        draw(); if (!$('dlgPick').open) $('dlgPick').showModal();
      });
    });
  }
  function pickFromLib(st, sec) {
    fixLib();
    var part = UI.view === 'lead' ? null : st.part, pick = {};
    var all = !part || !LIB.some(function (u) { return u.part === part; });
    var draw = function () {
      $('pkTitle').textContent = '자주 쓰는 업무에서 가져오기';
      $('pkDesc').textContent = '매달 반복하는 업무를 골라 넣습니다. 편집 화면의 ‘자주 쓰는 업무로 저장’이나 아래 ‘한글 파일에서 가져오기’로 쌓입니다.';
      var b = $('pkBody'); b.innerHTML = '';
      if (part) b.appendChild(h('label', { class: 'lbl', style: 'display:flex;gap:6px;align-items:center' }, h('input', { type: 'checkbox', checked: all, onchange: function () { all = this.checked; draw(); } }), '다른 파트 업무도 보기'));
      var list = LIB.filter(function (u) { return all || u.part === part; });
      var other = LIB.length - list.length;
      if (!list.length) b.appendChild(h('div', { class: 'empty', text: '저장된 업무가 없습니다. 아래 ‘한글 파일(.hwpx)에서 가져오기’로 과거 보고서에서 골라 넣거나, 편집 화면의 ‘자주 쓰는 업무로 저장’을 누르세요.' }));
      list.forEach(function (u, idx) {
        var id = 'lb' + idx + '_' + String(u.id).replace(/[^\w-]/g, '_');
        b.appendChild(h('label', { class: 'pick', for: id },
          h('input', { type: 'checkbox', id: id, checked: !!pick[u.id], onchange: function () { if (this.checked) pick[u.id] = u; else delete pick[u.id]; upd(); } }),
          h('span', { class: 'pt', text: u.title }), h('span', { class: 'chip part', text: u.part || '파트 없음' }), h('span', { class: 'lbl', text: u.savedAt || '' })));
      });
      var f = $('pkFoot'); f.innerHTML = '';
      var go = h('button', { type: 'button', class: 'btn pri', onclick: function () {
        var l = Object.keys(pick).map(function (k) { return pick[k]; }); if (!l.length) return;
        l.forEach(function (u) { st.items.push({ id: MR.uid(), sec: sec, part: part || u.part, type: u.type, title: u.title, blocks: MR.clone(u.blocks), needsResult: false, fromPrev: false, needsReview: true, fromHist: '자주 쓰는 업무' }); });
        touch(); $('dlgPick').close(); render(); toast(l.length + '건을 넣었습니다. 날짜·인원을 이번 달 내용으로 고치세요');
      } });
      var upd = function () { var n = Object.keys(pick).length; go.textContent = '선택한 ' + n + '건 넣기'; go.disabled = !n; };
      f.appendChild(h('button', { type: 'button', class: 'btn', id: 'btnPickLibHwpx', text: '📄 한글 파일(.hwpx)에서 가져오기', onclick: function () { libImportFromHwpx(function () { if (!$('dlgPick').open) $('dlgPick').showModal(); fixLib(); pick = {}; draw(); }); } }));
      f.appendChild(h('span', { class: 'grow' })); f.appendChild(h('button', { type: 'button', class: 'btn', text: '닫기', onclick: function () { $('dlgPick').close(); } })); f.appendChild(go);
      upd();
    };
    draw(); $('dlgPick').showModal();
  }

  /* 4단계: 확인·제출 */
  function staffIssues() {
    var st = sanitized(S); st.reportDate = 'x';
    var list = MR.validate(st);
    S.items.forEach(function (it) { if (isBlankItem(it)) list.push({ level: 'warn', itemId: it.id, msg: '내용이 비어 있습니다 — 칸을 채우거나 항목을 지우세요' }); });
    var pool = prevPool();
    if (pool) {
      var waiting = 0;
      pool.items.forEach(function (x, i) { if (x.part === S.part && !S.carry[poolKey(pool, x, i)]) waiting++; });
      if (waiting) list.unshift({ level: 'warn', itemId: null, step: 2, msg: '지난달 계획 중 아직 ‘예정대로 함 / 변경됨 / 취소’를 고르지 않은 카드가 ' + waiting + '건 있습니다' });
    }
    if (!count('plan')) list.unshift({ level: 'warn', itemId: null, step: 3, msg: S.month + '월 계획이 한 건도 없습니다' });
    return list;
  }
  function checkList(list, st, goto) {
    var box = h('div', { class: 'checks' });
    var e = list.filter(function (x) { return x.level === 'error'; }).length, w = list.length - e;
    box.appendChild(h('div', { class: 'row' }, h('span', { class: 'chip ' + (e ? 'err' : 'ok'), text: '오류 ' + e }), h('span', { class: 'chip ' + (w ? 'warn' : 'ok'), text: '확인할 것 ' + w })));
    if (!list.length) { box.appendChild(h('div', { class: 'msg ok', text: '빠진 것이 없습니다. 날짜·요일·연도·제목 검사도 통과했습니다.' })); return box; }
    list.sort(function (a, b) { return (a.level === 'error' ? 0 : 1) - (b.level === 'error' ? 0 : 1); });
    list.forEach(function (x) {
      var it = st.items.filter(function (i) { return i.id === x.itemId; })[0];
      box.appendChild(h('button', { type: 'button', class: 'msg ' + x.level, onclick: function () {
        if (it) openEditor(it, st, render); else if (x.step) goto(x.step);
      } }, it ? h('small', { text: (it.sec === 'plan' ? '계획' : '결과') + ' · ' + (it.title || '제목 없음') + ' — 눌러서 고치기' }) : (x.step ? h('small', { text: x.step + '단계로 가기' }) : null), x.msg));
    });
    return box;
  }
  function step4(wz) {
    stepHead(wz, '4. 확인하고 제출하세요', '빠진 것을 확인한 뒤 ‘제출하기’를 누르면 한글 파일(.hwpx) 1개가 저장됩니다. 그 파일을 팀장에게 보내면 끝입니다.');
    var list = staffIssues();
    wz.appendChild(h('div', { class: 'panel', style: 'padding:16px 18px;display:flex;flex-direction:column;gap:10px' }, h('b', { text: '빠진 것 확인' }), checkList(list, S, goStep)));
    var fname = submitName();
    var errs = list.filter(function (x) { return x.level === 'error'; }).length;
    wz.appendChild(h('div', { class: 'panel', style: 'padding:18px;display:flex;flex-direction:column;gap:12px' },
      h('div', { class: 'row' },
        h('button', { type: 'button', class: 'btn pri lg', id: 'btnSubmit', text: '제출하기 (한글 파일 저장)', onclick: function () { doSubmit(errs); } }),
        h('span', { class: 'lbl', text: '저장할 파일: ' + fname })),
      S.submittedAt ? h('div', { class: 'notice ok', text: '마지막 제출 파일: ' + S.submittedAt.replace('T', ' ').slice(0, 16) + ' — 고친 뒤 다시 제출하면 팀장 쪽에서는 새 파일로 바뀝니다.' }) : null,
      h('div', { class: 'lbl', text: '제출 파일은 메신저 첨부나 공유 폴더로 팀장에게 보내세요. 팀장 화면에 끌어다 놓으면 자동으로 합쳐집니다.' })));
    var pv = h('div', { class: 'previewwrap' }); pv.appendChild(paper(sanitized(S), { part: S.part }));
    wz.appendChild(h('div', { class: 'panel', style: 'padding:16px 18px;display:flex;flex-direction:column;gap:10px' }, h('b', { text: '미리보기 (내 파트만)' }), pv));
  }
  function submitName() { return S.year + '년 ' + S.month + '월 월간업무보고_' + S.part + '(' + DEPT + ').hwpx'; }
  function doSubmit(errs) {
    var go = errs ? confirmBox('오류가 남아 있습니다', '날짜·요일 오류 등 ' + errs + '건이 있습니다. 그래도 제출할까요? (빨간 줄을 누르면 바로 고칠 수 있습니다)', '그래도 제출', '고치러 가기') : Promise.resolve(true);
    go.then(function (ok) {
      if (!ok) return;
      var o = { app: 'jangan-monthly-report', version: 1, kind: 'submit', dept: DEPT, year: S.year, month: S.month, reportDate: '', part: S.part, savedAt: new Date().toISOString(), carry: S.carry,
        items: S.items.map(function (i) { var c = sanitizeItem(i); c.part = S.part; return c; }) };
      var st = sanitized(S); st.dept = DEPT; var fname = submitName();
      return buildHwpxBlob(st, o).then(function (blob) {
        return saveFile(fname, blob, '.hwpx', '한글 문서(HWPX)').then(function (how) {
          if (how === 'cancel') { toast('저장을 취소했습니다'); return; }
          S.submittedAt = new Date().toISOString(); saveStaffNow(); render();
          saveResultBox(fname, blob, how, '이 한글 파일(.hwpx)을 메신저나 공유 폴더로 팀장에게 보내세요. 한글에서 열어 볼 수도 있습니다.');
        });
      });
    }).catch(function (err) { toast('만들기 실패: ' + err.message);
    });
  }

  /* ---------- 미리보기 종이 ---------- */
  function previewTable(blk) {
    var t = blk.k === 'stat' ? MR.statToTable(blk) : blk;
    var tb = h('table');
    t.rows.forEach(function (row, ri) {
      tb.appendChild(h('tr', null, row.map(function (c) { return h('td', { class: ri < (t.head || 0) ? 'h' : null, colspan: c.cs > 1 ? c.cs : null, rowspan: c.rs > 1 ? c.rs : null, style: 'white-space:pre-line', text: c.t }); })));
    });
    return tb;
  }
  function paper(st, opts) {
    opts = opts || {};
    var pm = MR.prevYM(st.year, st.month);
    var p = h('div', { class: 'paper' });
    if (!opts.part && !opts.compact) {
      p.appendChild(h('div', { style: 'text-align:center', text: '『시민이 행복한 도시환경 창조』' }));
      p.appendChild(h('div', { style: 'text-align:right', text: MR.fmtCoverDate(st.reportDate) + ' 서면보고' }));
      p.appendChild(h('div', { class: 'cover' }, h('div', { text: '수원의 미래가치 디자이너 수원도시공사' }), h('div', { style: 'font-size:22px;font-weight:700', text: st.year + '년 ' + st.month + '월 월간업무보고' })));
    }
    [['plan', st.year + '년 ' + st.month + '월', '주요업무계획'], ['result', pm.y + '년 ' + pm.m + '월', '주요업무성과']].forEach(function (s) {
      var items = st.items.filter(function (i) { return i.sec === s[0]; });
      if (s[0] === 'result' && !items.length) return;
      if (!opts.compact) {
        p.appendChild(h('div', { class: 'secdiv', text: '- ' + s[1] + ' -  ' + s[2] }));
        p.appendChild(h('div', { class: 'fac', text: DEPT + (opts.part ? ' · ' + opts.part + ' 파트' : '') }));
      }
      if (!items.length) p.appendChild(h('div', { class: 'lbl', text: '(항목 없음)' }));
      items.forEach(function (it, n) {
        p.appendChild(h('div', { class: 'pt' }, h('span', { class: 'n', text: String(n + 1) }), h('b', { text: it.title })));
        it.blocks.forEach(function (b) {
          if (b.k === 'box') p.appendChild(h('div', { text: ' □ ' + MR.boxText(b) }));
          else if (b.k === 'sub') p.appendChild(h('div', { style: 'padding-left:16px', text: '○ ' + b.text }));
          else if (b.k === 'note') p.appendChild(h('div', { style: 'padding-left:16px;font-size:13px', text: '※ ' + b.text }));
          else if (b.k === 'unit') p.appendChild(h('div', { style: 'text-align:right;font-size:12px', text: b.text }));
          else if (b.k === 'plain') p.appendChild(h('div', { style: 'white-space:pre', text: b.text }));
          else { if (b.k === 'stat' && b.unit) p.appendChild(h('div', { style: 'text-align:right;font-size:12px', text: b.unit })); p.appendChild(previewTable(b)); }
        });
      });
    });
    return p;
  }
  function showPreview(st, opts) {
    $('pkTitle').textContent = '미리보기';
    $('pkDesc').textContent = '대략적인 모양입니다. 글꼴·쪽 나눔은 HWPX를 한글에서 열면 원본 서식으로 적용됩니다.';
    var b = $('pkBody'); b.innerHTML = '';
    var w = h('div', { class: 'previewwrap', style: 'max-height:none' }); w.appendChild(paper(sanitized(st), opts)); b.appendChild(w);
    var f = $('pkFoot'); f.innerHTML = '';
    f.appendChild(h('span', { class: 'grow' })); f.appendChild(h('button', { type: 'button', class: 'btn', text: '닫기', onclick: function () { $('dlgPick').close(); } }));
    if (UI.view === 'lead') f.appendChild(h('button', { type: 'button', class: 'btn pri', text: 'HWPX 만들기', onclick: function () { $('dlgPick').close(); doExport(); } }));
    $('dlgPick').showModal();
  }

  /* ======================================================================
     팀장 화면
     ====================================================================== */
  function renderLead(app) {
    var wrap = h('div', { class: 'lead' });
    /* 1. 보고월·서면보고일 */
    var sy = h('select', { 'aria-label': '보고 연도' }), sm = h('select', { 'aria-label': '보고 월' });
    for (var y = 2025; y <= 2030; y++) sy.appendChild(h('option', { value: y, text: y + '년' }));
    for (var m = 1; m <= 12; m++) sm.appendChild(h('option', { value: m, text: m + '월호' }));
    sy.value = L.year; sm.value = L.month;
    sy.onchange = sm.onchange = function () { openLeadWork(+sy.value, +sm.value); render(); };
    var rd = h('input', { type: 'date', value: L.reportDate || '', 'aria-label': '서면보고일', onchange: function () { L.reportDate = this.value; saveLead(); render(); } });
    wrap.appendChild(h('div', { class: 'panel' },
      h('div', { class: 'row' }, h('b', { text: '보고월' }), sy, sm, h('span', { style: 'width:16px' }), h('b', { text: '서면보고일(표지)' }), rd,
        h('span', { class: 'chip', text: L.reportDate ? '표지: ' + MR.fmtCoverDate(L.reportDate) : '아직 안 고름' }))));

    /* 진행 안내 */
    var allParts = SET.parts.slice(); L.items.forEach(function (i) { if (allParts.indexOf(i.part) < 0) allParts.push(i.part); });
    var inParts = allParts.filter(function (p) { return L.received[p] || L.items.some(function (i) { return i.part === p; }); });
    var waitParts = allParts.filter(function (p) { return inParts.indexOf(p) < 0; });
    var goto = function (id) { return function () { var e = $(id); if (e) e.scrollIntoView({ behavior: 'smooth', block: 'start' }); }; };
    wrap.appendChild(h('nav', { class: 'leadnav', 'aria-label': '팀장 작업 순서' },
      h('button', { type: 'button', onclick: goto('panelRecv') }, h('b', { text: '1' }), ' 제출 파일 모으기'),
      h('button', { type: 'button', onclick: goto('panelOrder') }, h('b', { text: '2' }), ' 순서 정리'),
      h('button', { type: 'button', onclick: goto('panelMake') }, h('b', { text: '3' }), ' 확인하고 만들기')));
    wrap.appendChild(h('div', { class: 'leadsum notice ' + (!L.items.length ? 'info' : waitParts.length ? 'info' : 'ok') },
      !L.items.length ? '아직 받은 내용이 없습니다. 아래 ‘1. 제출 파일 모으기’에 직원들이 보낸 제출 파일(.hwpx)을 끌어다 놓으세요.'
        : allParts.length > 1 ? allParts.length + '개 파트 중 ' + inParts.length + '개 들어왔습니다.' + (waitParts.length ? ' 아직 없는 파트: ' + waitParts.join(', ') : ' 모두 들어왔습니다. 순서를 확인하고 만들면 됩니다.')
          : '내용이 들어왔습니다. 순서를 확인하고 만들면 됩니다.'));

    /* 2. 제출 파일 받기 */
    var drop = h('div', { class: 'drop', id: 'dropZone' },
      h('b', { text: '직원들이 보낸 제출 파일(.hwpx)을 여기에 끌어다 놓으세요' }),
      h('span', { class: 'lbl', text: '여러 개를 한꺼번에 놓아도 됩니다. 같은 파트를 다시 놓으면 새 파일 내용으로 바뀝니다. 예전 방식의 .월보·.json 파일도 됩니다.' }),
      h('button', { type: 'button', class: 'btn', text: '파일 고르기', onclick: function () { pickFiles('.hwpx,.월보,.json', true, receiveFiles); } }));
    ['dragenter', 'dragover'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('over'); }); });
    ['dragleave', 'drop'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove('over'); }); });
    drop.addEventListener('drop', function (e) { var fs = Array.prototype.slice.call(e.dataTransfer.files || []); if (fs.length) receiveFiles(fs); });
    var tbl = h('table', { class: 'stbl' }, h('tr', null, h('th', { text: '파트' }), h('th', { text: '상태' }), h('th', { text: '계획' }), h('th', { text: '결과' }), h('th', { text: '받은 파일' }), h('th', { text: '' })));
    var parts = SET.parts.slice();
    L.items.forEach(function (i) { if (parts.indexOf(i.part) < 0) parts.push(i.part); });
    parts.forEach(function (p) {
      var rc = L.received[p], np = L.items.filter(function (i) { return i.part === p && i.sec === 'plan'; }).length, nr = L.items.filter(function (i) { return i.part === p && i.sec === 'result'; }).length;
      var has = np + nr > 0;
      tbl.appendChild(h('tr', null, h('td', null, h('b', { text: p })),
        h('td', null, rc ? h('span', { class: 'chip ok', text: '제출됨' }) : has ? h('span', { class: 'chip part', text: '직접 입력' }) : h('span', { class: 'chip warn', text: '미제출' })),
        h('td', { text: np + '건' }), h('td', { text: nr + '건' }),
        h('td', { class: 'lbl', text: rc ? rc.file + ' · ' + String(rc.at || '').replace('T', ' ').slice(5, 16) : '' }),
        h('td', null, has ? h('button', { type: 'button', class: 'btn ghost sm', style: 'color:var(--err)', text: '이 파트 빼기', onclick: function () {
          confirmBox('파트 빼기', p + ' 파트 항목 ' + (np + nr) + '건을 이번 보고서에서 뺄까요? 제출 파일을 다시 놓으면 다시 들어옵니다.', '빼기').then(function (ok) {
            if (!ok) return; L.items = L.items.filter(function (i) { return i.part !== p; }); delete L.received[p]; saveLead(); render();
          });
        } }) : null)));
    });
    var mineBtn = null, mine = myStaffWorks();
    if (mine.length) mineBtn = h('button', { type: 'button', class: 'btn sm', text: '이 PC에서 직원 화면으로 쓴 내용 가져오기 (' + mine.map(function (w) { return w.part; }).join(', ') + ')', onclick: function () {
      mine.forEach(function (w) { mergePart(w.part, w.items.map(sanitizeItem), '이 PC 직원 화면'); }); saveLead(); render(); toast('가져왔습니다');
    } });
    wrap.appendChild(h('div', { class: 'panel', id: 'panelRecv' }, h('h2', { text: '1. 제출 파일 모으기' }), drop, h('div', { style: 'height:12px' }), mineBtn, h('div', { style: 'overflow-x:auto;margin-top:8px' }, tbl)));

    /* 3. 순서 정리 */
    var pm = MR.prevYM(L.year, L.month);
    var col = function (sec, title) {
      var list = L.items.filter(function (i) { return i.sec === sec; }), mv = moveIn(L, sec);
      var ol = h('div', { class: 'olist' });
      if (!list.length) ol.appendChild(h('div', { class: 'lbl', text: '아직 없습니다.' }));
      list.forEach(function (it, n) {
        var flags = it.needsResult || it.needsReview;
        ol.appendChild(h('div', dragAttrs(it, sec), h('span', { class: 'grip', 'aria-hidden': 'true', text: '⠿' }), h('span', { class: 'no', text: String(n + 1) }),
          h('span', { class: 'chip part', text: it.part }),
          h('button', { type: 'button', class: 'tt', title: '눌러서 고치기', text: it.title || '(제목 없음)', onclick: function () { openEditor(it, L, render); } }),
          flags ? h('span', { class: 'chip warn', text: '확인 필요' }) : null,
          h('span', { class: 'mv' }, h('button', { type: 'button', 'aria-label': '위로', text: '▲', onclick: function () { mv(it, -1); } }), h('button', { type: 'button', 'aria-label': '아래로', text: '▼', onclick: function () { mv(it, 1); } }))));
      });
      return h('div', null, h('div', { class: 'row', style: 'margin-bottom:8px' }, h('b', { text: title + ' ' + list.length + '건' }), h('span', { class: 'grow' }),
        h('button', { type: 'button', class: 'btn sm', text: '+ 직접 쓰기', onclick: function () { chooseTemplate(sec, L); } })), ol);
    };
    wrap.appendChild(h('div', { class: 'panel', id: 'panelOrder' }, h('div', { class: 'row' }, h('h2', { class: 'grow', text: '2. 순서 정리' }),
      h('button', { type: 'button', class: 'btn sm', text: '파트 순서대로 정렬', onclick: sortByPart })),
      h('p', { class: 'lbl', style: 'margin:0 0 12px', text: '제목을 누르면 고칠 수 있고, 줄을 끌어서 옮기거나 ▲▼로 보고서 순서를 바꿉니다.' }),
      h('div', { class: 'cols2' }, col('plan', L.month + '월 계획'), col('result', pm.m + '월 성과'))));

    /* 4. 확인·만들기 */
    var issues = MR.validate(sanitized(L));
    L.items.forEach(function (it) { if (isBlankItem(it)) issues.push({ level: 'warn', itemId: it.id, msg: '내용이 비어 있습니다' }); });
    var missing = SET.parts.length > 1 ? SET.parts.filter(function (p) { return !L.items.some(function (i) { return i.part === p; }); }) : [];
    if (missing.length) issues.unshift({ level: 'warn', itemId: null, msg: '아직 항목이 없는 파트: ' + missing.join(', ') });
    var other = h('details', { class: 'more' }, h('summary', { text: '다른 파일 열기·저장' }),
      h('div', { class: 'actions', style: 'margin-top:10px' },
        h('button', { type: 'button', class: 'btn sm', text: '작업 파일(.json) 열기', onclick: openWorkJson }),
        h('button', { type: 'button', class: 'btn sm', text: '기존 보고서(.hwpx) 열기', onclick: openHwpxReplace }),
        h('button', { type: 'button', class: 'btn sm', text: '전체 작업 파일(.json) 저장', onclick: function () {
          var o = { app: 'jangan-monthly-report', version: 1, dept: DEPT, year: L.year, month: L.month, reportDate: L.reportDate, part: null, savedAt: new Date().toISOString(), items: L.items };
          download(L.year + '년' + L.month + '월호_전체.json', new Blob([JSON.stringify(o, null, 1)], { type: 'application/json' }));
        } }),
        h('button', { type: 'button', class: 'btn danger sm', text: '이 달 모은 내용 모두 지우기', onclick: function () {
          confirmBox('모두 지우기', ymText(L.year, L.month) + '에 모은 항목 ' + L.items.length + '건을 모두 지웁니다.', '지우기').then(function (ok) { if (ok) { L.items = []; L.received = {}; saveLead(); render(); } });
        } })));
    wrap.appendChild(h('div', { class: 'panel', id: 'panelMake' }, h('h2', { text: '3. 확인하고 만들기' }),
      checkList(issues, L, function () {}),
      h('div', { class: 'actions', style: 'margin-top:14px' },
        h('button', { type: 'button', class: 'btn lg', text: '미리보기', onclick: function () { showPreview(L); } }),
        h('button', { type: 'button', class: 'btn pri lg', id: 'btnExport', text: 'HWPX 만들기', onclick: doExport }),
        h('button', { type: 'button', class: 'btn lg', id: 'btnDist', text: '다음 달 배포판 만들기', onclick: makeDist })),
      h('p', { class: 'lbl', text: '‘다음 달 배포판’은 이번 달 계획이 들어간 ' + (SINGLE ? '새 HTML 파일' : '배포 자료(.js)') + '을 만듭니다. ' + (SINGLE ? '직원들에게 이 파일을 나눠 주면' : '웹 폴더의 js/dist-data.js 에 반영하면') + ' 다음 달 ‘지난달 결과’ 단계에 이 계획이 바로 카드로 나옵니다.' }),
      other));
    app.appendChild(wrap);
  }
  var DRAG = null;
  function dragAttrs(it, sec) {
    return { class: 'oitem', draggable: 'true',
      ondragstart: function (e) { DRAG = it; this.classList.add('dragging'); e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', it.id); } catch (x) {} },
      ondragend: function () { DRAG = null; this.classList.remove('dragging'); },
      ondragover: function (e) { if (DRAG && DRAG !== it && DRAG.sec === sec) { e.preventDefault(); this.classList.add('dropat'); } },
      ondragleave: function () { this.classList.remove('dropat'); },
      ondrop: function (e) {
        e.preventDefault(); e.stopPropagation();
        if (!DRAG || DRAG === it || DRAG.sec !== sec) return;
        var from = L.items.indexOf(DRAG), was = L.items.indexOf(it);
        L.items.splice(from, 1);
        var to = L.items.indexOf(it); if (from < was) to++;
        L.items.splice(to, 0, DRAG); DRAG = null; saveLead(); render();
      } };
  }
  function myStaffWorks() {
    return Object.keys(STAFF.ws).map(function (k) { return STAFF.ws[k]; }).filter(function (w) { return w.year === L.year && w.month === L.month && (w.dept || DEF_DEPT) === DEPT && w.part && w.items.length; });
  }
  function sortByPart() {
    var order = SET.parts;
    var rank = function (p) { var i = order.indexOf(p); return i < 0 ? 99 : i; };
    ['plan', 'result'].forEach(function () {});
    var idx = {}; L.items.forEach(function (it, i) { idx[it.id] = i; });
    L.items.sort(function (a, b) { return (a.sec === b.sec ? 0 : (a.sec === 'plan' ? -1 : 1)) || rank(a.part) - rank(b.part) || idx[a.id] - idx[b.id]; });
    saveLead(); render();
  }
  /* 같은 파트 항목은 처음 있던 자리에서 새 내용으로 바꿈 */
  function mergePart(part, items, fileName) {
    items = items.map(function (i) { var c = MR.clone(i); c.part = part; if (!c.id || L.items.some(function (x) { return x.id === c.id && x.part !== part; })) c.id = MR.uid(); return c; });
    ['plan', 'result'].forEach(function (sec) {
      var incoming = items.filter(function (i) { return i.sec === sec; });
      var firstOld = -1;
      L.items.forEach(function (i, n) { if (firstOld < 0 && i.part === part && i.sec === sec) firstOld = n; });
      var rest = L.items.filter(function (i) { return !(i.part === part && i.sec === sec); });
      if (firstOld < 0) {
        var lastSec = -1; rest.forEach(function (i, n) { if (i.sec === sec) lastSec = n; });
        if (lastSec < 0) lastSec = sec === 'plan' ? -1 : rest.length - 1;
        rest.splice.apply(rest, [lastSec + 1, 0].concat(incoming));
      } else {
        var before = L.items.slice(0, firstOld).filter(function (i) { return !(i.part === part && i.sec === sec); }).length;
        rest.splice.apply(rest, [before, 0].concat(incoming));
      }
      L.items = rest;
    });
    L.received[part] = { at: new Date().toISOString(), file: fileName, plan: items.filter(function (i) { return i.sec === 'plan'; }).length, result: items.filter(function (i) { return i.sec === 'result'; }).length };
  }
  function receiveFiles(fs) {
    Promise.all(fs.map(function (f) { return readSubmitFile(f).then(function (o) { return { f: f, o: o }; }, function (e) { return { f: f, err: e }; }); })).then(function (list) {
      var bad = list.filter(function (x) { return x.err; }), good = list.filter(function (x) { return !x.err; });
      var diff = good.filter(function (x) { return x.o.year !== L.year || x.o.month !== L.month; });
      var go;
      if (diff.length && !L.items.length && good.every(function (x) { return x.o.year === good[0].o.year && x.o.month === good[0].o.month; })) {
        openLeadWork(good[0].o.year, good[0].o.month); go = Promise.resolve(true);
      } else if (diff.length) {
        go = confirmBox('보고월이 다른 파일', diff.map(function (x) { return x.f.name + ' (' + ymText(x.o.year, x.o.month) + ')'; }).join(', ') + ' — 지금은 ' + ymText(L.year, L.month) + '을 만들고 있습니다. 그래도 합칠까요?', '그래도 합치기', '다른 달 파일은 빼기');
      } else go = Promise.resolve(true);
      go.then(function (okDiff) {
        var msgs = [];
        good.forEach(function (x) {
          if (!okDiff && (x.o.year !== L.year || x.o.month !== L.month)) return;
          var o = x.o;
          if (o.part) { mergePart(o.part, o.items, x.f.name); msgs.push(o.part + ' ' + o.items.length + '건'); }
          else {
            var byPart = {};
            o.items.forEach(function (i) { (byPart[i.part] = byPart[i.part] || []).push(i); });
            Object.keys(byPart).forEach(function (p) { mergePart(p, byPart[p], x.f.name); });
            msgs.push('전체 ' + o.items.length + '건');
          }
          if (o.reportDate && !L.reportDate) L.reportDate = o.reportDate;
        });
        saveLead(); render();
        toast((msgs.length ? '합쳤습니다: ' + msgs.join(', ') : '합친 파일이 없습니다') + (bad.length ? ' / 읽지 못한 파일: ' + bad.map(function (x) { return x.f.name + '(' + x.err.message + ')'; }).join(' · ') : ''));
      });
    });
  }
  function openWorkJson() {
    pickFiles('.json,.월보', false, function (fs) {
      readText(fs[0]).then(parseJson).then(function (o) {
        return confirmBox('작업 파일 열기', '지금 모은 내용을 「' + fs[0].name + '」(' + ymText(o.year, o.month) + ', ' + o.items.length + '건)로 바꿉니다.', '열기').then(function (ok) {
          if (!ok) return; openLeadWork(o.year, o.month); L.items = o.items; L.reportDate = o.reportDate || L.reportDate || ''; L.received = {}; saveLead(); render(); toast('열었습니다');
        });
      }).catch(function (e) { toast('열 수 없습니다: ' + e.message); });
    });
  }
  function openHwpxReplace() {
    pickFiles('.hwpx', false, function (fs) {
      readBuf(fs[0]).then(importHwpx).then(function (r) {
        return confirmBox('기존 보고서 열기', '「' + fs[0].name + '」에서 계획 ' + r.items.filter(function (i) { return i.sec === 'plan'; }).length + '건, 성과 ' + r.items.filter(function (i) { return i.sec === 'result'; }).length + '건을 읽었습니다. 지금 모은 내용을 이것으로 바꿀까요?', '바꾸기').then(function (ok) {
          if (!ok) return; openLeadWork(r.meta.year || L.year, r.meta.month || L.month); L.items = r.items; L.received = {}; saveLead(); render(); toast('가져왔습니다');
        });
      }).catch(function (e) { toast('읽을 수 없습니다: ' + e.message); });
    });
  }
  var SUBMIT_ENTRY = 'Preview/submit-data.json';
  function buildHwpxBlob(st, embed) {
    var bin = atob(TPL.basePkg), u8 = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    return JSZip.loadAsync(u8).then(function (z) {
      z.file('Contents/section0.xml', MR.buildSection(TPL, st));
      z.file('Preview/PrvText.txt', MR.previewText(st));
      if (embed) z.file(SUBMIT_ENTRY, JSON.stringify(embed));
      z.file('mimetype', 'application/hwp+zip', { compression: 'STORE' });
      return z.generateAsync({ type: 'blob', compression: 'DEFLATE', mimeType: 'application/hwp+zip' });
    });
  }
  function doExport() {
    var st = sanitized(L); st.dept = DEPT;
    var issues = MR.validate(st), e = issues.filter(function (x) { return x.level === 'error'; }).length;
    if (!st.items.length) { toast('모은 항목이 없습니다'); return; }
    var go = e ? confirmBox('오류가 있습니다', '날짜·요일 오류 등 ' + e + '건이 남아 있습니다. 그대로 만들까요?', '그대로 만들기') : Promise.resolve(true);
    go.then(function (ok) {
      if (!ok) return;
      return buildHwpxBlob(st).then(function (blob) {
        var fname = L.year + '년 ' + L.month + '월 월간업무보고(' + DEPT + ').hwpx';
        return saveFile(fname, blob, '.hwpx', '한글 문서(HWPX)').then(function (how) {
          if (how === 'cancel') { toast('저장을 취소했습니다'); return; }
          addHistory({ y: L.year, m: L.month, items: st.items.map(plainCopy) });
          L.exportedAt = new Date().toISOString(); saveLead();
          saveResultBox(fname, blob, how);
        });
      });
    }).catch(function (err) { toast('만들기 실패: ' + err.message); });
  }
  function saveResultBox(fname, blob, how, nextMsg) {
    var d = $('dlgSave'), b = $('svBody'); b.innerHTML = '';
    $('svMsg').textContent = how === 'picker' ? '선택한 위치에 저장했습니다. 아래 파일 이름이 맞는지 확인하세요.' : '내려받기를 시작했습니다. 다운로드 폴더에 아래 이름의 파일이 있는지 확인하세요.';
    var url = URL.createObjectURL(new Blob([blob], { type: 'application/octet-stream' }));
    b.appendChild(h('div', { class: 'panel' }, h('div', { class: 'lbl', text: '파일 이름' }), h('b', { text: fname, style: 'word-break:break-all' })));
    b.appendChild(h('p', { class: 'lbl', text: '파일이 없거나 이름·확장자가 다르면 아래 버튼을 누르세요. 그래도 안 되면 버튼 위에서 마우스 오른쪽 → ‘다른 이름으로 링크 저장’을 고르고 파일 이름 끝이 .hwpx인지 확인하세요.' }));
    var link = h('a', { class: 'btn pri', href: url, download: fname, text: '⬇ ' + '.hwpx 파일 다시 받기' });
    b.appendChild(h('div', { class: 'row' }, link,
      window.showSaveFilePicker ? h('button', { type: 'button', class: 'btn', text: '저장 위치 직접 고르기', onclick: function () { saveFile(fname, blob, '.hwpx', '한글 문서(HWPX)').then(function (r) { if (r === 'picker') toast('저장했습니다'); }); } }) : null,
      h('button', { type: 'button', class: 'btn', text: '파일 이름 복사', onclick: function () { try { navigator.clipboard.writeText(fname).then(function () { toast('복사했습니다'); }); } catch (e) { toast('복사할 수 없습니다'); } } })));
    b.appendChild(h('p', { class: 'lbl', text: nextMsg || '다음 단계는 ‘다음 달 배포판 만들기’입니다.' }));
    $('svClose').onclick = function () { d.close(); setTimeout(function () { URL.revokeObjectURL(url); }, 60000); };
    d.showModal();
  }
  function makeDist() {
    var st = sanitized(L);
    if (!st.items.some(function (i) { return i.sec === 'plan'; })) { toast(L.month + '월 계획이 없어 배포판을 만들 수 없습니다'); return; }
    var nm = nextYM(L.year, L.month);
    var hist = ((EMBED && EMBED.hist) || []).filter(function (r) { return !(r.y === L.year && r.m === L.month); });
    hist.push({ y: L.year, m: L.month, items: st.items.map(plainCopy) });
    hist.sort(function (a, b) { return (b.y * 12 + b.m) - (a.y * 12 + a.m); });
    hist = hist.slice(0, 24);
    var embed = { app: 'jangan-monthly-report-dist', version: 2, dept: DEPT, year: nm.y, month: nm.m, base: { y: L.year, m: L.month }, createdAt: new Date().toISOString(), hist: hist, settings: SET, library: LIB };
    if (SINGLE) {
      var keep = EMBEDS.filter(function (e) { return (e.dept || DEF_DEPT) !== DEPT; }).concat([embed]);
      var data = keep.map(function (e) { return '(window.EASY_EMBEDS = window.EASY_EMBEDS || []).push(' + JSON.stringify(e).replace(/</g, '\\u003c') + ');'; }).join('\n');
      var html = withShared(SELF, SHARED).replace(/<script id="easyDist">[\s\S]*?<\/script>/, function () { return '<script id="easyDist">window.EASY_SINGLE = true;\n' + data + '\n<\/script>'; });
      var fn = '월간업무보고_쉬운작성_' + DEPT + '_' + nm.y + '년' + nm.m + '월호.html';
      download(fn, new Blob([html], { type: 'text/html;charset=utf-8' }));
      confirmBox('다음 달 배포판을 만들었습니다', '내려받은 「' + fn + '」을 ' + DEPT + ' 직원들에게 나눠 주세요. 이 파일을 열면 ' + nm.m + '월호 ‘지난달 결과’ 카드가 바로 나옵니다. 이전 달 파일은 쓰지 않도록 안내해 주세요.', '알겠습니다', '닫기');
      return;
    }
    var js = '/* 월간업무보고 쉬운 작성 — ' + DEPT + ' ' + nm.y + '년 ' + nm.m + '월호 배포 자료 (' + L.year + '년 ' + L.month + '월 계획 포함) */\n(window.EASY_EMBEDS = window.EASY_EMBEDS || []).push(' + JSON.stringify(embed).replace(/</g, '\\u003c') + ');\n';
    download('dist-data_' + DEPT + '.js', new Blob([js], { type: 'text/javascript;charset=utf-8' }));
    confirmBox('배포 자료를 만들었습니다', '내려받은 「dist-data_' + DEPT + '.js」를 웹 폴더의 js/dist-data.js 에 반영하세요. 우리 부서 전용 웹이면 이 파일 내용으로 바꾸고, 공사 공용 웹이면 설정의 ‘배포 자료 합치기’로 다른 부서 자료와 하나로 만든 뒤 바꿉니다. 그러면 ' + DEPT + ' 직원이 같은 주소를 열 때 ' + nm.m + '월호 ‘지난달 결과’ 카드가 자동으로 나옵니다.', '알겠습니다', '닫기');
  }
  /* 배포 자료(.js) 여러 개를 부서별 최신 것 하나씩만 남겨 dist-data.js 하나로 합침 */
  function scanEmbeds(text) {
    var out = [], re = /(?:\.push\(|EASY_EMBED\s*=)\s*/g, m;
    while ((m = re.exec(text))) {
      var i = re.lastIndex; if (text.charAt(i) !== '{') continue;
      var depth = 0, str = false, esc = false, j = i;
      for (; j < text.length; j++) {
        var ch = text.charAt(j);
        if (str) { if (esc) esc = false; else if (ch === '\\') esc = true; else if (ch === '"') str = false; continue; }
        if (ch === '"') str = true; else if (ch === '{') depth++; else if (ch === '}') { depth--; if (!depth) break; }
      }
      try { var o = JSON.parse(text.slice(i, j + 1)); if (o && o.app === 'jangan-monthly-report-dist') out.push(o); } catch (e) {}
    }
    return out;
  }
  function mergeDist(files) {
    Promise.all(files.map(readText)).then(function (texts) {
      var best = {}, total = 0;
      texts.forEach(function (t) {
        scanEmbeds(t).forEach(function (o) {
          total++; var d = o.dept || DEF_DEPT, cur = best[d];
          if (!cur || (o.year * 12 + o.month) > (cur.year * 12 + cur.month) || ((o.year * 12 + o.month) === (cur.year * 12 + cur.month) && String(o.createdAt) > String(cur.createdAt))) best[d] = o;
        });
      });
      var names = Object.keys(best);
      if (!names.length) { toast('배포 자료를 찾지 못했습니다. dist-data_부서.js 파일을 고르세요'); return; }
      var js = '/* 월간업무보고 쉬운 작성 — 공용 배포 자료 (' + names.length + '개 부서) */\n' + names.map(function (d) {
        return '(window.EASY_EMBEDS = window.EASY_EMBEDS || []).push(' + JSON.stringify(best[d]).replace(/</g, '\\u003c') + ');';
      }).join('\n') + '\n';
      download('dist-data.js', new Blob([js], { type: 'text/javascript;charset=utf-8' }));
      toast('합쳤습니다: ' + names.map(function (d) { return d + ' ' + best[d].year + '년 ' + best[d].month + '월호'; }).join(', ') + ' (읽은 자료 ' + total + '개) — 내려받은 dist-data.js 로 js/dist-data.js 를 바꾸세요');
    }).catch(function (e) { toast('합칠 수 없습니다: ' + e.message); });
  }

  /* ---------- 설정 화면 ---------- */
  function renderSettings(app) {
    var v = h('div', { class: 'view' });
    v.appendChild(h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn', text: '← 돌아가기', onclick: function () { UI.view = UI.settingsFrom; render(); } })));
    v.appendChild(h('div', { class: 'panel' }, h('h2', { text: '내 부서: ' + DEPT }),
      h('p', { class: 'desc', text: '아래 설정·자주 쓰는 업무·과거 보고서는 부서마다 따로 저장됩니다. 다른 부서 것을 바꾸려면 부서를 먼저 바꾸세요.' }),
      h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn', text: '부서 바꾸기', onclick: function () { UI.view = 'dept'; render(); } }),
        DEPTCFG.custom.indexOf(DEPT) >= 0 ? h('button', { type: 'button', class: 'btn danger', text: '직접 입력한 이 부서를 목록에서 지우기', onclick: function () {
          confirmBox('목록에서 지우기', '「' + DEPT + '」을(를) 부서 목록에서 지웁니다. 저장된 작업은 남아 있으니 같은 이름으로 다시 추가하면 이어서 쓸 수 있습니다.', '지우기').then(function (ok) {
            if (!ok) return; DEPTCFG.custom = DEPTCFG.custom.filter(function (d) { return d !== DEPT; }); DEPTCFG.cur = null; saveKey(DEPT_KEY, DEPTCFG); UI.view = 'start'; render();
          });
        } }) : null)));
    v.appendChild(sharedPanel());
    v.appendChild(h('div', { class: 'panel' }, h('h2', { text: '이 PC에만 과거 보고서 추가 (공용 자료에 없는 달)' }),
      h('p', { class: 'desc', text: '공사 전체 월간업무보고(.hwpx)를 여러 개 고르면, 그 안에서 「' + DEPT + '」 부분만 골라 이 PC에 보관합니다. ‘지난 보고서에서’와 지난달 카드에 쓰입니다.' + (DEPT === DEF_DEPT ? ' (장안구민회관은 2024~2026년 보고서가 이미 들어 있습니다.)' : '') }),
      h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn', text: '보고서(.hwpx) 고르기', onclick: function () { pickFiles('.hwpx', true, function (fs) { importHistoryFiles(fs).then(function () { render(); }); }); } }),
        h('span', { class: 'lbl', text: '지금 보관된 보고서: ' + (HIST_READY ? HIST.length + '개월분' : '불러오는 중') }))));
    if (!SINGLE) v.appendChild(h('div', { class: 'panel' }, h('h2', { text: '배포 자료 합치기 (공사 공용 웹 관리자용)' }),
      h('p', { class: 'desc', text: '각 부서 팀장이 만든 dist-data_부서.js 파일을 한꺼번에 고르면, 부서별 최신 자료만 남겨 dist-data.js 하나로 합칩니다. 이 파일로 웹 폴더의 js/dist-data.js 를 바꾸세요.' }),
      h('button', { type: 'button', class: 'btn', text: '배포 자료(.js) 고르기', onclick: function () { pickFiles('.js', true, mergeDist); } })));
    var tb = h('table', { class: 'libtbl' }, h('tr', null, h('th', { text: '자주 쓰는 업무(제목)' }), h('th', { text: '파트' }), h('th', { text: '내용' }), h('th', { text: '저장일' }), h('th', { text: '' })));
    LIB.forEach(function (u) {
      var ps = h('select', { 'aria-label': '파트', onchange: function () { u.part = this.value; saveLib(); } });
      (SET.parts.indexOf(u.part) < 0 ? SET.parts.concat([u.part]) : SET.parts).forEach(function (p) { ps.appendChild(h('option', { value: p, text: p })); }); ps.value = u.part;
      var lines = u.blocks.filter(function (b) { return b.k === 'box'; }).map(function (b) { return b.label; }).filter(Boolean).slice(0, 4).join(' · ');
      tb.appendChild(h('tr', null,
        h('td', null, h('input', { type: 'text', 'aria-label': '업무 제목', value: u.title, style: 'width:100%', oninput: function () { u.title = this.value; saveLib(); } })),
        h('td', null, ps), h('td', { class: 'lbl', text: lines || (u.blocks.length + '줄') }), h('td', { class: 'lbl', text: u.savedAt || '' }),
        h('td', null, h('button', { type: 'button', class: 'btn danger sm', text: '지우기', onclick: function () {
          confirmBox('자주 쓰는 업무 지우기', '「' + u.title + '」을(를) 지울까요? 이미 보고서에 넣은 항목은 그대로 남습니다.', '지우기').then(function (ok) { if (ok) { LIB.splice(LIB.indexOf(u), 1); saveLib(); render(); } });
        } }))));
    });
    v.appendChild(h('div', { class: 'panel' }, h('h2', { text: '자주 쓰는 업무' }),
      h('p', { class: 'desc', text: '편집 화면의 ‘자주 쓰는 업무로 저장’이나 과거 한글 보고서(.hwpx)에서 골라 넣어 쌓습니다. 3단계 ‘자주 쓰는 업무에서’로 불러 씁니다.' }),
      h('div', { class: 'row', style: 'margin-bottom:10px' }, h('button', { type: 'button', class: 'btn', id: 'btnLibHwpx', text: '📄 한글 파일(.hwpx)에서 가져오기', onclick: function () { libImportFromHwpx(function () { render(); }); } })),
      LIB.length ? h('div', { style: 'overflow-x:auto' }, tb) : h('p', { class: 'lbl', text: '아직 저장한 업무가 없습니다.' })));
    var linesOf = function (t) { return String(t).split(/[\n,]/).map(function (x) { return x.trim(); }).filter(Boolean); };
    var rows = h('div');
    SET.fields.forEach(function (f, i) {
      rows.appendChild(h('div', { class: 'setrow' },
        h('input', { type: 'text', 'aria-label': '칸 이름', value: f.label, onchange: function () { f.label = this.value.trim(); saveSet(); } }),
        h('textarea', { rows: Math.max(2, f.values.length + 1), 'aria-label': f.label + ' 자주 쓰는 값', placeholder: '자주 쓰는 값을 한 줄에 하나씩', value: f.values.join('\n'), onchange: function () { f.values = this.value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean); saveSet(); } }),
        h('button', { type: 'button', class: 'btn danger sm', 'aria-label': f.label + ' 지우기', text: '✕', onclick: function () { SET.fields.splice(i, 1); saveSet(); render(); } })));
    });
    v.appendChild(h('div', { class: 'panel' }, h('h2', { text: '칸 이름과 자주 쓰는 값' }),
      h('p', { class: 'desc', text: '칸 이름(예: 운영장소)에 맞춰 여기 적어 둔 값이 목록으로 뜹니다. ‘장소’ 칸에는 이름이 ‘장소’로 끝나는 모든 값이 함께 뜹니다.' }),
      rows, h('div', { class: 'row', style: 'margin-top:12px' }, h('button', { type: 'button', class: 'btn', text: '+ 칸 이름 추가', onclick: function () { SET.fields.push({ label: '새 칸', values: [] }); saveSet(); render(); } }))));
    v.appendChild(h('div', { class: 'panel' }, h('h2', { text: '파트' }),
      h('p', { class: 'desc', text: '한 줄에 하나씩 적습니다. 직원 1단계와 팀장 제출 현황표에 쓰입니다.' }),
      h('textarea', { 'aria-label': '파트 목록', rows: SET.parts.length + 1, style: 'width:100%', value: SET.parts.join('\n'), onchange: function () {
        var p = linesOf(this.value); if (!p.length) { toast('파트는 하나 이상 있어야 합니다'); this.value = SET.parts.join('\n'); return; }
        SET.parts = p; saveSet(); toast('파트 목록을 저장했습니다');
      } })));
    v.appendChild(h('div', { class: 'panel' }, h('h2', { text: '날짜 넣기 버튼' }),
      h('p', { class: 'desc', text: '칸 이름에 아래 단어가 들어 있으면 ‘날짜 넣기’ 버튼이 나옵니다. 쉼표로 구분합니다.' }),
      h('input', { type: 'text', style: 'width:100%', 'aria-label': '날짜 단어', value: SET.dateWords.join(', '), onchange: function () { SET.dateWords = linesOf(this.value); saveSet(); toast('저장했습니다'); } })));
    v.appendChild(h('div', { class: 'panel' }, h('h2', { text: '팀원과 나누기' }),
      h('p', { class: 'desc', text: '설정과 자주 쓰는 업무를 파일 하나로 주고받습니다(같은 부서끼리). 팀장이 만드는 ‘다음 달 배포 자료’에도 자동으로 들어갑니다.' }),
      h('div', { class: 'row' },
        h('button', { type: 'button', class: 'btn', text: '설정·업무 파일 저장', onclick: function () {
          var o = { app: 'jangan-monthly-report-settings', version: 1, dept: DEPT, savedAt: new Date().toISOString(), settings: SET, library: LIB };
          download('월간업무보고_설정·단위업무.json', new Blob([JSON.stringify(o, null, 1)], { type: 'application/json' }));
        } }),
        h('button', { type: 'button', class: 'btn', text: '설정·업무 파일 불러오기', onclick: function () {
          pickFiles('.json', false, function (fs) {
            readText(fs[0]).then(function (t) {
              var o = JSON.parse(t);
              if (!o || o.app !== 'jangan-monthly-report-settings') throw new Error('설정·단위업무 파일이 아닙니다');
              if (o.dept && o.dept !== DEPT) throw new Error('다른 부서(' + o.dept + ') 설정 파일입니다');
              if (o.settings && o.settings.parts) { SET = o.settings; saveSet(); }
              (o.library || []).forEach(function (u) { var d = LIB.filter(function (x) { return norm(x.title) === norm(u.title); })[0]; if (d) LIB[LIB.indexOf(d)] = u; else LIB.push(u); });
              saveLib(); render(); toast('불러왔습니다');
            }).catch(function (e) { toast('불러올 수 없습니다: ' + e.message); });
          });
        } }),
        h('button', { type: 'button', class: 'btn danger', text: '설정 처음 상태로', onclick: function () {
          confirmBox('설정 초기화', '칸 이름·자주 쓰는 값·파트·날짜 단어를 처음 상태로 되돌립니다. 자주 쓰는 업무는 그대로 둡니다.', '되돌리기').then(function (ok) { if (ok) { SET = defaultSettings(); saveSet(); render(); } });
        } }))));
    app.appendChild(v);
  }

  /* ---------- 둘러보기 ---------- */
  function startTourSteps() {
    return [
      { sel: '#deptBar', title: '내 부서', text: '부서가 맞는지 확인하세요. 파트·자주 쓰는 업무·과거 보고서는 부서마다 따로 저장됩니다. 다르면 ‘부서 바꾸기’를 누르세요.' },
      { sel: '#roleStaff', title: '직원은 여기', text: '내 파트 내용만 4단계로 씁니다. 다른 파트나 보고서 전체 모양은 신경 쓰지 않아도 됩니다.' },
      { sel: '#roleLead', title: '팀장은 여기', text: '직원들이 보낸 제출 파일을 끌어다 놓으면 합쳐지고, 순서 정리 후 HWPX 보고서를 만듭니다.' },
      { sel: null, title: '직원 작성 순서 (4단계)', text: '① 보고월·파트 고르기 → ② 지난달 계획 카드마다 ‘예정대로 함 / 변경됨 / 취소’ (◀ ▶로 다른 달 보고서도 볼 수 있음) → ③ 이번 달 계획 넣기 (지난 보고서에서 · 자주 쓰는 업무 · 새로 쓰기) → ④ 확인 후 ‘제출하기’' },
      { sel: '#saveState', title: '저장은 자동', text: '입력하는 즉시 이 PC에 저장됩니다. 창을 닫았다 열어도 그대로 이어서 쓸 수 있습니다.' },
      { sel: '#btnTour', title: '다시 보려면', text: '언제든 ‘둘러보기’를 누르면 지금 화면에 맞는 안내가 다시 나옵니다.' }
    ];
  }
  function staffTour() {
    return [
      { sel: '#stepsBar', title: '진행 막대', text: '지금 몇 단계인지 보여 줍니다. 단계 이름을 눌러 앞뒤로 오갈 수 있습니다.' },
      { sel: '.partpick', title: SET.parts.length > 1 ? '내 파트 고르기' : '내 파트', text: SET.parts.length > 1 ? '보고월을 확인하고 내 파트를 누르세요. 다음에 열면 기억해 둡니다.' : '파트가 하나뿐이라 자동으로 골랐습니다. 보고월만 확인하세요.' },
      { sel: '#btnNext', title: '다음으로', text: '한 단계씩 ‘다음’을 누르면 됩니다. 마지막 단계에서 ‘제출하기’를 누르면 팀장에게 보낼 파일이 만들어집니다.' }
    ];
  }
  function leadTour() {
    return [
      { sel: '#dropZone', title: '제출 파일 놓기', text: '직원들이 보낸 제출 파일(.hwpx)을 여기에 끌어다 놓으세요. 파트별 제출 현황이 아래 표에 나옵니다.' },
      { sel: '#btnExport', title: 'HWPX 만들기', text: '순서를 정리하고 빠진 것을 확인한 뒤 누르면 한글 보고서가 내려받아집니다.' },
      { sel: '#btnDist', title: '다음 달 배포판', text: SINGLE ? '이번 달 계획이 들어간 새 HTML 파일을 만들어 직원들에게 나눠 주면, 다음 달 ‘지난달 결과’ 카드가 자동으로 나옵니다.' : '이번 달 계획이 들어간 배포 자료(.js)를 만들어 웹 폴더의 js/dist-data.js 에 반영하면, 다음 달 ‘지난달 결과’ 카드가 자동으로 나옵니다.' }
    ];
  }
  var TOUR = null;
  function startTour(steps) {
    endTour();
    steps = steps.filter(function (s) { return !s.sel || document.querySelector(s.sel); });
    if (!steps.length) return;
    TOUR = { steps: steps, i: 0, dim: h('div', { class: 'tour-dim' }), hole: h('div', { class: 'tour-hole' }), tip: h('div', { class: 'tour-tip', role: 'dialog', 'aria-live': 'polite' }) };
    document.body.appendChild(TOUR.dim); document.body.appendChild(TOUR.hole); document.body.appendChild(TOUR.tip);
    TOUR.dim.addEventListener('click', function (e) { e.stopPropagation(); });
    tourShow();
  }
  function tourShow() {
    var t = TOUR, s = t.steps[t.i], el = s.sel ? document.querySelector(s.sel) : null;
    if (el) el.scrollIntoView({ block: 'center', behavior: 'instant' });
    var r = el ? el.getBoundingClientRect() : { left: window.innerWidth / 2, top: window.innerHeight / 2 - 40, width: 0, height: 0, bottom: window.innerHeight / 2 - 40 };
    var pad = el ? 6 : 0;
    t.hole.style.left = (r.left - pad) + 'px'; t.hole.style.top = (r.top - pad) + 'px'; t.hole.style.width = (r.width + pad * 2) + 'px'; t.hole.style.height = (r.height + pad * 2) + 'px';
    t.tip.innerHTML = '';
    var last = t.i === t.steps.length - 1;
    t.tip.appendChild(h('span', { class: 'dots', text: (t.i + 1) + ' / ' + t.steps.length }));
    t.tip.appendChild(h('b', { text: s.title }));
    t.tip.appendChild(h('p', { text: s.text }));
    t.tip.appendChild(h('div', { class: 'row' },
      h('button', { type: 'button', class: 'btn ghost sm', text: '건너뛰기', onclick: endTour }), h('span', { class: 'grow' }),
      t.i ? h('button', { type: 'button', class: 'btn sm', text: '이전', onclick: function () { t.i--; tourShow(); } }) : null,
      h('button', { type: 'button', class: 'btn pri sm', id: 'tourNext', text: last ? '시작하기' : '다음', onclick: function () { if (last) endTour(); else { t.i++; tourShow(); } } })));
    var tw = Math.min(380, window.innerWidth * 0.92), th = t.tip.offsetHeight || 180;
    var left = Math.max(10, Math.min(r.left, window.innerWidth - tw - 10));
    var top = r.bottom + 14;
    if (top + th > window.innerHeight - 10) top = Math.max(10, r.top - th - 14);
    if (!el) { left = (window.innerWidth - tw) / 2; top = (window.innerHeight - th) / 2; }
    t.tip.style.left = left + 'px'; t.tip.style.top = top + 'px';
    var nb = $('tourNext'); if (nb) nb.focus();
  }
  function endTour() {
    if (!TOUR) return;
    [TOUR.dim, TOUR.hole, TOUR.tip].forEach(function (x) { x.remove(); });
    TOUR = null; saveKey(TOUR_KEY, 1);
  }
  document.addEventListener('keydown', function (e) { if (TOUR && e.key === 'Escape') endTour(); });
  window.addEventListener('resize', function () { if (TOUR) tourShow(); });
  $('btnTour').onclick = function () {
    if (UI.view === 'staff') startTour(staffTour().concat(UI.step === 2 ? [{ sel: '.choice3', title: '카드마다 하나만', text: '예정대로 했으면 ‘예정대로 함’ 후 숫자만, 일정·내용이 바뀌었으면 ‘변경됨’, 안 했으면 ‘취소’를 누르세요.' }] : UI.step === 3 ? [{ sel: '#planChoices', title: '계획 넣는 세 가지 방법', text: '지난 보고서에서 고르거나, 저장해 둔 반복 업무를 넣거나, 새로 쓰세요. 지난 보고서는 달을 넘겨 아무 달이나 골라 올 수 있습니다.' }] : UI.step === 4 ? [{ sel: '#btnSubmit', title: '제출하기', text: '파일 1개가 내려받아집니다. 메신저나 공유 폴더로 팀장에게 보내면 끝입니다.' }] : []));
    else if (UI.view === 'lead') startTour(leadTour());
    else { UI.view = 'start'; render(); startTour(startTourSteps()); }
  };
  $('btnDept').onclick = function () { UI.view = 'dept'; render(); window.scrollTo(0, 0); };
  $('btnSettings').onclick = function () { if (UI.view !== 'set') UI.settingsFrom = UI.view; UI.view = 'set'; render(); window.scrollTo(0, 0); };
  $('homeBtn').addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.click(); } });
  $('btnHome').onclick = $('homeBtn').onclick = function () { saveStaffNow(); saveLeadNow(); UI.view = 'start'; render(); window.scrollTo(0, 0); };

  /* ---------- 시작 ---------- */
  EMBEDS = [].concat(window.EASY_EMBEDS || [], window.EASY_EMBED ? [window.EASY_EMBED] : []).filter(function (e) { return e && e.app === 'jangan-monthly-report-dist'; });
  var hadOld = false; try { hadOld = !!(localStorage.getItem(STAFF_KEY) || localStorage.getItem(SKEY0)); } catch (e) {}
  DEPTCFG = loadKey(DEPT_KEY, null); if (!DEPTCFG || !Array.isArray(DEPTCFG.custom)) DEPTCFG = { cur: (DEPTCFG && DEPTCFG.cur) || null, custom: [] };
  STAFF = loadKey(STAFF_KEY, null); if (!STAFF || !STAFF.ws) STAFF = { pref: null, ws: {} };
  LEAD = loadKey(LEAD_KEY, null); if (!LEAD || !LEAD.ws) LEAD = { cur: null, ws: {} };
  /* 부서 구분이 없던 예전 작업은 장안구민회관 것으로 옮김 */
  Object.keys(STAFF.ws).forEach(function (k) { if (k.split('|').length === 2) { STAFF.ws[DEF_DEPT + '|' + k] = STAFF.ws[k]; STAFF.ws[DEF_DEPT + '|' + k].dept = DEF_DEPT; delete STAFF.ws[k]; } });
  Object.keys(LEAD.ws).forEach(function (k) { if (k.indexOf('|') < 0) { LEAD.ws[DEF_DEPT + '|' + k] = LEAD.ws[k]; LEAD.ws[DEF_DEPT + '|' + k].dept = DEF_DEPT; delete LEAD.ws[k]; } });
  if (LEAD.cur && LEAD.cur.indexOf('|') < 0) LEAD.cur = DEF_DEPT + '|' + LEAD.cur;
  if (!DEPTCFG.cur) {
    var embDepts = []; EMBEDS.forEach(function (e) { var n = e.dept || DEF_DEPT; if (embDepts.indexOf(n) < 0) embDepts.push(n); });
    if (embDepts.length === 1) DEPTCFG.cur = embDepts[0];      /* 한 부서 전용 웹이면 묻지 않음 */
    else if (hadOld) DEPTCFG.cur = DEF_DEPT;                    /* 예전 도구를 쓰던 PC */
    if (DEPTCFG.cur) saveKey(DEPT_KEY, DEPTCFG);
  }
  sharedInit();
  if (DEPTCFG.cur) loadDept(DEPTCFG.cur); else { SET = defaultSettings(); LIB = []; HIST_READY = true; }
  buildDatalists();
  render();
  $('saveState').textContent = '자동 저장 켜짐';
  if (DEPTCFG.cur && !loadKey(TOUR_KEY, null)) setTimeout(function () { if (UI.view === 'start') startTour(startTourSteps()); }, 500);
  /* 테스트용 진입점 */
  window.__easy = { pickDept: pickDept, state: function () { return { S: S, L: L, UI: UI, HIST_READY: HIST_READY, HIST: HIST, LIB: LIB, DEPT: DEPT, SET: SET, EMBED: EMBED, SHARED: SHARED, SHARED_FORK: SHARED_FORK }; }, sharedReady: function () { return SHARED_READY; } };
})();

