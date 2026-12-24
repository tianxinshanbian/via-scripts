# -*- coding: utf-8 -*-
"""飞牛 NAS 凭证接收端（单文件，无第三方依赖，Python 3.8+）

用途：让「陌路」网页脚本 / App 把账号凭证 json 直接 POST 到 NAS，
      落到 陌路账号备份 目录，PC 端 emoji_uploader 直接可读。

启动：
    python3 nas_recv.py                 # 默认 0.0.0.0:8899，目录=/vol1/1000/nas软件数据/陌路账号备份
    python3 nas_recv.py --port 8899 --dir "/vol1/1000/nas软件数据/陌路账号备份" --key 你的口令

接口：
    GET  /                     说明页（浏览器打开能自测连通）
    GET  /ping?key=KEY         返回 ok
    POST /put?name=x.json&key=KEY    body=文件内容（JSON）
    GET  /list?key=KEY          列出已接收文件

安全：--key 非空时所有写/列接口都要带同一个 key；只允许 json、只允许写在本目录。
"""
import argparse
import json
import os
import re
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse, parse_qs

DEFAULT_DIR = '/vol1/1000/nas软件数据/陌路账号备份'
PORT = 8899
KEY = ''
OUT_DIR = DEFAULT_DIR
MAX_BODY = 2 * 1024 * 1024
NAME_RE = re.compile(r'^[A-Za-z0-9_\-\.]{1,80}\.json$')

PAGE = '''<!doctype html><meta charset="utf-8">
<title>陌路凭证接收端</title>
<style>body{{font:14px/1.7 -apple-system,"Microsoft YaHei",sans-serif;max-width:640px;margin:60px auto;padding:0 20px;color:#222}}
code{{background:#f2f4f7;padding:2px 6px;border-radius:4px}}h1{{font-size:20px}}
.ok{{color:#0a7d33;font-weight:600}}</style>
<h1>陌路凭证接收端 <span class="ok">运行中</span></h1>
<p>接收目录：<code>{dir}</code></p>
<p>校验口令：<code>{key}</code></p>
<p>脚本里填：<code>{base}</code></p>
<ul>
<li>自测：<a href="/ping">/ping</a></li>
<li>列表：<a href="/list">/list</a></li>
<li>脚本用：POST <code>/put?name=ml_acct_xxxxxxxx.json</code></li>
</ul>
<p>看到这一页就说明手机/电脑能连上 NAS，脚本就能上传。</p>
'''


class Handler(BaseHTTPRequestHandler):
    server_version = 'ml-recv/1.0'

    def log_message(self, fmt, *args):
        print('[%s] %s' % (time.strftime('%H:%M:%S'), fmt % args), flush=True)

    # ---------- 工具 ----------
    def _send(self, code, body, ctype='application/json; charset=utf-8', extra=None):
        data = body.encode('utf-8') if isinstance(body, str) else body
        self.send_response(code)
        self.send_header('Content-Type', ctype)
        self.send_header('Content-Length', str(len(data)))
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Headers', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET,POST,OPTIONS')
        for k, v in (extra or {}).items():
            self.send_header(k, v)
        self.end_headers()
        self.wfile.write(data)

    def _json(self, code, obj):
        self._send(code, json.dumps(obj, ensure_ascii=False))

    def _key_ok(self, qs):
        if not KEY:
            return True
        return (qs.get('key') or [''])[0] == KEY

    # ---------- 路由 ----------
    def do_OPTIONS(self):
        self._send(204, b'')

    def do_GET(self):
        u = urlparse(self.path)
        qs = parse_qs(u.query)
        if u.path in ('/', '/index.html'):
            host = self.headers.get('Host') or 'NAS:PORT'
            self._send(200, PAGE.format(dir=OUT_DIR, key=(KEY or '（未设置）'),
                                       base='http://%s/put' % host),
                       'text/html; charset=utf-8')
            return
        if u.path == '/ping':
            if not self._key_ok(qs):
                return self._json(403, {'ok': False, 'msg': 'key 不对'})
            return self._json(200, {'ok': True, 'dir': OUT_DIR, 'ts': int(time.time())})
        if u.path == '/list':
            if not self._key_ok(qs):
                return self._json(403, {'ok': False, 'msg': 'key 不对'})
            items = []
            try:
                for fn in sorted(os.listdir(OUT_DIR)):
                    p = os.path.join(OUT_DIR, fn)
                    if fn.endswith('.json') and os.path.isfile(p):
                        st = os.stat(p)
                        items.append({'name': fn, 'size': st.st_size, 'mtime': int(st.st_mtime)})
            except Exception as e:
                return self._json(500, {'ok': False, 'msg': str(e)})
            return self._json(200, {'ok': True, 'dir': OUT_DIR, 'items': items})
        self._json(404, {'ok': False, 'msg': 'not found'})

    def do_POST(self):
        u = urlparse(self.path)
        qs = parse_qs(u.query)
        if u.path != '/put':
            return self._json(404, {'ok': False, 'msg': 'not found'})
        if not self._key_ok(qs):
            return self._json(403, {'ok': False, 'msg': 'key 不对'})
        try:
            n = int(self.headers.get('Content-Length') or 0)
        except ValueError:
            n = 0
        if n <= 0 or n > MAX_BODY:
            return self._json(400, {'ok': False, 'msg': '内容为空或过大'})
        raw = self.rfile.read(n)
        name = (qs.get('name') or [''])[0]
        if not name:
            try:
                obj = json.loads(raw.decode('utf-8'))
                name = 'ml_acct_%s.json' % str(obj.get('User') or '')[:8]
            except Exception:
                name = 'ml_acct_%s.json' % time.strftime('%Y%m%d_%H%M%S')
        if not NAME_RE.match(name):
            return self._json(400, {'ok': False, 'msg': '文件名只允许字母数字下划线和 .json'})
        try:
            obj = json.loads(raw.decode('utf-8'))
            if not isinstance(obj, dict) or not obj.get('User'):
                return self._json(400, {'ok': False, 'msg': '不是有效凭证（缺 User 字段）'})
        except Exception as e:
            return self._json(400, {'ok': False, 'msg': '不是合法 JSON：%s' % e})
        try:
            os.makedirs(OUT_DIR, exist_ok=True)
            p = os.path.join(OUT_DIR, name)
            tmp = p + '.part'
            with open(tmp, 'wb') as f:
                f.write(raw)
            os.replace(tmp, p)
        except Exception as e:
            return self._json(500, {'ok': False, 'msg': '写入失败：%s' % e})
        self._json(200, {'ok': True, 'saved': p, 'size': len(raw)})


def main():
    global PORT, KEY, OUT_DIR
    ap = argparse.ArgumentParser()
    ap.add_argument('--port', type=int, default=PORT)
    ap.add_argument('--dir', default=os.environ.get('ML_RECV_DIR', DEFAULT_DIR))
    ap.add_argument('--key', default=os.environ.get('ML_RECV_KEY', ''))
    a = ap.parse_args()
    PORT, KEY, OUT_DIR = a.port, (a.key or ''), a.dir
    print('陌路凭证接收端')
    print('  监听 0.0.0.0:%d' % PORT)
    print('  目录 %s' % OUT_DIR)
    print('  口令 %s' % (KEY or '（未设置，任何人可写）'))
    try:
        os.makedirs(OUT_DIR, exist_ok=True)
    except Exception as e:
        print('  !! 目录不可写：%s' % e)
    ThreadingHTTPServer(('0.0.0.0', PORT), Handler).serve_forever()


if __name__ == '__main__':
    main()
