"""Build the site into this folder: python3 build.py

A post is a folder src/posts/<name>/ with
    post.json   title, summary, date, code (link, or empty), files (copied beside the page)
    body.html   the text; {{fig:NAME|caption}} places a figure from figures.json
    figures.json, and the files named in post.json
A post whose post.json has "page" is a finished page of its own: that file is served as it is, and
only title, summary and date are read, for the home page.
It is served at /<name>/. The home page lists every post, newest first.
"""
import datetime
import html
import json
import pathlib
import re
import shutil

ROOT = pathlib.Path(__file__).resolve().parent
SRC = ROOT / "src"
NAME = "Bruce Qiao"
ICON = ("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M2 14h4v-4h4V6h4V2' "
        "fill='none' stroke='%230b7480' stroke-width='2.5'/%3E%3C/svg%3E")
CONTACT = ('<a href="https://github.com/changheqiao">GitHub</a> · '
           '<a href="mailto:changheqiao@gmail.com">changheqiao@gmail.com</a>')


def page(title, about, kind, body):
    title, about = html.escape(title), html.escape(about)
    style = (SRC / "style.css").read_text(encoding="utf-8")
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{about}">
<meta name="author" content="{NAME}">
<meta property="og:type" content="{kind}">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{about}">
<link rel="icon" href="{ICON}">
<style>
{style}</style>
</head>
<body>
<main>
{body}</main>
</body>
</html>
"""


def place_figures(body, folder):
    source = folder / "figures.json"
    figures = json.loads(source.read_text(encoding="utf-8")) if source.exists() else {}
    count = 0

    def figure(match):
        nonlocal count
        count += 1
        name, caption = match.group(1), match.group(2)
        panels = figures[name]["panels"]
        rows = figures[name].get("rows", [])             # a label above each row of three panels
        cells = []
        for i, p in enumerate(panels):
            if rows and i % 3 == 0:
                cells.append(f'<div class="row">{html.escape(rows[i // 3])}</div>')
            head = f'<p class="head">{html.escape(p["head"])}</p>' if p["head"] else ""
            cells.append(f"<div>{head}{p['svg']}</div>")
        n = min(len(panels), 3)
        kind = "panels scroll" if n == 1 else f"panels n{n}" + (" keep" if rows else "")   # scroll, keep: sideways on a phone
        extra = ' tabindex="0"' if n == 1 or rows else ""
        return (f'<figure id="fig-{name}"><div class="{kind}"{extra}>{"".join(cells)}</div>'
                f"<figcaption><b>Figure {count}.</b> {caption}</figcaption></figure>")

    body = re.sub(r"\{\{fig:(\w+)\|(.*?)\}\}", figure, body, flags=re.S)
    assert "{{" not in body, folder
    return body


def build_post(folder):
    meta = json.loads((folder / "post.json").read_text(encoding="utf-8"))
    date = datetime.date.fromisoformat(meta["date"])
    meta |= {"name": folder.name, "shown": f"{date:%B} {date.year}"}
    if "page" in meta:
        out = ROOT / folder.name
        out.mkdir(exist_ok=True)
        shutil.copyfile(folder / meta["page"], out / "index.html")
        return meta
    body = place_figures((folder / "body.html").read_text(encoding="utf-8"), folder)
    links = []
    if "paper.pdf" in meta["files"]:
        links.append('<a class="btn" href="paper.pdf">Paper (PDF)</a>')
    if "code" in meta:
        links.append(f'<a class="btn" href="{meta["code"]}">Code</a>' if meta["code"]
                     else '<span class="btn">Code (coming soon)</span>')
    if 'id="cite"' in body:
        links.append('<a class="btn" href="#cite">Cite</a>')
    header = (f'<header>\n<h1>{html.escape(meta["title"])}</h1>\n<p class="dek">{html.escape(meta["summary"])}</p>\n'
              f'<p class="by"><a href="../">{NAME}</a> · {meta["shown"]}</p>\n<p class="links">{"".join(links)}</p>\n</header>\n')
    footer = f'\n<footer><p><a href="../">{NAME}</a> · {CONTACT}</p></footer>\n'
    out = ROOT / folder.name
    out.mkdir(exist_ok=True)
    (out / "index.html").write_text(page(meta["title"], meta["summary"], "article", header + body + footer), encoding="utf-8")
    for name in meta["files"]:
        shutil.copyfile(folder / name, out / name)
    return meta


def main():
    posts = [build_post(p.parent) for p in SRC.glob("posts/*/post.json")]
    posts.sort(key=lambda m: m["date"], reverse=True)
    items = "".join(
        f'<li><p class="when">{m["shown"]}</p><h3><a href="{m["name"]}/">{html.escape(m["title"])}</a></h3>'
        f'<p>{html.escape(m["summary"])}</p></li>\n' for m in posts)
    home = f'<header>\n<h1>{NAME}</h1>\n<p class="by">{CONTACT}</p>\n</header>\n<h2>Writing</h2>\n<ul class="posts">\n{items}</ul>\n'
    (ROOT / "index.html").write_text(page(NAME, f"{NAME}: research and writing.", "website", home), encoding="utf-8")
    (ROOT / ".nojekyll").write_text("")
    print(f"{len(posts)} post(s): " + ", ".join(m["name"] for m in posts))


if __name__ == "__main__":
    main()
