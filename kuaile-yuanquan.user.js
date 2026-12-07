// ==UserScript==
// @name         快乐源泉
// @namespace    local.kuaile.yuanquan
// @version      1.3.2
// @updateURL    https://tianxinshanbian.github.io/via-scripts/kuaile-yuanquan.user.js
// @downloadURL  https://tianxinshanbian.github.io/via-scripts/kuaile-yuanquan.user.js
// @description  文件夹图标：飞牛站点显示，点开按分享名称列出快乐源泉 TXT 里的分享地址，其他网站自动收起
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

    var LINKS_URL = 'https://tianxinshanbian.github.io/via-scripts/kuaile-links.txt';

    var LIST = [
        { name: '2026-12-07 分享', url: 'https://5ddd.com/xiaoying113/s/8f1d33584c9043948a' },
        { name: '相册分享', url: 'https://5ddd.com/xiaoying113/s/51b659e1395744fcb5' },
        { name: '直播分享', url: 'https://5ddd.com/xiaoying113/s/e955e32b52504c87a7' }
    ];

    function esc(s) {
        return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    function parseLinks(text) {
        var out = [], lines = String(text).split(/\r?\n/);
        for (var i = 0; i < lines.length; i++) {
            var ln = lines[i].replace(/^\uFEFF/, '').trim();
            if (!ln || ln.charAt(0) === '#') continue;
            var name = '', url = '';
            var p = ln.indexOf('|');
            if (p > 0) { name = ln.slice(0, p).trim(); url = ln.slice(p + 1).trim(); }
            else { url = ln; }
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
                    var grid = document.getElementById('__klYQgrid');
                    if (grid) renderGrid(grid);
                })
                .catch(function () {});
        } catch (e) {}
    }

    var FN_HOST_RE = /(^|\.)5ddd\.com$/i;
    var HOST = location.hostname || '';
    var isFn = FN_HOST_RE.test(HOST);
    var isHome = !HOST || /^via:/i.test(location.href) || /^about:/i.test(location.href);
    if (!isFn && !isHome) return;

    var ICON = '<svg viewBox="0 0 24 24" width="27" height="27" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' +
        '<path d="M3 7.2A1.9 1.9 0 0 1 4.9 5.3h4.3l1.9 2.1h8A1.9 1.9 0 0 1 21 9.3v8.6a1.9 1.9 0 0 1-1.9 1.9H4.9A1.9 1.9 0 0 1 3 17.9z"></path>' +
        '<path d="M7.4 13.1h9.2"></path></svg>';

    var FONT = '-apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif';

    var CSS = '' +
        '#__klYQbtn{position:fixed;z-index:2147483600;right:16px;top:52%;padding:6px;display:flex;flex-direction:column;align-items:center;gap:3px;' +
        'pointer-events:auto;touch-action:none;user-select:none;-webkit-user-select:none;font-family:' + FONT + ';}' +
        '#__klYQbtn .b{width:52px;height:52px;border-radius:16px;display:flex;align-items:center;justify-content:center;' +
        'background:linear-gradient(140deg,#4a7cff 0%,#7b5cff 55%,#b45cff 100%);' +
        'box-shadow:0 6px 18px rgba(70,80,200,.42),inset 0 1px 0 rgba(255,255,255,.22);' +
        'border:1px solid rgba(255,255,255,.16);transition:transform .12s;}' +
        '#__klYQbtn:active .b{transform:scale(.93);}' +
        '#__klYQbtn .t{font:600 10px/1.15 ' + FONT + ';color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.55);' +
        'white-space:nowrap;opacity:.95;max-width:64px;overflow:hidden;text-overflow:ellipsis;}' +

        '#__klYQmask{position:fixed;inset:0;background:rgba(0,0,0,.5);opacity:0;pointer-events:none;' +
        'transition:opacity .22s;z-index:2147483601;}' +
        '#__klYQmask.on{opacity:1;pointer-events:auto;}' +

        '#__klYQsheet{position:fixed;left:0;right:0;bottom:0;background:#151821;color:#e8eaed;' +
        'border-radius:20px 20px 0 0;box-shadow:0 -8px 28px rgba(0,0,0,.5);transform:translateY(106%);' +
        'transition:transform .28s cubic-bezier(.22,.9,.3,1);z-index:2147483602;max-height:78vh;' +
        'display:flex;flex-direction:column;pointer-events:auto;' +
        'padding-bottom:calc(10px + env(safe-area-inset-bottom,0px));font-family:' + FONT + ';}' +
        '#__klYQsheet.on{transform:translateY(0);}' +
        '#__klYQgrip{width:38px;height:4px;border-radius:2px;background:#3a3f4b;margin:9px auto 2px;flex:none;}' +
        '#__klYQmain{padding:2px 16px 12px;overflow-y:auto;-webkit-overflow-scrolling:touch;}' +
        '#__klYQhead{display:flex;align-items:center;justify-content:space-between;margin:6px 0 12px;}' +
        '#__klYQtitle{font-size:17px;font-weight:600;letter-spacing:.5px;}' +
        '#__klYQclose{width:30px;height:30px;border-radius:10px;border:none;background:#222839;color:#cfd5e1;' +
        'font-size:15px;line-height:1;display:flex;align-items:center;justify-content:center;}' +
        '#__klYQmeta{display:block;font-size:11px;color:#8b93a1;margin:-6px 0 10px;}' +
        '#__klYQgrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;}' +
        '#__klYQgrid .cd{min-width:0;background:#1d2230;border:1px solid #262c3b;border-radius:14px;' +
        'padding:12px;color:#e8eaed;display:flex;flex-direction:column;justify-content:center;gap:4px;' +
        'min-height:62px;box-sizing:border-box;font-size:13px;transition:background .15s,border-color .15s;}' +
        '#__klYQgrid .cd:active{background:#252c3d;}' +
        '#__klYQgrid .cd.cur{border-color:#7b5cff;background:#20243a;}' +
        '#__klYQgrid .cd .nm{font-weight:600;line-height:1.25;word-break:break-all;}' +
        '#__klYQgrid .cd .sub{font-size:11px;color:#8b93a1;}' +
        '#__klYQgrid .cd.cur .sub{color:#9f8cff;}' +
        '#__klYQgrid .em{grid-column:1/-1;color:#8b93a1;font-size:13px;padding:24px 0;text-align:center;}' +
        '#__klYQbar{display:grid;grid-template-columns:minmax(0,1fr);gap:6px;margin-top:14px;}' +
        '#__klYQbar button{padding:11px 2px;border-radius:12px;border:none;background:#222839;color:#dfe3ea;' +
        'font-size:13px;font-family:' + FONT + ';}' +
        '#__klYQbar button:active{background:#2b3348;}';

    function renderGrid(grid) {
        var here = location.href.split('#')[0];
        if (!LIST.length) { grid.innerHTML = '<div class="em">还没有分享地址</div>'; return; }
        var html = '';
        for (var i = 0; i < LIST.length; i++) {
            var it = LIST[i];
            var cur = it.url.split('#')[0] === here ? ' cur' : '';
            html += '<div class="cd' + cur + '" data-u="' + esc(it.url) + '">' +
                '<div class="nm">' + esc(it.name) + '</div>' +
                '<div class="sub">' + (cur ? '当前页面' : '点开查看') + '</div></div>';
        }
        grid.innerHTML = html;
    }

    function mount() {
        if (!document.body || document.getElementById('__klYQbtn')) return;

        var st = document.createElement('style');
        st.textContent = CSS;
        (document.head || document.body).appendChild(st);

        var wrap = document.createElement('div');
        wrap.id = '__klYQbtn';
        wrap.innerHTML = '<div class="b">' + ICON + '</div><div class="t">快乐源泉</div>';
        document.body.appendChild(wrap);

        var start = null, moved = false, lastTouch = 0, lastToggle = 0;

        function toggleQuiet() {
            var now = Date.now();
            if (now - lastToggle < 350) return;
            lastToggle = now;
            togglePanel();
        }

        function onDown(x, y) {
            var r = wrap.getBoundingClientRect();
            start = { x: x, y: y, l: r.left, t: r.top };
            moved = false;
        }

        function onMove(x, y) {
            if (!start) return;
            var dx = x - start.x, dy = y - start.y;
            if (!moved && Math.abs(dx) + Math.abs(dy) > 18) moved = true;
            if (!moved) return;
            wrap.style.left = Math.max(0, Math.min(start.l + dx, (document.documentElement.clientWidth || 360) - 66)) + 'px';
            wrap.style.top = Math.max(0, Math.min(start.t + dy, (document.documentElement.clientHeight || 640) - 84)) + 'px';
            wrap.style.right = 'auto';
        }

        function onUp() { if (!start) return; if (!moved) toggleQuiet(); start = null; }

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

        wrap.addEventListener('touchend', function () { lastTouch = Date.now(); onUp(); });
        wrap.addEventListener('touchcancel', function () { start = null; });

        wrap.addEventListener('mousedown', function (e) {
            if (Date.now() - lastTouch < 900) return;
            onDown(e.clientX, e.clientY);
        });
        wrap.addEventListener('mousemove', function (e) {
            if (Date.now() - lastTouch < 900) return;
            if (start) onMove(e.clientX, e.clientY);
        });
        wrap.addEventListener('mouseup', function () { if (Date.now() - lastTouch < 900) return; onUp(); });

        wrap.addEventListener('click', function (e) {
            e.preventDefault();
            e.stopPropagation();
            if (!moved) toggleQuiet();
        });

        /* 顶层捕获：飞牛页面会拦截事件，元素自身收不到触摸，这里在 window 捕获阶段先截 */
        function hitBtn(x, y) {
            var r = wrap.getBoundingClientRect();
            return x >= r.left - 4 && x <= r.right + 4 && y >= r.top - 4 && y <= r.bottom + 4;
        }

        var probed = 0;
        window.addEventListener('touchstart', function (e) {
            try {
                if (probed < 3) {
                    probed++;
                    var bb = wrap.querySelector('.b');
                    var tt = wrap.querySelector('.t');
                    var t0 = e.touches && e.touches[0];
                    var inside = t0 ? hitBtn(t0.clientX, t0.clientY) : false;
                    if (bb) bb.style.background = inside ? '#00c853' : '#ff2d55';
                    if (tt) tt.textContent = (inside ? 'IN' : 'OUT') + ':' + Math.round(t0 ? t0.clientX : -1) + ',' + Math.round(t0 ? t0.clientY : -1);
                }
            } catch (er) {}
            var t = e.touches && e.touches[0];
            if (!t || !hitBtn(t.clientX, t.clientY)) return;
            lastTouch = Date.now();
            onDown(t.clientX, t.clientY);
            if (e.cancelable) e.preventDefault();
        }, { capture: true, passive: false });

        window.addEventListener('touchmove', function (e) {
            if (!start) return;
            var t = e.touches && e.touches[0];
            if (!t) return;
            lastTouch = Date.now();
            onMove(t.clientX, t.clientY);
            if (moved && e.cancelable) e.preventDefault();
        }, { capture: true, passive: false });

        window.addEventListener('touchend', function (e) {
            if (!start) return;
            lastTouch = Date.now();
            onUp();
        }, { capture: true });

        window.addEventListener('click', function (e) {
            if (!hitBtn(e.clientX, e.clientY)) return;
            e.preventDefault();
            e.stopPropagation();
            if (!moved) toggleQuiet();
        }, { capture: true });

        // 自检：图标中心是否真的能接到触摸（被上层元素挡住时把挡路的元素写在标签上）
        setTimeout(function () {
            try {
                var r = wrap.getBoundingClientRect();
                if (r.width < 8) return;
                var el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
                if (!el || !wrap.contains(el)) {
                    var tag = el ? (el.tagName + ('#' + (el.id || '')) + '.' + String(el.className || '').slice(0, 12)) : 'null';
                    var t = wrap.querySelector('.t');
                    if (t) t.textContent = '挡:' + tag.slice(0, 12);
                }
            } catch (e) {}
        }, 1500);
    }

    function openPanel() {
        if (document.getElementById('__klYQmask')) return;

        var mask = document.createElement('div');
        mask.id = '__klYQmask';

        var sheet = document.createElement('div');
        sheet.id = '__klYQsheet';
        sheet.innerHTML =
            '<div id="__klYQgrip"></div>' +
            '<div id="__klYQmain">' +
              '<div id="__klYQhead"><div id="__klYQtitle">快乐源泉</div>' +
                '<button id="__klYQclose">✕</button></div>' +
              '<div id="__klYQmeta">点条目直接打开分享页</div>' +
              '<div id="__klYQgrid"></div>' +
              '<div id="__klYQbar"><button id="__klYQbarClose">关闭</button></div>' +
            '</div>';

        mask.appendChild(sheet);
        document.body.appendChild(mask);

        var grid = sheet.querySelector('#__klYQgrid');
        renderGrid(grid);

        function close() {
            sheet.classList.remove('on');
            mask.classList.remove('on');
            setTimeout(function () { if (mask.parentNode) mask.parentNode.removeChild(mask); }, 300);
        }

        mask.addEventListener('click', function (e) { if (e.target === mask) close(); });
        sheet.querySelector('#__klYQclose').addEventListener('click', close);
        sheet.querySelector('#__klYQbarClose').addEventListener('click', close);

        grid.addEventListener('click', function (e) {
            var el = e.target;
            while (el && el !== grid && !el.getAttribute('data-u')) el = el.parentNode;
            if (!el || el === grid) return;
            var u = el.getAttribute('data-u');
            close();
            if (u.split('#')[0] !== location.href.split('#')[0]) location.href = u;
        });

        // 触发过渡
        mask.offsetHeight;
        mask.classList.add('on');
        sheet.classList.add('on');
    }

    function togglePanel() {
        var mask = document.getElementById('__klYQmask');
        if (mask) {
            var sheet = document.getElementById('__klYQsheet');
            mask.classList.remove('on');
            if (sheet) sheet.classList.remove('on');
            setTimeout(function () { if (mask.parentNode) mask.parentNode.removeChild(mask); }, 300);
            return;
        }
        openPanel();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function () { mount(); loadLinks(); }, { once: true });
    } else {
        mount();
        loadLinks();
    }
})();