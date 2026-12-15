#!/usr/bin/env python3
"""圣诞水晶球。用 Python 3.10+ 标准库在本地生成单张或一批贺卡。"""
from __future__ import annotations

import argparse
import base64
import csv
from functools import lru_cache
import io
import json
import math
from pathlib import Path, PureWindowsPath
import re
import struct
import sys
import wave

SKILL = Path(__file__).resolve().parents[1]
ASSETS = SKILL / "assets"
DEFAULT = {
    "recipient": "远方的朋友", "year": "2030",
    "note1": "愿窗前有灯，手边有热可可，",
    "note2": "而你有一整个冬天的好心情。",
    "greeting": "把一场小小的雪，寄给此刻的你。",
}
PICTURES = [("village", "点亮雪夜小镇"), ("snowman", "雪人的红围巾"),
            ("cocoa", "一杯热可可"), ("pine", "林间的星光")]
PHOTOS = ["photo" + str(i) for i in range(1, 5)]
ALTS = ["alt" + str(i) for i in range(1, 5)]
MEDIA = [*PHOTOS, "music", "opening"]
FIELDS = {*DEFAULT, *MEDIA, *ALTS}
LIMITS = {"recipient": 10, "year": 4, "note1": 17, "note2": 17, "greeting": 52,
          **{k: 22 for k in ALTS}}
MIME = {".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png",
        ".webp": "image/webp", ".wav": "audio/wav", ".mp3": "audio/mpeg",
        ".mp4": "video/mp4"}
MAX_BYTES = 64 * 1024 * 1024
SEPARATOR = "@@CARD_DATA@@"

def source(path: str) -> str:
    return (ASSETS / path).read_text(encoding="utf-8")

def embedded(mime: str, data: bytes) -> str:
    return "data:" + mime + ";base64," + base64.b64encode(data).decode("ascii")

def js_json(value) -> str:
    # 用户内容只作为 JSON 数据进入脚本。阻止闭合 script 标签和跨行转义。
    return (json.dumps(value, ensure_ascii=False, allow_nan=False, separators=(",", ":"))
            .replace("<", "\\u003c").replace(">", "\\u003e")
            .replace("\u2028", "\\u2028").replace("\u2029", "\\u2029"))

@lru_cache(maxsize=1)
def bells() -> str:
    """用基础波形合成四句钟琴和轻柔低音，收尾接到下一轮。"""
    rate, beat = 16000, 0.62
    period = round(rate * 32 * beat)
    sound = [0.0] * period
    def voice(when, midi, gain, bass=False):
        pi2 = 2 * math.pi
        w = pi2 * 440.0 * 2 ** ((midi - 69) / 12)
        start = round(when * beat * rate)
        length = 3.8 if bass else 2.85
        for j in range(int(length * rate)):
            t = j / rate
            if bass:
                env = min(1, t / .13, (length - t) / .58) * math.exp(-.85 * t)
                v = math.sin(w * t) + .18 * math.sin(w * 2 * t)
            else:
                env = min(1, t / .012, (length - t) / .27) * math.exp(-1.95 * t)
                bell = (.28 * math.sin(w * 2.007 * t) + .13 * math.sin(w * 3.02 * t)
                        + .06 * math.sin(w * 4.24 * t))
                v = math.sin(w * t) + bell * math.exp(-4.4 * t)
            sound[(start + j) % period] += gain * env * v
    harmony = [(50,57,66),(47,54,62),(43,50,59),(45,52,61),
               (50,57,64),(42,49,57),(43,50,59),(45,52,62)]
    for i, chord in enumerate(harmony):
        for j, note in enumerate(chord):
            voice(i * 4 + j * .57, note, (.18, .098, .07)[j], True)
    melody = [(0,74), (1.5,78), (2,81), (3.5,76), (4,78), (6,73), (7,74),
              (8,79), (9,78), (10.5,74), (12,76), (14.5,69), (15,73),
              (16,74), (17.5,81), (18,83), (19.5,81), (20,78), (21,76),
              (22.5,73), (24,71), (25,74), (26,78), (27.5,76), (29,74)]
    for t, note in melody:
        voice(t, note, .26 if t % 2 == 0 else .17)
    data = io.BytesIO()
    scale = 24000 / max(map(abs, sound))
    with wave.open(data, "wb") as track:
        track.setparams((1, 2, rate, 0, "NONE", "not compressed"))
        track.writeframes(struct.pack("<%dh" % period, *(round(x * scale) for x in sound)))
    return embedded("audio/wav", data.getvalue())

