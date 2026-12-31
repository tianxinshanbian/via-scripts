// ==UserScript==
// @name         找人 · 照片直显
// @namespace    local.zhaogeren.photo
// @version      2.1.52
// @description  合并版 2.1：找人站(zhaogeren.chat)闪图直显看图 + 陌路站(27chat.me/poemschina)媒体解锁保存·表情库排序批量删除上传·会员·VIP·见习（服务层捕获）·离开倒计时解锁·小黑屋自动学习·上传队列持久化断点续跑 · 按域名分流 · 支持在线更新
// @author       ml
// @match        *://27chat.me/*
// @match        *://*.27chat.me/*
// @match        *://27chat.site/*
// @match        *://*.27chat.site/*
// @match        *://*.poemschina.com/*
// @match        *://zhaogeren.chat/*
// @match        *://*.zhaogeren.chat/*
// @run-at       document-start
// @grant        GM_xmlhttpRequest
// @connect      *
// @updateURL    https://raw.githubusercontent.com/tianxinshanbian/via-scripts/main/zhaogeren-photo.user.js
// @downloadURL  https://raw.githubusercontent.com/tianxinshanbian/via-scripts/main/zhaogeren-photo.user.js
// ==/UserScript==
/* 由 build_merged.js 生成，勿手改。   陌路段来自 App 注入 JS 移植（浏览器能力替身见 __mlWebShim）；   找人段来自 zhaogeren-photo 1.1.0；两段按域名互斥运行。
   2.1.0 起就地更新原「找人 · 照片直显」（同 name/namespace），不再新增脚本条目。 */(function () {'use strict';try{window.__mlVer='2.1.52';}catch(e){}var __HOST = location.hostname;var IS_ZG = /(^|\.)zhaogeren\.chat$/i.test(__HOST);/* ---------------- 陌路站 ---------------- */function __mlMain() {try {/* ================= 陌路站（27chat.me）功能合集 =================   1 媒体解锁/浏览/保存 · 2 表情面板六列 · 3 表情排序/批量删除/缩略图   4 表情库采集/上传 · 5 随机聊天离开倒计时解锁 · 6 网页端表情工具条   支付与金币相关模块保留原始结构，仅运行时跳过。 */window.__mlPayBypassInstalled = 1;window.__mlLetterPayInstalled = 1;window.__mlCoinLockInstalled = 1;window.__mlFakePayAll = 1;/* ===== 浏览器端原生能力替身：把 App 里的 AnonMsg 桥替换成纯网页实现 ===== */
(function () {
  if (window.__mlWebShim) return;
  window.__mlWebShim = 1;

  function toast(t) {
    try {
      var d = document.createElement('div');
      d.textContent = String(t);
      d.style.cssText = 'position:fixed;left:50%;bottom:96px;transform:translateX(-50%);' +
        'background:rgba(17,24,39,.92);color:#fff;font:13px/1.5 -apple-system,sans-serif;' +
        'padding:8px 14px;border-radius:8px;z-index:2147483647;max-width:80vw;text-align:center;' +
        'pointer-events:none;';
      (document.body || document.documentElement).appendChild(d);
      setTimeout(function () {
        d.style.transition = 'opacity .4s'; d.style.opacity = '0';
        setTimeout(function () { try { d.remove(); } catch (e) {} }, 450);
      }, 1800);
    } catch (e) {}
  }
  window.__mlToast = toast;

  function fileName(it, n) {
    var base = (it && it.name ? String(it.name) : ('ml_' + Date.now() + '_' + n)).replace(/[\\/:*?"<>|]/g, '_');
    var ext = (it && it.type === 'video') ? '.mp4' : '.jpg';
    if (/\.(jpe?g|png|gif|webp|mp4|m4v|mov|webm)$/i.test(base)) return base;
    return base + ext;
  }

  function download(url, name) {
    if (!url) return false;
    try {
      var a = document.createElement('a');
      a.href = url;
      if (name) a.download = name;
      a.rel = 'noopener';
      a.target = '_blank';
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { try { a.remove(); } catch (e) {} }, 300);
      return true;
    } catch (e) { return false; }
  }
  window.__mlDownload = download;

  var A = window.AnonMsg = window.AnonMsg || {};

  /* 查看原图/视频 */
  A.mediaView = function (s) {
    try { var d = JSON.parse(s); window.open(d.url, '_blank', 'noopener'); } catch (e) {}
  };

  /* 单条保存 */
  A.mediaDownloadOne = function (s) {
    try {
      var d = JSON.parse(s);
      download(d.url, fileName(d, 1));
      toast('已开始保存');
    } catch (e) {}
  };

  /* 批量保存：串行触发，避免浏览器拦截连续下载 */
  A.mediaBatch = function (s) {
    try {
      var d = JSON.parse(s), items = (d && d.items) || [], i = 0;
      if (!items.length) { toast('没有可保存的媒体'); return; }
      toast('开始保存 ' + items.length + ' 个');
      (function next() {
        if (i >= items.length) { toast('已触发 ' + items.length + ' 个下载'); return; }
        var it = items[i++];
        download(it.url, fileName(it, i));
        setTimeout(next, 900);
      })();
    } catch (e) {}
  };

  /* 只读抓取类的回调：网页端无原生下载队列，静默 */
  A.mediaFetchStart = function () {};
  A.mediaFetchProgress = function () {};
  A.mediaFetchError = function () {};
  A.onRoute = function () {};
  A.emojiProgress = function () {};

  /* 注意：刻意不实现 pickEmojiMix / pickType / emojiSrvLimit，
     让表情上传走页面自身的 <input type=file> 选择，而不是 App 的相册通道。 */
})();
;/* ---- 1. 媒体解锁 / 浏览 / 保存 ---- */(function(){
if(window.__mlUnlock)return;window.__mlUnlock=1;
var ENABLED=(window.__mlMediaEnabled!==false);
var CDN='https://cdn.poemschina.com/';
function cdn(u){
  if(!u)return '';
  u=String(u);
  if(/^https?:\/\//i.test(u))return u;
  return CDN+u.replace(/^\/+/,'');
}
function mediaOf(b){return b?(b.t_media||b.b_media||''):'';}
function idOf(b){if(!b)return '';return b.t_id!=null?b.t_id:(b.b_id!=null?b.b_id:'');}
function nameOf(b){return b?(b.name||b.t_name||b.b_name||''):'';}
function parseMedia(s){
  var out=[];
  if(!s||typeof s!=='string')return out;
  var segs=s.split('₯');
  for(var i=0;i<segs.length;i++){
    var seg=segs[i];
    if(!seg||seg.length<2)continue;
    var parts=seg.split('«');
    var head=parts[0]||'';
    var type=(head.split('»')[0]||'').replace(/\s/g,'');
    var body=parts.slice(1).join('«');
    var mSep=body.match(/∵|%E2%88%B5|∷/i);
    var ci=mSep?mSep.index:-1;
    var sepLen=mSep?mSep[0].length:0;
    var url=ci>=0?body.slice(0,ci):body;
    var cover=ci>=0?body.slice(ci+sepLen):'';
    var isVideo=(type==='shipin')&&(!!cover||/PlayM|\.mp4|\.m4v|\.mov|\.webm/i.test(url));
    if(type==='shipin'&&!isVideo)type='tupian';
    if(url)out.push({type:type,url:url,cover:cover});
  }
  return out;
}
function bizLike(o){
  return !!o && typeof o==='object' &&
    (o.t_id!=null||o.b_id!=null) &&
    (o.t_media!==undefined||o.b_media!==undefined||o.t_msg!==undefined||o.b_msg!==undefined);
}
function normName(s){return String(s==null?'':s).replace(/\s+/g,'').toLowerCase();}
function findCardRoot(el){
  var n=el,up=0;
  while(n&&up<14){
    var cls=String(n.className||'');
    if(/(^|\s)(themelist|topic-item|blog-item|theme-item|feed-item|list-item)(\s|$)/i.test(cls))return n;
    n=n.parentElement;up++;
  }
  n=el;up=0;
  while(n&&up<12){
    var t=(n.innerText||'');
    if(t.indexOf('关注')>=0&&t.length<800)return n;
    n=n.parentElement;up++;
  }
  return el.parentElement;
}
function extractAuthor(root){
  if(!root)return '';
  var sels=['a[href*="user"]','a[href*="User"]','[class*="user-name"]','[class*="username"]','[class*="nickname"]','[class*="nick-name"]','[class*="author"]','[class*="name"]'];
  for(var i=0;i<sels.length;i++){
    var nodes;
    try{nodes=root.querySelectorAll(sels[i]);}catch(e){continue;}
    for(var j=0;j<nodes.length;j++){
      var tx=(nodes[j].textContent||'').replace(/\s+/g,'').trim();
      if(tx&&tx.length>=1&&tx.length<=24&&tx.indexOf('关注')<0&&tx.indexOf('粉丝')<0&&tx.indexOf('私信')<0&&tx.indexOf('帖子')<0&&tx.indexOf('回复')<0)return tx;
    }
  }
  return '';
}
function collectBiz(root){
  var out=[];
  function walk(o,d,seen,imp){
    if(!o||typeof o!=='object'||d>7||seen.indexOf(o)>=0)return;
    seen.push(o);
    if(bizLike(o))out.push({o:o,imp:!!imp,d:d,ml:String(mediaOf(o)||'').length});
    if(Array.isArray(o)){
      for(var i=0;i<o.length;i++)walk(o[i],d+1,seen,false);
    }else{
      var ks;
      try{ks=Object.keys(o);}catch(e){return;}
      for(var j=0;j<ks.length;j++){
        var k=ks[j];
        walk(o[k],d+1,seen,k==='$implicit'?true:imp);
      }
    }
  }
  try{walk(root.__ngContext__,0,[],false);}catch(e){}
  return out;
}
function pickBiz(cands,author,root){
  var an=normName(author);
  var matched=[];
  if(an){
    for(var i=0;i<cands.length;i++){
      if(normName(nameOf(cands[i].o))===an)matched.push(cands[i]);
    }
  }
  var pool=matched;
  if(!pool.length){
    pool=[];
    for(var j=0;j<cands.length;j++){
      if(cands[j].imp&&cands[j].d<=3)pool.push(cands[j]);
    }
  }
  if(!pool.length)return null;
  if(matched.length>1&&root){
    var ct0=parseCardTime(root.innerText||'');
    var cb0=cardBody(root,author);
    var best0=null,bs0=-99,ties0=0;
    for(var pi=0;pi<pool.length;pi++){
      var sc0=timeScore(ct0,bizTime(pool[pi].o))+bodyScore(cb0,pool[pi].o);
      if(sc0>bs0){bs0=sc0;best0=pool[pi].o;ties0=1;}
      else if(sc0===bs0){ties0++;}
    }
    if(best0&&bs0>0&&ties0===1)return best0;
    return null;
  }
  pool.sort(function(a,b){
    if(!!a.imp!==!!b.imp)return a.imp?-1:1;
    if(a.d!==b.d)return a.d-b.d;
    if((a.ml>0)!==(b.ml>0))return a.ml>0?-1:1;
    return 0;
  });
  return pool[0].o;
}
function findBizLegacy(node){
  function walk(o,d,seen){
    if(!o||typeof o!=='object'||d>5||seen.indexOf(o)>=0)return null;
    seen.push(o);
    if(bizLike(o))return o;
    if(Array.isArray(o)){
      for(var i=0;i<o.length;i++){var r=walk(o[i],d+1,seen);if(r)return r;}
    }else{
      var ks;try{ks=Object.keys(o);}catch(e){return null;}
      for(var j=0;j<ks.length;j++){var r2=walk(o[ks[j]],d+1,seen);if(r2)return r2;}
    }
    return null;
  }
  var n=node,up=0;
  while(n&&up<14){
    if(n.__ngContext__){var hit=walk(n.__ngContext__,0,[]);if(hit)return hit;}
    n=n.parentElement;up++;
  }
  return null;
}
function normTxt(s){
  return String(s==null?'':s).replace(/\s+/g,'')
    .replace(/[，。！？、~～…\.\,\!\?：:；;“”"'‘’（）()\[\]【】]/g,'').toLowerCase();
}
function parseCardTime(txt){
  if(!txt)return null;
  var m=String(txt).match(/(\d{4})-(\d{1,2})-(\d{1,2})[ T](\d{1,2}):(\d{2})/);
  if(m)return {y:+m[1],mo:+m[2],d:+m[3],h:+m[4],mi:+m[5]};
  m=String(txt).match(/(\d{1,2})-(\d{1,2})\s+(\d{1,2}):(\d{2})/);
  if(m)return {mo:+m[1],d:+m[2],h:+m[3],mi:+m[4]};
  return null;
}
function bizTime(b){
  if(!b)return null;
  var ss=String(b.t_time||b.b_time||b.t_uptime||'');
  var m=ss.match(/(\d{4})-(\d{1,2})-(\d{1,2})[T ](\d{1,2}):(\d{2})/);
  if(m)return {y:+m[1],mo:+m[2],d:+m[3],h:+m[4],mi:+m[5]};
  return null;
}
function timeScore(ct,bt){
  if(!ct||!bt)return 0;
  if(ct.mo!==bt.mo||ct.d!==bt.d||ct.h!==bt.h||ct.mi!==bt.mi)return -2;
  if(ct.y&&bt.y&&ct.y!==bt.y)return -2;
  return 2;
}
function cardBody(root,author){
  if(!root)return '';
  var lines=(root.innerText||'').split(/\n/),out=[];
  var an=normTxt(author);
  for(var i=0;i<lines.length;i++){
    var t=lines[i].replace(/\s+/g,' ').trim();
    if(!t)continue;
    var nt=normTxt(t);
    if(an&&nt===an)continue;
    if(/^\d{1,2}-\d{1,2}( \d{1,2}:\d{2})?$/.test(t))continue;
    if(/\d{4}-\d{1,2}-\d{1,2}/.test(t)&&/\d{1,2}:\d{2}/.test(t))continue;
    if(/已关注|关注用户|加好友|取消关注|^关注$|粉丝|私信/.test(t))continue;
    if(/回复或点赞后可见|点赞后可见|回复后可见|仅好友可见|私密圈子/.test(t))continue;
    if(/保存本条全部|保存全部|^保存$|^⬇/.test(t))continue;
    if(/^(美图分享|原创自拍|文学艺术|社区优质推荐帖|搞笑|视频|图片)?\s*\d+$/.test(t))continue;
    if(/^\d+$/.test(t))continue;
    if(/^[👁💬👍❤️\d\s]+$/.test(t))continue;
    out.push(t);
  }
  return normTxt(out.join(''));
}
function bodyScore(cb,b){
  if(!cb||!b)return 0;
  var mb=normTxt(b.t_msg||b.b_msg||'');
  if(!mb)return 0;
  if(cb===mb)return 3;
  if(cb.length>=2&&mb.length>=2&&(cb.indexOf(mb)>=0||mb.indexOf(cb)>=0))return 2;
  var n=Math.min(cb.length,mb.length,10);
  if(n>=2&&cb.slice(0,n)===mb.slice(0,n))return 1;
  return -1;
}
// 行级 $implicit：Angular *ngFor 行上下文，精确对应当前卡片。
// 注意 $implicit 常是 NgForOfContext 原型 getter，Object.keys 枚举不到，必须直接属性访问。
function findImplicitBiz(root,author){
  if(!root)return null;
  var nodes=[root];
  var pp=root.parentElement;
  for(var u=0;u<2&&pp;u++){nodes.push(pp);pp=pp.parentElement;}
  var found=[],seenId={};
  for(var ni=0;ni<nodes.length;ni++){
    var ctx;
    try{ctx=nodes[ni].__ngContext__;}catch(e){continue;}
    if(!Array.isArray(ctx))continue;
    for(var j=0;j<ctx.length;j++){
      var v=ctx[j];
      if(!v||typeof v!=='object')continue;
      var cand=null;
      try{if(bizLike(v))cand=v;}catch(e){}
      if(!cand){try{var im=v.$implicit;if(bizLike(im))cand=im;}catch(e){}}
      if(cand){
        var id=String(idOf(cand)||'');
        if(id&&seenId[id])continue;
        if(id)seenId[id]=1;
        found.push(cand);
      }
    }
  }
  if(!found.length)return null;
  if(found.length===1)return found[0];
  var ct=parseCardTime(root.innerText||'');
  var cb=cardBody(root,author);
  var best=null,bs=-99,ties=0;
  for(var k=0;k<found.length;k++){
    var sc=timeScore(ct,bizTime(found[k]))+bodyScore(cb,found[k]);
    if(sc>bs){bs=sc;best=found[k];ties=1;}
    else if(sc===bs){ties++;}
  }
  if(best&&bs>0&&ties===1)return best;
  return null;
}

function findBiz(node){
  try{
    var root=findCardRoot(node);
    var author=extractAuthor(root);
    var imp=findImplicitBiz(root,author);
    if(imp)return imp;
    if(author){
      var cands=collectBiz(root);
      var hit=pickBiz(cands,author,root);
      if(hit)return hit;
      return null;
    }
  }catch(e){}
  return findBizLegacy(node);
}
function visible(el){try{var r=el.getBoundingClientRect();return r.width>0&&r.height>0;}catch(e){return false;}}
function isLockTip(el){
  var t=(el.textContent||'').replace(/\s+/g,'');
  return t.indexOf('回复或点赞后可见')>=0||t.indexOf('点赞后可见')>=0||t.indexOf('回复后可见')>=0;
}
function isHideTip(el){
  var t=(el.textContent||'').replace(/\s+/g,'');
  return t.indexOf('仅好友可见')>=0||t.indexOf('私密圈子')>=0;
}
function callJava(method,arg){
  try{if(window.AnonMsg&&typeof AnonMsg[method]==='function')AnonMsg[method](arg||'');}catch(e){}
}
function makeItem(m,biz){
  var bid=String(idOf(biz)||'');
  var wrap=document.createElement('div');
  wrap.setAttribute('data-ml-unlock-for',bid);
  wrap.style.cssText='margin:6px 0;position:relative;';
  var url=cdn(m.url),cover=cdn(m.cover);
  if(m.type==='shipin'){
    var box=document.createElement('div');
    box.style.cssText='position:relative;width:100%;border-radius:8px;overflow:hidden;background:transparent;';
var vid=document.createElement('video');
vid.src=url;
if(cover)vid.poster=cover;
vid.controls=true;vid.preload='metadata';vid.playsInline=true;
vid.setAttribute('playsinline','');vid.setAttribute('webkit-playsinline','');
vid.style.cssText='width:100%;height:auto;display:block;background:transparent;';
vid.addEventListener('click',function(e){e.stopPropagation();},false);
vid.addEventListener('error',function(){
  try{
    vid.style.display='none';
    if(cover){var im=document.createElement('img');im.src=cover;im.style.cssText='width:100%;height:auto;display:block;';box.appendChild(im);}
    var pb=document.createElement('div');pb.textContent='▶ 点击播放';
    pb.style.cssText='position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);background:rgba(0,0,0,.62);color:#fff;padding:10px 18px;border-radius:20px;font-size:14px;';
    box.appendChild(pb);
    box.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();callJava('mediaView',JSON.stringify({url:url,type:'video',cover:cover}));},true);
  }catch(e){}
});
box.appendChild(vid);
    wrap.appendChild(box);
  }else{
    var im2=document.createElement('img');
    im2.src=url;
    im2.style.cssText='width:100%;display:block;border-radius:8px;';
    im2.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();callJava('mediaView',JSON.stringify({url:url,type:'image',cover:''}));},true);
    wrap.appendChild(im2);
  }
  var dl=document.createElement('div');
  dl.textContent='⬇ 保存';
  dl.style.cssText='position:absolute;right:6px;bottom:6px;background:rgba(0,0,0,.62);color:#fff;font-size:11px;line-height:1;padding:5px 9px;border-radius:12px;';
if(m.type==='shipin'){dl.style.top='6px';dl.style.bottom='auto';}
  dl.addEventListener('click',function(e){
    e.preventDefault();e.stopPropagation();
    callJava('mediaDownloadOne',JSON.stringify({t_id:bid,name:nameOf(biz),type:m.type,url:url,cover:cover}));
  },true);
  wrap.appendChild(dl);
  return wrap;
}
function makeAllButton(ms,bid,nm){
  var b=document.createElement('div');
  b.textContent='⬇ 保存本条全部 '+ms.length+' 个图片/视频';
  b.style.cssText='margin:4px 0;padding:9px 10px;border-radius:8px;background:#2E7D32;color:#fff;font-size:13px;text-align:center;';
  b.addEventListener('click',function(e){
    e.preventDefault();e.stopPropagation();
    var arr=[];
    for(var q=0;q<ms.length;q++){var mm=ms[q];arr.push({t_id:bid,name:nm,type:mm.type,url:cdn(mm.url),cover:cdn(mm.cover)});}
    callJava('mediaBatch',JSON.stringify({themeid:'',count:arr.length,items:arr}));
  },true);
  return b;
}
function makeImageGrid(imgs,biz){
  var n=imgs.length;
  var grid=document.createElement('div');
  grid.setAttribute('data-ml-unlock-for',String(idOf(biz)||''));
  grid.style.cssText='display:grid;gap:4px;margin:6px 0;';
  if(n===1){grid.style.gridTemplateColumns='minmax(0,220px)';grid.style.maxWidth='70%';}
  else if(n===2){grid.style.gridTemplateColumns='repeat(2,1fr)';grid.style.maxWidth='74%';}
  else{grid.style.gridTemplateColumns='repeat(3,1fr)';}
  for(var i=0;i<n;i++){
    (function(m){
      var cell=document.createElement('div');
      cell.style.cssText='position:relative;border-radius:8px;overflow:hidden;background:#111;';
      if(n>1){cell.style.paddingTop='100%';}
      var im=document.createElement('img');
      im.src=cdn(m.url);
      if(n>1){im.style.cssText='position:absolute;top:0;left:0;width:100%;height:100%;object-fit:cover;display:block;';}
      else{im.style.cssText='display:block;width:100%;height:auto;border-radius:8px;';}
      im.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();callJava('mediaView',JSON.stringify({url:cdn(m.url),type:'image',cover:''}));},true);
      cell.appendChild(im);
      var dl=document.createElement('div');
      dl.textContent='⬇';
      dl.title='保存这张';
      dl.style.cssText='position:absolute;right:4px;bottom:4px;background:rgba(0,0,0,.62);color:#fff;font-size:10px;line-height:1;padding:4px 6px;border-radius:10px;';
      dl.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();callJava('mediaDownloadOne',JSON.stringify({t_id:String(idOf(biz)||''),name:nameOf(biz),type:m.type,url:cdn(m.url),cover:cdn(m.cover)}));},true);
      cell.appendChild(dl);
      grid.appendChild(cell);
    })(imgs[i]);
  }
  return grid;
}
function scan(){
  if(!ENABLED)return;
  var tips=document.querySelectorAll('*');
  for(var i=0;i<tips.length;i++){
    var el=tips[i];
    if(el.children.length!==0)continue;
    var isLock=isLockTip(el),isHide=isHideTip(el);
    if((!isLock&&!isHide)||!visible(el))continue;
    var host=el.parentElement;
    if(!host)continue;
    var biz=findBiz(el);
    if(!biz||!mediaOf(biz))continue;
    var ms=parseMedia(mediaOf(biz));
    if(!ms.length)continue;
    if(isHide){try{if(!window.__mlHideLog)window.__mlHideLog={};var hk=String(idOf(biz));if(!window.__mlHideLog[hk]){window.__mlHideLog[hk]=1;console.log('MLMEDIA:hide t='+hk+' raw='+String(mediaOf(biz)).slice(0,360)+' parsed='+JSON.stringify(ms).slice(0,360));}}catch(e){}}
    var bid=String(idOf(biz));
    var nm=nameOf(biz);
    if(host.querySelector('[data-ml-unlock-for="'+bid+'"]'))continue;
    var frag=document.createDocumentFragment();
    if(ms.length>1)frag.appendChild(makeAllButton(ms,bid,nm));
    var imgs=[],vids=[];
    for(var k=0;k<ms.length;k++){if(ms[k].type==='shipin'){vids.push(ms[k]);}else{imgs.push(ms[k]);}}
    if(imgs.length)frag.appendChild(makeImageGrid(imgs,biz));
    for(var vv=0;vv<vids.length;vv++)frag.appendChild(makeItem(vids[vv],biz));
    if(el.nextSibling)host.insertBefore(frag,el.nextSibling);else host.appendChild(frag);
  }
}
function collect(){
  var themeid=(location.pathname.match(/\/theme\/(\d+)/)||[])[1]||'';
  var items=[],seen={},compSeen=(window.WeakSet?new WeakSet():null);
  var LIST_KEYS=['ListData','BlogList','ThemeList','MediaList','ThemeData','DataList','list','data'];
  function addRow(b){
    if(!b||typeof b!=='object')return;
    var media=mediaOf(b);
    if(!media)return;
    var ms=parseMedia(media);
    var bid=String(idOf(b)||'');
    var nm=nameOf(b);
    for(var k=0;k<ms.length;k++){
      var m=ms[k];
      if(m.type!=='tupian'&&m.type!=='shipin')continue;
      var url=cdn(m.url);
      var key=bid+'_'+url;
      if(seen[key])continue;seen[key]=1;
      items.push({t_id:bid,name:nm,type:m.type,url:url,cover:cdn(m.cover)});
    }
  }
  var els=document.querySelectorAll('*');
  for(var i=0;i<els.length;i++){
    var ctx=els[i].__ngContext__;
    if(!Array.isArray(ctx))continue;
    for(var j=0;j<ctx.length;j++){
      var v=ctx[j];
      if(!v||typeof v!=='object'||Array.isArray(v))continue;
      if(compSeen){if(compSeen.has(v))continue;compSeen.add(v);}
      for(var kk=0;kk<LIST_KEYS.length;kk++){
        var arr=v[LIST_KEYS[kk]];
        if(Array.isArray(arr)){
          for(var r=0;r<arr.length;r++)addRow(arr[r]);
        }
      }
      // v103 详情页：组件自身或一层嵌套对象（BlogInfo/CurrentBlog/Detail 等）也可能是单条动态
      addRow(v);
      var vks;try{vks=Object.keys(v);}catch(e2){vks=[];}
      for(var vk=0;vk<vks.length;vk++){
        var ov=v[vks[vk]];
        if(ov&&typeof ov==='object'&&!Array.isArray(ov))addRow(ov);
      }
    }
  }
  return {themeid:themeid,count:items.length,items:items};
}
window.__mlCollectTheme=function(){return collect();};
window.__mlCollectAndSend=function(){
  var data=collect();
  callJava('mediaBatch',JSON.stringify(data));
};
function findHttp(){
  if(window.__mlHttp)return window.__mlHttp;
  function isHttp(h){return h&&typeof h==='object'&&typeof h.get==='function'&&typeof h.post==='function'&&typeof h.request==='function';}
  function deep(o,d,seen){
    if(!o||typeof o!=='object'||d>3||seen.indexOf(o)>=0)return null;
    seen.push(o);
    if(isHttp(o))return o;
    if(o.http&&isHttp(o.http))return o.http;
    if(Array.isArray(o)){for(var i=0;i<o.length;i++){var r=deep(o[i],d+1,seen);if(r)return r;}}
    else{var ks;try{ks=Object.keys(o);}catch(e){return null;}
      for(var k=0;k<ks.length;k++){var r2=deep(o[ks[k]],d+1,seen);if(r2)return r2;}}
    return null;
  }
  var els=document.querySelectorAll('*');
  for(var i=0;i<els.length;i++){
    var ctx=els[i].__ngContext__;
    if(!Array.isArray(ctx))continue;
    for(var j=0;j<ctx.length;j++){
      var v=ctx[j];
      if(!v||typeof v!=='object')continue;
      var h=isHttp(v)?v:(v.http&&isHttp(v.http)?v.http:deep(v,0,[]));
      if(h){window.__mlHttp=h;return h;}
    }
  }
  return null;
}
function asPromise(x){
  if(x&&typeof x.then==='function')return x;
  if(x&&typeof x.subscribe==='function')return new Promise(function(res,rej){x.subscribe(res,rej);});
  return Promise.resolve(x);
}
function unwrapBody(res){
  var b=res;
  if(res&&res.body!==undefined)b=res.body;
  if(typeof b==='string'){try{b=JSON.parse(b);}catch(e){}}
  return b;
}
function parseBlogRows(body){
  var msg=body?body.msg:null;
  if(msg==null&&body)msg=body.data;
  if(typeof msg==='string'){try{msg=JSON.parse(msg);}catch(e){return [];}}
  if(!Array.isArray(msg))return [];
  var rows=[];
  for(var i=0;i<msg.length;i++){
    var r=msg[i];
    if(typeof r==='string'){try{r=JSON.parse(r);}catch(e){continue;}}
    if(r&&typeof r==='object')rows.push(r);
  }
  return rows;
}
window.__mlFetchUserBlogs=function(uid,maxPages){
  uid=String(uid||'');maxPages=maxPages||100;
  var http=findHttp();
  if(!http){callJava('mediaFetchError',JSON.stringify({msg:'no-http'}));return;}
  var items=[],seen={},seenIds={},page=0,emptyStreak=0;
  function addRow(b){
    if(!b||typeof b!=='object')return;
    var media=mediaOf(b);if(!media)return;
    var ms=parseMedia(media);var bid=String(idOf(b)||'');var nm=nameOf(b);
    for(var k=0;k<ms.length;k++){
      var m=ms[k];if(m.type!=='tupian'&&m.type!=='shipin')continue;
      var url=cdn(m.url);var key=bid+'_'+url;
      if(seen[key])continue;seen[key]=1;
      items.push({t_id:bid,name:nm,type:m.type,url:url,cover:cdn(m.cover)});
    }
  }
  function finish(){
    callJava('mediaBatch',JSON.stringify({themeid:'user:'+uid,count:items.length,items:items}));
  }
  function nextPage(){
    if(page>=maxPages){finish();return;}
    page++;
    var params={userid:uid,page:page};
    var req;
    try{req=http.get('/Forum/GetBlog',params);}catch(e){req=http.get('/Forum/GetBlog?userid='+encodeURIComponent(uid)+'&page='+page);}
    asPromise(req).then(function(res){
      var body=unwrapBody(res);
      var rows=parseBlogRows(body);
      callJava('mediaFetchProgress',JSON.stringify({page:page,got:items.length}));
      if(!rows.length){
        if(page===1){
          var em=body&&body.msg;
          if(typeof em==='string'&&em.charAt(0)!=='['){callJava('mediaFetchError',JSON.stringify({msg:em}));return;}
        }
        finish();return;
      }
      var newIds=0;
      for(var i=0;i<rows.length;i++){
        var bid=String(idOf(rows[i])||'');
        if(bid&&!seenIds[bid]){seenIds[bid]=1;newIds++;}
        addRow(rows[i]);
      }
      if(newIds===0){emptyStreak++;}else{emptyStreak=0;}
      if(emptyStreak>=2){finish();return;}
      setTimeout(nextPage,350);
    }).catch(function(e){
      if(page===1&&items.length===0){callJava('mediaFetchError',JSON.stringify({msg:String(e&&e.message||e)}));}
      else{finish();}
    });
  }
  callJava('mediaFetchStart',JSON.stringify({uid:uid,max:maxPages}));
  nextPage();
};
window.__mlMediaSetEnabled=function(on){
  ENABLED=!!on;
  if(ENABLED){schedule();}else{
    var ws=document.querySelectorAll('[data-ml-unlock-for]');
    for(var i=0;i<ws.length;i++){try{ws[i].remove();}catch(e){}}
  }
};
window.__mlCloseTopOverlay=function(){
  try{
    function vis(el){if(!el)return false;var r=el.getBoundingClientRect();if(r.width<=0||r.height<=0)return false;var cs=getComputedStyle(el);return cs.display!=='none'&&cs.visibility!=='hidden'&&cs.opacity!=='0';}
    function closeBtn(root){
      var sels=['button[aria-label*="close" i]','.close-button','.modal-close','.modal-close-button','ion-back-button','.pswp__button--close'];
      for(var i=0;i<sels.length;i++){var b=root.querySelector(sels[i]);if(b&&vis(b))return b;}
      return null;
    }
    function dismissIonic(tag){
      var list=[].slice.call(document.querySelectorAll(tag));
      for(var i=list.length-1;i>=0;i--){
        var el=list[i];
        if(!vis(el))continue;
        if(el.classList&&(el.classList.contains('leaving')||el.classList.contains('dismissing')))return true;
        if(typeof el.dismiss==='function'){try{el.dismiss();return true;}catch(e){}}
        var b=closeBtn(el);
        if(b){try{b.click();return true;}catch(e){}}
        var bd=el.querySelector('ion-backdrop');
        if(bd&&vis(bd)){try{bd.click();return true;}catch(e){}}
      }
      return false;
    }
    var pswp=document.querySelector('.pswp');
    if(pswp&&vis(pswp)){var pc=pswp.querySelector('.pswp__button--close');if(pc){try{pc.click();return '1';}catch(e){}}}
    var tags=['ion-modal','ion-popover','ion-action-sheet','ion-picker'];
    for(var t=0;t<tags.length;t++){if(dismissIonic(tags[t]))return '1';}
    var dls=[].slice.call(document.querySelectorAll('[role="dialog"]'));
    for(var k=dls.length-1;k>=0;k--){
      var d=dls[k];
      if(!vis(d))continue;
      var cb=closeBtn(d);
      if(cb){try{cb.click();return '1';}catch(e){}}
    }
    return '0';
  }catch(e){return '0';}
};
function hookFollowGate(){
  if(window.__mlFollowBypass===false)return;
  var hooked=window.__mlFollowHooked;
  if(!hooked){hooked=new WeakSet();window.__mlFollowHooked=hooked;}
  var els=document.querySelectorAll('*');
  for(var i=0;i<els.length;i++){
    var ctx=els[i].__ngContext__;
    if(!Array.isArray(ctx))continue;
    for(var k=0;k<ctx.length;k++){
      var v=ctx[k];
      if(!v||typeof v!=='object')continue;
      if(typeof v.onShowquan!=='function'||typeof v.onShowPage!=='function')continue;
      if(!v.userinfo)continue;
      if(hooked.has(v))continue;
      hooked.add(v);
      try{
        v.__mlOrigShowPage=v.onShowPage;
        v.onShowPage=function(){
          if(window.__mlFollowBypass===false){
            return this.__mlOrigShowPage.apply(this,arguments);
          }
          try{
            if(this.showtype){this.onShowquan();}
            else if(typeof this.onShowbbs==='function'){this.onShowbbs();}
            else{return this.__mlOrigShowPage.apply(this,arguments);}
          }catch(e){try{this.__mlOrigShowPage.apply(this,arguments);}catch(_){}}
        };
      }catch(e){}
    }
  }
}
setTimeout(hookFollowGate,800);
setInterval(hookFollowGate,3000);
var timer=null;
function schedule(){if(timer)return;timer=setTimeout(function(){timer=null;try{scan();}catch(e){}try{hookFollowGate();}catch(e){}},300);}
try{
  var mo=new MutationObserver(function(){schedule();});
  mo.observe(document.documentElement,{childList:true,subtree:true});
}catch(e){}
setInterval(function(){if(document.hidden)return;try{scan();}catch(e){}},2000);
try{scan();}catch(e){}
// ===== v155 改写 Angular ServiceWorker 缓存中的随机聊天冷却 chunk(90->3) =====
(function(){
  if(window.__mlSwChunkPatch)return;window.__mlSwChunkPatch=1;
  var RE=/\/\d+\.[0-9a-f]{8,}\.js(\?|$)/;
  function patchCache(cn,c){
    return c.keys().then(function(reqs){
      var chain=Promise.resolve();
      reqs.forEach(function(r){
        if(!RE.test(r.url))return;
        chain=chain.then(function(){
          return c.match(r).then(function(resp){
            if(!resp||resp.status!==200)return;
            return resp.text().then(function(t){
              if(t.indexOf('this.timenum=90')<0||t.indexOf('omMore')<0)return;
              var out=t.replace(/this\.timenum=90/g,'this.timenum=3');
              var h=new Headers();
              try{resp.headers.forEach(function(v,k){h.set(k,v);});}catch(e){}
              try{h.delete('content-encoding');h.delete('content-length');h.set('Cache-Control','no-store');}catch(e){}
              var nr=new Response(out,{status:resp.status,statusText:resp.statusText,headers:h});
              return c.put(r,nr);
            });
          });
        });
      });
      return chain;
    });
  }
  function run(){
    if(!window.caches||!caches.keys)return;
    caches.keys().then(function(keys){
      return keys.reduce(function(p,cn){
        return p.then(function(){
          return caches.open(cn).then(function(c){return patchCache(cn,c);}).catch(function(){});
        });
      },Promise.resolve());
    }).catch(function(){});
  }
  run();
  setInterval(run,4000);
  ['pushState','replaceState'].forEach(function(m){
    var o=history[m];
    if(typeof o==='function'){
      history[m]=function(){var r=o.apply(this,arguments);try{run();}catch(e){}return r;};
    }
  });
  window.addEventListener('popstate',run);
})();
// ===== v153 随机聊天免等待发图：sendmore 冷却 timenum 清零+清定时器+锁 getter =====
function hookSendMore(){
  if(location.pathname.indexOf('/chat/')!==0)return;
  if(window.__mlImgWaitBypass===false)return;
  var els=document.querySelectorAll('*');
  for(var i=0;i<els.length;i++){
    var ctx=els[i].__ngContext__;
    if(!Array.isArray(ctx))continue;
    for(var k=0;k<ctx.length;k++){
      var v=ctx[k];
      if(!v||typeof v!=='object')continue;
      if(typeof v.omMore!=='function')continue;
      var ct=v.chattype;
      if(ct!==1&&!(typeof v.timenum==='number'&&v.timenum>0))continue;
      // v161: 随机聊天冷却直接归零（官方omMore要求timenum<1才放行，3秒内视频/图片仍被吞）；不清djs、不锁属性，保留官方每秒递减与Angular视图刷新
      try{if(typeof v.timenum==='number'&&v.timenum>0){v.timenum=0;}}catch(e){}
    }
  }
}
setTimeout(hookSendMore,300);
setInterval(hookSendMore,500);
var ML_MEMBER={room:null,list:[],loaded:false,loading:false,panel:null,btn:null};
function mlRoomFromUrl(u){
  try{var m=String(u||'').match(/GetUserList[^ ]*?Roomid=(\d+)/);if(m)return m[1];}catch(e){}
  return null;
}
function mlHookXhr(){
  if(window.__mlRoomHooked)return;window.__mlRoomHooked=1;
  try{
    var OX=XMLHttpRequest.prototype.open;
    XMLHttpRequest.prototype.open=function(method,url){try{var r=mlRoomFromUrl(url);if(r)ML_MEMBER.room=r;}catch(e){}return OX.apply(this,arguments);};
  }catch(e){}
  try{
    var of=window.fetch;
    if(of){window.fetch=function(input,init){try{var u=(typeof input==='string')?input:(input&&input.url);var r=mlRoomFromUrl(u);if(r)ML_MEMBER.room=r;}catch(e){}return of.apply(this,arguments);};}
  }catch(e){}
}
//v109 member search removed (feature disabled)
//mlHookXhr();
function mlChatName(){
  var p=location.pathname||'';var m=p.match(/^\/chat\/([^\/]+)/);
  if(!m)return '';
  try{return decodeURIComponent(m[1]);}catch(e){return m[1];}
}
function mlIsGroupChat(){var n=mlChatName();return !!n&&n!=='random';}
function mlAvatar(a){
  if(!a)return '';a=String(a);
  if(/^https?:\/\//i.test(a))return a;
  if(a.charAt(0)==='/')return location.origin+a;
  return CDN+a.replace(/^\/+/,'');
}
function mlRoomFromComponent(){
  try{
    var els=document.querySelectorAll('*');
    for(var i=0;i<els.length;i++){
      var ctx=els[i].__ngContext__;
      if(!Array.isArray(ctx))continue;
      for(var k=0;k<ctx.length;k++){
        var v=ctx[k];if(!v||typeof v!=='object')continue;
        var info=v.ChatInfo||(v.chat&&v.chat.ChatInfo);
        if(info&&info.Room&&info.Room[1]!=null)return String(info.Room[1]);
      }
    }
  }catch(e){}
  return null;
}
function mlEnsureBtn(){
  try{if(ML_MEMBER.btn){ML_MEMBER.btn.remove();ML_MEMBER.btn=null;}}catch(e){}
  return;
  if(window.__mlMemberSearch===false){
    if(ML_MEMBER.btn)ML_MEMBER.btn.style.display='none';return;
  }
  if(!mlIsGroupChat()){if(ML_MEMBER.btn)ML_MEMBER.btn.style.display='none';return;}
  if(ML_MEMBER.btn){ML_MEMBER.btn.style.display='flex';return;}
  var b=document.createElement('div');
  b.textContent='🔍 成员';
  b.style.cssText='position:fixed;right:12px;bottom:150px;z-index:99998;display:flex;align-items:center;gap:4px;padding:9px 13px;border-radius:22px;background:rgba(20,20,24,.82);color:#fff;font-size:13px;box-shadow:0 4px 16px rgba(0,0,0,.35);cursor:pointer;user-select:none;';
  b.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();mlOpenPanel();},true);
  document.body.appendChild(b);ML_MEMBER.btn=b;
}
function mlClosePanel(){if(ML_MEMBER.panel){ML_MEMBER.panel.remove();ML_MEMBER.panel=null;}}
function mlOpenPanel(){
  if(ML_MEMBER.panel){mlClosePanel();return;}
  var mask=document.createElement('div');
  mask.style.cssText='position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.45);display:flex;align-items:flex-end;justify-content:center;';
  var sheet=document.createElement('div');
  sheet.style.cssText='width:100%;max-width:520px;max-height:78vh;background:#17181c;border-radius:18px 18px 0 0;display:flex;flex-direction:column;overflow:hidden;color:#eee;';
  var head=document.createElement('div');
  head.style.cssText='display:flex;align-items:center;justify-content:space-between;padding:14px 16px;border-bottom:1px solid rgba(255,255,255,.08);';
  var title=document.createElement('div');title.textContent='群成员搜索';title.style.cssText='font-size:16px;font-weight:600;';
  var close=document.createElement('div');close.textContent='✕';close.style.cssText='font-size:18px;color:#999;padding:4px 8px;cursor:pointer;';
  close.addEventListener('click',mlClosePanel);
  head.appendChild(title);head.appendChild(close);
  var sw=document.createElement('div');sw.style.cssText='padding:10px 14px;';
  var input=document.createElement('input');input.type='search';input.placeholder='输入昵称或ID搜索本群成员';
  input.style.cssText='width:100%;box-sizing:border-box;padding:11px 14px;border-radius:12px;border:1px solid rgba(255,255,255,.12);background:#22242b;color:#fff;font-size:14px;outline:none;';
  sw.appendChild(input);
  var status=document.createElement('div');status.style.cssText='padding:0 16px 8px;font-size:12px;color:#8a8f99;';
  var list=document.createElement('div');list.style.cssText='flex:1;overflow-y:auto;padding:0 8px 18px;';
  sheet.appendChild(head);sheet.appendChild(sw);sheet.appendChild(status);sheet.appendChild(list);
  mask.appendChild(sheet);
  mask.addEventListener('click',function(e){if(e.target===mask)mlClosePanel();});
  document.body.appendChild(mask);ML_MEMBER.panel=mask;
  setTimeout(function(){try{input.focus();}catch(e){}},200);
  function render(){
    var kw=(input.value||'').trim().toLowerCase();
    list.innerHTML='';var rows=ML_MEMBER.list,hit=0;
    for(var i=0;i<rows.length;i++){
      var m=rows[i];var nm=String(m.Name||'');var uid=String(m.UserID||'');
      if(kw&&nm.toLowerCase().indexOf(kw)<0&&uid.indexOf(kw)<0)continue;
      hit++;
      var row=document.createElement('div');
      row.style.cssText='display:flex;align-items:center;gap:11px;padding:9px 10px;border-radius:12px;cursor:pointer;';
      row.addEventListener('mouseenter',function(){this.style.background='rgba(255,255,255,.05)';});
      row.addEventListener('mouseleave',function(){this.style.background='';});
      var av=document.createElement('img');av.src=mlAvatar(m.Avatar);
      av.style.cssText='width:42px;height:42px;border-radius:50%;object-fit:cover;background:#333;flex:0 0 auto;';
      av.onerror=function(){this.style.visibility='hidden';};
      var mid=document.createElement('div');mid.style.cssText='flex:1;min-width:0;';
      var n=document.createElement('div');n.textContent=nm||'(未命名)';
      n.style.cssText='font-size:14px;color:#f0f1f4;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;';
      var idd=document.createElement('div');idd.textContent='ID:'+uid;
      idd.style.cssText='font-size:11px;color:#8a8f99;margin-top:2px;';
      mid.appendChild(n);mid.appendChild(idd);
      row.appendChild(av);row.appendChild(mid);
      (function(uid){row.addEventListener('click',function(){try{location.href='/userbox/'+uid;}catch(e){}});})(uid);
      list.appendChild(row);
      if(hit>=200)break;
    }
    if(!hit){var em=document.createElement('div');
      em.textContent=ML_MEMBER.loaded?'没有匹配的成员':'正在加载成员…';
      em.style.cssText='text-align:center;color:#777;padding:30px 0;font-size:13px;';list.appendChild(em);}
  }
  input.addEventListener('input',render);
  function setStatus(t){status.textContent=t;}
  function loadAll(){
    if(ML_MEMBER.loading)return;
    var rid=ML_MEMBER.room||mlRoomFromComponent();
    if(rid)ML_MEMBER.room=rid;
    if(!rid){setStatus('未获取到群房间号，请先点右上角“群成员”打开一次成员列表');return;}
    if(ML_MEMBER.loaded){setStatus('已加载 '+ML_MEMBER.list.length+' 人，输入昵称/ID即时筛选');render();return;}
    ML_MEMBER.loading=true;
    var http=findHttp();
    if(!http){setStatus('页面接口未就绪，请稍后重试');ML_MEMBER.loading=false;return;}
    var page=1,all=[],seen={};
    function next(){
      setStatus('正在加载第 '+page+' 页…（已取 '+all.length+' 人）');
      var req;
      try{req=http.get('/Chat/GetUserList',{Roomid:rid,Page:page,Modal:1});}
      catch(e){req=http.get('/Chat/GetUserList?Roomid='+rid+'&Page='+page+'&Modal=1');}
      asPromise(req).then(function(res){
        var body=unwrapBody(res);var arr=body&&body.msg;
        if(typeof arr==='string'){try{arr=JSON.parse(arr);}catch(e){arr=[];}}
        if(!Array.isArray(arr))arr=[];
        var added=0;
        for(var i=0;i<arr.length;i++){var u=arr[i];if(u&&u.UserID!=null&&!seen[u.UserID]){seen[u.UserID]=1;all.push(u);added++;}}
        if(arr.length===0||added===0||page>=40){
          ML_MEMBER.list=all;ML_MEMBER.loaded=true;ML_MEMBER.loading=false;
          setStatus('共 '+all.length+' 名成员，输入昵称/ID即时筛选');render();return;
        }
        page++;setTimeout(next,280);
      }).catch(function(e){
        ML_MEMBER.loading=false;
        if(all.length){ML_MEMBER.list=all;ML_MEMBER.loaded=true;setStatus('加载中断，已取 '+all.length+' 人');render();}
        else{setStatus('成员加载失败：'+(e&&e.message||e));}
      });
    }
    next();
  }
  loadAll();render();
}
setInterval(mlEnsureBtn,1500);
setTimeout(mlEnsureBtn,800);
(function(){
  // v187: 防重哨兵——同一 document 内重复注入时不再叠加对 history.pushState/replaceState 的包装
  if(window.__mlRouteReportInstalled)return;window.__mlRouteReportInstalled=1;
  var last='';
  function report(){
    if(window.__mlKeepLevel===false)return;
    var h=location.href;if(h===last)return;last=h;
    try{if(window.AnonMsg&&AnonMsg.onRoute)AnonMsg.onRoute(h);}catch(e){}
  }
  try{
    ['pushState','replaceState'].forEach(function(k){var o=history[k];history[k]=function(){var r=o.apply(this,arguments);setTimeout(report,0);return r;};});
    window.addEventListener('popstate',function(){setTimeout(report,0);});
  }catch(e){}
})();
(function(){
  function findChatComp(){
    try{if(window.chat&&window.chat.component&&typeof window.chat.component.onMore==='function'&&window.chat.component.send&&typeof window.chat.component.send.Show==='function')return window.chat.component;}catch(e){}
    try{
      var els=document.querySelectorAll('*');
      for(var i=0;i<els.length;i++){
        var ctx=els[i].__ngContext__;
        if(!Array.isArray(ctx))continue;
        for(var k=0;k<ctx.length;k++){
          var v=ctx[k];
          if(v&&typeof v==='object'&&typeof v.onMore==='function'&&v.cache&&v.cache.UserInfo&&v.send&&typeof v.send.Show==='function'&&('chatgroup' in v))return v;
        }
      }
    }catch(e){}
    return null;
  }
  function hookOnMore(c){
    if(!c||c.__mlGateHooked)return;
    c.__mlGateHooked=true;
    var orig=c.onMore;
    c.onMore=function(Ut){
      try{
        var u=this.cache&&this.cache.UserInfo;
        if(u&&u.u_type>0){
          if(Ut===0&&window.__mlImgWaitBypass!==false){
            if(this.send&&typeof this.send.Show==='function'){
              this.send.Show(1,{group:this.chatgroup,type:this.chattype});
              try{this.showmore=false;}catch(e){}
              return;
            }
          }
          if(Ut===1){
            if(this.send&&typeof this.send.Show==='function'){
              this.send.Show(2,{group:this.chatgroup,type:this.chattype});
              try{this.showmore=false;}catch(e){}
              return;
            }
          }
          if(Ut===2){
            if(this.layout&&this.layout.showvoice&&typeof this.layout.showvoice.next==='function'){
              this.layout.showvoice.next({state:true,type:this.chattype});
              try{this.showmore=false;}catch(e){}
              return;
            }
          }
        }
      }catch(e){try{console.warn('mlGate',e);}catch(_){}}
      return orig.apply(this,arguments);
    };
  }
  // v157: 仅“图片”项(index=0)在冷却期直通；视频/通话/红包保持官方逻辑，
  // 避免强制 emit 视频与聊天视频自动化(CHAT_OPEN/系统选择器)互相干扰。
  // v183: 视频项(idx=1)直通——官方 omMore 只做 send.emit，订阅侧对视频仍拦；
  // 这里直接调用 chat.send.Show(2) 打开视频选择器（与已在标签页实测的路径一致）。
  // 视频批量队列(__mlvChatOpenRun)运行时不抢占，避免和 CHAT_OPEN 自动化抢弹窗。
  // v185: 弹窗防叠——每次 Show 都会新建一个 ion-modal，叠到两层后上层遮罩吃掉所有点击，
  // 表现为"整页卡住点不动"。这里统一收口：列出可见弹窗、只保留最上层、必要时全关。
  function mlVisibleModals(){
    var a=[],n=0;
    try{a=document.querySelectorAll("ion-modal.show-modal");}catch(e){return [];}
    var o=[];
    for(var i=0;i<a.length;i++){var r=a[i].getBoundingClientRect();if(r.width>0&&r.height>0)o.push(a[i]);}
    return o;
  }
  function mlDismissModal(el){
    try{if(el&&typeof el.dismiss==="function"){el.dismiss(null,"backdrop");return true;}}catch(e){}
    return false;
  }
  function mlKeepTopModal(){
    var a=mlVisibleModals();
    for(var i=0;i<a.length-1;i++){mlDismissModal(a[i]);}
    return a.length;
  }
  function mlCloseModals(){
    var a=[],n=0;
    try{a=document.querySelectorAll("ion-modal");}catch(e){return 0;}
    for(var i=a.length-1;i>=0;i--){if(mlDismissModal(a[i]))n++;}
    try{if(location.hash==="#modal")history.replaceState(null,"",location.pathname+location.search);}catch(e){}
    return n;
  }
  try{window.__mlCloseModals=mlCloseModals;window.__mlKeepTopModal=mlKeepTopModal;}catch(e){}
  // v187: 冷启动/刷新时站点会把 #modal 写回 URL 并重放上次的媒体弹窗，用户没操作却挡在最前，
  // 看起来像整页被盖住。这里在页面头 10s 内、用户从未触摸屏幕、且没有自动发送流程在跑时，
  // 只清理一次：有可见弹窗就关掉并清 hash，没有弹窗只清 hash。用户一碰屏幕或自动流程启动即放弃。
  try{window.__mlUserActed=window.__mlUserActed||0;}catch(e){}
  try{
    if(!window.__mlActHookBound){
      window.__mlActHookBound=1;
      var mlMarkActed=function(){window.__mlUserActed=1;};
      ['touchstart','pointerdown','mousedown','keydown'].forEach(function(k){try{document.addEventListener(k,mlMarkActed,true);}catch(e){}});
    }
    if(!window.__mlGuardBootAt)window.__mlGuardBootAt=Date.now();
  }catch(e){}
  function mlGhostGuard(){
    try{
      if(window.__mlGhostDone)return 0;
      if(Date.now()-(window.__mlGuardBootAt||0)>10000){window.__mlGhostDone=1;return 0;}
      if(window.__mlUserActed||window.__mlvChatOpenRun||window.__mlvChatOpenDone){window.__mlGhostDone=1;return 0;}
      if(location.hash!=='#modal')return 0;
      window.__mlGhostDone=1;
      var a=mlVisibleModals();
      if(a.length>0){try{console.log('MLGHOST: close replay modal');}catch(e){}return mlCloseModals();}
      try{history.replaceState(null,'',location.pathname+location.search);}catch(e){}
      return 0;
    }catch(e){return 0;}
  }
  // v185: 防叠轮询（1.5s），与 mlKeepTopModal 同作用域，确保真的在跑
  try{if(!window.__mlModalGuardTimer){window.__mlModalGuardTimer=setInterval(function(){try{mlGhostGuard();mlKeepTopModal();}catch(e){}},1500);}}catch(e){}
  try{setTimeout(function(){try{mlGhostGuard();}catch(e){}},600);}catch(e){}
  function mlOpenVideoMore(){
    try{
      if(window.__mlvChatOpenRun)return false;
      // v185: 已有可见的媒体弹窗就直接复用，不再新建，避免叠层卡死
      var vis=mlVisibleModals();
      if(vis.length>0){mlKeepTopModal();return true;}
      var ch=findChatComp();
      if(ch&&ch.send&&typeof ch.send.Show==='function'){
        ch.send.Show(2,{group:ch.chatgroup,type:ch.chattype});
        try{ch.showmore=false;}catch(e){}
        return true;
      }
    }catch(e){}
    return false;
  }
  function mlIsImgMore(self,idx){
    if(idx===1)return false;
    if(idx!==0)return false;
    try{
      var list=self&&self.morelist;
      if(Array.isArray(list)&&list.length){
        var it=list[0];
        if(typeof it==='string')return it.indexOf('图')>=0;
        if(it&&typeof it==='object'){
          var s='';try{s=JSON.stringify(it);}catch(e){}
          if(s.indexOf('图')>=0||/image|photo|picture/i.test(s))return true;
          if(it.type===0||it.type==='image')return true;
          if(self.chattype===1)return true;
          return false;
        }
      }
    }catch(e){}
    return true;
  }
  function hookOmMore(){
try{
  var __els=document.querySelectorAll('*');
  for(var __i=0;__i<__els.length;__i++){
    var __ctx=__els[__i].__ngContext__;
    if(!Array.isArray(__ctx))continue;
    for(var __k=0;__k<__ctx.length;__k++){
      var __v=__ctx[__k];
      if(!__v||typeof __v!=='object'||typeof __v.omMore!=='function'||!__v.send||!Array.isArray(__v.morelist))continue;
      var __p=Object.getPrototypeOf(__v);
      if(__p&&!__p.__mlOmProto){
        (function(proto){
          var __orig=proto.omMore;
          proto.omMore=function(n){
            try{
              var idx=(n&&typeof n==='object'&&n.index!=null)?n.index:n;
              if(idx===1&&mlOpenVideoMore())return;
              if(mlIsImgMore(this,idx)&&this.send&&typeof this.send.emit==='function'){
                this.send.emit(idx);
                return;
              }
            }catch(e){}
            return __orig.apply(this,arguments);
          };
          proto.__mlOmProto=1;
        })(__p);
      }
    }
  }
}catch(e){}
// v156 原型级 omMore 直通结束，下方保留实例级 hook 兜底
    if(window.__mlImgWaitBypass===false)return;
    var els=document.querySelectorAll('*');
    for(var i=0;i<els.length;i++){
      var ctx=els[i].__ngContext__;
      if(!Array.isArray(ctx))continue;
      for(var k=0;k<ctx.length;k++){
        var v=ctx[k];
        if(!v||typeof v!=='object'||typeof v.omMore!=='function'||v.__mlOmHooked)continue;
        (function(inst){
          var o=inst.omMore;
          try{
            inst.omMore=function(n){
              try{
                var idx=(n&&typeof n==='object'&&n.index!=null)?n.index:n;
                if(idx===1&&mlOpenVideoMore())return;
                if(mlIsImgMore(this,idx)&&this.send&&typeof this.send.emit==='function'){
                  this.send.emit(idx);
                  return;
                }
              }catch(e){}
              return o.apply(this,arguments);
            };
            inst.__mlOmHooked=true;
          }catch(e){}
        })(v);
      }
    }
  }

  function tick(){if(location.pathname.indexOf('/chat/')!==0)return;try{hookOnMore(findChatComp());}catch(e){}try{hookOmMore();}catch(e){}}
  setTimeout(tick,500);setInterval(tick,3000);
  window.__mlEnsureImgHook=function(){try{hookOmMore();}catch(e){}};
})();
(function(){
  // v187: 防重哨兵——重复注入会叠加 1s 定时器与全 DOM MutationObserver（永不 disconnect），必须先挡
  if(window.__mlSendmoreMarkInstalled)return;window.__mlSendmoreMarkInstalled=1;
  function hideMarks(root){
    try{
      var scope=root||document;
      var ms=scope.querySelectorAll?scope.querySelectorAll('sendmore .mark'):[];
      for(var i=0;i<ms.length;i++){
        var m=ms[i];
        try{
          m.style.setProperty('display','none','important');
          m.style.setProperty('visibility','hidden','important');
          m.style.setProperty('opacity','0','important');
          m.style.setProperty('pointer-events','none','important');
        }catch(e){}
      }
    }catch(e){}
  }
  function ensureStyle(){
    try{
      var st=document.getElementById('__mlSendmoreMarkCss');
      if(!st){
        st=document.createElement('style');
        st.id='__mlSendmoreMarkCss';
        st.textContent='sendmore .mark{display:none!important;visibility:hidden!important;opacity:0!important;pointer-events:none!important;}';
        (document.head||document.documentElement).appendChild(st);
      }
    }catch(e){}
    hideMarks(document);
  }
  ensureStyle();
  setInterval(ensureStyle,1000);
  var moTimer=0;
  try{
    var mo=new MutationObserver(function(){
      if(moTimer)return;
      moTimer=setTimeout(function(){moTimer=0;ensureStyle();},120);
    });
    mo.observe(document.documentElement,{childList:true,subtree:true});
  }catch(e){}
  if(!window.__mlImgClickBound){
    window.__mlImgClickBound=1;
    document.addEventListener('click',function(e){
      try{
        var sm=e.target&&e.target.closest?e.target.closest('sendmore'):null;
        if(!sm)return;
        try{if(window.__mlEnsureImgHook)window.__mlEnsureImgHook();}catch(_){}
        var mk=sm.querySelector('.mark');
        if(mk){
          try{
            mk.style.setProperty('display','none','important');
            mk.style.setProperty('visibility','hidden','important');
            mk.style.setProperty('opacity','0','important');
            mk.style.setProperty('pointer-events','none','important');
          }catch(_){}
        }
        var top=document.elementFromPoint(e.clientX,e.clientY);
        (window.__mlImgLog=window.__mlImgLog||[]).push({t:Date.now(),txt:(e.target.textContent||'').trim().slice(0,20),mark:mk?getComputedStyle(mk).display:'none',top:top?(top.tagName+'.'+(typeof top.className==='string'?top.className.slice(0,40):'')):''});
        if(window.__mlImgLog.length>60)window.__mlImgLog.shift();
      }catch(_){}
    },true);
  }
})();
(function(){
  if(window.__mlMemberGateInstalled)return;window.__mlMemberGateInstalled=1;
  function on(){return true;} /* v2.1.9 默认会员：不再读开关 */
  function patch(v){
    if(!v||typeof v!=='object'||v.__mlMemberGateHooked)return;
    try{
      if(typeof v.onApply==='function'&&typeof v.send==='function'&&('owner' in v)&&('come' in v)&&('inputmsg' in v)){
        v.__mlMemberGateHooked=1;
        var oa=v.onApply;
        v.onApply=function(){
          if(!on())return oa.apply(this,arguments);
          try{this.send();}catch(e){try{console.warn('mlFriendApply',e);}catch(_){}}
        };
      }else if(typeof v.SavaData==='function'&&typeof v.senddata==='function'&&('imgurl' in v)&&('name' in v)&&('age' in v)){
        v.__mlMemberGateHooked=1;
        var os=v.SavaData;
        v.SavaData=function(){
          if(!on())return os.apply(this,arguments);
          try{this.senddata();}catch(e){try{console.warn('mlProfileSave',e);}catch(_){}}
        };
      }else if(typeof v.onAdd==='function'&&typeof v.select==='function'&&Array.isArray(v.userlist)&&v.cache){
        v.__mlMemberGateHooked=1;
        var oadd=v.onAdd;
        v.onAdd=function(){
          if(!on())return oadd.apply(this,arguments);
          try{this.select();}catch(e){try{console.warn('mlFriendAdd',e);}catch(_){}}
        };
      }
    }catch(e){}
  }
  function scan(){
    if(!on())return;
    var els=document.querySelectorAll('*');
    for(var i=0;i<els.length;i++){
      var ctx=els[i].__ngContext__;
      if(!Array.isArray(ctx))continue;
      for(var k=0;k<ctx.length;k++){
        var v=ctx[k];
        if(v&&typeof v==='object')patch(v);
      }
    }
  }
  setTimeout(scan,500);
  setInterval(function(){if(document.hidden)return;scan();},2000);
})();
(function(){
  if(window.__mlVipLockInstalled)return;
  window.__mlVipLockInstalled=1;
  // v122 纯本地 VIP 显示锁：仅改前端渲染输入，不碰支付/扣款/服务端
  var FUTURE="2099-12-31T23:59:59.000";
  var VIP_BORDER=131; // 网页 avatar.getavatar() 内硬编码的 VIP 头像框商品ID
  var VIP_IMG="https://cdn.poemschina.com/cdn/border/vip.png";
  function on(){return true;} /* v2.1.9 默认会员：不再读开关 */
  var cacheRef=null;

  // 锁定“我自己”的 UserInfo：u_vip 恒为3（年度VIP）、u_viptime 恒为未来；
  // 原始值存到不可枚举 backing，开关关闭后按最后一次真实写入恢复。
  function lockUser(u){
    if(!u||typeof u!=="object"||u.__mlVipLock===1)return;
    try{
      var rv=(u.u_vip===undefined?0:u.u_vip);
      var rt=(u.u_viptime===undefined?null:u.u_viptime);
      Object.defineProperty(u,"__mlVipRealVip",{value:rv,configurable:true,writable:true,enumerable:false});
      Object.defineProperty(u,"__mlVipRealTime",{value:rt,configurable:true,writable:true,enumerable:false});
      Object.defineProperty(u,"u_vip",{configurable:true,enumerable:true,
        get:function(){return on()?3:(this.__mlVipRealVip||0);},
        set:function(x){try{this.__mlVipRealVip=x;}catch(e){}}
      });
      Object.defineProperty(u,"u_viptime",{configurable:true,enumerable:true,
        get:function(){return on()?FUTURE:this.__mlVipRealTime;},
        set:function(x){try{this.__mlVipRealTime=x;}catch(e){}}
      });
      u.__mlVipLock=1;
    }catch(e){}
  }

  function restoreAvatar(a){
    if(a&&a.__mlVipOrig){
      try{a.border=a.__mlVipOrig.border;a.borderurl=a.__mlVipOrig.borderurl;}catch(e){}
      try{delete a.__mlVipOrig;}catch(e){a.__mlVipOrig=null;}
    }
  }

  // 只补“父模板已判定为 VIP”的头像（a.vip===true），避免给聊天对象/好友误套金框。
  // 网页原生只在 ngOnInit 的 getavatar() 里补一次 border=131，过期后不再执行，这里周期补。
  function fixAvatar(a){
    if(!a||typeof a!=="object")return;
    if(!on()){restoreAvatar(a);return;}
    try{
      if(a.vip!==true)return;
      if(a.border&&a.border>0)return; // 用户自选了其它边框时尊重原逻辑，不覆盖
      if(!a.__mlVipOrig)a.__mlVipOrig={border:a.border,borderurl:a.borderurl};
      a.border=VIP_BORDER;
      if(typeof a.getavatar==="function"){try{a.getavatar();}catch(e){}}
      if(!a.borderurl&&cacheRef&&cacheRef.GoodsList&&cacheRef.GoodsList.length){
        for(var i=0;i<cacheRef.GoodsList.length;i++){
          var g=cacheRef.GoodsList[i];
          if(g&&g.g_id===VIP_BORDER&&g.g_url){a.borderurl=g.g_url;break;}
        }
      }
      if(!a.borderurl){
        var cu=cacheRef&&cacheRef.layout&&cacheRef.layout.cacheurl;
        if(cu&&cu.indexOf("cdn")>=0){
          a.borderurl=cu.replace(/\/+$/,"")+"/border/vip.png";
        }else{
          a.borderurl=VIP_IMG;
        }
      }
    }catch(e){}
  }

  function scan(){
    var els;
    try{els=document.querySelectorAll("*");}catch(e){return;}
    for(var i=0;i<els.length;i++){
      var ctx=els[i].__ngContext__;
      if(!Array.isArray(ctx))continue;
      for(var k=0;k<ctx.length;k++){
        var v=ctx[k];
        if(!v||typeof v!=="object")continue;
        try{
          if(v.cache&&v.cache.UserInfo&&v.cache.UserInfo.u_id!==undefined){cacheRef=v.cache;}
          else if(v.UserInfo&&v.UserInfo.u_id!==undefined&&(v.GoodsList||v.layout)){cacheRef=v;}
          if(typeof v.getavatar==="function"&&("borderurl" in v)&&("vip" in v)){fixAvatar(v);}
        }catch(e){}
      }
    }
    if(cacheRef&&cacheRef.UserInfo)lockUser(cacheRef.UserInfo);
  }

  window.__mlVipLockApi={
    scan:scan,lockUser:lockUser,fixAvatar:fixAvatar,restoreAvatar:restoreAvatar,
    setCache:function(c){cacheRef=c;}
  };
  setTimeout(scan,600);
  setInterval(function(){if(document.hidden)return;scan();},2000);
})();
(function(){
  if(window.__mlPayBypassInstalled)return;
  window.__mlPayBypassInstalled=1;
  // v123 会员支付前端跳过（用户明确授权）：仅复用原生“支付成功后”的提交函数，
  // 不伪造支付回执、不调用人民币下单；服务端仍可能扣款/拒绝。
  function on(){return true;} /* v2.1.9 默认会员：不再读开关 */
  var cacheRef=null;

  // 锁定自己的 u_member=1（“注册会员”标签 + 前端会员分支），原始值备份，关开关恢复。
  function lockMember(u){
    if(!u||typeof u!=="object"||u.__mlMemberLock===1)return;
    try{
      var rv=(u.u_member===undefined?0:u.u_member);
      Object.defineProperty(u,"__mlMemberReal",{value:rv,configurable:true,writable:true,enumerable:false});
      Object.defineProperty(u,"u_member",{configurable:true,enumerable:true,
        get:function(){return 1;},
        set:function(x){try{this.__mlMemberReal=x;}catch(e){}}
      });
      u.__mlMemberLock=1;
    }catch(e){}
  }
  // v2.1.8 固定放行：u_type 恒为 1（等价 App v233），不再随会员开关变化；原始值仍备份在 __mlUTypeReal。
  function lockUType(u){
    if(!u||typeof u!=="object"||u.__mlUTypeLock===1)return;
    try{
      var rv=(u.u_type===undefined?0:u.u_type);
      Object.defineProperty(u,"__mlUTypeReal",{value:rv,configurable:true,writable:true,enumerable:false});
      Object.defineProperty(u,"u_type",{configurable:true,enumerable:true,
        get:function(){return 1;},
        set:function(x){try{this.__mlUTypeReal=x;}catch(e){}}
      });
      u.__mlUTypeLock=1;
    }catch(e){}
  }

  function patch(v){
    if(!v||typeof v!=="object"||v.__mlPayBypassHooked)return;
    try{
      // 1) 建群/群资料：保留 name/info 前端校验，通过后直接 upsd()（内部传头像+RoomInfo）
      if(typeof v.onSave==="function"&&typeof v.upsd==="function"&&typeof v.SavaData==="function"
         &&("add" in v)&&("type" in v)&&("name" in v)&&("info" in v)&&("rename" in v)){
        v.__mlPayBypassHooked=1;
        var oroom=v.onSave;
        v.onSave=function(){
          if(!on())return oroom.apply(this,arguments);
          var nm=String(this.name==null?"":this.name).trim();
          var inf=String(this.info==null?"":this.info);
          if(nm.length<2){this.tips="name";return;}
          if(inf.length<10){this.tips="info";return;}
          try{this.upsd();}catch(e){}
        };
        return;
      }
      // 2) 商店购买边框/头像：buy() 支付成功后 senddata()，用 SetBorder 强特征防误匹配
      if(typeof v.buy==="function"&&typeof v.senddata==="function"
         &&("border" in v)&&("expires" in v)&&("type" in v)){
        var sd="";
        try{sd=v.senddata.toString();}catch(e){}
        if(sd.indexOf("/User/SetBorder")>=0){
          v.__mlPayBypassHooked=1;
          var obuy=v.buy;
          v.buy=function(){
            if(!on())return obuy.apply(this,arguments);
            try{this.senddata();}catch(e){}
          };
          return;
        }
      }
      // 3) 头像背景：onSave 支付成功后 bgconfirm()
      if(typeof v.onSave==="function"&&typeof v.bgconfirm==="function"){
        v.__mlPayBypassHooked=1;
        var obg=v.onSave;
        v.onSave=function(){
          if(!on())return obg.apply(this,arguments);
          try{this.bgconfirm();}catch(e){}
        };
        return;
      }
    }catch(e){}
  }

  function scan(){
    var els;
    try{els=document.querySelectorAll("*");}catch(e){return;}
    for(var i=0;i<els.length;i++){
      var ctx=els[i].__ngContext__;
      if(!Array.isArray(ctx))continue;
      for(var k=0;k<ctx.length;k++){
        var v=ctx[k];
        if(!v||typeof v!=="object")continue;
        try{
          if(v.cache&&v.cache.UserInfo&&v.cache.UserInfo.u_id!==undefined){cacheRef=v.cache;}
          else if(v.UserInfo&&v.UserInfo.u_id!==undefined&&(v.GoodsList||v.layout)){cacheRef=v;}
          patch(v);
        }catch(e){}
      }
    }
    if(cacheRef&&cacheRef.UserInfo){lockMember(cacheRef.UserInfo);lockUType(cacheRef.UserInfo);}
  }

  window.__mlPayBypassApi={scan:scan,lockMember:lockMember,lockUType:lockUType,patch:patch,setCache:function(c){cacheRef=c;}};
  setTimeout(scan,500);
  setInterval(function(){if(document.hidden)return;scan();},2000);
})();
(function(){
  if(window.__mlLetterPayInstalled)return;
  window.__mlLetterPayInstalled=1;
  // v124 私信/信件按条银币：仅包装“写信组件”实例的 pay.CoinPay 为成功，
  // 保留原生确认弹窗/免费额度/上传/SendLetter；不自动发送，服务端仍可能扣币或拒绝。
  function on(){return true;} /* v2.1.9 默认会员：不再读开关 */

  function patch(v){
    if(!v||typeof v!=="object"||v.__mlLetterHooked)return;
    try{
      if(typeof v.sendletter==="function"&&typeof v.SavaData==="function"
         &&typeof v.TransAlert==="function"&&typeof v.getfree==="function"){
        var src="";
        try{src=v.sendletter.toString();}catch(e){}
        if(src.indexOf("/Chat/SendLetter")<0)return; // 排除反馈页等同名方法
        var pay=v.pay;
        if(!pay||typeof pay.CoinPay!=="function")return;
        v.__mlLetterHooked=1;
        var orig=pay.CoinPay;
        var fake=Object.create(pay);
        fake.CoinPay=function(){
          if(!on())return orig.apply(pay,arguments);
          return Promise.resolve(true);
        };
        v.pay=fake;
      }
    }catch(e){}
  }

  function scan(){
    var els;
    try{els=document.querySelectorAll("*");}catch(e){return;}
    for(var i=0;i<els.length;i++){
      var ctx=els[i].__ngContext__;
      if(!Array.isArray(ctx))continue;
      for(var k=0;k<ctx.length;k++){
        var x=ctx[k];
        if(x&&typeof x==="object")patch(x);
      }
    }
  }

  window.__mlLetterPayApi={scan:scan,patch:patch};
  setTimeout(scan,500);
  setInterval(function(){if(document.hidden)return;scan();},2000);
})();
(function(){
  if(window.__mlAuthMemberInstalled)return;
  window.__mlAuthMemberInstalled=1;
  // v125 全局会员功能开关 auth.Member：
  // 仅前端放行（加好友/发帖回复/聊天语音红包/礼物/城市商店/消息操作/改名安全路由等），
  // 不碰支付、不自动提交；服务端仍可能扣币/拒绝，人民币VIP/充值不免单。
  // backing 保存服务端真实值；开关关闭时读取真实值，服务端 set 实时更新 backing。
  function on(){return true;} /* v2.1.9 默认会员：不再读开关 */
  var authRef=null;
  function lockAuth(auth){
    if(!auth||typeof auth!=="object")return;
    if(auth.__mlAuthMemberLocked)return;
    if(typeof auth.Member!=="boolean")return;
    var backing=auth.Member;
    try{
      Object.defineProperty(auth,"Member",{
        configurable:true,
        enumerable:true,
        get:function(){return on()?true:backing;},
        set:function(v){
          backing=v;
          try{auth.__mlAuthMemberBacking=v;}catch(e){}
        }
      });
      auth.__mlAuthMemberLocked=1;
      auth.__mlAuthMemberBacking=backing;
      authRef=auth;
    }catch(e){}
  }
  function scan(){
    var els;
    try{els=document.querySelectorAll("*");}catch(e){return;}
    for(var i=0;i<els.length;i++){
      var ctx=els[i].__ngContext__;
      if(!Array.isArray(ctx))continue;
      for(var k=0;k<ctx.length;k++){
        var x=ctx[k];
        if(x&&typeof x==="object"&&x.auth&&typeof x.auth==="object"
           &&("AuthSate" in x.auth)&&("Member" in x.auth)){
          lockAuth(x.auth);
        }
      }
    }
  }
  window.__mlAuthMemberApi={scan:scan,lock:lockAuth,getAuth:function(){return authRef;}};
  setTimeout(scan,500);
  setInterval(function(){if(document.hidden)return;scan();},2000);
})();
(function(){
  if(window.__mlCoinLockInstalled)return;
  window.__mlCoinLockInstalled=1;
  // v129 本机金币显示锁999999 + 金币/银币预检放行 + 兑换(type=6)提交失败本地呈现为成功。
  // 仅本机视觉/前端流程：不自动发起请求、不碰人民币充值(支付宝/微信)、不伪造真实到账；
  // 服务端账本不变，银币不会真的增加，刷新后以服务端数据为准。
  function on(){return true;} /* v2.1.9 默认会员：不再读开关 */
  function goldValue(){
    var v=parseInt(window.__mlCoinDisplay,10);
    return isNaN(v)?999999:v;
  }
  // 仅精确匹配 /Coin/GetCoin（排除 /Coin/GetCoinList 流水），金币参数 Type/type=1
  function isGoldCoin(url,params){
    if(typeof url!=="string")return false;
    if(!/\/Coin\/GetCoin(?:\?|$)/.test(url))return false;
    if(params&&typeof params==="object"){
      if(params.Type===1||params.type===1)return true;
    }
    if(/[?&](?:Type|type)=1(?:&|$)/.test(url))return true;
    return false;
  }
  // 兑换支付上下文：pay.Show(name,type,money,payid,mark)，金币->银币兑换 type=6
  var ctx={active:false,type:0,money:0,ts:0};
  function ctxAlive(){return ctx.active&&(Date.now()-ctx.ts<600000);}
  function isExchangeType(t){
    if(window.__mlFakePayAll===true)return true; // 可选：全部支付类型都本地转成功（默认关，仅兑换6）
    return t===6;
  }
  // 只处理金币/银币站内支付写接口；排除查询/轮询与人民币充值
  function isPayWriteUrl(url){
    if(typeof url!=="string")return false;
    if(/\/Coin\/GetCoin(?:List)?(?:\?|$)/.test(url))return false;
    if(/\/Coin\/GetPay(?:\?|$)/.test(url))return false;
    if(/\/Pay\/(?:AliPay|WxPay)(?:\?|$)/.test(url))return false;
    return /\/(?:Coin|Pay)\/[A-Za-z]/.test(url);
  }
  // v173 装扮商城购买：/User/SetBorder 服务端常因金币/商品校验返回 state<=0，前端把失败体改写成成功，
  // 让组件走原生成功分支（本地更新头像/边框、成功提示、关窗）。真实 state>0 不干预。
  function isShopWriteUrl(url){
    if(!url)return false;
    return /\/User\/SetBorder(?:\?|$)/.test(url);
  }
  // v174 金币->银币兑换：链路为 pay.exchange()+GoldPay+6位支付密码框，最终 POST /Coin/CoinPay，
  // 全程不调用 pay.Show(type=6)，ctx 不激活；这里按 PayType=6 精确识别兑换提交，失败也本地转成功。
  // 仅 PayType=6(兑换) 放行；礼物/信件/道具等其它 CoinPay 业务类型不扩大，人民币充值/提现不碰。
  function isExchangeCoinPay(url,body){
    if(typeof url!=="string")return false;
    if(!/\/Coin\/CoinPay(?:\?|$)/.test(url))return false;
    var pt=null;
    try{
      if(body&&typeof body==="object"){
        if(typeof body.get==="function"){try{pt=body.get("PayType");}catch(e){}}
        if(pt===null||pt===undefined){pt=body.PayType;if(pt===undefined)pt=body.paytype;}
      }else if(typeof body==="string"&&body){
        var m=body.match(/(?:^|&)PayType=([^&]+)/i);
        if(m)pt=decodeURIComponent(m[1]);
      }
    }catch(e){}
    return Number(pt)===6;
  }
  // 把业务失败响应体改成成功：state=1，msg 给成功文案；保留响应头(Token/NewID)
  function rewriteBody(resp){
    if(!resp||typeof resp!=="object")return resp;
    var body=resp.body;
    if(!body||typeof body!=="object"||Array.isArray(body))return resp;
    var st=Number(body.state);
    if(st>0)return resp;
    var nb;
    try{
      nb={};
      for(var k in body){if(Object.prototype.hasOwnProperty.call(body,k))nb[k]=body[k];}
    }catch(e){nb=body;}
    nb.state=1;
    try{
      var m=typeof nb.msg==="string"?nb.msg:"";
      if(!m||/余额|不足|失败|错误|密码|重试|yebz|mmcw|fail/i.test(m))nb.msg="支付成功";
    }catch(e){}
    if(typeof resp.clone==="function"){
      try{return resp.clone({body:nb});}catch(e){}
    }
    var cp={};
    try{
      for(var k2 in resp){if(Object.prototype.hasOwnProperty.call(resp,k2))cp[k2]=resp[k2];}
    }catch(e){cp=resp;}
    cp.body=nb;
    return cp;
  }
  // 包装 get/post 的订阅，在组件收到响应前改写失败体（不依赖具体兑换接口名）
  function hookVerb(http,verb){
    if(typeof http[verb]!=="function"||http["__ml"+verb+"Hooked"])return;
    http["__ml"+verb+"Hooked"]=1;
    var orig=http[verb];
    http[verb]=function(url){
      var obs;
      try{obs=orig.apply(this,arguments);}catch(e){throw e;}
      try{
        var shopWrite=isShopWriteUrl(url);
        var exchangePay=false;
        try{exchangePay=(verb==="post")&&isExchangeCoinPay(url,arguments[1]);}catch(e){}
        if(on()&&((ctxAlive()&&isPayWriteUrl(url))||shopWrite||exchangePay)&&obs&&typeof obs.subscribe==="function"){
          var origSub=obs.subscribe;
          obs.subscribe=function(a,b,c){
            if(typeof a==="function"){
              var next=a;
              var wrapped=function(resp){
                try{resp=rewriteBody(resp);}catch(e){}
                return next(resp);
              };
              return origSub.call(this,wrapped,b,c);
            }
            if(a&&typeof a==="object"&&typeof a.next==="function"){
              var onext=a.next;
              a.next=function(resp){
                try{resp=rewriteBody(resp);}catch(e){}
                return onext.call(a,resp);
              };
              return origSub.call(this,a,b,c);
            }
            return origSub.apply(this,arguments);
          };
        }
      }catch(e){}
      return obs;
    };
  }
  // 1) http(root 单例)：金币查询 body.coin 改本地值；兑换提交失败本地转成功
  function patchHttp(http){
    if(!http||typeof http.geturl!=="function"||http.__mlCoinHttpHooked)return;
    http.__mlCoinHttpHooked=1;
    var orig=http.geturl;
    http.geturl=function(url,params){
      var p;
      try{p=orig.apply(this,arguments);}catch(e){throw e;}
      try{
        if(isGoldCoin(url,params)&&p&&typeof p.then==="function"){
          return p.then(function(body){
            if(on()&&body&&typeof body==="object"&&!("length" in body)&&("coin" in body)){
              try{body.coin=goldValue();}catch(e){}
            }
            return body;
          });
        }
      }catch(e){}
      return p;
    };
    hookVerb(http,"get");
    hookVerb(http,"post");
  }
  // 2) pay 服务：GoldPay/CoinPay 预检放行；Show 记录兑换上下文，弹窗关闭即清除
  function patchPay(pay){
    if(!pay||typeof pay.GoldPay!=="function"||typeof pay.CoinPay!=="function"||pay.__mlCoinPayHooked)return;
    pay.__mlCoinPayHooked=1;
    var og=pay.GoldPay,oc=pay.CoinPay;
    pay.GoldPay=function(){
      if(!on())return og.apply(this,arguments);
      return Promise.resolve(true);
    };
    pay.CoinPay=function(){
      if(!on())return oc.apply(this,arguments);
      return Promise.resolve(true);
    };
    if(typeof pay.Show==="function"&&!pay.__mlShowHooked){
      pay.__mlShowHooked=1;
      var oShow=pay.Show;
      pay.Show=function(name,type,money,payid,mark){
try{if(on()&&type!==5&&type!==6&&Array.isArray(payid)&&payid.indexOf(3)>=0&&payid.indexOf(1)<0&&payid.indexOf(2)<0){return Promise.resolve({data:true});}}catch(e){}
        var isEx=false;
        try{isEx=on()&&isExchangeType(type);}catch(e){}
        if(isEx){
          ctx.active=true;ctx.type=type;ctx.money=money;ctx.ts=Date.now();
          var p=oShow.apply(this,arguments);
          try{
            if(p&&typeof p.then==="function"){
              p.then(function(){ctx.active=false;},function(){ctx.active=false;});
            }
          }catch(e){}
          return p;
        }
        return oShow.apply(this,arguments);
      };
    }
  }
  function scan(){
    var els;
    try{els=document.querySelectorAll("*");}catch(e){return;}
    for(var i=0;i<els.length;i++){
      var ctxEl=els[i].__ngContext__;
      if(!Array.isArray(ctxEl))continue;
      for(var k=0;k<ctxEl.length;k++){
        var x=ctxEl[k];
        if(!x||typeof x!=="object")continue;
        try{
          if(x.http&&typeof x.http.geturl==="function")patchHttp(x.http);
          if(typeof x.GoldPay==="function"&&typeof x.CoinPay==="function"){
            patchPay(x);
            if(x.http)patchHttp(x.http);
          }
          if(typeof x.geturl==="function"&&typeof x.get==="function"&&x.httpUrl){patchHttp(x);}
        }catch(e){}
      }
    }
  }
  window.__mlCoinLockApi={
    scan:scan,
    patchHttp:patchHttp,
    patchPay:patchPay,
    setGold:function(v){window.__mlCoinDisplay=v;},
    setFakeAll:function(b){window.__mlFakePayAll=!!b;},
    setEnabled:function(b){window.__mlChatMemberBypass=b;},
    ctx:ctx
  };
  setTimeout(scan,500);
  setInterval(function(){if(document.hidden)return;scan();},2000);
})();
(function(){
  if(window.__mlChatPropUnlockInstalled)return;
  window.__mlChatPropUnlockInstalled=1;
  // v131 聊天道具/礼物/群管入口前端全开 + Prop/Gift/Recall WS发送只读诊断。
  // 仅前端可见性与金币支付确认；WS Prop/Gift/Recall 由服务端校验金币/管理员/权限，前端无法伪造服务端结果。
  function on(){return true;} /* v2.1.9 默认会员：不再读开关 */
  function log(m){try{console.log("MLPROP:"+m);}catch(e){}}
  function lockBool(x,key){
    if(!x||x["__mlLock_"+key])return;
    if(!(key in x))return;
    var backing=x[key];
    try{
      Object.defineProperty(x,key,{configurable:true,enumerable:true,
        get:function(){return on()?true:backing;},
        set:function(v){backing=v;}});
      x["__mlLock_"+key]=1;
    }catch(e){}
  }
  function hookChat(x){
    if(!x||x.__mlPropHooked)return;
    if(typeof x.Prop!=="function"&&typeof x.Gift!=="function"&&typeof x.RellCall!=="function")return;
    x.__mlPropHooked=1;
    function wrap(name){
      var orig=x[name];
      if(typeof orig!=="function")return;
      x[name]=function(){
        try{
          var a=Array.prototype.slice.call(arguments);
          log(name+" group="+x.ChatGroup+" type="+x.ChatType+" args="+JSON.stringify(a));
        }catch(e){}
        return orig.apply(this,arguments);
      };
    }
    wrap("Prop");wrap("Gift");wrap("RellCall");
  }
  function scan(){
    var els;
    try{els=document.querySelectorAll("*");}catch(e){return;}
    for(var i=0;i<els.length;i++){
      var ctx=els[i].__ngContext__;
      if(!Array.isArray(ctx))continue;
      for(var k=0;k<ctx.length;k++){
        var x=ctx[k];
        if(!x||typeof x!=="object")continue;
        try{
          if(x.item&&x.chat&&x.auth&&("showban" in x)&&("showrecall" in x)){
            lockBool(x,"showban");
            lockBool(x,"showrecall");
          }
          if(x.connection&&(typeof x.Prop==="function"||typeof x.Gift==="function")){
            hookChat(x);
          }
        }catch(e){}
      }
    }
  }
  window.__mlChatPropApi={scan:scan,setEnabled:function(b){window.__mlChatMemberBypass=b;}};
  setTimeout(scan,500);
  setInterval(function(){if(document.hidden)return;scan();},2000);
})();
(function(){
  if(window.__mlHistExpandInstalled)return;
  window.__mlHistExpandInstalled=1;
  // v180 图片/视频“历史”扩展：历史数据来自后端 /Chat/GetHistory（服务端固定返回10条，无分页参数），
  // 前端 gethistory() 又硬编码只画 5列×2行=10 格。这里不改服务端：
  // 1) 拦截 /Upload 响应，把本机发送成功的图片/视频 url 记到 localStorage；
  // 2) 在图片选择器 gethistory() 之后把本地记录合并进历史，并把渲染上限放开（默认40，可调）。
  var KEY="__mlHistLocal";
  // v183: 历史默认条数 40 -> 50（照片/视频同一上限），旧默认值自动升级
  try{if(localStorage.getItem("__mlHistLimit")==="40")localStorage.setItem("__mlHistLimit","50");}catch(e){}
  function limit(){
    var n=parseInt(localStorage.getItem("__mlHistLimit")||"50",10);
    if(!isFinite(n)||n<10)n=50;
    if(n>200)n=200;
    return n;
  }
  function load(){
    var a=[];
    try{a=JSON.parse(localStorage.getItem(KEY)||"[]");}catch(e){return [];}
    if(!Array.isArray(a))return [];
    // v184: 存量修正——旧版本把视频组合串错判成图片(media=1)，按 url 重新判定后写回
    var changed=false;
    for(var i=0;i<a.length;i++){var it=a[i];if(!it||!it.url)continue;
      var v=isVideo(it.url),was=(it.media>1);
      if(v&&!was){it.media=2;changed=true;}
      else if(!v&&was){it.media=1;changed=true;}}
    if(changed)save(a);
    return a;
  }
  function save(a){try{localStorage.setItem(KEY,JSON.stringify(a));}catch(e){}}
  // v184: 视频判定先取 ∵ 前的主串——PlayM/x.mp4∵ShowX/y.X 这种组合串原来判不成视频，被错存成 media=1，视频历史只剩服务端10条
  function isVideo(u){
    var s=String(u||""), main=s.split("u2235")[0];
    if(/^(PlayM|play)\//i.test(main))return true;
    return /[.](mp4|mov|m4v|avi|flv|mkv|webm|m3u8|ts)(\?|$)/i.test(main);
  }
  function addLocal(site,url){
    if(!url)return;
    var a=load();
    var item={media:isVideo(url)?2:1,site:site||1,url:url,ts:Date.now()};
    a=a.filter(function(x){return x&&x.url!==url;});
    a.unshift(item);
    // v183: 图片/视频各自保留 limit 条，互不挤占
    var lim=limit(),c1=0,c2=0,out=[];
    for(var i=0;i<a.length;i++){var q=a[i];if(!q||!q.url)continue;
      if(q.media>1){if(c2>=lim)continue;c2++;}else{if(c1>=lim)continue;c1++;}
      out.push(q);}
    save(out);
  }
  (function(){
    if(window.__mlHistXhrHooked)return;
    window.__mlHistXhrHooked=1;
    var XO=XMLHttpRequest.prototype.open, XS=XMLHttpRequest.prototype.send;
    XMLHttpRequest.prototype.open=function(m,u){
      try{this.__mlHistUp=(String(u||"").indexOf("/Upload")>=0);}catch(e){}
      return XO.apply(this,arguments);
    };
    XMLHttpRequest.prototype.send=function(){
      var xhr=this;
      if(xhr.__mlHistUp){
        try{
          xhr.addEventListener("load",function(){
            try{
              var d=JSON.parse(xhr.responseText);
              if(!d||!(d.state>0))return;
              var arr=d.msg||[];
              if(!Array.isArray(arr))return;
              for(var i=0;i<arr.length;i++){
                if(arr[i]&&arr[i].url)addLocal(arr[i].site,arr[i].url);
              }
            }catch(e){}
          });
        }catch(e){}
      }
      return XS.apply(this,arguments);
    };
  })();
  function rebuild(inst){
    if(!inst||!inst.cache)return;
    var wantVideo=inst.media>1;
    var list=wantVideo?inst.cache.HistoryVideoList:inst.cache.HistoryImageList;
    if(!Array.isArray(list))return;
    var loc=load(), seen={}, i;
    // v183: 视频项 url 形如 PlayM/x.mp4∵ShowX/y.X，本地与服务端可能只差封面，按主地址去重
    for(i=0;i<list.length;i++){if(list[i]&&list[i].url){seen[list[i].url]=1;seen[String(list[i].url).split("∵")[0]]=1;}}
    var merged=[];
    for(i=0;i<loc.length;i++){
      var it=loc[i];
      if(!it||!it.url)continue;
      if(isVideo(it.url)!==wantVideo)continue;
      var main=String(it.url).split("∵")[0];
      if(seen[it.url]||seen[main])continue;
      seen[it.url]=1;seen[main]=1;
      merged.push({media:wantVideo?2:1,site:it.site||1,url:it.url,add:0,__mlLocal:1});
    }
    for(i=merged.length-1;i>=0;i--)list.unshift(merged[i]);
    var lim=limit();
    if(list.length>lim)list.length=lim;
    var pages=[], per=5;
    for(i=0;i<list.length;i+=per){
      var row=[];
      for(var j=0;j<per;j++){var k=i+j;row.push(k<list.length?list[k]:null);}
      pages.push([row]);
    }
    inst.historylist=pages;
    inst.__mlHistCount=list.length;
  }
  function hookInst(x){
    if(!x||x.__mlHistHooked)return;
    if(!Array.isArray(x.historylist)||typeof x.gethistory!=="function"||!x.cache)return;
    var proto=null;
    try{proto=Object.getPrototypeOf(x);}catch(e){}
    if(!proto||typeof proto.gethistory!=="function")return;
    if(!proto.__mlHistWrapped){
      var orig=proto.gethistory;
      proto.gethistory=function(){
        var r;
        try{r=orig.apply(this,arguments);}catch(e){throw e;}
        try{rebuild(this);}catch(e){}
        return r;
      };
      proto.__mlHistWrapped=1;
    }
    if(!proto.__mlHistChooseWrapped&&typeof proto.onChoose==="function"){
      var __oc=proto.onChoose;
      proto.onChoose=function(e){
        var r=__oc.apply(this,arguments);
        try{
          var idx=(e&&e.selectedIndex!==undefined)?e.selectedIndex:e;
          if(idx>=2){
            if(typeof this.gethistory==="function")this.gethistory();
            try{this.show=true;}catch(x){}
          }
        }catch(x){}
        return r;
      };
      proto.__mlHistChooseWrapped=1;
    }
    if(!proto.__mlHistDelWrapped&&typeof proto.ondel==="function"){
      var __odel=proto.ondel;
      proto.ondel=function(e){
        if(e&&e.__mlLocal){
          try{save(load().filter(function(x){return !x||x.url!==e.url;}));}catch(x){}
          try{this.gethistory();}catch(x){}
          return Promise.resolve();
        }
        return __odel.apply(this,arguments);
      };
      proto.__mlHistDelWrapped=1;
    }
    x.__mlHistHooked=1;
    try{rebuild(x);}catch(e){}
  }
  function scan(){
    // v185: 每次扫描顺手收拾叠层弹窗（最多 1 层）
    try{if(window.__mlKeepTopModal)window.__mlKeepTopModal();}catch(e){}
    if(location.pathname.indexOf("/chat/")<0)return;
    var els;
    try{els=document.getElementsByTagName("media");}catch(e){return;}
    for(var i=0;i<els.length;i++){
      var ctx=els[i].__ngContext__;
      if(!Array.isArray(ctx))continue;
      for(var k=0;k<ctx.length;k++){
        var x=ctx[k];
        if(!x||typeof x!=="object"||x.__mlHistHooked)continue;
        try{hookInst(x);}catch(e){}
      }
    }
  }
  window.__mlHistApi={
    scan:scan,
    setLimit:function(n){
      n=parseInt(n,10);
      if(!isFinite(n)||n<10)n=10;
      if(n>200)n=200;
      try{localStorage.setItem("__mlHistLimit",String(n));}catch(e){}
      return n;
    },
    getLimit:limit,
    clearLocal:function(){try{localStorage.removeItem(KEY);}catch(e){}},
    local:load,
    _hook:hookInst,
    _rebuild:rebuild,
    _addLocal:addLocal,
    closeModals:function(){try{return window.__mlCloseModals?window.__mlCloseModals():0;}catch(e){return 0;}},
    keepTopModal:function(){try{return window.__mlKeepTopModal?window.__mlKeepTopModal():0;}catch(e){return 0;}}
  };
  try{
    var __mo=new MutationObserver(function(){
      if(__mo.__t)return;
      __mo.__t=setTimeout(function(){__mo.__t=0;scan();},300);
    });
    __mo.observe(document.documentElement,{childList:true,subtree:true});
  }catch(e){}
  setTimeout(scan,800);
  setInterval(scan,5000);
  // v185: 独立防叠轮询（1.5s），即使页面没变化也能把多余弹窗收掉
})();

(function(){
  if(window.__mlSafeAlertBlockInstalled)return;
  window.__mlSafeAlertBlockInstalled=1;
  // v130 屏蔽“您还没有设置密码保护问题”安全提示弹窗(AlertSafe)。
  // 仅拦截这一个原生弹窗：不改 u_safe/密保数据，不影响“我的-安全设置”里手动设置密保，不新增任何UI。
  // 复用 ngContext 扫描 + 实例方法覆盖（与 v124/v128 同模式）；总开关关闭时恢复原方法。
  function on(){return true;} /* v2.1.9 默认会员：不再读开关 */
  function blockOne(x){
    if(!x||typeof x.AlertSafe!=="function")return;
    if(on()){
      if(!x.__mlAlertSafeBlocked){
        try{
          x.__mlAlertSafeOrig=x.AlertSafe;
          x.AlertSafe=function(){return Promise.resolve();};
          x.__mlAlertSafeBlocked=1;
        }catch(e){}
      }
    }else if(x.__mlAlertSafeBlocked&&x.__mlAlertSafeOrig){
      try{x.AlertSafe=x.__mlAlertSafeOrig;}catch(e){}
      x.__mlAlertSafeBlocked=0;
    }
  }
  function scan(){
    var els;
    try{els=document.querySelectorAll("*");}catch(e){return;}
    for(var i=0;i<els.length;i++){
      var ctx=els[i].__ngContext__;
      if(!Array.isArray(ctx))continue;
      for(var k=0;k<ctx.length;k++){
        var x=ctx[k];
        if(x&&typeof x==="object"){try{blockOne(x);}catch(e){}}
      }
    }
  }
  window.__mlSafeAlertApi={scan:scan,blockOne:blockOne};
  setTimeout(scan,100);
  setInterval(function(){if(document.hidden)return;scan();},1500);
})();
(function(){
  if(window.__mlKeepRouteInstalled)return;
  window.__mlKeepRouteInstalled=1;
  // v131 弱网/切网/后台恢复导致 SignalR 断开、节点切换(losecon/reload)后，
  // 原生 chat.start() 连接成功会无条件 nav.navigateRoot("/home") 并 ChatMsg=new Map，
  // 把用户从当前聊天/子页面踢回会话列表。
  // 这里仅在“首次登录之后的重连/切节点(start 计数>1)”且当前处于普通业务页时保留当前路由，
  // 并复用原生 chat.upmsg() 重新拉取当前会话消息（与 onreconnected 自动重连的恢复动作一致）。
  // 登录/注册/激活/封禁/处罚/初始化/离线等流程页不拦截，保留原生跳转；不新增任何UI。
  function on(){return true;} /* v2.1.9 默认会员：不再读开关 */
  var FLOW=/^\/(welcome|active|frozen|renew|retire|darkroom|offline|user\/init|user\/verify|user\/login|user\/register|user\/forget|change\/login)(\/|$)/;
  function getPath(){
    try{
      var p=location.pathname||"/";
      if(location.hash&&location.hash.indexOf("#/")===0)p=location.hash.slice(1);
      return p;
    }catch(e){return "/";}
  }
  function isHomeTarget(u){
    if(typeof u==="string")return u==="/home"||u.indexOf("/home?")===0||u.indexOf("/home/")===0;
    if(Array.isArray(u)&&u.length)return u[0]==="/home";
    return false;
  }
  function isFlow(p){return FLOW.test(p);}
  function restoreAll(){
    var chat=window.__mlChatSvc;
    try{
      if(chat&&chat.__mlStartWrapped&&chat.__mlOrigStart){
        chat.start=chat.__mlOrigStart;
        chat.__mlStartWrapped=0;
      }
    }catch(e){}
    try{
      if(window.__mlNavRootHooked&&chat&&chat.nav&&window.__mlOrigNavRoot){
        chat.nav.navigateRoot=window.__mlOrigNavRoot;
        window.__mlNavRootHooked=0;
      }
    }catch(e){}
  }
  function install(chat){
    if(!chat||typeof chat.start!=="function"||!chat.nav||typeof chat.nav.navigateRoot!=="function")return;
    window.__mlChatSvc=chat;
    if(!chat.__mlStartWrapped){
      chat.__mlStartWrapped=1;
      chat.__mlOrigStart=chat.start;
      chat.start=function(){
        window.__mlChatStartCount=(window.__mlChatStartCount||0)+1;
        return chat.__mlOrigStart.apply(this,arguments);
      };
    }
    if(!window.__mlNavRootHooked){
      window.__mlNavRootHooked=1;
      var nav=chat.nav;
      window.__mlOrigNavRoot=nav.navigateRoot;
      nav.navigateRoot=function(u){
        try{
          var p=getPath();
          if(on()&&(window.__mlChatStartCount||0)>1&&isHomeTarget(u)&&p!=="/home"&&!isFlow(p)){
            if(chat.ChatGroup&&typeof chat.upmsg==="function"){
              try{chat.upmsg();}catch(e){}
            }
            window.__mlKeepRouteBlocked=(window.__mlKeepRouteBlocked||0)+1;
            if(window.__mlKeepRouteDebug)console.log("[mlKeepRoute] block reconnect root home at",p);
            return Promise.resolve(true);
          }
        }catch(e){}
        return window.__mlOrigNavRoot.apply(this,arguments);
      };
    }
  }
  function scan(){
    if(!on()){restoreAll();return;}
    var els;
    try{els=document.querySelectorAll("*");}catch(e){return;}
    for(var i=0;i<els.length;i++){
      var ctx=els[i].__ngContext__;
      if(!Array.isArray(ctx))continue;
      for(var k=0;k<ctx.length;k++){
        var x=ctx[k];
        if(!x||typeof x!=="object")continue;
        try{
          if(x.connection&&typeof x.start==="function"&&x.ConnMsgPush&&x.nav&&typeof x.nav.navigateRoot==="function"){
            install(x);
          }
        }catch(e){}
      }
    }
  }
  window.__mlKeepRouteApi={scan:scan,install:install,restore:restoreAll,getPath:getPath,isHomeTarget:isHomeTarget,isFlow:isFlow};
  setTimeout(scan,100);
  setInterval(function(){if(document.hidden)return;scan();},2000);
})();










/* v195 自己发送的视频自动/询问加入官方表情库 + 独立上传表情按钮(多选/路由保活)
 * 接口：POST(img) /Upload {filedata:[{site:1,media,add:0,url:dataURL}],type:0} -> {state,msg:[{site,url}]}
 *      GET(img) /Emoji?fileurl -> {state,fileurl}  ->  POST /Chat/SetEmoji {site,media,add:0,url}
 * 鉴权复用站点 Angular 实例(comp.http / comp.img / comp.cache)，不自行拼 token。
 * v195 上传按钮改为菜单：图片(多选)/视频(多选)/全部文件，经 AnonMsg.pickType 指定相册类型。
 */
(function(){
/* v195 \u8868\u60c5\u5e93\uff1a\u81ea\u5df1\u53d1\u9001\u7684\u89c6\u9891\u5165\u5e93 + \u4e0a\u4f20\u6309\u94ae\u591a\u9009
 * \u5b98\u65b9\u63a5\u53e3\uff1aPOST /Emoji {fileurl}  \u2192  POST /Chat/SetEmoji {site,media,add,url}
 * \u9274\u6743\u5168\u90e8\u590d\u7528\u7ad9\u70b9 Angular \u5b9e\u4f8b\uff08\u4e0d\u81ea\u5df1\u62fc token\uff09
 * \u5f00\u5173\uff1alocalStorage.__mlECMode = ask(\u9ed8\u8ba4) | auto | off
 */
(function () {
  if (window.__mlEmojiCollectInstalled) { try { console.log('[MLEC] install skip'); } catch (e) {} return; }
  window.__mlEmojiCollectInstalled = 1;

  var KEY_SEEN = '__mlECSeen';
  var KEY_MODE = '__mlECMode';
  var QUIET_MS = 1600;
  var ASK_TIMEOUT = 12000;

  function log() {
    try {
      window.__mlECLogs = window.__mlECLogs || [];
      var a = Array.prototype.slice.call(arguments).join(' ');
      window.__mlECLogs.push(new Date().toISOString().slice(11, 19) + ' ' + a);
      if (window.__mlECLogs.length > 300) window.__mlECLogs.shift();
      console.log('[MLEC]', a);
    } catch (e) {}
  }
  window.__mlECLog = log;

  function mode() { try { return localStorage.getItem(KEY_MODE) || 'ask'; } catch (e) { return 'ask'; } }
  function setMode(m) { try { localStorage.setItem(KEY_MODE, m); } catch (e) {} }
  function seenMap() { try { return JSON.parse(localStorage.getItem(KEY_SEEN) || '{}') || {}; } catch (e) { return {}; } }
  function markSeen(url, s) {
    try {
      var m = seenMap(); m[url] = { s: s, t: Date.now() };
      var ks = Object.keys(m);
      if (ks.length > 800) { ks = ks.slice(ks.length - 800); var n = {}; ks.forEach(function (k) { n[k] = m[k]; }); m = n; }
      localStorage.setItem(KEY_SEEN, JSON.stringify(m));
    } catch (e) {}
  }

  // ---------- \u7ad9\u70b9 Angular \u5b9e\u4f8b ----------
  function ngObjs(judge, limit) {
    var out = [], all = document.querySelectorAll('*'), n = 0;
    for (var i = 0; i < all.length && n < (limit || 80); i++) {
      var c = all[i].__ngContext__;
      if (!c || !c.length) continue;
      for (var j = 0; j < c.length; j++) {
        var v = c[j];
        if (v && typeof v === 'object' && judge(v)) { if (out.indexOf(v) < 0) { out.push(v); n++; } }
      }
    }
    return out;
  }
  // \u670d\u52a1\u5b9e\u4f8b\u4e0d\u6302\u5728\u5143\u7d20\u4e0a\uff0c\u800c\u662f\u7ec4\u4ef6\u5b9e\u4f8b\u7684\u5c5e\u6027\uff1acomp.http / comp.img / comp.cache
  function findByProp(judge) {
    var all = document.querySelectorAll('*'), seen = new WeakSet();
    for (var i = 0; i < all.length; i++) {
      var c = all[i].__ngContext__;
      if (!c || !c.length || !c.forEach) continue;
      for (var j = 0; j < c.length; j++) {
        var v = c[j];
        if (!v || typeof v !== 'object' || seen.has(v)) continue;
        seen.add(v);
        var ks = Object.keys(v);
        for (var k = 0; k < ks.length; k++) {
          var p; try { p = v[ks[k]]; } catch (e) { continue; }
          if (p && typeof p === 'object' && judge(p)) return p;
        }
      }
    }
    return null;
  }
  function findHttp() { return findByProp(function (p) { return typeof p.get === 'function' && typeof p.post === 'function' && typeof p.token === 'function'; }); }
  function findImg() { return findByProp(function (p) { return typeof p.emoji === 'function'; }); }
  // v232：站点改版后 EmojiList 是 signal（值 [categories, emojis]），旧版是数组 + GetEmojiInfo
  function findCache() {
    return findByProp(function (p) {
      return (typeof p.EmojiList === 'function' && typeof p.GetEmojiList === 'function')
        || (Array.isArray(p.EmojiList) && typeof p.GetEmojiInfo === 'function');
    });
  }
  function emojiArrOf(c) {
    try {
      if (typeof c.EmojiList === 'function') { var v = c.EmojiList(); return (v && v[1]) || []; }
      return Array.isArray(c.EmojiList) ? c.EmojiList : [];
    } catch (e) { return []; }
  }
  function findChat() { return ngObjs(function (v) { return typeof v.SendMsg === 'function' && typeof v.onMore === 'function'; })[0] || null; }
  function findChat() {
    return ngObjs(function (v) { return typeof v.onMore === 'function' && typeof v.SendMsg === 'function'; })[0] || null;
  }

  function norm(u) {
    if (!u) return '';
    var s = String(u).trim();
    var i = s.indexOf('\u2235');
    if (i > 0) s = s.slice(0, i);
    s = s.split('?')[0].split('#')[0];
    var m = s.match(/([0-9a-zA-Z_\-]+\.(?:mp4|mov|m4v|webm|gif|png|jpe?g|webp))$/i);
    return (m ? m[1] : s).toLowerCase();
  }

  // v232：官方唯一列表入口 GET /User/GetUserEmoji → {state, category:'json', emoji:'json'}
  // emoji[].url 是嵌套 JSON：[{type,url:[Show,Play]}]，取图要两层解析
  function serverKnown() {
    var http = findHttp();
    if (!http) return Promise.resolve(null);
    return new Promise(function (res) {
      try {
        http.get('/User/GetUserEmoji').subscribe(function (r) {
          var set = {};
          try {
            var arr = JSON.parse((r && r.emoji) || '[]') || [];
            for (var i = 0; i < arr.length; i++) {
              var sub = [];
              var u = arr[i] && arr[i].url;
              if (typeof u === 'string') { try { sub = JSON.parse(u) || []; } catch (e) { sub = []; } }
              else if (Array.isArray(u)) sub = u;
              for (var k = 0; k < sub.length; k++) {
                var us = (sub[k] && sub[k].url) || [];
                for (var j = 0; j < us.length; j++) set[norm(us[j])] = 1;
              }
            }
          } catch (e) { }
          log('server emoji list =', Object.keys(set).length);
          res(set);
        }, function () { log('GetUserEmoji reject'); res(null); });
      } catch (e) { res(null); }
    });
  }

  function addOne(item, http, img) {
    return new Promise(function (resolve) {
      var site = item.site, url = item.url, media = Number(item.media) || 2;
      function setEmoji(fileurl) {
        var body = { site: Number(site) || 0, media: media, add: 0, url: fileurl };
        log('POST /Chat/SetEmoji', JSON.stringify(body));
        try {
          http.post('/Chat/SetEmoji', body).subscribe(function (r) {
            var ok = false, raw = '';
            try { raw = JSON.stringify(r).slice(0, 160); } catch (e) {}
            try { ok = http.token(r).state > 0; } catch (e) { ok = !!(r && r.state > 0); }
            log('SetEmoji resp', raw, '->', ok ? 'OK' : 'FAIL');
            resolve(ok ? 'added' : 'failed');
          }, function (e) { log('SetEmoji err', e && e.message); resolve('failed'); });
        } catch (e) { log('SetEmoji throw', e && e.message); resolve('failed'); }
      }
      if (/\/emoji\//i.test(url)) { setEmoji(url); return; }
      if (!img) { log('no img service, submit raw'); setEmoji(url); return; }
      try {
        log('POST /Emoji \u8f6c\u5b58', url);
        img.emoji('/Emoji', { fileurl: url }).subscribe(function (r) {
          var st = (r && (r.body || r)) || {};
          if (st.state > 0 && st.fileurl) { log('\u8f6c\u5b58 ok', st.fileurl); setEmoji(st.fileurl); }
          else { log('\u8f6c\u5b58\u5931\u8d25', JSON.stringify(st).slice(0, 160)); resolve('failed'); }
        }, function (e) { log('Emoji err', e && e.message); resolve('failed'); });
      } catch (e) { log('Emoji throw', e && e.message); resolve('failed'); }
    });
  }

  // ---------- \u91c7\u96c6 ----------
  var pending = [], quietTimer = null;

  // \u4e3b\u8def\u5f84\uff1a\u62e6\u7ad9\u70b9 SignalR \u53d1\u9001\u5e27\uff08\u89c6\u9891\u6d88\u606f\u5fc5\u8d70 SendMsg: {target:"SendMsg",arguments:[group,type,msg]}\uff09
  function parseWsFrame(s) {
    var out = [];
    if (!s || s.indexOf('SendMsg') < 0 || s.indexOf('shipin') < 0) return out;
    var parts = String(s).split('\u001e');
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      if (!p || p.indexOf('SendMsg') < 0) continue;
      try {
        var j = JSON.parse(p);
        if (!j || j.target !== 'SendMsg' || !Array.isArray(j.arguments)) continue;
        var msg = String(j.arguments[2] == null ? '' : j.arguments[2]);
        if (msg.indexOf('\u20afshipin') !== 0) continue;
        var k = msg.indexOf('\u00ab');
        if (k < 0) continue;
        var head = msg.slice(0, k);
        out.push({ site: head.split('\u00bb')[1], url: msg.slice(k + 1), msg: msg });
      } catch (e) { log('ws frame parse err ' + e.message); }
    }
    return out;
  }

  function installWsHook() {
    if (window.__mlECWsInstalled) { log('ws hook skip'); return; }
    window.__mlECWsInstalled = 1;
    var _send = WebSocket.prototype.send;
    WebSocket.prototype.send = function (data) {
      try {
        if (typeof data === 'string') {
          var list = parseWsFrame(data);
          if (list.length) { log('ws frame hit ' + list.length); enqueue(list); }
        }
      } catch (e) { log('ws hook err ' + e.message); }
      return _send.apply(this, arguments);
    };
    log('ws hook installed');
  }

  function collectFromDom() {
    var found = [];
    var cands = document.querySelectorAll('[class*="self"],[class*="right"],[class*="isme"],[class*="msg-item"],[class*="message"]');
    for (var i = 0; i < cands.length; i++) {
      var t = cands[i].textContent || '';
      if (t.indexOf('\u20af') < 0 || t.indexOf('shipin') < 0) continue;
      var re = /\u20afshipin\u00bb([^\u00ab\n]+)\u00ab([^\s]+)/g, m;
      while ((m = re.exec(t))) found.push({ site: m[1], url: m[2] });
    }
    return found;
  }

  function enqueue(list) {
    var added = 0;
    list.forEach(function (f) {
      if (!f || !f.url) return;
      var key = norm(f.url);
      if (pending.some(function (p) { return norm(p.url) === key; })) return;
      var seen = seenMap()[f.url];
      if (seen && seen.s !== 'failed') return;
      pending.push(f); added++;
    });
    if (added) {
      log('enqueue +' + added, 'pending=' + pending.length);
      clearTimeout(quietTimer);
      quietTimer = setTimeout(flush, QUIET_MS);
    }
  }

  function flush() {
    if (!pending.length) return;
    var batch = pending.slice(); pending = [];
    var m = mode();
    log('flush batch=' + batch.length, 'mode=' + m);
    if (m === 'off') { batch.forEach(function (b) { markSeen(b.url, 'skipped'); }); return; }
    handle(batch);
  }

  function handle(batch) {
    serverKnown().then(function (srv) {
      var todo = [], dup = 0;
      batch.forEach(function (b) {
        if (srv && srv[norm(b.url)]) { markSeen(b.url, 'dup'); dup++; }
        else todo.push(b);
      });
      log('\u53bb\u91cd\u540e\u5f85\u5904\u7406=' + todo.length, '\u670d\u52a1\u7aef\u5df2\u6709=' + dup);
      if (!todo.length) { toast('\u8fd9\u4e9b\u89c6\u9891\u5df2\u5728\u8868\u60c5\u5e93\u91cc\uff0c\u8df3\u8fc7 ' + dup + ' \u4e2a'); return; }
      if (mode() === 'auto') { runAll(todo); return; }
      askUi(todo, dup);
    });
  }

  function runAll(todo) {
    var http = findHttp(), img = findImg();
    if (!http) { log('http service not found'); toast('\u627e\u4e0d\u5230\u7ad9\u70b9\u8bf7\u6c42\u670d\u52a1\uff0c\u53d6\u6d88'); return; }
    log('http=' + !!http, 'img=' + !!img);
    var i = 0, ok = 0, fail = 0, lastErr = '';
    (function next() {
      if (i >= todo.length) {
        toast('\u52a0\u5165\u8868\u60c5\u5e93\u5b8c\u6210\uff1a\u6210\u529f ' + ok + ' \u4e2a' + (fail ? '\uff0c\u5931\u8d25 ' + fail + ' \u4e2a' : ''));
        return;
      }
      var it = todo[i++];
      addOne(it, http, img).then(function (st) {
        markSeen(it.url, st); if (st === 'added') ok++; else fail++;
        setTimeout(next, 350);
      });
    })();
  }

  var ui = null;
  function askUi(todo, dup) {
    if (ui) ui.remove();
    ui = document.createElement('div');
    ui.id = '__mlECAsk';
    ui.style.cssText = 'position:fixed;left:50%;bottom:88px;transform:translateX(-50%);z-index:2147483000;' +
      'background:rgba(28,26,24,.96);color:#f0e6cc;border:1px solid rgba(240,217,138,.45);border-radius:14px;' +
      'padding:12px 14px;min-width:250px;max-width:88vw;font-size:13px;line-height:1.5;' +
      'box-shadow:0 8px 28px rgba(0,0,0,.5);font-family:system-ui,-apple-system,sans-serif';
    ui.innerHTML =
      '<div style="font-weight:700;margin-bottom:4px">\u672c\u6b21\u53d1\u9001 ' + todo.length + ' \u4e2a\u89c6\u9891' +
      (dup ? '\uff08\u53e6\u6709 ' + dup + ' \u4e2a\u5df2\u5728\u5e93\u4e2d\uff09' : '') + '</div>' +
      '<div style="opacity:.75;margin-bottom:10px">\u52a0\u5165\u5b98\u65b9\u8868\u60c5\u5e93\uff1f<span id="__mlECLeft">' + (ASK_TIMEOUT / 1000) + '</span>s \u540e\u81ea\u52a8\u8df3\u8fc7</div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
      '<button id="__mlECYes" style="flex:1;min-width:88px;padding:8px 10px;border-radius:9px;border:1px solid #f0d98a;background:#f0d98a;color:#1c1a18;font-weight:700">\u52a0\u5165\u5168\u90e8</button>' +
      '<button id="__mlECNo" style="flex:1;min-width:70px;padding:8px 10px;border-radius:9px;border:1px solid rgba(240,230,204,.4);background:transparent;color:#f0e6cc">\u8df3\u8fc7</button>' +
      '<button id="__mlECNever" style="padding:8px 10px;border-radius:9px;border:1px solid rgba(228,115,106,.6);background:transparent;color:#e4736a">\u5173\u6389\u6b64\u529f\u80fd</button>' +
      '</div>';
    document.body.appendChild(ui);

    var left = ASK_TIMEOUT / 1000, timer = null;
    function close(skipReason) {
      clearInterval(timer);
      if (skipReason) todo.forEach(function (b) { markSeen(b.url, 'skipped'); });
      if (ui) { ui.remove(); ui = null; }
    }
    document.getElementById('__mlECYes').onclick = function () { close(false); runAll(todo); };
    document.getElementById('__mlECNo').onclick = function () { close(true); log('\u7528\u6237\u8df3\u8fc7'); };
    document.getElementById('__mlECNever').onclick = function () { setMode('off'); close(true); toast('\u5df2\u5173\u95ed\u81ea\u52a8\u52a0\u5165\u8868\u60c5\u5e93'); };
    timer = setInterval(function () {
      left--;
      var el = document.getElementById('__mlECLeft');
      if (el) el.textContent = left;
      if (left <= 0) close(true);
    }, 1000);
  }

  function toast(msg) {
    var t = document.createElement('div');
    t.style.cssText = 'position:fixed;left:50%;bottom:150px;transform:translateX(-50%);z-index:2147483000;' +
      'background:rgba(0,0,0,.82);color:#fff;padding:9px 14px;border-radius:10px;font-size:13px;max-width:80vw';
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 2600);
    log('toast: ' + msg);
  }

  // ---------- \u4e0a\u4f20\u8868\u60c5\uff08\u72ec\u7acb\u6309\u94ae\uff09 ----------
  var FLOAT_BTN = false; // v198 \u4e0a\u4f20\u5165\u53e3\u5df2\u79fb\u5230\u9876\u90e8\u680f\u539f\u751f\u6309\u94ae\uff0c\u7f51\u9875\u5185\u4e0d\u518d\u753b\u6d6e\u52a8\u6309\u94ae
  function btnEl() {
    if (!FLOAT_BTN) return null;
    var b = document.getElementById('__mlEUBtn');
    if (b) return b;
    b = document.createElement('div');
    b.id = '__mlEUBtn';
    b.textContent = '\u21e7\u8868\u60c5';
    b.title = '\u4e0a\u4f20\u56fe\u7247/\u89c6\u9891\u5230\u5b98\u65b9\u8868\u60c5\u5e93';
    b.style.cssText = 'position:fixed;right:10px;bottom:178px;z-index:2147482000;padding:8px 10px;border-radius:20px;' +
      'background:rgba(240,217,138,.94);color:#1c1a18;font-size:12px;font-weight:700;' +
      'box-shadow:0 4px 14px rgba(0,0,0,.35);cursor:pointer;font-family:system-ui,sans-serif;user-select:none';
    b.onclick = function () {
      // v197 \u4f18\u5148\u8d70 App \u7684\u7cfb\u7edf\u7167\u7247\u9009\u62e9\u5668\uff08\u56fe\u7247+\u89c6\u9891\u6df7\u6392\u3001\u53ef\u591a\u9009\uff09
      try { if (window.AnonMsg && window.AnonMsg.pickEmojiMix) { window.AnonMsg.pickEmojiMix(); return; } } catch (e) {}
      // v213 web has no AnonMsg bridge: open the system picker directly (images+videos)
    pick();
    };
    document.body.appendChild(b);
    return b;
  }
  function setBtn(t) {
    try { if (window.AnonMsg && window.AnonMsg.emojiProgress) window.AnonMsg.emojiProgress(t); } catch (e) {}
    var b = document.getElementById('__mlEUBtn');
    if (b) b.textContent = t;
  }

  // v195 \u9009\u56fe\u83dc\u5355\uff1a\u5c0f\u7c73\u76f8\u518c\u4e0d\u652f\u6301\u56fe+\u89c6\u9891\u6df7\u9009\uff0c\u8fd9\u91cc\u7ed9\u4e09\u4e2a\u5165\u53e3\uff0c\u76f4\u63a5\u6253\u5f00\u5bf9\u5e94\u76f8\u518c\u5e76\u5141\u8bb8\u591a\u9009
  function openMenu() {
    var old = document.getElementById('__mlEUMenu');
    if (old) { old.remove(); return; }
    var m = document.createElement('div');
    m.id = '__mlEUMenu';
    m.style.cssText = 'position:fixed;right:10px;bottom:222px;z-index:2147482001;width:150px;' +
      'background:#26221c;border-radius:12px;padding:6px;box-shadow:0 8px 26px rgba(0,0,0,.5);' +
      'font-family:system-ui,sans-serif;border:1px solid rgba(240,217,138,.35)';
    var items = [['\u56fe\u7247\uff08\u53ef\u591a\u9009\uff09', 1], ['\u89c6\u9891\uff08\u53ef\u591a\u9009\uff09', 2], ['\u5168\u90e8\u6587\u4ef6', 0]];
    items.forEach(function (it) {
      var r = document.createElement('div');
      r.textContent = it[0];
      r.style.cssText = 'padding:9px 10px;color:#f0d98a;font-size:13px;border-radius:8px;cursor:pointer';
      r.onclick = function (e) {
        try { e.stopPropagation(); } catch (x) {}
        m.remove();
        pickWith(it[1]);
      };
      m.appendChild(r);
    });
    document.body.appendChild(m);
    setTimeout(function () {
      document.addEventListener('touchstart', function h(ev) {
        var mm = document.getElementById('__mlEUMenu');
        if (mm && !mm.contains(ev.target)) { document.removeEventListener('touchstart', h, true); mm.remove(); }
      }, true);
    }, 200);
  }

  function pickWith(t) {
    try { if (window.AnonMsg && window.AnonMsg.pickType) window.AnonMsg.pickType(t); } catch (e) {}
    pick(t);
  }

  // v215 Via 兼容：只认单值 accept。原来默认入口给的 "image/*,video/*" 是非法 MIME，
  // 浏览器把它当整体字符串去构造 Intent，系统匹配不到相册 Activity，点了就静默失败。
  // 另外 input 不再放到视口外、不再 opacity:0（改用标准 display:none），
  // onchange 里也不再立刻 remove（chooser 回调晚到会把 files 丢掉），改延迟 200ms 移除。
  // v216 按用户要求与 App 对齐：所有入口统一 */*，落系统 DocumentsUI（“请选择项目”）。
  // 不再用 image/* / video/*，因为 Android 13+ 的 WebView 会把它们自动升级成
  // 系统照片选择器（提示“此应用只能访问您选择的照片”），界面与 App 不一致。
  // v217 按用户要求：图片/视频入口直接用 image/* / video/*，点开就是相册照片网格（可多选），
  // 不再先落到文件选择器再手动点“相册”。注意 WebView 会把它映射成系统照片选择器，
  // 界面不是 MIUI 相册那套 ACTION_PICK（那个只有宿主 App 才能指定），但同样是直接看照片。
  // v218 定稿：全部入口统一 */*，落系统文件选择器（DocumentsUI）。
  // 原因：用户要的是「文件选择器 → 点左侧相册」进入的那个图片浏览界面，
  // 它和 accept=image/* 触发的系统照片选择器是两个不同组件，网页只能二选一。
  // 选 */* 才保得住那个相册界面，代价是每次多点一下左侧「相册」。
  // v219 关键尝试：不设 accept（空串），即让 input 回到“无类型约束”状态。
  // 依据：宿主（App 的 MainActivity 1854-1883 / 1864）对 accept 为空的 file input
  // 走的是 ACTION_PICK + MediaStore 的 content URI，MIUI 直接交给相册；
  // 而一旦带上 image/* 等类型串，WebView 会改走照片选择器/文件选择器，界面就变了。
  // 所以这里把 accept 置空（等价于没写 accept 属性），争取拿到与站点原生一致的那条路径。
  function accOf(t) {
    /* v221 真机探针结论：accept 为具体 MIME 时 Via 走相册那套界面；
       accept 为空 / *\/* 时固定落 Android DocumentsUI「打开文档」 */
    if (t === 1) return 'image/*';
    if (t === 2) return 'video/*';
    return 'image/*,video/*';
  }

  function pick(t) {
    var old = document.getElementById('__mlEuInput');
    if (old) old.remove();
    var inp = document.createElement('input');
    inp.type = 'file';
    inp.id = '__mlEuInput';
    var _acc = accOf(t);
    if (_acc) inp.accept = _acc; else inp.removeAttribute('accept');
    if (!inp.getAttribute('accept')) inp.setAttribute('accept', 'image/*,video/*');
    inp.multiple = true;
    inp.style.cssText = 'display:none';
    inp.onchange = function () {
      var fs = Array.prototype.slice.call(inp.files || []);
      setTimeout(function () { try { inp.remove(); } catch (e) {} }, 200);
      if (fs.length) {
        /* v223 走持久队列：选完即落 IndexedDB，刷新/断网后可续跑；队列不可用时退回原直传 */
        if (window.__mlUpQ && window.__mlUpQ.add) window.__mlUpQ.add(fs);
        else uploadFiles(fs);
      }
    };
    document.body.appendChild(inp);
    inp.click();
    return true;
  }
  function readFile(f, onProg) {
    return new Promise(function (res) {
      var r = new FileReader();
      r.onload = function () { res(r.result); };
      r.onerror = function () { res(null); };
      if (onProg) {
        try {
          r.onprogress = function (e) {
            if (e && e.lengthComputable && e.total) { try { onProg(e.loaded / e.total); } catch (err) {} }
          };
        } catch (e) {}
      }
      r.readAsDataURL(f);
    });
  }

  function videoCover(f) {
    return new Promise(function (res) {
      var v = document.createElement('video'), done = false;
      v.muted = true; v.preload = 'metadata'; v.setAttribute('playsinline', '');
      function fin(val) {
        if (done) return; done = true;
        try { URL.revokeObjectURL(v.src); } catch (e) {}
        res(val);
      }
      v.onloadeddata = function () { try { v.currentTime = Math.min(0.1, (v.duration || 1) / 10); } catch (e) { fin(null); } };
      v.onseeked = function () {
        try {
          var c = document.createElement('canvas');
          c.width = v.videoWidth || 480; c.height = v.videoHeight || 480;
          c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
          fin(c.toDataURL('image/jpeg', 0.7));
        } catch (e) { fin(null); }
      };
      v.onerror = function () { fin(null); };
      setTimeout(function () { fin(null); }, 8000);
      v.src = URL.createObjectURL(f);
    });
  }

  function uploadOne(item) {
    var img = findImg();
    if (!img) return Promise.resolve(null);
    try { if (window.__mlUpQ && window.__mlUpQ.bindUpload) window.__mlUpQ.bindUpload(item.__idx); } catch (e) {}
    return new Promise(function (res) {
      var done = false;
      function fin(v) { if (done) return; done = true; res(v); }
      try {
        log('upload media=' + item.media + ' len=' + String(item.url).length);
        img.upload('/Upload', { filedata: [item], type: 0 }, 1).subscribe(function (ev) {
          if (!ev || ev.state === undefined) return;
          if (ev.state > 0 && ev.msg && ev.msg.length) fin(ev.msg[0]);
          else if (ev.state < 0) fin({ state: ev.state });
        }, function (e) { log('upload err ' + (e && e.message)); fin(null); });
      } catch (e) { log('upload throw ' + e.message); fin(null); }
      setTimeout(function () { fin(null); }, 120000);
    });
  }

    /* v220 网页端没有 App 的 Java 进度弹窗，这里补一个居中浮层，上传过程与结果同步可见 */
  var _mlProgEl = null, _mlProgTimer = null;
  function mlProg(txt, color, holdMs) {
    try {
      if (!_mlProgEl) {
        _mlProgEl = document.createElement('div');
        _mlProgEl.id = '__mlEuProg';
        _mlProgEl.style.cssText = 'position:fixed;left:50%;top:38%;transform:translate(-50%,-50%);z-index:2147483647;'
          + 'background:rgba(16,17,20,.95);color:#f0d98a;padding:14px 22px;border-radius:10px;font-size:14px;'
          + 'line-height:1.5;text-align:center;pointer-events:none;box-shadow:0 10px 30px rgba(0,0,0,.55);'
          + 'font-family:system-ui,sans-serif;max-width:70vw;white-space:pre-line';
        (document.body || document.documentElement).appendChild(_mlProgEl);
      }
      _mlProgEl.textContent = txt;
      if (color) _mlProgEl.style.color = color;
      if (_mlProgTimer) { clearTimeout(_mlProgTimer); _mlProgTimer = null; }
      if (holdMs) {
        _mlProgTimer = setTimeout(function () {
          try { if (_mlProgEl) _mlProgEl.remove(); } catch (e) {}
          _mlProgEl = null; _mlProgTimer = null;
        }, holdMs);
      }
    } catch (e) {}
  }
function uploadFiles(files, cb) {
    var http = findHttp();
    if (!http) { toast('\u672a\u627e\u5230\u7ad9\u70b9\u670d\u52a1\uff0c\u8bf7\u5728\u804a\u5929\u9875\u4f7f\u7528'); return; }
    var i = 0, ok = 0, fail = 0, lastErr = '';
    setBtn('\u4e0a\u4f20 0/' + files.length);
    mlProg('\u4e0a\u4f20\u4e2d 0/' + files.length + '\n\u6b63\u5728\u4e0a\u4f20\u5230\u8868\u60c5\u5e93');
    (function next() {
      if (i >= files.length) { if (cb) cb(-1, true); setBtn('\u21e7\u8868\u60c5'); mlProg('\u4e0a\u4f20\u5b8c\u6210\uff1a\u6210\u529f ' + ok + (fail ? ('\uff0c\u5931\u8d25 ' + fail) : '') + (lastErr ? ('\n' + lastErr) : ''), fail ? '#ffb0a8' : '#9fe0a3', 2600); toast('\u4e0a\u4f20\u8868\u60c5\u5b8c\u6210\uff1a\u6210\u529f ' + ok + (fail ? ('\uff0c\u5931\u8d25 ' + fail + (lastErr ? '\uff08' + lastErr + '\uff09' : '')) : '')); return; }
      var idx = i, f = files[i++], isVideo = /^video\//.test(f.type);
      if (cb) { try { cb(idx, undefined, 'begin'); } catch (e) {} }
      setBtn('\u4e0a\u4f20 ' + i + '/' + files.length);
      mlProg('\u4e0a\u4f20\u4e2d ' + i + '/' + files.length + (fail ? ('\n\u5df2\u5931\u8d25 ' + fail + (lastErr ? ('\uff1a' + lastErr) : '')) : ''));
      readFile(f, function (pp) { if (cb) { try { cb(idx, undefined, 'read', pp); } catch (e) {} } }).then(function (dataUrl) {
        if (!dataUrl) { fail++; lastErr = '\u8bfb\u53d6\u6587\u4ef6\u5931\u8d25'; if (cb) cb(idx, false); return next(); }
        var prep = isVideo ? videoCover(f).then(function (cover) {
          return { site: 1, media: 2, add: 0, url: cover ? (dataUrl + '\u2235' + cover) : dataUrl };
        }) : Promise.resolve({ site: 1, media: 1, add: 0, url: dataUrl });
        prep.then(function (item) {
          item.__idx = idx;
          if (cb) { try { cb(idx, undefined, 'post'); } catch (e) {} }
          uploadOne(item).then(function (r) {
            if (!r || !r.url || r.state < 0) {
          fail++;
          if (r && r.state < 0) {
            // \u670d\u52a1\u5668\u660e\u786e\u62d2\u7edd\uff1a\u628a\u8fd9\u4e2a\u4f53\u79ef\u8bb0\u4e3a\u670d\u52a1\u5668\u4e0a\u754c\uff0c\u4e0b\u6b21\u8fd9\u4e2a\u5927\u5c0f\u53ca\u4ee5\u4e0a\u76f4\u63a5\u8fc7\u6ee4\uff0c\u4e0d\u518d\u767d\u4f20
            lastErr = '\u8d85\u8fc7\u670d\u52a1\u5668\u5927\u5c0f\u4e0a\u9650\uff0c\u5df2\u81ea\u52a8\u8df3\u8fc7';
            if (it && it.size > 0) { try { if (window.AnonMsg && window.AnonMsg.emojiSrvLimit) window.AnonMsg.emojiSrvLimit(it.size); } catch (e) {} }
          } else { lastErr = '\u4e0a\u4f20\u65e0\u54cd\u5e94'; }
          log('upload fail ' + JSON.stringify(r).slice(0, 120));
          if (cb) cb(idx, false);
          return next();
        }
            var realSite = Number(r.site) || 1, realMedia = Number(r.media) || item.media;
            serverKnown().then(function (srv) {
              if (srv && srv[norm(r.url)]) { log('\u5df2\u5728\u5e93\u4e2d\u8df3\u8fc7'); markSeen(r.url, 'dup'); return next(); }
              addOne({ site: realSite, url: r.url, media: realMedia }, http, findImg()).then(function (st) {
                markSeen(r.url, st); if (st === 'added') ok++; else fail++;
                if (cb) cb(idx, st === 'added');
                log('\u5165\u5e93 ' + st);
                setTimeout(next, 300);
              });
            });
          });
        }, function (e) { fail++; log('prep err ' + (e && e.message)); if (cb) cb(idx, false); next(); });
      });
    })();
  }

  // v197 \u7cfb\u7edf\u7167\u7247\u9009\u62e9\u5668\u56de\u4f20\uff08Java \u4fa7\u628a\u9009\u4e2d\u5a92\u4f53\u8bfb\u6210 base64 \u5206\u5757\u4f20\u8fdb\u6765\uff09
  var euItems = [];
  window.__mlEUBegin = function (n) { euItems = []; log('picker begin n=' + n); toast('\u5df2\u9009 ' + n + ' \u4e2a\uff0c\u5f00\u59cb\u4e0a\u4f20'); };
  window.__mlEUItem = function (i, media, mime, cover, size) { euItems[i] = { media: media, mime: mime, cover: cover, size: Number(size) || 0, parts: [] }; };
  window.__mlEUChunk = function (i, s) { var it = euItems[i]; if (it && s) it.parts.push(s); };
  window.__mlEUItemEnd = function (i) { var it = euItems[i]; if (it) log('recv item ' + i + ' media=' + it.media + ' parts=' + it.parts.length); };
  window.__mlEUDone = function () {
    var list = [];
    for (var i = 0; i < euItems.length; i++) {
      var it = euItems[i];
      if (!it || !it.parts || !it.parts.length) continue;
      var b64 = it.parts.join('');
      if (!b64) continue;
      var d = 'data:' + (it.mime || 'image/jpeg') + ';base64,' + b64;
      if (Number(it.media) === 2 && it.cover) d = d + '\u2235' + 'data:image/jpeg;base64,' + it.cover;
      list.push({ media: Number(it.media) || 1, url: d, size: Number(it.size) || 0 });
    }
    euItems = [];
    log('picker done items=' + list.length);
    if (!list.length) { toast('\u6ca1\u6709\u53ef\u7528\u6587\u4ef6'); return; }
    uploadPrepared(list);
  };

  function uploadPrepared(items) {
    var http = findHttp();
    if (!http) { toast('\u672a\u627e\u5230\u7ad9\u70b9\u670d\u52a1\uff0c\u8bf7\u5728\u804a\u5929\u9875\u4f7f\u7528'); return; }
    var i = 0, ok = 0, fail = 0, lastErr = '';
    setBtn('\u4e0a\u4f20 0/' + items.length);
    (function next() {
      if (i >= items.length) { setBtn('\u21e7\u8868\u60c5'); toast('\u4e0a\u4f20\u8868\u60c5\u5b8c\u6210\uff1a\u6210\u529f ' + ok + (fail ? ('\uff0c\u5931\u8d25 ' + fail + (lastErr ? '\uff08' + lastErr + '\uff09' : '')) : '')); return; }
      var it = items[i++];
      setBtn('\u4e0a\u4f20 ' + i + '/' + items.length);
      uploadOne({ site: 1, media: it.media || 1, add: 0, url: it.url }).then(function (r) {
        if (!r || !r.url || r.state < 0) {
          fail++;
          if (r && r.state < 0) {
            // \u670d\u52a1\u5668\u660e\u786e\u62d2\u7edd\uff1a\u628a\u8fd9\u4e2a\u4f53\u79ef\u8bb0\u4e3a\u670d\u52a1\u5668\u4e0a\u754c\uff0c\u4e0b\u6b21\u8fd9\u4e2a\u5927\u5c0f\u53ca\u4ee5\u4e0a\u76f4\u63a5\u8fc7\u6ee4\uff0c\u4e0d\u518d\u767d\u4f20
            lastErr = '\u8d85\u8fc7\u670d\u52a1\u5668\u5927\u5c0f\u4e0a\u9650\uff0c\u5df2\u81ea\u52a8\u8df3\u8fc7';
            if (it && it.size > 0) { try { if (window.AnonMsg && window.AnonMsg.emojiSrvLimit) window.AnonMsg.emojiSrvLimit(it.size); } catch (e) {} }
          } else { lastErr = '\u4e0a\u4f20\u65e0\u54cd\u5e94'; }
          log('upload fail ' + JSON.stringify(r).slice(0, 120));
          return next();
        }
        var realSite = Number(r.site) || 1, realMedia = Number(r.media) || (it.media || 1);
        serverKnown().then(function (srv) {
          if (srv && srv[norm(r.url)]) { log('\u5df2\u5728\u5e93\u4e2d\u8df3\u8fc7'); markSeen(r.url, 'dup'); return next(); }
          addOne({ site: realSite, url: r.url, media: realMedia }, http, findImg()).then(function (st) {
            markSeen(r.url, st);
            if (st === 'added') ok++; else fail++;
            log('\u5165\u5e93 ' + st);
            setTimeout(next, 300);
          });
        });
      });
    })();
  }

  var mo = null;
  function startObserve() {
    if (mo) return;
    mo = new MutationObserver(function (muts) {
      var hit = false;
      for (var i = 0; i < muts.length && !hit; i++) {
        var nodes = muts[i].addedNodes;
        for (var j = 0; j < nodes.length; j++) {
          var nd = nodes[j];
          if (nd.nodeType !== 1) continue;
          var t = nd.textContent || '';
          if (t.indexOf('\u20af') > -1 && t.indexOf('shipin') > -1) { hit = true; break; }
        }
      }
      if (hit) enqueue(collectFromDom());
    });
    mo.observe(document.body, { childList: true, subtree: true });
    log('observer started');
    try { btnEl(); log('upload button added'); } catch (e) { log('btn err ' + e.message); }
  }

  window.__mlEmojiCollect = {
    mode: mode, setMode: setMode,
    scan: function () { enqueue(collectFromDom()); return pending.length; },
    flush: flush,
    test: function (site, url) { enqueue([{ site: site || 1, url: url }]); return pending.length; },
    parseWs: parseWsFrame,
    pick: pick,
    uploadFiles: function (files, cb) { uploadFiles(Array.prototype.slice.call(files), cb); },
    status: function () { return { mode: mode(), pending: pending.length, seen: Object.keys(seenMap()).length, http: !!findHttp(), img: !!findImg(), cache: !!findCache(), chat: !!findChat() }; },
    seen: seenMap,
    clearSeen: function () { localStorage.removeItem(KEY_SEEN); },
    logs: function () { return window.__mlECLogs || []; }
  };

  installWsHook();
  if (/\/chat\//.test(location.pathname)) startObserve();
  else {
    var iv = setInterval(function () {
      if (/\/chat\//.test(location.pathname)) { clearInterval(iv); startObserve(); }
    }, 800);
  }
  // \u6309\u94ae\u4fdd\u6d3b\uff1aSPA \u8def\u7531\u5207\u6362\u4f1a\u91cd\u5efa\u6839\u8282\u70b9\uff0c\u6309\u94ae\u4f1a\u88ab\u8fde\u5e26\u79fb\u9664\uff0c\u8fd9\u91cc\u6309\u8def\u7531\u8865\u9f50/\u6e05\u7406
  setInterval(function () {
    if (!FLOAT_BTN) return;
    try {
      var onChat = /\/chat\//.test(location.pathname);
      var b = document.getElementById('__mlEUBtn');
      if (!onChat) { if (b) b.remove(); return; }
      if (!b) { btnEl(); log('upload button rebuilt'); }
    } catch (e) { }
  }, 2000);
  log('installed, mode=' + mode(), 'status=' + JSON.stringify(window.__mlEmojiCollect.status()));
})();

})();
})();;/* ---- 1.5 新版圈子/社区解锁（与 App v288 同步：相册缩略图 + 赞赏可见） ---- *//* ---- 1.5 新版圈子/社区解锁（与 App v288 同步）----
   适配 2026-12 版 Angular17/Ionic 结构：.main > .media-container > .extend > .media-mask
   特性：抓取池(__mlBlogPool) + 卡片精确匹配(cardRoot/matchBest) + 官方相册式缩略图
        + 含「赞赏可见(b_show=3)」在内的一律可看/可保存 + 灯箱预览                       */
(function () {
  if (window.__mlBlogWeb) return;
  window.__mlBlogWeb = 1;

  /* ============ A. 媒体抓取池 ============ */
  var MEDIA = 'https://img.poemschina.com';
  var P = window.__mlBlogPool = window.__mlBlogPool || { map: {}, seen: {}, n: 0, last: 0 };

  function parseMedia(s) {
    var out = [];
    try {
      var arr = JSON.parse(s || '[]');
      if (!Array.isArray(arr)) return out;
      for (var i = 0; i < arr.length; i++) {
        var it = arr[i] || {}, us = it.url || [], ty = Number(it.type) || 2;
        var cover = '', vid = '';
        for (var j = 0; j < us.length; j++) {
          var u = String(us[j] || '');
          if (u.indexOf('/Play/') === 0) vid = u;
          else if (u.indexOf('/Show/') === 0) { if (!cover) cover = u; }
          else if (u.charAt(0) === '/') { if (!cover) cover = u; }
        }
        if (ty === 3) { if (vid) out.push({ type: 'shipin', url: MEDIA + vid, cover: cover ? MEDIA + cover : '' }); }
        else { if (cover) out.push({ type: 'tupian', url: MEDIA + cover, cover: '' }); }
      }
    } catch (e) {}
    return out;
  }

  function add(list) {
    if (!Array.isArray(list)) return 0;
    var k = 0;
    for (var i = 0; i < list.length; i++) {
      var b = list[i];
      if (!b || typeof b !== 'object') continue;
      var id = String(b.t_id || b.b_id || '');
      if (!id) continue;
      P.map[id] = {
        id: id, uid: String(b.userid || b.b_uid || ''), name: String(b.name || b.b_name || ''),
        msg: String(b.t_msg || b.b_msg || ''), like: Number(b.t_like || b.b_like || 0),
        show: Number(b.t_show || b.b_show || 0), time: String(b.t_time || b.b_time || ''),
        media: parseMedia(b.t_media || b.b_media)
      };
      if (!P.seen[id]) { P.seen[id] = 1; P.n++; }
      k++;
    }
    P.last = Date.now();
    return k;
  }
  window.__mlBlogAdd = add;

  function ingest(u, txt) {
    try {
      if (!/Forum\/(GetBoard|GetTopic|GetBlog|GetMyBBS|GetTheme|GetUserBlog)/.test(u)) return;
      var o = JSON.parse(txt || '{}');
      var m = o && o.msg;
      if (typeof m === 'string') { try { m = JSON.parse(m); } catch (e) { return; } }
      if (Array.isArray(m)) add(m);
      else if (m && typeof m === 'object') add([m]);
    } catch (e) {}
  }

  (function hook() {
    try {
      var of = window.fetch;
      if (of && !of.__mlBlogHooked) {
        var nf = function (input, init) {
          var u = (typeof input === 'string') ? input : ((input && input.url) || '');
          var pr = of.apply(this, arguments);
          try {
            pr.then(function (res) {
              try { res.clone().text().then(function (t) { ingest(u, t); }).catch(function () {}); } catch (e) {}
            }).catch(function () {});
          } catch (e) {}
          return pr;
        };
        nf.__mlBlogHooked = 1;
        window.fetch = nf;
      }
    } catch (e) {}
    try {
      var XO = XMLHttpRequest.prototype.open, XS = XMLHttpRequest.prototype.send;
      if (!XS.__mlBlogHooked) {
        XMLHttpRequest.prototype.open = function (m, u) { this.__mlBU = u; return XO.apply(this, arguments); };
        var xs = function () {
          var self = this;
          this.addEventListener('load', function () {
            try { ingest(String(self.__mlBU || ''), self.responseText || ''); } catch (e) {}
          });
          return XS.apply(this, arguments);
        };
        xs.__mlBlogHooked = 1;
        XMLHttpRequest.prototype.send = xs;
      }
    } catch (e) {}
  })();

  window.__mlBlogStat = function () {
    var r = { n: P.n, last: P.last, sample: [] }, c = 0;
    for (var id in P.map) { if (c++ > 3) break; r.sample.push(P.map[id]); }
    return JSON.stringify(r);
  };

  /* ============ B. 解锁渲染 ============ */
  function norm(s) {
    return String(s == null ? '' : s).replace(/\s+/g, '')
      .replace(/[\u3002\uff0c\uff01\uff1f\u3001\uff1b\uff1a\u201c\u201d\u2018\u2019\uff08\uff09\[\]\u3010\u3011.,!?:;\-\+]/g, '')
      .toLowerCase();
  }
  /* 卡片根：优先站点 .main（一帖一卡）；旧版按 innerText 最长会串到相邻卡 */
  function cardRoot(el) {
    try {
      var m = el.closest && el.closest('.main');
      if (m) {
        var txt = (m.innerText || '').replace(/\s+/g, '');
        var h = m.getBoundingClientRect().height;
        if (txt.length < 400 && h > 60) return m;
      }
    } catch (e) {}
    return cardOf(el);
  }
  function cardOf(el) {
    var best = null, bl = 0, m = el, u = 0;
    while (m && u < 8) {
      try {
        var h = m.getBoundingClientRect().height, t = (m.innerText || '').replace(/\s+/g, '');
        if (h > 60 && h < 900 && t.length > bl && t.length < 400) { best = m; bl = t.length; }
      } catch (e) {}
      m = m.parentElement; u++;
    }
    return best || el;
  }
  function matchByText(ct) {
    var best = null, bl = 0;
    for (var id in P.map) {
      var b = P.map[id];
      if (!b || !b.media || !b.media.length) continue;
      var ms = norm(b.msg);
      if (!ms) continue;
      var probes = [ms.slice(0, 12), ms.slice(0, 8), ms.slice(0, 6)];
      for (var p = 0; p < probes.length; p++) {
        var pr = probes[p];
        if (pr.length >= 3 && ct.indexOf(pr) >= 0 && pr.length > bl) { best = b; bl = pr.length; break; }
      }
    }
    return best;
  }
  function mmdd(t) {
    var m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(String(t || ''));
    return m ? (m[2] + '-' + m[3] + ' ' + m[4] + ':' + m[5]) : null;
  }
  function matchByTime(raw) {
    var re = /(\d{2}-\d{2})\s+(\d{2}:\d{2})/g, keys = [], mm;
    while ((mm = re.exec(String(raw || '')))) keys.push(mm[1] + ' ' + mm[2]);
    if (!keys.length) return null;
    for (var id in P.map) {
      var b = P.map[id];
      if (!b || !b.media || !b.media.length) continue;
      var k = mmdd(b.time);
      if (k && keys.indexOf(k) >= 0) return b;
    }
    return null;
  }
  /* 综合：正文命中 + 时间命中加权，唯一高分才采纳，宁可不错也不乱填 */
  function matchBest(raw) {
    raw = String(raw || '');
    var ct = norm(raw), keys = [], re = /(\d{2}-\d{2})\s+(\d{2}:\d{2})/g, mm;
    while ((mm = re.exec(raw))) keys.push(mm[1] + ' ' + mm[2]);
    var best = null, bs = 0, second = 0;
    for (var id in P.map) {
      var b = P.map[id];
      if (!b || !b.media || !b.media.length) continue;
      var sc = 0, ms = norm(b.msg);
      if (ms && ms.length >= 3) {
        var pr = ms.slice(0, 12);
        if (pr.length >= 3 && ct.indexOf(pr) >= 0) sc = 100 + pr.length;
        else if (ms.length >= 6 && ct.indexOf(ms.slice(0, 6)) >= 0) sc = 60;
      }
      var k = mmdd(b.time);
      if (k && keys.indexOf(k) >= 0) sc += 40;
      if (sc > bs) { second = bs; bs = sc; best = b; }
      else if (sc > second) second = sc;
    }
    if (!best || bs < 40) return null;
    return best;
  }
  function boxOf(root, id) {
    if (!root) return null;
    try { return root.querySelector('[data-ml-unlock-for="' + id + '"]'); } catch (e) { return null; }
  }
  /* 站点真正渲染了几项：只数内部确有媒体的格子（白格不计，避免项数虚高） */
  function realMedia(cn) {
    if (!cn) return 0;
    var items = cn.querySelectorAll('.grid-item');
    if (items && items.length) {
      var n = 0;
      for (var i = 0; i < items.length; i++) {
        if (items[i].querySelector('img[src],video,a[data-pswp-src],source[src]')) n++;
      }
      return n;
    }
    return cn.querySelectorAll('img[src],video,a[data-pswp-src]').length;
  }
  /* 灯箱（官方灯箱随容器一起被藏了，这里自绘） */
  function openML(blog, m) {
    try {
      var old = document.getElementById('__ml_lb'); if (old) old.parentNode.removeChild(old);
      var ov = document.createElement('div');
      ov.id = '__ml_lb';
      ov.setAttribute('data-ml-ui', '1');
      ov.style.cssText = 'position:fixed;left:0;top:0;right:0;bottom:0;z-index:2147483000;' +
        'background:rgba(0,0,0,.95);display:flex;align-items:center;justify-content:center;';
      var el;
      if (m.type === 'shipin') {
        el = document.createElement('video');
        el.src = m.url; if (m.cover) el.poster = m.cover;
        el.controls = true; el.autoplay = true; el.playsInline = true;
        el.setAttribute('playsinline', ''); el.setAttribute('webkit-playsinline', '');
      } else {
        el = document.createElement('img'); el.src = m.url;
      }
      el.setAttribute('data-ml-ui', '1');
      el.style.cssText = 'max-width:96vw;max-height:86vh;object-fit:contain;';
      ov.appendChild(el);
      var bar = document.createElement('div');
      bar.setAttribute('data-ml-ui', '1');
      bar.textContent = '\u2b07 保存本项';
      bar.style.cssText = 'position:absolute;left:50%;bottom:26px;transform:translateX(-50%);' +
        'padding:9px 18px;border-radius:18px;background:#2E7D32;color:#fff;font-size:13px;cursor:pointer;';
      bar.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        try {
          if (window.AnonMsg && typeof AnonMsg.mediaDownloadOne === 'function')
            AnonMsg.mediaDownloadOne(JSON.stringify({ t_id: blog.id, name: blog.name, type: m.type, url: m.url, cover: m.cover || '' }));
        } catch (_) {}
      }, true);
      ov.appendChild(bar);
      ov.addEventListener('click', function (e) {
        if (e.target === ov) { try { el.pause && el.pause(); } catch (_) {} ov.parentNode && ov.parentNode.removeChild(ov); }
      }, true);
      document.body.appendChild(ov);
    } catch (e) {}
  }

  function fill(mask, blog, barOnly, root) {
    if (!mask || !blog) return;
    root = root || cardRoot(mask);
    try {
      var exist = root ? root.querySelectorAll('[data-ml-unlock-for="' + blog.id + '"]')
        : document.querySelectorAll('[data-ml-unlock-for="' + blog.id + '"]');
      if (exist && exist.length) {
        /* 坏块自愈：单图「赞赏后可见」帖旧逻辑把块插进 .media-mask，mask 随后被隐藏，
           保存/下载条整块不可见（一张照片时「下载功能不见了」）。
           只在这种「块位于 display:none 的 media-mask 内」时清掉重建，避免误伤折叠卡片。 */
        var badMask = null, bad = false;
        try { badMask = (exist[0].closest && exist[0].closest('.media-mask')) || null; } catch (_) {}
        try { bad = !!(badMask && getComputedStyle(badMask).display === 'none'); } catch (_) {}
        if (!bad) {
          try { if (String(mask.className || '').indexOf('media-mask') >= 0) mask.style.display = 'none'; } catch (e) {}
          mask.setAttribute('data-ml-done', '1');
          return;
        }
        try {
          for (var ex = 0; ex < exist.length; ex++) { exist[ex].parentNode && exist[ex].parentNode.removeChild(exist[ex]); }
          mask.removeAttribute('data-ml-done');
        } catch (_) {}
      }
    } catch (_) {}
    if (mask.getAttribute('data-ml-done')) return;

    var box = document.createElement('div');
    box.setAttribute('data-ml-ui', '1');
    box.setAttribute('data-ml-unlock-for', blog.id);
    box.style.cssText = 'margin:6px 0;';

    if (!barOnly) {
      /* 官方相册模式：1 项满宽 / ≥2 项两列方形缩略图，点开看大图或视频 */
      var grid = document.createElement('div');
      grid.setAttribute('data-ml-ui', '1');
      grid.setAttribute('data-ml-grid', blog.id);
      var cols = blog.media.length === 1 ? 1 : 2;
      grid.style.cssText = 'display:grid;grid-template-columns:repeat(' + cols + ',1fr);gap:3px;margin-bottom:6px;';
      for (var i = 0; i < blog.media.length; i++) {
        (function (mm, idx) {
          var single = (blog.media.length === 1);
          var cell = document.createElement('div');
          cell.setAttribute('data-ml-ui', '1');
          cell.setAttribute('data-ml-cell', String(idx + 1));
          cell.style.cssText = 'position:relative;overflow:hidden;border-radius:6px;background:#111;cursor:pointer;' +
            ((single && mm.type !== 'shipin') ? '' : 'padding-top:100%;');
          var thumb = document.createElement('img');
          thumb.src = (mm.type === 'shipin' ? (mm.cover || '') : mm.url);
          thumb.setAttribute('data-ml-ui', '1');
          thumb.style.cssText = (single && mm.type !== 'shipin')
            ? 'width:100%;height:auto;display:block;'
            : 'position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover;';
          cell.appendChild(thumb);
          if (mm.type === 'shipin') {
            var play = document.createElement('span');
            play.setAttribute('data-ml-ui', '1');
            play.textContent = '\u25b6';
            play.style.cssText = 'position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);' +
              'width:34px;height:34px;line-height:34px;text-align:center;border-radius:50%;' +
              'background:rgba(0,0,0,.45);color:#fff;font-size:15px;pointer-events:none;';
            cell.appendChild(play);
          }
          var dl = document.createElement('span');
          dl.setAttribute('data-ml-ui', '1');
          dl.textContent = '\u2b07';
          dl.style.cssText = 'position:absolute;right:4px;bottom:4px;padding:2px 6px;border-radius:10px;' +
            'background:rgba(0,0,0,.55);color:#fff;font-size:11px;z-index:2;';
          dl.addEventListener('click', function (e) {
            e.preventDefault(); e.stopPropagation();
            try {
              if (window.AnonMsg && typeof AnonMsg.mediaDownloadOne === 'function')
                AnonMsg.mediaDownloadOne(JSON.stringify({ t_id: blog.id, name: blog.name, type: mm.type, url: mm.url, cover: mm.cover || '' }));
            } catch (_) {}
          }, true);
          cell.appendChild(dl);
          cell.addEventListener('click', function (e) {
            e.preventDefault(); e.stopPropagation(); openML(blog, mm);
          }, true);
          grid.appendChild(cell);
        })(blog.media[i], i);
      }
      box.appendChild(grid);
    }

    var allBtn = document.createElement('div');
    allBtn.setAttribute('data-ml-ui', '1');
    allBtn.textContent = '\u2b07 保存本条全部 ' + blog.media.length + ' 项';
    allBtn.style.cssText = 'margin:0 0 6px 0;padding:7px 10px;border-radius:8px;background:#2E7D32;color:#fff;font-size:12px;text-align:center;cursor:pointer;';
    allBtn.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      try {
        if (window.AnonMsg && typeof AnonMsg.mediaBatch === 'function') {
          var arr = [];
          for (var q = 0; q < blog.media.length; q++) {
            var qm = blog.media[q];
            arr.push({ t_id: blog.id, name: blog.name, type: qm.type, url: qm.url, cover: qm.cover || '' });
          }
          AnonMsg.mediaBatch(JSON.stringify({ themeid: '', count: arr.length, items: arr }));
        }
      } catch (_) {}
    }, true);
    box.appendChild(allBtn);

    var tip = document.createElement('div');
    tip.setAttribute('data-ml-ui', '1');
    tip.textContent = '已解锁 ' + blog.media.length + ' 项媒体';
    tip.style.cssText = 'font-size:11px;color:#888;padding:2px 4px;';
    box.appendChild(tip);

    var host = null;
    try {
      if (!barOnly) {
        /* 整份重画必须落在媒体容器之外（卡片层级），否则随后隐藏容器会把重画的一起藏掉 */
        var p = mask.parentElement;
        host = (p && (!root || root.contains(p))) ? p : (root || mask.parentElement);
      } else {
        /* 不能留在 mask 里——barOnly 之后紧接着 mask.style.display='none'，
           单图赞赏帖的保存条会跟着消失。挂 mask 同级（.extend / .media-container）才稳。 */
        host = mask.parentElement || root || mask;
      }
    } catch (e) {}
    try { if (host) host.appendChild(box); } catch (e) {}

    /* 只隐藏真正的遮罩层；barOnly 传入的可能是 .media-container，藏它会连原生媒体一起没了 */
    var isMask = (String(mask.className || '').indexOf('media-mask') >= 0);
    try { if (!barOnly || isMask) { mask.style.display = 'none'; } } catch (e) {}
    mask.setAttribute('data-ml-done', '1');
  }

  /* 站点已自行渲染出媒体的帖子（赞赏帖 / 本人帖 / 好友帖）：只补保存按钮，不重画 */
  function scanBar() {
    var cards = document.querySelectorAll('.main');
    for (var i = 0; i < cards.length; i++) {
      var card = cards[i];
      if (card.getAttribute('data-ml-bar-done')) continue;
      var t = (card.innerText || '');
      var isAward = t.indexOf('\u8d5e\u8d4f') >= 0;
      var isFriend = t.indexOf('\u4ec5\u597d\u53cb\u53ef\u89c1') >= 0 || t.indexOf('\u79c1\u5bc6\u5708\u5b50') >= 0;
      if (!isAward && !isFriend) continue;
      if (card.querySelector('[data-ml-unlock-for]')) { card.setAttribute('data-ml-bar-done', '1'); continue; }
      var cn = card.querySelector('.media-container');
      if (!cn) continue;
      var realN = realMedia(cn);
      if (realN < 1) continue;
      var b = matchBest(t);
      if (!b) continue;
      var want = b.media.length;
      if (realN < want) {
        /* 站点只渲染了前几项，其余是「解锁N」白格 → 整份重画 */
        fill(cn, b, false, card);
        try {
          var bx = boxOf(card, b.id);
          if (bx && card.contains(bx)) card.appendChild(bx);
        } catch (e) {}
        cn.style.display = 'none';
      } else {
        fill(cn, b, true, card);
      }
      card.setAttribute('data-ml-bar-done', '1');
    }
  }

  function scan() {
    if (window.__mlMediaUnlockEnabled === false) return;
    /* 自愈：同 id 重复解锁块只留第一个 */
    try {
      var seen = {}, blocks = document.querySelectorAll('[data-ml-unlock-for]');
      for (var bi = 0; bi < blocks.length; bi++) {
        var bid = blocks[bi].getAttribute('data-ml-unlock-for');
        if (seen[bid]) { blocks[bi].parentNode && blocks[bi].parentNode.removeChild(blocks[bi]); }
        else seen[bid] = 1;
      }
    } catch (_) {}
    var masks = document.querySelectorAll('.media-mask');
    for (var i = 0; i < masks.length; i++) {
      var m = masks[i];
      if (m.getAttribute('data-ml-done')) continue;
      if (m.style && m.style.display === 'none') continue;
      var root = cardRoot(m);
      var cn = m, q = 0;
      while (cn && q < 5) {
        try { if (((cn.className || '') + '').indexOf('media-container') >= 0) break; } catch (e) {}
        cn = cn.parentElement; q++;
      }
      var native = null;
      if (cn) native = cn.querySelector('img[src],video,source[src],[data-pswp-src]');
      if (native) {
        try {
          var cnB = matchBest(root.innerText || '');
          if (cnB) {
            var realN = 0;
            try { realN = realMedia(cn); } catch (e) {}
            var want = cnB.media ? cnB.media.length : 0;
            if (want > 1 && realN < want) {
              fill(m, cnB, false, root);
              var bx = boxOf(root, cnB.id);
              if (bx && cn.contains(bx)) { try { root.appendChild(bx); } catch (e3) {} }
              cn.style.display = 'none';
            } else {
              fill(m, cnB, true, root);
            }
          }
        } catch (_) {}
        m.style.display = 'none';
        m.setAttribute('data-ml-done', '1');
        continue;
      }
      var ct = norm((root && root.innerText) || '');
      var b = matchBest(root ? root.innerText : '') || matchByText(ct);
      if (b) fill(m, b);
    }
    var all = document.querySelectorAll('.themelist,.hide-tips,.media-hide-tip,.extend');
    for (var k = 0; k < all.length; k++) {
      var e = all[k];
      if (e.getAttribute('data-ml-done')) continue;
      var t = (e.innerText || '').replace(/\s+/g, '');
      if (t.indexOf('\u4ec5\u597d\u53cb\u53ef\u89c1') < 0 && t.indexOf('\u79c1\u5bc6\u5708\u5b50') < 0) continue;
      var card2 = cardRoot(e);
      var raw2 = (card2.innerText || '');
      var b2 = matchBest(raw2) || matchByText(norm(raw2));
      if (b2) {
        var holder = e.querySelector('.media-mask,.hide-tips,.tips') || e;
        fill(holder, b2, false, card2);
        e.setAttribute('data-ml-done', '1');
      }
    }
    try { scanBar(); } catch (_) {}
  }

  window.__mlBlogDbg = { fill: fill, matchByTime: matchByTime, matchByText: matchByText, matchBest: matchBest, scan: scan, scanBar: scanBar };
  window.__mlBlogUnlockNow = scan;
  setTimeout(scan, 500);
  setInterval(scan, 1200);
})();
;/* ---- 2. 表情面板六列 ---- *//* v210: 表情面板改为竖向滚动，每行 6 个（一屏 6 列 × 5 行） */
(function () {
  if (window.__mlEmojiGridInstalled) return;
  window.__mlEmojiGridInstalled = 1;

  var COLS = 6;
  var VISIBLE_ROWS = 5;
  var SLIDE_SEL = 'carouselslide, .am-carousel-container, .slider-slide';

  function findComps() {
    var out = [], seen = new WeakSet();
    var all = document.querySelectorAll('*');
    for (var i = 0; i < all.length; i++) {
      var ctx = all[i].__ngContext__;
      if (!ctx || !Array.isArray(ctx)) continue;
      for (var j = 0; j < ctx.length; j++) {
        var o = ctx[j];
        if (!o || typeof o !== 'object' || seen.has(o)) continue;
        seen.add(o);
        if (typeof o.getRows === 'function' && ('emojilist' in o)) out.push(o);
      }
    }
    return out;
  }

  var compsRef = [];
  function refreshComps() {
    try { compsRef = findComps(); } catch (e) { compsRef = []; }
    return compsRef;
  }
  // 站点 emoji 组件用 show 控制 @openClose：show===true 才是真正打开
  function panelOpen() {
    if (!compsRef.length) refreshComps();
    for (var i = 0; i < compsRef.length; i++) {
      if (compsRef[i] && compsRef[i].show === true) return true;
    }
    return false;
  }

  function hardClose(frame) {
    if (!frame) return;
    frame.style.setProperty('height', '0px', 'important');
    frame.style.setProperty('max-height', '0px', 'important');
    frame.style.setProperty('overflow', 'hidden', 'important');
    var car = frame.parentElement;
    if (car) {
      car.style.setProperty('height', '0px', 'important');
      car.style.setProperty('max-height', '0px', 'important');
      car.style.setProperty('overflow', 'hidden', 'important');
      var openDiv = car.parentElement;
      if (openDiv && openDiv.tagName === 'DIV') {
        openDiv.__mlEgKeepH = 0;
        if (parseFloat(openDiv.style.height || '0') > 0) openDiv.style.height = '0px';
        var emojiEl = openDiv.parentElement;
        if (emojiEl && emojiEl.tagName === 'EMOJI') {
          emojiEl.style.setProperty('height', '0px', 'important');
          emojiEl.style.setProperty('overflow', 'hidden', 'important');
          emojiEl.style.setProperty('pointer-events', 'none', 'important');
        }
      }
    }
  }

  function buildSinglePage(list) {
    var rows = [], row = [];
    for (var i = 0; i < list.length; i++) {
      row.push(list[i]);
      if (row.length >= COLS) { rows.push(row); row = []; }
    }
    if (row.length) {
      while (row.length < COLS) row.push(null);
      rows.push(row);
    }
    return rows.length ? [rows] : [];
  }

  function patch(comp) {
    if (comp.__mlEgPatched) return false;
    comp.__mlEgPatched = 1;
    comp.getRows = function (n) {
      var pages = buildSinglePage(n || []);
      this.emojilist = pages;
      this.slidelist = new Array(pages.length).fill(1);
      this.emojiindex = 0;
      setTimeout(flatten, 0);
      setTimeout(flatten, 120);
      setTimeout(flatten, 400);
      setTimeout(flatten, 900);
    };
    try { comp.getRows((comp.cache && comp.cache.EmojiList) || []); } catch (e) { }
    return true;
  }

  function hasEmojiContent(el) {
    return !!(el.querySelector('imgmsg, videomsg') ||
      el.querySelector('img[src*="/assets/items/emoji/"]') ||
      el.querySelector('.am-grid'));
  }

  function rowHeightOf(slide) {
    var flex = slide.querySelector('.am-flexbox');
    if (flex) {
      var h = Math.round(flex.getBoundingClientRect().height);
      if (h > 20 && h < 200) return h;
    }
    return 60;
  }

  function nodes(frame) {
    var carousel = frame.parentElement;
    var openDiv = carousel && carousel.parentElement;
    var emojiEl = openDiv && openDiv.parentElement;
    return {
      carousel: carousel,
      openDiv: openDiv && openDiv.tagName === 'DIV' ? openDiv : null,
      emojiEl: emojiEl && emojiEl.tagName === 'EMOJI' ? emojiEl : null
    };
  }

  function resetAll(openDiv) {
    if (!openDiv) return;
    var frame = openDiv.querySelector('.slider-frame');
    if (frame) {
      frame.style.removeProperty('height');
      frame.style.removeProperty('max-height');
      var car = frame.parentElement;
      if (car) {
        car.style.removeProperty('height');
        car.style.removeProperty('max-height');
      }
    }
  }

  // 站点用动画控制外层高度：读它写入的值判断面板是否已关闭
  function watchOpenDiv(openDiv) {
    if (!openDiv || openDiv.__mlEgWatched) return;
    openDiv.__mlEgWatched = 1;
    try {
      new MutationObserver(function () {
        if (openDiv.style.height === openDiv.__mlEgSelf) return;
        var v = parseFloat(openDiv.style.height || '');
        if (isNaN(v)) return;
        if (v < 60) {
          openDiv.__mlEgClosed = 1;
          hardClose(openDiv.querySelector('.slider-frame'));
        } else if (v > 100) {
          if (openDiv.__mlEgClosed) {
            openDiv.__mlEgClosed = 0;
            setTimeout(flatten, 30);
          }
        }
      }).observe(openDiv, { attributes: true, attributeFilter: ['style'] });
    } catch (e) { }
  }

  function applyFrame(frame) {
    if (!frame || !hasEmojiContent(frame)) return false;
    var n = nodes(frame);
    watchOpenDiv(n.openDiv);
    if (n.openDiv && n.openDiv.__mlEgClosed) return false;

    var slide = frame.querySelector(SLIDE_SEL);
    var rh = slide ? rowHeightOf(slide) : 60;
    var cap = Math.round(innerHeight * 0.52);
    var h = Math.min(rh * VISIBLE_ROWS + 6, cap);
    if (h < 120) h = 120;

    var st = frame.style;
    st.setProperty('height', h + 'px', 'important');
    st.setProperty('max-height', h + 'px', 'important');
    st.setProperty('overflow-y', 'auto', 'important');
    st.setProperty('overflow-x', 'hidden', 'important');
    st.setProperty('overflow-anchor', 'none', 'important');
    st.setProperty('position', 'relative', 'important');
    st.setProperty('-webkit-overflow-scrolling', 'touch', 'important');
    st.setProperty('touch-action', 'pan-y', 'important');

    if (n.carousel) {
      n.carousel.style.setProperty('height', h + 'px', 'important');
      n.carousel.style.setProperty('max-height', h + 'px', 'important');
      if (n.openDiv && panelOpen()) {
        n.openDiv.__mlEgKeepH = 1;
        n.openDiv.style.height = (h + 34) + 'px';
        n.openDiv.__mlEgSelf = n.openDiv.style.height;
      }
      if (n.emojiEl && panelOpen()) {
        var es = n.emojiEl.style;
        es.removeProperty('display');
        es.setProperty('position', 'absolute', 'important');
        es.setProperty('left', '0', 'important');
        es.setProperty('right', '0', 'important');
        es.setProperty('bottom', '100%', 'important');
        es.setProperty('top', 'auto', 'important');
        es.setProperty('z-index', '30', 'important');
        es.setProperty('pointer-events', 'auto', 'important');
        es.setProperty('overflow', 'visible', 'important');
        es.height = (h + 34) + 'px';
      }
    }

    var lists = frame.querySelectorAll('.slider-list');
    for (var i = 0; i < lists.length; i++) {
      var l = lists[i];
      l.style.setProperty('transform', 'none', 'important');
      l.style.setProperty('-webkit-transform', 'none', 'important');
      l.style.setProperty('position', 'static', 'important');
      l.style.setProperty('height', 'auto', 'important');
      l.style.setProperty('width', '100%', 'important');
      l.style.setProperty('display', 'block', 'important');
      l.style.setProperty('transition', 'none', 'important');
    }

    var slides = frame.querySelectorAll(SLIDE_SEL);
    for (var s = 0; s < slides.length; s++) {
      var sl = slides[s];
      sl.style.setProperty('position', 'static', 'important');
      sl.style.setProperty('display', 'block', 'important');
      sl.style.setProperty('width', '100%', 'important');
      sl.style.setProperty('height', 'auto', 'important');
      sl.style.setProperty('min-height', '0', 'important');
      sl.style.setProperty('left', 'auto', 'important');
      sl.style.setProperty('top', 'auto', 'important');
      sl.style.setProperty('transform', 'none', 'important');
    }

    var decos = frame.querySelectorAll('.slider-decorator');
    for (var d = 0; d < decos.length; d++) decos[d].style.setProperty('display', 'none', 'important');

    if (!frame.__mlEgTouch) {
      frame.__mlEgTouch = 1;
      var stop = function (e) { e.stopPropagation(); };
      frame.addEventListener('touchmove', stop, { capture: true, passive: true });
      frame.addEventListener('pointermove', stop, { capture: true, passive: true });
    }
    return true;
  }

  function chatComp() {
    try {
      var el = document.querySelector('app-chat');
      if (!el || !el.__ngContext__) return null;
      var arr = Array.isArray(el.__ngContext__) ? el.__ngContext__ : Object.values(el.__ngContext__);
      for (var i = 0; i < arr.length; i++) {
        var o = arr[i];
        if (o && typeof o === 'object' && ('showemoji' in o)) return o;
      }
    } catch (e) { }
    return null;
  }
  // 站点 APP-CHAT 的 showemoji 默认 true，导致进聊天就展开表情面板；用户主动点工具栏前一律视为关闭
  function effectiveOpen() {
    if (!window.__mlUserTouchedEmoji) {
      var cc = chatComp();
      if (cc && cc.showemoji === true) { try { cc.showemoji = false; } catch (e) { } }
      return false;
    }
    return panelOpen();
  }
  document.addEventListener('click', function (e) {
    var n = e.target;
    try {
      if (n && n.closest && n.closest('app-chat ion-footer')) window.__mlUserTouchedEmoji = 1;
    } catch (err) { }
  }, true);
  document.addEventListener('touchstart', function (e) {
    var n = e.target;
    try {
      if (n && n.closest && n.closest('app-chat ion-footer')) window.__mlUserTouchedEmoji = 1;
    } catch (err) { }
  }, true);

  function flatten() {
    var frames = document.querySelectorAll('.slider-frame');
    var open = effectiveOpen();
    if (!open && frames.length) {
      var f0 = frames[0];
      var od0 = f0.parentElement && f0.parentElement.parentElement;
      if (od0 && parseFloat(od0.style.height || '0') > 200) {
        refreshComps();
        open = effectiveOpen();
      }
    }
    var n = 0;
    for (var i = 0; i < frames.length; i++) {
      if (!open) { hardClose(frames[i]); continue; }
      if (applyFrame(frames[i])) n++;
    }
    return n;
  }

  function scan() {
    var comps = refreshComps(), n = 0;
    for (var i = 0; i < comps.length; i++) if (patch(comps[i])) n++;
    flatten();
    return n;
  }

  var timer = null;
  function schedule() {
    if (timer) return;
    timer = setTimeout(function () { timer = null; scan(); }, 150);
  }

  try {
    new MutationObserver(function () {
      if (document.querySelector('.slider-frame')) schedule();
    }).observe(document.body, { childList: true, subtree: true });
  } catch (e) { }
  setInterval(function () { if (document.querySelector('.slider-frame')) schedule(); }, 1200);

  window.__mlEmojiGrid = {
    scan: scan,
    flatten: flatten,
    setCols: function (c) { COLS = c; scan(); },
    setRows: function (r) { VISIBLE_ROWS = r; scan(); },
    info: function () {
      var f = document.querySelector('.slider-frame');
      if (!f) return '{"frames":0}';
      var n = nodes(f);
      return JSON.stringify({
        frames: document.querySelectorAll('.slider-frame').length,
        h: Math.round(f.getBoundingClientRect().height),
        scrollH: f.scrollHeight,
        openH: n.openDiv ? n.openDiv.style.height : '',
        closed: n.openDiv ? !!n.openDiv.__mlEgClosed : null,
        show: panelOpen(),
        cols: COLS, rows: VISIBLE_ROWS
      });
    }
  };

  setTimeout(scan, 400);
  setTimeout(scan, 1500);
})();

/* ===== v217 split-pane layout guard：进聊天后聊天面板被推到视口外(x>0)导致"点不动/卡屏" ===== */
;(function () {
  if (window.__mlSplitGuardInstalled) return;
  window.__mlSplitGuardInstalled = 1;

  var lastFix = 0;

  function chatOffscreen() {
    var a = document.querySelector('app-chat');
    if (!a) return false;
    var r = a.getBoundingClientRect();
    return r.width > 40 && r.left > 1 && innerWidth < 1000;
  }

  function fix(tag) {
    if (!chatOffscreen()) return;
    var now = Date.now();
    if (now - lastFix < 600) return;
    lastFix = now;
    var sp = document.querySelector('ion-split-pane');
    try {
      if (sp && sp.splitPaneChanged && sp.splitPaneChanged.emit) sp.splitPaneChanged.emit(sp.offsetWidth);
    } catch (e) {}
    try { window.dispatchEvent(new Event('resize')); } catch (e) {}
    setTimeout(function () {
      if (!chatOffscreen()) return;
      try {
        if (sp && sp.splitPaneChanged && sp.splitPaneChanged.emit) sp.splitPaneChanged.emit(sp.offsetWidth);
      } catch (e) {}
      try { window.dispatchEvent(new Event('resize')); } catch (e) {}
    }, 260);
  }

  function fixSoon(tag, d) {
    setTimeout(function () { fix(tag); }, d || 120);
    setTimeout(function () { fix(tag + '2'); }, 520);
    setTimeout(function () { fix(tag + '3'); }, 1100);
  }

  ['pushState', 'replaceState'].forEach(function (k) {
    var o = history[k];
    if (o && !o.__mlSgWrapped) {
      var w = function () {
        var r = o.apply(this, arguments);
        fixSoon('route', 90);
        return r;
      };
      w.__mlSgWrapped = 1;
      history[k] = w;
    }
  });

  window.addEventListener('popstate', function () { fixSoon('pop', 90); }, true);

  // 点击会话/任意导航入口后纠正（捕获阶段，不阻断事件）
  document.addEventListener('click', function (e) {
    var n = e.target, deep = 0;
    while (n && deep++ < 8) {
      var cs = (typeof n.className === 'string') ? n.className : '';
      if (cs.indexOf('am-list-content') >= 0 || cs.indexOf('am-list-item') >= 0 || n.tagName === 'APP-CHAT') { fixSoon('tap', 140); return; }
      n = n.parentElement;
    }
  }, true);

  // 兜底：聊天页低频轮询（只在实际错位时动作）
  setInterval(function () {
    if (location.pathname.indexOf('/chat') === 0) fix('poll');
  }, 1000);
})();
/* ===== v217 guard end ===== */
;/* ---- 3. 表情排序 / 批量删除 / 缩略图 ---- *//* v232 表情排序/批量删除按站点新链路（GET /User/GetUserEmoji + POST /User/SetEmojiManage，EmojiList 为 signal），UI 与原行为不变 */
(function () {
  if (window.__mlPinInstalled) return;
  window.__mlPinInstalled = 1;
  var CDN = 'https://cdn.poemschina.com/';

  // v227: 聊天输入框的表情面板里，视频表情用 videomsg 渲染封面，原来被 50x50 方框裁切；
  // 改成让封面按原尺寸比 contain 完整显示（两侧留黑），且只作用于 .am-grid-square 内，不影响聊天消息气泡里的视频。
  function injectChatPanelCss() {
    var id = '__mlEmojiChatFit';
    if (document.getElementById(id)) return;
    var st = document.createElement('style');
    st.id = id;
    st.textContent = [
      '.am-grid-square videomsg{position:relative !important;overflow:hidden !important;background:transparent !important;display:block !important;}',
      '.am-grid-square videomsg .group{display:block !important;width:100% !important;height:100% !important;position:static !important;overflow:visible !important;}',
      '.am-grid-square videomsg img{position:absolute !important;left:0 !important;top:0 !important;width:100% !important;height:100% !important;object-fit:contain !important;display:block !important;}',
      '.am-grid-square videomsg .mask{display:none !important;}'
    ].join('\n');
    (document.head || document.documentElement).appendChild(st);
  }
  injectChatPanelCss();
  var ORDER_KEY = '__mlEmojiOrder';
  var ui = null, sel = [], gridEl = null, tipEl = null, cacheRef = null, barEl = null, statusEl = null;
  var order = [], items = {};
  var uiMode = 'order';      // order | del
  var running = false;
  var confirmArmed = 0;

  function log(m) { try { console.log('__MLPIN:' + m); } catch (e) { } }
  function loadOrder() { try { return JSON.parse(localStorage.getItem(ORDER_KEY) || '[]') || []; } catch (e) { return []; } }
  function lsWritable() {
    try {
      var p = '__mlPinProbe';
      localStorage.setItem(p, '1');
      var ok = (localStorage.getItem(p) === '1');
      localStorage.removeItem(p);
      return ok;
    } catch (e) { return false; }
  }
  function saveOrder(a) {
    var out = { ok: false, n: 0, bytes: 0, err: '' };
    try {
      var s = JSON.stringify(a || []);
      localStorage.setItem(ORDER_KEY, s);
      var rb = localStorage.getItem(ORDER_KEY);
      if (rb !== s) { out.err = '回读不一致'; return out; }
      out.bytes = s.length;
      try { out.n = (JSON.parse(rb) || []).length; } catch (e2) { out.n = (a || []).length; }
      out.ok = true;
    } catch (e) {
      out.err = (e && e.name ? e.name + ' ' : '') + (e && e.message ? e.message : String(e));
      if (!out.err) out.err = '本地存储不可写';
    }
    return out;
  }
  function verifyApplied() {
    var c = cacheRef;
    var L0 = c ? listOf(c) : [];
    if (!L0 || !L0.length) return { applied: false, reason: '无表情数据' };
    var ord = loadOrder();
    if (!ord.length) return { applied: false, reason: '本地顺序为空' };
    var idx = {}, i;
    for (i = 0; i < ord.length; i++) idx[ord[i]] = i;
    var L = L0, prev = -1, bad = 0, first = '', checked = 0;
    for (i = 0; i < L.length; i++) {
      var kk = key(L[i] && L[i].url);
      var o = idx[kk];
      if (o === undefined) continue;
      checked++;
      if (o < prev) { bad++; if (!first) first = String(kk).slice(0, 8); }
      prev = o;
    }
    return { applied: (bad === 0), bad: bad, first: first, checked: checked, total: L.length };
  }
  function toast(msg, color) {
    try {
      var t = document.getElementById('__mlPinToast');
      if (!t) {
        t = document.createElement('div');
        t.id = '__mlPinToast';
        t.style.cssText = 'position:fixed;left:50%;top:16%;transform:translateX(-50%);z-index:2147483006;max-width:82%;padding:11px 16px;border-radius:10px;background:rgba(18,20,24,.97);font-size:14px;line-height:1.5;text-align:center;box-shadow:0 8px 26px rgba(0,0,0,.55);pointer-events:none;opacity:0;transition:opacity .18s;';
        document.body.appendChild(t);
      }
      t.textContent = msg;
      t.style.color = color || '#fff';
      t.style.opacity = '1';
      clearTimeout(t.__tm);
      t.__tm = setTimeout(function () { try { t.style.opacity = '0'; } catch (e) { } }, 2000);
    } catch (e) { }
  }
  function updateStatus() {
    if (!statusEl) return;
    try {
      var w = lsWritable();
      statusEl.textContent = '已存 ' + loadOrder().length + '/' + order.length + (w ? '' : ' 存储不可写');
      statusEl.style.color = w ? '#6f7681' : '#ff6b6b';
    } catch (e) { }
  }
  function reportSave(r, prefix) {
    var ap = { applied: false, reason: '', first: '' };
    try { applyOrder(cacheRef && cacheRef.EmojiList); ap = verifyApplied(); } catch (e) { }
    if (!r.ok) {
      tip('保存失败：' + r.err, '#ff6b6b');
      toast('保存失败：' + r.err, '#ff6b6b');
    } else if (!ap.applied) {
      var m = prefix + '：写入 ' + r.n + ' 项，但应用校验不一致' + (ap.first ? '（' + ap.first + '）' : (ap.reason ? '（' + ap.reason + '）' : ''));
      tip(m, '#ffd24d');
      toast(m, '#ffd24d');
    } else {
      var okm = prefix + ' ✓ 已保存 ' + r.n + ' 项并生效';
      tip(okm, '#3ad07a');
      toast(okm, '#3ad07a');
    }
    updateStatus();
    return r.ok && ap.applied;
  }

  // 视频表情 url 形如 PlayM/x.mp4∵ShowX/y.jpg，∵ 后是服务端封面，可直接当缩略图
  function cdnify(u) {
    u = String(u || '');
    if (!u) return '';
    if (/^(https?:|data:|blob:)/i.test(u)) return u;
    if (u.charAt(0) === '/') return location.origin + u;
    return CDN + u.replace(/^\/+/, '');
  }
  function coverUrl(u) {
    var parts = urlParts(u);
    var c = parts[1] || '';
    return c ? cdnify(c) : '';
  }
  function key(u) {
    if (!u) return '';
    var s = String(u).trim();
    var i = s.indexOf('\u2235'); if (i > 0) s = s.slice(0, i);
    s = s.split('?')[0].split('#')[0];
    var a = s.split('/');
    return a[a.length - 1].toLowerCase();
  }
  // v232：站点把 EmojiList 改成 signal，值 = [categories, emojis]；旧版是数组 + GetEmojiInfo
  function isCacheNew(p) {
    return !!p && typeof p === 'object' && typeof p.EmojiList === 'function' && typeof p.GetEmojiList === 'function';
  }
  function isCacheOld(p) {
    return !!p && typeof p === 'object' && Array.isArray(p.EmojiList) && typeof p.GetEmojiInfo === 'function';
  }
  function isCache(p) { return isCacheNew(p) || isCacheOld(p); }
  function catsOf(c) {
    try { var v = c.EmojiList(); return (v && v[0]) || []; } catch (e) { return []; }
  }
  function listOf(c) {
    if (!c) return [];
    if (isCacheNew(c)) {
      try { var v = c.EmojiList(); return (v && v[1]) || []; } catch (e) { return []; }
    }
    return Array.isArray(c.EmojiList) ? c.EmojiList : [];
  }
  function pull(c) {
    return new Promise(function (res) {
      if (!c) { res(); return; }
      try {
        if (isCacheNew(c)) {
          var r = c.GetEmojiList();
          if (r && typeof r.subscribe === 'function') { r.subscribe(function () { res(); }, function () { res(); }); }
          else res();
          return;
        }
        var o = c.GetEmojiInfo(0);
        if (o && typeof o.then === 'function') { o.then(function () { res(); }, function () { res(); }); }
        else res();
      } catch (e) { res(); }
    });
  }
  // 站点 emoji.url 是嵌套 JSON 字符串：[{type,url:[Show,Play]}]；旧版是 "Show∵Play" 纯串
  function urlParts(u) {
    if (typeof u !== 'string') return [];
    var t = u.trim();
    if (t.charAt(0) === '[' || t.charAt(0) === '{') {
      try {
        var a = JSON.parse(t);
        var o = Array.isArray(a) ? a[0] : a;
        var us = (o && o.url) || [];
        if (Array.isArray(us)) return us;
      } catch (e) { }
    }
    var p = t.split('\u2235');
    return p;
  }
  function urlMain(u) {
    var p = urlParts(u);
    return p.length ? String(p[0] || '') : (typeof u === 'string' ? u : '');
  }
  function isHttp(p) { return !!p && typeof p.get === 'function' && typeof p.post === 'function'; }
  function findByProp(judge) {
    var all = document.querySelectorAll('*');
    var seen = typeof WeakSet === 'function' ? new WeakSet() : null;
    for (var i = 0; i < all.length; i++) {
      var c = all[i].__ngContext__;
      if (!c || !c.length) continue;
      for (var j = 0; j < c.length; j++) {
        var v = c[j];
        if (!v || typeof v !== 'object') continue;
        if (seen) { if (seen.has(v)) continue; seen.add(v); }
        if (judge(v)) return v;
        var ks = Object.keys(v);
        for (var k = 0; k < ks.length; k++) {
          var p; try { p = v[ks[k]]; } catch (e) { continue; }
          if (p && judge(p)) return p;
        }
      }
    }
    return null;
  }
  function findCache() { return findByProp(isCache); }
  function findHttp() { return findByProp(isHttp); }
  // v232：新链路下站点按 sort 渲染各分类、按 uptime 渲染「最近使用」，
  // 所以本地顺序只能落成各分类内的 sort（0 类官方按 uptime，不干预）
  function applyOrderNew(c) {
    var ord = loadOrder();
    if (!ord.length) return;
    var cats = catsOf(c), items = listOf(c);
    if (!items || !items.length) return;
    var idx = {}, i;
    for (i = 0; i < ord.length; i++) idx[ord[i]] = i;
    var groups = {}, cid;
    for (i = 0; i < items.length; i++) {
      var it = items[i];
      if (!it) continue;
      cid = Number(it.CategoryID) || 0;
      (groups[cid] || (groups[cid] = [])).push(it);
    }
    var changed = false;
    for (cid in groups) {
      if (Number(cid) === 0) continue;
      var arr = groups[cid];
      arr.sort(function (a, b) {
        var ka = key(urlMain(a.url)), kb = key(urlMain(b.url));
        var oa = idx[ka] === undefined ? 1e9 : idx[ka], ob = idx[kb] === undefined ? 1e9 : idx[kb];
        if (oa !== ob) return oa - ob;
        return (Number(a.sort) || 0) - (Number(b.sort) || 0);
      });
      for (var q = 0; q < arr.length; q++) {
        var sv = q + 1;
        if (Number(arr[q].sort) !== sv) { arr[q].sort = sv; changed = true; }
      }
    }
    if (changed) {
      try { c.EmojiList.set([cats, items]); } catch (e) { log('applyOrderNew set err ' + e.message); }
    }
  }
  function applyOrder(list) {
    if (isCacheNew(cacheRef)) { try { applyOrderNew(cacheRef); } catch (e) { } return list; }
    var ord = loadOrder();
    if (!ord.length || !list || !list.length) return list;
    var idx = {}, i;
    for (i = 0; i < ord.length; i++) idx[ord[i]] = i;
    var arr = [];
    for (i = 0; i < list.length; i++) {
      var it = list[i];
      if (!it) continue;
      var kk = key(it.url);
      arr.push({ it: it, o: (idx[kk] === undefined ? 1e9 : idx[kk]) });
    }
    arr.sort(function (a, b) { return a.o - b.o; });
    list.length = 0;
    for (var q = 0; q < arr.length; q++) list.push(arr[q].it);
    return list;
  }
  // v231: 站点点击「自己添加的表情」时会 GET /Chat/UpEmoji（8181 chunk 的 onEmoji），
  // 并把该项 splice 掉再 unshift 到 EmojiList 首位 —— 这就是"最近发送的表情被移到最前"，
  // 也是聊天面板顺序与排序面板顺序对不上的根因。
  // 处理：保留 UpEmoji 上报（不改站点服务端行为），但点击后立刻按用户排序还原 EmojiList。
  function hookEmojiComp() {
    var all = document.querySelectorAll('*');
    var hit = 0;
    for (var i = 0; i < all.length; i++) {
      var c = all[i].__ngContext__;
      if (!c || !c.length) continue;
      for (var j = 0; j < c.length; j++) {
        var v = c[j];
        if (!v || typeof v !== 'object') continue;
        if (v.__mlOnEmojiHooked) continue;
        if (typeof v.onEmoji !== 'function') continue;
        try {
          v.onEmoji = (function (orig, owner) {
            return function () {
              var r = orig.apply(owner, arguments);
              try {
                var L = listOf((owner && owner.cache) || cacheRef);
                if (L && L.length) applyOrder(L);
              } catch (e) { }
              return r;
            };
          })(v.onEmoji, v);
          v.__mlOnEmojiHooked = 1;
          hit++;
        } catch (e) { }
      }
    }
    if (hit) log('onEmoji hooked x' + hit);
    return hit;
  }
  function keepEmojiHook() {
    if (window.__mlEmojiHookTimer) return;
    var n = 0, misses = 0;
    window.__mlEmojiHookTimer = setInterval(function () {
      n++;
      var hit = 0;
      try { var c = findCache(); if (c) { hook(c); hit++; } } catch (e) { }
      try { hit += hookEmojiComp(); } catch (e) { }
      if (!hit && cacheRef && cacheRef.__mlPinHooked) hit = 1;
      misses = hit ? 0 : (misses + 1);
      // 命中即停；连续 8 次没找到（约 12s）也停，避免在长会话里空转拖慢主线程
      if (misses >= 12 || n >= 200) { clearInterval(window.__mlEmojiHookTimer); window.__mlEmojiHookTimer = 0; }
    }, 1500);
  }

  function hook(cache) {
    cacheRef = cache;
    if (!cache || cache.__mlPinHooked) return;
    if (isCacheNew(cache)) {
      try {
        var origL = cache.GetEmojiList;
        cache.GetEmojiList = function () {
          var self = this;
          var r = origL.apply(self, arguments);
          try {
            if (r && typeof r.subscribe === 'function') {
              var sub = r.subscribe;
              r.subscribe = function (a, b) {
                return sub.call(this, function (v) {
                  try { applyOrderNew(self); } catch (e) { }
                  if (a) a(v);
                }, function (e) { if (b) b(e); });
              };
            }
          } catch (e) { }
          return r;
        };
        cache.__mlPinHooked = 1;
        log('hooked new');
        try { applyOrderNew(cache); } catch (e) { }
        try { hookEmojiComp(); } catch (e) { }
      } catch (e) { log('hook new err ' + e.message); }
      return;
    }
    try {
      var orig = cache.GetEmojiInfo;
      cache.GetEmojiInfo = function () {
        var self = this;
        var r = orig.apply(self, arguments);
        try {
          if (r && typeof r.then === 'function') {
            return r.then(function (v) { try { applyOrder(self.EmojiList); } catch (e) { } return v; });
          }
        } catch (e) { }
        try { applyOrder(self.EmojiList); } catch (e) { }
        return r;
      };
      cache.__mlPinHooked = 1;
      log('hooked');
      try { applyOrder(cache.EmojiList); } catch (e) { }
      try { hookEmojiComp(); } catch (e) { }
    } catch (e) { log('hook err ' + e.message); }
  }
  function mkBtn(txt, bg, fg) {
    var b = document.createElement('div');
    b.textContent = txt;
    b.style.cssText = 'padding:6px 10px;border-radius:16px;background:' + bg + ';color:' + fg + ';font-size:13px;cursor:pointer;white-space:nowrap;';
    return b;
  }
  function tip(t, color) { if (tipEl) { tipEl.textContent = t; tipEl.style.color = color || '#ffd24d'; } }

  function paintAll() {
    if (!gridEl) return;
    for (var i = 0; i < gridEl.children.length; i++) {
      var cell = gridEl.children[i];
      var k = cell.getAttribute('data-pinkey');
      var idx = sel.indexOf(k);
      var badge = cell.__badge;
      if (!badge) continue;
      if (idx >= 0) {
        badge.style.display = 'block';
        if (uiMode === 'del') { badge.textContent = '\u2713'; badge.style.background = '#ff5252'; badge.style.color = '#fff'; cell.style.outline = '2px solid #ff5252'; }
        else { badge.textContent = String(idx + 1); badge.style.background = '#ffd24d'; badge.style.color = '#000'; cell.style.outline = '2px solid #ffd24d'; }
      } else {
        badge.style.display = 'none';
        cell.style.outline = 'none';
      }
    }
  }
  function syncOrderFromDom() {
    order = [];
    if (!gridEl) return;
    for (var i = 0; i < gridEl.children.length; i++) order.push(gridEl.children[i].getAttribute('data-pinkey'));
  }
  function rebuildGrid() {
    if (!gridEl) return;
    gridEl.innerHTML = '';
    for (var i = 0; i < order.length; i++) {
      var k = order[i], it = items[k];
      if (!it) continue;
      gridEl.appendChild(makeCell(k, it));
    }
    paintAll();
  }
  function makeCell(k, it) {
    var cell = document.createElement('div');
    cell.setAttribute('data-pinkey', k);
    cell.style.cssText = 'position:relative;padding-top:100%;border-radius:8px;overflow:hidden;background:#222;touch-action:pan-y;';
    var isVid = /\.(mp4|mov|m4v|webm)([?\u2235]|$)/i.test(it.url || '');
    var cover = coverUrl(it.url);
    var ph = null;
    if (isVid) {
      ph = document.createElement('div');
      ph.textContent = '\u25b6';
      ph.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;display:flex;align-items:center;justify-content:center;color:#9ad0ff;font-size:22px;background:#1b1f26;pointer-events:none;';
      cell.appendChild(ph);
    }
    var src = cover || (isVid ? '' : cdnify(it.url));
    if (src) {
      var im = document.createElement('img');
      im.src = src;
      im.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;object-fit:contain;background:transparent;pointer-events:none;';
      im.onerror = function () { try { im.style.display = 'none'; } catch (e) { } if (ph) ph.style.display = 'flex'; };
      im.onload = function () { if (ph) ph.style.display = 'none'; };
      cell.appendChild(im);
      if (ph && im.complete && im.naturalWidth > 0) ph.style.display = 'none';
    }
    var badge = document.createElement('div');
    badge.style.cssText = 'position:absolute;right:2px;top:2px;min-width:18px;height:18px;line-height:18px;text-align:center;border-radius:9px;background:#ffd24d;color:#000;font-size:12px;font-weight:bold;display:none;';
    cell.appendChild(badge);
    cell.__badge = badge;
    bindTouch(cell, k);
    return cell;
  }
  function toggle(k) {
    var idx = sel.indexOf(k);
    if (idx >= 0) sel.splice(idx, 1); else sel.push(k);
    paintAll();
    if (uiMode === 'del') tip('已选 ' + sel.length + ' 个，点“删除所选”');
  }
  function bindTouch(cell, k) {
    var lp = null, sx = 0, sy = 0, floating = null, cancelled = false;
    function clearLp() { if (lp) { clearTimeout(lp); lp = null; } }
    function onStart(ev) {
      if (ev.touches.length !== 1) return;
      cancelled = false;
      sx = ev.touches[0].clientX; sy = ev.touches[0].clientY;
      clearLp();
      if (uiMode === 'del') return;   // 删除模式不启动长按拖动
      lp = setTimeout(function () {
        lp = null;
        if (cancelled) return;
        if (gridEl && gridEl.__mlScrolling) return;
        startDrag();
      }, 380);
    }
    function startDrag() {
      var r = cell.getBoundingClientRect();
      floating = cell.cloneNode(true);
      floating.style.cssText += ';position:fixed;z-index:2147483002;pointer-events:none;opacity:.95;box-shadow:0 6px 18px rgba(0,0,0,.6);';
      floating.style.left = r.left + 'px';
      floating.style.top = r.top + 'px';
      floating.style.width = r.width + 'px';
      floating.style.height = r.height + 'px';
      floating.style.paddingTop = '0';
      floating.__w = r.width; floating.__h = r.height;
      document.body.appendChild(floating);
      cell.style.opacity = '.3';
      tip('拖到目标位置松手');
      try { if (navigator.vibrate) navigator.vibrate(12); } catch (e) { }
    }
    function onMove(ev) {
      var t = ev.touches[0];
      if (!floating) {
        if (Math.abs(t.clientX - sx) > 8 || Math.abs(t.clientY - sy) > 8) { cancelled = true; clearLp(); }
        return;
      }
      ev.preventDefault();
      floating.style.left = (t.clientX - floating.__w / 2) + 'px';
      floating.style.top = (t.clientY - floating.__h / 2) + 'px';
      var el = document.elementFromPoint(t.clientX, t.clientY);
      var tgt = el && el.closest ? el.closest('[data-pinkey]') : null;
      if (tgt && tgt !== cell && gridEl.contains(tgt)) {
        var r1 = cell.getBoundingClientRect(), r2 = tgt.getBoundingClientRect();
        var beforeHalf = t.clientX < (r1.left + r1.width / 2) || t.clientY < (r1.top + r1.height / 2);
        if (beforeHalf) tgt.parentNode.insertBefore(cell, tgt);
        else tgt.parentNode.insertBefore(cell, tgt.nextSibling);
        syncOrderFromDom();
      }
    }
    function endDrag() {
      clearLp();
      if (floating) {
        try { floating.remove(); } catch (e) { }
        floating = null;
        cell.style.opacity = '';
        syncOrderFromDom();
        var rd = saveOrder(order);
        if (rd.ok) { tip('顺序已自动保存 ✓', '#3ad07a'); toast('顺序已自动保存', '#3ad07a'); }
        else { tip('自动保存失败：' + rd.err, '#ff6b6b'); toast('自动保存失败：' + rd.err, '#ff6b6b'); }
        updateStatus();
      }
    }
    cell.addEventListener('touchstart', onStart, { passive: true });
    cell.addEventListener('touchmove', onMove, { passive: false });
    cell.addEventListener('touchend', function () {
      var wasDrag = !!floating;
      endDrag();
      if (!wasDrag && !cancelled) toggle(k);
    });
    cell.addEventListener('touchcancel', function () { endDrag(); });
  }

  function buildBar() {
    if (!barEl) return;
    barEl.innerHTML = '';
    tipEl = document.createElement('div');
    tipEl.textContent = (uiMode === 'del') ? '\u52fe\u9009\u540e\u70b9\u5220\u9664' : '';
    tipEl.style.cssText = 'flex:1;min-width:0;color:#ffd24d;font-size:12px;white-space:nowrap;' + (uiMode === 'del' ? 'font-size:11px;' : 'display:none;');
    barEl.appendChild(tipEl);
    if (uiMode === 'del') {
      var delB = mkBtn('删除所选', '#ff5252', '#fff');
      var allB = mkBtn('全选', '#333', '#ddd');
      var nonB = mkBtn('清空', '#333', '#ddd');
      var backB = mkBtn('返回排序', '#333', '#ddd');
      delB.onclick = function () { onDelete(); };
      allB.onclick = function () { sel = order.slice(); paintAll(); tip('已全选 ' + sel.length + ' 个'); };
      nonB.onclick = function () { sel = []; paintAll(); tip('已清空选择'); };
      backB.onclick = function () { switchMode('order'); };
      barEl.appendChild(delB); barEl.appendChild(allB); barEl.appendChild(nonB); barEl.appendChild(backB);
    } else {
      var okPin = mkBtn('置顶所选', '#ffd24d', '#000');
      var okSave = mkBtn('保存顺序', '#3ad07a', '#000');
      var rst = mkBtn('重置', '#333', '#ddd');
      var delModeB = mkBtn('批量删除', '#ff5252', '#fff');
      okPin.onclick = onPin;
      okSave.onclick = onSave;
      rst.onclick = onReset;
      delModeB.onclick = function () { switchMode('del'); };
      barEl.appendChild(okPin); barEl.appendChild(okSave); barEl.appendChild(rst); barEl.appendChild(delModeB);
    }
    var x = mkBtn('关闭', '#333', '#ddd');
    x.onclick = close;
    barEl.appendChild(x);
    statusEl = document.createElement('div');
    statusEl.style.cssText = 'flex:0 0 auto;color:#6f7681;font-size:11px;white-space:nowrap;padding-left:2px;';
    barEl.appendChild(statusEl);
    updateStatus();
  }
  function switchMode(m) {
    uiMode = m; sel = []; confirmArmed = 0;
    buildBar();
    paintAll();
    tip(m === 'del' ? '\u52fe\u9009\u540e\u70b9\u5220\u9664' : '');
  }
  function onPin() {
    if (!sel.length) { tip('先单击选中要置顶的表情'); return; }
    var picked = sel.slice();
    var rest = order.filter(function (k) { return picked.indexOf(k) < 0; });
    order = picked.concat(rest);
    sel = [];
    rebuildGrid();
    var rp = saveOrder(order);
    reportSave(rp, '已置顶 ' + picked.length + ' 个');
  }
  function onSave() {
    syncOrderFromDom();
    var rs = saveOrder(order);
    reportSave(rs, '保存顺序');
  }
  function onReset() {
    var rr = saveOrder([]);
    reportSave(rr, '已重置为默认顺序');
  }
  function onDelete() {
    if (running) { tip('正在删除，请稍候…'); return; }
    if (!sel.length) { tip('先勾选要删除的表情', '#ff8888'); return; }
    if (!confirmArmed) {
      confirmArmed = Date.now();
      tip('再点一次「删除所选」确认删除 ' + sel.length + ' 个（不可恢复）', '#ff5252');
      return;
    }
    if (Date.now() - confirmArmed > 6000) { confirmArmed = 0; tip('确认超时，请重新点击删除', '#ff8888'); return; }
    confirmArmed = 0;
    runDelete(sel.slice());
  }
  // v232：官方表情管理页 saveChanges = POST /User/SetEmojiManage，一次提交所有 id
  function runDeleteNew(keys, http) {
    var ids = [], k, keep = [];
    for (var x = 0; x < keys.length; x++) {
      k = keys[x];
      var it = items[k];
      var id = it ? (Number(it.id) || Number(it.add) || 0) : 0;
      if (id > 0) ids.push(id); else keep.push(k);
    }
    if (!ids.length) { tip('这些项没有服务端 id，无法删除', '#ff8888'); return; }
    running = true;
    tip('删除 ' + ids.length + ' 项 …', '#ffd24d');
    var body = { categories: { delete: [], update: [] }, emojis: { delete: ids, update: [] } };
    var settled = false;
    var timer = setTimeout(function () { after(false, 0); }, 15000);
    function after(okFlag, st) {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      running = false;
      if (okFlag) {
        var i, oi, si;
        for (i = 0; i < keys.length; i++) {
          k = keys[i];
          if (keep.indexOf(k) >= 0) continue;
          try {
            delete items[k];
            oi = order.indexOf(k); if (oi >= 0) order.splice(oi, 1);
            si = sel.indexOf(k); if (si >= 0) sel.splice(si, 1);
            var cell = gridEl && gridEl.querySelector('[data-pinkey="' + k + '"]');
            if (cell && cell.parentNode) cell.parentNode.removeChild(cell);
          } catch (e) { }
        }
        try { saveOrder(order); } catch (e) { }
        paintAll();
        pull(cacheRef).then(function () { try { applyOrderNew(cacheRef); } catch (e) { } }, function () { });
        tip('删除完成：成功 ' + ids.length + ' 个' + (keep.length ? '，跳过 ' + keep.length + ' 个（无 id）' : ''), '#3ad07a');
        log('bulk delete(setemoji) ok=' + ids.length + ' skip=' + keep.length);
      } else {
        tip('删除失败（服务端 state=' + st + '）' + (keep.length ? '，另有 ' + keep.length + ' 个无 id 未提交' : ''), '#ff8888');
        log('bulk delete(setemoji) fail state=' + st);
      }
    }
    try {
      var r = http.post('/User/SetEmojiManage', body);
      if (r && typeof r.subscribe === 'function') {
        r.subscribe(function (res) {
          var st = 0;
          try {
            st = (res && res.state) || 0;
            if (!st) st = http.token(res).state;
          } catch (e) { }
          after(st > 0, st);
        }, function () { after(false, -1); });
      } else after(false, -1);
    } catch (e) { after(false, -1); }
  }

  function runDelete(keys) {
    var http = findHttp();
    if (!http) { tip('找不到请求服务，无法删除', '#ff8888'); return; }
    if (isCacheNew(cacheRef)) { runDeleteNew(keys, http); return; }
    var total = keys.length, done = 0, ok = 0, failed = [];
    running = true;
    var i = 0;
    function finish() {
      running = false;
      tip('删除完成：成功 ' + ok + ' 个，失败 ' + failed.length + ' 个', failed.length ? '#ff8888' : '#3ad07a');
      log('bulk delete done total=' + total + ' ok=' + ok + ' fail=' + failed.length);
      try { if (cacheRef && cacheRef.GetEmojiInfo) cacheRef.GetEmojiInfo(0); } catch (e) { }
    }
    function step() {
      if (i >= keys.length) { finish(); return; }
      var k = keys[i++];
      var it = items[k];
      var add = it ? Number(it.add) || 0 : 0;
      if (!add) {
        done++; failed.push(k);
        tip('删除 ' + done + '/' + total + '：该项无 add，跳过', '#ff8888');
        setTimeout(step, 220);
        return;
      }
      tip('删除 ' + done + '/' + total + ' …', '#ffd24d');
      var settled = false;
      function after(okFlag) {
        if (settled) return;
        settled = true;
        done++;
        if (okFlag) {
          ok++;
          try {
            delete items[k];
            var oi = order.indexOf(k); if (oi >= 0) order.splice(oi, 1);
            var si = sel.indexOf(k); if (si >= 0) sel.splice(si, 1);
            var lst = cacheRef && cacheRef.EmojiList;
            if (lst) for (var q = lst.length - 1; q >= 0; q--) { if (key(lst[q] && lst[q].url) === k) lst.splice(q, 1); }
            var cell = gridEl && gridEl.querySelector('[data-pinkey="' + k + '"]');
            if (cell && cell.parentNode) cell.parentNode.removeChild(cell);
            paintAll();
          } catch (e) { }
        } else {
          failed.push(k);
        }
        tip('删除 ' + done + '/' + total + '（成功 ' + ok + '）', okFlag ? '#ffd24d' : '#ff8888');
        setTimeout(step, 420);
      }
      var timer = setTimeout(function () { after(false); }, 12000);
      try {
        var r = http.get('/Chat/GetEmoji', { id: add });
        if (r && typeof r.subscribe === 'function') {
          r.subscribe(function (res) {
            clearTimeout(timer);
            var st = 0;
            try {
              st = (res && res.state) || 0;
              if (!st) st = http.token(res).state;
            } catch (e) { }
            after(st > 0);
          }, function () { clearTimeout(timer); after(false); });
        } else {
          clearTimeout(timer);
          after(false);
        }
      } catch (e) {
        clearTimeout(timer);
        after(false);
      }
    }
    step();
  }

  function openUI(cache) {
    var list = listOf(cache) || [];
    if (!list.length) { alert('表情库为空（先在聊天页打开一次表情面板）'); return; }
    close();
    uiMode = 'order'; confirmArmed = 0; running = false;
    items = {}; order = [];
    for (var i = 0; i < list.length; i++) {
      var it = list[i];
      if (!it || !it.url) continue;
      var k = key(it.url);
      if (!k || items[k]) continue;
      items[k] = it;
      order.push(k);
    }
    var saved = loadOrder();
    if (saved.length) {
      var pruned = saved.filter(function (k) { return !!items[k]; });
      if (pruned.length !== saved.length) { saved = pruned; saveOrder(pruned); log('prune ghost'); }
      var ranked = [], rank = {}, q;
      for (q = 0; q < saved.length; q++) rank[saved[q]] = q;
      var rest = [];
      for (q = 0; q < order.length; q++) { if (rank[order[q]] === undefined) rest.push(order[q]); }
      var head = saved.filter(function (k) { return !!items[k]; });
      order = head.concat(rest.filter(function (k) { return head.indexOf(k) < 0; }));
    }
    sel = [];

    try {
      var stale = document.getElementById('__mlPinUI');
      if (stale && stale.parentNode) stale.parentNode.removeChild(stale);
    } catch (e) { }

    ui = document.createElement('div');
    ui.id = '__mlPinUI';
    ui.style.cssText = 'position:fixed;left:0;top:0;right:0;bottom:0;z-index:2147483000;background:#0b0b0d;display:flex;flex-direction:column;';
    barEl = document.createElement('div');
    barEl.style.cssText = 'display:flex;align-items:center;gap:6px;padding:10px;overflow:auto;';
    gridEl = document.createElement('div');
    gridEl.style.cssText = 'flex:1;overflow:auto;-webkit-overflow-scrolling:touch;display:grid;grid-template-columns:repeat(5,1fr);gap:8px;padding:10px;align-content:start;';
    ui.appendChild(barEl); ui.appendChild(gridEl);
    gridEl.addEventListener('scroll', function () {
      gridEl.__mlScrolling = 1;
      clearTimeout(gridEl.__mlScTimer);
      gridEl.__mlScTimer = setTimeout(function () { gridEl.__mlScrolling = 0; }, 220);
    }, { passive: true });
    document.body.appendChild(ui);
    buildBar();
    rebuildGrid();
  }
  function close() { try { if (ui) ui.remove(); } catch (e) { } ui = null; gridEl = null; tipEl = null; barEl = null; }

  // 在长按表情弹层(预览/发送/删除)内追加「排序」入口
  function injectMenu() {
    var ul = document.querySelector('app-chatemoji ul');
    if (!ul) return false;
    if (ul.__mlPinMenu) return true;
    var lis = ul.querySelectorAll('li');
    if (!lis.length) return false;
    ul.__mlPinMenu = 1;
    var li = document.createElement('li');
    li.textContent = '\u6392\u5e8f';
    li.setAttribute('data-mlpin-menu', '1');
    try { if (lis[0].className) li.className = lis[0].className; } catch (e) { }
    li.addEventListener('click', function (ev) {
      try { ev.stopPropagation(); } catch (e) { }
      try { ev.preventDefault(); } catch (e) { }
      try {
        var p = document.querySelector('ion-popover');
        if (p && p.dismiss) p.dismiss();
      } catch (e) { }
      setTimeout(function () {
        try { window.__mlPinUI.open(); } catch (e) { log('pin open err ' + e.message); }
      }, 160);
    });
    ul.insertBefore(li, lis[0]);
    log('menu injected');
    return true;
  }
  function menuRetry(n) {
    if (injectMenu()) return;
    if (n <= 0) return;
    setTimeout(function () { menuRetry(n - 1); }, 90);
  }
  if (!window.__mlCeMenuInstalled) {
    window.__mlCeMenuInstalled = 1;
    var __lastChk = 0;
    try {
      var __mo = new MutationObserver(function () {
        var now = Date.now();
        if (now - __lastChk < 60) return;
        __lastChk = now;
        menuRetry(6);
      });
      __mo.observe(document.body, { childList: true, subtree: true });
      window.__mlCeMenuObserver = __mo;
    } catch (e) { log('menu mo err ' + e.message); }
    document.addEventListener('touchstart', function () {
      setTimeout(function () { menuRetry(8); }, 320);
      setTimeout(function () { menuRetry(6); }, 620);
      setTimeout(function () { menuRetry(4); }, 950);
    }, true);
    document.addEventListener('pointerdown', function () {
      setTimeout(function () { menuRetry(8); }, 320);
      setTimeout(function () { menuRetry(6); }, 620);
    }, true);
    setTimeout(function () { menuRetry(3); }, 300);
  }

  window.__mlPinUI = {
    open: function () {
      var cache = findCache();
      if (!cache) { alert('请在聊天页使用（需要表情面板数据）'); return; }
      hook(cache);
      var done = function () { try { applyOrder(listOf(cache)); } catch (e) { } openUI(cache); };
      pull(cache).then(done, done);
    },
    mode: function (m) { if (ui) switchMode(m); return uiMode; },
    count: function () { return { items: Object.keys(items).length, sel: sel.length, running: running }; },
    order: loadOrder,
    setOrder: function (a) { saveOrder(a || []); },
    clear: function () { saveOrder([]); },
    reorderAll: function () { var c = findCache(); if (c) { hook(c); applyOrder(c.EmojiList); } },
    hookEmoji: hookEmojiComp,
    probeOrder: function () {
      var c = findCache(); if (!c || !listOf(c).length) return { ok: 0 };
      var ord = loadOrder(), idx = {}, i;
      for (i = 0; i < ord.length; i++) idx[ord[i]] = i;
      var L = listOf(c), prev = -1, bad = 0, un = 0;
      for (i = 0; i < L.length; i++) {
        var kk = key(L[i] && L[i].url), o = idx[kk];
        if (o === undefined) { un++; continue; }
        if (o < prev) bad++;
        prev = o;
      }
      return { ok: 1, len: L.length, ordLen: ord.length, bad: bad, uncovered: un, head: key(L[0] && L[0].url).slice(0, 8) };
    }
  };
  try { keepEmojiHook(); } catch (e) { }
  log('installed');
})();
;/* ---- 4. 表情库采集 / 上传 ---- */;/* ---- 5. 随机聊天离开倒计时解锁 ---- */(function(){
if(window.__mlLeaveUnlock)return;window.__mlLeaveUnlock=1;
function mlLog(m){try{console.log('MLCOOL:leave '+m);}catch(e){}}
function mlHideCountdown(host){
  try{
    var sp=host.querySelectorAll('.usercz ion-button span');
    for(var i=0;i<sp.length;i++){
      var tx=(sp[i].textContent||'').trim();
      if(/^\(\d+\)$/.test(tx)){sp[i].style.display='none';}
    }
  }catch(e){}
}
function mlUnlockDom(el){
  try{
    var host=null;
    if(el&&el.closest){host=el.closest('userlist');}
    if(!host&&el&&el.tagName&&el.tagName.toLowerCase()==='userlist'){host=el;}
    if(!host)return;
    var btns=host.querySelectorAll('.usercz ion-button');
    for(var i=0;i<btns.length;i++){
      var b=btns[i];
      if(b.hasAttribute&&b.hasAttribute('disabled')){
        b.removeAttribute('disabled');
        try{b.disabled=false;}catch(e){}
        try{b.classList.remove('button-disabled');}catch(e){}
        try{b.setAttribute('aria-disabled','false');}catch(e){}
      }
    }
    mlHideCountdown(host);
  }catch(e){}
}
function mlScan(){
  if(location.pathname.indexOf('/chat/')!==0)return;
  var els=document.querySelectorAll('*');
  for(var i=0;i<els.length;i++){
    var el=els[i];
    var ctx=el.__ngContext__;
    if(!Array.isArray(ctx))continue;
    for(var k=0;k<ctx.length;k++){
      var v=ctx[k];
      if(!v||typeof v!=='object')continue;
      try{
        if(v.chattype===1&&typeof v.onLeave==='function'&&typeof v.exitpair==='function'
           &&typeof v.checktime==='function'&&typeof v.timenum==='number'){
          if(v.timenum>0){
            v.timenum=0;
            if(!v.__mlLeaveLogged){v.__mlLeaveLogged=1;mlLog('timenum->0');}
          }
          mlUnlockDom(el);
        }
      }catch(e){}
    }
  }
}
setTimeout(mlScan,300);
setInterval(mlScan,500);
window.__mlLeaveScan=mlScan;
})();
;/* ---- 6. 表情工具条 ---- *//* 网页端专用：表情工具条（排序 / 上传）
   原 App 里这些入口由 Java 侧长按或顶部栏原生按钮提供，网页端没有。
   为避免常驻按钮挡住聊天内容，这里收成一个 ⋯ 主图标：
   点一下，两项沿弧线围绕主图标展开（像卫星绕中心），点任一项或点空白处收起。
   v2.1.7：见习已改为固定放行（等价 App v233），故移除「见习」子项。
   v2.1.30：新增「账号」子项（账号备份 / 切换），不再单独挂悬浮钮。 */
(function () {
  if (window.__mlWebTools) return;
  window.__mlWebTools = 1;

  var box = null, group = null, main = null, isOpen = false;

  /* 环绕参数：半径与各按钮的展开角度（0°=正左，90°=正上） */
  var R = 96;
  var ANG = { '__mlToolSort': 18, '__mlToolUp': 54, '__mlToolAcct': 90 };

  function tip(t) { if (window.__mlToast) window.__mlToast(t); }

  function mk(id, text, title, cb, longCb) {
    var b = document.createElement('div');
    b.id = id;
    b.textContent = text;
    b.title = title;
    b.style.cssText = 'position:absolute;left:50%;top:50%;' +
      'height:30px;padding:0 13px;border-radius:15px;display:flex;align-items:center;' +
      'justify-content:center;background:rgba(24,24,28,.93);color:#ffd24d;font-size:12.5px;' +
      'font-weight:600;letter-spacing:.5px;white-space:nowrap;line-height:1;flex:none;' +
      'font-family:system-ui,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif;' +
      'border:1px solid rgba(255,255,255,.16);' +
      'box-shadow:0 3px 10px rgba(0,0,0,.42);cursor:pointer;' +
      'opacity:0;pointer-events:none;transform:translate(-50%,-50%) scale(.25);' +
      'transition:transform .26s cubic-bezier(.2,.9,.3,1.15),opacity .16s ease,color .15s ease;' +
      '-webkit-user-select:none;user-select:none;will-change:transform,opacity;';
    /* 长按支持：500ms 触发 longCb，并吞掉随后的 click */
    var longFired = false, timer = null;
    function clearT() { if (timer) { clearTimeout(timer); timer = null; } }
    b.onclick = function (e) {
      e.preventDefault(); e.stopPropagation();
      if (longFired) { longFired = false; return; }
      try { cb(); } catch (err) { tip('打开失败: ' + (err && err.message)); }
    };
    if (longCb) {
      var st = function () {
        clearT(); longFired = false;
        timer = setTimeout(function () { timer = null; longFired = true; try { longCb(); } catch (err) {} }, 500);
      };
      var en = function () { clearT(); };
      b.addEventListener('touchstart', st, { passive: true });
      b.addEventListener('touchmove', en, { passive: true });
      b.addEventListener('touchend', en);
      b.addEventListener('touchcancel', en);
      b.addEventListener('mousedown', st);
      b.addEventListener('mouseup', en);
      b.addEventListener('mouseleave', en);
    }
    return b;
  }

  function posFor(el, open) {
    var deg = ANG[el.id] != null ? ANG[el.id] : 50;
    var rad = deg * Math.PI / 180;
    var x = -R * Math.cos(rad), y = -R * Math.sin(rad);
    if (!open) { x = 0; y = 0; }
    el.style.transform = 'translate(-50%,-50%) translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) ' +
      (open ? 'scale(1)' : 'scale(.25)');
    el.style.opacity = open ? '1' : '0';
    el.style.pointerEvents = open ? 'auto' : 'none';
  }

  function apply(v) {
    isOpen = !!v;
    if (!group || !main) return;
    var kids = group.children;
    for (var i = 0; i < kids.length; i++) {
      kids[i].style.transitionDelay = isOpen ? (i * 45) + 'ms' : '0ms';
      posFor(kids[i], isOpen);
    }
    main.textContent = isOpen ? '×' : '⋯';
    main.style.fontSize = isOpen ? '22px' : '20px';
    main.style.background = isOpen ? 'rgba(58,45,18,.97)' : 'rgba(38,33,22,.96)';
  }

  /* 位置记忆：拖动后存 localStorage，下次回来仍在原处 */
  var POS_KEY = '__mlToolPos';
  function clampPos(l, t) {
    var w = 44, vw = window.innerWidth || 360, vh = window.innerHeight || 640;
    l = Math.min(Math.max(4, l), Math.max(4, vw - w - 4));
    t = Math.min(Math.max(4, t), Math.max(4, vh - w - 4));
    return { l: Math.round(l), t: Math.round(t) };
  }
  function applyPos(p) {
    if (!box) return;
    box.style.left = p.l + 'px';
    box.style.top = p.t + 'px';
    box.style.right = 'auto';
    box.style.bottom = 'auto';
  }
  function readPos() {
    var d = null;
    try { d = JSON.parse(localStorage.getItem(POS_KEY) || 'null'); } catch (e) { d = null; }
    if (d && typeof d.l === 'number' && typeof d.t === 'number') return clampPos(d.l, d.t);
    var vw = window.innerWidth || 360, vh = window.innerHeight || 640;
    return clampPos(vw - 54, vh - 244);
  }
  function savePos(p) {
    try { localStorage.setItem(POS_KEY, JSON.stringify(p)); } catch (e) {}
  }

  /* 拖动：主按钮上按住移动；位移超过 6px 视为拖动，吞掉随后的点击 */
  var dragging = false, dragMoved = false, dragStart = null, dragEndAt = 0;
  function dPoint(e) {
    if (e.touches && e.touches[0]) return e.touches[0];
    if (e.changedTouches && e.changedTouches[0]) return e.changedTouches[0];
    return e;
  }
  function onDown(e) {
    if (e.button != null && e.button !== 0) return;
    var p = dPoint(e);
    var r = box.getBoundingClientRect();
    dragging = true; dragMoved = false;
    dragStart = { x: p.clientX, y: p.clientY, l: r.left, t: r.top };
    if (isOpen) apply(false);
    box.style.transition = 'none';
  }
  function onMove(e) {
    if (!dragging || !dragStart) return;
    var p = dPoint(e);
    var dx = p.clientX - dragStart.x, dy = p.clientY - dragStart.y;
    if (!dragMoved && Math.abs(dx) + Math.abs(dy) < 6) return;
    dragMoved = true;
    /* 触屏必须掐掉默认滚动，否则手指一动页面就跟着滚、按钮被拽回原位 */
    try { e.preventDefault(); } catch (err) {}
    applyPos(clampPos(dragStart.l + dx, dragStart.t + dy));
  }
  function onUp() {
    if (!dragging) return;
    dragging = false;
    box.style.transition = '';
    if (dragMoved) {
      var r = box.getBoundingClientRect();
      var p = clampPos(r.left, r.top);
      applyPos(p); savePos(p);
      dragEndAt = Date.now();
      tip('工具条位置已保存');
    }
    dragStart = null;
    setTimeout(function () { dragMoved = false; }, 700);
  }

  function build() {
    if (box && box.isConnected) return;
    box = document.createElement('div');
    box.id = '__mlWebTools';
    box.style.cssText = 'position:fixed;left:0;top:0;width:44px;height:44px;' +
      'z-index:2147481900;transition:left .18s ease,top .18s ease;' +
      'touch-action:none;-webkit-touch-callout:none;-webkit-user-drag:none;';

    group = document.createElement('div');
    group.id = '__mlToolGroup';
    group.style.cssText = 'position:absolute;left:0;top:0;width:44px;height:44px;';

    group.appendChild(mk('__mlToolSort', '排序', '表情排序 / 批量删除', function () {
      if (window.__mlPinUI && window.__mlPinUI.open) window.__mlPinUI.open();
      else tip('排序面板未就绪，请稍后再试');
    }));

    group.appendChild(mk('__mlToolUp', '上传', '上传表情：点=相册网格，长按=完整文件浏览（含相册/下载/SD卡来源）', function () {
      if (window.__mlEmojiCollect && window.__mlEmojiCollect.pick) window.__mlEmojiCollect.pick();
      else tip('表情库未就绪，请稍后再试');
    }, function () {
      if (window.__mlEmojiCollect && window.__mlEmojiCollect.pick) {
        window.__mlEmojiCollect.pick(0);
        tip('已切到完整文件浏览：左侧可选相册 / 下载 / 存储卡');
      } else tip('表情库未就绪，请稍后再试');
    }));

    group.appendChild(mk('__mlToolAcct', '账号', '账号备份 / 切换（本地凭证快照）', function () {
      if (window.__mlAcctUI && window.__mlAcctUI.open) window.__mlAcctUI.open();
      else tip('账号模块未就绪，请稍后再试');
    }));

    main = document.createElement('div');
    main.id = '__mlToolMain';
    main.textContent = '⋯';
    main.title = '更多工具（可长按拖动）：排序 / 上传表情';
    main.style.cssText = 'position:absolute;left:0;top:0;width:44px;height:44px;border-radius:50%;' +
      'display:flex;align-items:center;justify-content:center;background:rgba(38,33,22,.96);' +
      'color:#ffd24d;font-size:20px;font-weight:700;line-height:1;' +
      'border:1px solid rgba(255,210,77,.42);box-shadow:0 4px 14px rgba(0,0,0,.5);' +
      'cursor:grab;-webkit-user-select:none;user-select:none;touch-action:none;' +
      'transition:background .15s ease,transform .15s ease;';
    main.onclick = function (e) {
      e.preventDefault(); e.stopPropagation();
      /* 刚才是拖动（含手指拖完 300ms 后才补发的 click），不算点击 */
      if (dragMoved || (Date.now() - dragEndAt) < 700) return;
      apply(!isOpen);
    };

    /* 拖动：鼠标走 document，触摸走 window 捕获阶段。
       站点的 ion-content 等容器会在冒泡链上吞掉 touchmove，
       挂 window + capture 才能保证手指拖动始终被我们收到。 */
    main.addEventListener('mousedown', onDown);
    main.addEventListener('touchstart', onDown, { passive: false });
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
    window.addEventListener('touchmove', onMove, { passive: false, capture: true });
    window.addEventListener('touchend', onUp, { capture: true });
    window.addEventListener('touchcancel', onUp, { capture: true });
    window.addEventListener('resize', function () {
      if (!box) return;
      var r = box.getBoundingClientRect();
      applyPos(clampPos(r.left, r.top));
    });

    /* 点某项后收起（capture 阶段统一处理，子按钮自身的 onclick 仍会先执行） */
    group.addEventListener('click', function () {
      setTimeout(function () { apply(false); }, 220);
    }, true);

    box.appendChild(group);
    box.appendChild(main);
    document.body.appendChild(box);
    applyPos(readPos());
    apply(false);
  }

  /* 点空白一下收起 */
  document.addEventListener('click', function (e) {
    if (!isOpen || !box || !box.isConnected) return;
    if (box.contains(e.target)) return;
    apply(false);
  }, true);

  function tick() {
    /* v2.1.24 用户要求：只在会话列表页显示，进聊天页隐藏；位置可拖动并记忆 */
    var show = /^\/(home|msgbox)\b/i.test(location.pathname);
    if (show) build();
    else if (box) { try { box.remove(); } catch (e) {} box = null; group = null; main = null; isOpen = false; }
  }

  var last = location.pathname;
  setInterval(function () {
    if (location.pathname !== last) { last = location.pathname; }
    tick();
  }, 500);
  tick();
})();
;/* ---- 6.5 全屏残留层自愈（pswp / ion-backdrop） ---- *//* ================= 全屏残留层自愈（v2.1.44） =================
   现场：陌路站「发送视频失败」之后整页点不动，刷新依旧 —— 站点抛了
        ion-loading（转圈）却没 dismiss，留下的 ion-backdrop / loading 遮罩
        盖满全屏、pointer-events:auto，把返回键、tab、输入框全部吃掉。
   实测：健康页面只有 ion-app / split-pane 两个 z:0 的正常布局层；
        .pswp 常态是 display:none，只有真打开大图时才铺满。
   对策：只处理「铺满视口 + 高 z-index + pointer-events:auto + 内部没有任何
        可看/可点内容」的层，且要求连续阻塞满 6 秒（正常上传的进度遮罩不会被误放）。
        命中后只把该层 pointer-events 置 none（不删节点），其它层不动；
        它一旦重新长出可用内容（大图加载完/按钮出现）就自动还给站点。 */
(function () {
  if (window.__mlHeal) return;
  window.__mlHeal = 1;

  var LOG = [];
  function note(s) {
    try {
      LOG.push([Date.now(), s]);
      if (LOG.length > 50) LOG.shift();
      console.log('[ml-heal] ' + s);
      try { localStorage.setItem('ml_heal_last', JSON.stringify(LOG.slice(-6))); } catch (e) {}
    } catch (e) {}
  }

  function box(el) {
    try { return el.getBoundingClientRect(); } catch (e) { return null; }
  }

  function fullScreen(el) {
    var r = box(el);
    if (!r) return false;
    if (r.width < Math.max(160, innerWidth * 0.9)) return false;
    if (r.height < Math.max(160, innerHeight * 0.8)) return false;
    return true;
  }

  function visBox(el, min) {
    try {
      var r = el.getBoundingClientRect();
      if (r.width < min || r.height < min) return false;
      var st = getComputedStyle(el);
      if (st.display === 'none' || st.visibility === 'hidden') return false;
      if (parseFloat(st.opacity || '1') < 0.15) return false;
      return true;
    } catch (e) { return false; }
  }

  /* 这一层里有「用户真能用」的东西吗：看得见的大图 / 能点的控件 */
  function usable(el) {
    var imgs = el.querySelectorAll('img, canvas, video');
    for (var i = 0; i < imgs.length; i++) {
      var im = imgs[i];
      if (im.tagName === 'IMG' && im.naturalWidth === 0) continue;
      if (visBox(im, 60)) return true;
    }
    var c = el.querySelectorAll('button, a, input, textarea, select, [role="button"], [contenteditable="true"]');
    for (var j = 0; j < c.length; j++) if (visBox(c[j], 20)) return true;
    return false;
  }

  function zOf(el) {
    var n = parseInt(getComputedStyle(el).zIndex || '0', 10);
    return isNaN(n) ? 0 : n;
  }

  function collect() {
    var res = [];
    var all = document.querySelectorAll('body > *, ion-app > *, .pswp, ion-backdrop, [class*="mask"], [class*="overlay"], [class*="Mask"], [class*="Overlay"], [class*="modal"], [class*="Modal"], [class*="loading"], [class*="sheet"]');
    for (var i = 0; i < all.length; i++) {
      var el = all[i];
      var st;
      try { st = getComputedStyle(el); } catch (e) { continue; }
      if (st.position !== 'fixed' && st.position !== 'absolute') continue;
      if (st.display === 'none' || st.visibility === 'hidden') continue;
      if (st.pointerEvents === 'none') continue;
      // 注意：不能因为 opacity≈0 就跳过 —— 站点 ION-LOADING 的 wrapper 常态就是
      // opacity:0、铺满全屏，一旦 pointer-events 回落成 auto 就是“看不见但点不动”
      if (zOf(el) < 1000) continue;            // ion-app / split-pane 这类 z:0 布局层不碰
      if (!fullScreen(el)) continue;
      res.push(el);
    }
    return res;
  }

  /* 卡死门槛：同一层连续堵满 6 秒才判“卡死”，
     正常的上传/发送进度遮罩不会被过早放行 */
  var GRACE = 6000;
  var seen = new Map();
  function elapsed(el) {
    var t0 = seen.get(el);
    if (t0 == null) { seen.set(el, Date.now()); return 0; }
    return Date.now() - t0;
  }
  function forget(el) { seen.delete(el); }

  function topMost() {
    try { return document.elementFromPoint(Math.round(innerWidth / 2), Math.round(innerHeight / 2)); }
    catch (e) { return null; }
  }

  function blocks(el, top) {
    return !!(top && (el === top || el.contains(top)));
  }

  function disarm(el, why) {
    try {
      if (el.getAttribute('data-ml-heal')) return;
      el.style.setProperty('pointer-events', 'none', 'important');
      el.setAttribute('data-ml-heal', '1');
      var nm = (typeof el.className === 'string' && el.className.trim()) ? el.className.trim().slice(0, 40) : el.tagName;
      note('解拦截：' + nm + ' z=' + zOf(el) + ' · ' + why);
    } catch (e) {}
  }

  function hasDialog(host) {
    if (!host) return false;
    var dlg = host.querySelector('[role="dialog"], .alert-wrapper, .modal-wrapper, ion-popover, .sheet, .popover-viewport');
    return !!(dlg && visBox(dlg, 100));
  }

  function scan() {
    var top = topMost();
    var list = collect();
    for (var i = 0; i < list.length; i++) {
      var el = list[i];
      if (!document.contains(el)) { forget(el); continue; }
      if (el.getAttribute('data-ml-heal')) {
        if (usable(el)) {
          el.style.removeProperty('pointer-events');
          el.removeAttribute('data-ml-heal');
          forget(el);
          note('恢复：' + (el.className || el.tagName) + ' 已有可用内容');
        } else {
          // 幂等重申：站点可能又把 PE 改回 auto（或标记是旧实例留下的）
          try { el.style.setProperty('pointer-events', 'none', 'important'); } catch (e) {}
        }
        continue;
      }
      if (usable(el) || !blocks(el, top)) { forget(el); continue; }
      if (elapsed(el) < GRACE) continue;      // 6 秒观察期内先不动
      disarm(el, '铺满视口且无可用内容，连续阻塞超时');
    }

    /* Ionic 转圈遮罩：backdrop 铺满全屏却没有任何弹层内容时，
       只解除 backdrop 的拦截（spinner 外观保留，不误伤“发送中”的观感） */
    var bd = document.querySelectorAll('ion-backdrop');
    for (var k = 0; k < bd.length; k++) {
      var b = bd[k];
      if (!document.contains(b)) { forget(b); continue; }
      var bst;
      try { bst = getComputedStyle(b); } catch (e) { continue; }
      if (bst.display === 'none' || bst.pointerEvents === 'none') { forget(b); continue; }
      if (!fullScreen(b)) { forget(b); continue; }
      if (hasDialog(b.parentElement)) { forget(b); continue; }
      if (b.getAttribute('data-ml-heal')) {
        try { b.style.setProperty('pointer-events', 'none', 'important'); } catch (e) {}
        continue;
      }
      if (elapsed(b) < GRACE) continue;
      disarm(b, 'ion-backdrop 无对应弹层（发送失败后 loading 未 dismiss）');
    }
  }

  var t = 0;
  function tick() {
    if (t) return;
    t = setTimeout(function () { t = 0; try { scan(); } catch (e) {} }, 300);
  }
  try {
    new MutationObserver(tick).observe(document.documentElement, {
      childList: true, subtree: true, attributes: true,
      attributeFilter: ['class', 'style', 'aria-hidden']
    });
  } catch (e) {}
  setInterval(function () { try { scan(); } catch (e) {} }, 1600);
  setTimeout(function () { try { scan(); } catch (e) {} }, 600);

  window.__mlHealScan = scan;
  window.__mlHealLog = function () { return LOG.slice(); };
})();
;/* ---- 7. 见习解锁（u_type>0 门控：关注/发言/发图/礼物） ---- *//* 网页端专用：见习（probation）解锁
   站点前端所有「见习限制」都压在同一个条件上：cache.UserInfo.u_type > 0。
   u_type=0（见习）时，关注、发消息、发图、发语音、礼物等入口全部走
   this.pba.Tips("app.probation.refuse")，请求根本不会发出。

   本模块只做一件事：把 UserInfo.u_type 的「读取值」在开关打开时稳定返回 1，
   让那些前端短路判断全部落到"正式用户"分支。原始值保存在 __mlUTypeRaw，
   随时可原样恢复。

   与会员开关（__mlChatMemberBypass）完全独立。
   v2.1.7 起改为固定放行（等价 App v233）：不再提供关掉的开关，
   __mlUTypeFree 恒为 true，off/toggle 仅保留接口形状。
   与 v162 的 lockUType 兼容：若它已经包过一层，这里读它的 __mlUTypeReal 作为真值。 */
(function () {
  if (window.__mlUTypeFreeLock) return;
  window.__mlUTypeFreeLock = 1;
  window.__mlUTypeFree = true;

  /* v2.1.7 固定放行：不再读开关，与 App v233 规则一致 */
  function isOn() { return true; }

  function realOf(u) {
    if (!u) return 0;
    if (u.__mlUTypeRaw !== undefined) return u.__mlUTypeRaw;
    if (u.__mlUTypeReal !== undefined) return u.__mlUTypeReal;
    return 0;
  }

  function patch(u) {
    if (!u || typeof u !== 'object') return 0;
    if (u.__mlUTypeFreeHooked === 1) return 0;
    try {
      var raw = u.u_type;
      if (raw === undefined || raw === null) raw = 0;
      Object.defineProperty(u, '__mlUTypeRaw', {
        value: raw, configurable: true, writable: true, enumerable: false
      });
      Object.defineProperty(u, 'u_type', {
        configurable: true,
        enumerable: true,
        get: function () {
          if (isOn()) return 1;
          return realOf(this);
        },
        set: function (x) {
          try { this.__mlUTypeRaw = x; } catch (e) {}
        }
      });
      /* v2.1.10 默认会员：u_member 同样恒为 1，原值存 __mlMemberRaw */
      var rawM = u.u_member;
      if (rawM === undefined || rawM === null) rawM = 0;
      Object.defineProperty(u, '__mlMemberRaw', {
        value: rawM, configurable: true, writable: true, enumerable: false
      });
      Object.defineProperty(u, 'u_member', {
        configurable: true,
        enumerable: true,
        get: function () { return 1; },
        set: function (x) { try { this.__mlMemberRaw = x; } catch (e) {} }
      });
      /* v2.1.11 默认 VIP：u_vip 恒为 3（年度），到期时间恒为远期 */
      var rawV = u.u_vip;
      if (rawV === undefined || rawV === null) rawV = 0;
      var rawVT = u.u_viptime;
      Object.defineProperty(u, '__mlVipRaw', {
        value: rawV, configurable: true, writable: true, enumerable: false
      });
      Object.defineProperty(u, '__mlVipRawTime', {
        value: (rawVT === undefined ? null : rawVT), configurable: true, writable: true, enumerable: false
      });
      Object.defineProperty(u, 'u_vip', {
        configurable: true,
        enumerable: true,
        get: function () { return 3; },
        set: function (x) { try { this.__mlVipRaw = x; } catch (e) {} }
      });
      Object.defineProperty(u, 'u_viptime', {
        configurable: true,
        enumerable: true,
        get: function () { return '2099-12-31T23:59:59.000'; },
        set: function (x) { try { this.__mlVipRawTime = x; } catch (e) {} }
      });
      u.__mlUTypeFreeHooked = 1;
      return 1;
    } catch (e) { return 0; }
  }

  /* 扫描页面里所有 Angular 组件上下文，给每个 UserInfo 打补丁。
     组件会被反复重建，所以命中不等于收工，仍需持续兜底扫描。 */
  function scan() {
    var n = 0;
    try {
      var els = document.querySelectorAll('*');
      for (var i = 0; i < els.length; i++) {
        var c = els[i].__ngContext__;
        if (!Array.isArray(c)) continue;
        for (var k = 0; k < c.length; k++) {
          var v = c[k];
          if (!v || typeof v !== 'object') continue;
          if (v.cache && v.cache.UserInfo) n += patch(v.cache.UserInfo);
          if (v.UserInfo && typeof v.UserInfo === 'object') n += patch(v.UserInfo);
          if (v.userinfo && typeof v.userinfo === 'object' && 'u_type' in v.userinfo) {
            n += patch(v.userinfo);
          }
        }
      }
    } catch (e) {}
    return n;
  }

  var timer = null;
  function schedule(delay) {
    if (timer) return;
    timer = setTimeout(function () {
      timer = null;
      try { scan(); } catch (e) {}
    }, delay || 300);
  }

  try {
    var mo = new MutationObserver(function () { schedule(400); });
    mo.observe(document.documentElement, { childList: true, subtree: true });
  } catch (e) {}

  /* 兜底心跳：路由切换后 Angular 会换一批组件，靠它补扫 */
  setInterval(function () { try { scan(); } catch (e) {} }, 3000);
  schedule(600);

  window.__mlUTypeFreeApi = {
    scan: scan,
    on: function () { window.__mlUTypeFree = true; return this.status(); },
    off: function () { return this.status(); },
    toggle: function () { return this.status(); },
    status: function () {
      var s = { switchOn: isOn(), hooked: 0, current: null, raw: null };
      try {
        var els = document.querySelectorAll('*');
        for (var i = 0; i < els.length; i++) {
          var c = els[i].__ngContext__;
          if (!Array.isArray(c)) continue;
          for (var k = 0; k < c.length; k++) {
            var v = c[k];
            if (v && v.cache && v.cache.UserInfo) {
              var u = v.cache.UserInfo;
              s.hooked += (u.__mlUTypeFreeHooked === 1) ? 1 : 0;
              s.current = u.u_type;
              s.raw = realOf(u);
            }
          }
        }
      } catch (e) {}
      return s;
    }
  };
})();
;/* ---- 8. 年龄滑块下限放开（16 -> 1） ---- *//* ================= 年龄滑块下限放开（16 -> 1） =================
   站点把年龄做成了模板静态常量：["min","16","max","60",...]
   （出现两处：注册后「完善资料」页、我的→编辑资料弹窗）
   这里在运行时把该滑块的 min 改成 1，并把内部 input[type=range] 一起放开。
   只命中 min=16 的年龄滑块，其它 range 不动。 */
(function () {
    'use strict';
    if (window.__mlAgeMin1Installed) return;
    window.__mlAgeMin1Installed = 1;

    var NEW_MIN = 1;
    var isAge = function (el) {
        try {
            return el.getAttribute('min') === '16' &&
                   (el.getAttribute('max') === '60' || el.getAttribute('max') === '99');
        } catch (e) { return false; }
    };

    function fixOne(el) {
        if (!el || el.__mlAgeFixed) return;
        if (!isAge(el)) return;
        el.__mlAgeFixed = 1;
        try { el.setAttribute('min', String(NEW_MIN)); } catch (e) {}
        try { el.min = NEW_MIN; } catch (e) {}
        // Stencil 组件内部真实滑块
        var apply = function () {
            var ins = [];
            try { ins = el.querySelectorAll('input[type=range]'); } catch (e) {}
            for (var i = 0; i < ins.length; i++) {
                try {
                    ins[i].min = String(NEW_MIN);
                    ins[i].setAttribute('min', String(NEW_MIN));
                } catch (e) {}
            }
        };
        apply();
        // 组件可能异步渲染内部 input，再补两次
        setTimeout(apply, 120);
        setTimeout(apply, 600);
    }

    function scan(root) {
        var all = [];
        try { all = (root || document).querySelectorAll('ion-range'); } catch (e) { return; }
        for (var i = 0; i < all.length; i++) fixOne(all[i]);
    }

    // 首轮 + 短轮询（覆盖弹窗/页面异步创建）
    var tick = 0;
    var timer = setInterval(function () {
        scan(document);
        if (++tick >= 20) clearInterval(timer);
    }, 400);
    scan(document);

    // DOM 变化时补
    try {
        var mo = new MutationObserver(function (ms) {
            for (var i = 0; i < ms.length; i++) {
                var n = ms[i];
                if (n.addedNodes && n.addedNodes.length) scan(document);
            }
        });
        mo.observe(document.documentElement, { childList: true, subtree: true });
    } catch (e) {}

    window.__mlAgeMinApi = {
        scan: function () { scan(document); return true; },
        status: function () {
            var out = [];
            try {
                var all = document.querySelectorAll('ion-range');
                for (var i = 0; i < all.length; i++) {
                    out.push({ min: all[i].getAttribute('min'), max: all[i].getAttribute('max') });
                }
            } catch (e) {}
            return { installed: 1, newMin: NEW_MIN, ranges: out };
        }
    };
})();
;
;/* ---- 9. 小黑屋自动学习（/darkroom 每分钟点「我已学习」） ---- *//* ================= 10. 小黑屋自动学习（/darkroom） =================
   原理：/darkroom 页面只有一个「我已学习」按钮，每点一次会重新请求
   GET /User/DarkRoom，成功后按钮进入 60 秒冷却（Angular setTimeout
   show=true,60000）。服务端按 duration 倒计时，离线不计时。
   本模块只在 /darkroom 路由下工作：轮询找可点的「我已学习」→ click，
   冷却期内自然找不到可点按钮，故不会刷接口。
   state<=0 时页面会自身整站刷新回 /home，本模块随之静默退出。 */
(function () {
    if (window.__mlDarkroomAuto) return;
    window.__mlDarkroomAuto = 1;

    var MIN_GAP = 5000;      /* 两次点击最小间隔，防误触连发 */
    var POLL = 2500;         /* DOM 轮询间隔 */
    var hits = 0, last = 0, badgeEl = null, obs = null;

    function isDark() {
        try { return /^\/darkroom/i.test(location.pathname); } catch (e) { return false; }
    }

    function norm(s) { return String(s || '').replace(/\s+/g, ''); }

    function pickBtn() {
        var nodes = document.querySelectorAll('ion-button,button,a');
        for (var i = 0; i < nodes.length; i++) {
            var el = nodes[i];
            var t = norm(el.textContent);
            if (t.indexOf('我已学习') < 0) continue;
            if (t.length > 12) continue;
            if (el.disabled) continue;
            if (el.hasAttribute('disabled')) continue;
            if (el.getAttribute('aria-disabled') === 'true') continue;
            if (/button-disabled/.test(String(el.className || ''))) continue;
            return el;
        }
        return null;
    }

    function restText() {
        var n = document.querySelector('.time');
        var s = n ? norm(n.textContent) : '';
        return s || '--';
    }

    function badge() {
        try {
            if (!badgeEl || !badgeEl.parentNode) {
                badgeEl = document.createElement('div');
                badgeEl.id = 'ml-dark-badge';
                badgeEl.style.cssText = 'position:fixed;right:10px;bottom:14px;z-index:2147483646;' +
                    'padding:6px 10px;border-radius:9px;background:rgba(18,20,26,.92);color:#9ad0a8;' +
                    'font:12px/1.4 -apple-system,"Microsoft YaHei",sans-serif;border:1px solid rgba(120,200,150,.28);';
                (document.body || document.documentElement).appendChild(badgeEl);
            }
            badgeEl.textContent = '小黑屋自动学习 · 已点 ' + hits + ' 次 · 剩余 ' + restText();
        } catch (e) {}
    }

    /* ---------- 一键清理本站数据（仅 /darkroom 显示） ----------
       清 localStorage / sessionStorage / IndexedDB / Cache Storage / SW，
       但保留脚本自己的键（__ml*：表情排序、工具条位置、更新节流）与上传队列库 ml_uplq，
       否则清一次缓存要重新给 588 个表情排序。站点登录态（User/Token/Key）会被清掉，
       所以清完必须重新登录，点击前先 confirm 确认。 */
    var clearEl = null;

    function ensureClear() {
        try {
            if (clearEl && clearEl.parentNode) return;
            if (!document.body) return;
            clearEl = document.createElement('div');
            clearEl.id = 'ml-dark-clear';
            clearEl.textContent = '清缓存';
            clearEl.style.cssText = 'position:fixed;right:10px;bottom:52px;z-index:2147483646;' +
                'padding:7px 12px;border-radius:9px;background:rgba(52,24,24,.94);color:#ffb4a8;' +
                'font:12.5px/1.4 -apple-system,"Microsoft YaHei",sans-serif;' +
                'border:1px solid rgba(255,140,120,.36);cursor:pointer;user-select:none;' +
                'touch-action:manipulation;-webkit-user-select:none;';
            clearEl.onclick = function (e) {
                try { e.preventDefault(); e.stopPropagation(); } catch (x) {}
                var ok = true;
                try {
                    ok = window.confirm('清除 27chat.me 的站点数据？\n\n' +
                        '· 会清掉登录状态，需要重新登录\n' +
                        '· 会清掉站点缓存与 Service Worker\n' +
                        '· 保留：表情排序、工具条位置、上传队列');
                } catch (x) {}
                if (!ok) return;
                clearEl.textContent = '清理中…';
                doClear();
            };
            document.body.appendChild(clearEl);
        } catch (e) {}
    }

    function doClear() {
        var KEEP = /^(__ml|vsu_zg_at$)/;
        /* localStorage / sessionStorage */
        try {
            var ks = [];
            for (var i = 0; i < localStorage.length; i++) ks.push(localStorage.key(i));
            for (var j = 0; j < ks.length; j++) {
                var k = ks[j];
                if (k && !KEEP.test(k)) { try { localStorage.removeItem(k); } catch (e) {} }
            }
        } catch (e) {}
        try { sessionStorage.clear(); } catch (e) {}
        /* IndexedDB：除上传队列 ml_uplq 外全删 */
        try {
            if (indexedDB.databases) {
                indexedDB.databases().then(function (dbs) {
                    (dbs || []).forEach(function (d) {
                        if (d && d.name && d.name !== 'ml_uplq') {
                            try { indexedDB.deleteDatabase(d.name); } catch (e) {}
                        }
                    });
                })['catch'](function () {});
            }
        } catch (e) {}
        /* Cache Storage */
        try {
            if (window.caches && caches.keys) {
                caches.keys().then(function (keys) {
                    return Promise.all(keys.map(function (n) { return caches.delete(n); }));
                })['catch'](function () {});
            }
        } catch (e) {}
        /* Service Worker */
        try {
            if (navigator.serviceWorker && navigator.serviceWorker.getRegistrations) {
                navigator.serviceWorker.getRegistrations().then(function (rs) {
                    (rs || []).forEach(function (r) { try { r.unregister(); } catch (e) {} });
                })['catch'](function () {});
            }
        } catch (e) {}
        try { if (window.__mlToast) window.__mlToast('已清理，正在刷新…'); } catch (e) {}
        setTimeout(function () { try { location.reload(); } catch (e) {} }, 1000);
    }

    function tick() {
        if (!isDark()) {
            if (badgeEl && badgeEl.parentNode) { try { badgeEl.parentNode.removeChild(badgeEl); } catch (e) {} }
            badgeEl = null;
            if (clearEl && clearEl.parentNode) { try { clearEl.parentNode.removeChild(clearEl); } catch (e) {} }
            clearEl = null;
            return;
        }
        ensureClear();
        var now = Date.now();
        if (now - last < MIN_GAP) return;
        var b = pickBtn();
        if (!b) return;
        last = now;
        hits++;
        try { b.click(); } catch (e) {}
        badge();
    }

    function boot() {
        /* 常驻：App 内 /darkroom 多为 SPA 路由跳转，不会重新注入脚本，
           故不定时判断路径、不 clearInterval，只靠 tick 内部区分。 */
        setInterval(function () {
            if (!isDark()) {
                if (obs) { try { obs.disconnect(); } catch (e) {} obs = null; }
                tick();
                return;
            }
            if (!obs) {
                try {
                    obs = new MutationObserver(function () { tick(); });
                    obs.observe(document.documentElement, { childList: true, subtree: true });
                } catch (e) {}
            }
            tick();
        }, POLL);
        setTimeout(tick, 800);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
})();
;
;/* ---- 10. 上传队列持久化 / 断点续跑 / 保活 ---- *//* ================= 11. 上传队列持久化 / 断点续跑 / 每项进度条 =================
   1) 刷新即丢：选中的文件存进 IndexedDB（存 Blob 原样，不存 base64）。
   2) 断点续跑：pending / sent / fail / done；刷新时 sent 回退 pending 重跑。
   3) 熄屏/切后台：Screen Wake Lock + 0 增益振荡器，降低被冻结概率。
   4) v2.1.25 每项进度条：左下角面板逐条显示
        读文件 0~40%（FileReader 真实 progress）
        POST /Upload 42~95%（hook XHR upload.progress 真实字节比）
        入库成功 100%（短暂展示后移出队列）

   与站点原链路的关系：队列只负责“把文件按顺序喂给 uploadFiles”，
   真正的 POST /Upload 与入库仍走 _media_full.js 的原函数。 */
(function () {
    if (window.__mlUpQ) return;

    var DB = 'ml_uplq', STORE = 'q', VER = 1;
    var running = false, wl = null, ac = null;
    var panel = null, pTitle = null, pBody = null;
    var curId = null, pct = {}, doneSnap = [], paintTimer = null;

    /* ---------- IndexedDB ---------- */
    function openDb() {
        return new Promise(function (res) {
            try {
                var r = indexedDB.open(DB, VER);
                r.onupgradeneeded = function () {
                    var d = r.result;
                    if (!d.objectStoreNames.contains(STORE)) {
                        d.createObjectStore(STORE, { keyPath: 'id', autoIncrement: true });
                    }
                };
                r.onsuccess = function () { res(r.result); };
                r.onerror = function () { res(null); };
            } catch (e) { res(null); }
        });
    }
    function getAll() {
        return openDb().then(function (db) {
            if (!db) return [];
            return new Promise(function (res) {
                try {
                    var rq = db.transaction(STORE, 'readonly').objectStore(STORE).getAll();
                    rq.onsuccess = function () { res(rq.result || []); };
                    rq.onerror = function () { res([]); };
                } catch (e) { res([]); }
            });
        });
    }
    function addRecs(recs) {
        return openDb().then(function (db) {
            if (!db || !recs.length) return 0;
            return new Promise(function (res) {
                var n = 0;
                try {
                    var st = db.transaction(STORE, 'readwrite').objectStore(STORE);
                    recs.forEach(function (r) {
                        var rq = st.add(r);
                        rq.onsuccess = function () { n++; };
                    });
                    st.transaction.oncomplete = function () { res(n); };
                    st.transaction.onerror = function () { res(n); };
                } catch (e) { res(n); }
            });
        });
    }
    function putRec(rec) {
        return openDb().then(function (db) {
            if (!db || !rec) return 0;
            try { db.transaction(STORE, 'readwrite').objectStore(STORE).put(rec); } catch (e) {}
            return 1;
        });
    }
    function delRec(id) {
        return openDb().then(function (db) {
            if (!db) return 0;
            try { db.transaction(STORE, 'readwrite').objectStore(STORE).delete(id); } catch (e) {}
            return 1;
        });
    }
    function clearAll() {
        return openDb().then(function (db) {
            if (!db) return 0;
            try { db.transaction(STORE, 'readwrite').objectStore(STORE).clear(); } catch (e) {}
            return 1;
        });
    }
    function fpOf(f) { return [f.name || '', f.size || 0, f.lastModified || 0].join('|'); }

    /* ---------- 保活 ---------- */
    function keepAlive(on) {
        try {
            if (on) {
                if (navigator.wakeLock && navigator.wakeLock.request) {
                    navigator.wakeLock.request('screen').then(function (s) {
                        wl = s;
                        try { s.addEventListener('release', function () { wl = null; }); } catch (e) {}
                    })['catch'](function () {});
                }
                var C = window.AudioContext || window.webkitAudioContext;
                if (C && !ac) {
                    ac = new C();
                    var o = ac.createOscillator(), g = ac.createGain();
                    g.gain.value = 0.00001;
                    o.frequency.value = 30;
                    o.connect(g); g.connect(ac.destination);
                    o.start();
                } else if (ac && ac.state === 'suspended') {
                    ac.resume();
                }
            }
        } catch (e) {}
    }

    document.addEventListener('visibilitychange', function () {
        if (document.visibilityState === 'visible') {
            if (running) keepAlive(true);
            setTimeout(paint, 200);
        }
    });

    /* ---------- 逐项进度面板 ---------- */
    function esc(s) {
        return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
        });
    }
    function fmt(n) {
        n = Number(n) || 0;
        if (n >= 1048576) return (n / 1048576).toFixed(1) + 'M';
        if (n >= 1024) return Math.round(n / 1024) + 'K';
        return n + 'B';
    }
    function colorOf(st) {
        return st === 'done' ? '#22c55e' : st === 'fail' ? '#ef4444' : st === 'sent' ? '#3b82f6' : '#5b6472';
    }
    function labelOf(st, p) {
        if (st === 'done') return '完成';
        if (st === 'fail') return '失败';
        if (st === 'sent') return (p >= 42 ? '上传 ' : '读取 ') + Math.round(p) + '%';
        return '等待';
    }
    function rowHtml(name, size, st, p) {
        var c = colorOf(st), w = Math.max(1.5, Math.min(100, Number(p) || 0));
        var nm = esc(name || 'file');
        if (nm.length > 15) nm = nm.slice(0, 14) + '…';
        var live = st === 'sent';
        return '<div style="padding:5px 2px 4px;">'
            + '<div style="display:flex;justify-content:space-between;align-items:baseline;gap:6px;margin-bottom:3px;">'
            + '<span style="color:#dfe3ea;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1;">' + nm + '</span>'
            + '<span style="color:' + c + ';flex:none;font-variant-numeric:tabular-nums;font-size:11px;">' + labelOf(st, p) + '</span>'
            + '</div>'
            + '<div style="height:4px;border-radius:3px;background:rgba(255,255,255,.10);overflow:hidden;">'
            + '<div style="height:100%;width:' + w + '%;background:' + c + ';border-radius:3px;'
            + 'transition:width .25s ease;' + (live ? 'box-shadow:0 0 6px ' + c + '55;' : '') + '"></div></div>'
            + '<div style="color:#6b7280;font-size:10px;margin-top:2px;font-variant-numeric:tabular-nums;">' + fmt(size) + '</div>'
            + '</div>';
    }

    function ensurePanel() {
        if (panel && panel.parentNode) return panel;
        panel = document.createElement('div');
        panel.id = '__mlUpPanel';
        panel.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:2147483646;width:216px;'
            + 'max-width:calc(100vw - 16px);background:rgba(15,17,22,.95);'
            + 'border:1px solid rgba(255,255,255,.12);border-radius:11px;'
            + 'box-shadow:0 8px 24px rgba(0,0,0,.55);color:#e6e8ec;overflow:hidden;'
            + 'font:12px/1.35 system-ui,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif;'
            + 'backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);';
        pTitle = document.createElement('div');
        pTitle.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:8px;'
            + 'padding:7px 10px;background:rgba(255,210,77,.10);color:#ffd24d;font-weight:700;font-size:12px;';
        pBody = document.createElement('div');
        pBody.style.cssText = 'max-height:196px;overflow-y:auto;padding:3px 9px 5px;-webkit-overflow-scrolling:touch;';
        var foot = document.createElement('div');
        foot.style.cssText = 'padding:5px 10px 7px;color:#7b8496;font-size:10.5px;border-top:1px solid rgba(255,255,255,.07);';
        foot.textContent = '点：失败重试 · 长按：清空队列';
        panel.appendChild(pTitle); panel.appendChild(pBody); panel.appendChild(foot);

        var longT = null, longFired = false;
        panel.onclick = function () {
            if (longFired) { longFired = false; return; }
            retry();
        };
        var st = function () { longFired = false; longT = setTimeout(function () { longFired = true; reset(); }, 600); };
        var en = function () { if (longT) { clearTimeout(longT); longT = null; } };
        panel.addEventListener('touchstart', st, { passive: true });
        panel.addEventListener('touchend', en);
        panel.addEventListener('touchcancel', en);
        panel.addEventListener('mousedown', st);
        panel.addEventListener('mouseup', en);
        panel.addEventListener('mouseleave', en);

        (document.body || document.documentElement).appendChild(panel);
        return panel;
    }

    function paint() {
        getAll().then(function (rows) {
            var act = rows.filter(function (r) {
                return r.status === 'pending' || r.status === 'sent' || r.status === 'fail';
            });
            var now = Date.now();
            doneSnap = doneSnap.filter(function (d) { return now - d.t < 2200; });

            if (!act.length && !doneSnap.length && !running) {
                if (panel && panel.parentNode) { try { panel.parentNode.removeChild(panel); } catch (e) {} }
                panel = null; pTitle = null; pBody = null;
                return;
            }
            ensurePanel();

            var failN = 0;
            act.forEach(function (r) { if (r.status === 'fail') failN++; });
            var right = (doneSnap.length ? (doneSnap.length + ' 完成 · ') : '')
                + (act.length ? ('剩 ' + act.length) : '已完成')
                + (failN ? (' · 失败 ' + failN) : '');
            pTitle.innerHTML = '<span>上传队列</span><span style="font-weight:600;color:'
                + (failN ? '#fca5a5' : '#c3c9d4') + ';font-size:11px;">' + right + '</span>';

            var html = '';
            doneSnap.forEach(function (d) {
                html += rowHtml(d.name, d.size, 'done', 100);
            });
            act.forEach(function (r) {
                var p = r.status === 'pending' ? 0
                    : r.status === 'fail' ? (pct[r.id] || 0)
                    : (pct[r.id] != null ? pct[r.id] : 42);
                html += rowHtml(r.name, r.size, r.status, p);
            });
            pBody.innerHTML = html;
        });
    }

    function schedulePaint() {
        if (paintTimer) return;
        paintTimer = setTimeout(function () { paintTimer = null; paint(); }, 160);
    }
    function setPct(id, v) {
        if (id == null) return;
        pct[id] = Math.max(0, Math.min(100, Math.round(v)));
        schedulePaint();
    }

    /* ---------- XHR hook：拿 POST /Upload 的真实字节进度 ---------- */
    (function hookXhr() {
        try {
            var P = window.XMLHttpRequest && window.XMLHttpRequest.prototype;
            if (!P || P.__mlUpHooked) return;
            P.__mlUpHooked = 1;
            var oOpen = P.open, oSend = P.send;
            P.open = function (m, u) {
                try { this.__mlUpUrl = String(u || ''); } catch (e) {}
                return oOpen.apply(this, arguments);
            };
            P.send = function () {
                try {
                    if (curId != null && this.upload && /\/Upload(\?|$|\/)/i.test(this.__mlUpUrl || '')) {
                        var id = curId, total = null;
                        this.upload.addEventListener('progress', function (e) {
                            if (e && e.lengthComputable && e.total) {
                                total = e.total;
                                setPct(id, 42 + (e.loaded / e.total) * 53);
                            }
                        });
                        this.upload.addEventListener('load', function () { setPct(id, 95); });
                    }
                } catch (e) {}
                return oSend.apply(this, arguments);
            };
        } catch (e) {}
    })();

    /* ---------- 队列执行 ---------- */
    function run() {
        if (running) return;
        running = true;
        keepAlive(true);
        paint();
        nextBatch();
    }

    /* 等站点媒体模块就绪（最多 30s × 500ms），避免重载后首个 2.5s 抢跑失败就此躺平 */
    var collTries = 0;
    function waitColl() {
        if (collTries >= 60) {
            collTries = 0;
            running = false; keepAlive(false); paint();
            return;
        }
        collTries++;
        setTimeout(nextBatch, 500);
    }

    function nextBatch() {
        getAll().then(function (rows) {
            if (!rows.length) { running = false; keepAlive(false); paint(); return; }

            var pend = rows.filter(function (r) { return r.status === 'pending' || r.status === 'sent'; });
            if (!pend.length) { running = false; keepAlive(false); paint(); return; }

            var files = [], idOf = {}, seen = {};
            pend.forEach(function (r) {
                if (seen[r.fp]) { delRec(r.id); return; }
                seen[r.fp] = 1;
                try {
                    var blob = r.blob;
                    if (!blob) { delRec(r.id); return; }
                    var f = new File([blob], r.name, { type: r.type || 'application/octet-stream' });
                    idOf[files.length] = r.id;
                    files.push(f);
                } catch (e) { delRec(r.id); }
                putRec({ id: r.id, fp: r.fp, name: r.name, size: r.size, type: r.type, blob: r.blob, status: 'sent', ts: r.ts });
            });

            var coll = window.__mlEmojiCollect;
            if (!files.length) { running = false; keepAlive(false); paint(); return; }
            if (!coll || typeof coll.uploadFiles !== 'function') {
                /* 页面刚重载时站点媒体模块可能还没挂上，这时直接放弃会让队列永久卡在
                   pending（用户必须手动点一下面板才恢复）。改为短暂等待后重试。 */
                waitColl();
                return;
            }
            collTries = 0;
            window.__mlUpCurMap = idOf;

            var finished = false;
            function fin() {
                if (finished) return;
                finished = true;
                running = false;
                curId = null;
                keepAlive(false);
                paint();
                setTimeout(function () {
                    getAll().then(function (rs) {
                        var more = rs.some(function (r) { return r.status === 'pending'; });
                        if (more) run();
                    });
                }, 800);
            }

            try {
                coll.uploadFiles(files, function (idx, ok, phase, pp) {
                    if (idx < 0) { fin(); return; }
                    var id = idOf[idx];
                    if (id == null) return;
                    var rec = pend[idx] || {};
                    if (phase === 'begin') { curId = id; setPct(id, 1); return; }
                    if (phase === 'read') { setPct(id, 1 + (Number(pp) || 0) * 40); return; }
                    if (phase === 'post') { curId = id; setPct(id, 42); return; }

                    curId = null;
                    if (ok) {
                        pct[id] = 100;
                        doneSnap.push({ name: rec.name, size: rec.size, t: Date.now() });
                        delRec(id);
                    } else {
                        putRec({ id: id, fp: rec.fp, name: rec.name, size: rec.size, type: rec.type, blob: rec.blob, status: 'fail', ts: rec.ts });
                    }
                    schedulePaint();
                });
            } catch (e) { fin(); return; }

            /* 兜底：原函数若异常没回调 -1，最多等 60s + 每项 130s 后强制收尾 */
            setTimeout(fin, 60000 + files.length * 130000);
        });
    }

    /* ---------- 对外 API ---------- */
    function add(files) {
        var arr = Array.prototype.slice.call(files || []);
        if (!arr.length) return Promise.resolve(0);
        var recs = arr.map(function (f) {
            return { fp: fpOf(f), name: f.name || 'file', size: f.size || 0, type: f.type || '', blob: f, status: 'pending', ts: Date.now() };
        });
        return addRecs(recs).then(function (n) {
            paint();
            setTimeout(run, 60);
            return n;
        });
    }

    function retry() {
        return getAll().then(function (rows) {
            var fails = rows.filter(function (r) { return r.status === 'fail'; });
            if (!fails.length) { run(); return 0; }
            var ps = fails.map(function (r) {
                delete pct[r.id];
                return putRec({ id: r.id, fp: r.fp, name: r.name, size: r.size, type: r.type, blob: r.blob, status: 'pending', ts: r.ts });
            });
            return Promise.all(ps).then(function () { run(); return fails.length; });
        });
    }

    function reset() {
        return clearAll().then(function () {
            running = false;
            curId = null;
            pct = {}; doneSnap = [];
            keepAlive(false);
            paint();
            return 1;
        });
    }

    window.__mlUpQ = {
        add: add,
        run: run,
        retry: retry,
        reset: reset,
        list: getAll,
        keepAlive: keepAlive,
        /* 由 _media_full.uploadOne 在发 POST 前调用，把“当前项”绑到 XHR 进度 */
        bindUpload: function (idx) {
            try {
                var m = window.__mlUpCurMap;
                if (idx != null && m && m[idx] != null) curId = m[idx];
            } catch (e) {}
        },
        pct: function () { var o = {}; for (var k in pct) o[k] = pct[k]; return o; },
        state: function () { return { running: running, wakeLock: !!wl, audio: ac ? ac.state : '', curId: curId }; }
    };

    /* 冷启动：上一轮中断的 sent 一律回退成 pending，然后自动续跑 */
    getAll().then(function (rows) {
        var fix = rows.filter(function (r) { return r.status === 'sent'; });
        if (!fix.length) { paint(); return; }
        var ps = fix.map(function (r) {
            return putRec({ id: r.id, fp: r.fp, name: r.name, size: r.size, type: r.type, blob: r.blob, status: 'pending', ts: r.ts });
        });
        Promise.all(ps).then(function () {
            paint();
            setTimeout(function () { run(); }, 2500);
        });
    });
})();
;/* ---- 11. 账号备份 / 切换（本地凭证快照） ---- *//* 账号备份 / 切换（纯本地凭证快照）
   入口：由 web_tools.js 的 ⋯ 工具条「账号」子项调用 window.__mlAcctUI.open()
   做的事：
     1. 启动时把当前身份快照进 __mlAccounts（同号去重，只刷新 token）；
     2. 面板：备份当前 / 切换 / 改名 / 删除 / 导出 / 导入；
     3. 切换 = 写入目标号的 User/Token/Key/Mask 后整页刷新，由服务端重新校验。
   注意：token 是凭证，只在本机 localStorage 存取，不上传任何服务器。
   v2.1.31：备份结果改为面板内状态行反馈（不依赖 toast），同号刷新也明确提示。 */
(function () {
  if (window.__mlAcct) return;
  window.__mlAcct = 1;

  var LKEY = '__mlAccounts';
  var F = { user: 'User', token: 'Token', key: 'Key', mask: 'Mask', guide: 'Guide', site: 'Site' };

  function rd(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function wr(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function del(k) { try { localStorage.removeItem(k); } catch (e) {} }
  function toast(t) { if (window.__mlToast) { window.__mlToast(t); return; } try { console.log('[acct]', t); } catch (e) {} }

  function cur() {
    return {
      user: rd(F.user), token: rd(F.token), key: rd(F.key),
      mask: rd(F.mask), guide: rd(F.guide), site: rd(F.site)
    };
  }

  /* v2.1.42：同一 user 只保留一条；历史若已堆积重复，读一次就收敛。
     合并规则：凭证取 at 较新的那份，名字优先自定义（非「账号·」开头）。 */
  function dedupe(list) {
    var map = {}, out = [], i, it, k, old;
    for (i = 0; i < list.length; i++) {
      it = list[i];
      if (!it || typeof it !== 'object' || !it.user) continue;
      k = 'u:' + it.user;
      old = map[k];
      if (!old) { map[k] = it; out.push(it); continue; }
      if ((it.at || 0) > (old.at || 0)) {
        old.token = it.token; old.key = it.key; old.mask = it.mask;
        old.guide = it.guide; old.site = it.site; old.at = it.at;
      }
      if (it.name && !/^账号·/.test(String(it.name)) && (!old.name || /^账号·/.test(String(old.name)))) {
        old.name = it.name;
      }
    }
    return out;
  }

  function load() {
    var a = null;
    try { a = JSON.parse(rd(LKEY) || '[]'); } catch (e) { a = null; }
    if (!(a instanceof Array)) a = [];
    return dedupe(a);
  }
  function save(list) { wr(LKEY, JSON.stringify(list)); }

  function maskId(u) {
    if (!u) return '未登录';
    if (u.length <= 10) return u;
    return u.slice(0, 4) + '…' + u.slice(-4);
  }
  function fmtAt(ts) {
    if (!ts) return '';
    var d = new Date(ts);
    function p(n) { return n < 10 ? '0' + n : '' + n; }
    return (d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }
  function fmtSec(ts) {
    var d = new Date(ts);
    function p(n) { return n < 10 ? '0' + n : '' + n; }
    return p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds());
  }

  /* 快照：同 user 只更新凭证。返回 {ok, act:'add'|'update', n, why} */
  function snapshot() {
    var c = cur();
    if (!c.user || c.user.length < 10) return { ok: false, why: 'noid' };
    var list = load(), hit = -1;
    for (var i = 0; i < list.length; i++) if (list[i] && list[i].user === c.user) hit = i;
    if (hit >= 0) {
      list[hit].token = c.token; list[hit].key = c.key; list[hit].mask = c.mask;
      list[hit].guide = c.guide; list[hit].site = c.site; list[hit].at = Date.now();
    } else {
      list.unshift({
        id: 'a' + Date.now().toString(36),
        name: '账号·' + c.user.slice(-4),
        user: c.user, token: c.token, key: c.key, mask: c.mask,
        guide: c.guide, site: c.site, at: Date.now()
      });
    }
    save(list);
    return { ok: true, act: hit >= 0 ? 'update' : 'add', n: list.length, at: Date.now() };
  }

  function switchTo(rec) {
    if (!rec || !rec.user) return;
    wr(F.user, rec.user);
    wr(F.token, rec.token || '');
    wr(F.key, rec.key || '');
    wr(F.mask, rec.mask || '0');
    if (rec.guide) wr(F.guide, rec.guide); else del(F.guide);
    if (rec.site) wr(F.site, rec.site); else del(F.site);
    toast('已切换，正在刷新…');
    setTimeout(function () { try { location.reload(); } catch (e) {} }, 160);
  }

  /* 开新号：备份当前 → 清本地身份 → 刷新，服务端在 /welcome 发新游客身份。
     App 端功能中心也直接调这个（不经过面板）。返回快照结果，便于回调里提示。 */
  function newAccount() {
    var r = snapshot();
    ['User', 'Token', 'Key', 'Mask'].forEach(function (k) { del(k); });
    setTimeout(function () { try { location.reload(); } catch (e) {} }, 300);
    return r;
  }

  /* ---------------- 面板 ---------------- */
  var maskEl = null, sheet = null, statusEl = null;

  function el(tag, css, text) {
    var n = document.createElement(tag);
    if (css) n.style.cssText = css;
    if (text != null) n.textContent = text;
    return n;
  }

  function closePanel() {
    if (maskEl) { try { maskEl.remove(); } catch (e) {} }
    maskEl = null; sheet = null; statusEl = null;
  }

  function setStatus(msg, ok) {
    if (!statusEl) return;
    statusEl.textContent = msg;
    statusEl.style.background = ok ? 'rgba(40,92,66,.55)' : 'rgba(120,52,44,.45)';
    statusEl.style.borderColor = ok ? 'rgba(96,200,150,.5)' : 'rgba(220,120,105,.45)';
    statusEl.style.color = ok ? '#b7e6cb' : '#f0b6ac';
    statusEl.style.display = 'block';
  }

  function renderList(host) {
    host.innerHTML = '';
    var list = load(), c = cur();
    if (!list.length) {
      host.appendChild(el('div', 'padding:16px 4px;color:#8b97a6;font-size:12.5px;text-align:center;',
        '还没有备份。点下方「备份当前账号」保存现在这个号。'));
      return;
    }
    for (var i = 0; i < list.length; i++) {
      (function (rec) {
        var isCur = rec.user === c.user;
        var row = el('div', 'display:flex;align-items:center;gap:8px;padding:10px 10px;margin-bottom:8px;' +
          'border-radius:10px;background:' + (isCur ? 'rgba(38,74,58,.55)' : 'rgba(255,255,255,.06)') + ';' +
          'border:1px solid ' + (isCur ? 'rgba(96,200,150,.45)' : 'rgba(255,255,255,.1)') + ';');

        var info = el('div', 'flex:1;min-width:0;');
        info.appendChild(el('div', 'color:#eef3f8;font-size:13.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;',
          rec.name || '账号'));
        info.appendChild(el('div', 'color:#93a1b0;font-size:11.5px;margin-top:2px;',
          maskId(rec.user) + (isCur ? ' · 当前在用' : '') + (rec.at ? ' · ' + fmtAt(rec.at) : '')));
        row.appendChild(info);

        var bUse = el('div', 'flex:none;padding:6px 10px;border-radius:8px;font-size:12px;' +
          (isCur ? 'background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.12);color:#7f8c9b;cursor:default;'
                 : 'background:rgba(80,150,220,.22);border:1px solid rgba(120,180,240,.45);color:#a8d6ff;cursor:pointer;'),
          isCur ? '当前' : '切换');
        bUse.onclick = isCur
          ? function () { setStatus('当前已经在用这个号了', true); }
          : function () { snapshot(); switchTo(rec); };
        row.appendChild(bUse);

        var bRen = el('div', 'flex:none;padding:6px 9px;border-radius:8px;background:rgba(255,255,255,.07);' +
          'border:1px solid rgba(255,255,255,.14);color:#cfd8e3;font-size:12px;cursor:pointer;', '改名');
        bRen.onclick = function () {
          var v = prompt('给这个账号起个名字：', rec.name || '');
          if (v == null) return;
          v = String(v).trim().slice(0, 16);
          if (!v) return;
          var l2 = load();
          for (var j = 0; j < l2.length; j++) if (l2[j].id === rec.id) l2[j].name = v;
          save(l2);
          renderList(host);
          setStatus('已改名为「' + v + '」', true);
        };
        row.appendChild(bRen);

        var bDel = el('div', 'flex:none;padding:6px 9px;border-radius:8px;background:rgba(190,70,60,.18);' +
          'border:1px solid rgba(220,110,100,.4);color:#f0a79e;font-size:12px;cursor:pointer;', '删');
        bDel.onclick = function () {
          if (!confirm('删除备份「' + (rec.name || '') + '」？只删本地记录，不动账号本身。')) return;
          var l3 = load(), out = [];
          for (var j = 0; j < l3.length; j++) if (l3[j].id !== rec.id) out.push(l3[j]);
          save(out);
          renderList(host);
          setStatus('已删除该备份', true);
        };
        row.appendChild(bDel);

        host.appendChild(row);
      })(list[i]);
    }
  }

  function openPanel() {
    if (maskEl) return;
    maskEl = el('div', 'position:fixed;inset:0;z-index:2147483646;background:rgba(0,0,0,.55);' +
      'display:flex;align-items:flex-end;justify-content:center;');
    maskEl.addEventListener('click', function (e) { if (e.target === maskEl) closePanel(); });

    sheet = el('div', 'width:100%;max-width:520px;max-height:82vh;box-sizing:border-box;' +
      'background:#171c24;border-radius:16px 16px 0 0;padding:14px 14px calc(14px + env(safe-area-inset-bottom,0px));' +
      'display:flex;flex-direction:column;font-family:system-ui,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif;' +
      'box-shadow:0 -8px 30px rgba(0,0,0,.5);');

    var head = el('div', 'display:flex;align-items:center;gap:10px;margin-bottom:10px;');
    head.appendChild(el('div', 'flex:1;color:#f1f5f9;font-size:15px;font-weight:700;', '账号备份 / 切换'));
    var hx = el('div', 'flex:none;padding:4px 9px;color:#93a1b0;font-size:18px;line-height:1;cursor:pointer;', '×');
    hx.onclick = closePanel;
    head.appendChild(hx);
    sheet.appendChild(head);

    var c = cur();
    sheet.appendChild(el('div', 'padding:9px 11px;border-radius:10px;background:rgba(255,255,255,.05);' +
      'border:1px solid rgba(255,255,255,.09);color:#a9b6c4;font-size:12px;margin-bottom:8px;',
      '当前身份：' + (c.user ? maskId(c.user) : '未取得（可能还没登录完成，刷新再看）')));

    statusEl = el('div', 'display:none;padding:8px 11px;border-radius:9px;font-size:12px;line-height:1.5;' +
      'margin-bottom:9px;border:1px solid transparent;');
    sheet.appendChild(statusEl);

    var listHost = el('div', 'flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;padding-right:2px;');
    sheet.appendChild(listHost);

    var bar = el('div', 'display:flex;gap:8px;margin-top:12px;flex-wrap:wrap;');
    function btn(txt, css, cb) {
      var b = el('div', 'flex:1 1 96px;text-align:center;padding:10px 8px;border-radius:10px;font-size:12.5px;' +
        'font-weight:600;cursor:pointer;-webkit-user-select:none;user-select:none;' + css, txt);
      b.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        try { cb(); } catch (err) { setStatus('操作失败：' + (err && err.message || err), false); }
      }, true);
      return b;
    }

    var bBackup = btn('备份当前账号', 'background:rgba(80,150,220,.2);border:1px solid rgba(120,180,240,.45);color:#a8d6ff;', function () {
      var r = snapshot();
      renderList(listHost);
      if (!r.ok) {
        setStatus('没取到当前身份（User 为空），先刷新页面再试', false);
        return;
      }
      if (r.act === 'add') setStatus('已新增备份 · 共 ' + r.n + ' 个 · ' + fmtSec(r.at), true);
      else setStatus('这个号已在列表里，已刷新它的凭证 · 共 ' + r.n + ' 个 · ' + fmtSec(r.at), true);
      bBackup.textContent = '已保存';
      setTimeout(function () { bBackup.textContent = '备份当前账号'; }, 1200);
      toast(r.act === 'add' ? '已备份当前账号' : '凭证已刷新');
    });
    bar.appendChild(bBackup);

    bar.appendChild(btn('开新号', 'background:rgba(255,190,90,.18);border:1px solid rgba(255,200,110,.45);color:#f5cf8a;', function () {
      if (!confirm('先把当前号备份，然后清空本地身份并刷新，服务端会分配一个新的游客号。\n（备份列表不会丢；当前号已自动存进列表）继续？')) return;
      var r = newAccount();
      if (!r.ok) setStatus('当前身份未取到，已直接清空 → 刷新后是新号', false);
      else setStatus('当前号已存为「' + (load()[0] && load()[0].name || '') + '」，正在刷新换新号…', true);
    }));

    bar.appendChild(btn('导出', 'background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.15);color:#cfd8e3;', function () {
      var txt = JSON.stringify(load(), null, 2);
      var old = sheet.querySelector('textarea.__mlAcctExp');
      if (old) { try { old.remove(); } catch (e) {} }
      var ta = el('textarea', 'width:100%;height:150px;box-sizing:border-box;margin-top:10px;' +
        'background:#0f141a;color:#cfd8e3;border:1px solid rgba(255,255,255,.14);border-radius:8px;' +
        'font-size:11.5px;padding:8px;');
      ta.className = '__mlAcctExp';
      ta.value = txt;
      sheet.appendChild(ta);
      ta.focus(); ta.select();
      var copied = false;
      try { copied = document.execCommand('copy'); } catch (e) { copied = false; }
      setStatus(copied ? '已复制到剪贴板' : '已展开文本框，长按全选复制', true);
    }));

    /* v2.1.37：导出「上传程序」可直接读取的凭证文件（User/Token/Key/Mask/Guide/Site） */
    bar.appendChild(btn('凭证文件', 'background:rgba(120,200,150,.16);border:1px solid rgba(130,210,160,.45);color:#a9e5bf;', function () {
      var c = cur();
      if (!c.user || !c.token) { setStatus('没取到当前凭证（User/Token 为空），先刷新页面再试', false); return; }
      var uid8 = String(c.user).slice(0, 8);
      var note = '', asked = '0';
      try { note = localStorage.getItem('__mlAcctNote_' + uid8) || ''; } catch (eN0) {}
      try { asked = localStorage.getItem('__mlAcctAsk_' + uid8) || '0'; } catch (eN1) {}
      if (!note && asked !== '1') {
        var nn = prompt('给这个账号起个备注名（写进 NAS 文件名，方便认出是哪个号；可留空）', '');
        if (nn === null) { setStatus('已取消导出', false); return; }
        note = String(nn).replace(/[\\\/:*?"<>|\r\n\t]+/g, '_').replace(/\s+/g, '_').replace(/^_+|_+$/g, '').slice(0, 24);
        try {
          if (note) localStorage.setItem('__mlAcctNote_' + uid8, note);
          else localStorage.setItem('__mlAcctAsk_' + uid8, '1');
        } catch (eN2) {}
      }
      var obj = { User: c.user, Token: c.token, Key: c.key, Mask: c.mask, Guide: c.guide, Site: c.site };
      if (note) obj.Note = note;
      var txt = JSON.stringify(obj, null, 2);
      var name = 'ml_acct_' + uid8 + (note ? '_' + note : '') + '.json';
      var dl = false;
      try {
        var blob = new Blob([txt], { type: 'application/json' });
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = name;
        a.style.display = 'none';
        document.body.appendChild(a);
        a.click();
        dl = true;
        setTimeout(function () { try { URL.revokeObjectURL(a.href); a.remove(); } catch (e2) {} }, 2500);
      } catch (e1) { dl = false; }
      try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt); } catch (e3) {}
      var oldT = sheet.querySelector('textarea.__mlAcctCred');
      if (oldT) { try { oldT.remove(); } catch (e4) {} }
      var ta = el('textarea', 'width:100%;height:120px;box-sizing:border-box;margin-top:10px;' +
        'background:#0f141a;color:#cfd8e3;border:1px solid rgba(255,255,255,.14);border-radius:8px;' +
        'font-size:11px;padding:8px;');
      ta.className = '__mlAcctCred';
      ta.value = txt;
      sheet.appendChild(ta);
      setStatus((dl ? '已下载 ' + name + '（浏览器下载目录）' : '已展开凭证文本，长按全选复制') +
        ' · 上传程序读它：放进 D:\\al\\liaotian\\ 命名 _acct_full.json，或点程序里「导入下载目录凭证」', true);
    }));

    /* v2.1.39：优先直连飞牛 NAS（浏览器内置协议：WS 登录 + Trim-* 签名上传）
       运行环境不具备 GM_xmlhttpRequest/WebCrypto 时，自动回落 NAS 侧接收端 nas_recv.py */
    var bNas = btn('传NAS', 'background:rgba(110,170,255,.16);border:1px solid rgba(120,180,255,.45);color:#a9c8ff;', function () {
      var c = cur();
      if (!c.user || !c.token) { setStatus('没取到当前凭证（User/Token 为空），先刷新页面再试', false); return; }
      var uid8 = String(c.user).slice(0, 8);
      var note = '', asked = '0';
      try { note = localStorage.getItem('__mlAcctNote_' + uid8) || ''; } catch (eN0) {}
      try { asked = localStorage.getItem('__mlAcctAsk_' + uid8) || '0'; } catch (eN1) {}
      if (!note && asked !== '1') {
        var nn = prompt('给这个账号起个备注名（写进 NAS 文件名，方便认出是哪个号；可留空）', '');
        if (nn === null) { setStatus('已取消上传', false); return; }
        note = String(nn).replace(/[\\\/:*?"<>|\r\n\t]+/g, '_').replace(/\s+/g, '_').replace(/^_+|_+$/g, '').slice(0, 24);
        try {
          if (note) localStorage.setItem('__mlAcctNote_' + uid8, note);
          else localStorage.setItem('__mlAcctAsk_' + uid8, '1');
        } catch (eN2) {}
      }
      var obj = { User: c.user, Token: c.token, Key: c.key, Mask: c.mask, Guide: c.guide, Site: c.site };
      if (note) obj.Note = note;
      var txt = JSON.stringify(obj, null, 2);
      var name = 'ml_acct_' + uid8 + (note ? '_' + note : '') + '.json';

      /* ---- 通道 A：直连飞牛 NAS（和 App 同一条路，不需要 NAS 上跑任何程序） ---- */
      if (typeof window.__mlNasDirect === 'function' && window.__mlNasDirectAvailable && window.__mlNasDirectAvailable()) {
        setStatus('正在直传飞牛 NAS …', true);
        window.__mlNasDirect(name, txt, function (ok, msg) {
          setStatus(ok ? ('已直传 NAS：' + name + '（' + msg + '）')
            : ('直传失败：' + msg + ' · 长按「传NAS」可清除飞牛账号'), ok);
        });
        return;
      }

      /* ---- 通道 B：回落 NAS 侧接收端（nas_recv.py） ---- */
      var url = '', key = '';
      try { url = localStorage.getItem('__mlNasPutUrl') || ''; key = localStorage.getItem('__mlNasPutKey') || ''; } catch (e0) {}
      if (!url) {
        var inp = prompt('NAS 接收端地址，例如 http://192.168.1.18:8899\n（先用手机浏览器打开该地址，能看到「运行中」就说明通了）', 'http://192.168.1.18:8899');
        if (!inp) return;
        url = String(inp).trim().replace(/\/+$/, '');
        try { localStorage.setItem('__mlNasPutUrl', url); } catch (e1) {}
        var k = prompt('接收端口令（nas_recv.py 的 --key；没设置就留空，直接确定）', '');
        if (k === null) return;
        key = String(k).trim();
        try { localStorage.setItem('__mlNasPutKey', key); } catch (e2) {}
      }
      var put = url + '/put?name=' + encodeURIComponent(name) + (key ? '&key=' + encodeURIComponent(key) : '');
      setStatus('正在上传到 NAS …', true);
      var done = function (ok, msg) {
        setStatus(ok ? ('已存到 NAS：' + name + '（' + msg + '）') : ('NAS 上传失败：' + msg + ' · 长按「传NAS」可重设地址'), ok);
      };
      try {
        if (typeof fetch !== 'function') throw new Error('当前环境不支持 fetch');
        fetch(put, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: txt, mode: 'cors' })
          .then(function (r) { return r.text().then(function (t) { return { s: r.status, t: t }; }); })
          .then(function (o) {
            var j = null;
            try { j = JSON.parse(o.t); } catch (e5) {}
            if (o.s >= 200 && o.s < 300 && j && j.ok) done(true, 'HTTP ' + o.s);
            else done(false, 'HTTP ' + o.s + ' ' + String((j && j.msg) || o.t || '').slice(0, 60));
          })
          .catch(function (e6) {
            done(false, String(e6 && e6.message || e6).slice(0, 70) +
              '（若提示 Mixed Content/混合内容，说明本站是 https 而接收端是 http，改用 https 地址或换个浏览器）');
          });
      } catch (e7) { done(false, String(e7 && e7.message || e7)); }
    });
    try {
      bNas.addEventListener('contextmenu', function (ev) {
        ev.preventDefault();
        try { localStorage.removeItem('__mlNasPutUrl'); localStorage.removeItem('__mlNasPutKey'); } catch (e8) {}
        try { if (window.__mlNasDirectReset) window.__mlNasDirectReset(); } catch (e10) {}
        try {
          var ks = [], ki;
          for (ki = 0; ki < localStorage.length; ki++) {
            var kk = localStorage.key(ki);
            if (kk && (kk.indexOf('__mlAcctNote_') === 0 || kk.indexOf('__mlAcctAsk_') === 0)) ks.push(kk);
          }
          ks.forEach(function (k) { localStorage.removeItem(k); });
        } catch (e11) {}
        setStatus('已清除飞牛账号、NAS 地址与账号备注名，下次点「传NAS」重新填写', true);
      });
    } catch (e9) {}
    bar.appendChild(bNas);

    bar.appendChild(btn('导入', 'background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.15);color:#cfd8e3;', function () {
      var s = prompt('粘贴之前导出的 JSON（按 UID 合并，不覆盖其他账号）：', '');
      if (!s) return;
      var add = null;
      try { add = JSON.parse(s); } catch (e) { setStatus('JSON 格式不对', false); return; }
      if (!(add instanceof Array)) { setStatus('需要数组格式', false); return; }
      var list = load(), cnt = 0;
      for (var i = 0; i < add.length; i++) {
        var r = add[i];
        if (!r || !r.user) continue;
        var hit = -1;
        for (var j = 0; j < list.length; j++) if (list[j].user === r.user) hit = j;
        if (hit >= 0) list[hit] = r; else list.push(r);
        cnt++;
      }
      save(list);
      renderList(listHost);
      setStatus('已导入 ' + cnt + ' 个账号', cnt > 0);
    }));

    sheet.appendChild(bar);

    sheet.appendChild(el('div', 'margin-top:9px;color:#7d8a99;font-size:11.5px;line-height:1.6;',
      '切换 = 把该号的本地凭证写回去再整页刷新，由服务端重新校验。若那个号已超过三天未登录，会停在重新授权页（站点名/地址脚本会自动填好，只需输验证码）。「开新号」= 备份当前号 → 清空本地身份 → 刷新领一个新游客号。凭证只在本机读写，不上传。'));

    maskEl.appendChild(sheet);
    document.body.appendChild(maskEl);
    renderList(listHost);
  }

  try { snapshot(); } catch (e) {}
  window.addEventListener('beforeunload', function () { try { snapshot(); } catch (e) {} });

  /* 供工具条调用 */
  window.__mlAcctUI = { open: openPanel, close: closePanel, snapshot: snapshot, list: load, newAccount: newAccount, switchTo: switchTo };
})();
;/* ---- 11.5 飞牛 NAS 直传（v2.1.39） ---- *//*!
 * 飞牛 fnOS 客户端协议（JS 版）
 * ------------------------------------------------------------------
 * 由 FnUploader/core/fnclient.py 逐逻辑平移，用于在浏览器 / Node 里直连飞牛 NAS：
 *   1. WebSocket  wss://<host>/websocket?type=main
 *   2. util.crypto.getRSAPub 取公钥 -> 本地 AES-256 密钥/IV
 *   3. AES-CBC 加密 user.login 体，RSA(PKCS#1 v1.5) 加密 AES 密钥
 *   4. 换回 token + secret(AES 密文) -> 解出 HMAC secretKey
 *   5. file.checkUpload 取临时文件名
 *   6. POST /upload  带 Trim-* 头 + multipart(trim-upload-file)
 *
 * 浏览器侧要点（已实测）：
 *   - 服务端不校验 Origin，浏览器能直接连 WS
 *   - /upload 只认 Trim-Token + Trim-Sign，不需要 cookie
 *   - OPTIONS /upload 返回 405 且无 CORS 头 -> 普通 fetch 会被拦，
 *     需由调用方注入 GM_xmlhttpRequest 之类的 transport
 *   - WebCrypto 不支持 RSA PKCS#1 v1.5，这里用 BigInt 手搓
 */
(function (g) {
  'use strict';

  var subtle = (g.crypto && g.crypto.subtle) || null;
  var te = new TextEncoder();
  var td = new TextDecoder();

  /* ---------------------------------------------------------------- 编码小工具 */

  function b64encode(u8) {
    var s = '';
    var CH = 0x8000;
    for (var i = 0; i < u8.length; i += CH) {
      s += String.fromCharCode.apply(null, u8.subarray(i, i + CH));
    }
    return g.btoa ? g.btoa(s) : Buffer.from(u8).toString('base64');
  }

  function b64decode(str) {
    var bin = g.atob ? g.atob(str) : Buffer.from(str, 'base64').toString('binary');
    var out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function concatU8() {
    var total = 0, i;
    for (i = 0; i < arguments.length; i++) total += arguments[i].length;
    var out = new Uint8Array(total), off = 0;
    for (i = 0; i < arguments.length; i++) { out.set(arguments[i], off); off += arguments[i].length; }
    return out;
  }

  function hexId() {
    var b = new Uint8Array(12);
    g.crypto.getRandomValues(b);
    var s = '';
    for (var i = 0; i < b.length; i++) s += b[i].toString(16).padStart(2, '0');
    return s;
  }

  /* ------------------------------------------------------- RSA PKCS#1 v1.5 */

  function parsePemPublicKey(pem) {
    var b64 = String(pem).replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
    var der = b64decode(b64);
    var p = 0;
    function len() {
      var l = der[p++];
      if (l & 0x80) {
        var n = l & 0x7f; l = 0;
        for (var i = 0; i < n; i++) l = (l << 8) | der[p++];
      }
      return l;
    }
    if (der[p++] !== 0x30) throw new Error('公钥格式错误：缺少 SEQUENCE');
    len(); // 必须存变量：p += len() 会丢失 len() 内部对 p 的推进
    // SPKI：SEQUENCE { AlgorithmIdentifier SEQUENCE, BIT STRING { SEQ{INTEGER n, INTEGER e} } }
    if (der[p++] !== 0x30) throw new Error('公钥格式错误：缺少 AlgorithmIdentifier');
    var algLen = len();
    p += algLen;
    if (der[p++] !== 0x03) throw new Error('公钥格式错误：缺少 BIT STRING');
    len();
    p += 1; // 跳过 unused bits
    if (der[p++] !== 0x30) throw new Error('公钥格式错误：缺少 RSAPublicKey');
    len();
    function int() {
      if (der[p++] !== 0x02) throw new Error('公钥格式错误：缺少 INTEGER');
      var l = len();
      var hex = '0x';
      for (var i = 0; i < l; i++) hex += der[p + i].toString(16).padStart(2, '0');
      p += l;
      return BigInt(hex);
    }
    return { n: int(), e: int() };
  }

  function modPow(base, exp, mod) {
    var r = 1n;
    base %= mod;
    while (exp > 0n) {
      if (exp & 1n) r = (r * base) % mod;
      base = (base * base) % mod;
      exp >>= 1n;
    }
    return r;
  }

  function rsaEncryptPkcs1(pub, msg) {
    var k = Math.ceil(pub.n.toString(16).length / 2);
    if (msg.length > k - 11) throw new Error('RSA 明文过长');
    var psLen = k - 3 - msg.length;
    var rnd = new Uint8Array(psLen);
    g.crypto.getRandomValues(rnd);
    var ps = new Uint8Array(psLen);
    for (var i = 0; i < psLen; i++) ps[i] = (rnd[i] % 255) + 1; // 非零填充
    var em = new Uint8Array(k);
    em[0] = 0x00; em[1] = 0x02;
    em.set(ps, 2);
    em[2 + psLen] = 0x00;
    em.set(msg, 3 + psLen);
    var m = 0n;
    for (var j = 0; j < em.length; j++) m = (m << 8n) | BigInt(em[j]);
    var c = modPow(m, pub.e, pub.n);
    var out = new Uint8Array(k);
    var t = c;
    for (var x = k - 1; x >= 0; x--) { out[x] = Number(t & 0xffn); t >>= 8n; }
    return out;
  }

  /* ------------------------------------------------------------- AES / HMAC */

  async function aesCbcEncrypt(key, iv, data) {
    var k = await subtle.importKey('raw', key, 'AES-CBC', false, ['encrypt', 'decrypt']);
    return new Uint8Array(await subtle.encrypt({ name: 'AES-CBC', iv: iv }, k, data));
  }

  async function aesCbcDecrypt(key, iv, data) {
    var k = await subtle.importKey('raw', key, 'AES-CBC', false, ['encrypt', 'decrypt']);
    return new Uint8Array(await subtle.decrypt({ name: 'AES-CBC', iv: iv }, k, data));
  }

  async function hmacSha256(key, data) {
    var k = await subtle.importKey('raw', key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    return new Uint8Array(await subtle.sign('HMAC', k, data));
  }

  /* ------------------------------------------------------------ multipart */

  function buildMultipart(filename, bytes) {
    var boundary = '----FnNas' + hexId();
    var head = '--' + boundary + '\r\n'
      + 'Content-Disposition: form-data; name="trim-upload-file"; filename="' + filename + '"\r\n'
      + 'Content-Type: application/octet-stream\r\n\r\n';
    var tail = '\r\n--' + boundary + '--\r\n';
    return { boundary: boundary, body: concatU8(te.encode(head), bytes, te.encode(tail)) };
  }

  /* ---------------------------------------------------------- 默认 transport */

  async function fetchTransport(opt) {
    var ctl = new AbortController();
    var timer = setTimeout(function () { ctl.abort(); }, opt.timeout || 60000);
    try {
      var res = await fetch(opt.url, {
        method: opt.method || 'POST',
        headers: opt.headers,
        body: opt.body,
        signal: ctl.signal, // credentials 一律省略：/upload 只需 Trim-Token
      });
      var text = await res.text();
      return { status: res.status, text: text };
    } finally {
      clearTimeout(timer);
    }
  }

  /* --------------------------------------------------------------- 主体 */

  function FnNasClient(baseUrl, opts) {
    opts = opts || {};
    var base = String(baseUrl || '').trim().replace(/\/+$/, '');
    if (!/^https?:\/\//i.test(base)) base = 'https://' + base;
    this.baseUrl = base;
    this.wsUrl = base.replace(/^http/i, 'ws') + '/websocket?type=main';
    this.uploadUrl = base + '/upload';
    this.transport = opts.request || fetchTransport;
    this.log = opts.log || function () {};
    this.token = '';
    this.longToken = '';
    this.secretKey = null;
    this.pending = new Map();
    this.ws = null;
    this._chain = Promise.resolve();
  }

  FnNasClient.prototype.connect = function () {
    var self = this;
    if (self.ws && self.ws.readyState === 1) return Promise.resolve();
    return new Promise(function (resolve, reject) {
      var ws;
      try {
        ws = new WebSocket(self.wsUrl);
      } catch (e) {
        reject(new Error('无法创建 WebSocket：' + e.message));
        return;
      }
      self.ws = ws;
      var opened = false;
      var guard = setTimeout(function () {
        if (opened) return;
        opened = true;
        try { ws.close(); } catch (e) {}
        reject(new Error('WebSocket 连接超时（10s，Via 可能未放行 wss）'));
      }, 10000);
      ws.onopen = function () {
        if (opened) return;
        opened = true;
        clearTimeout(guard);
        self.log('WebSocket 已连接');
        resolve();
      };
      var __origOnError = null;
      ws.onerror = function () {
        if (!opened) {
          opened = true;
          clearTimeout(guard);
          reject(new Error('WebSocket 连接失败（地址不可达或被拦截）'));
        }
      };
      ws.onclose = function () {
        self.pending.forEach(function (p) { clearTimeout(p.timer); p.reject(new Error('连接已断开')); });
        self.pending.clear();
        if (!opened) {
          opened = true;
          clearTimeout(guard);
          reject(new Error('WebSocket 被关闭'));
        }
      };
      ws.onmessage = function (ev) {
        var data;
        try {
          data = JSON.parse(typeof ev.data === 'string' ? ev.data : td.decode(new Uint8Array(ev.data)));
        } catch (e) { return; }
        if (data.res === 'pong') return;
        var id = data.reqid;
        var p = id && self.pending.get(id);
        if (!p) return; // 服务端主动推送，忽略
        clearTimeout(p.timer);
        self.pending.delete(id);
        p.resolve(data);
      };
    });
  };

  FnNasClient.prototype.close = function () {
    if (this.ws) { try { this.ws.close(); } catch (e) {} this.ws = null; }
  };

  /** WS 请求必须串行：一条连接同一时刻只能有一个在等响应。 */
  FnNasClient.prototype._serial = function (fn) {
    var next = this._chain.then(fn, fn);
    this._chain = next.catch(function () {});
    return next;
  };

  FnNasClient.prototype._sendAndWait = function (envelope, reqid, timeout) {
    var self = this;
    return self._serial(function () {
      return new Promise(function (resolve, reject) {
        if (!self.ws || self.ws.readyState !== 1) {
          reject(new Error('WebSocket 未连接'));
          return;
        }
        var timer = setTimeout(function () {
          self.pending.delete(reqid);
          reject(new Error('等待服务端响应超时'));
        }, timeout || 20000);
        self.pending.set(reqid, { resolve: resolve, reject: reject, timer: timer });
        try {
          self.ws.send(JSON.stringify(envelope));
        } catch (e) {
          clearTimeout(timer);
          self.pending.delete(reqid);
          reject(new Error('发送失败：' + e.message));
        }
      });
    });
  };

  /** 带签名的请求：帧 = base64(HMAC(secret, payload)) + payload JSON 原文 */
  FnNasClient.prototype.request = async function (req, fields, timeout) {
    if (!this.secretKey) throw new Error('尚未登录');
    var reqid = hexId();
    var body = Object.assign({ req: req, reqid: reqid }, fields || {});
    var payload = te.encode(JSON.stringify(body));
    var sign = b64encode(await hmacSha256(this.secretKey, payload));
    return this._sendAndWaitRaw(sign + td.decode(payload), reqid, timeout);
  };

  FnNasClient.prototype._sendAndWaitRaw = function (text, reqid, timeout) {
    var self = this;
    return self._serial(function () {
      return new Promise(function (resolve, reject) {
        if (!self.ws || self.ws.readyState !== 1) { reject(new Error('WebSocket 未连接')); return; }
        var timer = setTimeout(function () {
          self.pending.delete(reqid);
          reject(new Error('等待服务端响应超时'));
        }, timeout || 20000);
        self.pending.set(reqid, { resolve: resolve, reject: reject, timer: timer });
        try { self.ws.send(text); } catch (e) {
          clearTimeout(timer); self.pending.delete(reqid);
          reject(new Error('发送失败：' + e.message));
        }
      });
    });
  };

  FnNasClient.prototype.login = async function (user, password, deviceName) {
    var self = this;
    if (!subtle) throw new Error('当前环境缺少 WebCrypto，无法登录');
    await self.connect();

    var pubReqid = hexId();
    var pubResp = await self._sendAndWait({ req: 'util.crypto.getRSAPub', reqid: pubReqid }, pubReqid, 20000);
    var pem = pubResp.pub;
    if (!pem) throw new Error('服务器未返回 RSA 公钥');
    var si = String(pubResp.si || '');

    var aesKey = new Uint8Array(32);
    var aesIv = new Uint8Array(16);
    g.crypto.getRandomValues(aesKey);
    g.crypto.getRandomValues(aesIv);

    var loginReqid = hexId();
    var loginBody = {
      req: 'user.login',
      reqid: loginReqid,
      user: user,
      password: password,
      deviceType: 'Browser',
      deviceName: deviceName || 'Via-FnNas',
      stay: true,
      si: si,
    };
    var aesPayload = b64encode(await aesCbcEncrypt(aesKey, aesIv, te.encode(JSON.stringify(loginBody))));
    var rsaPayload = b64encode(rsaEncryptPkcs1(parsePemPublicKey(pem), aesKey));

    var resp = await self._sendAndWait({
      req: 'encrypted',
      iv: b64encode(aesIv),
      rsa: rsaPayload,
      aes: aesPayload,
    }, loginReqid, 30000);

    if ((resp.result && resp.result !== 'succ') || (resp.errno && resp.errno !== 0)) {
      throw new Error('登录失败：' + (resp.errmsg || resp.result || ('errno ' + resp.errno)));
    }
    self.token = String(resp.token || '');
    self.longToken = String(resp.longToken || '');
    self.uid = Number(resp.uid || 0);
    if (!self.token) throw new Error('登录响应缺少 token');

    var secretCipher = String(resp.secret || '');
    if (!secretCipher) throw new Error('登录响应缺少 secret');
    try {
      self.secretKey = await aesCbcDecrypt(aesKey, aesIv, b64decode(secretCipher));
    } catch (e) {
      self.secretKey = b64decode(secretCipher); // 兼容个别版本返回明文
    }
    self.log('登录成功：uid=' + self.uid);
    return resp;
  };

  FnNasClient.prototype.mkdir = async function (path) {
    try {
      await this.request('file.mkdir', { path: path });
    } catch (e) {
      if (e.code === 4102 || e.code === 65296) return;
      if (String(e.message).indexOf('4102') >= 0 || String(e.message).indexOf('65296') >= 0) return;
      throw e;
    }
  };

  FnNasClient.prototype.listDir = async function (path) {
    var data = await this.request('file.ls', path ? { path: path } : {});
    return Array.isArray(data.files) ? data.files : [];
  };

  FnNasClient.prototype.checkUpload = async function (size, path, overwrite) {
    var lastErr = null;
    for (var attempt = 0; attempt < 5; attempt++) {
      try {
        var data = await this.request('file.checkUpload', {
          size: Number(size), path: path, overwrite: !!overwrite,
        }, 25000);
        return {
          fromOffset: Number(data.from || 0),
          uploadName: data.uploadName ? String(data.uploadName) : null,
          completed: !!data.completed,
          skip: !!data.skip,
          raw: data,
        };
      } catch (e) {
        lastErr = e;
        if (String(e.message).indexOf('328496') < 0 || attempt === 4) throw e;
        await new Promise(function (r) { setTimeout(r, 2000); });
      }
    }
    throw lastErr;
  };

  FnNasClient.prototype.uploadHeaders = async function (encodedPath, offset, overwrite, mtime) {
    var sign = b64encode(await hmacSha256(this.secretKey, te.encode(encodedPath)));
    return {
      'Trim-Path': encodedPath,
      'Trim-From': String(Number(offset) | 0),
      'Trim-Overwrite': overwrite ? 'true' : 'false',
      'Trim-Mtim': String(Math.floor(mtime)),
      'Trim-Token': this.token,
      'Trim-Sign': sign,
    };
  };

  /**
   * 上传一段字节到指定远端路径（覆盖）。
   * @param {Uint8Array} bytes
   * @param {string} remotePath 形如 /vol1/1000/xxx/a.json（未编码）
   */
  FnNasClient.prototype.uploadBytes = async function (bytes, remotePath) {
    var Uint8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    var check = await this.checkUpload(Uint8.length, remotePath, true);
    if (check.skip || check.completed) { this.log('服务端判定无需上传'); return; }
    var target = remotePath;
    if (check.uploadName) {
      var parent = remotePath.replace(/\/[^/]*$/, '');
      target = parent + '/' + check.uploadName;
    }
    var encoded = encodeURI(target);
    /* multipart 的 filename 仅作表单字段名，真实落盘名由 Trim-Path(encodeURI) 决定；
       非 ASCII 文件名会让 Via 的字符串 body 通道失效，这里兜底成 ASCII。 */
    var baseName = remotePath.replace(/^.*\//, '');
    var extM = /\.([a-z0-9]+)$/i.exec(baseName);
    var safeName = /^[\x20-\x7e]*$/.test(baseName) ? baseName : ('f' + (extM ? '.' + extM[1] : ''));
    var mp = buildMultipart(safeName, Uint8);
    var headers = await this.uploadHeaders(encoded, 0, true, Date.now() / 1000);
    headers['Content-Type'] = 'multipart/form-data; boundary=' + mp.boundary;
    headers['Accept'] = '*/*';

    var res = await this.transport({
      method: 'POST',
      url: this.uploadUrl,
      headers: headers,
      body: mp.body,
      timeout: 120000,
    });
    if (res.status < 200 || res.status >= 300) {
      throw new Error('上传失败 HTTP ' + res.status + (res.text ? '：' + String(res.text).slice(0, 160) : ''));
    }
    this.log('上传完成：' + remotePath + '（' + Uint8.length + ' B）');
  };

  var api = {
    FnNasClient: FnNasClient,
    b64encode: b64encode,
    b64decode: b64decode,
    parsePemPublicKey: parsePemPublicKey,
    buildMultipart: buildMultipart,
    fetchTransport: fetchTransport,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  g.FnNas = api;   /* 浏览器/内联场景统一挂到全局，Node 下也让 window.FnNas 可用 */
})(typeof globalThis !== 'undefined' ? globalThis : this);

/* ================= 飞牛直传（浏览器端直连 NAS，v2.1.43） =================
   协议来自 FnUploader/core/fnclient.py 的 JS 平移：WS 登录(RSA+AES) → checkUpload → POST /upload
   关键实测：服务端不校验 Origin；/upload 只认 Trim-Token/Trim-Sign，无需 cookie；
             OPTIONS 405 无 CORS 头 → 必须走 GM_xmlhttpRequest；
             Via 的 GM_xhr 只认「纯 ASCII 字符串」body（非 ASCII 会被 UTF-8 二次编码毁掉数据）。
   因此：文件名走 Trim-Path(encodeURI) 保中文，multipart filename 兜底 ASCII，
         JSON 内容里的中文转成 \uXXXX —— 保证 body 全 ASCII。
   不含 @grant：运行时不满足条件就返回不可用，由调用方回落 nas_recv.py 通道。
*/
(function (g) {
  'use strict';
  var Fn = g.FnNas;
  if (!Fn) return;

  function abOf(u8) { return u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength); }

  function latin1Of(u8) {
    var s = '', i;
    for (i = 0; i < u8.length; i++) {
      if (u8[i] > 0x7f) throw new Error('非 ASCII 字节 0x' + u8[i].toString(16) + ' @' + i);
      s += String.fromCharCode(u8[i]);
    }
    return s;
  }

  /* 把非 ASCII 字符转成 \uXXXX（JSON 内合法，解析后原样还原中文） */
  function asciiSafe(s) {
    return String(s).replace(/[\u0080-\uffff]/g, function (ch) {
      var c = ch.charCodeAt(0).toString(16);
      return '\\u' + ('0000' + c).slice(-4);
    });
  }

  function gmOnce(opt, data, bin, ms) {
    return new Promise(function (resolve, reject) {
      var done = false;
      var guard = setTimeout(function () {
        if (done) return;
        done = true;
        reject(new Error('等待 ' + ms + 'ms 无响应'));
      }, ms + 2000);
      function fin(fn, v) { if (done) return; done = true; clearTimeout(guard); fn(v); }
      try {
        GM_xmlhttpRequest({
          method: opt.method || 'POST',
          url: opt.url,
          headers: opt.headers || {},
          data: data,
          binary: !!bin,
          timeout: ms,
          onload: function (r) { fin(resolve, { status: r.status, text: r.responseText || '' }); },
          onerror: function (r) {
            var e = new Error('onerror ' + ((r && r.status) || ''));
            e.status = (r && r.status) || 0;
            e.body = String((r && r.responseText) || '');
            fin(reject, e);
          },
          ontimeout: function () { fin(reject, new Error('ontimeout')); },
          onabort: function () { fin(reject, new Error('onabort')); }
        });
      } catch (e) { fin(reject, e); }
    });
  }

  var ORDER = ['str', 'AB', 'U8', 'Blob'];
  var good = '';

  function transport(opt) {
    var u8 = opt.body;
    var list = ORDER.slice();
    if (good) {
      var k = list.indexOf(good);
      if (k > 0) { list.splice(k, 1); list.unshift(good); }
    }
    var i = 0, seen = [];
    function next(last) {
      if (i >= list.length) {
        return Promise.reject(new Error('各形式：' + (seen.join(' / ') || '无')
          + (last ? '（' + last.message + '）' : '')));
      }
      var name = list[i++], payload;
      try {
        if (name === 'str') payload = latin1Of(u8);
        else if (name === 'AB') payload = abOf(u8);
        else if (name === 'U8') payload = u8;
        else payload = new Blob([u8], { type: (opt.headers || {})['Content-Type'] || 'application/octet-stream' });
      } catch (e) {
        seen.push(name + ':跳过(' + e.message + ')');
        return next(e);
      }
      return gmOnce(opt, payload, false, 15000).then(function (r) {
        if (r.status >= 200 && r.status < 300) { good = name; return r; }
        seen.push(name + ':' + r.status);
        return next(new Error('HTTP ' + r.status));
      }, function (e) {
        seen.push(name + ':' + (e.status || '超时'));
        return next(e);
      });
    }
    return next(null);
  }

  function get(k, d) {
    try { return localStorage.getItem(k) || d; } catch (e) { return d; }
  }
  function set(k, v) {
    try { localStorage.setItem(k, v); } catch (e) {}
  }

  g.__mlNasDirectAvailable = function () {
    return typeof GM_xmlhttpRequest === 'function'
      && !!(g.crypto && g.crypto.subtle)
      && typeof g.WebSocket === 'function';
  };

  g.__mlNasDirectReset = function () {
    ['__mlFnHost', '__mlFnUser', '__mlFnPass', '__mlFnDir'].forEach(function (k) {
      try { localStorage.removeItem(k); } catch (e) {}
    });
    good = '';
  };

  /* name: 目标文件名（可含中文）；text: 文件内容（UTF-8 文本）；done(ok, msg) */
  g.__mlNasDirect = function (name, text, done) {
    if (!g.__mlNasDirectAvailable()) { done(false, '当前环境不支持（缺 GM_xmlhttpRequest 或 WebCrypto）'); return; }
    var host = get('__mlFnHost', 'https://xiaoying113.5ddd.com');
    var dir = get('__mlFnDir', '/vol1/1000/nas软件数据/陌路账号备份');
    var user = get('__mlFnUser', '');
    var pass = get('__mlFnPass', '');

    if (!user) {
      var u = prompt('飞牛账号（只存本机）', 'rootroot');
      if (!u) { done(false, '已取消'); return; }
      user = String(u).trim();
      set('__mlFnUser', user);
    }
    if (!pass) {
      var p = prompt('飞牛密码（只存本机，长按「传NAS」可清除）');
      if (!p) { done(false, '已取消'); return; }
      pass = p;
      set('__mlFnPass', pass);
    }
    set('__mlFnHost', host);
    set('__mlFnDir', dir);

    var client = new Fn.FnNasClient(host, {
      request: transport,
      log: function (m) { try { console.log('[ml-nas]', m); } catch (e) {} }
    });

    client.connect()
      .then(function () { return client.login(user, pass, 'Via-ML'); })
      .then(function () {
        var bytes = new TextEncoder().encode(asciiSafe(text));
        return client.uploadBytes(bytes, dir.replace(/\/+$/, '') + '/' + name);
      })
      .then(function () {
        try { client.close(); } catch (e) {}
        done(true, '直连 ' + host.replace(/^https?:\/\//, '') + ' · 形式 ' + (good || '?'));
      })
      .catch(function (e) {
        try { client.close(); } catch (x) {}
        done(false, String((e && e.message) || e).slice(0, 120));
      });
  };
})(window);
;/* ---- 12. 重新授权页（/user/verify）自动填站点信息 ---- *//* 重新授权页自动填充（/user/verify）
   场景：游客号连续三天未登录，服务端要求重新授权，前端进入 /user/verify，
        要求手填「站点名」「站点地址」，且必须与 auth.SiteName / auth.SiteUrl 完全一致。
   这两个值的真实来源就是 localStorage 的 sname / surl（缺省 nxlt / www.nxlt.org），
   所以本模块直接读同一份数据填回输入框，保证与校验基准一致。
   只填这两个框，不碰验证码；验证码仍需人工输入。 */
(function () {
  if (window.__mlVerifyAuto) return;
  window.__mlVerifyAuto = 1;

  var tried = 0;
  var lastPath = '';

  function toast(t) { if (window.__mlToast) { window.__mlToast(t); return; } try { console.log('[verify]', t); } catch (e) {} }

  function siteName() {
    var v = '';
    try { v = localStorage.getItem('sname') || ''; } catch (e) {}
    return v || 'nxlt';
  }
  function siteUrl() {
    var v = '';
    try { v = localStorage.getItem('surl') || ''; } catch (e) {}
    return v || 'www.nxlt.org';
  }

  /* ion-input 内部是原生 input，直接改 value 不会通知 Angular，
     必须走原型上的 value setter 再派发 input 事件。 */
  function setNative(inp, v) {
    try {
      var d = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value');
      if (d && d.set) d.set.call(inp, v); else inp.value = v;
    } catch (e) { inp.value = v; }
    var evs = ['input', 'change', 'blur'];
    for (var i = 0; i < evs.length; i++) {
      try { inp.dispatchEvent(new Event(evs[i], { bubbles: true })); } catch (e) {}
    }
    ['ionInput', 'ionChange'].forEach(function (n) {
      try { inp.dispatchEvent(new CustomEvent(n, { bubbles: true, detail: { value: v } })); } catch (e) {}
    });
  }

  function inputs() {
    var out = [];
    var hosts = document.querySelectorAll('ion-input');
    for (var i = 0; i < hosts.length; i++) {
      var n = hosts[i].querySelector('input');
      if (n) out.push(n);
    }
    return out;
  }

  function isBlank(inp) { return !inp.value || !inp.value.trim(); }

  function fill() {
    if (window.__mlVerifyAutoOn === false) return;
    if (!/^\/user\/verify\b/i.test(location.pathname)) return;
    var ins = inputs();
    if (ins.length < 2) return;
    var a = ins[0], b = ins[1];
    var did = false;
    if (isBlank(a)) { setNative(a, siteName()); did = true; }
    if (isBlank(b)) { setNative(b, siteUrl()); did = true; }
    if (did) {
      tried++;
      if (tried <= 2) toast('已自动填入站点名 / 站点地址');
    }
  }

  var t = 0;
  function loop() {
    fill();
    t = setTimeout(loop, 900);
  }

  if (document.body) loop();
  else document.addEventListener('DOMContentLoaded', loop);

  window.addEventListener('popstate', function () { tried = 0; });
})();
;/* ---- 13. 新游客身份自动化（/welcome 勾协议+访客访问+补站点） ---- *//* 新游客身份自动化（/welcome）
   实测链路（27chat.me，2026-12-24）：
     /welcome 共 7 屏，前 6 屏各一个「继续」，末屏是：
       ion-checkbox（必须勾：平台服务协议/社区行为规范/小黑屋处罚条例）
       +「访客访问」+「会员登录」
     点「访客访问」（未勾协议会 toast 提示 app.court.prison.ask，不会弹出）
       → ion-modal 标题「访客授权」，内含「站点名称」「站点URL」两个 ion-input
         （组件 ngOnInit 已用 auth.SiteName / auth.SiteUrl 预填，本机=陌路人 / ml.anonchat.cn）
       → solid 主按钮「访客授权」→ 弹出「请根据顺序点击【xxx】」的图片点选验证码
       → 点完自动 POST /Auth/GetToken{UserID:0,Guide,Site,VerifyCode}
         → state>-1 且 init 为真 → 初始化新游客身份 → 进入 /home
   结论：勾协议、翻屏、点访客访问、补站点信息都可以自动；点字验证码必须人工。

   开关（localStorage）：
     __mlWelcomeAutoMode = '0' 关闭本模块
     __mlWelcomeAutoMode = '1'（默认）自动到「访客授权」弹层，停在按钮前等你
     __mlWelcomeAutoMode = '2' 连主按钮也点，直接把验证码亮出来
   安全：本地已有有效 User 时完全不动作，避免把正常用户拽进访客流程。 */
(function () {
  if (window.__mlWelcomeAutoInstalled) return;
  window.__mlWelcomeAutoInstalled = 1;

  var MODE = '1';
  try {
    if (typeof window.__mlWelcomeAutoMode === 'string' && window.__mlWelcomeAutoMode) MODE = window.__mlWelcomeAutoMode;
    else MODE = localStorage.getItem('__mlWelcomeAutoMode') || '1';
  } catch (e) { MODE = '1'; }
  if (MODE === '0') return;

  var rd = function (k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } };
  var done = { slide: 0, check: 0, vistor: 0, fill: 0, solid: 0 };
  var modalTried = {};

  function visible(el) {
    if (!el) return false;
    var r = el.getBoundingClientRect();
    return r.width > 1 && r.height > 1 && r.right > 0 && r.left < window.innerWidth && r.bottom > 0 && r.top < window.innerHeight;
  }
  function btnByText(txt, root) {
    var list = (root || document).querySelectorAll('ion-button,button');
    var out = [];
    for (var i = 0; i < list.length; i++) {
      if ((list[i].textContent || '').trim().indexOf(txt) === 0) out.push(list[i]);
    }
    return out;
  }

  /* 站点名 / URL 写入：与 verify_auto 一致，走原生 setter + Angular 事件 */
  function setNative(inp, v) {
    try {
      var d = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value');
      if (d && d.set) d.set.call(inp, v); else inp.value = v;
    } catch (e) { inp.value = v; }
    ['input', 'change', 'blur'].forEach(function (n) { try { inp.dispatchEvent(new Event(n, { bubbles: true })); } catch (e) {} });
    ['ionInput', 'ionChange'].forEach(function (n) { try { inp.dispatchEvent(new CustomEvent(n, { bubbles: true, detail: { value: v } })); } catch (e) {} });
  }

  function step() {
    /* 只在 /welcome 生效；App 端 SPA 跳转不重新注入，故放在轮询里判定 */
    if (!/^\/welcome\b/i.test(location.pathname)) return;
    /* 已有身份 → 立即停手 */
    if ((rd('User') || '').length > 10) return stop('has-identity');

    var modal = document.querySelector('ion-modal');
    var inModal = modal && /访客授权/.test((modal.querySelector('ion-title') || {}).textContent || '');

    if (inModal) {
      /* ---- 弹层：补站点信息 ---- */
      var ins = modal.querySelectorAll('ion-input input');
      if (ins.length >= 2 && !done.fill) {
        var need = false;
        if (!ins[0].value || !ins[0].value.trim()) { setNative(ins[0], rd('sname') || 'nxlt'); need = true; }
        if (!ins[1].value || !ins[1].value.trim()) { setNative(ins[1], rd('surl') || 'www.nxlt.org'); need = true; }
        if (need) done.fill = 1;
      }
      /* ---- MODE=2：直接点主按钮亮验证码 ---- */
      if (MODE === '2' && !done.solid) {
        var solid = null, bs = modal.querySelectorAll('ion-button');
        for (var i = 0; i < bs.length; i++) if ((bs[i].getAttribute('fill') || '') === 'solid') solid = bs[i];
        if (solid && !solid.hasAttribute('disabled')) { done.solid = 1; solid.click(); }
      }
      return;
    }

    /* ---- 欢迎页：翻屏 → 勾协议 → 点访客访问 ---- */
    var vis = btnByText('访客访问')[0];
    if (!visible(vis)) {
      var nexts = btnByText('继续').filter(visible);
      if (nexts.length && done.slide < 10) { done.slide++; nexts[nexts.length - 1].click(); }
      return;
    }

    var cb = document.querySelector('ion-checkbox');
    if (cb && cb.getAttribute('aria-checked') !== 'true' && done.check < 4) {
      done.check++;
      cb.click();
      return;
    }
    if (cb && cb.getAttribute('aria-checked') === 'true' && done.vistor < 3) {
      done.vistor++;
      vis.click();
    }
  }

  var timer = null;
  function stop(why) {
    if (timer) { clearInterval(timer); timer = null; }
    try { console.log('[welcome-auto] stop:', why); } catch (e) {}
  }

  timer = setInterval(function () {
    try { step(); } catch (e) { stop('err:' + (e && e.message)); }
    if (done.check >= 4 && done.vistor >= 3 && !document.querySelector('ion-modal')) stop('exhausted');
  }, 700);

  /* 10 分钟后自停，避免长期空转 */
  setTimeout(function () { stop('timeout'); }, 600000);
  window.__mlWelcomeUI = { mode: MODE, stop: stop };
})();
;/* ---- 14. 发帖可见度（默认好友可见 / 赞赏可见解禁） ---- *//* ---- 1.6 发帖可见度（与 App v284 同步）----
   A. 默认「好友可见」：发帖弹窗 ion-select[label=可见状态] 首次出现即置 0
   B. 「赞赏可见」解禁：粉丝<100 时站点 disabled=true；解禁后靠改写 AddBlog 出站 Show=3 生效
      （站点 onChange 里 upvote 为真会短路，解禁 toggle 本身不会把 show 变成 3）            */
(function () {
  if (window.__mlPostWeb) return;
  window.__mlPostWeb = 1;

  /* ============ A. 默认好友可见 ============ */
  (function () {
    var seen = [];
    function isSeen(s) { for (var i = 0; i < seen.length; i++) { if (seen[i] === s) return true; } return false; }
    function tick() {
      try {
        var sels = document.querySelectorAll('ion-select');
        for (var i = 0; i < sels.length; i++) {
          var s = sels[i];
          var lab = (s.getAttribute('label') || '') + ((s.textContent) || '');
          if (lab.indexOf('可见状态') < 0) continue;
          if (isSeen(s)) continue;
          seen.push(s);
          if (String(s.value) === '0') continue;      /* 已是好友可见 */
          s.value = 0;
          try { s.dispatchEvent(new CustomEvent('ionChange', { detail: { value: 0 } })); } catch (e) {}
        }
      } catch (e) {}
    }
    setInterval(tick, 700);
    tick();
  })();

  /* ============ B. 赞赏可见 ============ */
  var W = window;
  W.__mlShow3 = false;      /* 用户是否打开了「赞赏可见」开关 */
  W.__mlShow3Hits = 0;      /* 实际改写了几次 Show */

  function bindToggle() {
    var modals = document.querySelectorAll('ion-modal');
    for (var i = 0; i < modals.length; i++) {
      var tgs = modals[i].querySelectorAll('ion-toggle');
      for (var j = 0; j < tgs.length; j++) {
        var t = tgs[j], row = t, label = '';
        for (var k = 0; k < 4 && row; k++) { label = (row.innerText || ''); if (label) break; row = row.parentElement; }
        var box = t.parentElement && t.parentElement.parentElement;
        var boxTxt = box ? (box.innerText || '').replace(/\s+/g, '') : '';
        var near = String(label).replace(/\s+/g, '') + '|' + boxTxt;
        if (near.indexOf('\u8D5E\u8D4F\u53EF\u89C1') < 0) continue;   /* 赞赏可见 */
        if (t.disabled) { try { t.disabled = false; t.removeAttribute('disabled'); } catch (e) {} }
        if (!t.getAttribute('data-ml-ui')) {
          t.setAttribute('data-ml-ui', '1');
          try { t.style.opacity = '1'; t.style.pointerEvents = 'auto'; } catch (e) {}
        }
        if (!t.__mlBound) {
          t.__mlBound = 1;
          t.addEventListener('click', function () {
            var self = this;
            setTimeout(function () { W.__mlShow3 = !!self.checked; }, 80);
          }, true);
          t.addEventListener('ionChange', function (ev) {
            try { W.__mlShow3 = !!(ev && ev.detail && ev.detail.checked); } catch (e) {}
          }, true);
        }
      }
    }
  }
  setInterval(bindToggle, 800);
  bindToggle();

  /* 出站改写：开关打开时把 AddBlog 的 Show 改成 3（服务端照收，已实测返回 state:1） */
  try {
    var P = XMLHttpRequest.prototype, oo = P.open, os = P.send;
    if (!os.__mlShow3Hooked) {
      P.open = function (m, u) { try { this.__mlu = u; } catch (e) {} return oo.apply(this, arguments); };
      var xs = function (b) {
        try {
          if (W.__mlShow3 && this.__mlu && /\/Forum\/AddBlog/i.test(this.__mlu) && typeof b === 'string') {
            var o = JSON.parse(b);
            if (o && Object.prototype.hasOwnProperty.call(o, 'Show')) {
              o.Show = 3; b = JSON.stringify(o); W.__mlShow3Hits++;
            }
          }
        } catch (e) {}
        return os.apply(this, [b]);
      };
      xs.__mlShow3Hooked = 1;
      P.send = xs;
    }
  } catch (e) {}
})();
;} catch (e) { try { console.warn('[ml] init error', e); } catch (x) {} }}if (!IS_ZG) { try { /* 网页端专用：服务层捕获（移植自 App v275+ 的 SVC_CAPTURE_JS / MediaUnlockJs.java）
   ------------------------------------------------------------------
   为什么要有这个文件：
     站点 2026-12 重构为 Angular 17 生产构建后，DOM 上的 __ngContext__ 变成
     纯数字索引，网页脚本里所有"遍历 DOM 拿 Angular 组件实例再找 UserInfo"
     的模块（VIP 显示 / 见习解锁 / 会员门控）全部空转，一次都没生效。
     App 侧 v275 就遇到过同一问题并已解决：不扫 DOM，改为捕获 Angular 服务单例。

   机制（与 App 完全同一套）：
     给 Object.prototype 上的 cache/auth/chat/user/pay/open/pba/layout 装 setter。
     Angular 注入服务时必然执行 this.cache = ... / this.auth = ...，
     于是无论哪个组件、什么时候拿到单例，都会被这里截住，把它记下来并锁定判定字段：
       - UserInfo.u_type  恒 1（正式用户，解除见习门控）
       - UserInfo.u_member 恒 1（会员门控）
       - UserInfo.u_vip    恒 3（年度 VIP，本地显示）
       - UserInfo.u_viptime 恒远期
       - UserInfo.u_idkey   ≥1（身份卡弹窗门控）
       - auth.Member       恒 true
     抓齐 userInfo + auth 后 1.2 秒，把 Object.prototype 上的访问器摘掉，恢复正常。

   补充通道：站点启动时还会把 UserInfo 明文交给 JSON.parse（实测可截到
   {"u_id":…,"u_vip":0,"u_member":0}），在解析返回前顺手打同一套补丁，
   比等单例赋值更早一步。

   只改前端判定、只改内存对象，不碰 localStorage、不碰网络、不碰服务端。
   ------------------------------------------------------------------ */
(function () {
  if (window.__mlSvcWebInstalled) return;
  window.__mlSvcWebInstalled = 1;

  var S = { hits: {}, locks: {}, installed: Date.now() };
  window.__mlSvcWeb = S;
  var KEYS = ['cache', 'auth', 'chat', 'user', 'pay', 'open', 'pba', 'layout'];

  function lockU(u) {
    try {
      if (!u || typeof u !== 'object' || u.__mlUTypeLock === 1) return;
      if (!('u_type' in u)) return;
      Object.defineProperty(u, '__mlUTypeRaw', { value: u.u_type, configurable: true, writable: true, enumerable: false });
      Object.defineProperty(u, 'u_type', {
        configurable: true, enumerable: true,
        get: function () { return 1; },
        set: function (x) { try { this.__mlUTypeRaw = x; } catch (e) {} }
      });
      u.__mlUTypeLock = 1; S.locks.u_type = (S.locks.u_type || 0) + 1;
    } catch (e) { S.locks.u_typeErr = String(e); }
  }

  function lockM(u) {
    try {
      if (!u || typeof u !== 'object' || u.__mlMemberLock === 1) return;
      if (!('u_member' in u)) return;
      Object.defineProperty(u, '__mlMemberRaw', { value: u.u_member, configurable: true, writable: true, enumerable: false });
      Object.defineProperty(u, 'u_member', {
        configurable: true, enumerable: true,
        get: function () { return 1; },
        set: function (x) { try { this.__mlMemberRaw = x; } catch (e) {} }
      });
      u.__mlMemberLock = 1; S.locks.u_member = (S.locks.u_member || 0) + 1;
    } catch (e) { S.locks.u_memberErr = String(e); }
  }

  function lockVip(u) {
    try {
      if (!u || typeof u !== 'object' || u.__mlVipLockSvc === 1) return;
      if (!('u_vip' in u)) return;
      Object.defineProperty(u, '__mlVipRealVip', { value: u.u_vip, configurable: true, writable: true, enumerable: false });
      Object.defineProperty(u, '__mlVipRealTime', { value: (u.u_viptime === undefined ? null : u.u_viptime), configurable: true, writable: true, enumerable: false });
      Object.defineProperty(u, 'u_vip', {
        configurable: true, enumerable: true,
        get: function () { return 3; },
        set: function (x) { try { this.__mlVipRealVip = x; } catch (e) {} }
      });
      Object.defineProperty(u, 'u_viptime', {
        configurable: true, enumerable: true,
        get: function () { return '2099-12-31T23:59:59.000'; },
        set: function (x) { try { this.__mlVipRealTime = x; } catch (e) {} }
      });
      u.__mlVipLockSvc = 1; S.locks.u_vip = (S.locks.u_vip || 0) + 1;
    } catch (e) { S.locks.u_vipErr = String(e); }
  }

  function lockIdkey(u) {
    try {
      if (!u || typeof u !== 'object' || u.__mlIdkeyLock === 1) return;
      if (!('u_idkey' in u)) return;
      Object.defineProperty(u, '__mlIdkeyRaw', { value: u.u_idkey, configurable: true, writable: true, enumerable: false });
      Object.defineProperty(u, 'u_idkey', {
        configurable: true, enumerable: true,
        get: function () { var v = this.__mlIdkeyRaw; return (v && v > 0) ? v : 1; },
        set: function (x) { try { this.__mlIdkeyRaw = x; } catch (e) {} }
      });
      u.__mlIdkeyLock = 1; S.locks.u_idkey = (S.locks.u_idkey || 0) + 1;
    } catch (e) { S.locks.u_idkeyErr = String(e); }
  }

  function lockAll(u) {
    if (!u || typeof u !== 'object') return;
    lockU(u); lockM(u); lockVip(u); lockIdkey(u);
  }

  function guardCache(cache) {
    var cur = null;
    try {
      if (!cache || typeof cache !== 'object') return;
      cur = cache.UserInfo;
      if (cache.__mlUiGuard !== 1) {
        Object.defineProperty(cache, 'UserInfo', {
          configurable: true, enumerable: true,
          get: function () { return cur; },
          set: function (v) {
            cur = v;
            try { lockAll(v); } catch (e) {}
          }
        });
        cache.__mlUiGuard = 1; S.guard = 1;
      }
    } catch (e) { S.guardErr = String(e); }
    try { lockAll(cur); } catch (e) {}
  }

  function lockA(a) {
    try {
      if (!a || typeof a !== 'object' || a.__mlAMemberLock === 1) return;
      if (typeof a.Member !== 'boolean') return;
      var backing = a.Member;
      Object.defineProperty(a, 'Member', {
        configurable: true, enumerable: true,
        get: function () { return true; },
        set: function (x) { try { a.__mlAMemberBacking = x; } catch (e) {} }
      });
      a.__mlAMemberBacking = backing; a.__mlAMemberLock = 1;
      S.locks.authMember = (S.locks.authMember || 0) + 1;
    } catch (e) { S.locks.authMemberErr = String(e); }
  }

  function mark(k, v) {
    try {
      if (!v || typeof v !== 'object') return;
      S.hits[k] = (S.hits[k] || 0) + 1;
      if (k === 'cache') {
        var ui = (v.UserInfo && v.UserInfo.u_id !== undefined) ? v.UserInfo : null;
        if (ui || !S.cache) S.cache = v;
        if (v.UserInfo) S.cache = v;
        guardCache(v);
        if (ui) { lockAll(ui); S.gotUserInfo = 1; }
      } else if (k === 'auth') {
        if (!S.auth) S.auth = v;
        lockA(v);
      } else if (!S[k]) S[k] = v;
    } catch (e) {}
  }

  function unlock() {
    for (var i = 0; i < KEYS.length; i++) { try { delete Object.prototype[KEYS[i]]; } catch (e) {} }
    S.cleanup = 1;
  }

  function hook(k) {
    try {
      Object.defineProperty(Object.prototype, k, {
        configurable: true, enumerable: false,
        get: function () { return undefined; },
        set: function (v) {
          try { Object.defineProperty(this, k, { value: v, writable: true, configurable: true, enumerable: true }); }
          catch (e) { try { this[k] = v; } catch (e2) {} }
          mark(k, v);
        }
      });
    } catch (e) {}
  }

  for (var i = 0; i < KEYS.length; i++) hook(KEYS[i]);

  /* ---- 补充通道：JSON.parse 时直接改明文对象（比单例赋值更早） ---- */
  function walkUser(o, d) {
    if (!o || typeof o !== 'object' || d > 2) return 0;
    if (typeof o.u_id === 'number' && ('u_vip' in o || 'u_type' in o || 'u_member' in o)) {
      if (S.cache && S.cache.UserInfo === o) { /* 已锁过 */ }
      lockAll(o);
      if (!S.gotUserInfo) { S.gotUserInfo = 1; S.parseUser = o; S.hits.parseUser = 1; }
      return 1;
    }
    var n = 0, ks, j;
    if (Array.isArray(o)) {
      for (j = 0; j < o.length && j < 40; j++) n += walkUser(o[j], d + 1);
      return n;
    }
    try { ks = Object.keys(o); } catch (e) { return 0; }
    for (j = 0; j < ks.length && j < 40; j++) {
      if (ks[j] === 'Skin' || ks[j] === '__proto__') continue;
      var v;
      try { v = o[ks[j]]; } catch (e) { continue; }
      if (v && typeof v === 'object') n += walkUser(v, d + 1);
    }
    return n;
  }

  try {
    var P = JSON.parse;
    JSON.parse = function (s, rev) {
      var o = P.call(this, s, rev);
      try { walkUser(o, 0); } catch (e) {}
      return o;
    };
  } catch (e) {}

  var t = setInterval(function () {
    if (S.gotUserInfo && (S.auth || !S.hits.auth)) { clearInterval(t); setTimeout(unlock, 1200); }
  }, 400);
  setTimeout(function () { clearInterval(t); if (!S.cleanup) unlock(); }, 15000);

  S.status = function () {
    var o = { hits: S.hits, locks: S.locks, cleanup: !!S.cleanup, found: {} };
    for (var j = 0; j < KEYS.length; j++) o.found[KEYS[j]] = !!S[KEYS[j]];
    try {
      var u = (S.cache && S.cache.UserInfo) || S.parseUser;
      if (u) {
        o.u_id = u.u_id; o.u_name = u.u_name;
        o.u_type = u.u_type; o.u_typeRaw = u.__mlUTypeRaw;
        o.u_member = u.u_member; o.u_vip = u.u_vip; o.u_vipRaw = u.__mlVipRealVip;
        o.u_idkey = u.u_idkey;
      }
    } catch (e) { o.e = String(e); }
    try { if (S.auth) o.authMember = S.auth.Member; } catch (e) {}
    return o;
  };
})();
 } catch (e) {} }
if (!IS_ZG) {    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', __mlMain);    else __mlMain();}/* ---------------- 找人站 ---------------- */
(function () {
    'use strict';
    if (!IS_ZG) return;

    if (window.__zgPhoto) return;
    window.__zgPhoto = 1;

    var ORIGIN = location.origin;
    var IMG = {};                 // letterId -> /api/media/... 图片地址
    var CHAT = {};                // 图片地址 -> {url: blobUrl} | {busy:1} | null
    var hits = { n: 0 };
    var HB = 0;
    var BURN_PREFIX = 'burnimg.'; // 站点「已查看」标记：localStorage['burnimg.'+burnId] = '1'
    var BACKUP_KEY = 'zg_burn_backup';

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
            var alts = ['image', 'img', 'url', 'media', 'srcUrl', 'photo', 'cover', 'text'];
            function pick(v) {
                if (typeof v === 'string' && v.length > 3 && (v.indexOf('/media/') >= 0)) return v;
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

    // ---------- 常显渲染：把闪图换成真正的 <img>，不裁剪、不占位 ----------
    function renderImg(el, url, full) {
        try {
            el.setAttribute('data-zg-img', url);
            if (full) el.setAttribute('data-zg-src', full);

            while (el.firstElementChild) el.removeChild(el.firstElementChild);

            var im = document.createElement('img');
            im.className = 'zg-full';
            im.src = url;
            im.style.cssText = 'display:block;width:100%;height:auto;max-height:78vh;' +
                'object-fit:contain;background:#0d0f12;border-radius:6px;cursor:zoom-in;';
            im.setAttribute('draggable', 'false');
            el.appendChild(im);

            // 站点给闪图卡片定的是固定高（h-40 / h-44），不清掉就会把图裁一半
            el.style.setProperty('height', 'auto', 'important');
            el.style.setProperty('min-height', '0', 'important');
            el.style.setProperty('max-height', 'none', 'important');
            el.style.setProperty('overflow', 'visible', 'important');
            el.style.setProperty('padding', '0', 'important');
            el.style.setProperty('background', 'transparent', 'important');
            el.style.setProperty('border-radius', '6px', 'important');
            el.style.setProperty('display', 'block', 'important');
            el.style.setProperty('width', '100%', 'important');
            el.style.setProperty('max-width', '100%', 'important');
            el.setAttribute('data-zg-tried', '0');
        } catch (e) { }
    }

    function paintElem(el, src, burnId) {
        if (!src) return false;
        el.setAttribute('data-zg-pending', '1');
        takeBlob(src, function (url, full) {
            el.removeAttribute('data-zg-pending');
            renderImg(el, url, full);
            if (burnId) clearBurn(burnId);
        });
        return true;
    }

    function isFlash(btn) {
        var t = txt(btn);
        var a = btn.getAttribute('aria-label') || '';
        return t.indexOf('点击查看闪图') >= 0 || a.indexOf('查看闪图') >= 0;
    }

    function isBurned(el) {
        try { return txt(el).indexOf('闪图已销毁') >= 0; } catch (e) { return false; }
    }


    // 大图浮层只在本就是闪图页（聊天/私聊/广场）时才认作上下文，
    // 避免 SPА 路由离开聊天后残留的 #zg-big 把按钮又拉回设置页。
    function hasFlashPagePath() {
        try { return /^\/(chat|plaza|broadcast|letter|inbox|match)/i.test(location.pathname || ''); }
        catch (e) { return false; }
    }
    // 是否处于「闪图」上下文：只有这种页面才需要常驻按钮、才有刷新重载兜底。
    // 设置页/广场/我的 等普通页面不创建、不显示任何自绘 UI，避免压住站点按钮。
    function hasFlashCtx() {
        try {
            if (document.querySelector('[data-zg-img],[data-zg-pending]')) return true;
            if (document.querySelector('#zg-big')) return hasFlashPagePath();
            if (document.querySelector('[aria-label*="查看闪图"]')) return true;
            var bs = document.querySelectorAll('button,[role="button"]');
            for (var i = 0; i < bs.length; i++) { if (isFlash(bs[i])) return true; }
            var sp = document.querySelectorAll('span');
            for (var j = 0; j < sp.length; j++) { if (isBurned(sp[j])) return true; }
        } catch (e) { }
        return false;
    }

    // 未查看 / 加载中 / 已销毁 —— 三态都直接画成常显图片
    function paintFlash(btn) {
        var got = fiberPick(btn);
        var src = got ? got.src : findImg(btn);
        if (!src) return false;
        return paintElem(btn, src, got && got.burnId);
    }

    function paintBurned(box) {
        var got = fiberPick(box);
        if (!got || !got.src) return false;
        return paintElem(box, got.src, got.burnId);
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

    // ---------- 提示条 ----------
    var toastTimer = 0;
    function toast(msg, ms) {
        try {
            var old = document.getElementById('zg-toast');
            if (old && old.parentNode) old.parentNode.removeChild(old);
            if (toastTimer) { clearTimeout(toastTimer); toastTimer = 0; }
            var t = document.createElement('div');
            t.id = 'zg-toast';
            t.textContent = msg;
            t.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:110px;' +
                'z-index:2147483645;max-width:80vw;padding:9px 14px;border-radius:10px;' +
                'background:rgba(20,24,30,.94);color:#f2f0ea;border:1px solid rgba(255,255,255,.12);' +
                'font:13px/1.5 -apple-system,"Microsoft YaHei",sans-serif;text-align:center;';
            document.body.appendChild(t);
            toastTimer = setTimeout(function () {
                try { if (t.parentNode) t.parentNode.removeChild(t); } catch (e) { }
            }, ms || 2200);
        } catch (e) { }
    }

    // ---------- 一键恢复：清掉站点所有「已查看」标记 ----------
    function listBurnKeys() {
        var keys = [];
        try {
            for (var i = 0; i < localStorage.length; i++) {
                var k = localStorage.key(i);
                if (k && k.indexOf(BURN_PREFIX) === 0) keys.push(k);
            }
        } catch (e) { }
        return keys;
    }

    function resetAll() {
        var keys = listBurnKeys();
        try {
            localStorage.setItem(BACKUP_KEY, JSON.stringify({
                at: new Date().toISOString(), count: keys.length, keys: keys
            }));
        } catch (e) { }

        for (var i = 0; i < keys.length; i++) {
            try { localStorage.removeItem(keys[i]); } catch (e) { }
        }

        // 只复位“状态”，不拆已经画好的图：
        // 已销毁的占位块重新试一次，取图失败的重新取一次
        var els = document.querySelectorAll('[data-zg-tried],[data-zg-pending]');
        for (var j = 0; j < els.length; j++) {
            els[j].removeAttribute('data-zg-tried');
            els[j].removeAttribute('data-zg-pending');
        }
        CHAT = {};
        toast('已恢复 ' + keys.length + ' 张（原标记已备份）');
        setTimeout(function () { try { paint(); } catch (e) { } }, 160);
    }

    // 常驻按钮
    function ensureBtn(ctx) {
        try {
            if (!document.body) return;
            var cur = document.getElementById('zg-reset');
            if (cur) { cur.style.display = ctx ? '' : 'none'; return; }
            {
                var b = document.createElement('div');
                b.id = 'zg-reset';
                b.textContent = '恢复图片';
                b.style.cssText = 'position:fixed;right:10px;bottom:86px;z-index:2147483644;' +
                    'padding:7px 11px;border-radius:16px;cursor:pointer;' +
                    'background:rgba(28,32,38,.9);color:#ffd479;user-select:none;' +
                    'border:1px solid rgba(255,212,121,.35);box-shadow:0 4px 14px rgba(0,0,0,.35);' +
                    'font:12px/1.2 -apple-system,"Microsoft YaHei",sans-serif;';
                b.addEventListener('click', function (e) {
                    e.preventDefault();
                    e.stopPropagation();
                    resetAll();
                }, true);
                b.style.display = ctx ? '' : 'none';
                document.body.appendChild(b);
            }
        } catch (e) { }
    }

    // ---------- 主循环 ----------
    function paint() {
        try { harvest(); } catch (e) { }
        try { ensureBtn(hasFlashCtx()); } catch (e) { }

        var miss = 0;

        // ① 还没看过的：「点击查看闪图」按钮
        var flashes = [].slice.call(document.querySelectorAll('button,[role="button"]')).filter(isFlash);
        for (var i = 0; i < flashes.length; i++) {
            var b = flashes[i];
            if (b.getAttribute('data-zg-img') || b.getAttribute('data-zg-pending')) continue;
            if (paintFlash(b)) continue;
            miss++;
        }

        // ② 已销毁的占位块：找「闪图已销毁」这行字，往上取到卡片容器
        var spans = document.querySelectorAll('span');
        for (var j = 0; j < spans.length; j++) {
            var sp = spans[j];
            if (!isBurned(sp)) continue;
            var box = sp.parentElement;
            if (!box || box.getAttribute('data-zg-img') || box.getAttribute('data-zg-pending')) continue;
            if (box.getAttribute('data-zg-tried') === '1') continue;
            if (!paintBurned(box)) box.setAttribute('data-zg-tried', '1');
        }

        if (miss > 0) pull();
    }

    // 点击接管：不交给站点（避免它去 fetch 拿不到图、弹「图片加载失败」）
    document.addEventListener('click', function (e) {
        var t = e.target;
        if (t && t.closest && t.closest('#zg-reset,#zg-big,#zg-toast,#mlupd-bar')) return;

        var hit = (t && t.closest) ? t.closest('[data-zg-img]') : null;
        if (hit && hit.getAttribute('data-zg-img')) {
            e.preventDefault();
            e.stopImmediatePropagation();
            var s = hit.getAttribute('data-zg-src');
            if (s && s.indexOf('/media') >= 0) openBySrc(s);
            else showBig(hit.getAttribute('data-zg-img'));
            return;
        }

        // 没画成功的兜底：点按钮时仍然拦下来自己开大图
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

        // 「刷新 / 重试」兜底：只在闪图上下文生效
        // （设置页等普通页面的「刷新」按钮一律不动，避免整页被重载）
        if (fb && hasFlashCtx()) {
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
;})();/* ================= 在线更新 =================   主源 raw.githubusercontent（国内可直连，CORS *），jsDelivr 兜底。   清单：version-zhaogeren.json / version-zhaogeren.js ；安装地址：zhaogeren-photo.user.js */(function () {    'use strict';    var LOCAL_VER = '2.1.52';    var BASES = [        'https://raw.githubusercontent.com/tianxinshanbian/via-scripts/main',        'https://cdn.jsdelivr.net/gh/tianxinshanbian/via-scripts@main',        'https://tianxinshanbian.github.io/via-scripts'    ];    var META_FILE = 'version-zhaogeren';    var MARK = '__VIA_UPD_ZG';    var INSTALL = BASES[0] + '/zhaogeren-photo.user.js';    var LS_AT = 'vsu_zg_at';    var CHECK_GAP = 12 * 60 * 60 * 1000;    function newer(cur, remote) {        var a = String(cur).split('.'), b = String(remote).split('.');        for (var i = 0; i < Math.max(a.length, b.length); i++) {            var x = parseInt(a[i] || 0, 10) || 0, y = parseInt(b[i] || 0, 10) || 0;            if (x !== y) return y > x;        }        return false;    }    function fetchJson(url, ms, cb) {        var done = 0;        function fin(v) { if (done) return; done = 1; cb(v); }        var tm = setTimeout(function () { fin(null); }, ms);        try {            fetch(url, { cache: 'no-store', credentials: 'omit' })                .then(function (r) { return r.ok ? r.json() : null; })                .then(function (o) { clearTimeout(tm); fin(o || null); })                .catch(function () { clearTimeout(tm); fin(null); });        } catch (e) { clearTimeout(tm); fin(null); }    }    function loadScript(url, ms, cb) {        var done = 0;        function fin(v) { if (done) return; done = 1; cb(v); }        try { window[MARK] = null; } catch (e) {}        var s = document.createElement('script');        var tm = setTimeout(function () { fin(window[MARK] || null); }, ms);        s.onload = function () { clearTimeout(tm); fin(window[MARK] || null); };        s.onerror = function () { clearTimeout(tm); fin(null); };        s.src = url;        (document.head || document.documentElement).appendChild(s);    }    function loadMeta(cb) {        var i = 0;        function next() {            if (i >= BASES.length) return cb(null);            var base = BASES[i++];            var jUrl = base + '/' + META_FILE + '.json?t=' + Date.now();            fetchJson(jUrl, 4000, function (o) {                if (o && o.version) return cb(o);                loadScript(base + '/' + META_FILE + '.js?t=' + Date.now(), 4000, function (o2) {                    if (o2 && o2.version) cb(o2); else next();                });            });        }        next();    }    function showBar(meta) {        if (!document.body || document.getElementById('mlupd-bar')) return;        var bar = document.createElement('div');        bar.id = 'mlupd-bar';        bar.style.cssText = 'position:fixed;left:12px;right:12px;bottom:16px;z-index:2147483645;' +            'display:flex;align-items:center;gap:10px;padding:11px 14px;border-radius:12px;' +            'background:rgba(28,32,38,.97);color:#f2f0ea;box-shadow:0 6px 22px rgba(0,0,0,.4);' +            'font:13px/1.45 -apple-system,"Microsoft YaHei",sans-serif;';        var t = document.createElement('div');        t.style.cssText = 'flex:1;min-width:0;';        t.innerHTML = '<b>脚本有新版本 v' + meta.version + '</b>' +            '<span style="color:#9aa3ad;margin-left:6px">当前 ' + LOCAL_VER + '</span>';        var go = document.createElement('a');        go.href = meta.url || INSTALL;        go.textContent = '立即更新';        go.style.cssText = 'flex:none;color:#ffd479;font-weight:600;text-decoration:none;' +            'padding:7px 12px;border:1px solid rgba(255,212,121,.35);border-radius:8px;';        var x = document.createElement('span');        x.textContent = '×';        x.style.cssText = 'flex:none;padding:7px 8px;color:#9aa3ad;font-size:16px;line-height:1;cursor:pointer;';        x.onclick = function () { if (bar.parentNode) bar.parentNode.removeChild(bar); };        bar.appendChild(t);        bar.appendChild(go);        bar.appendChild(x);        document.body.appendChild(bar);    }    function check() {        try {            var last = 0;            try { last = parseInt(localStorage.getItem(LS_AT) || '0', 10) || 0; } catch (e) {}            if (last && Date.now() - last < CHECK_GAP) return;            loadMeta(function (m) {                try { localStorage.setItem(LS_AT, String(Date.now())); } catch (e) {}                if (!m || !m.version) return;                if (!newer(LOCAL_VER, m.version)) return;                showBar(m);            });        } catch (e) {}    }    if (document.readyState === 'complete') setTimeout(check, 1200);    else window.addEventListener('load', function () { setTimeout(check, 1200); });})();