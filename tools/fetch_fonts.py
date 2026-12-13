#!/usr/bin/env python3
"""Scarica i font (subset latin) da Google Fonts e genera css/fonts.css con URL locali.
Uso: python3 tools/fetch_fonts.py   (serve solo se si vogliono cambiare i font)"""
import re, urllib.request, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/120.0 Safari/537.36"
API = ("https://fonts.googleapis.com/css2?family=Pinyon+Script"
       "&family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400&family=Italiana&display=swap")

def get(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA})).read()

css = get(API).decode()
out = []
for m in re.finditer(r"/\* (\S+) \*/\s*(@font-face \{.*?\})", css, re.S):
    subset, block = m.groups()
    if subset != "latin":
        continue
    url = re.search(r"url\((.*?)\)", block).group(1)
    fam = re.search(r"font-family: '(.*?)'", block).group(1)
    style = re.search(r"font-style: (\w+)", block).group(1)
    weight = re.search(r"font-weight: (\d+)", block).group(1)
    name = f"{fam.replace(' ', '-').lower()}-{style}-{weight}.woff2"
    (ROOT / "assets/fonts" / name).write_bytes(get(url))
    out.append(block.replace(url, f"../assets/fonts/{name}").replace("font-display: swap;", "font-display: swap;"))
(ROOT / "css/fonts.css").write_text("\n".join(out) + "\n")
print(len(out), "font scaricati")