@lru_cache(maxsize=1)
def parts() -> tuple[str, str]:
    def asset(m):
        key = m[1]
        if key in ("backdrop", "envelope", "paper"):
            mime, item = "image/svg+xml", "art/" + key + ".svg"
        elif key in ("script", "numbers", "italic"):
            mime, item = "font/woff2", "vendor/" + key + ".woff2"
        else:
            raise ValueError("未知的内置资源")
        return 'url("' + embedded(mime, (ASSETS / item).read_bytes()) + '")'
    css = re.sub(r"@asset\((\w+)\)", asset, source("card.css") + "\n" + source("album.css"))
    code = "\n".join(source(n + ".js") for n in
                     ("materials", "tree", "globe", "album", "spiral", "card"))
    licenses = [(SKILL / "LICENSE").read_text(encoding="utf8")]
    for dep in ("three", "great-vibes", "cormorant-garamond"):
        licenses.append(dep + "\n" + source("vendor/" + dep + ".LICENSE.txt"))
    tokens = {
        "CSS": css, "THREE": re.sub("</script", lambda _: "<\\/script", source("vendor/three.min.js"), flags=re.I),
        "SCRIPT": '(function(CARD){\n"use strict";\n' + code + "\n})(" + SEPARATOR + ");",
        "LICENSES": re.sub("-{2,}", lambda m: " ".join(m[0]), "\n\n".join(licenses)),
    }
    page = re.sub(r"{{(\w+)}}", lambda m: tokens[m[1]], source("template.html"))
    prefix, suffix = page.split(SEPARATOR)
    return prefix, suffix

@lru_cache(maxsize=4)
def example(index: int) -> str:
    key = PICTURES[index][0]
    return embedded("image/svg+xml", (ASSETS / "art" / (key + ".svg")).read_bytes())

def media(root: Path, name: str, field: str) -> str:
    # 不接受网络地址、绝对路径、上级目录、设备文件或指向目录外的链接。
    part = PureWindowsPath(name)
    if (not part.parts or part.anchor or ".." in part.parts or ":" in name
            or any(k.endswith((" ", ".")) or re.fullmatch(
                r"(?i)(?:con|prn|aux|nul|conin\$|conout\$|(?:com|lpt)[0-9¹²³])(?:\..*)?", k)
                   for k in part.parts)):
        raise ValueError(field + " 仅接受配置目录内的相对路径")
    limit = root.resolve(strict=True)
    try:
        f = limit
        for piece in part.parts:
            f = f / piece
            if f.is_symlink() or (hasattr(f, "is_junction") and f.is_junction()):
                raise ValueError(field + " 不接受链接文件或目录")
        f = f.resolve(strict=True)
        if not f.is_relative_to(limit) or not f.is_file():
            raise ValueError(field + " 必须是配置目录内的普通文件")
        if not 0 < f.stat().st_size <= MAX_BYTES:
            raise ValueError(field + " 为空或超过 64 MiB")
        data = f.read_bytes()
    except (OSError, RuntimeError) as exc:
        raise ValueError(field + " 找不到或无法读取，请核对相对路径") from exc
    mime = MIME.get(f.suffix.lower(), "")
    kind = "video" if field == "opening" else "audio" if field == "music" else "image"
    valid = {
        "image/jpeg": data.startswith(b"\xff\xd8\xff"),
        "image/png": data.startswith(b"\x89PNG\r\n\x1a\n") and data[12:16] == b"IHDR",
        "image/webp": data[:4] == b"RIFF" and data[8:12] == b"WEBP",
        "audio/wav": data[:4] == b"RIFF" and data[8:12] == b"WAVE",
        "audio/mpeg": data.startswith(b"ID3") or (len(data) > 1 and data[0] == 255 and data[1] & 224 == 224),
        "video/mp4": data[4:8] == b"ftyp",
    }
    if not mime.startswith(kind + "/") or not valid.get(mime, False):
        raise ValueError(field + " 的类型或文件头不正确，请使用支持的格式")
    return embedded(mime, data)

