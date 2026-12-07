// ==UserScript==
// @name         找人 · 照片直显
// @namespace    local.zhaogeren.photo
// @version      1.1.0
// @updateURL    https://tianxinshanbian.github.io/via-scripts/zhaogeren-photo.user.js
// @downloadURL  https://tianxinshanbian.github.io/via-scripts/zhaogeren-photo.user.js
// @description  把「点击查看闪图」直接画成图片（带鉴权取原图），点开看大图；已被点过、显示「闪图已销毁」的也能恢复；聊天 / 私聊 / 广场三处同一套 · 支持云端自动更新
// @run-at       document-start
// @match        https://zhaogeren.chat/*
// @match        https://*.zhaogeren.chat/*
// @grant        none
// ==/UserScript==

(function () {
    'use strict';

    if (window.__zgPhoto) return;
    window.__zgPhoto = 1;

    var ORIGIN = location.origin;
    var IMG = {};                 // letterId -> /api/media/... 图片地址
    var CHAT = {};                // 图片地址 -> {url: blobUrl} | {busy:1} | null
    var hits = { n: 0 };
    var HB = 0;
    var BURN_PREFIX = 'burnimg.'; // 站点「已查看」标记：localStorage['burnimg.'+burnId] = '1'

    // ---------- 基础工具 ----------
    function abs(u) { return (u && u.charAt(0) === '/') ? (ORIGIN + u) : u; }

    function okUrl(u) {
        if (typeof u !== 'string') return null;
        if (u.indexOf('/api/media/') >= 0 || u.indexOf('/media/') === 0) return abs(u);
        return null;
    }

    function authHeaders(extra) {
        var h = extra || { 'Accept': 'application/json' };
        try {
            var tk = localStorage.getItem('token');
            if (tk) h['Authorization'] = 'Bearer ' + tk;
            var did = localStorage.getItem('did');
            if (did) h['X-Device-Id'] = did;
        } catch (e) { }
        return h;
    }

    function txt(el) { try { return (el.textContent || '').trim(); } catch (e) { return ''; } }

    function clearBurn(burnId) {
        if (!burnId) return;
        try { localStorage.removeItem(BURN_PREFIX + burnId); } catch (e) { }
    }

    // ---------- 收集 id -> image（广场卡片兜底） ----------
    function note(list) {
        try {
            if (!list || !list.length) return;
            for (var i = 0; i < list.length; i++) {
                var x = list[i];
                if (x && x.id && typeof x.image === 'string' && x.image) { IMG[x.id] = x.image; hits.n++; }
            }
        } catch (e) { }
    }

    function absorb(j) {
        try {
            if (!j) return;
            var d = j.data || j;
            if (d && d.length) note(d);
            else if (d && typeof d === 'object') note(d.letters || d.items || d.list || d.posts || []);
        } catch (e) { }
    }

    function hz(o, depth) {
        if (!o || typeof o !== 'object' || depth > 5 || HB > 20000) return;
        if (o.length !== undefined && typeof o.length === 'number') {
            for (var i = 0; i < o.length && i < 30; i++) {
                var x = o[i];
                if (x && typeof x === 'object') {
                    if (x.id && typeof x.image === 'string' && x.image) { IMG[x.id] = x.image; hits.n++; }
                    else hz(x, depth + 1);
                }
            }
            return;
        }
        var ks;
        try { ks = Object.keys(o); } catch (e) { return; }
        for (var k = 0; k < ks.length && k < 16; k++) {
            var key = ks[k];
            if (key === 'children' || key === 'ref' || key === '_owner' || key.indexOf('__react') === 0) continue;
            var v = o[key];
            if (v && typeof v === 'object') { HB++; hz(v, depth + 1); }
        }
    }

    function harvest() {
        try {
            var a = document.querySelector('article');
            if (!a) return;
            var ks = Object.keys(a), fk = null;
            for (var i = 0; i < ks.length; i++) {
                if (ks[i].indexOf('__reactFiber') === 0) { fk = ks[i]; break; }
            }
            if (!fk) return;
            var f = a[fk], st = 0;
            HB = 0;
            while (f && st < 14 && HB < 20000) {
                var cands = [];
                try { if (f.memoizedProps) cands.push(f.memoizedProps); } catch (e) { }
                var h = null;
                try { h = f.memoizedState; } catch (e) { }
                for (var hi = 0; hi < 10 && h; hi++) {
                    try { if (h.memoizedState) cands.push(h.memoizedState); } catch (e) { }
                    try { h = h.next; } catch (e) { h = null; }
                }
                for (var ci = 0; ci < cands.length; ci++) hz(cands[ci], 0);
                f = f.return;
                st++;
            }
        } catch (e) { }
    }

    // ---------- 主动补拉广场数据 ----------
    var lastPull = 0;
    function pull() {
        try {
            var t = Date.now();
            if (t - lastPull < 15000) return;
            lastPull = t;
            var tk = null, did = null;
            try { tk = localStorage.getItem('token'); did = localStorage.getItem('did'); } catch (e) { }
            if (!tk) return;
            var h = { 'Accept': 'application/json', 'Authorization': 'Bearer ' + tk };
            if (did) h['X-Device-Id'] = did;
            fetch(ORIGIN + '/api/plaza', { headers: h, credentials: 'include' })
                .then(function (r) { return r.json(); })
                .then(absorb)
                .catch(function () { });
        } catch (e) { }
    }

    // 截留站点自己的接口响应（不改动原请求）
    (function hookFetch() {
        var raw = window.fetch;
        if (!raw || raw.__zgHooked) return;
        var nf = function () {
            var p = raw.apply(this, arguments);
            try {
                var a = arguments[0];
                var u = (typeof a === 'string') ? a : ((a && a.url) || '');
                if (u.indexOf('/api/') >= 0) {
                    p.then(function (r) {
                        try { r.clone().json().then(absorb).catch(function () { }); } catch (e) { }
                    }).catch(function () { });
                }
            } catch (e) { }
            return p;
        };
        nf.__zgHooked = 1;
        window.fetch = nf;
    })();

    (function hookXhr() {
        try {
            var open = XMLHttpRequest.prototype.open;
            XMLHttpRequest.prototype.open = function (m, u) {
                try {
                    if (typeof u === 'string' && u.indexOf('/api/') >= 0) {
                        this.addEventListener('load', function () {
                            try { absorb(JSON.parse(this.responseText)); } catch (e) { }
                        });
                    }
                } catch (e) { }
                return open.apply(this, arguments);
            };
        } catch (e) { }
    })();

    // ---------- 找图 ----------
    function findImg(el) {
        try {
            var host = (el.closest && el.closest('article')) || el;
            var id = host.getAttribute ? (host.getAttribute('data-feed-letter') || '') : '';
            if (id && IMG[id]) return okUrl(IMG[id]);
            return null;
        } catch (e) { return null; }
    }

    // 聊天页、私聊页、广场卡片用的是同一个闪图组件 ca({src, burnId, ...})，
    // 因此三种场景一视同仁，取到的都是 /api/media/... 原始地址。
    function fiberPick(el) {
        try {
            var ks = Object.keys(el), fk = null;
            for (var i = 0; i < ks.length; i++) {
                if (ks[i].indexOf('__reactFiber') === 0) { fk = ks[i]; break; }
            }
            if (!fk) return null;
            var f = el[fk], st = 0;
            var alts = ['image', 'img', 'url', 'media', 'srcUrl', 'photo', 'cover'];
            function pick(v) {
                if (typeof v === 'string' && v.length > 3 && v.indexOf('/media/') >= 0) return v;
                if (v && typeof v === 'object') {
                    var u = v.src || v.url || v.path || v.image;
                    if (typeof u === 'string' && u.indexOf('/media/') >= 0) return u;
                }
                return null;
            }
            while (f && st < 16) {
                var p = null;
                try { p = f.memoizedProps; } catch (e) { }
                if (p && typeof p === 'object') {
                    var bid = (typeof p.burnId === 'string') ? p.burnId : '';
                    var s = pick(p.src);
                    if (s) return { src: s, burnId: bid };
                    for (var k = 0; k < alts.length; k++) {
                        var u2 = pick(p[alts[k]]);
                        if (u2) return { src: u2, burnId: bid };
                    }
                }
                f = f.return;
                st++;
            }
        } catch (e) { }
        return null;
    }

    // ---------- 取图 ----------
    function takeBlob(src, cb) {
        var full = abs(src);
        var c = CHAT[full];
        if (c && c.url) { cb(c.url, full); return; }
        if (c && c.busy) return;
        CHAT[full] = { busy: 1 };
        fetch(full, { headers: authHeaders({}), credentials: 'include' })
            .then(function (r) {
                if (!r.ok) throw new Error('HTTP ' + r.status);
                return r.blob();
            })
            .then(function (bl) {
                CHAT[full] = { url: URL.createObjectURL(bl) };
                cb(CHAT[full].url, full);
                paint();
            })
            .catch(function () { CHAT[full] = null; });
    }

    // ---------- 铺图 ----------
    function fit(el, u) {
        try {
            var im = new Image();
            im.onload = function () {
                requestAnimationFrame(function () {
                    try {
                        var w = el.clientWidth || 320;
                        var h = Math.round(w * im.naturalHeight / im.naturalWidth);
                        if (!h || h < 60) h = 60;
                        var cap = Math.round(window.innerHeight * 1.35);
                        if (h > cap) h = cap;
                        el.style.height = h + 'px';
                        el.style.minHeight = h + 'px';
                        el.style.backgroundSize = 'cover';
                    } catch (e) { }
                });
            };
            im.src = u;
        } catch (e) { }
    }

    function applyBg(el, blobUrl, originSrc) {
        el.setAttribute('data-zg-img', blobUrl);
        if (originSrc && originSrc.indexOf('http') === 0) el.setAttribute('data-zg-src', originSrc);
        el.style.backgroundImage = 'url("' + blobUrl + '")';
        el.style.backgroundSize = 'cover';
        el.style.backgroundPosition = 'center';
        el.style.backgroundRepeat = 'no-repeat';
        el.style.backgroundColor = '#111';
        el.style.overflow = 'hidden';
        var ch = el.children;
        for (var i = 0; i < ch.length; i++) {
            try { ch[i].style.opacity = '0'; ch[i].style.pointerEvents = 'none'; } catch (e) { }
        }
        fit(el, blobUrl);
    }

    // 未查看状态：把按钮直接画成图
    function paintFlash(btn) {
        var got = fiberPick(btn);
        var src = got ? got.src : findImg(btn);
        if (!src) return false;
        takeBlob(src, function (url, full) {
            applyBg(btn, url, full);
            if (got) clearBurn(got.burnId);
        });
        return true;
    }

    // 已查看状态（刷新后显示「闪图已销毁」）：也能把图找回来
    function paintBurned(box) {
        var got = fiberPick(box);
        var src = got ? got.src : null;
        if (!src) return false;
        takeBlob(src, function (url, full) {
            applyBg(box, url, full);
            if (got) clearBurn(got.burnId);
        });
        return true;
    }

    function isFlash(btn) {
        var t = txt(btn);
        var a = btn.getAttribute('aria-label') || '';
        return t.indexOf('点击查看闪图') >= 0 || a.indexOf('查看闪图') >= 0;
    }

    function isBurned(el) {
        try { return txt(el) === '闪图已销毁' || txt(el).indexOf('闪图已销毁') >= 0; } catch (e) { return false; }
    }

    // ---------- 大图 ----------
    function showBig(u) {
        if (!u) return;
        var old = document.getElementById('zg-big');
        if (old && old.parentNode) old.parentNode.removeChild(old);

        var mask = document.createElement('div');
        mask.id = 'zg-big';
        mask.style.cssText = 'position:fixed;left:0;top:0;right:0;bottom:0;z-index:2147483646;' +
            'background:rgba(0,0,0,.95);display:flex;align-items:center;justify-content:center;' +
            'padding:10px;box-sizing:border-box;';

        var img = document.createElement('img');
        img.src = u;
        img.style.cssText = 'max-width:100%;max-height:100%;object-fit:contain;border-radius:6px;';

        var tip = document.createElement('div');
        tip.textContent = '点空白处关闭 · 长按图片可保存';
        tip.style.cssText = 'position:absolute;left:0;right:0;bottom:16px;text-align:center;' +
            'color:#9aa4b2;font:12px/1.6 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;';

        mask.appendChild(img);
        mask.appendChild(tip);
        mask.addEventListener('click', function (e) {
            if (e.target === mask && mask.parentNode) mask.parentNode.removeChild(mask);
        });
        document.body.appendChild(mask);
    }

    function openBySrc(src) {
        if (!src) return;
        takeBlob(src, function (url) { showBig(url); });
    }

    // ================= 云端自更新 =================
    // 清单与拾光解析分开：各脚本一个 version-*.js，避免互相覆盖
    var LOCAL_VER = '1.1.0';
    var UPD_BASES = [
        'https://tianxinshanbian.github.io/via-scripts',
        'https://cdn.jsdelivr.net/gh/tianxinshanbian/via-scripts@main'
    ];
    var UPD_FILE = 'version-zhaogeren.js';
    var UPD_MARK = '__VIA_UPD_ZHAOGEREN';
    var UPD_INSTALL = 'https://tianxinshanbian.github.io/via-scripts/zhaogeren-photo.user.js';
    var LS_UPD_AT = 'zg_ver_check_at';
    var CHECK_GAP = 12 * 60 * 60 * 1000;   // 12 小时内只查一次

    function isNewerVer(a, b) {
        var pa = String(a).split('.'), pb = String(b).split('.');
        var n = Math.max(pa.length, pb.length);
        for (var i = 0; i < n; i++) {
            var x = parseInt(pa[i] || 0, 10) || 0;
            var y = parseInt(pb[i] || 0, 10) || 0;
            if (x !== y) return x > y;
        }
        return false;
    }

    function fetchJson(url, ms, cb) {
        var done = 0;
        function fin(v) { if (done) return; done = 1; cb(v); }
        var tm = setTimeout(function () { fin(null); }, ms);
        try {
            fetch(url, { cache: 'no-store', credentials: 'omit' })
                .then(function (r) { return r.ok ? r.json() : null; })
                .then(function (o) { clearTimeout(tm); fin(o || null); })
                .catch(function () { clearTimeout(tm); fin(null); });
        } catch (e) { clearTimeout(tm); fin(null); }
    }

    function loadScriptMeta(url, ms, cb) {
        var done = 0;
        function fin(v) { if (done) return; done = 1; cb(v); }
        try { window[UPD_MARK] = null; } catch (e) { }
        var s = document.createElement('script');
        var tm = setTimeout(function () { fin(window[UPD_MARK] || null); }, ms);
        s.onload = function () { clearTimeout(tm); fin(window[UPD_MARK] || null); };
        s.onerror = function () { clearTimeout(tm); fin(null); };
        s.src = url;
        (document.head || document.documentElement).appendChild(s);
    }

    // 每个源先试 json（fetch），失败再试 .js（<script> 通道，不吃 CORS）
    function loadMeta(cb) {
        var i = 0;
        function next() {
            if (i >= UPD_BASES.length) { cb(null); return; }
            var base = UPD_BASES[i++];
            var jsonUrl = base + '/' + UPD_FILE.replace(/\.js$/i, '.json') + '?t=' + Date.now();
            fetchJson(jsonUrl, 3500, function (o) {
                if (o && o.version) { cb(o); return; }
                loadScriptMeta(base + '/' + UPD_FILE + '?t=' + Date.now(), 3500, function (o2) {
                    if (o2 && o2.version) cb(o2); else next();
                });
            });
        }
        next();
    }

    function showUpdateBar(meta) {
        if (document.getElementById('zg-upd')) return;
        var bar = document.createElement('div');
        bar.id = 'zg-upd';
        bar.style.cssText = 'position:fixed;left:12px;right:12px;bottom:16px;z-index:2147483645;' +
            'display:flex;align-items:center;gap:10px;padding:11px 14px;border-radius:12px;' +
            'background:rgba(28,32,38,.97);color:#f2f0ea;box-shadow:0 6px 22px rgba(0,0,0,.4);' +
            'font:13px/1.45 -apple-system,"Microsoft YaHei",sans-serif;';

        var t = document.createElement('div');
        t.style.cssText = 'flex:1;min-width:0;';
        t.innerHTML = '<b>照片直显有新版本 v' + meta.version + '</b>' +
            '<span style="color:#9aa3ad;margin-left:6px">当前 ' + LOCAL_VER + '</span>';

        var go = document.createElement('a');
        go.href = meta.url || UPD_INSTALL;
        go.textContent = '立即更新';
        go.style.cssText = 'flex:none;color:#ffd479;font-weight:600;text-decoration:none;' +
            'padding:7px 12px;border:1px solid rgba(255,212,121,.35);border-radius:8px;';

        var x = document.createElement('span');
        x.textContent = '×';
        x.style.cssText = 'flex:none;padding:7px 8px;color:#9aa3ad;font-size:16px;line-height:1;cursor:pointer;';
        x.onclick = function () { if (bar.parentNode) bar.parentNode.removeChild(bar); };

        bar.appendChild(t);
        bar.appendChild(go);
        bar.appendChild(x);
        document.body.appendChild(bar);
    }

    function checkVersion() {
        try {
            if (!document.body) return;
            var last = 0;
            try { last = parseInt(localStorage.getItem(LS_UPD_AT) || '0', 10) || 0; } catch (e) { }
            if (last && Date.now() - last < CHECK_GAP) return;
            loadMeta(function (m) {
                try { localStorage.setItem(LS_UPD_AT, String(Date.now())); } catch (e) { }
                if (!m || !m.version) return;
                if (!isNewerVer(m.version, LOCAL_VER)) return;
                showUpdateBar(m);
            });
        } catch (e) { }
    }

    // ---------- 主循环 ----------
    function paint() {
        try { harvest(); } catch (e) { }

        var miss = 0;
        var flashes = [].slice.call(document.querySelectorAll('button,[role="button"]')).filter(isFlash);
        for (var i = 0; i < flashes.length; i++) {
            var b = flashes[i];
            if (b.getAttribute('data-zg-img')) continue;
            if (paintFlash(b)) continue;
            miss++;
        }

        // 已销毁的占位块：找「闪图已销毁」这行字，往上取到卡片容器
        var spans = document.querySelectorAll('span');
        for (var j = 0; j < spans.length; j++) {
            var sp = spans[j];
            if (!isBurned(sp)) continue;
            var box = sp.parentElement;
            if (!box || box.getAttribute('data-zg-img')) continue;
            if (box.getAttribute('data-zg-tried') === '1') continue;
            if (!paintBurned(box)) box.setAttribute('data-zg-tried', '1');
        }

        if (miss > 0) pull();
    }

    // 点击接管：不交给站点（避免销毁、避免写已查看）
    document.addEventListener('click', function (e) {
        var t = e.target;

        var hit = (t && t.closest) ? t.closest('[data-zg-img]') : null;
        if (hit && hit.getAttribute && hit.getAttribute('data-zg-img')) {
            e.preventDefault();
            e.stopImmediatePropagation();
            var v = hit.getAttribute('data-zg-img');
            var s = hit.getAttribute('data-zg-src');
            if (s && s.indexOf('http') === 0 && s.indexOf('/media') >= 0) openBySrc(s);
            else showBig(v);
            return;
        }

        var fb = (t && t.closest) ? t.closest('button,[role="button"]') : null;
        if (fb && isFlash(fb)) {
            var got = null;
            try { got = fiberPick(fb) || null; } catch (err) { }
            var src = got ? got.src : findImg(fb);
            if (src) {
                e.preventDefault();
                e.stopImmediatePropagation();
                if (got) clearBurn(got.burnId);
                openBySrc(src);
                return;
            }
        }

        // 「刷新 / 重试」兜底：2.8s 内没有任何新图落地就整页重载
        if (fb) {
            var tx = txt(fb);
            if (tx.indexOf('刷新') >= 0 || tx.indexOf('重试') >= 0) {
                var n0 = hits.n;
                setTimeout(function () {
                    try { if (hits.n === n0) location.reload(); } catch (err) { }
                }, 2800);
            }
        }
    }, true);

    function boot() {
        try { paint(); } catch (e) { }
        setInterval(function () { try { paint(); } catch (e) { } }, 1200);
        setTimeout(function () { try { checkVersion(); } catch (e) { } }, 1500);

        if (window.MutationObserver) {
            var timer = 0;
            var mo = new MutationObserver(function () {
                if (timer) return;
                timer = setTimeout(function () {
                    timer = 0;
                    try { paint(); } catch (e) { }
                }, 320);
            });
            try { mo.observe(document.documentElement, { childList: true, subtree: true }); } catch (e) { }
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
    } else {
        boot();
    }
})();