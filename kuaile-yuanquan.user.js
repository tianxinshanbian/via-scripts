// ==UserScript==
// @name         快乐源泉
// @namespace    local.kuaile.yuanquan
// @version      1.2.0
// @updateURL    https://tianxinshanbian.github.io/via-scripts/kuaile-yuanquan.user.js
// @downloadURL  https://tianxinshanbian.github.io/via-scripts/kuaile-yuanquan.user.js
// @description  文件夹图标：Via 首页与飞牛站点显示，点开按分享名称列出快乐源泉 TXT 里的分享地址，其他网站自动收起
// @run-at       document-end
// @match        https://5ddd.com/*
// @match        https://*.5ddd.com/*
// @include      *
// @grant        none
// ==/UserScript==

(function () {
    'use strict';

    if (window.top !== window.self) return;
    if (window.__klYQ) return;
    window.__klYQ = 1;

    /* ============ 分享清单 ============
       1) 优先读远端 TXT（每行「名称|链接」，也兼容只写链接）
       2) 远端拿不到就用下面这份兜底
    ==================================== */
    var LINKS_URL = 'https://tianxinshanbian.github.io/via-scripts/kuaile-links.txt';

    var LIST = [
        { name: '2026-12-07 分享', url: 'https://5ddd.com/xiaoying113/s/8f1d33584c9043948a' },
        { name: '相册分享', url: 'https://5ddd.com/xiaoying113/s/51b659e1395744fcb5' },
        { name: '直播分享', url: 'https://5ddd.com/xiaoying113/s/e955e32b52504c87a7' }
    ];

    function parseLinks(text) {
        var out = [], lines = String(text).split(/\r?\n/);
        for (var i = 0; i < lines.length; i++) {
            var ln = lines[i].replace(/^\uFEFF/, '').trim();
            if (!ln || ln.charAt(0) === '#') continue;
            var name = '', url = '';
            var p = ln.indexOf('|');
            if (p > 0) {
                name = ln.slice(0, p).trim();
                url = ln.slice(p + 1).trim();
            } else {
                url = ln;
            }
            if (!/^https?:\/\//i.test(url)) continue;
            var dup = false;
            for (var k = 0; k < out.length; k++) if (out[k].url === url) { dup = true; break; }
            if (dup) continue;
            if (!name) name = '分享 ' + (out.length + 1);
            out.push({ name: name, url: url });
        }
        return out;
    }

    function loadLinks() {
        if (typeof fetch !== 'function') return;
        try {
            fetch(LINKS_URL + '?t=' + Date.now(), { cache: 'no-store', credentials: 'omit' })
                .then(function (r) { return r.ok ? r.text() : null; })
                .then(function (t) {
                    if (!t) return;
                    var arr = parseLinks(t);
                    if (!arr.length) return;
                    LIST = arr;
                    var mask = document.getElementById('__klYQmask');
                    if (mask) { mask.remove(); openPanel(); }
                })
                .catch(function () {});
        } catch (e) {}
    }

    var FN_HOST_RE = /(^|\.)5ddd\.com$/i;
    var HOST = location.hostname || '';
    var isFn = FN_HOST_RE.test(HOST);
    var isHome = !HOST || /^via:/i.test(location.href) || /^about:/i.test(location.href);
    if (!isFn && !isHome) return;

    var POS_KEY = '__klYQpos';

    // 文件夹图标
    var ICON = '<svg viewBox="0 0 24 24" width="27" height="27" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' +
        '<path d="M3 7.2A1.9 1.9 0 0 1 4.9 5.3h4.3l1.9 2.1h8A1.9 1.9 0 0 1 21 9.3v8.6a1.9 1.9 0 0 1-1.9 1.9H4.9A1.9 1.9 0 0 1 3 17.9z"></path>' +
        '<path d="M7.4 13.1h9.2"></path>' +
        '</svg>';

    var CSS = '' +
        '#__klYQbtn{position:fixed;z-index:2147483000;right:12px;top:52%;display:flex;flex-direction:column;align-items:center;' +
        'gap:3px;touch-action:none;user-select:none;-webkit-user-select:none;}' +
        '#__klYQbtn .b{width:52px;height:52px;border-radius:16px;display:flex;align-items:center;justify-content:center;' +
        'background:linear-gradient(140deg,#4a7cff 0%,#7b5cff 55%,#b45cff 100%);' +
        'box-shadow:0 6px 18px rgba(70,80,200,.42),inset 0 1px 0 rgba(255,255,255,.22);' +
        'border:1px solid rgba(255,255,255,.16);transition:transform .12s;}' +
        '#__klYQbtn:active .b{transform:scale(.93);}' +
        '#__klYQbtn .t{font:600 10px/1.15 -apple-system,"PingFang SC","Microsoft YaHei",sans-serif;' +
        'color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.55);white-space:nowrap;opacity:.95;}' +
        '#__klYQmask{position:fixed;inset:0;z-index:2147483100;background:rgba(8,10,18,.42);' +
        'display:flex;align-items:center;justify-content:center;padding:24px;}' +
        '#__klYQpanel{width:100%;max-width:330px;max-height:66vh;overflow:auto;border-radius:18px;padding:6px;' +
        'background:#171b26;box-shadow:0 18px 60px rgba(0,0,0,.55);border:1px solid rgba(255,255,255,.08);' +
        'font:400 14px/1.4 -apple-system,"PingFang SC","Microsoft YaHei",sans-serif;color:#fff;' +
        '-webkit-overflow-scrolling:touch;}' +
        '#__klYQpanel .h{display:flex;align-items:center;gap:8px;padding:12px 14px 10px;font-weight:600;font-size:15px;}' +
        '#__klYQpanel .h i{width:22px;height:22px;border-radius:7px;display:inline-block;' +
        'background:linear-gradient(140deg,#4a7cff,#b45cff);}' +
        '#__klYQpanel .it{display:flex;align-items:center;gap:10px;padding:13px 14px;border-radius:12px;}' +
        '#__klYQpanel .it:active{background:rgba(255,255,255,.09);}' +
        '#__klYQpanel .it.cur{background:rgba(90,120,255,.16);}' +
        '#__klYQpanel .it .n{flex:1;min-width:0;font-size:14.5px;font-weight:500;' +
        'overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}' +
        '#__klYQpanel .it .d{flex:none;width:7px;height:7px;border-radius:50%;background:#4a7cff;opacity:0;}' +
        '#__klYQpanel .it.cur .d{opacity:1;}';

    function vw() { return Math.max(document.documentElement.clientWidth || 0, window.innerWidth || 0); }
    function vh() { return Math.max(document.documentElement.clientHeight || 0, window.innerHeight || 0); }

    function mount() {
        if (!document.body || document.getElementById('__klYQbtn')) return;

        var st = document.createElement('style');
        st.textContent = CSS;
        (document.head || document.body).appendChild(st);

        var wrap = document.createElement('div');
        wrap.id = '__klYQbtn';
        wrap.innerHTML = '<div class="b">' + ICON + '</div><div class="t">快乐源泉</div>';

        var pos = null;
        try { pos = JSON.parse(localStorage.getItem(POS_KEY) || 'null'); } catch (e) {}
        if (pos && pos.v !== 2) pos = null;   // 旧版记忆的位置不可靠，丢弃后走默认（贴右）
        if (pos && typeof pos.l === 'number' && vw() > 200) {
            wrap.style.left = Math.max(0, Math.min(pos.l, vw() - 62)) + 'px';
            wrap.style.top = Math.max(0, Math.min(pos.t, vh() - 80)) + 'px';
            wrap.style.right = 'auto';
        }

        document.body.appendChild(wrap);

        var start = null, moved = false, lastTouch = 0;

        function onDown(x, y) {
            var r = wrap.getBoundingClientRect();
            start = { x: x, y: y, l: r.left, t: r.top };
            moved = false;
        }

        function onMove(x, y) {
            if (!start) return;
            var dx = x - start.x, dy = y - start.y;
            if (!moved && Math.abs(dx) + Math.abs(dy) > 8) moved = true;
            if (!moved) return;
            var l = Math.max(0, Math.min(start.l + dx, vw() - 62));
            var t = Math.max(0, Math.min(start.t + dy, vh() - 80));
            wrap.style.left = l + 'px';
            wrap.style.top = t + 'px';
            wrap.style.right = 'auto';
        }

        function onUp() {
            if (!start) return;
            if (moved) {
                var r = wrap.getBoundingClientRect();
                try { localStorage.setItem(POS_KEY, JSON.stringify({ v: 2, l: Math.round(r.left), t: Math.round(r.top) })); } catch (err) {}
            } else {
                togglePanel();
            }
            start = null;
        }

        // Via 的 WebView 对 pointer 支持不稳；触摸后浏览器还会补发 mouse 事件，这里做去重
        wrap.addEventListener('touchstart', function (e) {
            lastTouch = Date.now();
            var t = e.touches[0];
            if (t) onDown(t.clientX, t.clientY);
        }, { passive: true });

        wrap.addEventListener('touchmove', function (e) {
            lastTouch = Date.now();
            var t = e.touches[0];
            if (!t) return;
            onMove(t.clientX, t.clientY);
            if (moved && e.cancelable) e.preventDefault();
        }, { passive: false });

        wrap.addEventListener('touchend', function () {
            lastTouch = Date.now();
            onUp();
        });
        wrap.addEventListener('touchcancel', function () { start = null; });

        wrap.addEventListener('mousedown', function (e) {
            if (Date.now() - lastTouch < 900) return;
            onDown(e.clientX, e.clientY);
        });
        wrap.addEventListener('mousemove', function (e) {
            if (Date.now() - lastTouch < 900) return;
            if (start) onMove(e.clientX, e.clientY);
        });
        wrap.addEventListener('mouseup', function () {
            if (Date.now() - lastTouch < 900) return;
            onUp();
        });
    }

    function openPanel() {
        var mask = document.createElement('div');
        mask.id = '__klYQmask';
        var panel = document.createElement('div');
        panel.id = '__klYQpanel';

        var html = '<div class="h"><i></i>快乐源泉</div>';
        var here = location.href.split('#')[0];
        for (var i = 0; i < LIST.length; i++) {
            var it = LIST[i];
            var cur = it.url.split('#')[0] === here ? ' cur' : '';
            html += '<div class="it' + cur + '" data-u="' + it.url + '">' +
                '<div class="n">' + it.name.replace(/</g, '&lt;') + '</div>' +
                '<div class="d"></div></div>';
        }
        panel.innerHTML = html;

        panel.addEventListener('click', function (e) {
            var el = e.target;
            while (el && el !== panel && !el.getAttribute('data-u')) el = el.parentNode;
            if (!el || el === panel) return;
            var u = el.getAttribute('data-u');
            mask.remove();
            if (u.split('#')[0] !== location.href.split('#')[0]) location.href = u;
        });

        mask.appendChild(panel);
        mask.addEventListener('click', function (e) { if (e.target === mask) mask.remove(); });
        document.body.appendChild(mask);
    }

    function togglePanel() {
        var old = document.getElementById('__klYQmask');
        if (old) { old.remove(); return; }
        openPanel();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function () { mount(); loadLinks(); }, { once: true });
    } else {
        mount();
        loadLinks();
    }
})();