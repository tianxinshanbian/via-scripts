// ==UserScript==
// @name         陌路 + 找人 · 网页增强
// @namespace    ml.web
// @version      9.0.0
// @description  已并入「找人 · 照片直显」2.1.0。本脚本不再提供任何功能，仅用于提示卸载：请到 Via 脚本列表删除本项，改装 zhaogeren-photo.user.js
// @author       ml
// @match        *://27chat.me/*
// @match        *://*.27chat.me/*
// @match        *://*.poemschina.com/*
// @match        *://zhaogeren.chat/*
// @match        *://*.zhaogeren.chat/*
// @run-at       document-idle
// @grant        none
// @updateURL    https://tianxinshanbian.github.io/via-scripts/ml-web.user.js
// @downloadURL  https://tianxinshanbian.github.io/via-scripts/ml-web.user.js
// ==/UserScript==

/* 迁移提示版：功能已全部移入「找人 · 照片直显」2.1.0（zhaogeren-photo.user.js）。
   保留同名同 namespace，是为了让已装旧版的设备收到这次更新、看到提示后自行卸载，
   避免两套脚本同时接管 27chat 的媒体/表情 DOM。 */
(function () {
    'use strict';
    function mount() {
        if (!document.body || document.getElementById('mlmig-bar')) return;
        var bar = document.createElement('div');
        bar.id = 'mlmig-bar';
        bar.style.cssText = 'position:fixed;left:12px;right:12px;bottom:16px;z-index:2147483646;' +
            'padding:12px 14px;border-radius:12px;background:rgba(28,32,38,.97);color:#f2f0ea;' +
            'box-shadow:0 6px 22px rgba(0,0,0,.45);font:13px/1.5 -apple-system,"Microsoft YaHei",sans-serif;';
        bar.innerHTML = '<b>此脚本已合并下线</b>' +
            '<div style="color:#9aa3ad;margin-top:4px">功能已全部移入「找人 · 照片直显」2.1.0。' +
            '请到 Via 脚本管理里删除本脚本，只保留那条即可。</div>' +
            '<div style="margin-top:8px"><a href="https://tianxinshanbian.github.io/via-scripts/zhaogeren-photo.user.js"' +
            ' style="color:#ffd479;font-weight:600;text-decoration:none">安装合并版</a>' +
            '<span style="color:#6f7780;margin-left:12px;cursor:pointer" onclick="this.parentNode.parentNode.remove()">关闭</span></div>';
        document.body.appendChild(bar);
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
    else mount();
})();