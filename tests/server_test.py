"""Integration tests require Python 3 and Java 17+. No Internet calls are made."""
import json,pathlib,subprocess,sys,time,urllib.request,urllib.error
ROOT=pathlib.Path(__file__).resolve().parents[1];PORT=int(sys.argv[1]) if len(sys.argv)>1 else 42111
BASE=f'http://127.0.0.1:{PORT}'
process=subprocess.Popen(['java','--add-modules','jdk.httpserver','-jar','IntelliNav_V3.jar',str(PORT)],cwd=ROOT,stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True)
def request(path,method='GET',body=None,token=None):
    headers={'Content-Type':'text/plain'}
    if token:headers['X-Pairing-Token']=token
    with urllib.request.urlopen(urllib.request.Request(BASE+path,data=body,headers=headers,method=method),timeout=10) as response:return response.status,response.read(),response.headers
def error(path,code,**kwargs):
    try:request(path,**kwargs)
    except urllib.error.HTTPError as exc:assert exc.code==code,(path,exc.code,code)
    else:raise AssertionError('Request should fail: '+path)
try:
    if 'IntelliNav Version 3:' not in process.stdout.readline():raise RuntimeError(process.stderr.read())
    assert json.loads(request('/api/health')[1])['simulation'] is False
    for file in ('/','/core.js','/tracker.js','/importers.js','/app.js','/map-view.js','/storage.js','/routing-worker.js','/style.css','/phone.html','/phone.js','/sw.js','/manifest.webmanifest','/icon.svg','/maps/malleshwaram.navmap.json','/maps/rnsit-campus.navmap.json'):
        status,body,headers=request(file);assert status==200 and len(body)>50,file
    error('/../README.md',404);error('/%2e%2e/README.md',404);error('/missing',404)
    assert request('/icon-192.png')[2]['Content-Type']=='image/png'
    error('/api/bridge/create',405)
    token=json.loads(request('/api/bridge/create','POST',b'')[1])['token']
    error('/api/bridge/point',401)
    assert json.loads(request('/api/bridge/point',token=token)[1])['point'] is None
    timestamp=int(time.time()*1000);csv=f'13.0,77.572,4.5,1.2,90,{timestamp},GPS'.encode()
    assert json.loads(request('/api/bridge/point','POST',csv,token)[1])['accepted']
    point=json.loads(request('/api/bridge/point',token=token)[1])['point'];assert point['lat']==13 and point['source']=='GPS'
    for value in (b'NaN,77,5,0,0,0,GPS',b'100,77,5,0,0,0,GPS',b'13,77,5,0,0,0,GPS',b'x'*600):error('/api/bridge/point',400,method='POST',body=value,token=token)
    assert json.loads(request('/api/bridge/point','DELETE',token=token)[1])['revoked']
    error('/api/bridge/point',401,token=token)
    error('/api/maps/download?bbox=0,0,1,1',400,method='POST',body=b'')
    error('/api/maps/download?bbox=NaN,0,1,1',400,method='POST',body=b'')
    print('PASS: JAR startup, complete offline assets, real map payload, bridge creation/authentication/relay/revocation, stale/invalid location rejection, download bounds and traversal rejection.')
finally:process.terminate();process.wait(timeout=10)
