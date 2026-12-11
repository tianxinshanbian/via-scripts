// ==UserScript==
// @name         快乐源泉
// @namespace    local.kuaile.yuanquan
// @version      3.9.8
// @updateURL    https://tianxinshanbian.github.io/via-scripts/kuaile-yuanquan.user.js
// @downloadURL  https://tianxinshanbian.github.io/via-scripts/kuaile-yuanquan.user.js
// @description  飞牛分享聚合：自动识别 TXT 清单里的分享链接、缩略图墙（不显示文件名）、大图/视频查看器、批量下载
// @run-at       document-end
// @match        https://5ddd.com/*
// @match        https://*.5ddd.com/*
// @include      *
// @grant        GM_xmlhttpRequest
// @grant        GM_openInTab
// @include      https://5ddd.com/*
// @include      https://*.5ddd.com/*
// @connect      *
// ==/UserScript==

/*
  快乐源泉 v2 —— 把 App 版的能力搬进 Via：
  1. 自动识别：读内置飞牛分享里的 .txt，抽出分享链接（带密码时按就近规则配对）
  2. 缩略图墙：走 /s/thumb/{sid} 接口，格子只给图和大小，不显示文件名
  3. 查看器：全屏看图、上下滑翻页；视频点击播放
  4. 批量下载：勾选后逐个交给下载器
  5. 在线更新：读 version-kuaile.js / .json，发现新版弹提示条
  密码只在当次解析和查看时输入，不落盘。
*/
(function () {
    'use strict';

    // 顶层页面正常挂载；iframe 里只有带着 kqplay/kqdl 参数时才进来接管播放
    var KQ_EMBED = false;
    try {
        KQ_EMBED = /[?&]kq(play|dl|view)=1/.test(String(location.search || ''));
    } catch (e) { KQ_EMBED = false; }
    if (window.top !== window.self && !KQ_EMBED) return;
    if (window.__KL_YQ2) return;
    window.__KL_YQ2 = 1;

    var VERSION = '3.9.8'

    /* ============================================================
       一、存储
    ============================================================ */
    var K_SRC = 'kl_src_url';
    var K_MANUAL = 'kl_manual_shares';
    var K_POS = 'kl_ball_pos';
    var K_SHOWNAME = 'kl_show_name';
    var K_HD = 'kl_thumb_hd';
    var K_DM = 'kl_dm|';
    var K_DM_ON = 'kl_dm_on';
    var K_GUIDE = 'kl_guide_v35';
    var K_DM_API = 'kl_dm_api';
    var K_DM_TOK = 'kl_dm_tok';
    var K_DM_DEV = 'kl_dm_dev';
var K_DM_EP = 'kl_dm_ep';
var K_DM_EP_T = 'kl_dm_ep_t';
    var K_LOOP = 'kl_loop';
    var K_LOOSE = 'kl_include_loose';

    var DEFAULT_SRC = 'https://5ddd.com/xiaoying113/s/f2768912fcbf4b32be';

    function lsGet(k, d) {
        try { var v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; }
    }
    function lsSet(k, v) {
        try { localStorage.setItem(k, v); } catch (e) { }
    }

    function srcList() {
        var out = [];
        var s = (lsGet(K_SRC, DEFAULT_SRC) || '').trim();
        if (s) out.push({ url: s, label: '\u6E05\u5355' });
        return out;
    }

    /** 手动添加的分享：直接就是入口，不去当清单源递归解析 */
    function manualEntries() {
        var out = [], arr = [];
        try { arr = JSON.parse(lsGet(K_MANUAL, '[]')) || []; } catch (e) { arr = []; }
        for (var i = 0; i < arr.length; i++) {
            var u = String((arr[i] && arr[i].url) || '').trim();
            if (!/\/s\/[0-9A-Za-z]{8,}/.test(u)) continue;
            out.push({ url: u, pwd: '', label: (arr[i] && arr[i].name) || ('\u5206\u4EAB ' + (out.length + 1)) });
        }
        return out;
    }

    /* ============================================================
       二、基础工具
    ============================================================ */
    function esc(s) {
        return String(s == null ? '' : s)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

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

    function sha256Hex(str) {
        var sub = crypto && crypto.subtle;
        if (!sub) return Promise.resolve('');
        var buf = new TextEncoder().encode(str);
        return crypto.subtle.digest('SHA-256', buf).then(function (d) {
            var b = new Uint8Array(d), out = '', i;
            for (i = 0; i < b.length; i++) out += ('0' + b[i].toString(16)).slice(-2);
            return out;
        }).catch(function () { return ''; });
    }

    function bytesOf(n) {
        if (!n || n <= 0) return '';
        if (n < 1024) return n + 'B';
        if (n < 1024 * 1024) return (n / 1024).toFixed(0) + 'K';
        if (n < 1024 * 1024 * 1024) return (n / 1048576).toFixed(1) + 'M';
        return (n / 1073741824).toFixed(2) + 'G';
    }

    function extOf(name) {
        var m = String(name || '').toLowerCase().match(/\.([a-z0-9]+)$/);
        return m ? m[1] : '';
    }

    var IMG_EXT = { jpg: 1, jpeg: 1, png: 1, gif: 1, webp: 1, bmp: 1, heic: 1, heif: 1, avif: 1 };
    var VID_EXT = { mp4: 1, mov: 1, mkv: 1, avi: 1, webm: 1, m4v: 1, '3gp': 1, ts: 1 };
    function isImg(e) { return !e.isDir && !!IMG_EXT[extOf(e.name)]; }
    function isVid(e) { return !e.isDir && !!VID_EXT[extOf(e.name)]; }

    /* ============================================================
       三、网络：GM 通道（绕 CORS）+ 二进制兜底
    ============================================================ */
    function hasGM() { return typeof GM_xmlhttpRequest === 'function'; }

    function gm(method, url, headers, data, timeout) {
        return new Promise(function (resolve, reject) {
            if (!hasGM()) {
                sameJson(method, url, headers, data, timeout).then(function (r) {
                    resolve(r);
                }, function () {
                    var err = new Error('no_gm');
                    err.needSameOrigin = true;
                    reject(err);
                });
                return;
            }
            var done = false;
            function fin(ok, v) { if (done) return; done = true; ok ? resolve(v) : reject(v); }
            try {
                GM_xmlhttpRequest({
                    method: method || 'GET',
                    url: url,
                    headers: headers || {},
                    data: data,
                    timeout: timeout || 20000,
                    onload: function (r) { fin(true, { status: r.status, text: r.responseText || '' }); },
                    onerror: function () { fin(false, new Error('network')); },
                    ontimeout: function () { fin(false, new Error('timeout')); }
                });
            } catch (e) { fin(false, e); }
        });
    }

    /** 拿二进制：先试 blob，再试 arraybuffer，都不行返回 null */
    function gmBin(url, headers) {
        return new Promise(function (resolve) {
            if (!hasGM()) { resolve(null); return; }
            var tried = 0, done = false;
            function fin(v) { if (done) return; done = true; resolve(v || null); }

            function go(type) {
                tried++;
                var settled = false;
                var tm = setTimeout(function () { if (!settled) { settled = true; go2(); } }, 25000);
                function done1(v) { if (settled) return; settled = true; clearTimeout(tm); if (v) fin(v); else go2(); }
                try {
                    GM_xmlhttpRequest({
                        method: 'GET',
                        url: url,
                        headers: headers || {},
                        timeout: 25000,
                        responseType: type,
                        onload: function (r) {
                            var b = r.response;
                            if (!b) { done1(null); return; }
                            if (type === 'blob') {
                                if (b.size > 0) done1(b); else done1(null);
                            } else {
                                if (b.byteLength > 0) done1(new Blob([b])); else done1(null);
                            }
                        },
                        onerror: function () { done1(null); },
                        ontimeout: function () { done1(null); }
                    });
                } catch (e) { done1(null); }
            }
            function go2() {
                if (tried === 0) { go('blob'); return; }
                if (tried === 1) { go('arraybuffer'); return; }
                fin(null);
            }
            go2();
        });
    }

    /** fetch 兜底：同源时不受 CORS 限制，比 GM 更稳 */
    function fetchBin(url) {
        if (typeof fetch !== 'function') return Promise.resolve(null);
        return fetch(url, { credentials: 'include', cache: 'no-store' })
            .then(function (r) { return r.ok ? r.blob() : null; })
            .then(function (b) { return (b && b.size) ? b : null; })
            .catch(function () { return null; });
    }

    /* ---------- 同源判定 ---------- */
    /** 当前页面是不是就跑在这台飞牛上（分享页里就是同源，Cookie 自动带） */
    function isSameOrigin(origin) {
        try {
            var u = new URL(origin);
            return u.protocol === location.protocol && u.host === location.host;
        } catch (e) { return false; }
    }

    /** 同源请求：不经过 GM，直接 fetch，自动带 Cookie */
    function sameJson(method, url, headers, body, timeout) {
        if (typeof fetch !== 'function') return Promise.reject(new Error('no_fetch'));
        var ctrl = ('AbortController' in window) ? new AbortController() : null;
        var tm = null;
        if (ctrl) tm = setTimeout(function () { try { ctrl.abort(); } catch (e) { } }, timeout || 20000);
        var opt = {
            method: method || 'GET',
            headers: headers || {},
            credentials: 'include',
            cache: 'no-store'
        };
        if (body !== undefined && body !== null) opt.body = body;
        if (ctrl) opt.signal = ctrl.signal;
        return fetch(url, opt).then(function (r) {
            if (tm) clearTimeout(tm);
            return r.text().then(function (t) { return { status: r.status, text: t }; });
        }).catch(function (e) {
            if (tm) clearTimeout(tm);
            throw e;
        });
    }

    /** 同源直接下载（a[download] 在同源下才真的生效） */
    function aDownload(url, name) {
        try {
            var a = document.createElement('a');
            a.href = url;
            a.download = name || 'download';
            a.rel = 'noopener';
            a.style.display = 'none';
            document.body.appendChild(a);
            a.click();
            setTimeout(function () { if (a.parentNode) a.parentNode.removeChild(a); }, 1500);
            return true;
        } catch (e) { return false; }
    }

    /**
     * 跨站播放：下载地址只认 Cookie，外层页面发不出去。
     * 做法是在飞牛域名下开一个同源 iframe，让播放发生在它自己的域里。
     */
    function playUrlOf(s, entry) {
        return s.origin + '/s/' + s.sid +
            '?kqplay=1' +
            '&kqp=' + encodeURIComponent(entry.path || '') +
            '&kqf=' + encodeURIComponent(entry.fileId || 0) +
            '&kqn=' + encodeURIComponent(entry.name || '');
    }

    function dlUrlOf(s, e) {
        return s.origin + '/s/' + s.sid +
            '?kqdl=1' +
            '&kqp=' + encodeURIComponent(e.path || '') +
            '&kqf=' + encodeURIComponent(e.fileId || 0) +
            '&kqn=' + encodeURIComponent(e.name || '');
    }

    function openFramePlayer(it) {
        var s = it.s;
        var url = playUrlOf(s, it.e);
        var old = document.getElementById('__kqFrame');
        if (old && old.parentNode) old.parentNode.removeChild(old);

        var box = document.createElement('div');
        box.id = '__kqFrame';
        box.style.cssText = 'position:fixed;inset:0;z-index:2147483646;background:#000;';

        var fr = document.createElement('iframe');
        fr.src = url;
        fr.setAttribute('allow', 'autoplay; fullscreen; encrypted-media');
        fr.setAttribute('referrerpolicy', 'no-referrer');
        fr.style.cssText = 'width:100%;height:100%;border:0;display:block;background:#000;';
        box.appendChild(fr);

        var bar = document.createElement('div');
        bar.style.cssText = 'position:absolute;right:8px;top:8px;z-index:5;display:flex;gap:8px;';
        var mk = function (txt, fn) {
            var b = document.createElement('button');
            b.textContent = txt;
            b.style.cssText = 'padding:7px 13px;border-radius:15px;border:none;' +
                'background:rgba(0,0,0,.55);color:#fff;font-size:12.5px;';
            b.onclick = fn;
            return b;
        };
        bar.appendChild(mk('新标签', function () { openUrl(url); }));
        bar.appendChild(mk('关闭', function () {
            if (box.parentNode) box.parentNode.removeChild(box);
            window.removeEventListener('message', onMsg);
        }));
        box.appendChild(bar);
        document.body.appendChild(box);

        function onMsg(e) {
            if (!e.data || e.data.kq !== 'playfail') return;
            showToast('这个视频在弹窗里播不了，点「新标签」再试');
            window.removeEventListener('message', onMsg);
        }
        window.addEventListener('message', onMsg);
        try { closeViewer(); } catch (e) { }
    }

    /* ---------- 取字节（带状态码校验与诊断） ---------- */
    var KQ_DIAG = { log: [] };
    function dlog(s) {
        KQ_DIAG.log.push(s);
        if (KQ_DIAG.log.length > 60) KQ_DIAG.log.shift();
    }

    /** 判断开头是不是合法的媒体文件（mp4/mov/mkv/jpg/png/webp） */
    function looksLikeMedia(bytes) {
        if (!bytes || bytes.length < 12) return false;
        var h = '';
        for (var i = 0; i < Math.min(bytes.length, 16); i++) h += String.fromCharCode(bytes[i]);
        if (h.indexOf('ftyp') >= 0) return true;
        if (bytes[0] === 0x1A && bytes[1] === 0x45 && bytes[2] === 0xDF && bytes[3] === 0xA3) return true;
        if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4E && bytes[3] === 0x47) return true;
        if (bytes[0] === 0xFF && bytes[1] === 0xD8) return true;
        if (h.indexOf('GIF8') === 0) return true;
        if (h.indexOf('RIFF') === 0) return true;
        return false;
    }

    function hexHead(bytes, n) {
        var out = '';
        for (var i = 0; i < Math.min(bytes.length, n || 16); i++) {
            var v = bytes[i].toString(16);
            out += (v.length < 2 ? '0' + v : v) + ' ';
        }
        return out.trim();
    }

    /** GM 取字节：依次试 arraybuffer / blob / 纯文本，只认 200 与 206 */
    function gmBytes(url, headers, timeout) {
        return new Promise(function (resolve) {
            if (!hasGM()) { resolve({ ok: false, why: '没有 GM 通道' }); return; }
            var done = false;
            function fin(v) { if (!done) { done = true; resolve(v); } }
            var types = ['arraybuffer', 'blob', null];
            var idx = 0;
            var lastStatus = 0;

            function attempt() {
                if (idx >= types.length) {
                    fin({ ok: false, why: 'HTTP ' + lastStatus, status: lastStatus });
                    return;
                }
                var t = types[idx++];
                var st = false;
                var tm = setTimeout(function () {
                    if (st) return;
                    st = true;
                    dlog('超时 ' + t);
                    attempt();
                }, timeout || 15000);

                var opt = {
                    method: 'GET',
                    url: url,
                    headers: headers || {},
                    timeout: timeout || 15000,
                    onload: function (r) {
                        if (st) return;
                        st = true;
                        clearTimeout(tm);
                        var status = r.status;
                        lastStatus = status;
                        dlog('返回 ' + t + ' status=' + status);
                        if (status !== 200 && status !== 206) { attempt(); return; }
                        var resp = r.response;
                        var blob = null;
                        if (resp && typeof resp.size === 'number' && resp.size > 0) blob = resp;
                        else if (resp && typeof resp.byteLength === 'number' && resp.byteLength > 0) blob = new Blob([resp]);
                        if (!blob && typeof r.responseText === 'string' && r.responseText.length) {
                            var str = r.responseText, arr = new Uint8Array(str.length);
                            for (var i = 0; i < str.length; i++) arr[i] = str.charCodeAt(i) & 0xFF;
                            blob = new Blob([arr]);
                        }
                        if (!blob || !blob.size) { attempt(); return; }
                        fin({ ok: true, blob: blob, status: status, via: String(t) });
                    },
                    onerror: function () {
                        if (st) return;
                        st = true;
                        clearTimeout(tm);
                        dlog('错误 ' + t);
                        attempt();
                    },
                    ontimeout: function () {
                        if (st) return;
                        st = true;
                        clearTimeout(tm);
                        dlog('onTimeout ' + t);
                        attempt();
                    }
                };
                if (t) opt.responseType = t;
                try { GM_xmlhttpRequest(opt); }
                catch (e) {
                    if (!st) { st = true; clearTimeout(tm); dlog('异常 ' + e.message); attempt(); }
                }
            }
            attempt();
        });
    }

    /** 取文件字节：同源直接 fetch；跨域才需要 GM 带 Cookie */
    function fetchFileBytes(url, sess) {
        if (sess && isSameOrigin(sess.origin)) {
            if (typeof fetch !== 'function') return Promise.resolve({ ok: false, why: 'no_fetch' });
            return fetch(url, { credentials: 'include', cache: 'no-store' }).then(function (r) {
                if (!r.ok) return { ok: false, why: 'HTTP ' + r.status, status: r.status };
                return r.blob().then(function (b) {
                    if (b && b.size) return { ok: true, blob: b, status: r.status, via: 'same' };
                    return { ok: false, why: '空响应' };
                });
            }).catch(function () { return { ok: false, why: '网络错误' }; });
        }
        var headers = { 'Cookie': sess.sid + '=' + sess.token, 'user-agent': UA };
        return gmBytes(url, headers, 20000).then(function (r) {
            if (r.ok && r.blob && r.blob.size) return r;
            return fetchBin(url).then(function (b) {
                if (b && b.size) return { ok: true, blob: b, status: 200, via: 'fetch' };
                return r;
            });
        });
    }

    /** 取二进制：GM 优先，失败再 fetch */
    function binGet(url, headers) {
        return gmBin(url, headers).then(function (b) {
            if (b && b.size) return b;
            return fetchBin(url);
        });
    }

    var VC = { urls: {}, order: [], limit: 3 };
    var VC_MAX = 80 * 1024 * 1024;
    function vcPush(k, u) {
        if (VC.urls[k]) { try { URL.revokeObjectURL(u); } catch (e) { } return; }
        VC.urls[k] = u;
        VC.order.push(k);
        while (VC.order.length > VC.limit) {
            var ok = VC.order.shift();
            if (ok === k) continue;
            try { URL.revokeObjectURL(VC.urls[ok]); } catch (e) { }
            delete VC.urls[ok];
        }
    }
    function blobToDataUrl(blob) {
        return new Promise(function (res) {
            try {
                var r = new FileReader();
                r.onload = function () { res(String(r.result || '')); };
                r.onerror = function () { res(''); };
                r.readAsDataURL(blob);
            } catch (e) { res(''); }
        });
    }
    function snapVideo(v) {
        try {
            if (!v || !v.videoWidth || v.readyState < 2) return '';
            var w = 320, h = Math.max(1, Math.round(320 * v.videoHeight / v.videoWidth));
            var c = document.createElement('canvas');
            c.width = w; c.height = h;
            c.getContext('2d').drawImage(v, 0, 0, w, h);
            return c.toDataURL('image/jpeg', 0.55);
        } catch (e) { return ''; }
    }

    function blobToBytes(blob) {
        return new Promise(function (resolve) {
            if (!blob) { resolve(null); return; }
            var settled = false;
            function fin(v) { if (settled) return; settled = true; resolve(v); }
            function viaReader() {
                try {
                    var r = new FileReader();
                    r.onload = function () { fin(new Uint8Array(r.result)); };
                    r.onerror = function () { fin(null); };
                    r.readAsArrayBuffer(blob);
                } catch (e) { fin(null); }
            }
            if (blob.arrayBuffer) {
                blob.arrayBuffer().then(function (ab) { fin(new Uint8Array(ab)); })
                    .catch(viaReader);
            } else {
                viaReader();
            }
        });
    }

    /* ============================================================
       四、飞牛分享协议
    ============================================================ */
    var SIGN_PREFIX = 'NDzZTVxnRKP8Z0jXg1VAMonaG8akvh';
    var SIGN_KEY = '814&d6470861a4cfbbb4fe2fd3f$6581f6';
    var CONNECT_KEY = 'zIGtkc3dqZnJpd29qZXJqa2w7c';
    var UA = 'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36';

    function authx(path, body, key, prefix) {
        var ts = String(Date.now());
        var nonce = String((parseInt(ts, 10) % 900000) + 100000);
        var sign = md5([prefix || SIGN_PREFIX, path, nonce, ts, md5(body || ''), key || SIGN_KEY].join('_'));
        return 'nonce=' + nonce + '&timestamp=' + ts + '&sign=' + sign;
    }

    function parseShareUrl(raw) {
        var u = String(raw || '').trim();
        if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
        var m = u.match(/\/s\/([0-9A-Za-z]+)/);
        if (!m) return null;
        var sid = m[1];
        var hostMatch = u.match(/^https?:\/\/([^\/:?#]+)/i);
        var host = hostMatch ? hostMatch[1] : '';
        if (!host) return null;
        var portMatch = u.match(/^https?:\/\/[^\/:?#]+:(\d+)/);
        var scheme = (u.match(/^(https?):/i) || [])[1] || 'https';
        var port = portMatch ? portMatch[1] : '';
        var fnId = null;
        var subDomain = /\.5ddd\.com$/i.test(host) && !/^(www\.)?5ddd\.com$/i.test(host);
        if (subDomain) {
            fnId = host.replace(/\.5ddd\.com$/i, '');
        } else if (/(^|\.)5ddd\.com$/i.test(host)) {
            // 路径式：https://5ddd.com/{fnId}/s/{sid}
            var segs = u.replace(/^https?:\/\/[^\/]+/i, '').split('/').filter(function (x) { return x; });
            if (segs.length > 1 && segs[1] === 's') fnId = segs[0];
        }
        var origin;
        if (fnId && !subDomain) origin = scheme + '://' + fnId + '.5ddd.com';
        else origin = scheme + '://' + host + (port ? ':' + port : '');
        return {
            sid: sid,
            host: host,
            scheme: scheme,
            port: port,
            fnId: fnId,
            pathMode: !!(fnId && !subDomain),
            origin: origin
        };
    }

    function connectInfo(fnId) {
        var body = JSON.stringify({ fnId: fnId });
        return sha256Hex('trim_connect`' + fnId + '`' + Date.now() + '`anna').then(function (sig) {
            return gm('POST', 'https://5ddd.com/api/v1/fn/con', {
                'content-type': 'application/json',
                'fn-sign': sig,
                'authx': authx('/api/v1/fn/con', body, CONNECT_KEY, SIGN_PREFIX),
                'accept': 'application/json',
                'user-agent': UA
            }, body, 15000);
        }).then(function (r) {
            var j = JSON.parse(r.text || '{}');
            if (j.code !== 0 || !j.data) throw new Error('connect ' + (j.msg || j.code));
            return j.data;
        });
    }

    function originFromInfo(info) {
        var fn = (info.fn && info.fn[0]) || '';
        if (fn) {
            if (fn.indexOf(':') > 0) return 'https://' + fn;
            return 'https://' + fn;
        }
        var pubs = info.publicIpv4 || [];
        var p = (info.port || {}).httpsPort || 0;
        if (pubs.length && p) return 'https://' + pubs[0] + ':' + p;
        return '';
    }

    function ShareSession(sid, origin, token) {
        this.sid = sid;
        this.origin = origin;
        this.token = token || '';
        // 同源时把凭证写进页面 Cookie，<video src> 和 <a download> 才能自己带上
        if (this.token && isSameOrigin(origin)) {
            // 先设最普通的，确保一定生效；再尝试放宽到跨站可用
            try { document.cookie = sid + '=' + this.token + '; path=/'; } catch (e) { }
            try { document.cookie = sid + '=' + this.token + '; path=/; SameSite=None; Secure'; } catch (e) { }
        }
    }

    ShareSession.prototype.api = function (path, payload, timeout) {
        var p = '/s/' + this.sid + path;
        var body = JSON.stringify(payload);
        var headers = {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
            'user-agent': UA,
            'authx': authx(p, body)
        };
        if (this.token) headers['auth'] = this.token;

        function parse(r) {
            var j;
            try { j = JSON.parse(r.text || '{}'); } catch (e) { throw new Error('返回格式异常'); }
            if (j.code !== 0) {
                var err = new Error(j.msg || ('code ' + j.code));
                err.code = j.code;
                throw err;
            }
            return j.data || {};
        }

        // 分享页里是同源，直接 fetch 最省事，也不会被 Cookie 卡住
        if (isSameOrigin(this.origin)) {
            return sameJson('POST', this.origin + p, headers, body, timeout || 20000).then(parse);
        }
        return gm('POST', this.origin + p, headers, body, timeout || 20000).then(parse);
    };

    ShareSession.prototype.list = function (path, fileId) {
        var self = this;
        return this.api('/api/v1/share/list', { shareId: this.sid, path: path || '', fileId: fileId || 0 })
            .then(function (d) {
                var files = d.files || [];
                return files.map(function (f) {
                    var p = (path || '/').replace(/\/+$/, '');
                    return {
                        name: f.file,
                        isDir: f.isDir === 1,
                        size: f.size || 0,
                        mtime: f.modTime || f.mtime || 0,
                        fileId: f.fileId,
                        path: (p === '' ? '' : p) + '/' + f.file
                    };
                });
            });
    };

    ShareSession.prototype.walk = function (maxItems, maxDepth, onTick) {
        var self = this;
        var count = 0;
        var out = [];
        function rec(path, fid, depth) {
            if (depth > (maxDepth || 12)) return Promise.resolve();
            return self.list(path, fid).then(function (items) {
                var chain = Promise.resolve();
                items.forEach(function (it) {
                    if (count >= (maxItems || 5000)) return;
                    count++;
                    if (onTick && count % 100 === 0) { try { onTick(count); } catch (e) { } }
                    out.push(it);
                    if (it.isDir) {
                        chain = chain.then(function () {
                            if (count >= (maxItems || 5000)) return;
                            return rec(it.path, it.fileId, depth + 1);
                        });
                    }
                });
                return chain;
            });
        }
        return rec('', 0, 0).then(function () { return out; });
    };

    ShareSession.prototype.downloadPath = function (entry, filename) {
        var self = this;
        if (entry && entry.photoUUID) {
            var isV = /\.(mp4|mov|mkv|avi|webm|m4v|3gp|ts)$/i.test(String(entry.name || ''));
            return Promise.resolve(this.origin + '/s/' + this.sid + '/busapi/p/api/v1/stream/p/t/' +
                entry.fileId + '/' + (isV ? 'v' : 'm') + '/' + entry.photoUUID +
                '?st=' + encodeURIComponent(this.token || ''));
        }
        var payload = {
            files: [{ path: entry.path, fileId: entry.fileId, name: entry.name }],
            shareId: this.sid,
            downloadFilename: filename || entry.name
        };
        return this.api('/api/v1/share/download', payload, 30000).then(function (d) {
            var p = d.path || '';
            if (!p) throw new Error('没有下载地址');
            return p.indexOf('http') === 0 ? p : self.origin + p;
        });
    };

    ShareSession.prototype.rawText = function (entry) {
        var self = this;
        return this.downloadPath(entry, entry.name).then(function (u) {
            return binGet(u, {
                'Cookie': self.sid + '=' + self.token,
                'user-agent': UA
            });
        }).then(function (blob) {
            if (!blob) return '';
            return blobToBytes(blob).then(function (bytes) {
                if (!bytes || !bytes.length) return '';
                if (bytes.length > 2 && bytes[0] === 0xEF && bytes[1] === 0xBB && bytes[2] === 0xBF) {
                    return new TextDecoder('utf-8').decode(bytes.subarray(3));
                }
                return decodeText(bytes);
            });
        });
    };

    ShareSession.prototype.thumbUrl = function (entry, size) {
        if (entry && entry.photoUUID) {
            var seg = (size === 'big' || size === 'original') ? 'm' : 's';
            return this.origin + '/s/' + this.sid + '/busapi/p/api/v1/stream/p/t/' +
                entry.fileId + '/' + seg + '/' + entry.photoUUID + '?st=' + encodeURIComponent(this.token || '');
        }
        if (!entry.fileId) return '';
        return this.origin + '/s/thumb/' + this.sid +
            '?fileId=' + encodeURIComponent(entry.fileId) +
            '&path=' + encodeURIComponent(entry.path) +
            '&size=' + (size || 'medium');
    };

    /* ---------- 相册分享（type=2）支持 ----------
       busapi 需要 authx 签名，签名函数只有页面自己的 chunk 里有，
       所以动态 import 该 chunk 拿到函数直接用，避免复刻算法。 */
    var SIGNER = {};
    function signerFor(sid) {
        if (SIGNER[sid]) return SIGNER[sid];
        var rel = '/s/busstatic/' + sid + '/2/p/s/assets/';
        var cands = [];
        try {
            performance.getEntriesByType('resource').forEach(function (e) {
                var n = e.name;
                if (n.indexOf(location.origin + rel) === 0 && /\.js(\?|$)/.test(n) && cands.indexOf(n) < 0) cands.push(n);
            });
        } catch (e) { }
        var known = location.origin + rel + 'dIo5pnlBeUpK49zI.js';
        var k = cands.indexOf(known);
        if (k >= 0) cands.splice(k, 1);
        cands.unshift(known);

        var pr = new Promise(function (resolve, reject) {
            var i = 0;
            function next() {
                if (i >= cands.length) { reject(new Error('\u627E\u4E0D\u5230\u7B7E\u540D\u6A21\u5757')); return; }
                var u = cands[i++];
                Promise.resolve().then(function () { return import(u); }).then(function (m) {
                    var ks = Object.keys(m || {});
                    for (var j = 0; j < ks.length; j++) {
                        var fn = m[ks[j]];
                        if (typeof fn !== 'function') continue;
                        try {
                            var r = fn({ method: 'GET', url: '/x' });
                            if (typeof r === 'string' && r.indexOf('sign=') >= 0) { resolve(fn); return; }
                        } catch (e) { }
                    }
                    next();
                }).catch(next);
            }
            next();
        });
        SIGNER[sid] = pr;
        return pr;
    }

    ShareSession.prototype.busGet = function (rel, params) {
        var self = this;
        var path = '/s/' + this.sid + '/busapi/p' + rel;
        var qs = params ? '?' + new URLSearchParams(params).toString() : '';
        return signerFor(this.sid).then(function (sign) {
            var arg = { method: 'GET', url: path };
            if (params) arg.params = params;
            var h = { 'authx': sign(arg), 'accept': 'application/json', 'user-agent': UA };
            return sameJson('GET', self.origin + path + qs, h, null, 30000);
        }).then(function (r) {
            var j;
            try { j = JSON.parse(r.text || '{}'); } catch (e) { throw new Error('\u63A5\u53E3\u8FD4\u56DE\u5F02\u5E38'); }
            if (j.code !== 0) throw new Error(j.msg || ('code ' + j.code));
            return j.data;
        });
    };

    ShareSession.prototype.albumBase = function () {
        var self = this;
        var path = '/s/' + this.sid + '/busapi/base';
        return signerFor(this.sid).then(function (sign) {
            var h = { 'authx': sign({ method: 'GET', url: path }), 'accept': 'application/json', 'user-agent': UA };
            return sameJson('GET', self.origin + path, h, null, 20000);
        }).then(function (r) {
            var j;
            try { j = JSON.parse(r.text || '{}'); } catch (e) { throw new Error('\u63A5\u53E3\u8FD4\u56DE\u5F02\u5E38'); }
            if (j.code !== 0) throw new Error(j.msg || '\u8BFB\u53D6\u76F8\u518C\u5931\u8D25');
            return j.data;
        });
    };

    /** 相册全量照片（分页拉取） */
    ShareSession.prototype.albumItems = function () {
        var self = this;
        return this.albumBase().then(function (b) {
            self.albumId = b.albumId;
            self.albumName = b.name || '';
            var out = [], limit = 200, offset = 0, guard = 0;
            function page() {
                if (++guard > 25) return out;
                return self.busGet('/api/v1/album/normal/getList', {
                    albumId: b.albumId,
                    offset: offset,
                    limit: limit,
                    sortDirection: 'desc',
                    startTime: '2000:01:01 00:00:00',
                    endTime: '2099:12:31 23:59:59'
                }).then(function (d) {
                    var list = (d && d.list) || [];
                    for (var i = 0; i < list.length; i++) {
                        var it = list[i];
                        out.push({
                            isDir: false,
                            name: it.fileName || ('photo_' + it.id + '.' + (it.fileType || 'jpg')),
                            path: it.filePath || '',
                            fileId: it.id,
                            photoUUID: it.photoUUID,
                            dateTime: it.dateTime,
                            width: it.width,
                            height: it.height,
                            fileSize: it.fileSize,
                            noThumb: it.thumbnailStatus !== 1
                        });
                    }
                    offset += list.length;
                    if (list.length < limit) return out;
                    return page();
                });
            }
            return page();
        });
    };

    /** 打开分享：先按 host 直连，失败再用 FN Connect 换地址 */
    var FN_CACHE = {};
    var SESS_CACHE = {};

    function openShare(rawUrl, pwd) {
        var p = parseShareUrl(rawUrl);
        if (!p) return Promise.reject(new Error('链接里没有 /s/ 分享ID'));
        var password = pwd || '';

        function pwdAt(origin) {
            var body = JSON.stringify({ shareId: p.sid, passwd: password || null });
            var path = '/s/' + p.sid + '/api/v1/share/pwd';
            var hdrs = {
                'Content-Type': 'application/json',
                'accept': 'application/json',
                'user-agent': UA,
                'auth': '0000000000000000',
                'authx': authx(path, body)
            };
            // 同源一律走 fetch：iframe 里可能没有 GM，且同源不需要跨域许可
            var req = isSameOrigin(origin)
                ? sameJson('POST', origin + path, hdrs, body, 20000)
                : gm('POST', origin + path, hdrs, body, 20000);
            return req.then(function (r) {
                var j;
                try { j = JSON.parse(r.text || '{}'); } catch (e) { throw new Error('接口返回异常'); }
                if (j.code === 3000008 || j.code === 3000009) {
                    var e = new Error('need_password');
                    e.needPwd = true;
                    throw e;
                }
                if (j.code !== 0 || !j.data || !j.data.token) {
                    var e2 = new Error(j.msg || ('打开失败 code ' + j.code));
                    e2.code = j.code;
                    throw e2;
                }
                if (p.fnId) FN_CACHE[p.fnId] = origin;
                var s = new ShareSession(p.sid, origin, j.data.token);
                s.type = j.data.type || 0;
                s.shareName = (j.data.name || '').trim();
                return s;
            });
        }

        var firstOrigin = (p.fnId && FN_CACHE[p.fnId]) || p.origin;
        return pwdAt(firstOrigin).catch(function (err) {
            if (err && err.needPwd) throw err;
            if (!p.fnId) throw err;
            var alt = FN_CACHE[p.fnId];
            if (alt && alt !== firstOrigin) throw err;
            return connectInfo(p.fnId).then(function (info) {
                var o = originFromInfo(info);
                if (!o) throw new Error('NAS 离线');
                return pwdAt(o);
            });
        });
    }

    /** 限并发 map，避免几十个分享同时打 */
    function poolMap(items, limit, fn) {
        var results = new Array(items.length);
        var i = 0, active = 0, done = 0;
        return new Promise(function (resolve) {
            if (!items.length) { resolve(results); return; }
            function kick() {
                while (active < limit && i < items.length) {
                    (function (idx) {
                        active++;
                        Promise.resolve().then(function () { return fn(items[idx], idx); })
                            .then(function (v) { results[idx] = v; })
                            .catch(function () { results[idx] = null; })
                            .then(function () {
                                active--; done++;
                                if (done === items.length) resolve(results);
                                else kick();
                            });
                    })(i++);
                }
            }
            kick();
        });
    }

    /* ============================================================
       五、分享显示名（移植 App 的 ShareNames）
    ============================================================ */
    var TAIL_TRIM = ' _-.\u00b7\u3001,\uff0c(\uff08[\u3010';
    var STEM_SPLIT = ' -_.(\uff08[\u3010\u3011';

    function kTidy(raw) {
        var s = String(raw == null ? '' : raw).trim().replace(/\s+/g, ' ');
        while (s.length && TAIL_TRIM.indexOf(s.charAt(s.length - 1)) >= 0) s = s.slice(0, -1).replace(/\s+$/, '');
        if (s.length > 5) {
            var dot = s.lastIndexOf('.');
            if (dot > 0) {
                var ext = s.slice(dot + 1);
                if (ext.length >= 1 && ext.length <= 5 && s.slice(0, dot).length >= 2) s = s.slice(0, dot);
            }
        }
        if (s.length > 20) s = s.slice(0, 19) + '…';
        return s;
    }

    function kCommonPrefix(names) {
        var prefix = names[0];
        for (var i = 1; i < names.length; i++) {
            var n = names[i], j = 0, max = Math.min(prefix.length, n.length);
            while (j < max && prefix.charAt(j) === n.charAt(j)) j++;
            prefix = prefix.slice(0, j);
            if (!prefix) return null;
        }
        var cleaned = kTidy(prefix);
        return cleaned.length >= 2 ? cleaned : null;
    }

    function kStem(name) {
        var base = name.replace(/\.[^.]*$/, '');
        var cut = -1, i;
        for (i = 0; i < base.length; i++) if (STEM_SPLIT.indexOf(base.charAt(i)) >= 0) { cut = i; break; }
        return cut > 0 ? base.slice(0, cut) : base;
    }

    function kDominant(names) {
        var buckets = {}, i;
        for (i = 0; i < names.length; i++) {
            var stem = kStem(names[i]);
            if (stem.length < 2) continue;
            if (!/[\u4e00-\u9fff]/.test(stem)) continue;
            buckets[stem] = (buckets[stem] || 0) + 1;
        }
        var best = null, bestN = 0;
        for (var k in buckets) if (buckets[k] > bestN) { best = k; bestN = buckets[k]; }
        if (!best) return null;
        if (bestN * 2 < names.length) return null;
        return kTidy(best);
    }

    function kGuess(tree) {
        if (!tree || !tree.length) return null;
        var dirs = [], names = [], i;
        for (i = 0; i < tree.length; i++) {
            if (tree[i].isDir && tree[i].name) dirs.push(tree[i]);
            if (tree[i].name) names.push(tree[i].name);
        }
        if (dirs.length === 1) return kTidy(dirs[0].name);
        if (!names.length) return null;
        var p = kCommonPrefix(names);
        if (p) return p;
        return kDominant(names);
    }

    function kEntryLabel(tree, title) {
        var t = String(title || '').trim();
        var g = kGuess(tree);
        if (g) return g;
        return t ? kTidy(t) : '散文件';
    }

    /* ============================================================
       六、TXT 清单 ↔ 分享链接（含密码就近配对）
    ============================================================ */
    var LINK_RE = /https?:\/\/[^\s<>"'`\u3000\uff0c\u3002\uff1b\u3001\uff09)\]\u3011]+/gi;
    var PWD_LABEL_RE = /(?:\u5bc6\u7801|\u63d0\u53d6\u7801|\u8bbf\u95ee\u7801|\u53e3\u4ee4|pwd|passwd|password|code)\s*[:\uff1a=\s]*([0-9A-Za-z]{3,12})/gi;
    var PWD_BARE_RE = /(?:^|[\s\u3000,\uff0c;\uff1b\u3001\uff08(])([0-9]{4})(?=$|[\s\u3000,\uff0c;\uff1b\u3001\uff09)])/g;

    function trimTail(s) {
        return String(s).replace(/[.,;:!?)\]}>'"\u3002\uff0c\uff1b\u3001\uff09\u3011\u300b\u300d]+$/, '');
    }

    function pwdCandidates(text) {
        var out = [], m;
        PWD_LABEL_RE.lastIndex = 0;
        while ((m = PWD_LABEL_RE.exec(text))) {
            out.push({ v: m[1], at: m.index, end: m.index + m[0].length });
        }
        PWD_BARE_RE.lastIndex = 0;
        while ((m = PWD_BARE_RE.exec(text))) {
            out.push({ v: m[1], at: m.index + (m[0].length - m[1].length), end: m.index + m[0].length });
        }
        return out;
    }

    /** 就近取密码：同行链接后 → 同行链接前 → 后 240 字 → 前 160 字 → 整段兜底 */
    function pwdFor(text, pos, cands) {
        if (!cands || !cands.length) return '';
        var lineStart = text.lastIndexOf('\n', pos) + 1;
        var lineEnd = text.indexOf('\n', pos);
        if (lineEnd < 0) lineEnd = text.length;

        var inLine = [];
        for (var i = 0; i < cands.length; i++) {
            if (cands[i].at >= lineStart && cands[i].end <= lineEnd) inLine.push(cands[i]);
        }
        var j;
        for (j = 0; j < inLine.length; j++) if (inLine[j].at >= pos) return inLine[j].v;
        for (j = inLine.length - 1; j >= 0; j--) if (inLine[j].end <= pos) return inLine[j].v;

        for (j = 0; j < cands.length; j++) {
            if (cands[j].at >= pos && cands[j].at - pos <= 240) return cands[j].v;
        }
        for (j = cands.length - 1; j >= 0; j--) {
            if (cands[j].end <= pos && pos - cands[j].end <= 160) return cands[j].v;
        }
        return cands[0] ? cands[0].v : '';
    }

    function parseShareLinks(text, label) {
        var out = [], seen = {}, m;
        var cands = pwdCandidates(text);
        LINK_RE.lastIndex = 0;
        while ((m = LINK_RE.exec(text))) {
            var url = trimTail(m[0]);
            if (!/\/s\/[0-9A-Za-z]+/.test(url)) continue;
            if (seen[url]) continue;
            seen[url] = 1;
            var pw = pwdFor(text, m.index, cands);
            var q = url.match(/[?&](?:pwd|password|passwd|code)=([0-9A-Za-z]{2,10})/i);
            if (q) pw = q[1];
            out.push({ url: url, pwd: pw || '', label: label || '' });
        }
        return out;
    }

    function decodeText(buf) {
        var encs = ['utf-8', 'gbk', 'gb18030', 'big5'];
        for (var i = 0; i < encs.length; i++) {
            try {
                var td = new TextDecoder(encs[i], { fatal: false });
                var s = td.decode(buf);
                if (s && s.indexOf('\uFFFD') < 0) return s;
                if (i === encs.length - 1) return s;
            } catch (e) { }
        }
        return '';
    }

    /* ============================================================
       七、同步入口
    ============================================================ */
    var SYNC = {
        links: [],
        busy: false,
        at: 0,
        info: '内置清单'
    };

    function syncTxt(force) {
        if (SYNC.busy) return Promise.resolve(SYNC.links);
        if (!force && SYNC.links.length && Date.now() - SYNC.at < 5 * 60 * 1000) return Promise.resolve(SYNC.links);
        SYNC.busy = true;
        SYNC.info = '正在读清单…';

        var srcs = srcList();
        var all = [];
        var chain = Promise.resolve();

        srcs.forEach(function (src) {
            chain = chain.then(function () {
                return openShare(src.url, '').then(function (sess) {
                    return sess.walk(400, 6).then(function (tree) {
                        var txts = tree.filter(function (e) {
                            return !e.isDir && /\.txt$/i.test(e.name);
                        });
                        var seq = Promise.resolve();
                        txts.forEach(function (t) {
                            seq = seq.then(function () {
                                return sess.rawText(t).then(function (text) {
                                    var got = parseShareLinks(text, (t.name || '').replace(/\.txt$/i, ''));
                                    all = all.concat(got);
                                }).catch(function () { });
                            });
                        });
                        return seq;
                    });
                }).catch(function (e) {
                    if (e && e.needPwd) all.push({ url: src.url, pwd: '', label: src.label, isSource: true });
                });
            });
        });

        return chain.then(function () {
            var seen = {}, uniq = [];
            all.forEach(function (it) {
                if (seen[it.url]) return;
                seen[it.url] = 1;
                uniq.push(it);
            });
            SYNC.links = uniq;
            SYNC.at = Date.now();
            SYNC.info = uniq.length ? ('清单 ' + uniq.length + ' 条') : '清单为空';
            SYNC.busy = false;
            return uniq;
        }).catch(function () {
            SYNC.busy = false;
            SYNC.info = '清单读取失败';
            return SYNC.links;
        });
    }

    /* ============================================================
       八、状态
    ============================================================ */
    var ST = {
        entries: [],      // {url, pwd, label, name, locked, session} 分享入口
        shares: [],       // {i, url, name, session, media, total, pwd, locked, indexed}
        cur: 0,
        sel: {},
        parsing: false,
        renderGen: 0
    };

    function mediaOf(tree) {
        return tree.filter(function (e) { return isImg(e) || isVid(e); });
    }

    function buildShares(startIndex, url, session, tree) {
        var title = session.shareName || '';
        var label = kEntryLabel(tree, title);
        return [{
            i: startIndex,
            url: url,
            name: (startIndex + 1) + '-' + label,
            session: session,
            media: mediaOf(tree),
            all: tree,
            total: tree.length,
            locked: false
        }];
    }

    function loadAll(onProgress) {
        ST.parsing = true;
        ST.shares = [];
        ST.cur = 0;
        ST.sel = {};

        return syncTxt(true).then(function (links) {
            if (!links.length) throw new Error('清单里没有可用链接');
            var ok = 0, doneN = 0;
            return poolMap(links, 4, function (link, idx) {
                return openShare(link.url, link.pwd).then(function (sess) {
                    ST.shares.push({
                        i: idx,
                        url: link.url,
                        name: (idx + 1) + '-' + (sess.shareName || link.label || '\u5206\u4EAB'),
                        session: sess,
                        media: [], all: [], total: 0,
                        locked: false,
                        pwd: link.pwd || ''
                    });
                    ok++;
                }).catch(function (e) {
                    if (e && e.needPwd) {
                        ST.shares.push({
                            i: idx,
                            url: link.url,
                            name: '\uD83D\uDD12 ' + (idx + 1) + '-' + (link.label || '分享'),
                            session: null,
                            media: [],
                            total: 0,
                            locked: true,
                            pwd: link.pwd || ''
                        });
                    }
                }).then(function () {
                    doneN++;
                    if (onProgress) {
                        try { onProgress(doneN, links.length, ok); } catch (e) { }
                    }
                });
            }).then(function () {
                // 稳定按清单顺序排列
                ST.shares.sort(function (a, b) { return (a.i - b.i) || 0; });
                ST.parsing = false;
                return { ok: ok, total: links.length };
            });
        }).catch(function (e) {
            ST.parsing = false;
            throw e;
        });
    }

    /* ============================================================
       九、缩略图：先 Cookie + <img>，失败走 GM 二进制
    ============================================================ */
    var TH = { urls: {}, order: [], limit: 260 };

    function setShareCookie(sid, token) {
        try {
            var h = location.hostname || '';
            var d = /(^|\.)5ddd\.com$/i.test(h) ? '; domain=.5ddd.com' : '';
            document.cookie = sid + '=' + encodeURIComponent(token) + d + '; path=/; secure; SameSite=None';
        } catch (e) { }
    }

    function thumbPush(key, url) {
        if (TH.urls[key]) return;
        TH.urls[key] = url;
        TH.order.push(key);
        while (TH.order.length > TH.limit) {
            var k = TH.order.shift();
            var u = TH.urls[k];
            if (u && u.indexOf('blob:') === 0) { try { URL.revokeObjectURL(u); } catch (e) { } }
            delete TH.urls[k];
        }
    }

    function thumbHeaders(sess) {
        return {
            'Cookie': sess.sid + '=' + sess.token,
            'Accept': 'image/*,*/*',
            'Referer': sess.origin + '/s/' + sess.sid,
            'user-agent': UA
        };
    }

    /** 三级降级：<img> 直连 → GM 取缩略图 → GM 取原图 */
    function loadThumb(img, sess, entry, size) {
        size = size || 'medium';
        var key = sess.sid + '|' + entry.fileId + '|' + size + '|' + entry.path;
        var hit = TH.urls[key];
        if (hit) { img.src = hit; return; }
        if (img.__kqBusy) return;
        img.__kqBusy = 1;

        var direct = sess.thumbUrl(entry, size);

        function accept(blob) {
            if (!blob || !blob.size) return false;
            var u;
            try { u = URL.createObjectURL(blob); } catch (e) { return false; }
            thumbPush(key, u);
            img.src = u;
            img.classList.remove('kq-noimg');
            return true;
        }

        function tryOriginal() {
            if (!entry._dlP) {
                entry._dlP = sess.downloadPath(entry, entry.name).catch(function () {
                    entry._dlP = null;
                    throw new Error('dl');
                });
            }
            entry._dlP.then(function (u) {
                return binGet(u, {
                    'Cookie': sess.sid + '=' + sess.token,
                    'Accept': 'image/*,*/*',
                    'user-agent': UA
                });
            }).then(function (b) {
                if (!accept(b)) throw new Error('no');
            }).catch(function () {
                img.classList.add('kq-noimg');
                var cd0 = img.parentNode;
                if (cd0 && cd0.classList) cd0.classList.add('fail');
            });
        }

        function trySmaller() {
            if (size !== 'big') { tryOriginal(); return; }
            binGet(sess.thumbUrl(entry, 'medium'), thumbHeaders(sess)).then(function (b) {
                if (accept(b)) return;
                tryOriginal();
            }).catch(tryOriginal);
        }

        function tryGm() {
            binGet(direct, thumbHeaders(sess)).then(function (b) {
                if (accept(b)) return;
                trySmaller();
            }).catch(trySmaller);
        }

        img.onerror = function () {
            img.onerror = null;
            tryGm();
        };
        img.src = direct;
    }

    /* ============================================================
       十、样式
    ============================================================ */
    var FONT = '-apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif';

    var CSS = '' +
        '#__kqBtn{position:fixed;z-index:2147483400;right:16px;top:52%;padding:6px;display:flex;flex-direction:column;align-items:center;gap:3px;' +
        'pointer-events:auto;touch-action:none;user-select:none;-webkit-user-select:none;font-family:' + FONT + ';}' +
        '#__kqBtn .b{width:52px;height:52px;border-radius:16px;display:flex;align-items:center;justify-content:center;' +
        'background:linear-gradient(140deg,#c9a227 0%,#9d7b1e 55%,#7a5c16 100%);' +
        'box-shadow:0 6px 18px rgba(120,95,20,.45),inset 0 1px 0 rgba(255,255,255,.22);' +
        'border:1px solid rgba(255,255,255,.16);transition:transform .12s;}' +
        '#__kqBtn:active .b{transform:scale(.93);}' +
        '#__kqBtn .t{font:600 10px/1.15 ' + FONT + ';color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.55);white-space:nowrap;opacity:.95;}' +

        '#__kqMask{position:fixed;inset:0;background:rgba(0,0,0,.55);opacity:0;pointer-events:none;transition:opacity .2s;z-index:2147483500;}' +
        '#__kqMask.on{opacity:1;pointer-events:auto;}' +

        '#__kqSheet{position:fixed;left:0;right:0;bottom:0;background:#14161c;color:#e9e6dd;border-radius:20px 20px 0 0;' +
        'box-shadow:0 -8px 28px rgba(0,0,0,.55);transform:translateY(102%);transition:transform .26s cubic-bezier(.22,.9,.3,1);' +
        'z-index:2147483501;height:auto;max-height:78vh;max-height:78dvh;' +
        'display:flex;flex-direction:column;pointer-events:auto;font-family:' + FONT + ';' +
        'padding-bottom:env(safe-area-inset-bottom,0px);}' +
        '#__kqSheet.on{transform:translateY(0);}' +

        '#__kqGrip{width:38px;height:4px;border-radius:2px;background:#3a3f4b;margin:9px auto 4px;flex:none;}' +
        '#__kqHead{display:flex;align-items:center;gap:8px;padding:0 14px 8px;flex:none;}' +
        '#__kqTitle{font-size:16.5px;font-weight:600;letter-spacing:.4px;flex:none;}' +
        '#__kqMeta{font-size:11px;color:#8b8f9a;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}' +
        '.kq-hb{width:30px;height:30px;border-radius:10px;border:none;background:#22262f;color:#cdd2dc;font-size:14px;' +
        'display:flex;align-items:center;justify-content:center;flex:none;padding:0;}' +

        '#__kqChips{display:flex;gap:7px;padding:0 12px 8px;overflow-x:auto;flex:none;scrollbar-width:none;}' +
        '#__kqChips::-webkit-scrollbar{display:none;}' +
        '.kq-chip{flex:none;padding:7px 11px;border-radius:10px;background:#1d2129;border:1px solid #272c36;color:#c9ced8;' +
        'font-size:12.5px;white-space:nowrap;max-width:62vw;overflow:hidden;text-overflow:ellipsis;}' +
        '.kq-chip.on{background:#2b2410;border-color:#c9a227;color:#f0d98c;}' +

        '#__kqGrid{flex:none;max-height:58vh;max-height:58dvh;overflow-y:auto;-webkit-overflow-scrolling:touch;' +
        'padding:4px 10px 12px;display:grid;grid-template-columns:repeat(auto-fill,minmax(142px,1fr));' +
        'gap:9px;align-content:start;}' +
        '.kq-ent{display:flex;flex-direction:column;gap:9px;padding:12px 12px 13px;border-radius:14px;height:100%;' +
        'background:linear-gradient(158deg,#232833 0%,#1a1e26 100%);border:1px solid #2a303c;color:#e6eaf2;' +
        'box-sizing:border-box;min-width:0;}' +
        '.kq-ent:active{background:#2a303c;border-color:#3a4152;transform:scale(.985);}' +
        '.kq-eic{width:34px;height:34px;border-radius:11px;flex:none;display:flex;align-items:center;' +
        'justify-content:center;background:linear-gradient(142deg,#d3ab32,#8a6b16);color:#1a1408;' +
        'box-shadow:0 3px 10px rgba(201,162,39,.22);}' +
        '.kq-eic.lk{background:linear-gradient(142deg,#3c465c,#222a38);color:#9ba4b6;box-shadow:none;}' +
        '.kq-enm{font-size:13.5px;line-height:1.36;color:#e4e8f0;word-break:break-word;' +
        'display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;}' +
        '.kq-row{display:flex;align-items:center;gap:8px;padding:11px 10px;margin-bottom:6px;border-radius:9px;' +
        'background:#1b1f27;color:#dfe3ec;font-size:13px;}' +
        '.kq-row:active{background:#262c38;}' +
        '.kq-ri{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}' +
        '.kq-rs{flex:none;color:#8b8f9a;font-size:11px;}' +
        '.kq-rg{flex:none;color:#c9a227;font-size:13px;}' +

        '.kq-cd{position:relative;width:100%;padding-top:100%;background:#1b1f27;border-radius:6px;overflow:hidden;}' +
        '.kq-cd img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block;background:#1b1f27;}' +
        '.kq-cd img.kq-noimg{opacity:.25;}' +
        '.kq-cd .kq-bd{position:absolute;left:0;right:0;bottom:0;height:22px;display:flex;align-items:center;' +
        'justify-content:space-between;padding:0 5px;font-size:10px;color:#eae6da;' +
        'background:linear-gradient(180deg,rgba(0,0,0,0),rgba(0,0,0,.68));pointer-events:none;}' +
        '.kq-cd .kq-vp{color:#ffd479;font-size:11px;line-height:1;}' +
        '.kq-cd .kq-ck{position:absolute;left:5px;top:5px;width:19px;height:19px;border-radius:50%;' +
        'border:1.6px solid rgba(255,255,255,.75);background:rgba(0,0,0,.28);box-sizing:border-box;}' +
        '.kq-cd.sel .kq-ck{background:#c9a227;border-color:#c9a227;}' +
        '.kq-cd.sel .kq-ck:after{content:"";position:absolute;left:5.5px;top:2.5px;width:5px;height:9px;' +
        'border:2px solid #14161c;border-top:0;border-left:0;transform:rotate(42deg);}' +
        '.kq-cd.sel{outline:2px solid #c9a227;outline-offset:-2px;}' +

        '#__kqEmpty{grid-column:1/-1;padding:34px 18px;text-align:center;color:#8b8f9a;font-size:13px;line-height:1.7;}' +

        '#__kqBar{flex:none;display:flex;gap:8px;padding:8px 12px 10px;border-top:1px solid #22262f;background:#14161c;}' +
        '#__kqBar button{flex:1;padding:11px 4px;border-radius:11px;border:none;background:#232833;color:#e2e6ee;' +
        'font-size:13px;font-family:' + FONT + ';}' +
        '#__kqBar button:active{background:#2c3341;}' +
        '#__kqBar button.pri{background:linear-gradient(140deg,#c9a227,#9d7b1e);color:#191307;font-weight:600;}' +
        '#__kqBar button:disabled{opacity:.42;}' +

        '#__kqSet{padding:2px 16px 14px;overflow-y:auto;}' +
        '#__kqBody[data-mode="set"]{display:block!important;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:2px 16px 14px;}' +
        '.kq-row{margin-bottom:14px;}' +
        '.kq-lab{font-size:12px;color:#8b8f9a;margin-bottom:6px;}' +
        '.kq-in{width:100%;box-sizing:border-box;padding:10px 11px;border-radius:10px;border:1px solid #2b303b;' +
        'background:#1b1f27;color:#e9e6dd;font-size:13px;font-family:' + FONT + ';}' +
        '.kq-btn{width:100%;padding:11px;border-radius:10px;border:1px solid #2b303b;background:#232833;' +
        'color:#e2e6ee;font-size:13px;font-family:' + FONT + ';margin-top:8px;}' +
        '.kq-note{font-size:11.5px;color:#7d828d;line-height:1.7;margin-top:6px;}' +

        '#__kqView{position:fixed;inset:0;background:#000;z-index:2147483600;display:flex;align-items:center;justify-content:center;' +
        'touch-action:none;font-family:' + FONT + ';}' +
        '#__kqView img{max-width:100%;max-height:100%;object-fit:contain;display:block;}' +
        '#__kqView video{width:100%;height:100%;max-width:100%;max-height:100%;object-fit:contain;background:#000;}' +
        '#__kqVTop{position:absolute;left:0;right:0;top:0;padding:calc(8px + env(safe-area-inset-top,0px)) 14px 14px;' +
        'display:flex;align-items:center;gap:10px;color:#e9e6dd;font-size:12px;' +
        'background:linear-gradient(180deg,rgba(0,0,0,.72),rgba(0,0,0,0));z-index:2;}' +
        '#__kqVTop .kq-vx{flex:none;width:30px;height:30px;border-radius:10px;background:rgba(40,44,52,.9);' +
        'display:flex;align-items:center;justify-content:center;font-size:15px;color:#d8dde5;}' +
        '#__kqVTop .kq-vn{flex:1;min-width:0;text-align:center;color:#cfd4dd;}' +
        '#__kqVBot{position:absolute;left:0;right:0;bottom:0;padding:12px 14px calc(14px + env(safe-area-inset-bottom,0px));' +
        'display:flex;gap:8px;justify-content:center;background:linear-gradient(0deg,rgba(0,0,0,.7),rgba(0,0,0,0));z-index:2;}' +
        '#__kqVBot button{padding:9px 16px;border-radius:10px;border:1px solid rgba(255,255,255,.18);' +
        'background:rgba(30,34,41,.86);color:#e6e9ef;font-size:12.5px;font-family:' + FONT + ';}' +
        '#__kqVHint{position:absolute;color:#9aa0aa;font-size:13px;}';

    function injectCss() {
        if (document.getElementById('__kqStyle')) return;
        var st = document.createElement('style');
        st.id = '__kqStyle';
        st.textContent = CSS;
        (document.head || document.documentElement).appendChild(st);
    }

    /* ============================================================
       十一、面板
    ============================================================ */
    var IE = null; // IntersectionObserver

    function showToast(msg) {
        try {
            var d = document.createElement('div');
            d.textContent = msg;
            d.style.cssText = 'position:fixed;left:50%;bottom:18%;transform:translateX(-50%);z-index:2147483640;' +
                'background:rgba(20,22,28,.95);color:#f2efe6;padding:10px 16px;border-radius:10px;font:13px/1.4 ' + FONT + ';' +
                'max-width:78vw;text-align:center;box-shadow:0 6px 22px rgba(0,0,0,.45);';
            (document.getElementById('__kqDir') || document.body).appendChild(d);
            setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 2100);
        } catch (e) { }
    }

    function currentShare() {
        return ST.shares[ST.cur] || null;
    }

    function renderChips() {
        var box = document.getElementById('__kqChips');
        if (!box) return;
        var html = '';
        for (var i = 0; i < ST.shares.length; i++) {
            var s = ST.shares[i];
            var label = s.locked ? s.name : (s.name + ' · ' + s.media.length);
            html += '<div class="kq-chip' + (i === ST.cur ? ' on' : '') + '" data-i="' + i + '">' + esc(label) + '</div>';
        }
        box.innerHTML = html || '<div class="kq-chip">暂无分享</div>';
        var act = box.querySelector('.kq-chip.on');
        if (act && act.scrollIntoView) {
            try { act.scrollIntoView({ block: 'nearest', inline: 'center' }); } catch (e) { }
        }
    }

    var GRID_PAGE = 300;

    function viewUrlOf(sess, e) {
        return sess.origin + '/s/' + sess.sid + '?kqview=1' +
            '&kqp=' + encodeURIComponent(e.path || '') +
            '&kqf=' + encodeURIComponent(e.fileId || 0) +
            '&kqn=' + encodeURIComponent(e.name || '');
    }

    /** 每个条目就是一条可直接打开的链接，脚本不再加载任何缩略图/视频 */
    function buildRows(s) {
        var rows = [];
        if (!s || !s.session) return rows;
        rows.push({ t: '\uD83D\uDCC2 根目录', sub: '/', href: dirHref(s.session, '', 0, '') });
        (s.all || []).forEach(function (e) {
            if (!e.isDir) return;
            rows.push({
                t: '\uD83D\uDCC1 ' + String(e.path || '').replace(/^\//, ''),
                sub: '目录',
                href: dirHref(s.session, e.path, e.fileId, e.name)
            });
        });
        (s.media || []).forEach(function (e) {
            rows.push({
                t: (isVid(e) ? '\uD83C\uDFAC ' : '\uD83D\uDDBC ') + e.name,
                sub: bytesOf(e.size),
                href: isVid(e) ? playUrlOf(s.session, e) : viewUrlOf(s.session, e)
            });
        });
        return rows;
    }

    function rowHtml(r, i) {
        return '<div class="kq-row" data-x="' + i + '" data-href="' + esc(r.href) + '">' +
            '<span class="kq-ri">' + esc(r.t) + '</span>' +
            '<span class="kq-rs">' + esc(r.sub || '') + '</span>' +
            '<span class="kq-rg">\u2197</span></div>';
    }

    var FOLDER_SVG = '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7.5A1.5 1.5 0 0 1 4.5 6h4L11 8.5h8.5A1.5 1.5 0 0 1 21 10v8.5A1.5 1.5 0 0 1 19.5 20h-15A1.5 1.5 0 0 1 3 18.5z"/></svg>';
    var LOCK_SVG = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="10" width="16" height="10.5" rx="2.2"/><path d="M8 10V7.2a4 4 0 0 1 8 0V10"/></svg>';

    /** 去掉飞牛在名称后面拼的「等N项」以及多余空白 */
    function cleanShareName(v) {
        var t = String(v == null ? '' : v);
        t = t.replace(/\s*\u7B49\s*\d+\s*\u9879\s*$/, '');
        t = t.replace(/\s*\u7B49\s*\d+\s*\u4E2A\s*\u9879\u76EE\s*$/, '');
        t = t.replace(/[\r\n\t]+/g, ' ').replace(/\s{2,}/g, ' ').trim();
        return t;
    }

    function renderEntries() {
        var grid = document.getElementById('__kqGrid');
        if (!grid) return;
        var cs0 = null;
        try { cs0 = currentShare(); } catch (e) { cs0 = null; }
        if (cs0 && cs0.type === 2) {
            grid.innerHTML = '<div id="__kqEmpty">\u8FD9\u662F<b>\u76F8\u518C\u5206\u4EAB</b><br>' +
                '\u76F8\u518C\u5206\u4EAB\u9700\u8981\u76F8\u518C\u63A5\u53E3\uFF0C\u5F53\u524D\u7248\u672C\u53EA\u652F\u6301\u6587\u4EF6\u5939\u5206\u4EAB</div>';
            return;
        }
        var list = ST.entries || [];
        if (!list.length) {
            grid.innerHTML = '<div id="__kqEmpty">\u6B63\u5728\u8BFB\u6E05\u5355\u2026</div>';
            return;
        }
        var html = '', i, e, nm;
        for (i = 0; i < list.length; i++) {
            e = list[i];
            nm = cleanShareName(e.name) || cleanShareName(e.label) || ('\u5206\u4EAB ' + (i + 1));
            html += '<div class="kq-ent" data-href="' + esc(e.url) + '">' +
                '<span class="kq-eic' + (e.locked ? ' lk' : '') + '">' +
                (e.locked ? LOCK_SVG : FOLDER_SVG) + '</span>' +
                '<span class="kq-enm">' + esc(nm) + '</span></div>';
        }
        grid.innerHTML = html;
    }

    function renderGrid() { return renderEntries(); }

    function renderGridOld() {
        var grid = document.getElementById('__kqGrid');
        if (!grid) return;
        var s = currentShare();
        if (IE) { try { IE.disconnect(); } catch (e) { } IE = null; }
        if (!s) { grid.innerHTML = '<div id="__kqEmpty">还没有内容</div>'; return; }
        if (s.locked) {
            grid.innerHTML = '<div id="__kqEmpty">\uD83D\uDD12 这个分享需要密码<br>点一下这里输入密码打开</div>';
            var em = document.getElementById('__kqEmpty');
            em.onclick = function () { unlockShare(ST.cur); };
            return;
        }
        var rows = buildRows(s);
        grid.__rows = rows;
        if (!rows.length) {
            grid.innerHTML = '<div id="__kqEmpty">这个分享里没有可列出的链接</div>';
            return;
        }
        var end = Math.min(rows.length, GRID_PAGE), html = '', i;
        for (i = 0; i < end; i++) html += rowHtml(rows[i], i);
        grid.innerHTML = html;

        if (!grid.__kqScroll) {
            grid.__kqScroll = true;
            grid.addEventListener('scroll', function () {
                var g = document.getElementById('__kqGrid');
                if (!g || !g.__rows) return;
                if (g.scrollTop + g.clientHeight > g.scrollHeight - 700) appendGrid();
            }, { passive: true });
        }
        updateBar();
    }

    /** 滚到底部继续追加链接行 */
    function appendGrid() {
        var grid = document.getElementById('__kqGrid');
        if (!grid || !grid.__rows) return;
        var rows = grid.__rows;
        var shown = grid.querySelectorAll('.kq-row').length;
        if (shown >= rows.length) return;
        var end = Math.min(shown + GRID_PAGE, rows.length), html = '', i;
        for (i = shown; i < end; i++) html += rowHtml(rows[i], i);
        grid.insertAdjacentHTML('beforeend', html);
    }

    function toggleSel(key, card) {
        if (ST.sel[key]) delete ST.sel[key];
        else ST.sel[key] = 1;
        if (card) card.classList.toggle('sel', !!ST.sel[key]);
        updateBar();
    }

    function selCount() {
        var n = 0;
        for (var k in ST.sel) if (ST.sel[k]) n++;
        return n;
    }

    function updateBar() {
        var b = document.getElementById('__kqSel');
        var d = document.getElementById('__kqDl');
        var a = document.getElementById('__kqAll');
        if (!b || !d || !a) return;
        var s = currentShare();
        var n = selCount();
        var has = !!(s && !s.locked && s.media.length);
        b.disabled = !has;
        a.disabled = !has;
        d.disabled = !has || n === 0;
        b.textContent = '全选';
        d.textContent = n ? ('下载 ' + n) : '下载';
        a.textContent = '全部下载';
    }

    function selectAll() {
        var s = currentShare();
        if (!s || s.locked) return;
        var all = s.media.length;
        if (selCount() >= all) {
            ST.sel = {};
        } else {
            ST.sel = {};
            var sIdx = ST.shares.indexOf(s);
            for (var i = 0; i < all; i++) ST.sel[sIdx + '|' + s.media[i].path] = 1;
        }
        var cards = document.querySelectorAll('#__kqGrid .kq-cd');
        for (var j = 0; j < cards.length; j++) {
            cards[j].classList.toggle('sel', !!ST.sel[cards[j].getAttribute('data-k')]);
        }
        updateBar();
    }

    /* ---------- 下载 ---------- */
    var DL = { busy: false };

    function entryOfKey(key) {
        var parts = String(key).split('|');
        var sidx = parseInt(parts[0], 10);
        var path = parts.slice(1).join('|');
        var s = ST.shares[sidx];
        if (!s || !s.session) return null;
        for (var i = 0; i < s.media.length; i++) if (s.media[i].path === path) return { s: s, e: s.media[i] };
        return null;
    }

    function openUrl(url) {
        // 1. 有 GM_openInTab 就用它开新标签
        try {
            if (typeof GM_openInTab === 'function') { GM_openInTab(url, { active: true }); return; }
        } catch (e) { }
        // 2. 试着新开窗口，拿不到就直接在当前页跳转（Via/WebView 一定可用）
        try {
            var w = window.open(url, '_blank');
            if (w && !w.closed) return;
        } catch (e) { }
        try { location.href = url; } catch (e) { }
    }

    /** 真正落盘：先把字节取回来，再交给 a[download]，这样才不依赖 Cookie */
    function saveBlob(blob, name) {
        var url;
        try { url = URL.createObjectURL(blob); } catch (e) { return false; }
        try {
            var a = document.createElement('a');
            a.href = url;
            a.download = name || 'download';
            a.rel = 'noopener';
            a.style.display = 'none';
            document.body.appendChild(a);
            a.click();
            setTimeout(function () {
                if (a.parentNode) a.parentNode.removeChild(a);
                try { URL.revokeObjectURL(url); } catch (e) { }
            }, 60000);
            return true;
        } catch (e) {
            try { URL.revokeObjectURL(url); } catch (e2) { }
            return false;
        }
    }

    function triggerDownload(url, name) {
        openUrl(url);
    }

    /** 取一个条目的字节并保存；取不到就退回打开链接 */
    function saveEntry(it) {
        return it.s.downloadPath(it.e, it.e.name).then(function (u) {
            // 同源：a[download] 生效，直接交给浏览器的下载器
            if (isSameOrigin(it.s.origin) && aDownload(u, it.e.name)) return 'blob';
            if (it.e.size && it.e.size > 150 * 1024 * 1024) { openUrl(u); return 'link'; }
            return fetchFileBytes(u, it.s).then(function (r) {
                if (r && r.ok && r.blob && saveBlob(r.blob, it.e.name)) return 'blob';
                // 跨站取不到字节，就交回它自己的域去下（同源才认 Cookie）
                openUrl(dlUrlOf(it.s, it.e));
                return 'link';
            });
        });
    }

    var DL_MAX = 30;

    function downloadEntries(items, label) {
        if (DL.busy) { showToast('正在准备上一批'); return; }
        if (!items.length) { showToast('还没选文件'); return; }
        if (items.length > DL_MAX) {
            items = items.slice(0, DL_MAX);
            showToast('一次最多 ' + DL_MAX + ' 个，已取前 ' + DL_MAX + ' 个');
        }
        DL.busy = true;
        showToast('准备 ' + items.length + ' 个文件…');
        var i = 0, okN = 0, failN = 0;
        function next() {
            if (i >= items.length) {
                DL.busy = false;
                showToast('完成 ' + okN + ' 个' + (failN ? ('，失败 ' + failN + ' 个') : ''));
                return;
            }
            var it = items[i++];
            showToast('正在保存 ' + i + '/' + items.length);
            saveEntry(it).then(function () {
                okN++;
            }).catch(function () {
                failN++;
            }).then(function () {
                setTimeout(next, 700);
            });
        }
        next();
    }

    function downloadSelected() {
        var keys = [];
        for (var k in ST.sel) if (ST.sel[k]) keys.push(k);
        var items = [];
        keys.forEach(function (k) {
            var it = entryOfKey(k);
            if (it) items.push(it);
        });
        downloadEntries(items, '选中');
    }

    function downloadAll() {
        var s = currentShare();
        if (!s || s.locked) return;
        var items = s.media.map(function (e) { return { s: s, e: e }; });
        downloadEntries(items, '全部');
    }

    /* ---------- 解锁 ---------- */
    function askPassword() {
        return new Promise(function (resolve) {
            var mask = document.createElement('div');
            mask.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:2147483620;' +
                'display:flex;align-items:center;justify-content:center;padding:24px;';
            var box = document.createElement('div');
            box.style.cssText = 'width:100%;max-width:320px;background:#181b22;border-radius:14px;padding:16px;' +
                'color:#e9e6dd;font:13px/1.5 ' + FONT + ';';
            box.innerHTML = '<div style="font-size:14px;font-weight:600;margin-bottom:10px">输入分享密码</div>' +
                '<input id="kqpw" type="text" autocomplete="off" style="width:100%;box-sizing:border-box;padding:10px;' +
                'border-radius:9px;border:1px solid #2b303b;background:#1b1f27;color:#e9e6dd;font-size:14px">' +
                '<div style="display:flex;gap:8px;margin-top:12px">' +
                '<button id="kqpc" style="flex:1;padding:10px;border-radius:9px;border:1px solid #2b303b;' +
                'background:#232833;color:#dfe3ea;font-size:13px">取消</button>' +
                '<button id="kqpo" style="flex:1;padding:10px;border-radius:9px;border:none;' +
                'background:linear-gradient(140deg,#c9a227,#9d7b1e);color:#191307;font-weight:600;font-size:13px">确定</button></div>';
            mask.appendChild(box);
            document.body.appendChild(mask);
            var inp = box.querySelector('#kqpw');
            function done(v) {
                if (mask.parentNode) mask.parentNode.removeChild(mask);
                resolve(v);
            }
            box.querySelector('#kqpc').onclick = function () { done(null); };
            box.querySelector('#kqpo').onclick = function () { done((inp.value || '').trim() || null); };
            setTimeout(function () { try { inp.focus(); } catch (e) { } }, 80);
        });
    }

    function unlockShare(pos) {
        var s = ST.shares[pos];
        if (!s || !s.locked) return;
        askPassword().then(function (pw) {
            if (!pw) return;
            showToast('正在打开…');
            openShare(s.url, pw).then(function (sess) {
                return sess.walk(5000, 12).then(function (tree) {
                    var built = buildShares(s.i, s.url, sess, tree);
                    built.forEach(function (b) { b.pwd = pw; });
                    ST.shares.splice(pos, 1);
                    for (var i = 0; i < built.length; i++) ST.shares.splice(pos + i, 0, built[i]);
                    ST.cur = pos;
                    renderChips();
                    renderGrid();
                    showToast('已打开');
                });
            }).catch(function () {
                showToast('密码不对，或链接已失效');
            });
        });
    }

    /* ---------- 查看器 ---------- */
    var VW = { list: [], idx: 0, gen: 0 };

    function openViewer(list, idx) {
        VW.list = list;
        VW.idx = idx;
        if (document.getElementById('__kqView')) return;

        var root = document.createElement('div');
        root.id = '__kqView';
        root.innerHTML = '<div id="__kqVTop"><div class="kq-vx" id="__kqVx">\u2715</div>' +
            '<div class="kq-vn" id="__kqVn"></div><div class="kq-vx" id="__kqVd">\u2913</div></div>' +
            '<div id="__kqVHint">加载中…</div>' +
            '<div id="__kqVBot"><button id="__kqVdl">下载</button></div>';
        document.body.appendChild(root);
        root.querySelector('#__kqVx').onclick = closeViewer;
        root.querySelector('#__kqVd').onclick = function () {
            var it = VW.list[VW.idx];
            if (!it) return;
            showToast('正在保存…');
            saveEntry(it).then(function (m) {
                showToast(m === 'blob' ? '已保存' : '已交给浏览器');
            }).catch(function () { showToast('保存失败'); });
        };
        root.querySelector('#__kqVdl').onclick = root.querySelector('#__kqVd').onclick;

        bindViewerGestures(root);
        showViewerAt(idx);
    }

    function closeViewer() {
        var r = document.getElementById('__kqView');
        if (r && r.parentNode) r.parentNode.removeChild(r);
        VW.list = [];
    }

    function showViewerAt(idx) {
        var root = document.getElementById('__kqView');
        if (!root) return;
        if (idx < 0 || idx >= VW.list.length) return;
        VW.idx = idx;
        var it = VW.list[idx];
        var gen = ++VW.gen;

        var olds = root.querySelectorAll('img, video');
        for (var oi = 0; oi < olds.length; oi++) {
            var oe = olds[oi];
            try { if (oe.pause) oe.pause(); } catch (e) { }
            try { if (oe.src && oe.src.indexOf('blob:') === 0) URL.revokeObjectURL(oe.src); } catch (e) { }
            if (oe.parentNode) oe.parentNode.removeChild(oe);
        }
        var hint = root.querySelector('#__kqVHint');
        hint.style.display = 'block';
        hint.textContent = '加载中…';
        root.querySelector('#__kqVn').textContent = (idx + 1) + ' / ' + VW.list.length +
            (it.e.size ? '  ·  ' + bytesOf(it.e.size) : '');

        if (isVid(it.e)) {
            loadVideo(it, gen, root, hint);
        } else {
            loadImage(it, gen, root, hint);
        }
    }

    function loadImage(it, gen, root, hint) {
        it.s.downloadPath(it.e, it.e.name).then(function (u) {
            return fetchFileBytes(u, it.s);
        }).then(function (r) {
            if (gen !== VW.gen) return;
            var blob = r && r.ok ? r.blob : null;
            if (!blob || !blob.size) {
                hint.textContent = '这张图取不到（' + (r && r.why ? r.why : '未知') + '），可以点右上角下载';
                return;
            }
            var url;
            try { url = URL.createObjectURL(blob); } catch (e) { hint.textContent = '浏览器不支持预览'; return; }
            var img = document.createElement('img');
            img.src = url;
            img.onload = function () { if (gen === VW.gen) hint.style.display = 'none'; };
            img.onerror = function () { if (gen === VW.gen) hint.textContent = '这个格式浏览器解不了'; };
            root.appendChild(img);
            setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) { } }, 120000);
        }).catch(function () {
            if (gen === VW.gen) hint.textContent = '加载失败';
        });
    }

    function loadVideo(it, gen, root, hint) {
        // 跨站带不出 Cookie：直接把分享页在新标签打开，脚本在飞牛域内接管播放
        if (!isSameOrigin(it.s.origin)) {
            openUrl(playUrlOf(it.s, it.e));
            try { showToast('已在新标签打开播放'); } catch (e) { }
            try { closeViewer(); } catch (e) { }
            return;
        }
        var sz = it.e.size || 0;
        if (sz > 150 * 1024 * 1024) {
            hint.textContent = '文件太大（' + bytesOf(sz) + '，请点下方下载后播放';
            return;
        }
        hint.textContent = '正在取视频 ' + (sz ? bytesOf(sz) : '') + '…';

        var sameSide = isSameOrigin(it.s.origin);

        // 下载地址只认 Cookie —— <video src> 跨站发不出 Cookie，所以必须先把字节取回来
        it.s.downloadPath(it.e, it.e.name).then(function (u) {
            if (gen !== VW.gen) return;
            if (sameSide) return { same: true, url: u };
            return fetchFileBytes(u, it.s);
        }).then(function (r) {
            if (gen !== VW.gen) return;

            // 同源：直接把地址交给 video，边下边播、拖动进度、不占内存
            if (r && r.same) {
                var sv = document.createElement('video');
                sv.controls = true;
                sv.playsInline = true;
                sv.setAttribute('webkit-playsinline', 'true');
                sv.setAttribute('x5-playsinline', 'true');
                sv.setAttribute('preload', 'auto');
                sv.style.cssText = 'width:100%;height:100%;object-fit:contain;background:#000;';
                sv.src = r.url;
                sv.onloadedmetadata = function () {
                    if (gen !== VW.gen) return;
                    hint.style.display = 'none';
                };
                sv.onerror = function () {
                    if (gen !== VW.gen) return;
                    hint.style.display = 'block';
                    hint.textContent = '这个编码浏览器播不了，请点下方下载';
                };
                root.appendChild(sv);
                setTimeout(function () {
                    if (gen === VW.gen) { try { sv.play(); } catch (e) { } }
                }, 200);
                return;
            }

            if (gen !== VW.gen) return;
            if (!r || !r.ok || !r.blob || !r.blob.size) {
                hint.textContent = '取不到视频（' + (r && r.why ? r.why : '未知') + '），请点下方下载';
                return;
            }
            var bu;
            try { bu = URL.createObjectURL(r.blob); }
            catch (e) { hint.textContent = '视频太大，内存不够，请点下方下载'; return; }

            var v = document.createElement('video');
            v.controls = true;
            v.playsInline = true;
            v.setAttribute('webkit-playsinline', 'true');
            v.setAttribute('x5-playsinline', 'true');
            v.setAttribute('preload', 'auto');
            v.style.cssText = 'width:100%;height:100%;object-fit:contain;background:#000;';
            v.src = bu;
            v.onloadedmetadata = function () {
                if (gen !== VW.gen) return;
                hint.style.display = 'none';
            };
            v.onerror = function () {
                if (gen !== VW.gen) return;
                hint.style.display = 'block';
                hint.textContent = '这个编码浏览器播不了，请点下方下载';
            };
            root.appendChild(v);
            setTimeout(function () {
                if (gen === VW.gen) { try { v.play(); } catch (e) { } }
            }, 200);
        }).catch(function () {
            if (gen === VW.gen) hint.textContent = '取视频失败，请点下方下载';
        });
    }

    function bindViewerGestures(root) {
        var sx = 0, sy = 0, st = 0, moved = false;
        root.addEventListener('touchstart', function (e) {
            var t = e.touches[0];
            sx = t.clientX; sy = t.clientY; st = Date.now(); moved = false;
        }, { passive: true });
        root.addEventListener('touchmove', function (e) {
            var t = e.touches[0];
            if (Math.abs(t.clientY - sy) > 14 || Math.abs(t.clientX - sx) > 14) moved = true;
        }, { passive: true });
        root.addEventListener('touchend', function (e) {
            if (!moved) return;
            var t = e.changedTouches[0];
            var dx = t.clientX - sx, dy = t.clientY - sy, dt = Date.now() - st;
            if (dt > 900) return;
            if (Math.abs(dy) > 70 && Math.abs(dy) > Math.abs(dx) * 1.3) {
                showViewerAt(VW.idx + (dy < 0 ? 1 : -1));
            } else if (Math.abs(dx) > 90 && Math.abs(dx) > Math.abs(dy) * 1.3 && dx < 0) {
                closeViewer();
            }
        }, { passive: true });
    }

    /* ---------- 播放诊断 ---------- */
    function runDiag() {
        var s = currentShare();
        if (!s) { alert('先打开一个分享再诊断'); return; }
        if (s.locked) { alert('这个分享需要密码，先解锁再诊断'); return; }
        if (!s.media || !s.media.length) { alert('这个分享里没有文件'); return; }

        var e = s.media[0];
        var lines = [];
        lines.push('GM 通道: ' + (hasGM() ? '有' : '没有'));
        lines.push('分享: ' + (s.name || s.i) + '  文件 ' + s.media.length + ' 个');
        lines.push('测试: ' + String(e.name || '').slice(-28));
        lines.push('大小: ' + bytesOf(e.size || 0));

        s.downloadPath(e, e.name).then(function (u) {
            lines.push('地址: ' + u.slice(0, 76));
            return gmBytes(u, {
                'Cookie': s.sid + '=' + s.token,
                'user-agent': UA,
                'Range': 'bytes=0-4095'
            }, 20000);
        }).then(function (r) {
            lines.push('结果: ok=' + r.ok + ' status=' + r.status + ' via=' + r.via);
            if (r.why) lines.push('原因: ' + r.why);
            if (r.blob) {
                lines.push('字节: ' + r.blob.size);
                return r.blob.slice(0, 64).arrayBuffer().then(function (ab) {
                    var bytes = new Uint8Array(ab);
                    lines.push('头部: ' + hexHead(bytes, 16));
                    lines.push('像媒体: ' + (looksLikeMedia(bytes) ? '是' : '不是'));
                    return lines;
                });
            }
            return lines;
        }).catch(function (err) {
            lines.push('异常: ' + (err && err.message ? err.message : err));
            return lines;
        }).then(function (out) {
            out.push('--- 日志 ---');
            out = out.concat(KQ_DIAG.log.slice(-10));
            alert(out.join('\n'));
        });
    }

    /* ---------- 密码层（设置 / 下载共用） ---------- */
    var SET_PWD = '0000';
    var SET_OK = false;

    function askPwd(opts, onOk) {
        if (typeof opts === 'function') { onOk = opts; opts = {}; }
        opts = opts || {};
        var want = opts.pwd || SET_PWD;
        var title = opts.title || '密码';
        var sub = opts.sub || '输入密码才能进设置';
        var onBad = opts.onBad || null;
        if (document.getElementById('__kqPwd')) return;
        var ov = document.createElement('div');
        ov.id = '__kqPwd';
        ov.style.cssText = 'position:fixed;inset:0;z-index:2147483550;background:rgba(0,0,0,.6);' +
            'display:flex;align-items:center;justify-content:center;padding:24px;';
        var card = document.createElement('div');
        card.style.cssText = 'width:100%;max-width:300px;background:#171a21;border-radius:16px;padding:18px 16px 14px;' +
            'color:#e9e6dd;box-shadow:0 12px 40px rgba(0,0,0,.5);font-family:' + FONT + ';';
        card.innerHTML =
            '<div style="font-size:15px;font-weight:600;margin-bottom:4px">' + title + '</div>' +
            '<div style="font-size:12px;color:#8b8f9a;margin-bottom:12px">' + sub + '</div>' +
            '<input id="__kqPwdIn" type="password" inputmode="numeric" maxlength="8" ' +
            'style="width:100%;box-sizing:border-box;padding:12px;border-radius:10px;border:1px solid #2b303b;' +
            'background:#1b1f27;color:#fff;font-size:17px;letter-spacing:5px;text-align:center;outline:none">' +
            '<div style="display:flex;gap:8px;margin-top:12px">' +
            '<button id="__kqPwdNo" style="flex:1;padding:11px;border-radius:10px;border:none;background:#232833;color:#cdd2dc;font-size:14px">取消</button>' +
            '<button id="__kqPwdOk" style="flex:1;padding:11px;border-radius:10px;border:none;background:#c9a227;color:#191307;font-size:14px;font-weight:600">确定</button>' +
            '</div>';
        ov.appendChild(card);
        (document.getElementById('__kqDir') || document.body).appendChild(ov);

        var inp = document.getElementById('__kqPwdIn');
        setTimeout(function () { try { inp.focus(); } catch (e) { } }, 80);

        function close() { if (ov.parentNode) ov.parentNode.removeChild(ov); }
        function submit() {
            var v = (inp.value || '').trim();
            if (v === want) { close(); if (onOk) onOk(); return; }
            inp.value = '';
            var line = '';
            if (onBad) { try { line = onBad() || ''; } catch (e) { } }
            if (!line) line = '密码不对';
            try { showToast(line); } catch (e) { }
        }
        document.getElementById('__kqPwdOk').onclick = submit;
        document.getElementById('__kqPwdNo').onclick = close;
        inp.onkeydown = function (e) { if (e.keyCode === 13) submit(); };
        ov.onclick = function (e) { if (e.target === ov) close(); };
    }

    /* ---------- 下载锁 ---------- */
    var DL_PWD = '2048';
    var DL_OK = false;
    var DL_TAUNT = [
        '不充值，怎么变强？',
        '人不美，想得倒挺美。',
        '想白拿？先过我这关。',
        '白嫖有风险，输密码需谨慎。',
        '密码都记不住，还想变强？',
        '梦里啥都有，就是没这个密码。',
        '手速挺快，可惜密码不认手速。',
        '白嫖也是要门槛的，朋友。',
        '心比天高，手比纸糊。',
        '这波操作，充值都救不了你。',
        '想得美可以，密码得对。',
        '免费的东西，往往最贵——比如再来一次。'
    ];

    function tauntLine() {
        return DL_TAUNT[(Math.random() * DL_TAUNT.length) | 0];
    }

    function withDl(go) {
        if (DL_OK) { go(); return; }
        askPwd({
            pwd: DL_PWD,
            title: '下载密码',
            sub: '输入密码才能下载',
            onBad: function () { return tauntLine(); }
        }, function () { DL_OK = true; go(); });
    }

    /* ---------- 设置 ---------- */
    function renderSettings() {
        var body = document.getElementById('__kqBody');
        if (!body) return;
        var manual = [];
        try { manual = JSON.parse(lsGet(K_MANUAL, '[]')) || []; } catch (e) { manual = []; }
        var mHtml = '';
        if (manual.length) {
            mHtml = manual.map(function (m, i) {
                return '<div style="display:flex;gap:8px;align-items:center;margin-bottom:8px">' +
                    '<div style="flex:1;min-width:0;font-size:12px;color:#b9bec8;word-break:break-all">' +
                    esc(m.name || ('手动 ' + (i + 1))) + '<br><span style="color:#6f747e;font-size:11px">' + esc(m.url) + '</span></div>' +
                    '<button class="kq-hb" data-del="' + i + '" style="background:#3a2426;color:#e0806a">\u2715</button></div>';
            }).join('');
        } else {
            mHtml = '<div class="kq-note">还没有手动添加的分享</div>';
        }

        body.innerHTML =
            '<div class="kq-row"><div class="kq-lab">显示</div>' +
            '<div style="display:flex;align-items:center;gap:10px;padding:10px 11px;background:#1b1f27;border-radius:10px">' +
            '<span style="flex:1;font-size:13px">卡片显示文件名</span>' +
            '<input type="checkbox" id="kqShowName" style="width:20px;height:20px"' +
            (lsGet(K_SHOWNAME, '0') === '1' ? ' checked' : '') + '></div>' +
            '<div class="kq-note">默认不显示文件名，只留缩略图和大小，和 App 版一致。</div></div>' +

            '<div class="kq-row"><div class="kq-lab">画质</div>' +
            '<div style="display:flex;align-items:center;gap:10px;padding:10px 11px;background:#1b1f27;border-radius:10px">' +
            '<span style="flex:1;font-size:13px">高清缩略图（绕过浏览器压缩）</span>' +
            '<input type="checkbox" id="kqThumbHd" style="width:20px;height:20px"' +
            (lsGet(K_HD, '1') === '1' ? ' checked' : '') + '></div>' +
            '<div class="kq-note">开启后缩略图走本地解码显示原图，浏览器自带的省流/降质不会再生效；流量会多一些。</div>' +
            '<button class="kq-btn" id="kqThumbDiag" style="margin-top:8px">缩略图诊断</button></div>' +

            '<div class="kq-row"><div class="kq-lab">播放诊断</div>' +
            '<button class="kq-btn" id="kqDiag">测一下取字节</button>' +
            '<div class="kq-note">视频播不了时点这个，会尝试取一个视频的开头并弹出结果，把弹窗内容发我就能定位。</div></div>' +

            '<div class="kq-row"><div class="kq-lab">缓存</div>' +
            '<button class="kq-btn" id="kqClearThumb">清空缩略图缓存</button></div>' +

            '<div class="kq-note" style="text-align:center;color:#5f646e">快乐源泉 ' + VERSION + '</div>';

        var delBtns = body.querySelectorAll('[data-del]');
        for (var i = 0; i < delBtns.length; i++) {
            delBtns[i].onclick = function () {
                var idx = parseInt(this.getAttribute('data-del'), 10);
                var arr = [];
                try { arr = JSON.parse(lsGet(K_MANUAL, '[]')) || []; } catch (e) { arr = []; }
                arr.splice(idx, 1);
                lsSet(K_MANUAL, JSON.stringify(arr));
                renderSettings();
                resync();
            };
        }
        body.querySelector('#kqThumbHd').onchange = function () {
            lsSet(K_HD, this.checked ? '1' : '0');
            renderGrid();
        };
        body.querySelector('#kqThumbDiag').onclick = function () {
            var g = document.getElementById('kqdGrid');
            var im = g ? g.querySelector('img') : null;
            if (!im) { showToast('先打开一个目录'); return; }
            var b = im.getBoundingClientRect();
            var txt = '显示 ' + Math.round(b.width) + '×' + Math.round(b.height) + '\n' +
                '原图 ' + (im.naturalWidth || 0) + '×' + (im.naturalHeight || 0) + '\n' +
                'DPR ' + (window.devicePixelRatio || 1) + '\n' +
                '地址 ' + (im.src || '').replace(/^.*size=/, 'size=');
            alert(txt);
        };
        body.querySelector('#kqShowName').onchange = function () {
            lsSet(K_SHOWNAME, this.checked ? '1' : '0');
            renderGrid();
        };
        body.querySelector('#kqDiag').onclick = function () { runDiag(); };
        body.querySelector('#kqClearThumb').onclick = function () {
            for (var k in TH.urls) {
                var u = TH.urls[k];
                if (u && u.indexOf('blob:') === 0) { try { URL.revokeObjectURL(u); } catch (e) { } }
            }
            TH.urls = {}; TH.order = [];
            showToast('已清空');
            renderGrid();
        };
    }

    /* ---------- 主面板 ---------- */
    function openPanel() {
        if (document.getElementById('__kqMask')) return;
        injectCss();

        var mask = document.createElement('div');
        mask.id = '__kqMask';

        var sheet = document.createElement('div');
        sheet.id = '__kqSheet';
        sheet.innerHTML =
            '<div id="__kqGrip"></div>' +
            '<div id="__kqHead"><div id="__kqTitle">快乐源泉 <span style="font-size:10px;color:#8b8f9a;font-weight:400">v' + VERSION + '</span></div>' +
            '<div id="__kqMeta"></div>' +
            '<button class="kq-hb" id="__kqSetBtn">\u2699</button>' +
            '<button class="kq-hb" id="__kqClose">\u2715</button></div>' +
            '<div id="__kqBody" style="display:flex;flex-direction:column">' +
            '<div id="__kqGrid"></div>' +
            '</div>';

        mask.appendChild(sheet);
        document.body.appendChild(mask);

        function close() {
            sheet.classList.remove('on');
            mask.classList.remove('on');
            setTimeout(function () { if (mask.parentNode) mask.parentNode.removeChild(mask); }, 300);
        }
        mask.addEventListener('click', function (e) { if (e.target === mask) close(); });
        sheet.querySelector('#__kqClose').onclick = close;

        sheet.querySelector('#__kqSetBtn').onclick = function () {
            var body = document.getElementById('__kqBody');
            if (body.getAttribute('data-mode') === 'set') {
                body.removeAttribute('data-mode');
                body.innerHTML = '<div id="__kqGrid"></div>';
                renderGrid();
                return;
            }
            body.setAttribute('data-mode', 'set');
            renderSettings();
        };

        function upTo(el, sel) {
            var n = el;
            while (n && n.nodeType === 1) {
                if (n.matches && n.matches(sel)) return n;
                n = n.parentNode;
            }
            return null;
        }

        function tapRow(row) {
            if (!row) return;
            var href = row.getAttribute('data-href');
            if (!href) return;
            if (row.__kqTap && Date.now() - row.__kqTap < 800) return;
            row.__kqTap = Date.now();
            openUrl(href);
        }
        function onGridTap(e) {
            tapRow(upTo(e.target, '.kq-ent') || upTo(e.target, '.kq-row'));
        }
        (function bindTap(body) {
            body.addEventListener('click', onGridTap);
            var t0 = null;
            body.addEventListener('touchstart', function (e) {
                if (e.touches && e.touches.length === 1) {
                    var t = e.touches[0];
                    t0 = { x: t.clientX, y: t.clientY, t: Date.now() };
                }
            }, { passive: true });
            body.addEventListener('touchmove', function (e) {
                if (!t0 || !e.touches || !e.touches[0]) return;
                var t = e.touches[0];
                var d = Math.max(Math.abs(t.clientX - t0.x), Math.abs(t.clientY - t0.y));
                if (d > (t0.d || 0)) t0.d = d;
            }, { passive: true });
            body.addEventListener('touchend', function (e) {
                var s0 = t0; t0 = null;
                if (!s0) return;
                var t = e.changedTouches && e.changedTouches[0];
                if (!t) return;
                if ((s0.d || 0) > 26) return;
                if (Date.now() - s0.t > 1300) return;
                tapRow(upTo(t.target, '.kq-ent') || upTo(t.target, '.kq-row'));
            }, { passive: true });
        })(sheet.querySelector('#__kqBody'));

        mask.offsetHeight;
        mask.classList.add('on');
        sheet.classList.add('on');

        renderGrid();
        setMeta('就绪');

        if (!ST.entries || !ST.entries.length) resync();
    }

    /** 列出当前分享下的所有文件夹，点击就用浏览器打开对应目录页 */
    function openDirList() {
        var s = currentShare();
        if (!s || !s.session) { showToast('先打开一个分享'); return; }
        var dirs = (s.all || []).filter(function (e) { return e.isDir; });
        var old = document.getElementById('__kqDirList');
        if (old && old.parentNode) old.parentNode.removeChild(old);
        var box = document.createElement('div');
        box.id = '__kqDirList';
        box.style.cssText = 'position:fixed;inset:0;z-index:2147483640;background:rgba(0,0,0,.72);' +
            'display:flex;align-items:flex-end;';
        var inner = '<div style="width:100%;max-height:74vh;overflow:auto;background:#16181d;color:#e8e9ee;' +
            'border-radius:14px 14px 0 0;padding:12px 12px 16px;font:13px/1.5 sans-serif">' +
            '<div style="display:flex;align-items:center;gap:8px;margin-bottom:8px">' +
            '<b style="flex:1">' + esc(s.name) + ' · 目录</b>' +
            '<span id="__kqDirClose" style="padding:5px 12px;border-radius:13px;background:#23262d">关闭</span>' +
            '</div>';
        if (!dirs.length) {
            inner += '<div style="color:#8d929c;padding:14px 0">这个分享只有根目录</div>';
        } else {
            dirs.forEach(function (d, i) {
                var href = dirHref(s.session, d.path, d.fileId, d.name);
                inner += '<div data-href="' + esc(href) + '" style="padding:10px 4px;border-bottom:1px solid #23262d;' +
                    'display:flex;align-items:center;gap:8px">' +
                    '<span style="font-size:16px">\uD83D\uDCC1</span>' +
                    '<span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' +
                    esc(d.path.replace(/^\//, '')) + '</span>' +
                    '<span style="color:#3a6df0;font-size:12px">打开</span></div>';
            });
        }
        inner += '</div>';
        box.innerHTML = inner;
        document.body.appendChild(box);
        box.onclick = function (e) {
            if (e.target === box || e.target.id === '__kqDirClose') {
                box.parentNode.removeChild(box);
                return;
            }
            var row = upNode(e.target, '[data-href]');
            if (row) {
                openUrl(row.getAttribute('data-href'));
                box.parentNode.removeChild(box);
            }
        };
    }

    function setMeta(t) {
        var m = document.getElementById('__kqMeta');
        if (m) m.textContent = t;
    }

    function resync() {
        var body = document.getElementById('__kqBody');
        if (body && body.getAttribute('data-mode') === 'set') {
            body.removeAttribute('data-mode');
            body.innerHTML = '<div id="__kqGrid"></div>';
        }
        var grid = document.getElementById('__kqGrid');
        if (grid) grid.innerHTML = '<div id="__kqEmpty">\u6B63\u5728\u8BFB\u6E05\u5355\u2026</div>';
        ST.entries = [];
        setMeta('\u8BFB\u6E05\u5355\u2026');

        var manual = manualEntries();
        syncTxt(true).then(function (links) {
            var seen = {}, merged = [];
            manual.concat(links || []).forEach(function (l) {
                var u = String((l && l.url) || '').trim();
                if (!u || seen[u]) return;
                seen[u] = 1;
                merged.push(l);
            });
            links = merged;
            ST.entries = links.map(function (l, i) {
                return {
                    url: l.url,
                    pwd: l.pwd || '',
                    label: l.label || ('\u5206\u4EAB ' + (i + 1)),
                    name: '',
                    locked: false,
                    session: null
                };
            });
            if (!ST.entries.length) {
                setMeta('\u6E05\u5355\u4E3A\u7A7A');
                renderGrid();
                var g0 = document.getElementById('__kqGrid');
                if (g0) {
                    g0.innerHTML = '<div id="__kqEmpty">\u6E05\u5355\u91CC\u6CA1\u6709\u5206\u4EAB\u94FE\u63A5' +
                        '<br><span style="font-size:11.5px;color:#6f747e">\u70B9\u53F3\u4E0A \u2699 \u586B\u5199\u6E05\u5355\u5730\u5740</span></div>';
                }
                return;
            }
            setMeta('\u5171 ' + ST.entries.length + ' \u4E2A\u5206\u4EAB');
            renderGrid();

            // 名称异步补全：成功一个刷一次，失败就保留清单里的原名
            poolMap(ST.entries, 3, function (en) {
                return openShare(en.url, en.pwd).then(function (sess) {
                    en.session = sess;
                    en.name = (sess.shareName || '').trim();
                    renderGrid();
                }).catch(function (e) {
                    if (e && e.needPwd) { en.locked = true; renderGrid(); }
                });
            });
        }).catch(function (e) {
            setMeta('\u6E05\u5355\u8BFB\u53D6\u5931\u8D25');
            var g = document.getElementById('__kqGrid');
            if (g) {
                g.innerHTML = '<div id="__kqEmpty">\u6E05\u5355\u8BFB\u53D6\u5931\u8D25\uFF1A' +
                    esc((e && e.message) || '\u672A\u77E5\u9519\u8BEF') +
                    '<br><span style="font-size:11.5px;color:#6f747e">\u70B9\u8FD9\u91CC\u91CD\u8BD5</span></div>';
                var em = document.getElementById('__kqEmpty');
                if (em) em.onclick = resync;
            }
        });
    }

    function applyCookies() {
        for (var i = 0; i < ST.shares.length; i++) {
            var s = ST.shares[i];
            if (s.session && s.session.token) setShareCookie(s.session.sid, s.session.token);
        }
    }

    function togglePanel() {
        var mask = document.getElementById('__kqMask');
        if (mask) {
            var sheet = document.getElementById('__kqSheet');
            mask.classList.remove('on');
            if (sheet) sheet.classList.remove('on');
            setTimeout(function () { if (mask.parentNode) mask.parentNode.removeChild(mask); }, 300);
            return;
        }
        openPanel();
    }

    /* ============================================================
       十二、悬浮球
    ============================================================ */
    var ICON = '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="#fff" stroke-width="1.9" ' +
        'stroke-linecap="round" stroke-linejoin="round">' +
        '<rect x="3.2" y="3.2" width="7.4" height="7.4" rx="1.6"></rect>' +
        '<rect x="13.4" y="3.2" width="7.4" height="7.4" rx="1.6"></rect>' +
        '<rect x="3.2" y="13.4" width="7.4" height="7.4" rx="1.6"></rect>' +
        '<path d="M13.4 17.1h7.4M17.1 13.4v7.4"></path></svg>';

    function mount() {
        if (!document.body || document.getElementById('__kqBtn')) return;
        injectCss();

        var wrap = document.createElement('div');
        wrap.id = '__kqBtn';
        wrap.innerHTML = '<div class="b">' + ICON + '</div><div class="t">快乐源泉</div>';

        var pos = null;
        try { pos = JSON.parse(lsGet(K_POS, 'null')); } catch (e) { pos = null; }
        if (pos && typeof pos.t === 'number') {
            wrap.style.top = pos.t + 'px';
            wrap.style.left = pos.l + 'px';
            wrap.style.right = 'auto';
        }
        document.body.appendChild(wrap);

        var start = null, moved = false, lastToggle = 0;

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
            var L = Math.max(0, Math.min(start.l + dx, (document.documentElement.clientWidth || 360) - 66));
            var T = Math.max(0, Math.min(start.t + dy, (document.documentElement.clientHeight || 640) - 84));
            wrap.style.left = L + 'px';
            wrap.style.top = T + 'px';
            wrap.style.right = 'auto';
        }
        function onUp() {
            if (!start) return;
            if (!moved) { toggleQuiet(); start = null; return; }
            var r = wrap.getBoundingClientRect();
            lsSet(K_POS, JSON.stringify({ l: Math.round(r.left), t: Math.round(r.top) }));
            start = null;
        }
        function hit(x, y) {
            var r = wrap.getBoundingClientRect();
            return x >= r.left - 4 && x <= r.right + 4 && y >= r.top - 4 && y <= r.bottom + 4;
        }

        window.addEventListener('touchstart', function (e) {
            var t = e.touches && e.touches[0];
            if (!t || !hit(t.clientX, t.clientY)) return;
            onDown(t.clientX, t.clientY);
            if (e.cancelable) e.preventDefault();
        }, { capture: true, passive: false });

        window.addEventListener('touchmove', function (e) {
            if (!start) return;
            var t = e.touches && e.touches[0];
            if (!t) return;
            onMove(t.clientX, t.clientY);
            if (moved && e.cancelable) e.preventDefault();
        }, { capture: true, passive: false });

        window.addEventListener('touchend', function () {
            if (!start) return;
            onUp();
        }, { capture: true });

        window.addEventListener('click', function (e) {
            if (!hit(e.clientX, e.clientY)) return;
            e.preventDefault();
            e.stopPropagation();
            if (!moved) toggleQuiet();
        }, { capture: true });
    }

    /* ============================================================
       十三、在线更新
    ============================================================ */
    var UPD_BASES = [
        'https://tianxinshanbian.github.io/via-scripts',
        'https://cdn.jsdelivr.net/gh/tianxinshanbian/via-scripts@main'
    ];
    var UPD_FILE = 'version-kuaile.js';
    var UPD_MARK = '__VIA_UPD_KUAILE';
    var UPD_INSTALL = 'https://tianxinshanbian.github.io/via-scripts/kuaile-yuanquan.user.js';
    var LS_UPD_AT = 'kl_ver_check_at';
    var CHECK_GAP = 12 * 60 * 60 * 1000;

    function isNewer(a, b) {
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
        var done = false;
        function fin(v) { if (done) return; done = true; cb(v); }
        var tm = setTimeout(function () { fin(null); }, ms);
        try {
            fetch(url, { cache: 'no-store', credentials: 'omit' })
                .then(function (r) { return r.ok ? r.json() : null; })
                .then(function (o) { clearTimeout(tm); fin(o || null); })
                .catch(function () { clearTimeout(tm); fin(null); });
        } catch (e) { clearTimeout(tm); fin(null); }
    }

    function loadMetaScript(url, ms, cb) {
        var done = false;
        function fin(v) { if (done) return; done = true; cb(v); }
        try { window[UPD_MARK] = null; } catch (e) { }
        var s = document.createElement('script');
        var tm = setTimeout(function () { fin(window[UPD_MARK] || null); }, ms);
        s.onload = function () { clearTimeout(tm); fin(window[UPD_MARK] || null); };
        s.onerror = function () { clearTimeout(tm); fin(null); };
        s.src = url;
        (document.head || document.documentElement).appendChild(s);
    }

    function loadMeta(cb) {
        var i = 0;
        function next() {
            if (i >= UPD_BASES.length) { cb(null); return; }
            var base = UPD_BASES[i++];
            var jsonUrl = base + '/' + UPD_FILE.replace(/\.js$/i, '.json') + '?t=' + Date.now();
            fetchJson(jsonUrl, 3500, function (o) {
                if (o && o.version) { cb(o); return; }
                loadMetaScript(base + '/' + UPD_FILE + '?t=' + Date.now(), 3500, function (o2) {
                    if (o2 && o2.version) cb(o2); else next();
                });
            });
        }
        next();
    }

    function showUpdateBar(meta) {
        if (document.getElementById('__kqUpd')) return;
        var bar = document.createElement('div');
        bar.id = '__kqUpd';
        bar.style.cssText = 'position:fixed;left:12px;right:12px;bottom:16px;z-index:2147483645;' +
            'display:flex;align-items:center;gap:10px;padding:11px 14px;border-radius:12px;' +
            'background:rgba(26,29,36,.97);color:#f2efe6;box-shadow:0 6px 22px rgba(0,0,0,.45);' +
            'font:13px/1.45 ' + FONT + ';border:1px solid rgba(201,162,39,.35);';

        var t = document.createElement('div');
        t.style.cssText = 'flex:1;min-width:0;';
        t.innerHTML = '<b>快乐源泉有新版本 v' + esc(meta.version) + '</b>' +
            '<span style="color:#9aa0aa;margin-left:6px">当前 ' + VERSION + '</span>';

        var go = document.createElement('a');
        go.href = meta.url || UPD_INSTALL;
        go.textContent = '立即更新';
        go.style.cssText = 'flex:none;color:#ffd479;font-weight:600;text-decoration:none;' +
            'padding:7px 12px;border:1px solid rgba(255,212,121,.35);border-radius:8px;';

        var x = document.createElement('span');
        x.textContent = '\u00d7';
        x.style.cssText = 'flex:none;padding:7px 8px;color:#9aa0aa;font-size:16px;line-height:1;';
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
                if (!isNewer(m.version, VERSION)) return;
                showUpdateBar(m);
            });
        } catch (e) { }
    }

    /* ============================================================
       十四、启动
    ============================================================ */
    var HOST = location.hostname || '';
    var PROTO = location.protocol || '';
    // 只要不是空地址、不是 about:/chrome: 之类，就挂上入口
    var RUNNABLE = (PROTO === 'http:' || PROTO === 'https:' || PROTO === 'file:' || PROTO === '');
    if (!RUNNABLE) return;
    if (/^(chrome|about|edge|view-source)/i.test(PROTO)) return;

    /** 被父页面用 iframe 嵌进来时，只做一件事：把这个文件播出来 */
    function enterEmbed() {
        var q;
        try { q = new URLSearchParams(location.search); } catch (e) { return false; }
        if (!q) return false;
        var isPlay = q.get('kqplay') === '1';
        var isDl = q.get('kqdl') === '1';
        var isView = q.get('kqview') === '1';
        if (!isPlay && !isDl && !isView) return false;

        var entryPath = q.get('kqp') || '';
        var entryFid = Number(q.get('kqf') || 0);
        var entryName = q.get('kqn') || '';
        if (!entryPath) return true;

        var mm = String(location.pathname || '').match(/^(.*\/s\/[0-9A-Za-z]{8,})/);
        var shareUrl = location.origin + (mm ? mm[1] : '');
        if (!mm) return true;

        // 把原页面藏掉，只留我们的播放层
        try {
            var st = document.createElement('style');
            st.textContent = 'html,body{background:#000 !important;margin:0 !important;overflow:hidden !important;}' +
                'body > *:not(#__kqEmbed):not(#__kqPwd){display:none !important;}';
            (document.head || document.documentElement).appendChild(st);
            var kids = document.body.children;
            for (var i = kids.length - 1; i >= 0; i--) {
                if (kids[i].id === '__kqEmbed') continue;
                kids[i].style.setProperty('display', 'none', 'important');
            }
        } catch (e) { }

        var layer = document.createElement('div');
        layer.id = '__kqEmbed';
        layer.style.cssText = 'position:fixed;inset:0;background:#000;z-index:2147483600;' +
            'display:flex;align-items:center;justify-content:center;';
        layer.innerHTML = '<div id="__kqEmbHint" style="color:#9aa0aa;font:13px/1.6 sans-serif;text-align:center;padding:20px">正在打开…</div>' +
            '<div id="__kqEmbBar" style="position:fixed;left:8px;top:8px;z-index:9;display:flex;gap:8px">' +
            '<span id="__kqEmbClose" style="padding:7px 13px;border-radius:15px;background:rgba(0,0,0,.55);color:#fff;font:12.5px/1 sans-serif">关闭</span>' +
            '<span id="__kqEmbNew" style="padding:7px 13px;border-radius:15px;background:rgba(0,0,0,.55);color:#fff;font:12.5px/1 sans-serif">新标签</span>' +
            '</div>';
        document.body.appendChild(layer);
        try {
            document.getElementById('__kqEmbClose').onclick = function () {
                if (history.length > 1) history.back();
                else { try { window.close(); } catch (e) { } }
            };
            document.getElementById('__kqEmbNew').onclick = function () { openUrl(location.href); };
        } catch (e) { }

        function fail(msg) {
            var h = document.getElementById('__kqEmbHint');
            if (h) h.textContent = msg;
            try { parent.postMessage({ kq: 'playfail' }, '*'); } catch (e) { }
        }

        if (isView) {
            openShare(shareUrl).then(function (sess) {
                var im = document.createElement('img');
                im.style.cssText = 'max-width:100%;max-height:100%;object-fit:contain;display:block;';
                im.src = sess.thumbUrl({ path: entryPath, fileId: entryFid, name: entryName }, 'big');
                var h = document.getElementById('__kqEmbHint');
                if (h) h.remove();
                layer.style.cursor = 'zoom-out';
                layer.onclick = function () {
                    if (history.length > 1) history.back(); else { try { window.close(); } catch (e) { } }
                };
                layer.appendChild(im);
            }).catch(function () {
                fail('这张图打不开，这个分享可能需要密码');
            });
            return true;
        }

        if (isDl) {
            var dh = document.getElementById('__kqEmbHint');
            if (dh) dh.textContent = '正在准备下载…';
            openShare(shareUrl).then(function (sess) {
                return sess.downloadPath({
                    path: entryPath, fileId: entryFid, name: entryName
                }, entryName);
            }).then(function (u) {
                if (!aDownload(u, entryName)) { openUrl(u); }
                var h = document.getElementById('__kqEmbHint');
                if (h) h.textContent = '已开始下载：' + entryName;
            }).catch(function () {
                fail('下载失败，这个分享可能需要密码');
            });
            return true;
        }

        openShare(shareUrl).then(function (sess) {
            return sess.downloadPath({
                path: entryPath, fileId: entryFid, name: entryName
            }, entryName);
        }).then(function (u) {
            var v = document.createElement('video');
            v.controls = true;
            v.playsInline = true;
            v.setAttribute('webkit-playsinline', 'true');
            v.setAttribute('x5-playsinline', 'true');
            v.setAttribute('preload', 'auto');
            v.style.cssText = 'width:100%;height:100%;object-fit:contain;background:#000;';

            var ok = false;
            var tm = setTimeout(function () {
                if (ok) return;
                fail('加载超时，可能是这个分享需要密码，或浏览器拦了跨站 Cookie');
            }, 9000);

            v.onloadedmetadata = function () {
                ok = true;
                clearTimeout(tm);
                var h = document.getElementById('__kqEmbHint');
                if (h) h.remove();
            };
            v.onerror = function () {
                clearTimeout(tm);
                if (!ok) fail('这个编码播不了，可点「新标签」用原生播放器看');
            };
            v.src = u;
            document.body.appendChild(layer);
            layer.appendChild(v);
            setTimeout(function () { try { v.play(); } catch (e) { } }, 200);
        }).catch(function () {
            fail('打不开，这个分享可能需要密码');
        });
        return true;
    }


    /* ============================================================
       目录页注入：浏览器直接打开分享目录链接，脚本把原生界面换成缩略图墙
    ============================================================ */
    function upNode(el, sel) {
        var n = el;
        while (n && n.nodeType === 1) {
            if (n.matches && n.matches(sel)) return n;
            n = n.parentNode;
        }
        return null;
    }

    function parentOf(p) {
        var t = String(p || '').replace(/\/+$/, '');
        var i = t.lastIndexOf('/');
        return i <= 0 ? '' : t.slice(0, i);
    }

    function dirHref(sess, path, fid, name) {
        return sess.origin + '/s/' + sess.sid + '?kqdir=1' +
            '&kqp=' + encodeURIComponent(path || '') +
            '&kqf=' + encodeURIComponent(fid || 0) +
            '&kqn=' + encodeURIComponent(name || '');
    }

    function dirSelfUrl(path, fid, name) {
        return location.origin + location.pathname + '?kqdir=1' +
            '&kqp=' + encodeURIComponent(path || '') +
            '&kqf=' + encodeURIComponent(fid || 0) +
            '&kqn=' + encodeURIComponent(name || '');
    }


    /* ============================================================
       诊断页：?kqdiag=1 —— 手机上用它看脚本到底卡在哪一步
    ============================================================ */
    function enterDiag() {
        var q;
        try { q = new URLSearchParams(location.search); } catch (e) { return false; }
        if (q.get('kqdiag') !== '1') return false;

        var box = document.createElement('div');
        box.id = '__kqDiag';
        box.style.cssText = 'position:fixed;inset:0;z-index:2147483600;background:#0f1013;color:#e8e9ee;' +
            'font:13px/1.6 -apple-system,"PingFang SC",sans-serif;padding:14px;overflow:auto;';
        var ua = String(navigator.userAgent || '');
        var lines = [
            '版本：v' + VERSION,
            '页面：' + location.href,
            '域名：' + location.host,
            'GM_xmlhttpRequest：' + (typeof GM_xmlhttpRequest),
            'GM_openInTab：' + (typeof GM_openInTab),
            'fetch：' + (typeof fetch),
            'IntersectionObserver：' + (typeof IntersectionObserver),
            'localStorage：' + (function () { try { localStorage.setItem('__kqt', '1'); localStorage.removeItem('__kqt'); return 'ok'; } catch (e) { return 'blocked'; } })(),
            'UA：' + ua.slice(0, 120)
        ];
        var html = '<div style="font-size:15px;font-weight:600;margin-bottom:10px">\u5FEB\u4E50\u6E90\u6CC9 \u8BCA\u65AD</div>';
        lines.forEach(function (t) {
            html += '<div style="padding:4px 0;border-bottom:1px solid #1e222a;word-break:break-all">' + esc(t) + '</div>';
        });
        html += '<div style="margin-top:14px"><button id="kqDg1" class="kq-dgbtn">\u6D4B\u8BD5\u8BFB\u6E05\u5355</button></div>' +
            '<pre id="kqDgOut" style="margin-top:10px;padding:10px;background:#15181e;border-radius:8px;' +
            'font-size:11.5px;line-height:1.6;white-space:pre-wrap;word-break:break-all;color:#9fd3a0">(\u70B9\u4E0A\u9762\u6309\u94AE)</pre>' +
            '<style>.kq-dgbtn{padding:9px 16px;border-radius:14px;border:none;background:#3a6df0;color:#fff;font-size:13px}</style>';
        box.innerHTML = html;
        document.body.appendChild(box);

        document.getElementById('kqDg1').onclick = function () {
            var out = document.getElementById('kqDgOut');
            out.textContent = '\u8BFB\u53D6\u4E2D\u2026';
            var list = srcList();
            if (!list.length) { out.textContent = '\u6E05\u5355\u4E3A\u7A7A'; return; }
            var url = list[0].url;
            out.textContent = '\u6E05\u5355\uFF1A' + url + '\n\u8BF7\u6C42\u4E2D\u2026';
            openShare(url, list[0].pwd).then(function (sess) {
                return sess.list('', 0).then(function (items) {
                    out.textContent = '\u2713 \u6210\u529F\n\u5206\u4EAB\uFF1A' + (sess.shareName || sess.sid) +
                        '\n\u6587\u4EF6\u6570\uFF1A' + items.length +
                        '\n\u524D 5 \u9879\uFF1A\n' + items.slice(0, 5).map(function (i) {
                            return (i.isDir ? '[\u76EE\u5F55] ' : '[文件] ') + i.name;
                        }).join('\n');
                });
            }).catch(function (err) {
                out.textContent = '\u2717 \u5931\u8D25\n' + (err && (err.message || err)) +
                    '\n\n\u5982\u679C\u62A5 CORS/fetch \u7C7B\u9519\u8BEF\uFF0C\u8BF4\u660E\u8DE8\u7AD9\u8BF7\u6C42\u88AB\u680F\uFF0C' +
                    '\u9700\u8981\u5728\u5BD2/5ddd \u57DF\u5185\u6253\u5F00\u624D\u80FD\u8BFB\u3002';
            });
        };
        return true;
    }

    function enterDir() {
        var q;
        try { q = new URLSearchParams(location.search); } catch (e) { return false; }
        if (q.get('kqdir') !== '1') return false;
        var mm = String(location.pathname || '').match(/^(.*\/s\/[0-9A-Za-z]{8,})/);
        if (!mm) return false;

        var shareUrl = location.origin + mm[1];
        var st = {
            path: q.get('kqp') || '',
            fid: Number(q.get('kqf') || 0),
            name: q.get('kqn') || '',
            sess: null, items: [], all: [], sel: {}, gen: 0
        };

        var style = document.createElement('style');
        style.textContent =
            'html,body{background:#0f1013 !important;margin:0 !important;overflow:hidden !important;}' +
            'body > *:not(#__kqDir):not(#__kqPwd){display:none !important;}' +
            '#__kqDir{position:fixed;inset:0;z-index:2147483600;background:#0f1013;display:flex;flex-direction:column;' +
            'box-sizing:border-box;padding-bottom:calc(10px + env(safe-area-inset-bottom, 0px));' +
            'font:14px/1.4 -apple-system,"PingFang SC","Noto Sans SC",sans-serif;color:#e8e9ee;}' +
            '#__kqDir .kqd-hd{display:flex;align-items:center;gap:7px;padding:9px 11px;background:#16181d;flex:0 0 auto;}' +
            '#__kqDir .kqd-crumb{flex:1;min-width:0;font-size:13px;color:#9aa0aa;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}' +
            '#__kqDir .kqd-btn{padding:6px 12px;border-radius:14px;background:#23262d;color:#e8e9ee;font-size:12.5px;' +
            'border:none;flex:0 0 auto;font-family:inherit;}' +
            '#__kqDir .kqd-btn.pri{background:#3a6df0;}' +
            '#__kqDir .kqd-grid{flex:1;min-height:0;overflow:auto;display:flex;gap:3px;padding:3px;align-items:flex-start;}' +
            '#__kqDir .kqd-col{flex:1 1 0;min-width:0;display:flex;flex-direction:column;gap:3px;}' +
            '#__kqDir .kqd-row{display:flex;align-items:center;gap:8px;padding:12px 10px;margin-bottom:6px;' +
            'border-radius:9px;background:#1b1e24;color:#dfe3ea;font-size:13px;}' +
            '#__kqDir .kqd-row:active{background:#262a33;}' +
            '#__kqDir .kqd-ri{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}' +
            '#__kqDir .kqd-rs{flex:none;color:#8b8f9a;font-size:11px;}' +
            '#__kqDir .kqd-rg{flex:none;color:#3a6df0;font-size:13px;}' +
            '#__kqDir .kqd-cd{position:relative;width:100%;height:0;padding-top:133%;background:#1b1e24;' +
            'border-radius:5px;overflow:hidden;}' +
            '#__kqDir .kqd-cd.dc{padding-top:100%;}' +
            '#__kqDir .kqd-cd.sel{outline:2px solid #3a6df0;outline-offset:-2px;}' +
            '#__kqDir .kqd-cd img{position:absolute;left:0;top:0;width:100%;height:100%;display:block;object-fit:cover;' +
            'background:#1b1e24;}' +
            '#__kqDir .kqd-cd.fail:after{content:attr(data-nm);position:absolute;left:0;top:0;right:0;bottom:0;display:flex;' +
            'align-items:center;justify-content:center;padding:8px;font-size:11px;line-height:1.35;color:#8b8f9a;' +
            'text-align:center;word-break:break-all;overflow:hidden;}' +
            '#__kqDir .kqd-fd{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;' +
            'justify-content:center;gap:5px;font-size:12px;color:#cfd3dc;padding:6px;text-align:center;word-break:break-all;}' +
            '#__kqDir .kqd-fd b{font-size:25px;line-height:1;}' +
            '#__kqDir .kqd-vt{position:absolute;left:5px;bottom:5px;width:20px;height:20px;border-radius:50%;' +
            'background:rgba(0,0,0,.55);color:#fff;font-size:9.5px;font-style:normal;display:flex;' +
            'align-items:center;justify-content:center;line-height:1;}' +
            '#__kqDir .kqd-tip{width:100%;padding:44px 20px;text-align:center;color:#8d929c;font-size:13px;}' +
            '#__kqDir .kqd-ck{position:absolute;right:4px;top:4px;width:19px;height:19px;border-radius:50%;' +
            'border:1.5px solid rgba(255,255,255,.72);background:rgba(0,0,0,.28);}' +
            '#__kqDir .kqd-cd.sel .kqd-ck{background:#3a6df0;border-color:#3a6df0;}' +
            '#__kqDir .kqd-cd.sel .kqd-ck:after{content:"\\2713";position:absolute;inset:0;font-size:12px;' +
            'color:#fff;text-align:center;line-height:16px;}' +
            '#__kqDir .kqd-ft{flex:0 0 auto;display:flex;gap:7px;padding:8px 11px;background:#16181d;}' +
            '#__kqDir .kqd-ft .kqd-btn{flex:1;text-align:center;}' +
            '#__kqDir #kqdVideo{position:fixed;inset:0;width:100%;height:100%;background:#000;z-index:14;display:none;' +
            'object-fit:cover;}' +
            '#__kqDir #kqdOv{position:fixed;inset:0;background:#000;z-index:13;display:none;' +
            'align-items:center;justify-content:center;}' +
            '#__kqDir #kqdOv img{position:absolute;left:0;top:0;right:0;bottom:0;margin:auto;' +
            'max-width:100%;max-height:100%;width:auto;height:auto;object-fit:contain;}' +
            '#__kqDir #kqdOvTip{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);' +
            'color:#c8c8c8;font:500 13px/1.45 ' + FONT + ';z-index:3;pointer-events:none;display:none;}' +
            '#__kqDir #kqdIdx{position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 12px);transform:translateX(-50%);' +
            'z-index:16;padding:4px 13px;border-radius:12px;background:rgba(0,0,0,.58);color:#fff;' +
            'font:600 13px/1.35 ' + FONT + ';opacity:0;transition:opacity .22s;pointer-events:none;white-space:nowrap;}' +
            '#__kqDir #kqdDmBox{position:fixed;left:0;right:0;top:0;bottom:0;z-index:15;overflow:hidden;' +
            'pointer-events:none;display:none;padding-top:9%;}' +
            '#__kqDir .kqd-dm{position:absolute;left:100%;white-space:nowrap;font-size:15.5px;font-weight:600;' +
            'color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.95),0 0 4px rgba(0,0,0,.9);will-change:transform;' +
            'animation-name:kqdDmRun;animation-timing-function:linear;animation-fill-mode:forwards;}' +
            '@keyframes kqdDmRun{from{transform:translateX(0)}to{transform:translateX(calc(-100% - 100vw))}}' +
            '#__kqDir #kqdDmBtns{position:fixed;right:14px;bottom:86px;z-index:17;display:none;flex-direction:column;gap:6px;}' +
            '#__kqDir #kqdDmSend{padding:7px 15px;border-radius:18px;background:transparent;border:1px solid rgba(255,255,255,.52);' +
            'color:#fff;font-size:13px;font-family:inherit;text-shadow:0 1px 3px rgba(0,0,0,.9);}' +
            '#__kqDir #kqdDmSend:active{background:rgba(255,255,255,.16);}' +
            '#__kqDir #kqdDmBar{position:fixed;left:0;right:0;bottom:0;z-index:20;display:none;gap:6px;align-items:center;' +
            'padding:8px 10px calc(8px + env(safe-area-inset-bottom,0px));background:rgba(18,20,24,.97);}' +
            '#__kqDir #kqdDmIn{flex:1;min-width:0;height:32px;border-radius:16px;border:1px solid #34383f;' +
            'background:#0f1115;color:#eef;font-size:13.5px;padding:0 12px;font-family:inherit;outline:none;}' +
            '#__kqDir #kqdDmGo{padding:6px 14px;border-radius:16px;background:#3a6df0;color:#fff;border:none;' +
            'font-size:13px;flex:0 0 auto;}' +
            '#__kqDir #kqdDmCl{padding:0;width:30px;height:30px;border-radius:50%;background:#2a2e36;color:#cfd3dc;' +
            'border:none;font-size:14px;line-height:1;flex:0 0 auto;}' +
            '#__kqDir #kqdSet{position:fixed;inset:0;z-index:39;background:rgba(0,0,0,.74);display:none;' +
            'align-items:center;justify-content:center;padding:22px;}' +
            '#__kqDir .kqd-sc{background:#1b1e24;border-radius:14px;padding:16px;width:100%;max-width:320px;color:#dfe3ea;}' +
            '#__kqDir .kqd-sc b{display:block;font-size:15px;margin-bottom:10px;color:#fff;}' +
            '#__kqDir .kqd-sr{display:flex;align-items:center;padding:11px 2px;border-bottom:1px solid #262a32;font-size:13.5px;}' +
            '#__kqDir .kqd-sr span{flex:1;}' +
            '#__kqDir .kqd-sw{padding:5px 14px;border-radius:12px;border:none;background:#2a2e36;color:#9aa0aa;' +
            'font-size:12.5px;font-family:inherit;}' +
            '#__kqDir .kqd-sw.on{background:#3a6df0;color:#fff;}' +
            '#__kqDir .kqd-sb{display:block;width:100%;margin-top:9px;padding:11px;border-radius:10px;border:none;' +
            'background:#23262d;color:#e3e7ee;font-size:13.5px;font-family:inherit;}' +
            '#__kqDir .kqd-sb:active{background:#2e333c;}' +
            '#__kqDir #kqdGuide{position:fixed;inset:0;z-index:40;background:rgba(0,0,0,.74);display:none;' +
            'align-items:center;justify-content:center;padding:22px;}' +
            '#__kqDir .kqd-gc{background:#1b1e24;border-radius:14px;padding:18px 16px;max-width:340px;width:100%;' +
            'color:#c9cfda;font-size:13.5px;line-height:1.7;}' +
            '#__kqDir .kqd-gc b{display:block;font-size:15.5px;margin-bottom:10px;color:#fff;}' +
            '#__kqDir .kqd-gc p{margin:0 0 6px;}' +
            '#__kqDir .kqd-gc em{color:#7aa2ff;font-style:normal;}' +
            '#__kqDir .kqd-gc .kqd-btn{margin-top:14px;width:100%;padding:9px 0;text-align:center;}' +
            '#__kqDir #kqdCloud{position:fixed;inset:0;z-index:41;background:rgba(0,0,0,.74);display:none;' +
            'align-items:center;justify-content:center;padding:22px;}' +
            '#__kqDir .kqc-box{background:#1b1e24;border-radius:14px;padding:18px 16px;max-width:340px;width:100%;' +
            'color:#c9cfda;font-size:13.5px;}' +
            '#__kqDir .kqc-box b{display:block;margin-bottom:12px;color:#fff;font-size:15px;}' +
            '#__kqDir .kqc-box input{display:block;width:100%;box-sizing:border-box;height:34px;margin-bottom:9px;' +
            'border-radius:9px;border:1px solid #34383f;background:#0f1115;color:#eef;font-size:13px;' +
            'padding:0 11px;font-family:inherit;outline:none;}' +
            '#__kqDir .kqc-row{display:flex;gap:8px;margin-top:6px;}' +
            '#__kqDir .kqc-row .kqd-btn{flex:1;text-align:center;padding:8px 0;}' +
            '#__kqDir #kqcMsg{margin-top:10px;font-size:12.5px;color:#8b93a3;line-height:1.5;word-break:break-all;}';
        (document.head || document.documentElement).appendChild(style);

        var root = document.createElement('div');
        root.id = '__kqDir';
        root.innerHTML =
            '<div class="kqd-hd">' +
            '<button class="kqd-btn" id="kqdUp">\u2039 上级</button>' +
            '<div class="kqd-crumb" id="kqdCrumb"></div>' +
            '<button class="kqd-btn" id="kqdSetBtn" style="padding:6px 9px;display:flex;align-items:center">' +
            '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" ' +
            'stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3.2"/>' +
            '<path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34' +
            ' 1.7 1.7 0 0 0-1 1.55V21a2 2 0 1 1-4 0v-.09A1.7 1.7 0 0 0 8.9 19.3a1.7 1.7 0 0 0-1.87.34l-.06.06' +
            'a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-1.55-1H3a2 2 0 1 1 0-4h.09' +
            'A1.7 1.7 0 0 0 4.7 8.9a1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06' +
            'A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-1.55V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1 1.55' +
            ' 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.4 9V9.1' +
            'a1.7 1.7 0 0 0 1.55 1H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.51 1z"/></svg></button>' +
            '<button class="kqd-btn" id="kqdNew">\u65B0\u6807\u7B7E</button>' +
            '</div>' +
            '<div class="kqd-grid" id="kqdGrid"><div class="kqd-tip">\u6B63\u5728\u8BFB\u53D6\u2026</div></div>' +
            '<div class="kqd-ft">' +
            '<button class="kqd-btn" id="kqdSelAll">\u5168\u9009</button>' +
            '<button class="kqd-btn" id="kqdDlSel">\u4E0B\u8F7D</button>' +
            '<button class="kqd-btn pri" id="kqdDlAll">\u5168\u90E8\u4E0B\u8F7D</button>' +
            '</div>' +
            '<video id="kqdVideo" controls playsinline webkit-playsinline x5-playsinline preload="auto"></video>' +
            '<div id="kqdSet"><div class="kqd-sc">' +
            '<b>设置</b>' +
            '<div class="kqd-sr"><span>弹幕</span><button class="kqd-sw on" id="kqdSetDm">开</button></div>' +
            '<div class="kqd-sr"><span>循环播放</span><button class="kqd-sw on" id="kqdSetLoop">开</button></div>' +
            '<button class="kqd-sb" id="kqdCloudBtn">弹幕云同步</button>' +
            '<button class="kqd-sb" id="kqdHelp">使用说明</button>' +
            '<button class="kqd-sb" id="kqdSetClose">关闭</button>' +
            '</div></div>' +
            '<div id="kqdGuide"><div class="kqd-gc">' +
            '<b>怎么看 / 怎么用</b>' +
            '<p>1. 点任意缩略图直接播放，<em>上下滑</em>切换上一个 / 下一个</p>' +
            '<p>2. 右下角「发弹幕」，会在<em>当前播放时间</em>存一条留言，下次播到那一刻自动重飘</p>' +
            '<p>3. 顶栏 <em>\u2699</em> 设置里能关弹幕、开循环播放、看使用说明</p>' +
            '<p>4. 返回键<em>先回到缩略图列表</em>，再按一次才退出页面</p>' +
            '<p>5. 循环播放开着时，当前这条放完自动从头再放</p>' +
            '<button class="kqd-btn pri" id="kqdGuideOk">知道了</button>' +
            '</div></div>' +
            '<div id="kqdCloud"><div class="kqc-box">' +
            '<b>弹幕云同步</b>' +
            '<input id="kqcUrl" placeholder="http://192.168.1.2:8890">' +
            '<input id="kqcTok" placeholder="密钥（默认 kq2048）">' +
            '<div class="kqc-row">' +
            '<button class="kqd-btn" id="kqcTest">测试</button>' +
            '<button class="kqd-btn pri" id="kqcSave">保存</button>' +
            '<button class="kqd-btn" id="kqcClose">\u2715</button>' +
            '</div>' +
            '<div id="kqcMsg"></div>' +
            '</div></div>' +
            '<div id="kqdDmBox"></div>' +
            '<div id="kqdDmBtns">' +
            '<button class="kqd-btn" id="kqdDmSend">发弹幕</button>' +
            '</div>' +
            '<div id="kqdDmBar">' +
            '<input id="kqdDmIn" maxlength="40" placeholder="发条弹幕…（只在本机可见）">' +
            '<button id="kqdDmGo">发送</button>' +
            '<button id="kqdDmCl">收起</button>' +
            '</div>' +
            '<div id="kqdIdx"></div>' +
            '<div id="kqdOv"><img alt=""><div id="kqdOvTip"></div></div>';
        document.body.appendChild(root);

        var grid = document.getElementById('kqdGrid');
        var crumb = document.getElementById('kqdCrumb');

        function setCrumb(path, name) {
            var parts = String(path || '').split('/').filter(Boolean);
            var txt = '\u6839\u76EE\u5F55' + (parts.length ? ' / ' + parts.join(' / ') : '');
            if (!parts.length && name) txt = name;
            crumb.textContent = txt;
        }

        var pv = { list: [], idx: 0, kind: 'v' };

        function mediasOf() {
            return st.all.filter(function (e) { return !e.isDir; });
        }

        function placeUI(n) {
            var el = document.getElementById('kqdIdx');
            if (!el) return;
            if (!n) { el.style.opacity = '0'; return; }
            el.textContent = (pv.idx + 1) + ' / ' + n;
            el.style.opacity = '1';
            try { clearTimeout(el.__kqT); } catch (e) { }
            el.__kqT = setTimeout(function () { el.style.opacity = '0'; }, 1900);
        }

        function render(items) {
            var dirs = [], medias = [];
            items.forEach(function (it) { if (it.isDir) dirs.push(it); else if (isImg(it) || isVid(it)) medias.push(it); });
            st.all = dirs.concat(medias);
            if (!st.all.length) {
                grid.innerHTML = '<div class="kqd-tip">\u8FD9\u4E2A\u6587\u4EF6\u5939\u91CC\u6CA1\u6709\u56FE\u7247\u6216\u89C6\u9891</div>';
                return;
            }
            var cols = ['', '', ''], i, e;
            for (i = 0; i < st.all.length; i++) {
                e = st.all[i];
                var ci = i % 3;
                if (e.isDir) {
                    cols[ci] += '<div class="kqd-cd dc" data-i="' + i + '"><div class="kqd-fd"><b>\uD83D\uDCC1</b>' +
                        '<span>' + esc(String(e.name || '').slice(0, 14)) + '</span></div></div>';
                } else {
                    cols[ci] += '<div class="kqd-cd" data-i="' + i + '" data-nm="' + esc(String(e.name || '').slice(-24)) + '">' +
                        '<img data-i="' + i + '" alt="" loading="lazy" decoding="async">' +
                        (isVid(e) ? '<i class="kqd-vt">\u25B6</i>' : '') + '</div>';
                }
            }
            grid.innerHTML = '<div class="kqd-col">' + cols[0] + '</div>' +
                '<div class="kqd-col">' + cols[1] + '</div>' +
                '<div class="kqd-col">' + cols[2] + '</div>';
            var imgs = grid.querySelectorAll('img[data-i]');
            function fillImg(im) {
                var ix = parseInt(im.getAttribute('data-i'), 10);
                var ee = st.all[ix];
                if (!ee) return;
                if (lsGet(K_HD, '1') === '1' && st.sess && loadThumb) {
                    loadThumb(im, st.sess, ee, 'big');
                } else {
                    im.src = st.sess.thumbUrl(ee, 'big');
                }
            }
            var io = null;
            if (st.all.length > 80 && typeof IntersectionObserver === 'function') {
                io = new IntersectionObserver(function (ents) {
                    for (var k = 0; k < ents.length; k++) {
                        if (!ents[k].isIntersecting) continue;
                        io.unobserve(ents[k].target);
                        fillImg(ents[k].target);
                    }
                }, { root: grid, rootMargin: '600px 0px' });
            }
            for (i = 0; i < imgs.length; i++) {
                var idx = parseInt(imgs[i].getAttribute('data-i'), 10);
                var en = st.all[idx];
                if (!en) continue;
                imgs[i].onload = function () { this.style.aspectRatio = 'auto'; };
                imgs[i].onerror = function () {
                    this.style.background = '#1e222a';
                    this.alt = '';
                    this.onerror = null;
                    var cd0 = this.parentNode;
                    if (cd0 && cd0.classList) cd0.classList.add('fail');
                };
                if (io) io.observe(imgs[i]);
                else fillImg(imgs[i]);
            }
        }

        /* ---------- 全屏播放：上下滑切换 ---------- */
        function playAt(i) {
            if (!st.sess || !pv.list.length) return;
            if (i < 0) i = 0;
            if (i >= pv.list.length) i = pv.list.length - 1;
            var prev = pv.idx;
            pv.idx = i;
            var it = pv.list[i];
            dmAttach(it);
            pushPlay();
            var v = document.getElementById('kqdVideo');
            var g = ++playGen;
            var poster = '';
            if (i !== prev && v && v.style.display === 'block') poster = snapVideo(v);
            try { v.pause(); } catch (e) { }
            v.style.display = 'block';
            v.loop = loopOn();
            v.poster = poster || '';
            placeUI(pv.list.length);
            setCrumb(it.path, it.name);
            var vk = 'v|' + st.sess.sid + '|' + it.fileId + '|' + it.path;
            function apply(src0) {
                v.onerror = function () {
                    if (g !== playGen) return;
                    alert('\u89C6\u9891\u65E0\u6CD5\u64AD\u653E\uFF08\u53EF\u80FD\u9700\u8981\u5728\u5206\u4EAB\u57DF\u5185\u6253\u5F00\uFF09');
                };
                v.src = src0;
                var pr = v.play();
                if (pr && pr.catch) pr.catch(function () { try { v.muted = true; v.play(); } catch (ee) { } });
            }
            if (VC.urls[vk]) {
                apply(VC.urls[vk]);
            } else {
                st.sess.downloadPath(it, it.name).then(function (u) {
                    if (g !== playGen) return;
                    return binGet(u, thumbHeaders(st.sess)).then(function (b) {
                        if (g !== playGen) return;
                        var src0 = u;
                        if (b && b.size && b.size <= VC_MAX) {
                            try { var u2 = URL.createObjectURL(b); vcPush(vk, u2); src0 = u2; } catch (e0) { src0 = u; }
                        }
                        apply(src0);
                    });
                }).catch(function (e) {
                    if (g !== playGen) return;
                    alert('\u53D6\u4E0D\u5230\u64AD\u653E\u5730\u5740\uFF1A' + ((e && (e.message || e)) || 'unknown'));
                    placeUI(pv.list.length);
                });
            }
            // 上下预缓存：提前把上一个 / 下一个视频拿成 blob
            (function vcAround() {
                [i + 1, i - 1].forEach(function (k) {
                    var nx = pv.list[k];
                    if (!nx || !isVid(nx)) return;
                    var key = 'v|' + st.sess.sid + '|' + nx.fileId + '|' + nx.path;
                    if (VC.urls[key]) return;
                    st.sess.downloadPath(nx, nx.name).then(function (u) {
                        return binGet(u, thumbHeaders(st.sess)).then(function (b) {
                            if (!b || !b.size || b.size > VC_MAX) return;
                            if (VC.urls[key]) return;
                            try { vcPush(key, URL.createObjectURL(b)); } catch (e) { }
                        });
                    }).catch(function () { });
                });
            })();
        }

        function openPlayer(it) {
            pv.list = mediasOf().filter(function (e) { return isVid(e); });
            pv.kind = 'v';
            var idx = pv.list.indexOf(it);
            playAt(idx < 0 ? 0 : idx);
        }

        /* ---------- 全屏看图：上下滑切换 ---------- */
        function photoAt(i) {
            if (!st.sess || !pv.list.length) return;
            if (i < 0) i = 0;
            if (i >= pv.list.length) i = pv.list.length - 1;
            pv.idx = i;
            var it = pv.list[i];
            var ov = document.getElementById('kqdOv');
            var im0 = ov.querySelector('img');
            im0.style.transition = '';
            im0.style.transform = '';
            var tip = document.getElementById('kqdOvTip');
            function say(t) {
                if (!tip) return;
                tip.textContent = t || '';
                tip.style.display = t ? 'block' : 'none';
            }
            var keyB = st.sess.sid + '|' + it.fileId + '|big|' + it.path;
            var keyS = st.sess.sid + '|' + it.fileId + '|medium|' + it.path;
            if (TH.urls[keyB]) { im0.src = TH.urls[keyB]; say(''); }
            else if (TH.urls[keyS]) { im0.src = TH.urls[keyS]; say('\u52A0\u8F7D\u4E2D\u2026'); }
            else { say('\u52A0\u8F7D\u4E2D\u2026 v' + VERSION); }
            im0.onload = function () { say(''); };
            im0.onerror = function () { };
            ov.style.display = 'flex';
            pushPlay();
            placeUI(pv.list.length);
            var gen0 = pv.idx;
            if (!TH.urls[keyB]) {
                binGet(st.sess.thumbUrl(it, 'big'), thumbHeaders(st.sess)).then(function (b) {
                    if (pv.idx !== gen0) return;
                    if (!b || !b.size) throw new Error('empty');
                    // \u4F18\u5148 data: \u5730\u5740\uFF08\u90E8\u5206\u5B89\u5353 WebView \u5BF9 blob: \u56FE\u7247\u6E32\u67D3\u6709\u9650\u5236\uFF09
                    return blobToDataUrl(b).then(function (d) {
                        if (pv.idx !== gen0) return;
                        if (d) { im0.src = d; }
                        else {
                            var u2 = URL.createObjectURL(b);
                            thumbPush(keyB, u2);
                            im0.src = u2;
                        }
                        say('');
                    });
                }).catch(function () {
                    if (pv.idx !== gen0) return;
                    say('\u539F\u56FE\u52A0\u8F7D\u5931\u8D25 v' + VERSION);
                    setTimeout(function () { if (pv.idx === gen0) say(''); }, 2600);
                });
            }
            (function prefetchAround() {
                function grab(k) {
                    var nx = pv.list[k];
                    if (!nx || nx.isDir) return;
                    var kn = st.sess.sid + '|' + nx.fileId + '|big|' + nx.path;
                    if (TH.urls[kn]) return;
                    binGet(st.sess.thumbUrl(nx, 'big'), thumbHeaders(st.sess)).then(function (b) {
                        if (!b || !b.size) return;
                        try { thumbPush(kn, URL.createObjectURL(b)); } catch (e) { }
                    }).catch(function () { });
                }
                grab(pv.idx + 1);
                grab(pv.idx + 2);
                grab(pv.idx - 1);
            })();
            try {
                st.sess.downloadPath(it, it.name).then(function (u0) {
                    if (pv.idx !== gen0) return;
                    if (u0 && u0 !== big) im0.src = u0;
                }).catch(function () { });
            } catch (e) { }
            placeUI(pv.list.length);
            setCrumb(it.path, it.name);
        }

        function openPhoto(it) {
            pv.list = mediasOf().filter(function (e) { return isImg(e); });
            pv.kind = 'p';
            var idx = pv.list.indexOf(it);
            photoAt(idx < 0 ? 0 : idx);
        }

        function step(d) {
            if (pv.kind === 'v') playAt(pv.idx + d);
            else photoAt(pv.idx + d);
        }

        function navTo(path, fid, name) {
            try { history.pushState({ kqPath: path || '', kqFid: fid || 0, kqName: name || '' }, '', dirSelfUrl(path, fid, name)); } catch (e) { }
            load(path, fid, name, true);
        }
        function load(path, fid, name, noHistory) {
            var gen = ++st.gen;
            st.path = path || ''; st.fid = fid || 0; st.name = name || '';
            st.sel = {};
            setCrumb(path, name);
            grid.innerHTML = '<div class="kqd-tip">\u6B63\u5728\u8BFB\u53D6\u2026</div>';
            var __sc = SESS_CACHE[shareUrl];
            var __ps = (__sc && Date.now() - __sc.t < 120000) ? Promise.resolve(__sc.s) : openShare(shareUrl).then(function (x) {
                SESS_CACHE[shareUrl] = { s: x, t: Date.now() };
                return x;
            });
            __ps.then(function (sess) {
                st.sess = sess;
                if (sess.type === 2) {
                    st.isAlbum = true;
                    setCrumb('', sess.shareName || '\u76F8\u518C\u5206\u4EAB');
                    return sess.albumItems();
                }
                st.isAlbum = false;
                return sess.list(path || '', fid || 0);
            }).then(function (items) {
                if (gen !== st.gen) return;
                if (st.isAlbum && items.length) {
                    var okN = 0;
                    for (var q = 0; q < items.length; q++) if (!items[q].noThumb) okN++;
                    if (!okN) {
                        st.items = items;
                        grid.innerHTML = '<div class="kqd-tip">\u8FD9\u4E2A\u76F8\u518C\u7684 ' + items.length +
                            ' \u5F20\u7167\u7247\u5728 NAS \u4E0A\u5DF2\u4E0D\u53EF\u8BFB' +
                            '<br>\uFF08\u539F\u6587\u4EF6\u6216\u7F29\u7565\u56FE\u7F3A\u5931\uFF0C\u9700\u5728\u98DE\u725B\u76F8\u518C\u91CC\u91CD\u5EFA\uFF09</div>';
                        return;
                    }
                }
                st.items = items;
                render(items);
                if (!noHistory) {
                    try {
                        history.replaceState({ kqPath: st.path || '', kqFid: st.fid || 0, kqName: st.name || '' }, '', dirSelfUrl(st.path, st.fid, st.name));
                    } catch (e) { }
                }
            }).catch(function (err) {
                if (gen !== st.gen) return;
                var why = '\u7F51\u7EDC\u6216\u6743\u9650\u95EE\u9898';
                if (err && err.needPwd) why = '\u8FD9\u4E2A\u5206\u4EAB\u9700\u8981\u5BC6\u7801';
                else if (err && err.needSameOrigin) why = '\u8BF7\u5728 5ddd \u5206\u4EAB\u9875\u91CC\u6253\u5F00';
                else if (err && (err.message || err)) why = String(err.message || err);
                grid.innerHTML = '<div class="kqd-tip">\u6253\u4E0D\u5F00\uFF1A' + esc(why) +
                    '<br><button class="kqd-btn" id="kqdRetry" style="margin-top:12px;padding:7px 18px">\u91CD\u8BD5</button></div>';
                var rb = document.getElementById('kqdRetry');
                if (rb) rb.onclick = function () { load(st.path, st.fid, st.name); };
            });
        }

        function toggleSel(card) {
            var idx = card.getAttribute('data-i');
            var key = 'i' + idx;
            if (st.sel[key]) { delete st.sel[key]; card.classList.remove('sel'); }
            else { st.sel[key] = 1; card.classList.add('sel'); }
        }

        /* ---------- 弹幕 + 菜单 + 引导 + 返回栈 ---------- */
        var DM_BOX = document.getElementById('kqdDmBox');
        var DM_BTNS = document.getElementById('kqdDmBtns');
        var DM_BAR = document.getElementById('kqdDmBar');
        var DM_INP = document.getElementById('kqdDmIn');
        var DM_TAG = document.getElementById('kqdSetDm');
        var GUIDE = document.getElementById('kqdGuide');
        var dmCur = '', dmLast = 0, menuOpen = false, pvPushed = false, playGen = 0;

        function dmSid() {
            var m = String(location.pathname).match(/\/s\/([0-9A-Za-z]+)/);
            return m ? m[1] : 'x';
        }
        function dmKeyOf(it) { return K_DM + dmSid() + '|' + (it.path || it.name || ''); }
        function dmRead(k) { try { return JSON.parse(lsGet(k, '[]')) || []; } catch (e) { return []; } }
        function dmWrite(k, a) { lsSet(k, JSON.stringify(a.slice(-800))); }

        /* ---------- 云同步 ---------- */
        var DM_EP_SRC = 'https://tianxinshanbian.github.io/via-scripts/danmu-endpoint.txt';
        var DM_EP_DEF = 'https://gale-patents-figure-gilbert.trycloudflare.com';
        function dmApiBase() {
            var m = String(lsGet(K_DM_API, '') || '').trim();
            if (m) return m.replace(/\/+$/, '');
            return String(lsGet(K_DM_EP, '') || DM_EP_DEF).replace(/\/+$/, '');
        }
        function dmSyncEndpoint(force) {
            try {
                if (!force && (Date.now() - (+lsGet(K_DM_EP_T, '0') || 0)) < 600000) return;
                fetch(DM_EP_SRC + '?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.text(); }).then(function (t) {
                    t = String(t || '').trim().split(/\s+/)[0] || '';
                    if (/^https?:\/\//.test(t) && t !== lsGet(K_DM_EP, '')) lsSet(K_DM_EP, t);
                    lsSet(K_DM_EP_T, String(Date.now()));
                }).catch(function () { });
            } catch (e) { }
        }
        function dmTok() { return lsGet(K_DM_TOK, '') || 'kq2048'; }
        function dmDev() {
            var d = lsGet(K_DM_DEV, '');
            if (!d) { d = 'd' + Math.random().toString(36).slice(2, 8); lsSet(K_DM_DEV, d); }
            return d;
        }
        function dmFetch(u, opt, ms) {
            return new Promise(function (res, rej) {
                var done = false;
                var to = setTimeout(function () { if (!done) { done = true; rej(new Error('超时')); } }, ms || 6000);
                fetch(u, opt).then(function (r) {
                    if (done) return; done = true; clearTimeout(to); res(r);
                }).catch(function (e) {
                    if (done) return; done = true; clearTimeout(to); rej(e);
                });
            });
        }
        function dmPull(key) {
            var base = dmApiBase();
            if (!base || !key) return;
            dmFetch(base + '/dm?k=' + encodeURIComponent(dmTok()) + '&key=' + encodeURIComponent(key),
                { cache: 'no-store' }, 7000).then(function (r) { return r.json(); }).then(function (j) {
                if (!j || !j.ok) return;
                var local = dmRead(key), seen = {}, out = [];
                local.forEach(function (x) { seen[x.t + '|' + x.x] = 1; out.push(x); });
                (j.items || []).forEach(function (x) {
                    var sig = x.t + '|' + x.x;
                    if (seen[sig]) return;
                    seen[sig] = 1;
                    out.push({ t: x.t, x: x.x, ts: x.ts, d: x.d || '' });
                });
                out.sort(function (a, b) { return a.t - b.t; });
                if (out.length !== local.length) dmWrite(key, out);
            }).catch(function () { });
        }
        function dmPush(key, rec) {
            var base = dmApiBase();
            if (!base || !key) return;
            var body = JSON.stringify({ key: key, t: rec.t, x: rec.x, ts: rec.ts, d: dmDev() });
            dmFetch(base + '/dm?k=' + encodeURIComponent(dmTok()), {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: body
            }, 9000).catch(function () { });
        }
        function dmOn() { return lsGet(K_DM_ON, '1') === '1'; }

        function dmPaint() {
            var on = dmOn();
            if (DM_TAG) {
                DM_TAG.textContent = on ? '开' : '关';
                if (on) DM_TAG.classList.add('on'); else DM_TAG.classList.remove('on');
            }
            if (DM_BOX) { DM_BOX.style.display = on ? 'block' : 'none'; if (!on) DM_BOX.innerHTML = ''; }
        }

        function dmAttach(it) {
            dmSyncEndpoint();
            dmCur = dmKeyOf(it);
            dmLast = 0;
            if (DM_BOX) DM_BOX.innerHTML = '';
            if (DM_BTNS) DM_BTNS.style.display = 'flex';
            dmPaint();
            dmPull(dmCur);
        }

        function dmDetach() {
            dmCur = '';
            if (DM_BOX) DM_BOX.innerHTML = '';
            if (DM_BTNS) DM_BTNS.style.display = 'none';
            if (DM_BAR) DM_BAR.style.display = 'none';
        }

        function dmFly(txt) {
            if (!DM_BOX || !dmOn()) return;
            var d = document.createElement('div');
            d.className = 'kqd-dm';
            d.textContent = txt;
            d.style.top = (5 + Math.random() * 44).toFixed(1) + '%';
            d.style.animationDuration = (7.5 + Math.random() * 3).toFixed(1) + 's';
            DM_BOX.appendChild(d);
            setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 12000);
        }

        function dmTick() {
            if (!dmCur) return;
            var v = document.getElementById('kqdVideo');
            if (!v) return;
            var cur = v.currentTime || 0;
            if (v.paused || cur < dmLast || cur - dmLast > 2.5) { dmLast = cur; return; }
            var arr = dmRead(dmCur);
            for (var i = 0; i < arr.length; i++) {
                var d = arr[i];
                if (d && d.x && d.t > dmLast && d.t <= cur + 0.06) dmFly(d.x);
            }
            dmLast = cur;
        }

        function dmCollapse() {
            try { if (DM_BAR) DM_BAR.style.display = 'none'; } catch (e) { }
            try { DM_INP.blur(); } catch (e) { }
            var v0 = document.getElementById('kqdVideo');
            if (v0 && v0.paused) { try { v0.play(); } catch (e) { } }
        }

        function dmPost() {
            if (!dmCur) { dmCollapse(); return; }
            var txt = String(DM_INP.value || '').replace(/\s+/g, ' ').trim();
            if (!txt) { dmCollapse(); return; }
            var v = document.getElementById('kqdVideo');
            var t = (v && !isNaN(v.currentTime)) ? Math.round(v.currentTime * 10) / 10 : 0;
            var arr = dmRead(dmCur);
            var rec = { t: t, x: txt.slice(0, 40), ts: Date.now(), d: dmDev() };
            arr.push(rec);
            dmWrite(dmCur, arr);
            dmPush(dmCur, rec);
            DM_INP.value = '';
            lsSet(K_DM_ON, '1');
            dmPaint();
            dmFly(txt);
            dmLast = t;
            dmCollapse();
        }

        /* ----- 设置面板 ----- */
        var SETBOX = document.getElementById('kqdSet');
        var SET_LOOP = document.getElementById('kqdSetLoop');
        function closeMore() { if (SETBOX) SETBOX.style.display = 'none'; menuOpen = false; }
        document.getElementById('kqdSetBtn').onclick = function () {
            dmPaint();
            if (SETBOX) SETBOX.style.display = 'flex';
        };
        document.getElementById('kqdSetClose').onclick = closeMore;
        if (SETBOX) SETBOX.onclick = function (e) { if (e.target === SETBOX) closeMore(); };

        /* ----- 引导 ----- */
        function showGuide() { if (GUIDE) GUIDE.style.display = 'flex'; }
        document.getElementById('kqdGuideOk').onclick = function () {
            GUIDE.style.display = 'none';
            lsSet(K_GUIDE, '1');
        };

        /* ----- 返回栈：返回键先关播放层 ----- */
        function pushPlay() {
            if (pvPushed) return;
            pvPushed = true;
            try { history.pushState({ kqPlay: 1 }, ''); } catch (e) { }
        }
        function closePlay() {
            var v = document.getElementById('kqdVideo');
            if (v) {
                try { v.pause(); } catch (e) { }
                v.removeAttribute('src');
                v.style.display = 'none';
            }
            ['kqdOv'].forEach(function (id) {
                var el = document.getElementById(id);
                if (el) el.style.display = 'none';
            });
            dmDetach();
            closeMore();
        }
        function goBackPlay() {
            if (pvPushed) {
                try {
                    history.back();
                    setTimeout(function () {
                        if (pvPushed) { pvPushed = false; closePlay(); }
                    }, 420);
                    return;
                } catch (e) { pvPushed = false; }
            }
            closePlay();
        }
        window.addEventListener('popstate', function (e) {
            if (pvPushed) { pvPushed = false; closePlay(); return; }
            var s2 = (e && e.state) || {};
            if (typeof s2.kqPath === 'string') { load(s2.kqPath, s2.kqFid || 0, s2.kqName || '', true); return; }
            load('', 0, '', true);
        });

        if (DM_TAG) DM_TAG.onclick = function () {
            lsSet(K_DM_ON, dmOn() ? '0' : '1');
            dmPaint();
        };
        function loopOn() { return lsGet(K_LOOP, '1') === '1'; }
        function loopPaint() {
            if (!SET_LOOP) return;
            SET_LOOP.textContent = loopOn() ? '开' : '关';
            if (loopOn()) SET_LOOP.classList.add('on'); else SET_LOOP.classList.remove('on');
        }
        if (SET_LOOP) SET_LOOP.onclick = function () {
            lsSet(K_LOOP, loopOn() ? '0' : '1');
            loopPaint();
            var v = document.getElementById('kqdVideo');
            if (v) v.loop = loopOn();
        };
        loopPaint();
        document.getElementById('kqdHelp').onclick = function () { closeMore(); showGuide(); };

        var CLOUD = document.getElementById('kqdCloud');
        function openCloud() {
            closeMore();
            document.getElementById('kqcUrl').value = dmApiBase();
            document.getElementById('kqcTok').value = lsGet(K_DM_TOK, '');
            document.getElementById('kqcMsg').textContent = dmApiBase()
                ? '已配置。弹幕会同时存到 NAS，多台设备都能看到。'
                : '未配置：弹幕只存这台设备。填上服务地址即可多设备同步。';
            CLOUD.style.display = 'flex';
        }
        function closeCloud() { CLOUD.style.display = 'none'; }
        document.getElementById('kqdCloudBtn').onclick = openCloud;
        document.getElementById('kqcClose').onclick = closeCloud;
        document.getElementById('kqcTest').onclick = function () {
            var base = String(document.getElementById('kqcUrl').value || '').trim().replace(/\/+$/, '');
            var msg = document.getElementById('kqcMsg');
            if (!base) { msg.textContent = '先填地址，例如 http://192.168.1.2:8890'; return; }
            msg.textContent = '正在连接…';
            dmFetch(base + '/health', { cache: 'no-store' }, 5000)
                .then(function (r) { return r.json(); })
                .then(function (j) {
                    if (j && j.ok) msg.textContent = '连接成功，服务端已有 ' + (j.keys || 0) + ' 个视频的弹幕';
                    else msg.textContent = '服务返回异常：' + JSON.stringify(j).slice(0, 90);
                })
                .catch(function (e) { msg.textContent = '连不上：' + ((e && e.message) || e); });
        };
        document.getElementById('kqcSave').onclick = function () {
            var base = String(document.getElementById('kqcUrl').value || '').trim().replace(/\/+$/, '');
            var tok = String(document.getElementById('kqcTok').value || '').trim();
            lsSet(K_DM_API, base);
            lsSet(K_DM_TOK, tok || 'kq2048');
            closeCloud();
            if (dmCur) dmPull(dmCur);
        };
        document.getElementById('kqdDmSend').onclick = function () {
            DM_BAR.style.display = 'flex';
            if (!dmOn()) { lsSet(K_DM_ON, '1'); dmPaint(); }
            var v = document.getElementById('kqdVideo');
            if (v) { try { v.pause(); } catch (e) { } }
            setTimeout(function () { try { DM_INP.focus(); } catch (e) { } }, 60);
        };
        document.getElementById('kqdDmCl').onclick = function () { DM_BAR.style.display = 'none'; };
        function dmSendTap() { try { dmPost(); } catch (e) { } dmCollapse(); }
        document.getElementById('kqdDmGo').onclick = dmSendTap;
        DM_INP.onkeydown = function (e) { if (e.keyCode === 13) { e.preventDefault(); dmSendTap(); } };
        document.getElementById('kqdVideo').addEventListener('timeupdate', dmTick);
        document.getElementById('kqdVideo').addEventListener('play', function () {
            this.loop = (pv.kind === 'v') && loopOn();
        });

        function playVid(it) {
            if (!st.sess) return;
            dmAttach(it);
            var v = document.getElementById('kqdVideo');
            v.style.display = 'block';
            st.sess.downloadPath(it, it.name).then(function (u) {
                v.src = u;
                try { v.play(); } catch (e) { }
            }).catch(function () {
                v.style.display = 'none';
                alert('\u8FD9\u4E2A\u89C6\u9891\u6253\u4E0D\u5F00');
            });
        }

        function previewImg(it) {
            if (!st.sess) return;
            var ov = document.getElementById('kqdOv');
            ov.querySelector('img').src = st.sess.thumbUrl(it, 'big');
            ov.style.display = 'flex';
        }

        function dlOne(it) {
            return st.sess.downloadPath(it, it.name).then(function (u) { aDownload(u, it.name); });
        }

        function dlMany(list) {
            if (!list || !list.length) return;
            withDl(function () {
                var i = 0;
                function next() {
                    if (i >= list.length) return;
                    var it = list[i++];
                    dlOne(it).catch(function () { }).then(function () { setTimeout(next, 420); });
                }
                next();
            });
        }

        document.getElementById('kqdOv').onclick = goBackPlay;
        document.getElementById('kqdNew').onclick = function () { openUrl(location.href); };
        document.getElementById('kqdUp').onclick = function () {
            if (!st.path) return;
            navTo(parentOf(st.path), 0, '');
        };
        document.getElementById('kqdSelAll').onclick = function () {
            var medias = st.all.filter(function (e) { return !e.isDir; });
            var allOn = medias.length && medias.every(function (e, i) { return st.sel['i' + st.all.indexOf(e)]; });
            st.sel = {};
            grid.querySelectorAll('.kqd-cd').forEach(function (c) { c.classList.remove('sel'); });
            if (!allOn) {
                medias.forEach(function (e) {
                    var idx = st.all.indexOf(e);
                    st.sel['i' + idx] = 1;
                    var card = grid.querySelector('.kqd-cd[data-i="' + idx + '"]');
                    if (card) card.classList.add('sel');
                });
            }
        };
        document.getElementById('kqdDlSel').onclick = function () {
            var list = [];
            Object.keys(st.sel).forEach(function (k) {
                var e = st.all[parseInt(k.slice(1), 10)];
                if (e && !e.isDir) list.push(e);
            });
            if (!list.length) { alert('\u8FD8\u6CA1\u9009\u4E1C\u897F'); return; }
            dlMany(list);
        };
        document.getElementById('kqdDlAll').onclick = function () {
            var list = st.all.filter(function (e) { return !e.isDir; });
            if (!list.length) return;
            dlMany(list);
        };

        function hitCard(target) {
            var card = upNode(target, '.kqd-cd');
            if (!card) return;
            var idx = parseInt(card.getAttribute('data-i'), 10);
            var it = st.all[idx];
            if (!it) return;
            if (card.__kqTap && Date.now() - card.__kqTap < 800) return;
            card.__kqTap = Date.now();
            if (it.isDir) { navTo(it.path, it.fileId, it.name); return; }
            if (isVid(it)) { openPlayer(it); return; }
            openPhoto(it);
        }
        grid.addEventListener('click', function (ev) { hitCard(ev.target); });
        (function bindCardTouch(g) {
            var t0 = null;
            g.addEventListener('touchstart', function (e) {
                if (e.touches && e.touches.length === 1) {
                    var t = e.touches[0];
                    t0 = { x: t.clientX, y: t.clientY, t: Date.now() };
                } else { t0 = null; }
            }, { passive: true });
            g.addEventListener('touchmove', function (e) {
                if (!t0) return;
                var t = e.touches && e.touches[0];
                if (!t) return;
                var d = Math.max(Math.abs(t.clientX - t0.x), Math.abs(t.clientY - t0.y));
                if (d > (t0.d || 0)) t0.d = d;
            }, { passive: true });
            g.addEventListener('touchend', function (e) {
                var s0 = t0; t0 = null;
                if (!s0) return;
                var t = e.changedTouches && e.changedTouches[0];
                if (!t) return;
                if ((s0.d || 0) > 26) return;
                if (Date.now() - s0.t > 1300) return;
                hitCard(t.target);
            }, { passive: true });
        })(grid);

        /* 上下滑切换上一个/下一个 */
        (function bindSwipe() {
            var host = document;
            var sx = 0, sy = 0, cx = 0, cy = 0, active = false, axis = '';
            function isOpen() {
                var v = document.getElementById('kqdVideo');
                var o = document.getElementById('kqdOv');
                return !!((v && v.style.display === 'block') || (o && o.style.display === 'flex'));
            }
            function pic() { return document.querySelector('#kqdOv img'); }
            function begin(x, y) { sx = x; sy = y; cx = x; cy = y; active = true; axis = ''; }
            function move(x, y) {
                if (!active) return;
                cx = x; cy = y;
                var dx = cx - sx, dy = cy - sy;
                if (!axis) {
                    if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) axis = 'x';
                    else if (Math.abs(dy) > 10) axis = 'y';
                }
                var im = pic();
                if (im && axis && pv.kind === 'p') {
                    im.style.transition = 'none';
                    if (axis === 'x') im.style.transform = 'translateX(' + dx + 'px)';
                    else im.style.transform = 'translate(' + Math.round(dx * 0.25) + 'px,' + dy + 'px)';
                    var o = document.getElementById('kqdOv');
                    if (o) o.style.opacity = String(Math.max(0.35, 1 - Math.abs(axis === 'x' ? dx : dy) / 700));
                }
            }
            function finish() {
                if (!active) return;
                active = false;
                var dx = cx - sx, dy = cy - sy, ax = axis;
                axis = '';
                var im = pic();
                var o = document.getElementById('kqdOv');
                if (im) {
                    im.style.transition = 'transform .18s ease-out';
                    im.style.transform = '';
                    setTimeout(function () { try { im.style.transition = ''; } catch (e) { } }, 220);
                }
                if (o) o.style.opacity = '';
                if (ax === 'x') {
                    if (dx < -55) step(1);
                    else if (dx > 55) step(-1);
                } else if (ax === 'y') {
                    if (dy < -55) step(1);
                    else if (dy > 55) step(-1);
                }
            }
            host.addEventListener('touchstart', function (e) {
                if (!isOpen() || !e.touches || !e.touches.length) return;
                begin(e.touches[0].clientX, e.touches[0].clientY);
            }, { passive: true, capture: true });
            host.addEventListener('touchmove', function (e) {
                if (!active || !e.touches || !e.touches.length) return;
                move(e.touches[0].clientX, e.touches[0].clientY);
            }, { passive: true, capture: true });
            host.addEventListener('touchend', function (e) {
                if (!active) return;
                if (e.changedTouches && e.changedTouches.length) {
                    cx = e.changedTouches[0].clientX; cy = e.changedTouches[0].clientY;
                }
                finish();
            }, { passive: true, capture: true });
            host.addEventListener('touchcancel', function () { if (active) { cx = sx; cy = sy; finish(); } }, { passive: true, capture: true });
            host.addEventListener('wheel', function (e) {
                if (!isOpen()) return;
                if (Math.abs(e.deltaY) < 24 && Math.abs(e.deltaX) < 24) return;
                if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) step(e.deltaX > 0 ? 1 : -1);
                else step(e.deltaY > 0 ? 1 : -1);
            }, { passive: true, capture: true });
        })();

        load(st.path, st.fid, st.name);
        if (lsGet(K_GUIDE, '0') !== '1') setTimeout(showGuide, 1500);
        return true;
    }

    /** 在飞牛分享页里，把当前这条分享接管进列表并顺手打开面板 */
    function adoptPageShare() {
        if (!/5ddd\.com$/i.test(location.hostname || '')) return;
        var m = String(location.pathname || '').match(/^(.*\/s\/[0-9A-Za-z]{8,})/);
        if (!m) return;
        var sharePath = m[1];
        var url = location.origin + sharePath;
        var sid = sharePath.split('/s/')[1].split('/')[0];

        var arr = [];
        try { arr = JSON.parse(lsGet(K_MANUAL, '[]')) || []; } catch (e) { arr = []; }
        var existed = false;
        for (var i = 0; i < arr.length; i++) {
            if (String(arr[i].url || '').indexOf('/s/' + sid) >= 0) { existed = true; break; }
        }
        if (!existed) {
            arr.unshift({ url: url, name: '' });
            lsSet(K_MANUAL, JSON.stringify(arr));
            try { resync(); } catch (e) { }
        }
        // 能直接拿到 token 就自动进入缩略图墙，省掉一次点击
        if (location.search.indexOf('kqdir=1') < 0) {
            openShare(url, '').then(function (sess) {
                var t = sess.origin + '/s/' + sess.sid + '?kqdir=1';
                setTimeout(function () {
                    try { location.replace(t); } catch (e) { location.href = t; }
                }, 260);
                return true;
            }).catch(function () {
                setTimeout(function () {
                    try { togglePanel(); } catch (e) { }
                }, 1200);
                return false;
            });
            return;
        }
        setTimeout(function () {
            try { togglePanel(); } catch (e) { }
        }, existed ? 1200 : 2600);
    }

    function boot() {
        if (enterDiag()) return;
        if (enterDir()) return;
        try { if (enterEmbed()) return; } catch (e) { }
        try { mount(); } catch (e) { }
        setTimeout(function () {
            try { adoptPageShare(); } catch (e) { }
        }, 700);
        setTimeout(function () {
            try { checkVersion(); } catch (e) { }
        }, 4000);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot, { once: true });
    } else {
        boot();
    }
})();