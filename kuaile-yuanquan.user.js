// ==UserScript==
// @name         快乐源泉
// @namespace    local.kuaile.yuanquan
// @version      1.4.0
// @updateURL    https://tianxinshanbian.github.io/via-scripts/kuaile-yuanquan.user.js
// @downloadURL  https://tianxinshanbian.github.io/via-scripts/kuaile-yuanquan.user.js
// @description  文件夹图标：飞牛站点显示，自动同步飞牛分享里的 TXT 清单（直播地址.txt），点条目直接打开分享页
// @run-at       document-end
// @match        https://5ddd.com/*
// @match        https://*.5ddd.com/*
// @include      *
// @grant        GM_xmlhttpRequest
// ==/UserScript==

(function () {
    'use strict';

    if (window.top !== window.self) return;
    if (window.__klYQ) return;
    window.__klYQ = 1;

    /* ============ 数据源：飞牛分享里的 TXT ============
       脚本直接读分享目录下的 .txt，把里面的分享地址列出来。
       名称取 TXT 文件名，条目依次编号。
    ================================================= */
    var TXT_SRC = [
        { url: 'https://5ddd.com/xiaoying113/s/f2768912fcbf4b32be', label: '直播地址' }
    ];

    var STATIC_URL = 'https://tianxinshanbian.github.io/via-scripts/kuaile-links.txt';

    var LIST = [
        { name: '2026-12-07 分享', url: 'https://5ddd.com/xiaoying113/s/8f1d33584c9043948a' },
        { name: '相册分享', url: 'https://5ddd.com/xiaoying113/s/51b659e1395744fcb5' },
        { name: '直播分享', url: 'https://5ddd.com/xiaoying113/s/e955e32b52504c87a7' }
    ];
    var SRC_INFO = '内置清单';

    /* ---------- md5（签名用） ---------- */
    function utf8Bytes(s) {
        var out = [], i, c;
        for (i = 0; i < s.length; i++) {
            c = s.charCodeAt(i);
            if (c < 0x80) out.push(c);
            else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
            else if (c < 0xd800 || c >= 0xe000) out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
            else {
                i++;
                c = 0x10000 + (((c & 0x3ff) << 10) | (s.charCodeAt(i) & 0x3ff));
                out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 0x3f), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
            }
        }
        return out;
    }

    var MD5_T = [];
    (function () { for (var i = 0; i < 64; i++) MD5_T[i] = (Math.abs(Math.sin(i + 1)) * 4294967296) | 0; })();

    function md5(str) {
        var b = utf8Bytes(String(str)), len = b.length;
        var words = [], i;
        for (i = 0; i < len; i++) words[i >> 2] = (words[i >> 2] || 0) | (b[i] << ((i % 4) * 8));
        words[i >> 2] = (words[i >> 2] || 0) | (0x80 << ((i % 4) * 8));
        var nblk = ((len + 8) >> 6) + 1;
        while (words.length < nblk * 16) words.push(0);
        words[nblk * 16 - 2] = len * 8;

        var a0 = 1732584193, b0 = -271733879, c0 = -1732584194, d0 = 271733878;
        function rotl(x, n) { return (x << n) | (x >>> (32 - n)); }
        function add() {
            var s = 0, j;
            for (j = 0; j < arguments.length; j++) s = (s + arguments[j]) | 0;
            return s;
        }
        var S = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21];
        var g;
        for (i = 0; i < nblk; i++) {
            var olda = a0, oldb = b0, oldc = c0, oldd = d0;
            for (g = 0; g < 64; g++) {
                var f, kk, sh;
                if (g < 16) { f = (b0 & c0) | (~b0 & d0); kk = g; }
                else if (g < 32) { f = (b0 & d0) | (c0 & ~d0); kk = (5 * g + 1) % 16; }
                else if (g < 48) { f = b0 ^ c0 ^ d0; kk = (3 * g + 5) % 16; }
                else { f = c0 ^ (b0 | ~d0); kk = (7 * g) % 16; }
                sh = S[(g >> 4) * 4 + (g % 4)];
                var tmp = d0;
                d0 = c0;
                c0 = b0;
                b0 = add(b0, rotl(add(a0, f, MD5_T[g], words[i * 16 + kk] || 0), sh));
                a0 = tmp;
            }
            a0 = add(a0, olda); b0 = add(b0, oldb); c0 = add(c0, oldc); d0 = add(d0, oldd);
        }
        function hex(n) {
            var s = '', j, t;
            for (j = 0; j < 4; j++) {
                t = (n >>> (j * 8)) & 0xff;
                s += (t < 16 ? '0' : '') + t.toString(16);
            }
            return s;
        }
        return hex(a0) + hex(b0) + hex(c0) + hex(d0);
    }

    var SIGN_PREFIX = 'NDzZTVxnRKP8Z0jXg1VAMonaG8akvh';
    var SIGN_KEY = '814&d6470861a4cfbbb4fe2fd3f$6581f6';

    function authx(path, body) {
        var ts = Date.now();
        var nonce = String(ts % 900000 + 100000);
        var sign = md5([SIGN_PREFIX, path, nonce, String(ts), md5(body), SIGN_KEY].join('_'));
        return 'nonce=' + nonce + '&timestamp=' + ts + '&sign=' + sign;
    }

    /* ---------- 请求封装：优先 GM_xmlhttpRequest（不受跨域限制） ---------- */
    function http(method, url, headers, data) {
        return new Promise(function (resolve, reject) {
            if (typeof GM_xmlhttpRequest === 'function') {
                try {
                    GM_xmlhttpRequest({
                        method: method,
                        url: url,
                        headers: headers || {},
                        data: data,
                        timeout: 15000,
                        onload: function (r) { resolve({ status: r.status, text: r.responseText || '' }); },
                        onerror: function () { reject(new Error('network')); },
                        ontimeout: function () { reject(new Error('timeout')); }
                    });
                    return;
                } catch (e) {}
            }
            var opt = { method: method, headers: headers || {}, credentials: 'omit' };
            if (data) opt.body = data;
            fetch(url, opt).then(function (r) {
                return r.text().then(function (t) { resolve({ status: r.status, text: t }); });
            }).catch(reject);
        });
    }

    function parseShare(url) {
        var m = String(url).match(/\/s\/([0-9A-Za-z]+)/);
        var sid = m ? m[1] : '';
        var fnId = '';
        var sub = String(url).match(/^https?:\/\/([^\/]+)\.5ddd\.com\//i);
        if (sub) fnId = sub[1];
        else {
            var p = String(url).match(/^https?:\/\/[^\/]+\/([^\/]+)\/s\//i);
            if (p) fnId = p[1];
        }
        return { sid: sid, origin: fnId ? ('https://' + fnId + '.5ddd.com') : '' };
    }

    function parseLinks(text, label) {
        var out = [], lines = String(text).split(/\r?\n/), i;
        for (i = 0; i < lines.length; i++) {
            var ln = lines[i].replace(/^\uFEFF/, '').trim();
            if (!ln || ln.charAt(0) === '#') continue;
            var name = '', url = '';
            var p = ln.indexOf('|');
            if (p > 0) { name = ln.slice(0, p).trim(); url = ln.slice(p + 1).trim(); }
            else { url = ln; }
            if (!/^https?:\/\//i.test(url)) continue;
            var dup = false, k;
            for (k = 0; k < out.length; k++) if (out[k].url === url) { dup = true; break; }
            if (dup) continue;
            if (!name) name = (label || '分享') + ' ' + (out.length + 1);
            out.push({ name: name, url: url });
        }
        return out;
    }

    /* ---------- 读一份 TXT 分享 ---------- */
    function readTxtShare(src) {
        var info = parseShare(src.url);
        if (!info.sid || !info.origin) return Promise.reject(new Error('bad url'));
        var token = '';
        var p1 = '/s/' + info.sid + '/api/v1/share/pwd';
        var b1 = JSON.stringify({ shareId: info.sid, passwd: null });

        return http('POST', info.origin + p1, {
            'Content-Type': 'application/json',
            'auth': '0000000000000000',
            'authx': authx(p1, b1),
            'Accept': 'application/json'
        }, b1).then(function (r) {
            var j = JSON.parse(r.text);
            if (!j || j.code !== 0 || !j.data || !j.data.token) throw new Error('pwd ' + (j && j.code));
            token = j.data.token;

            var p2 = '/s/' + info.sid + '/api/v1/share/list';
            var b2 = JSON.stringify({ shareId: info.sid, path: '', fileId: 0 });
            return http('POST', info.origin + p2, {
                'Content-Type': 'application/json',
                'auth': token,
                'authx': authx(p2, b2),
                'Accept': 'application/json'
            }, b2);
        }).then(function (r) {
            var j = JSON.parse(r.text);
            var files = (j && j.data && j.data.files) || [];
            var txts = files.filter(function (f) { return !f.isDir && /\.txt$/i.test(f.file || ''); });
            if (!txts.length) throw new Error('no txt');

            var acc = [];
            return txts.reduce(function (chain, f) {
                return chain.then(function () {
                    var p3 = '/s/' + info.sid + '/api/v1/share/download';
                    var b3 = JSON.stringify({
                        files: [{ path: '/' + f.file, fileId: f.fileId, name: f.file }],
                        shareId: info.sid,
                        downloadFilename: 'kuaile.zip'
                    });
                    return http('POST', info.origin + p3, {
                        'Content-Type': 'application/json',
                        'auth': token,
                        'authx': authx(p3, b3),
                        'Accept': 'application/json'
                    }, b3).then(function (r2) {
                        var j2 = JSON.parse(r2.text);
                        if (!j2 || j2.code !== 0 || !j2.data || !j2.data.path) return;
                        return http('GET', info.origin + j2.data.path, {
                            'auth': token,
                            'Cookie': info.sid + '=' + token
                        }).then(function (r3) {
                            acc.push({ file: f.file, text: r3.text });
                        });
                    });
                });
            }, Promise.resolve()).then(function () {
                if (!acc.length) throw new Error('empty');
                return acc;
            });
        });
    }

    var txtLoading = false, txtCheckedAt = 0;

    function syncTxt(force) {
        if (txtLoading) return;
        if (!force && Date.now() - txtCheckedAt < 60000) return;
        txtLoading = true;
        txtCheckedAt = Date.now();

        var all = [];
        TXT_SRC.reduce(function (chain, src) {
            return chain.then(function () {
                return readTxtShare(src).then(function (arr) {
                    var i;
                    for (i = 0; i < arr.length; i++) {
                        var label = src.label || String(arr[i].file).replace(/\.txt$/i, '');
                        var got = parseLinks(arr[i].text, label);
                        all = all.concat(got);
                    }
                }).catch(function () {});
            });
        }, Promise.resolve()).then(function () {
            txtLoading = false;
            if (!all.length) { refreshPanel(); return; }
            var seen = {}, uniq = [], i;
            for (i = 0; i < all.length; i++) {
                if (seen[all[i].url]) continue;
                seen[all[i].url] = 1;
                uniq.push(all[i]);
            }
            LIST = uniq;
            SRC_INFO = 'TXT 同步 ' + uniq.length + ' 条';
            refreshPanel();
        });
    }

    function refreshPanel() {
        var grid = document.getElementById('__klYQgrid');
        if (grid) renderGrid(grid);
        var meta = document.getElementById('__klYQmeta');
        if (meta) meta.textContent = SRC_INFO;
    }

    /* ---------- 显示条件 ---------- */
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

    function esc(s) {
        return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    function renderGrid(grid) {
        var here = location.href.split('#')[0];
        if (!LIST.length) { grid.innerHTML = '<div class="em">还没有分享地址</div>'; return; }
        var html = '', i;
        for (i = 0; i < LIST.length; i++) {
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

        function hitBtn(x, y) {
            var r = wrap.getBoundingClientRect();
            return x >= r.left - 4 && x <= r.right + 4 && y >= r.top - 4 && y <= r.bottom + 4;
        }

        /* 飞牛页面在捕获阶段拦截事件，必须在 window 捕获阶段接管 */
        window.addEventListener('touchstart', function (e) {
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

        window.addEventListener('touchend', function () {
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
              '<div id="__klYQmeta"></div>' +
              '<div id="__klYQgrid"></div>' +
              '<div id="__klYQbar"><button id="__klYQbarClose">关闭</button></div>' +
            '</div>';

        mask.appendChild(sheet);
        document.body.appendChild(mask);

        var grid = sheet.querySelector('#__klYQgrid');
        var meta = sheet.querySelector('#__klYQmeta');
        meta.textContent = SRC_INFO;
        renderGrid(grid);
        syncTxt(true);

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
        document.addEventListener('DOMContentLoaded', function () { mount(); syncTxt(false); }, { once: true });
    } else {
        mount();
        syncTxt(false);
    }
})();