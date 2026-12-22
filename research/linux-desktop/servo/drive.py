"""Plays the 13 scenes in Servo over WebDriver. usage: drive.py <scenes.json> <out dir> <url>"""
import base64, json, sys, time, urllib.request
scenes, out, url = json.load(open(sys.argv[1])), sys.argv[2], sys.argv[3]
W = 'http://127.0.0.1:7000'
def call(method, path, body=None):
    r = urllib.request.Request(W + path, method=method, data=None if body is None else json.dumps(body).encode(),
                               headers={'content-type': 'application/json'})
    try:
        return json.load(urllib.request.urlopen(r, timeout=60))['value']
    except urllib.error.HTTPError as e:
        raise SystemExit(f'{method} {path} {json.dumps(body)[:200]}: {e.read()[:600]}')
for _ in range(50):
    try: urllib.request.urlopen(W + '/status', timeout=2); break
    except Exception: time.sleep(.2)
s = '/session/' + call('POST', '/session', {'capabilities': {}})['sessionId']
js = lambda code, *a: call('POST', s + '/execute/sync', {'script': code, 'args': list(a)})
call('POST', s + '/url', {'url': url})
time.sleep(4)
print('viewport', js('return [innerWidth, innerHeight, devicePixelRatio, navigator.userAgent]'))
KEY = {'Enter': '\ue007', 'Escape': '\ue00c'}
def pointer(*acts):
    call('POST', s + '/actions', {'actions': [{'type': 'pointer', 'id': 'm', 'parameters': {'pointerType': 'mouse'}, 'actions': list(acts)}]})
def keys(text):
    acts = []
    for k in text: acts += [{'type': 'keyDown', 'value': k}, {'type': 'keyUp', 'value': k}]
    call('POST', s + '/actions', {'actions': [{'type': 'key', 'id': 'k', 'actions': acts}]})
go = lambda x, y, ms=0: {'type': 'pointerMove', 'x': round(x), 'y': round(y), 'duration': ms, 'origin': 'viewport'}
down, up = {'type': 'pointerDown', 'button': 0}, {'type': 'pointerUp', 'button': 0}
for scene in scenes:
    for op, *a in scene['steps']:
        if op == 'on':
            a = js('const b=document.querySelector(arguments[0]).getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2]', a[0]); op = 'click'
        if op == 'click': pointer(go(*a), down, up)
        elif op == 'move': pointer(go(*a))
        elif op == 'drag':
            x, y, u, v = a
            pointer(go(x, y), down, *[go(x + (u - x) * i / 4, y + (v - y) * i / 4, 20) for i in (1, 2, 3, 4)], up)
        elif op == 'type': keys(a[0])
        elif op == 'key': keys([KEY[a[0]]])
        time.sleep(.1)
    time.sleep(2)
    open(f"{out}/{scene['name']}.png", 'wb').write(base64.b64decode(call('GET', s + '/screenshot')))
    boxes = js("""return [...document.querySelectorAll('rl-tiles')].map(e=>{const r=e.getBoundingClientRect();
      return {owner:e.parentElement.tagName.toLowerCase()+'.'+e.parentElement.className,x:r.x,y:r.y,w:r.width,h:r.height}}).filter(r=>r.w)""")
    json.dump(boxes, open(f"{out}/{scene['name']}.json", 'w'))
    print(scene['name'], len(boxes), flush=True)
