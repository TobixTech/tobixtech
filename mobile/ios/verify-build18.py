"""Fail-closed release check for UniBix 1.4.2 build 18. Does not print client settings."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import subprocess
from zipfile import ZipFile

parser=argparse.ArgumentParser()
parser.add_argument('apk',type=Path)
parser.add_argument('baseline',type=Path)
parser.add_argument('tools',type=Path)
parser.add_argument('--signed',action='store_true')
parser.add_argument('--profile',type=Path,default=Path(__file__).parent/'src'/'eas.json')
a=parser.parse_args()
assert hashlib.sha256(a.baseline.read_bytes()).hexdigest()=='8087741ef8e6f863a2d679763d2070497af7c62a8f49768ea90aecb11399cdbd','Baseline mismatch'
assert 0<a.apk.stat().st_size<45*1024**2,'Unexpected APK size'
def command(*argv):
    return subprocess.check_output([str(x) for x in argv],text=True)
meta=command(a.tools/'aapt2','dump','badging',a.apk)
assert "name='com.tobixtech.unibix' versionCode='18' versionName='1.4.2'" in meta,'Wrong package/version'
with ZipFile(a.baseline) as old, ZipFile(a.apk) as new:
    key=json.loads(a.profile.read_text())['build']['unsigned-release']['env']['EXPO_PUBLIC_TOBIXFUOYE_KEY'].encode()
    assert re.fullmatch(rb'sb_publishable_[A-Za-z0-9_-]{12,200}',key) and key in old.read('assets/index.android.bundle') and key in new.read('assets/index.android.bundle'),'Missing exact FUOYE configuration'
    libs={n.split('/')[1] for n in new.namelist() if n.startswith('lib/') and n.endswith('.so')}
    assert libs=={'arm64-v8a'},'Unintended native architecture'
    assert any(n.startswith('lib/arm64-v8a/') and n.endswith(('libhermes.so','libhermesvm.so')) for n in new.namelist()), 'No ARM64 Hermes runtime'
def config(path):
    s=command(a.tools/'aapt2','dump','resources',path)
    names=('gcm_defaultSenderId','google_app_id','google_api_key','google_storage_bucket','project_id')
    return tuple(re.search('string/'+n+r'\s*\n\s*\(\) "([^"]+)"',s).group(1) for n in names)
assert config(a.baseline)==config(a.apk),'Incorrect Firebase Android configuration'
if a.signed:
    v=command(a.tools/'apksigner','verify','--verbose','--print-certs',a.apk)
    pin='9256662745843deb6b4742ecfb495526408fdadef9c1fb45c67e982985c8fe12'
    assert 'Number of signers: 1' in v and f'certificate SHA-256 digest: {pin}' in v,'Wrong signer'
    assert 'Verified using v2 scheme (APK Signature Scheme v2): true' in v and 'Verified using v3 scheme (APK Signature Scheme v3): true' in v,'Missing release signature schemes'
    subprocess.run([str(a.tools/'zipalign'),'-c','-P','16','4',str(a.apk)],check=True)
print(f'Verified UniBix 1.4.2 Build 18: {a.apk.stat().st_size:,} bytes, ARM64, FUOYE client and Firebase match.')
print(hashlib.sha256(a.apk.read_bytes()).hexdigest())
