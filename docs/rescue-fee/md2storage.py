"""Chuyển markdown → Confluence storage XHTML.
Chạy: python3 md2storage.py <in.md> <out.xhtml>
Quy ước trong bảng: "!! " → hàng nhóm màu xanh, "!HL " → hàng bôi vàng, "<br>" → xuống dòng.
Anchor: "[[#ten]]" → điểm neo, "[[>ten::chữ]]" → link nhảy tới điểm neo.
"""
import html, re, sys

TD = 'style="text-align: left;vertical-align: top;"'


ANCHOR = '<ac:structured-macro ac:name="anchor"><ac:parameter ac:name="">{}</ac:parameter></ac:structured-macro>'


def anchors(s):
    """[[#ten]] → điểm neo; [[>ten::chữ]] → link nhảy tới điểm neo trong cùng trang."""
    s = re.sub(r'\[\[#([\w-]+)\]\]', lambda m: ANCHOR.format(m.group(1)), s)
    return re.sub(r'\[\[(?:>|&gt;)([\w-]+)::(.+?)\]\]',
                  r'<ac:link ac:anchor="\1"><ac:link-body>\2</ac:link-body></ac:link>', s)


def inline(s):
    s = anchors(html.escape(s, quote=False))
    s = re.sub(r'`([^`]+)`', r'<code>\1</code>', s)
    s = re.sub(r'\*\*([^*]+)\*\*', r'<strong>\1</strong>', s)
    s = re.sub(r'\[([^\]]+)\]\((https?://[^)]+)\)', r'<a href="\2">\1</a>', s)
    s = re.sub(r'&lt;(https?://[^&]+)&gt;', r'<a href="\1">\1</a>', s)
    return s


def block(lines):
    out, items = [], []
    for ln in lines + [None]:
        if ln is not None and ln.startswith('- '):
            items.append(ln[2:])
            continue
        if items:
            out.append('<ul>' + ''.join(f'<li>{inline(i)}</li>' for i in items) + '</ul>')
            items = []
        if ln is not None and ln.strip():
            out.append(f'<p>{inline(ln)}</p>')
    return ''.join(out)


def cell(text):
    return block([p.strip() for p in text.split('<br>')])


def split_row(line):
    return [c.strip() for c in line.strip().strip('|').split('|')]


def table(rows):
    header = split_row(rows[0])
    n = len(header)
    out = ['<table class="wrapped"><tbody><tr>']
    out += [f'<th {TD}><p><strong>{inline(h)}</strong></p></th>' for h in header]
    out.append('</tr>')
    for r in rows[2:]:
        cells = split_row(r)
        if len(cells) == 1 and cells[0].startswith('!! '):
            out.append(
                f'<tr><td class="highlight-#deebff" data-highlight-colour="#deebff" colspan="{n}" {TD}>'
                f'<p><strong><span style="color:var(--ds-icon-accent-blue,#1d7afc);">{inline(cells[0][3:])}</span></strong></p></td></tr>'
            )
            continue
        hl = ''
        if cells[0].startswith('!HL '):
            cells[0] = cells[0][4:]
            hl = 'class="highlight-#fffae6" data-highlight-colour="#fffae6" '
        out.append('<tr>' + ''.join(f'<td {hl}{TD}>{cell(c)}</td>' for c in cells) + '</tr>')
    out.append('</tbody></table>')
    return ''.join(out)


def convert(src):
    out, para, i = [], [], 0

    def flush():
        if para:
            out.append(block(para[:]))
            para.clear()

    while i < len(src):
        ln = src[i]
        if ln.startswith('```'):
            flush()
            lang = ln[3:].strip() or 'none'
            i += 1
            code = []
            while i < len(src) and not src[i].startswith('```'):
                code.append(src[i])
                i += 1
            i += 1
            out.append(
                f'<ac:structured-macro ac:name="code"><ac:parameter ac:name="language">{lang}</ac:parameter>'
                f'<ac:plain-text-body><![CDATA[{chr(10).join(code)}]]></ac:plain-text-body></ac:structured-macro>'
            )
        elif ln.startswith('!image:'):
            flush()
            out.append(f'<p><ac:image ac:width="900"><ri:attachment ri:filename="{html.escape(ln[7:].strip())}" /></ac:image></p>')
            i += 1
        elif ln.startswith('# '):
            flush()
            out.append(f'<h1>{inline(ln[2:])}</h1>')
            i += 1
        elif ln.startswith('## '):
            flush()
            out.append(f'<h2>{inline(ln[3:])}</h2>')
            i += 1
        elif ln.startswith('|'):
            flush()
            rows = []
            while i < len(src) and src[i].startswith('|'):
                rows.append(src[i])
                i += 1
            out.append(table(rows))
        elif not ln.strip():
            flush()
            i += 1
        else:
            if ln.startswith('- '):
                para.append(ln)
            else:
                flush()
                out.append(f'<p>{inline(ln)}</p>')
            i += 1
    flush()
    return ''.join(out)


if __name__ == '__main__':
    lines = open(sys.argv[1], encoding='utf-8').read().splitlines()
    open(sys.argv[2], 'w', encoding='utf-8').write(convert(lines))
