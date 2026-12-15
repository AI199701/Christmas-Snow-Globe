#!/usr/bin/env python3
"""用临时目录和非个人图形检查独立生成、批量隔离、缺件、重名与越界路径。"""
from pathlib import Path
import base64
import io
import json
import struct
import subprocess
import sys
import tempfile
import wave
import zlib

ROOT = Path(__file__).resolve().parents[1]
SKILL = ROOT / "skills" / "christmas-snow-globe"
SCRIPT = SKILL / "scripts" / "generate.py"
SAMPLES = SKILL / "examples"

def sample_png(r, g, b):
    def chunk(name, body):
        return struct.pack(">I", len(body)) + name + body + struct.pack(">I", zlib.crc32(name + body))
    width, height = 9, 7
    head = struct.pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0)
    data = (b"\0" + bytes((r, g, b)) * width) * height
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", head) + chunk(b"IDAT", zlib.compress(data)) + chunk(b"IEND", b"")

def sample_audio():
    out = io.BytesIO()
    with wave.open(out, "wb") as w:
        w.setparams((1, 2, 8000, 0, "NONE", "not compressed"))
        w.writeframes(b"\x00\x00" * 400)
    return out.getvalue()

def run(folder, *args, status=0):
    proc = subprocess.run([sys.executable, "-X", "utf8", str(SCRIPT), *args], cwd=folder,
                          stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
    assert proc.returncode == status, "生成器返回码不符合预期"
    return proc.stdout.decode("utf-8")

def read_page(file):
    page = file.read_text(encoding="utf-8")
    start = page.index('\n})({"recipient":') + len('\n})(')
    end = page.index(');</script>', start)
    assert "connect-src 'none'" in page
    assert "非商业使用许可" in page and "Three.js" in page
    assert "{{CSS}}" not in page and "@asset(" not in page
    return json.loads(page[start:end])

def raw(uri):
    return base64.b64decode(uri.split(",", 1)[1], validate=True)

def main():
    if not __debug__:
        raise SystemExit("请使用普通 Python 解释器运行，不要加 -O。")
    with tempfile.TemporaryDirectory() as tmp:
        root = Path(tmp) / "模拟名单"
        root.mkdir()
        run(root, "--config", SAMPLES / "card.json")
        first = root / "cards/card-001.html"
        assert read_page(first)["recipient"] == "小松果"
        run(root, "--config", SAMPLES / "card.json")
        assert first.read_bytes() == (root / "cards/card-001-2.html").read_bytes()
        print("单张与重复生成通过")
        for ext in ("csv", "json"):
            run(root, "--batch", SAMPLES / ("list." + ext), "--out", ext)
        for n in range(1, 4):
            item = f"card-{n:03d}.html"
            assert (root / "csv" / item).read_bytes() == (root / "json" / item).read_bytes()
        print("三条记录、两种名单格式和重名通过")
        files = [sample_png(11, 22, 33), sample_png(250, 22, 28), sample_png(17, 145, 62)]
        rows = []
        for i, data in enumerate(files):
            slot = "色块" + str(i) + ".png"
            (root / slot).write_bytes(data)
            rows.append({"recipient": "雪松", "greeting": "冰花" + str(i),
                         "photo" + str(i + 1): slot, "music": "安静.wav" if i == 0 else ""})
        tune = sample_audio()
        (root / "安静.wav").write_bytes(tune)
        (root.parent / "边界.png").write_bytes(files[0])
        (root / "错误.png").write_bytes(b"invalid")
        rows.extend([{"recipient": "云", "photo1": "不存在.jpg"},
                     {"recipient": "云", "photo2": "../边界.png"},
                     {"recipient": "云", "photo3": "错误.png"},
                     {"recipient": "../小屋", "greeting": "</script><b>雪</b>"}])
        (root / "名单.json").write_text(json.dumps(rows, ensure_ascii=False), encoding="utf-8-sig")
        report = run(root, "--batch", "名单.json", "--out", "逐张检查", status=1)
        assert "成功 4，失败 3" in report
        for i in range(3):
            assert "第 " + str(i + 4) + " 项失败  photo" + str(i + 1) in report
        output = root / "逐张检查"
        assert {p.name for p in output.iterdir()} == {f"card-{i:03d}.html" for i in (1, 2, 3, 7)}
        for i, data in enumerate(files):
            file = output / f"card-{i + 1:03d}.html"
            card = read_page(file)
            assert card["greeting"] == rows[i]["greeting"]
            assert raw(card["photos"][i]["src"]) == data
            assert (raw(card["music"]) == tune) == (i == 0)
            for j, other in enumerate(files):
                assert (base64.b64encode(other) in file.read_bytes()) == (i == j)
        last = output / "card-007.html"
        assert read_page(last)["greeting"] == rows[-1]["greeting"]
        assert b"</script><b>" not in last.read_bytes()
        print("中文路径、图文和音乐隔离、缺件、非图片、路径边界、输入转义通过")

if __name__ == "__main__":
    main()