def payload(row: dict, root: Path) -> dict:
    if not isinstance(row, dict) or set(row) - FIELDS:
        raise ValueError("有多余或未知字段，请按示例核对列名")
    opts = dict(DEFAULT)
    for key, value in row.items():
        if key == "year" and type(value) is int:
            value = str(value)
        if not isinstance(value, str):
            raise ValueError(key + " 应为文本")
        value = value.strip()
        if not value:
            continue
        if any(ord(c) < 32 or 0xD800 <= ord(c) <= 0xDFFF for c in value):
            raise ValueError(key + " 请使用单行有效文本")
        if len(value) > LIMITS.get(key, 480):
            raise ValueError(key + " 过长，上限为 " + str(LIMITS.get(key, 480)) + " 个字符")
        opts[key] = value
    if not re.fullmatch(r"[0-9]{4}", opts["year"]):
        raise ValueError("year 应填写四位年份")
    pictures = []
    for i, field in enumerate(PHOTOS):
        custom = field in opts
        title = ("第" + str(i + 1) + "张照片") if custom else PICTURES[i][1]
        pictures.append({"alt": opts.get(ALTS[i], title), "focus": [.5, .5, 1],
                         "src": media(root, opts[field], field) if custom else example(i)})
    return {
        "recipient": opts["recipient"], "year": opts["year"],
        "greeting": opts["greeting"], "note": [opts["note1"], opts["note2"]],
        "volume": .46, "photos": pictures,
        "music": media(root, opts["music"], "music") if "music" in opts else bells(),
        "opening": media(root, opts["opening"], "opening") if "opening" in opts else "",
    }

def build(row: dict, root: Path) -> str:
    head, tail = parts()
    return head + js_json(payload(row, root)) + tail

def maker() -> str:
    head, tail = parts()
    values = {"head": head, "tail": tail, "sample": payload({}, SKILL), "limits": LIMITS}
    return source("maker.html").replace("@@LOCAL_TEMPLATE@@", js_json(values))

def unique(pairs):
    record = {}
    for key, value in pairs:
        if key in record:
            raise ValueError("配置中有重复字段")
        record[key] = value
    return record

def rows_from(file: Path, batch: bool):
    with file.open("r", encoding="utf-8-sig", newline="") as stream:
        if batch and file.suffix.lower() == ".csv":
            reader = csv.DictReader(stream, strict=True)
            keys = reader.fieldnames
            if not keys or len(set(keys)) != len(keys) or set(keys) - FIELDS:
                raise ValueError("CSV 表头有重复、为空或存在未知列")
            rows = list(reader)
        else:
            obj = json.load(stream, object_pairs_hook=unique)
            if batch and not isinstance(obj, list):
                raise ValueError("批量 JSON 需要一个记录数组")
            rows = obj if batch else [obj]
    if not rows:
        raise ValueError("名单为空")
    return rows

def save(out: Path, stem: str, page: str) -> Path:
    data = page.encode("utf-8")
    for n in range(1, 100001):
        file = out / (stem + ("" if n == 1 else "-" + str(n)) + ".html")
        try:
            stream = file.open("xb")
        except FileExistsError:
            continue
        try:
            with stream:
                stream.write(data)
        except OSError:
            file.unlink(missing_ok=True)
            raise
        return file
    raise ValueError("已有同名文件过多，请换空目录")

def main():
    parser = argparse.ArgumentParser(description="在本机制作独立的互动圣诞水晶球网页，无需联网。")
    modes = parser.add_mutually_exclusive_group()
    modes.add_argument("--config", type=Path, help="单张 JSON 配置文件")
    modes.add_argument("--name", help="只指定称呼，其他内容用通用示例")
    modes.add_argument("--batch", type=Path, help="CSV 或 JSON 名单")
    modes.add_argument("--maker", action="store_true", help="导出离线填写工具")
    parser.add_argument("--out", type=Path, default=Path("cards"), help="输出目录，默认 cards")
    args = parser.parse_args()
    incoming = args.batch or args.config
    try:
        rows = rows_from(incoming, bool(args.batch)) if incoming else [{"recipient": args.name or ""}]
        root = incoming.resolve().parent if incoming else Path.cwd()
        args.out.mkdir(parents=True, exist_ok=True)
    except (ValueError, OSError, csv.Error) as exc:
        print("无法开始生成，检查文件、编码与目录。", exc if not isinstance(exc, OSError) else type(exc).__name__, file=sys.stderr)
        return 2
    success = 0
    for i, row in enumerate(rows, 1):
        try:
            if args.batch and (not isinstance(row, dict) or not isinstance(row.get("recipient"), str)
                               or not row["recipient"].strip()):
                raise ValueError("批量记录须填写 recipient，避免把空行当成收件人")
            page = maker() if args.maker else build(row, root)
            result = save(args.out, "maker" if args.maker else f"card-{i:03d}", page)
            print(f"第 {i} 项成功  {result.resolve()}")
            success += 1
        except (OSError, ValueError, KeyError) as exc:
            detail = type(exc).__name__ if isinstance(exc, OSError) else str(exc)
            print(f"第 {i} 项失败  {detail}", file=sys.stderr)
    print(f"成功 {success}，失败 {len(rows) - success}，输出目录 {args.out.resolve()}")
    return 0 if success == len(rows) else 1

if __name__ == "__main__":
    raise SystemExit(main())

