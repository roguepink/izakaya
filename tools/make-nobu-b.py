#!/usr/bin/env python3
"""大将ノブの声を「Bの声」で作り直す(ノブさん指示 2026-12-01・全部 B にそろえる)。

Bの声 = イレブンラボの「大将ノブ」を やさしい読み方(安定0.65・似せ具合0.75・スタイル0.15・速さ0.95)で作り、半音1つ高くしたもの。
設定の元は ~/.claude/koe-b/README.md と ~/.claude/scripts/koe-b.py(数字は変えない)。

使い方(Mac。mlx-whisper の入った Python で):
  ~/.local/venvs/ryokoshi/bin/python tools/make-nobu-b.py list            # 作る言葉と文字数だけ(お金はかからない)
  ~/.local/venvs/ryokoshi/bin/python tools/make-nobu-b.py make [id ...]   # まだ作っていない言葉を1こずつ作る(id を書けば その言葉を作り直す)
  ~/.local/venvs/ryokoshi/bin/python tools/make-nobu-b.py check [id ...]  # 聞き起こして 言葉と合っているか表に出す

作るもの
  ・いつもの決まり文句(js/config.js の OWNER_PHRASES・26こ)… id はそのまま(irasshai など)
  ・季節・行事などの言葉(docs/kotoba/final.json)… いつもの決まり文句と同じ言葉は作らない
置き場: ~/claude-work/izakaya-voice-raw/b/out/<id>.mp3(ノブさんの OK が出るまで 公開の置き場には入れない)

⚠ API キーは ~/.config/elevenlabs/(ノブさんが保存)。リポジトリに入れない・画面に出さない。
⚠ 使った量は ~/.claude/credit-log.md に書き、ノブさんに伝える。
"""
import difflib, importlib.util, json, re, subprocess, sys, time, urllib.error, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location('clone', ROOT / 'tools/make-nobu-clone.py')
C = importlib.util.module_from_spec(spec); spec.loader.exec_module(C)

OUT = Path.home() / 'claude-work/izakaya-voice-raw/b/out'
RAW = Path.home() / 'claude-work/izakaya-voice-raw/b/raw'
SETTINGS = {'stability': 0.65, 'similarity_boost': 0.75, 'style': 0.15, 'speed': 0.95, 'use_speaker_boost': True}
MODEL = 'eleven_v4'
SEMI = 1.0
HITO = Path.home() / '.claude/scripts/hito-pace.py'


def owner_items():
    s = (ROOT / 'js/config.js').read_text(encoding='utf-8')
    m = re.search(r'OWNER_PHRASES:\s*\[(.*?)\n  \]', s, re.S)
    return [{'id': i, 'text': t} for i, t in re.findall(r"id:\s*'([^']+)'[^}]*?say:\s*'([^']+)'", m.group(1))]


def items():
    own = owner_items()
    have = {C.norm(x['text']) for x in own}
    lib = [x for x in C.items() if C.norm(x['text']) not in have]
    return own + lib


def make_one(it):
    body = {'text': C.spoken(it['text']), 'model_id': MODEL, 'language_code': 'ja', 'voice_settings': SETTINGS}
    req = urllib.request.Request('https://api.elevenlabs.io/v1/text-to-speech/%s?output_format=mp3_44100_128' % C.voice(),
                                 headers={'xi-api-key': C.key(), 'Content-Type': 'application/json'}, data=json.dumps(body).encode())
    subprocess.run([sys.executable, str(HITO), '--wait'], check=False)
    for i in range(5):
        try:
            data = urllib.request.urlopen(req, timeout=120).read(); break
        except urllib.error.HTTPError as e:
            if e.code in (429, 500, 502, 503) and i < 4:
                time.sleep(5 * (i + 1)); continue
            raise
    RAW.mkdir(parents=True, exist_ok=True); OUT.mkdir(parents=True, exist_ok=True)
    src = RAW / (it['id'] + '.mp3'); src.write_bytes(data)
    f = 2 ** (SEMI / 12)
    af = ('asetrate=44100*%f,aresample=44100,atempo=%f,' % (f, 1 / f) +
          'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.08,areverse,'
          'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.15,areverse,loudnorm=I=-16:TP=-1.5:LRA=11')
    C.ffmpeg('-i', str(src), '-af', af, '-ar', '44100', '-ac', '1', '-b:a', '96k', str(OUT / (it['id'] + '.mp3')))
    return len(C.spoken(it['text']))


def cmd_make(ids=None, workers=3):
    from concurrent.futures import ThreadPoolExecutor
    L = items()
    todo = [x for x in L if x['id'] in ids] if ids else [x for x in L if not (OUT / (x['id'] + '.mp3')).exists()]
    if not todo:
        print('作るものはありません'); return
    u0, lim = C.used()
    print('はじめの使用量 %d / %d ・ 作る %d こ' % (u0, lim, len(todo)), flush=True)
    n = 0
    with ThreadPoolExecutor(workers) as ex:
        for k, c in enumerate(ex.map(make_one, todo), 1):
            n += c
            if k % 50 == 0:
                print('  %d こ できた' % k, flush=True)
    time.sleep(5)
    u1, _ = C.used()
    print('おわりの使用量 %d / %d ・ 今回 %d クレジット(%d 字)・ 残り %d' % (u1, lim, u1 - u0, n, lim - u1))


def cmd_list():
    L = items()
    print('作る言葉 %d こ(いつもの %d こ)・ 声にする文字 %d 字' % (len(L), len(owner_items()), sum(len(C.spoken(x['text'])) for x in L)))


def cmd_check(ids=None):
    import mlx_whisper
    bad = []
    for x in items():
        if ids and x['id'] not in ids:
            continue
        f = OUT / (x['id'] + '.mp3')
        if not f.exists():
            continue
        r = mlx_whisper.transcribe(str(f), path_or_hf_repo='mlx-community/whisper-large-v3-turbo', language='ja')
        heard = r['text'].strip()
        sc = difflib.SequenceMatcher(None, C.norm(C.spoken(x['text']).replace('たいしょう', '大将')), C.norm(heard)).ratio()
        mark = '○' if sc >= 0.8 else '？' if sc >= 0.6 else '△'
        if sc < 0.6:
            bad.append(x['id'])
        print('%s %-10s %-28s → %s (%.2f)' % (mark, x['id'], x['text'], heard, sc), flush=True)
    print('△(ずれ・言いまちがいの見こみ):', ' '.join(bad) or 'なし')


if __name__ == '__main__':
    a = sys.argv[1:]
    if not a or a[0] == 'list':
        cmd_list()
    elif a[0] == 'make':
        cmd_make(set(a[1:]) or None)
    elif a[0] == 'check':
        cmd_check(set(a[1:]) or None)
