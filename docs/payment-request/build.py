"""Sinh storage XHTML cho 2 trang Confluence:
- b. Tạo đề nghị thanh toán (27010033)
- a. Duyệt thanh toán (27010042)
Chạy: python3 build.py  → tao-de-nghi-thanh-toan.storage.xhtml, duyet-thanh-toan.storage.xhtml
Quy ước: hàng sửa ở v.5 bôi vàng (#fffae6), câu chữ mới/sửa màu đỏ ({{...}}), hàng nhóm màu xanh.
"""
import html, re, os

HERE = os.path.dirname(os.path.abspath(__file__))
RED = 'color:var(--ds-background-accent-red-bolder,#c9372c);'
TD = 'style="text-align: left;vertical-align: top;"'
HL = 'class="highlight-#fffae6" data-highlight-colour="#fffae6"'
USER = '<ac:link><ri:user ri:userkey="2c9a8082975828380198df8d9bc20067" /></ac:link>'


class Raw(str):
    pass


ANCHOR = '<ac:structured-macro ac:name="anchor"><ac:parameter ac:name="">{}</ac:parameter></ac:structured-macro>'


def anchors(s):
    """[[#ten]] → điểm neo; [[>ten::chữ]] → link nhảy tới điểm neo trong cùng trang."""
    s = re.sub(r'\[\[#([\w-]+)\]\]', lambda m: ANCHOR.format(m.group(1)), s)
    return re.sub(r'\[\[(?:>|&gt;)([\w-]+)::(.+?)\]\]',
                  r'<ac:link ac:anchor="\1"><ac:link-body>\2</ac:link-body></ac:link>', s)


def fmt(s):
    s = anchors(html.escape(s, quote=False))
    s = re.sub(r'\{\{(.+?)\}\}', lambda m: f'<span style="{RED}">{m.group(1)}</span>', s)
    s = re.sub(r'\*\*(.+?)\*\*', r'<strong>\1</strong>', s)
    s = s.replace('[[ICON_EDIT]]', '<ac:image ac:thumbnail="true" ac:height="19"><ri:attachment ri:filename="image-2026-11-25_15-7-5.png" /></ac:image>')
    s = s.replace('[[ICON_APPROVE]]', '<ac:image ac:thumbnail="true" ac:width="20"><ri:attachment ri:filename="image-2026-11-25_17-44-45.png" /></ac:image>')
    return s


def blk(content):
    """content: str (dòng phân tách bằng \n) hoặc list[str|Raw]."""
    if isinstance(content, str):
        content = [content]
    out = []
    for item in content:
        if isinstance(item, Raw):
            out.append(str(item))
            continue
        lines = item.split('\n')
        i = 0
        while i < len(lines):
            ln = lines[i]
            if ln.startswith('- '):
                lis = []
                while i < len(lines) and (lines[i].startswith('- ') or lines[i].startswith('  - ')):
                    if lines[i].startswith('- '):
                        lis.append([fmt(lines[i][2:]), []])
                    else:
                        lis[-1][1].append(fmt(lines[i][4:]))
                    i += 1
                parts = []
                for text, sub in lis:
                    subhtml = ('<ul>' + ''.join(f'<li>{x}</li>' for x in sub) + '</ul>') if sub else ''
                    parts.append(f'<li>{text}{subhtml}</li>')
                out.append('<ul>' + ''.join(parts) + '</ul>')
                continue
            if ln.strip():
                out.append(f'<p>{fmt(ln)}</p>')
            i += 1
    return ''.join(out) or '<p><br /></p>'


def td(content, hl=False, colspan=None):
    cs = f' colspan="{colspan}"' if colspan else ''
    h = f' {HL}' if hl else ''
    return f'<td{h}{cs} {TD}><div class="content-wrapper">{blk(content)}</div></td>'


def th(text):
    return f'<th {TD}><p><strong>{fmt(text)}</strong></p></th>'


def row(cells, hl=False):
    return '<tr>' + ''.join(td(c, hl) for c in cells) + '</tr>'


def group(title, n):
    return (f'<tr><td class="highlight-#deebff" data-highlight-colour="#deebff" colspan="{n}" {TD}>'
            f'<p><strong><span style="color:var(--ds-icon-accent-blue,#1d7afc);">{fmt(title)}</span></strong></p></td></tr>')


def table(headers, rows, widths=None, width=None):
    cg = ''
    if widths:
        cg = '<colgroup>' + ''.join(f'<col style="width: {w}px;" />' for w in widths) + '</colgroup>'
    st = f' style="width: {width}px;"' if width else ''
    return (f'<table class="relative-table wrapped"{st}>{cg}<tbody><tr>' + ''.join(th(h) for h in headers) + '</tr>'
            + ''.join(rows) + '</tbody></table>')


def mini(headers, body):
    """Bảng nhỏ lồng trong ô. body: list các list cell (str)."""
    out = '<table class="wrapped"><tbody><tr>' + ''.join(f'<th><p>{fmt(h)}</p></th>' for h in headers) + '</tr>'
    for r in body:
        hl = False
        if r and r[0] == '!HL':
            hl, r = True, r[1:]
        h = f' {HL}' if hl else ''
        out += '<tr>' + ''.join(f'<td{h}>{blk(c)}</td>' for c in r) + '</tr>'
    return Raw(out + '</tbody></table>')


def code(lang, text):
    return Raw(f'<ac:structured-macro ac:name="code"><ac:parameter ac:name="language">{lang}</ac:parameter>'
               f'<ac:plain-text-body><![CDATA[{text.strip()}]]></ac:plain-text-body></ac:structured-macro>')


def revision(rows):
    out = []
    for date, ver, desc, hl in rows:
        h = f' {HL}' if hl else ''
        out.append(
            f'<tr><td{h} {TD}><div class="content-wrapper"><p><time datetime="{date}" /> </p></div></td>'
            f'<td{h} {TD}><p>{ver}</p></td>'
            f'<td{h} {TD}><div class="content-wrapper"><p>{USER} </p></div></td>'
            f'<td{h} {TD}>{blk(desc)}</td>'
            f'<td{h} {TD}><div class="content-wrapper"><p>{USER} </p></div></td></tr>')
    head = ''.join(th(x) for x in ['Date Time', 'Version', 'Created by', 'Description', 'Author by'])
    return ('<p><span style="font-size: 24.0px;letter-spacing: -0.01em;">Revision History</span></p>'
            '<table class="relative-table wrapped" style="width: 1359.0px;"><colgroup><col style="width: 147.0px;" />'
            '<col style="width: 94.0px;" /><col style="width: 231.0px;" /><col style="width: 602.0px;" /><col style="width: 283.0px;" />'
            f'</colgroup><tbody><tr>{head}</tr>' + ''.join(out) + '</tbody></table>')


def reference(excel_cell):
    return ('<h1>Reference</h1>' + table(['Name', 'Link'], [
        row(['Design', Raw('<p><a href="https://rsa-design-pi.vercel.app/#/payment-request-management">https://rsa-design-pi.vercel.app/#/payment-request-management</a></p>')]),
        row(['Query Export Excel', excel_cell]),
        row(['Tạm ứng', Raw('<p><ac:link><ri:page ri:content-title="n. Yêu cầu tạm ứng" /></ac:link></p>'
                            '<p><span style="' + RED + '">Luồng tạo yêu cầu tạm ứng, bảng rescue_advance_request</span></p>')], hl=True),
    ], widths=[154, 598], width=753))


def permission():
    roles = [('RSA_ADMIN', 'Toàn bộ quyền (Xem / Sửa / Xóa / Duyệt / Tạo)'),
             ('RSA_KT', 'Toàn bộ quyền (Xem / Sửa / Xóa / Duyệt / Tạo)'),
             ('RSA_DOISOAT', 'Toàn bộ quyền (Xem / Sửa / Xóa / Duyệt / Tạo)'),
             ('RSA_GIAMSAT', 'Chỉ xem'), ('RSA_OSA', 'Chỉ xem')]
    return '<h1>Permission</h1>' + table(['#', 'Vai trò', 'Quyền', 'Dữ liệu'],
                                         [row([str(i + 1), r, q, 'Toàn bộ dữ liệu']) for i, (r, q) in enumerate(roles)],
                                         widths=[40, 150, 360, 300], width=850)


SCREEN_HEAD = ['#', 'Field name', 'Component', 'Mandatory', 'Description', 'Data']
SCREEN_W = [45, 150, 130, 100, 800, 200]

# ----------------------------------------------------------------- SQL dùng chung
# ----------------------------------------------------------------- Quy ước dữ liệu
# Bảng mới: order_payment_request_payee (khối Khách hàng / Người tạm ứng)
# app_param mới: RESCUE_ADVANCE_ACCOUNT (tài khoản đã lưu của người tạm ứng)
# Trạng thái ĐNTT: 0 Từ chối, 1 Chờ phê duyệt, 2 Chờ thanh toán, 3 Đã thanh toán, 5 Nháp

STATUS_LIST = ('- Tất cả (Mặc định)\n- Chưa tạo (Chưa có bản ghi order_payment_request)\n- {{Nháp (5)}}\n'
               '- Chờ phê duyệt (1)\n- Chờ thanh toán (2)\n- Đã thanh toán (3)\n- Từ chối (0)')

SQL_ADV = """
-- Tạm ứng của 1 đơn (chỉ yêu cầu CONFIRMED)
select r.rescue_order_v2_id,
       -- Trừ khỏi khối Khách hàng
       coalesce(sum(r.actual_amount) filter (where r.purpose = 'refund_customer' and r.reimburse_by = 'accountant'), 0) as adv_refund,
       -- Trừ khỏi khối NCC
       coalesce(sum(r.actual_amount) filter (where r.purpose = 'pay_supplier'    and r.reimburse_by = 'accountant'), 0) as adv_supplier,
       -- Khối Người tạm ứng
       coalesce(sum(r.actual_amount) filter (where r.reimburse_by = 'accountant'), 0)                                as advancer_payable,
       -- Mục Chi phí > Tạm ứng (tất cả người hoàn ứng)
       coalesce(sum(r.actual_amount), 0)                                                                              as advance_total,
       string_agg(distinct r.reimburse_by, ',')                                                                       as reimburse_by_list
from rescue_advance_request r
where r.rescue_order_v2_id = :rescue_order_v2_id
  and r.status = 'CONFIRMED'
group by r.rescue_order_v2_id;
"""

SQL_LIST = """
with latest as (            -- Bản ghi ĐNTT mới nhất của mỗi đơn
  select distinct on (opr.rescue_order_v2_id) opr.*
  from order_payment_request opr
  order by opr.rescue_order_v2_id, opr.created_at desc, opr.id desc
),
first_rec as (              -- Bản ghi ĐNTT đầu tiên (Ngày tạo, Người tạo)
  select distinct on (opr.rescue_order_v2_id) opr.rescue_order_v2_id, opr.created_at, opr.created_by
  from order_payment_request opr
  order by opr.rescue_order_v2_id, opr.created_at asc, opr.id asc
),
adv as (
  select r.rescue_order_v2_id,
         sum(r.actual_amount) filter (where r.purpose = 'refund_customer' and r.reimburse_by = 'accountant') as adv_refund,
         sum(r.actual_amount) filter (where r.purpose = 'pay_supplier'    and r.reimburse_by = 'accountant') as adv_supplier,
         sum(r.actual_amount) filter (where r.reimburse_by = 'accountant')                                   as advancer_payable,
         string_agg(distinct r.reimburse_by, ',')                                                            as reimburse_by_list
  from rescue_advance_request r
  where r.status = 'CONFIRMED'
  group by r.rescue_order_v2_id
),
payee as (
  select p.order_payment_request_id,
         sum(p.amount) filter (where p.payee_type = 'CUSTOMER') as customer_amount,
         sum(p.amount) filter (where p.payee_type = 'ADVANCER') as advancer_amount
  from order_payment_request_payee p
  group by p.order_payment_request_id
)
select ro2.rescue_order_code,
       l.status,                                              -- null → Chưa tạo
       l.reject_reason,
       -- Chưa tạo: Tính từ đơn. Đã có bản ghi (kể cả Nháp): Đọc số đã lưu
       case when l.id is null then greatest(roc.total_amount  - coalesce(a.adv_supplier, 0), 0) else l.payment_amount       end as ncc_amount,
       case when l.id is null then greatest(roc.refund_amount - coalesce(a.adv_refund, 0), 0)   else coalesce(p.customer_amount, 0) end as customer_amount,
       case when l.id is null then coalesce(a.advancer_payable, 0)                               else coalesce(p.advancer_amount, 0) end as advancer_amount,
       a.reimburse_by_list,
       l.created_at as updated_at, l.created_by as updated_by,
       f.created_at, f.created_by
from rescue_order_v2 ro2
join rescue_order_charge roc on roc.rescue_order_v2_id = ro2.id
left join latest l    on l.rescue_order_v2_id = ro2.id
left join first_rec f on f.rescue_order_v2_id = ro2.id
left join adv a       on a.rescue_order_v2_id = ro2.id
left join payee p     on p.order_payment_request_id = l.id
where ro2.order_type = 'INTERNAL'
  and ro2.status in ('COMPLETED', 'CANCELLED')
  -- + Điều kiện tìm kiếm / lọc nâng cao
order by coalesce(l.created_at, ro2.created_at) desc;
"""

SQL_PENDING = """
select exists (
  select 1 from rescue_advance_request r
  where r.rescue_order_v2_id = :rescue_order_v2_id
    and r.status = 'PENDING'
) as has_pending_advance;
"""

SQL_LOCK = """
-- Đơn bị khóa tạo / hủy yêu cầu tạm ứng khi ĐNTT mới nhất đang ở 1, 2, 3
select coalesce(l.status in (1, 2, 3), false) as advance_locked
from (
  select opr.status
  from order_payment_request opr
  where opr.rescue_order_v2_id = :rescue_order_v2_id
  order by opr.created_at desc, opr.id desc
  limit 1
) l;
"""

SQL_ADVANCERS = """
-- Danh sách Đối tượng (người tạm ứng)
select ap.code as advancer_code, s.full_name
from app_param ap
left join staff s on s.username = ap.code
where ap.app_group = 'RESCUE_ADVANCE_USER'
  and ap.status = '1'
union
select r.advancer_code, s.full_name          -- Người đã tạm ứng cho đơn (kể cả đã ngưng cấu hình)
from rescue_advance_request r
left join staff s on s.username = r.advancer_code
where r.rescue_order_v2_id = :rescue_order_v2_id
  and r.status = 'CONFIRMED';

-- Tài khoản đã lưu của 1 đối tượng
select ap.code, ap.value::json ->> 'bank_name'      as bank_name,
                ap.value::json ->> 'account_number' as account_number,
                ap.value::json ->> 'account_name'   as account_name
from app_param ap
where ap.app_group = 'RESCUE_ADVANCE_ACCOUNT'
  and ap.status = '1'
  and ap.value::json ->> 'advancer_code' = :advancer_code;
"""

SQL_PAYEE_DDL = """
create table order_payment_request_payee (
  id                       bigserial primary key,
  order_payment_request_id bigint       not null,   -- FK order_payment_request.id
  rescue_order_v2_id       bigint       not null,
  payee_type               varchar(20)  not null,   -- CUSTOMER / ADVANCER
  advancer_code            varchar(100),            -- ADVANCER: app_param.code (RESCUE_ADVANCE_USER)
  amount                   numeric(18,0) not null,
  bank_name                varchar(255),
  account_number           varchar(50),
  account_name             varchar(255),
  note                     text,
  proof_file_ids           text,                    -- Chứng từ hoàn tiền / hoàn ứng: file_id, cách nhau dấu phẩy
  transfer_file_ids        text,                    -- CUSTOMER: Hình ảnh chuyển khoản
  created_at timestamp, created_by varchar(100),
  updated_at timestamp, updated_by varchar(100)
);
create index idx_oprp_request on order_payment_request_payee (order_payment_request_id);
"""


def data_logic_create():
    N = 4
    rows = [
        group('Bảng và cấu hình mới', N),
        row(['1', 'order_payment_request_payee (Bảng mới)', 'Lưu khối Khách hàng và khối Người tạm ứng của 1 ĐNTT',
             ['Mỗi đối tượng thụ hưởng 1 dòng:\n'
              '- payee_type = CUSTOMER: Khối Khách hàng (Tối đa 1 dòng)\n'
              '- payee_type = ADVANCER: Khối Người tạm ứng (Mỗi đối tượng thụ hưởng 1 dòng)\n'
              'Khối NCC giữ nguyên trên bảng cha order_payment_request (payment_amount và thông tin thụ hưởng trạm)\n'
              'Mỗi lần Lưu nháp / Trình duyệt tạo bản ghi order_payment_request mới thì sao chép lại toàn bộ dòng payee theo bản ghi mới',
              code('sql', SQL_PAYEE_DDL)]], hl=True),
        row(['2', 'app_param nhóm RESCUE_ADVANCE_ACCOUNT (Mới)', 'Tài khoản đã lưu của người tạm ứng',
             'Mỗi tài khoản 1 dòng:\n'
             '- app_group: RESCUE_ADVANCE_ACCOUNT\n'
             '- code: {advancer_code}_{account_number} (Không trùng trong nhóm)\n'
             '- value: JSON {"advancer_code", "bank_name", "account_number", "account_name"}\n'
             '- status: 1 Hoạt động / 0 Ngưng\n'
             'Ấn "Lưu tài khoản" trên màn:\n'
             '- Chưa có code → Insert dòng mới, status = 1\n'
             '- Đã có code → Update value'], hl=True),
        row(['3', 'Trạng thái ĐNTT', 'order_payment_request.status (app_param ORDER_PAYMENT_REQUEST_STATUS)',
             '- 0: Từ chối (REJECT)\n- 1: Chờ phê duyệt (PENDING_APPROVAL)\n- 2: Chờ thanh toán (PENDING_PAYMENT)\n'
             '- 3: Đã thanh toán (PAYMENT_COMPLETED)\n- {{5: Nháp (PAYMENT_COMPLETED_TEST). Sửa từ mã 4 thành mã 5 theo app_param}}\n'
             'Chưa tạo: Đơn chưa có bản ghi order_payment_request'], hl=True),

        group('Đọc dữ liệu', N),
        row(['4', 'Tạm ứng của đơn', 'rescue_advance_request',
             ['Chỉ lấy yêu cầu CONFIRMED (Đã tạm ứng)\n'
              'Chỉ khoản có Người hoàn ứng = Kế toán (reimburse_by = accountant) mới cộng vào khối Người tạm ứng và trừ khỏi khối Khách hàng / NCC\n'
              'Khoản có Người hoàn ứng = Khách hàng / Nhà cung cấp: Không trừ, không cộng. Đối tượng đó tự hoàn lại người tạm ứng',
              code('sql', SQL_ADV)]], hl=True),
        row(['5', 'Số tiền 3 khối', 'rescue_order_charge + Tạm ứng',
             'NCC = greatest(roc.total_amount − adv_supplier, 0)\n'
             'Khách hàng = greatest(roc.refund_amount − adv_refund, 0)\n'
             'Người tạm ứng = advancer_payable\n'
             'Ví dụ: total_amount 1.000.000, refund_amount 300.000, tạm ứng hoàn khách 200.000 (Kế toán), tạm ứng trả NCC 400.000 (Kế toán) → NCC 600.000, Khách hàng 100.000, Người tạm ứng 600.000'], hl=True),
        row(['6', 'Danh sách đơn', 'rescue_order_v2, rescue_order_charge, order_payment_request, order_payment_request_payee, rescue_advance_request',
             ['Chưa tạo ĐNTT: Số tiền tính từ đơn. Đã có bản ghi (kể cả Nháp): Đọc số đã lưu trên bản ghi mới nhất',
              code('sql', SQL_LIST)]], hl=True),
        row(['7', 'Đối tượng và tài khoản đã lưu', 'app_param, staff, rescue_advance_request',
             [code('sql', SQL_ADVANCERS)]], hl=True),

        group('Ghi dữ liệu', N),
        row(['8', 'Lưu nháp', 'order_payment_request, order_payment_request_payee',
             '- Insert order_payment_request: status = 5, payment_amount = Số tiền thanh toán NCC, các trường NCC như logic cũ\n'
             '- Insert order_payment_request_payee: 1 dòng CUSTOMER (Nếu Số tiền thanh toán khách hàng > 0) và các dòng ADVANCER theo Đối tượng thụ hưởng\n'
             '- Không validate bắt buộc, không khóa tạm ứng'], hl=True),
        row(['9', 'Trình duyệt', 'order_payment_request, order_payment_request_payee, rescue_advance_request',
             ['- Validate (Xem mục Validate khi Trình duyệt)\n'
              '- Insert order_payment_request: status = 1, payment_amount = Số tiền thanh toán NCC, created_at = now(), created_by = user đăng nhập\n'
              '- Insert order_payment_request_payee: Dòng CUSTOMER khi Số tiền thanh toán khách hàng > 0, các dòng ADVANCER theo Đối tượng thụ hưởng\n'
              '- Không cập nhật rescue_advance_request. Khóa tạm ứng tính theo trạng thái ĐNTT mới nhất:',
              code('sql', SQL_LOCK),
              'ĐNTT bị Từ chối (0) hoặc Nháp (5) → Mở khóa, OSA / ADMIN được tạo yêu cầu tạm ứng mới']], hl=True),
        row(['10', 'Sync', 'rescue_order_file, rescue_order_charge, rescue_advance_request, app_param',
             '- Kéo lại file từ rescue_order_file (Logic cũ)\n'
             '- Khối Khách hàng: Số tiền thanh toán = Số tiền còn phải hoàn. STK / Tên TK / Ngân hàng để trống cho người dùng nhập\n'
             '- Khối Người tạm ứng: Sinh 1 Đối tượng = advancer_code của yêu cầu CONFIRMED (Kế toán) đầu tiên, Tài khoản = Tài khoản đã lưu đầu tiên của người đó, Số tiền = advancer_payable'], hl=True),
    ]
    return ('<h1>{{Logic dữ liệu}}</h1>'.replace('{{', f'<span style="{RED}">').replace('}}', '</span>')
            + table(['#', 'Hạng mục', 'Bảng / Nguồn', 'Logic'], rows, widths=[40, 220, 260, 900], width=1425))


# ================================================================= TRANG 1: TẠO ĐNTT
def page_create():
    rev = revision([
        ('2025-09-11', 'v.1', 'Khởi tạo tài liệu', False),
        ('2026-05-11', 'v.2', 'Bổ sung thêm chức năng upload file Hóa đơn và File khác (Phục vụ Đề nghị thanh toán)\nĐiều chỉnh logic lấy dữ liệu file Hóa đơn và ĐNTT', False),
        ('2026-09-10', 'v.3', 'Sửa lại logic api lấy danh sách tạo ĐNTT và api tạo để nghị thanh toán', False),
        ('2026-11-25', 'v.4', 'Bổ sung thêm luồng đề nghị thanh toán cho người tạm ứng và khách hàng.', False),
        ('2026-12-03', 'v.5', 'Phần chỉnh sửa được bôi vàng, nội dung mới/sửa màu đỏ:\n'
                              '- Bổ sung chi tiết mục Khách hàng và mục Người tạm ứng (thay cho mục Tạm ứng)\n'
                              '- Sửa lại UI bộ lọc nâng cao và các trường thông tin trong bộ lọc\n'
                              '- Sửa lại các cột tiền trên danh sách: NCC, Khách hàng, Người tạm ứng, Người hoàn ứng\n'
                              '- Bổ sung header phân nhóm trong bảng Screen Description cho dễ xem\n'
                              '- Bổ sung cột Data và mục Logic dữ liệu: Bảng order_payment_request_payee, app_param RESCUE_ADVANCE_ACCOUNT, SQL danh sách và số tiền\n'
                              '- Sửa mã trạng thái Nháp từ 4 thành 5', True),
    ])

    flow = '<h1>Screen Description</h1><h2>Luồng màn hình</h2>' + table(
        ['#', 'Màn hình', 'Điều kiện vào', 'Hành động chính'], [
            row(['1', 'Danh sách đơn', 'Menu Quản lý thanh toán → Tạo đề nghị thanh toán', 'Tìm kiếm, xem danh sách đơn cần tạo ĐNTT']),
            row(['2', 'Sidebar Lọc nâng cao', 'Bấm nút "Nâng cao" trên màn Danh sách đơn', 'Lọc danh sách đề nghị thanh toán']),
            row(['3', 'Chi tiết đề nghị thanh toán', 'Bấm vào icon [[ICON_EDIT]] hoặc mã đơn\n{{Bấm icon Xem → Mở ở chế độ chỉ xem}}', 'Tạo / Sửa trực tiếp trên màn hình']),
            row(['4', '{{Modal Lịch sử đề nghị thanh toán}}', '{{Bấm icon Lịch sử trên danh sách hoặc nút "Lịch sử" trên Header}}', '{{Xem lịch sử các lần trình duyệt}}'], hl=True),
            row(['5', 'Modal Lịch sử thanh toán', 'Bấm "Lịch sử" trên mục Khách hàng', 'Xem lịch sử thanh toán của khách hàng']),
            row(['6', '{{Modal QR thanh toán}}', '{{Bấm "QR thanh toán" trên từng đối tượng thụ hưởng ở mục Người tạm ứng}}', '{{Quét QR để chuyển khoản hoàn ứng}}'], hl=True),
        ], widths=[40, 230, 330, 330], width=930)

    N = 6
    list_rows = [
        group('Thanh công cụ', N),
        row(['1', 'Thanh tìm kiếm', 'Search field', 'N',
             'Tìm kiếm theo mã đơn cứu hộ, biển số xe hoặc số điện thoại gặp sự cố của khách hàng. Tùy thuộc theo key mà người dùng chọn.\n'
             '{{UI: Dropdown chọn key (Mã đơn hàng / Biển số xe / Số điện thoại) gộp chung với ô nhập}}\n'
             'Cách tìm kiếm: Tìm kiếm tương tự\n'
             '{{Thao tác: Ấn Enter → Tìm kiếm giống nút "Tìm kiếm"}}',
             'Mã đơn cứu hộ: ro2.rescue_order_code\n'
             'Biển số xe: ro2.plate, không có thì v.vehicle_id\n'
             'Số điện thoại: ro2.rescuer_phone hoặc ro2.requester_phone\n'
             'So sánh: ilike \'%{từ khóa}%\'']),
        row(['2', 'Nút Nâng cao', 'Button', 'N/A',
             'Thao tác: Ấn nút "Nâng cao" → Mở Sidebar Lọc nâng cao\n'
             '{{Hiển thị badge số lượng điều kiện lọc đang khác mặc định (VD: Nâng cao 2)}}', '{{Đếm ở FE, không gọi API}}'], hl=True),
        row(['3', 'Nút Tìm kiếm', 'Button', 'N/A', 'Ấn nút "Tìm kiếm" → Tìm kiếm danh sách ĐNTT theo từ khóa đã nhập', '{{Gọi API danh sách (Xem Logic dữ liệu mục 6)}}']),
        row(['4', 'Nút Xóa lọc', 'Button', 'N/A',
             'Ấn nút "Xóa lọc" → Xóa từ khóa, đưa bộ lọc nâng cao về mặc định và tìm kiếm lại\n'
             '{{Disable khi chưa có từ khóa và chưa có điều kiện lọc nâng cao nào}}', ''], hl=True),
        row(['5', 'Nút Xuất Excel', 'Button', 'N/A', 'Ấn nút "Xuất Excel" → Xuất danh sách ở dưới theo format có sẵn (Xem ở Đính kèm)', 'Cùng điều kiện lọc với danh sách']),

        group('Sidebar Lọc nâng cao', N),
        row(['6', '{{Sidebar Lọc nâng cao}}', 'Sidebar', 'N/A',
             '{{Sidebar mở từ bên phải, tiêu đề "Lọc nâng cao", có icon X để đóng}}\n'
             '{{Các trường lọc xếp 1 cột, riêng Từ ngày - Đến ngày nằm trên cùng 1 dòng}}\n'
             '{{Bỏ bộ lọc "Tình trạng yêu cầu" trên UI (Trùng với Trạng thái ĐNTT)}}\n'
             'Thao tác:\n'
             '- Ấn nút "Áp dụng" → Đóng sidebar, tìm kiếm danh sách ĐNTT theo điều kiện đã chọn\n'
             '- Ấn nút "Xóa lọc" (trong sidebar) → Đưa các trường lọc về mặc định\n'
             '- {{Ấn icon X}} hoặc ấn ra ngoài Sidebar → Ẩn sidebar', ''], hl=True),
        row(['7', '{{File đính kèm}}', 'Select', 'N',
             '{{Đổi tên từ "Tình trạng hóa đơn" thành "File đính kèm"}}\n'
             'Giá trị:\n'
             '- Tất cả (Mặc định)\n- Chưa có file\n- Đã đủ file\n- Đã có hóa đơn\n- {{Đã có hình ảnh CK}}',
             'rescue_order_file (status = 1) của đơn:\n'
             '- Chưa có file: Không tồn tại file nào\n'
             '- Đã đủ file: Có support_file_type = 1 và có support_file_type in (3,4,5)\n'
             '- Đã có hóa đơn: Có support_file_type = 1\n'
             '- Đã có hình ảnh CK: Có support_file_type in (3,4,5)'], hl=True),
        row(['8', 'Trạng thái ĐNTT', 'Select', 'N', 'Giá trị:\n' + STATUS_LIST,
             'status của bản ghi order_payment_request mới nhất\nChưa tạo: Không có bản ghi'], hl=True),
        row(['9', '{{Từ ngày - Đến ngày}}', 'Date picker', 'N',
             'Thời gian tạo đề nghị thanh toán\n'
             '{{Định dạng: dd/mm/yyyy, 2 trường nằm trên cùng 1 dòng}}\n'
             'Mặc định: Đầu năm - Now()',
             'Ngày tạo bản ghi order_payment_request đầu tiên của đơn (first_rec.created_at)\n{{Đơn Chưa tạo: So với ro2.created_at}}'], hl=True),
        row(['10', '{{Loại đối tác cứu hộ}}', 'Select', 'N',
             '{{Đổi tên từ "Loại nhà cung cấp" thành "Loại đối tác cứu hộ"}}\n'
             'Giá trị:\n- Tất cả (Mặc định)\n- Nội bộ (INTERNAL)\n- {{Đối tác}} (THIRD_PARTY)\n- Quick Service (QUICK_SERVICE)',
             'partner.partner_type của đối tác thực hiện đơn'], hl=True),
        row(['11', '{{Đối tác cứu hộ}}', 'Select', 'N',
             '{{Đổi tên từ "Nhà cung cấp" thành "Đối tác cứu hộ"}}\nCho phép search like partner_name',
             'partner (status = 1)'], hl=True),
        row(['12', 'Trạm cứu hộ', 'Select', 'N', 'Cho phép search like station_name', 'rescue_station (status = 1)']),
        row(['13', 'Loại đơn', 'Select', 'N', 'Giá trị:\n- Tất cả (Mặc định)\n- Đơn lẻ\n- Đơn gói',
             'Đơn lẻ: order_type = INTERNAL and package_purchase is null\nĐơn gói: order_type = INTERNAL and package_purchase not null']),

        group('Danh sách đơn hàng', N),
        row(['14', 'Danh sách đơn hàng', 'Table', 'N/A', [
            'Lấy danh sách đơn cứu hộ với điều kiện:\n'
            '- order_type = INTERNAL and status in (COMPLETED, CANCELLED)\n'
            'Lưu ý: Trong bảng order_payment_request, mỗi khi sửa thông tin và submit hệ thống sẽ tạo 1 bản ghi mới. Cần lọc theo trạng thái mới nhất của ĐNTT\n'
            '{{Cột STT và Thao tác cố định bên trái khi cuộn ngang}}\n'
            'Thao tác:\n'
            '- Ấn icon Sửa [[ICON_EDIT]] → Chuyển sang màn hình Tạo / Chỉnh sửa đề nghị thanh toán\n'
            '- {{Ấn icon Xem → Mở Chi tiết đề nghị thanh toán ở chế độ chỉ xem (Không hiển thị Sync / Lưu nháp / Trình duyệt)}}\n'
            '- {{Ấn icon Lịch sử → Mở modal Lịch sử đề nghị thanh toán}}\n'
            '- Ấn vào Mã đơn cứu hộ → Mở Chi tiết đề nghị thanh toán',
            mini(['Trạng thái', 'Sửa (Tạo / Chỉnh sửa)', 'Xem', 'Lịch sử'], [
                ['Chưa tạo, Nháp', 'x (Tạo mới)', '{{x}}', '{{x}}'],
                ['Chờ phê duyệt', '', '{{x}}', '{{x}}'],
                ['Chờ thanh toán', 'x', '{{x}}', '{{x}}'],
                ['Đã thanh toán', '', '{{x}}', '{{x}}'],
                ['Từ chối', 'x', '{{x}}', '{{x}}'],
            ]),
            'Danh sách cột:',
            mini(['#', 'Cột', 'Mô tả', '{{Data}}'], [
                ['1', 'STT', '', ''],
                ['2', 'Thao tác', 'Sửa / Xem / Lịch sử', ''],
                ['3', 'Mã đơn hàng', 'Hiển thị kèm label Loại đơn (ĐƠN LẺ / ĐƠN GÓI)', 'ro2.rescue_order_code'],
                ['!HL', '4', 'Trạng thái', 'Chưa tạo, {{Nháp (5)}}, Chờ phê duyệt (1), Chờ thanh toán (2), Đã thanh toán (3), Từ chối (0)', 'latest.status'],
                ['5', 'Lý do từ chối', '', 'latest.reject_reason'],
                ['!HL', '6', 'Đơn vị cứu hộ', '{{Dòng 1: Tên đối tác}}\n{{Dòng 2: Số điện thoại đối tác}}', '{{partner.partner_name, partner.phone (Logic cũ lấy đối tác của đơn)}}'],
                ['!HL', '7', 'Trạm cứu hộ', '{{Dòng 1: Tên trạm}}\n{{Dòng 2: Số điện thoại trạm}}', '{{rescue_station.station_name, rescue_station.phone}}'],
                ['!HL', '8', '{{Phương tiện được cứu hộ}}', 'Dòng 1: Biển số\nDòng 2: Tên khách hàng | Số điện thoại', 'ro2.plate (hoặc vehicle.plate)\nro2.rescuer_name | ro2.rescuer_phone'],
                ['!HL', '9', '{{NCC}}', '{{Số tiền thanh toán cho nhà cung cấp}}\n{{Thay cho cột "Phí nhà cung cấp"}}', '{{Chưa tạo: greatest(roc.total_amount − adv_supplier, 0)}}\n{{Đã có bản ghi: latest.payment_amount}}'],
                ['!HL', '10', '{{Khách hàng}}', '{{Số tiền hoàn cho khách hàng}}\n{{Thay cho cột "Hoàn khách hàng"}}', '{{Chưa tạo: greatest(roc.refund_amount − adv_refund, 0)}}\n{{Đã có bản ghi: Tổng payee.amount (CUSTOMER)}}'],
                ['!HL', '11', '{{Người tạm ứng}}', '{{Số tiền hoàn ứng cho người tạm ứng}}\n{{Thay cho cột "Tạm ứng" (roc.advance_amount)}}', '{{Chưa tạo: advancer_payable}}\n{{Đã có bản ghi: Tổng payee.amount (ADVANCER)}}'],
                ['!HL', '12', '{{Người hoàn ứng}}', '{{Các giá trị khác nhau, phân tách bằng dấu phẩy: Kế toán, Khách hàng, Nhà cung cấp}}', '{{reimburse_by_list: distinct reimburse_by của yêu cầu tạm ứng CONFIRMED (accountant → Kế toán, customer → Khách hàng, supplier → Nhà cung cấp)}}'],
                ['13', 'Ngày cập nhật', 'Lấy theo bản ghi mới nhất', 'latest.created_at'],
                ['!HL', '14', '{{Người cập nhật}}', '{{Người tạo bản ghi mới nhất}}', '{{latest.created_by}}'],
                ['15', 'Ngày tạo', 'Lấy theo bản ghi đầu tiên được tạo ra của đơn cứu hộ', 'first_rec.created_at'],
                ['!HL', '16', '{{Người tạo}}', '{{Người tạo bản ghi đầu tiên}}', '{{first_rec.created_by}}'],
            ]),
            '{{Cột tiền: Hiển thị phân tách hàng nghìn. Bằng 0 → Hiển thị "—"}}',
        ], '{{Xem Logic dữ liệu mục 4, 5, 6}}'], hl=True),
    ]
    list_tbl = '<h2>Danh sách màn hình</h2><h3>Danh sách đơn và Lọc nâng cao</h3>' + table(SCREEN_HEAD, list_rows, SCREEN_W, 1425)

    detail_rows = [
        group('Header', N),
        row(['1', 'Header', 'Section', 'N/A', [
            '{{Header cố định trên cùng khi cuộn màn hình}}\n'
            'Thông tin bao gồm:\n'
            '- Mã đơn hàng {{(Kèm label Loại đơn ĐƠN LẺ / ĐƠN GÓI)}}\n'
            '- {{Trạng thái đề nghị}}\n'
            '- Điều phối viên',
            'Tab auto scroll section:\n'
            '- Thông tin đơn hàng\n'
            '- Nhà cung cấp\n'
            '- Khách hàng: {{Luôn hiển thị}}\n'
            '- Người tạm ứng: {{Luôn hiển thị}}\n'
            'Thao tác: Ấn vào tab → Tự động scroll xuống section tương ứng.',
            'Button:',
            mini(['Trạng thái', '{{Lịch sử}}', 'Quay lại', 'Sync', 'Lưu nháp', 'Trình duyệt'], [
                ['Chưa tạo, Nháp', '{{x}}', 'x', 'x', 'x', 'x'],
                ['Chờ thanh toán', '{{x}}', 'x', '', '', ''],
                ['Đã thanh toán', '{{x}}', 'x', '', '', ''],
                ['Từ chối', '{{x}}', 'x', '', '', ''],
                ['{{Chế độ chỉ xem (icon Xem)}}', '{{x}}', '{{x}}', '', '', ''],
            ]),
            'Thao tác:\n'
            '- {{Ấn "Lịch sử" → Mở modal Lịch sử đề nghị thanh toán (Cột: Thời gian tạo, Người tạo, Trạng thái, Lý do từ chối)}}\n'
            '- Ấn "Quay lại" → Chuyển về màn hình danh sách đơn và **giữ nguyên điều kiện lọc**\n'
            '- Ấn "Sync" → Tự động kéo dữ liệu lại từ rescue_order_file về ĐNTT (Logic cũ). {{Đồng thời auto fill mục Khách hàng và Người tạm ứng. Hiển thị hint: "Đã lấy thông tin từ đơn hàng."}}\n'
            '- Ấn "Lưu nháp" → Call api tạo nháp hoặc lưu nháp\n'
            '- Ấn "Trình duyệt" → Validate (Xem mục 6) → Call api tạo bản ghi ĐNTT\n'
            '- {{"Trình duyệt" bị disable khi đơn còn yêu cầu tạm ứng PENDING}}\n'
            '{{Lưu ý: UI hiện chưa có nút "Lưu nháp", cần design bổ sung}}',
        ], 'Mã đơn: ro2.rescue_order_code\nTrạng thái: latest.status\nĐiều phối viên: Logic cũ\n'
           '{{Lịch sử: Toàn bộ bản ghi order_payment_request của đơn, sắp xếp created_at desc (created_at, created_by, status, reject_reason)}}\n'
           '{{Ghi dữ liệu: Xem Logic dữ liệu mục 8, 9, 10}}'], hl=True),

        group('Thông tin đơn hàng', N),
        row(['2', 'Thông tin đơn hàng', 'Section', 'N/A', [
            'Mục này chỉ hiển thị các thông tin của đơn hàng. Không nhập gì.\nDanh sách thông tin:',
            mini(['Mục', 'Trường thông tin'], [
                ['Đơn hàng và dịch vụ', 'Mã đơn hàng: rescue_order_code\nMã gói: purchase_code\nDịch vụ: service_name (Nếu nhiều phân tách bằng dấu phẩy)\nLoại đơn:\n- Đơn lẻ: order_type = INTERNAL and package_purchase is null\n- Đơn gói: order_type = INTERNAL and package_purchase not null\nNguồn đơn: order_source'],
                ['Khách hàng và phương tiện', 'Khách hàng: rescuer_name\nSố điện thoại: rescuer_phone\nBiển số xe: plate\nLoại KH:\nTên KHDN: corporate_customer.name'],
                ['Địa điểm cứu hộ', 'Địa chỉ cứu hộ: address\nĐiểm kéo xe về: tow_destination\nSố km cứu hộ: rescue_distance'],
                ['!HL', 'Chi phí', 'Chi phí nhà cung cấp: roc.total_amount\n{{Khách hàng thanh toán}}:\n- Khách hàng cá nhân: roc.billable_total_amount\n- Khách hàng doanh nghiệp: roc.corp_billable_total_amount\n{{Tạm ứng: advance_total = Tổng actual_amount các yêu cầu tạm ứng CONFIRMED của đơn, mọi người hoàn ứng (Thay cho roc.advance_amount)}}'],
                ['!HL', 'Hình ảnh', 'rescue_order_file (Làm giống ADMIN)\n{{Chia 3 nhóm: Ảnh hiện trường, Ảnh xử lý cứu hộ, Ảnh kết quả}}\n{{Nút "Tải toàn bộ ảnh (n)" → Tải xuống toàn bộ ảnh. Disable khi chưa có ảnh}}'],
            ]),
        ], 'rescue_order_v2, rescue_order_charge, rescue_order_service, corporate_customer, rescue_order_file\n{{Tạm ứng: Xem Logic dữ liệu mục 4}}']),

        group('Nhà cung cấp', N),
        row(['3', 'Nhà cung cấp', 'Section', 'N/A', [
            'Hiển thị thông tin nhà cung cấp, trạm cứu hộ và cho phép nhập thông tin đề nghị thanh toán cho NCC.\n'
            'Thông tin nhà cung cấp và trạm cứu hộ:\n'
            '- Đối tác cứu hộ: partner_name\n'
            '- {{Mã số thuế: Mã số thuế đối tác}}\n'
            '- Biển số xe cứu hộ: ro2.rescue_vehicle_plate\n'
            '- Trạm cứu hộ: station_name\n'
            '- Số điện thoại: {{Số điện thoại trạm}}\n'
            '- {{Địa chỉ trạm}}\n'
            'Thông tin đề nghị thanh toán:',
            mini(['#', 'Trường thông tin', 'Bắt buộc', 'Mô tả'], [
                ['!HL', '1', 'Số tiền thanh toán', 'Y', 'Chỉ được nhập số, tự động phân tách đơn vị cấp nghìn.\nKhông nhập ký tự đặc biệt. Bắt buộc nhập\nMặc định = {{greatest(roc.total_amount − adv_supplier, 0)}}\n{{adv_supplier: Tạm ứng trả NCC, CONFIRMED, Người hoàn ứng = Kế toán}}\n{{Bằng 0 → Vẫn hiển thị mục để lưu hóa đơn}}'],
                ['2', 'Hạn thanh toán', 'Y', 'Chọn hạn thanh toán cho đơn cứu hộ.\nChỉ được chọn ngày lớn hơn hoặc bằng hiện tại.\nMặc định = +7 ngày'],
                ['3', 'Link hóa đơn', 'N', 'Nhập đường dẫn hóa đơn của đối tác xuất cho VETC.\nMặc định = dms_invoice.invoice_link'],
                ['4', 'Số hóa đơn', 'N', 'Nhập số hóa đơn của đối tác xuất cho VETC.\nMặc định = dms_invoice.invoice_code'],
                ['5', 'Số hợp đồng', 'N', ''],
                ['6', 'STK thụ hưởng', 'Y', 'Mặc định = Lấy dữ liệu trong rescue_station'],
                ['7', 'Tên tài khoản', 'Y', 'Mặc định = Lấy dữ liệu trong rescue_station'],
                ['8', 'Mã số thuế trạm', 'N', 'Mặc định = Lấy dữ liệu trong rescue_station'],
                ['!HL', '9', '{{Ngân hàng thụ hưởng}}', 'Y', '{{Mặc định = Lấy dữ liệu trong rescue_station}}'],
                ['10', 'Ghi chú', 'N', ''],
                ['11', 'File hóa đơn', 'N', 'Có 2 loại file:\n- File định dạng PDF hoặc Excel nói chung → Cho phép mở hoặc tải xuống\n- File dạng đường link (link_file is not null) → Cho phép mở file (Không thể xóa)\nMặc định = Lấy dữ liệu trong rescue_order_file với support_file_type = 1 và status = 1\nThao tác: Có thể upload thêm file theo ĐNTT'],
                ['!HL', '12', '{{Khác}}', 'N', '{{Đổi tên từ "File khác" thành "Khác"}}\nMặc định = Lấy dữ liệu trong rescue_order_file với support_file_type in (3,4,5) và status = 1\nThao tác: Có thể upload thêm file theo ĐNTT'],
            ]),
        ], 'partner, rescue_station, ro_dms_invoice, rescue_order_file\n{{Lưu: order_payment_request (payment_amount, payment_due_date, contract_number, thông tin thụ hưởng, file_others) như logic cũ}}']),

        group('Khách hàng', N),
        row(['4', 'Khách hàng', 'Section', 'N/A', [
            'Hiển thị thông tin khách hàng và cho phép nhập thông tin đề nghị thanh toán hoàn tiền cho khách hàng.\n'
            '{{Luôn hiển thị mục Khách hàng, không kiểm tra điều kiện (Kể cả khi Số tiền còn phải hoàn = 0)}}\n'
            '{{Tiêu đề mục: Hiển thị bên phải "Số tiền thanh toán {Số tiền thanh toán đang nhập}"}}\n'
            'Thông tin hiển thị:\n'
            '- Khách hàng\n'
            '- Số điện thoại\n'
            '- {{Số tiền: Số tiền còn phải hoàn}} (Kèm nút "Lịch sử")\n'
            '{{Thao tác: Ấn "Lịch sử" → Mở modal Lịch sử thanh toán (Cột: Thời gian, Loại, Phương thức, Số tiền, Trạng thái, Mã giao dịch)}}\n'
            'Thông tin đề nghị thanh toán:',
            mini(['#', 'Trường thông tin', 'Bắt buộc', 'Mô tả'], [
                ['!HL', '1', 'Số tiền thanh toán', 'Y', 'Chỉ được nhập số, tự động phân tách đơn vị cấp nghìn.\nKhông nhập ký tự đặc biệt. Bắt buộc nhập\nMặc định = {{Số tiền còn phải hoàn}}'],
                ['2', 'Số tài khoản', 'Y', 'Bắt buộc nhập'],
                ['3', 'Tên tài khoản', 'Y', 'Bắt buộc nhập'],
                ['4', 'Ngân hàng', 'Y', 'Bắt buộc nhập'],
                ['5', 'Ghi chú', 'N', ''],
                ['!HL', '6', '{{Chứng từ hoàn tiền}}', 'N', '{{Đổi tên từ "Chứng từ đi kèm"}}\n{{Upload nhiều file (Ảnh, PDF, Excel). Cho phép mở / tải xuống / xóa}}'],
                ['!HL', '7', 'Hình ảnh chuyển khoản', 'N', 'Mặc định = Lấy dữ liệu trong rescue_order_file với support_file_type in (4,5) và status = 1\nThao tác: Có thể upload thêm file theo ĐNTT\n{{Chỉ nhận file ảnh. Hiển thị thumbnail, ấn vào để xem ảnh lớn}}'],
            ]),
        ], '{{Khách hàng: ro2.rescuer_name}}\n{{Số điện thoại: ro2.rescuer_phone}}\n'
           '{{Số tiền còn phải hoàn = greatest(roc.refund_amount − adv_refund, 0)}}\n'
           '{{adv_refund: Tạm ứng hoàn khách, CONFIRMED, Người hoàn ứng = Kế toán}}\n'
           '{{Lịch sử thanh toán: rescue_order_payment + payment_transaction (state = SUCCESS) và rescue_advance_request CONFIRMED purpose = refund_customer}}\n'
           '{{Lưu: 1 dòng order_payment_request_payee, payee_type = CUSTOMER (amount, account_number, account_name, bank_name, note, proof_file_ids, transfer_file_ids)}}'], hl=True),

        group('Người tạm ứng', N),
        row(['5', '{{Người tạm ứng}}', 'Section', 'N/A', [
            '{{Đổi tên mục từ "Tạm ứng" thành "Người tạm ứng"}}\n'
            'Hiển thị thông tin lịch sử tạm ứng và cho phép nhập thông tin hoàn ứng.\n'
            '{{Luôn hiển thị mục Người tạm ứng, không kiểm tra điều kiện. Chưa có tạm ứng CONFIRMED → Bảng Lịch sử tạm ứng trống}}\n'
            '{{Tiêu đề mục: Hiển thị bên phải "Số tiền hoàn ứng {advancer_payable}"}}',
            '{{Lịch sử tạm ứng: Bảng các yêu cầu tạm ứng CONFIRMED của đơn}}',
            mini(['Cột', 'Dữ liệu'], [
                ['!HL', '{{Người tạm ứng}}', '{{staff.full_name theo advancer_code}}'],
                ['!HL', '{{Mục đích}}', '{{purpose: Hoàn cho khách (refund_customer) / Trả NCC (pay_supplier)}}'],
                ['!HL', '{{Người hoàn ứng}}', '{{reimburse_by: Kế toán (accountant) / Khách hàng (customer) / Nhà cung cấp (supplier)}}'],
                ['!HL', '{{Lý do}}', '{{note}}'],
                ['!HL', '{{Số yêu cầu}}', '{{requested_amount}}'],
                ['!HL', '{{Số thực chi}}', '{{actual_amount}}'],
                ['!HL', '{{Ủy nhiệm chi}}', '{{proof_file_id}}'],
            ]),
            '{{Đối tượng thụ hưởng:}}\n'
            '- {{Các khoản tạm ứng dồn về tài khoản thụ hưởng. Có thể thêm, sửa hoặc xóa đối tượng}}\n'
            '- {{Chưa có đối tượng → Hiển thị "Chưa có đối tượng thụ hưởng."}}\n'
            '{{Mỗi đối tượng hiển thị dạng thẻ: Ngân hàng, Số tài khoản, Tên tài khoản, Số tiền. Mỗi trường có nút Copy}}\n'
            '{{Thao tác trên thẻ:}}\n'
            '- {{Ấn "QR thanh toán" → Mở modal QR (Số tiền cần thanh toán, Ngân hàng, Số tài khoản, Nội dung = Mã đơn + Tên tài khoản). Disable khi chưa có Số tài khoản hoặc Số tiền}}\n'
            '- {{Ấn "Sửa" → Mở form chỉnh sửa (Xem bảng dưới). Ấn "Xong" → Đóng form}}\n'
            '- {{Ấn "Xóa" → Xóa đối tượng}}\n'
            '- {{Ấn "Thêm" → Thêm 1 đối tượng trống và mở form chỉnh sửa}}',
            mini(['#', 'Trường thông tin', 'Bắt buộc', 'Mô tả'], [
                ['!HL', '1', '{{Đối tượng}}', '{{Y}}', '{{Select có tìm kiếm}}\n{{Chọn đối tượng → Tự động điền tài khoản đã lưu đầu tiên của đối tượng}}'],
                ['!HL', '2', '{{Tài khoản thụ hưởng}}', '{{Y}}', '{{Select tài khoản đã lưu của đối tượng, hiển thị dạng Ngân hàng - Số tài khoản - Tên tài khoản}}\n{{Option "Điều chỉnh thông tin" → Mở form: Ngân hàng (Y, Select), Số tài khoản (Y), Tên tài khoản (Y) và nút "Lưu tài khoản"}}'],
                ['!HL', '3', '{{Số tiền}}', '{{Y}}', '{{Chỉ được nhập số}}'],
            ]),
            '{{Chứng từ hoàn ứng: Upload nhiều file (Ảnh, PDF, Excel). Cho phép mở / tải xuống / xóa}}',
        ], '{{Lịch sử tạm ứng: rescue_advance_request (status = CONFIRMED) join staff}}\n'
           '{{Số tiền hoàn ứng: advancer_payable (Chỉ Người hoàn ứng = Kế toán)}}\n'
           '{{Đối tượng: app_param RESCUE_ADVANCE_USER (status = 1) + Người đã tạm ứng cho đơn}}\n'
           '{{Tài khoản đã lưu: app_param RESCUE_ADVANCE_ACCOUNT}}\n'
           '{{Lưu tài khoản: Insert / update app_param RESCUE_ADVANCE_ACCOUNT}}\n'
           '{{Lưu ĐNTT: Mỗi đối tượng 1 dòng order_payment_request_payee, payee_type = ADVANCER (advancer_code, amount, bank_name, account_number, account_name, proof_file_ids)}}\n'
           '{{Xem Logic dữ liệu mục 1, 2, 7}}'], hl=True),

        group('Validate khi Trình duyệt', N),
        row(['6', '{{Validate Trình duyệt}}', 'Rule', 'N/A', [
            '{{Kiểm tra theo thứ tự, gặp lỗi → Dừng và hiển thị message màu đỏ phía dưới màn hình:}}',
            mini(['#', 'Điều kiện', 'Message'], [
                ['!HL', '1', '{{Đơn còn yêu cầu tạm ứng PENDING}}', '{{"Còn yêu cầu tạm ứng đang chờ xử lý."}}\n{{Đồng thời hiển thị cảnh báo: "Còn yêu cầu tạm ứng đang chờ xử lý. Chưa tạo được đề nghị thanh toán."}}'],
                ['!HL', '2', '{{Số tiền thanh toán khách hàng > 0 và thiếu Số tài khoản / Tên tài khoản / Ngân hàng}}', '{{"Nhập đủ số tiền thanh toán, số tài khoản, tên tài khoản và ngân hàng của khách hàng."}}'],
                ['!HL', '3', '{{Số tiền hoàn ứng (advancer_payable) > 0 và chưa có đối tượng thụ hưởng}}', '{{"Thêm ít nhất một đối tượng thụ hưởng."}}'],
                ['!HL', '4', '{{Có đối tượng thiếu Đối tượng / Tài khoản thụ hưởng / Số tiền}}', '{{"Chọn đối tượng, tài khoản thụ hưởng và nhập số tiền."}}'],
            ]),
            '{{Thành công:}}\n'
            '- {{Tạo bản ghi ĐNTT → Trạng thái Chờ phê duyệt (1)}}\n'
            '- {{Khóa mục Tạm ứng trên Chi tiết đơn cứu hộ (Không cho tạo / hủy yêu cầu tạm ứng)}}\n'
            '- {{Hiển thị: "Đã tạo đề nghị thanh toán cho các khối đang có số tiền."}}',
        ], [code('sql', SQL_PENDING), '{{Khóa tạm ứng: Xem Logic dữ liệu mục 9}}']], hl=True),
    ]
    detail_tbl = '<h3>Chi tiết đề nghị thanh toán</h3>' + table(SCREEN_HEAD, detail_rows, SCREEN_W, 1425)

    excel = Raw('<p><ac:link><ri:attachment ri:filename="message.txt" /></ac:link></p>')
    return rev + reference(excel) + permission() + flow + list_tbl + detail_tbl + data_logic_create()


# ================================================================= TRANG 2: DUYỆT
SQL_APPROVE = """
-- Phê duyệt (1 → 2), áp dụng cho bản ghi mới nhất
update order_payment_request
set status = 2, approved_at = now(), approved_by = :username
where id = :latest_id and status = 1;

-- Xác nhận thanh toán (2 → 3)
update order_payment_request
set status = 3, updated_at = now(), updated_by = :username
where id = :latest_id and status = 2;

-- Từ chối (1 → 0), áp dụng cho cả chứng từ (NCC + Khách hàng + Người tạm ứng)
update order_payment_request
set status = 0, reject_reason = :reject_reason, updated_at = now(), updated_by = :username
where id = :latest_id and status = 1;
"""

SQL_APPROVE_LIST = """
with latest as (
  select distinct on (opr.rescue_order_v2_id) opr.*
  from order_payment_request opr
  order by opr.rescue_order_v2_id, opr.created_at desc, opr.id desc
),
payee as (
  select p.order_payment_request_id,
         sum(p.amount) filter (where p.payee_type = 'CUSTOMER') as customer_amount,
         sum(p.amount) filter (where p.payee_type = 'ADVANCER') as advancer_amount
  from order_payment_request_payee p
  group by p.order_payment_request_id
)
select ro2.rescue_order_code, l.status, l.reject_reason,
       l.payment_amount                   as ncc_amount,
       coalesce(p.customer_amount, 0)     as customer_amount,
       coalesce(p.advancer_amount, 0)     as advancer_amount,
       l.payment_due_date,
       case when ro2.corporate_customer_id is not null then 'Doanh nghiệp' else 'Cá nhân' end as customer_type,
       ro2.rescue_distance
from latest l
join rescue_order_v2 ro2 on ro2.id = l.rescue_order_v2_id
left join payee p on p.order_payment_request_id = l.id
where l.status in (0, 1, 2, 3)          -- Không hiển thị Nháp (5)
  -- + Điều kiện tìm kiếm / lọc nâng cao
order by l.created_at desc;
"""


def data_logic_approve():
    N = 4
    rows = [
        group('Đọc dữ liệu', N),
        row(['1', 'Danh sách duyệt', 'order_payment_request, order_payment_request_payee, rescue_order_v2',
             ['Chỉ lấy đơn có bản ghi ĐNTT mới nhất ở trạng thái 0, 1, 2, 3 (Không lấy Nháp 5)\n'
              'Số tiền 3 cột đọc từ số đã lưu trên ĐNTT, không tính lại từ đơn',
              code('sql', SQL_APPROVE_LIST)]], hl=True),
        row(['2', 'Người hoàn ứng', 'rescue_advance_request',
             'distinct reimburse_by của yêu cầu CONFIRMED của đơn, phân tách bằng dấu phẩy\n'
             'accountant → Kế toán, customer → Khách hàng, supplier → Nhà cung cấp'], hl=True),
        group('Ghi dữ liệu', N),
        row(['3', 'Phê duyệt / Từ chối / Xác nhận thanh toán', 'order_payment_request',
             ['Cập nhật bản ghi ĐNTT mới nhất của đơn. Từ chối áp dụng cho cả chứng từ\n'
              'Thao tác hàng loạt: Chỉ cập nhật bản ghi đúng trạng thái nguồn, bỏ qua bản ghi khác',
              code('sql', SQL_APPROVE),
              'Sau khi cập nhật:\n'
              '- Từ chối (0) → Mở khóa tạm ứng trên đơn, OSA / ADMIN được tạo yêu cầu tạm ứng mới\n'
              '- Đã thanh toán (3) → Khoản tạm ứng của đơn không còn tính vào "Số tiền tạm ứng chưa được thanh toán" → Số dư người tạm ứng tăng lại']], hl=True),
    ]
    return ('<h1><span style="' + RED + '">Logic dữ liệu</span></h1>'
            + table(['#', 'Hạng mục', 'Bảng / Nguồn', 'Logic'], rows, widths=[40, 220, 260, 900], width=1425))


def page_approve():
    rev = revision([
        ('2025-09-11', 'v.1', 'Khởi tạo tài liệu', False),
        ('2026-11-25', 'v.4', 'Bổ sung thêm luồng đề nghị thanh toán cho người tạm ứng và khách hàng.', False),
        ('2026-12-03', 'v.5', 'Phần chỉnh sửa được bôi vàng, nội dung mới/sửa màu đỏ:\n'
                              '- Bổ sung chi tiết mục Khách hàng và mục Người tạm ứng (Chế độ chỉ xem)\n'
                              '- Sửa lại UI bộ lọc nâng cao và các trường thông tin trong bộ lọc, key tìm kiếm\n'
                              '- Sửa lại các cột trên danh sách duyệt (Tách 3 cột NCC / Khách hàng / Người tạm ứng) và thao tác hàng loạt\n'
                              '- Bổ sung header phân nhóm trong bảng Screen Description cho dễ xem\n'
                              '- Bổ sung cột Data và mục Logic dữ liệu', True),
    ])

    flow = '<h1>Screen Description</h1><h2>Luồng màn hình</h2>' + table(
        ['#', 'Màn hình', 'Điều kiện vào', 'Hành động chính'], [
            row(['1', 'Danh sách đơn', 'Menu Quản lý thanh toán → Duyệt đề nghị thanh toán', 'Duyệt / Từ chối / Xác nhận thanh toán']),
            row(['2', 'Sidebar Lọc nâng cao', 'Bấm nút "Nâng cao" trên màn Danh sách đơn', 'Lọc danh sách đề nghị thanh toán']),
            row(['3', 'Modal Lịch sử đề nghị thanh toán', 'Bấm icon Lịch sử trên Danh sách đơn hoặc nút "Lịch sử" trên Header', 'Xem lịch sử các lần trình duyệt']),
            row(['4', 'Chi tiết đề nghị thanh toán', 'Bấm vào icon {{Xem}} hoặc mã đơn', '{{Xem chi tiết ĐNTT (Chế độ chỉ xem)}}'], hl=True),
            row(['5', 'Modal Từ chối đề nghị thanh toán', 'Bấm "Từ chối" khi đơn đang Chờ phê duyệt', 'Nhập lý do từ chối']),
            row(['6', 'Modal Lịch sử thanh toán', 'Bấm "Lịch sử" trên mục Khách hàng', 'Xem lịch sử thanh toán của khách hàng']),
            row(['7', '{{Modal QR thanh toán}}', '{{Bấm "QR thanh toán" trên từng đối tượng thụ hưởng ở mục Người tạm ứng}}', '{{Quét QR để chuyển khoản hoàn ứng}}'], hl=True),
        ], widths=[40, 230, 330, 330], width=930)

    N = 6
    list_rows = [
        group('Thanh công cụ', N),
        row(['1', 'Thanh tìm kiếm', 'Search field', 'N',
             '{{UI: Dropdown chọn key gộp chung với ô nhập}}\n'
             'Cách tìm kiếm: Tìm kiếm tương tự\n'
             '{{Key tìm kiếm: Mã đơn hàng, Mã số thuế, Hóa đơn, Biển số xe}}\n'
             '{{Bỏ key Số điện thoại trên màn Duyệt}}\n'
             '{{Thao tác: Ấn Enter → Tìm kiếm giống nút "Tìm kiếm"}}',
             'Mã đơn hàng: ro2.rescue_order_code\n'
             '{{Mã số thuế: Mã số thuế trạm lưu trên ĐNTT mới nhất}}\n'
             '{{Hóa đơn: Số hóa đơn lưu trên ĐNTT mới nhất}}\n'
             'Biển số xe: ro2.plate, không có thì v.vehicle_id\n'
             'So sánh: ilike \'%{từ khóa}%\''], hl=True),
        row(['2', 'Nút Nâng cao', 'Button', 'N/A',
             'Thao tác: Ấn nút "Nâng cao" → Mở Sidebar Lọc nâng cao\n'
             '{{Hiển thị badge số lượng điều kiện lọc đang khác mặc định}}', '{{Đếm ở FE}}'], hl=True),
        row(['3', 'Nút Tìm kiếm', 'Button', 'N/A', 'Ấn nút "Tìm kiếm" → Tìm kiếm danh sách ĐNTT theo từ khóa đã nhập', '{{Xem Logic dữ liệu mục 1}}']),
        row(['4', 'Nút Xóa lọc', 'Button', 'N/A',
             'Ấn nút "Xóa lọc" → Xóa từ khóa, đưa bộ lọc nâng cao về mặc định và tìm kiếm lại\n'
             '{{Disable khi chưa có từ khóa và chưa có điều kiện lọc nâng cao nào}}', ''], hl=True),
        row(['5', 'Nút Xuất Excel', 'Button', 'N/A',
             'Ấn nút "Xuất Excel" → Xuất danh sách ở dưới theo format có sẵn\n'
             '{{Cột xuất: Mã đơn hàng, Trạng thái, Lý do từ chối, Nhà cung cấp, Biển số xe cứu hộ, Dòng xe, Hãng xe, Phân loại KH, Khoảng cách cứu hộ, NCC, Khách hàng, Người tạm ứng, Người hoàn ứng, Hạn đi tiền, Ngày tạo, Người tạo}}',
             'Cùng điều kiện lọc với danh sách'], hl=True),
        row(['6', 'Nút Theo đối tác', 'Button', 'N/A', 'Logic như cũ', '']),

        group('Sidebar Lọc nâng cao', N),
        row(['7', '{{Sidebar Lọc nâng cao}}', 'Sidebar', 'N/A',
             '{{Sidebar mở từ bên phải, tiêu đề "Lọc nâng cao", có icon X để đóng}}\n'
             '{{Các trường lọc xếp 1 cột, riêng 4 trường ngày chia 2 cột}}\n'
             'Thao tác:\n'
             '- Ấn nút "Áp dụng" → Đóng sidebar, tìm kiếm danh sách ĐNTT theo điều kiện đã chọn\n'
             '- Ấn nút "Xóa lọc" (trong sidebar) → Đưa các trường lọc về mặc định\n'
             '- {{Ấn icon X}} hoặc ấn ra ngoài Sidebar → Ẩn sidebar\n'
             '{{Bỏ bộ lọc "Tình trạng hóa đơn" trên màn Duyệt}}', ''], hl=True),
        row(['8', '{{Trạng thái}}', 'Select', 'N',
             '{{Đổi tên từ "Trạng thái ĐNTT" thành "Trạng thái"}}\n'
             'Giá trị:\n- Tất cả\n- Chờ phê duyệt (1) {{(Mặc định)}}\n- Chờ thanh toán (2)\n- Đã thanh toán (3)\n- Từ chối (0)',
             'latest.status\n{{Tất cả = status in (0, 1, 2, 3)}}'], hl=True),
        row(['9', '{{Loại KH}}', 'Select', 'N',
             '{{Bộ lọc mới}}\nGiá trị:\n- {{Tất cả (Mặc định)}}\n- {{Cá nhân}}\n- {{Doanh nghiệp}}',
             '{{Doanh nghiệp: ro2.corporate_customer_id is not null}}\n{{Cá nhân: ro2.corporate_customer_id is null}}'], hl=True),
        row(['10', 'Loại đơn', 'Select', 'N', 'Giá trị:\n- Tất cả (Mặc định)\n- Đơn lẻ\n- Đơn gói',
             'Đơn lẻ: order_type = INTERNAL and package_purchase is null\nĐơn gói: order_type = INTERNAL and package_purchase not null']),
        row(['11', 'Trạm cứu hộ', 'Select', 'N', 'Cho phép search like station_name', 'rescue_station (status = 1)']),
        row(['12', 'Nhà cung cấp', 'Select', 'N', 'Cho phép search like partner_name', 'partner (status = 1)']),
        row(['13', '{{Loại đối tác cứu hộ}}', 'Select', 'N',
             '{{Trên UI đang ghi "Loại NCC/dịch vụ" → Đổi thành "Loại đối tác cứu hộ", giống màn Tạo ĐNTT}}\n'
             'Giá trị:\n- Tất cả (Mặc định)\n- Nội bộ (INTERNAL)\n- Đối tác (THIRD_PARTY)\n- Quick Service (QUICK_SERVICE)',
             'partner.partner_type của đối tác thực hiện đơn'], hl=True),
        row(['14', '{{Doanh nghiệp}}', 'Select', 'N',
             '{{Bộ lọc mới}}\n{{Cho phép search like tên doanh nghiệp}}',
             '{{corporate_customer (Lọc theo ro2.corporate_customer_id)}}'], hl=True),
        row(['15', '{{Từ ngày - Đến ngày}}', 'Date picker', '{{Y}}',
             'Thời gian tạo đề nghị thanh toán\n{{Định dạng: dd/mm/yyyy. Bắt buộc chọn}}\nMặc định: Đầu năm - Now()',
             'Ngày tạo bản ghi order_payment_request đầu tiên của đơn'], hl=True),
        row(['16', '{{Ngày tạo đơn từ - Ngày tạo đơn đến}}', 'Date picker', 'N',
             'Thời gian tạo đơn cứu hộ\n{{Định dạng: dd/mm/yyyy. Mặc định để trống}}', 'ro2.created_at'], hl=True),

        group('Danh sách đơn hàng', N),
        row(['17', 'Danh sách đơn hàng', 'Table', 'N/A', [
            'Lấy danh sách đơn cứu hộ với điều kiện:\n'
            '- order_type = INTERNAL and status in (COMPLETED, CANCELLED)\n'
            '- {{Đã có ĐNTT, bản ghi mới nhất ở trạng thái 0, 1, 2, 3 (Không hiển thị Nháp)}}\n'
            'Lưu ý: Trong bảng order_payment_request, mỗi khi sửa thông tin và submit hệ thống sẽ tạo 1 bản ghi mới. Cần lọc theo trạng thái mới nhất của ĐNTT\n'
            'Thao tác:\n'
            '- Ấn vào Mã đơn hàng → {{Mở Chi tiết đề nghị thanh toán (Chế độ chỉ xem)}}\n'
            '- Ấn icon Lịch sử → Mở modal Lịch sử đề nghị thanh toán\n'
            '- {{Ấn icon Xem → Mở Chi tiết đề nghị thanh toán (Chế độ chỉ xem)}}\n'
            '- Ấn icon Phê duyệt [[ICON_APPROVE]] → Chuyển trạng thái đề nghị thanh toán sang trạng thái tiếp theo (Tùy theo trạng thái hiện tại: 1 → 2, 2 → 3)\n'
            '- Ấn icon Từ chối → Mở modal Từ chối đề nghị thanh toán\n'
            '- Ấn icon In phiếu → Mở ra cửa sổ in "PHIẾU ĐỀ NGHỊ THANH TOÁN" trên Chrome\n'
            '{{Sau mỗi thao tác: Hiển thị thông báo màu xanh phía trên thanh công cụ (VD: "Đã chuyển 3 đơn sang Chờ thanh toán.")}}',
            mini(['Trạng thái', 'Lịch sử', 'Xem', 'Phê duyệt', 'Từ chối', 'In'], [
                ['Chờ phê duyệt (1)', 'x', 'x', 'x', 'x', 'x'],
                ['!HL', 'Chờ thanh toán (2)', 'x', 'x', 'x', '', 'x'],
                ['!HL', 'Đã thanh toán (3)', 'x', 'x', '', '', 'x'],
                ['Từ chối (0)', 'x', 'x', '', '', 'x'],
            ]),
            '{{Thao tác nhiều bản ghi:}}\n'
            '- {{Checkbox đầu dòng để chọn bản ghi. Checkbox trên header → Chọn / bỏ chọn toàn bộ bản ghi trong trang}}\n'
            '- {{Các nút thao tác hàng loạt nằm ở chân bảng, bên trái phân trang}}\n'
            '- {{Chưa chọn bản ghi mà ấn thao tác → "Chọn ít nhất một đơn trong danh sách."}}\n'
            '- {{Chỉ xử lý các bản ghi đúng trạng thái, bỏ qua bản ghi không hợp lệ}}',
            mini(['Thao tác', 'Bản ghi hợp lệ', 'Kết quả'], [
                ['!HL', '{{Tải file đính kèm}}', '{{Tất cả}}', '{{Tải file đính kèm của các đơn đã chọn}}'],
                ['!HL', '{{Phê duyệt}}', '{{Chờ phê duyệt (1)}}', '{{1 → 2}}\n{{Không có bản ghi hợp lệ → "Chỉ thao tác với đơn đang Chờ phê duyệt."}}'],
                ['!HL', '{{Từ chối}}', '{{Chờ phê duyệt (1)}}', '{{Mở modal Từ chối, áp dụng cho các đơn hợp lệ → 0}}'],
                ['!HL', '{{Xác nhận thanh toán}}', '{{Chờ thanh toán (2)}}', '{{2 → 3 (Logic cũ)}}\n{{Không có bản ghi hợp lệ → "Chỉ xác nhận thanh toán với đơn đang Chờ thanh toán."}}'],
            ]),
            'Danh sách cột:',
            mini(['#', 'Cột', 'Mô tả', '{{Data}}'], [
                ['!HL', '1', '{{Checkbox}}', '{{Chọn bản ghi}}', ''],
                ['!HL', '2', '{{STT}}', '', ''],
                ['!HL', '3', '{{Thao tác}}', '{{Lịch sử / Xem / Phê duyệt / Từ chối / In phiếu}}', ''],
                ['4', 'Mã đơn hàng', 'Hiển thị kèm label Loại đơn (ĐƠN LẺ / ĐƠN GÓI)', 'ro2.rescue_order_code'],
                ['5', 'Trạng thái', 'Chờ phê duyệt (1), Chờ thanh toán (2), Đã thanh toán (3), Từ chối (0)', 'latest.status'],
                ['6', 'Lý do từ chối', '', 'latest.reject_reason'],
                ['!HL', '7', '{{Nhà cung cấp}}', '{{Dòng 1: Tên đối tác}}\n{{Dòng 2: Số điện thoại: Số điện thoại đối tác}}', '{{partner.partner_name, partner.phone}}'],
                ['!HL', '8', '{{Thông tin cứu hộ}}', '{{Dòng 1: Biển số xe cứu hộ}}\n{{Dòng 2: Hãng xe | Dòng xe cứu hộ}}', '{{ro2.rescue_vehicle_plate}}\n{{station_vehicle: Hãng xe, Dòng xe}}'],
                ['!HL', '9', '{{Phân loại KH}}', '{{Cá nhân / Doanh nghiệp}}', '{{ro2.corporate_customer_id is not null → Doanh nghiệp}}'],
                ['!HL', '10', '{{Khoảng cách cứu hộ}}', '{{Đơn vị km}}', '{{ro2.rescue_distance}}'],
                ['!HL', '11', '{{NCC}}', '{{Số tiền chi nhà cung cấp}}', '{{latest.payment_amount}}'],
                ['!HL', '12', '{{Khách hàng}}', '{{Số tiền hoàn khách hàng}}', '{{Tổng payee.amount (CUSTOMER) của latest}}'],
                ['!HL', '13', '{{Người tạm ứng}}', '{{Số tiền hoàn ứng}}', '{{Tổng payee.amount (ADVANCER) của latest}}'],
                ['!HL', '14', '{{Người hoàn ứng}}', '{{Kế toán, Khách hàng, Nhà cung cấp (Phân tách dấu phẩy)}}', '{{distinct rescue_advance_request.reimburse_by (CONFIRMED)}}'],
                ['!HL', '15', '{{Hạn đi tiền}}', '{{dd/mm/yyyy}}', '{{latest.payment_due_date}}'],
                ['!HL', '16', 'Ngày tạo', 'Lấy theo bản ghi đầu tiên được tạo ra của đơn cứu hộ\n{{Hiển thị 2 dòng: Ngày / Giờ}}', 'first_rec.created_at'],
                ['!HL', '17', '{{Người tạo}}', '{{Người tạo bản ghi đầu tiên}}', '{{first_rec.created_by}}'],
            ]),
            '{{Bỏ các cột: Đơn vị cứu hộ, Trạm cứu hộ, Phương tiện khách hàng, Phí nhà cung cấp, Hoàn khách hàng, Tạm ứng, Ngày cập nhật}}\n'
            '{{Cột tiền: Phân tách hàng nghìn. Bằng 0 → Hiển thị "—"}}\n'
            '{{Không có dữ liệu → Hiển thị "Không có đơn phù hợp."}}',
        ], '{{Xem Logic dữ liệu mục 1, 2, 3}}'], hl=True),
        row(['18', 'Modal Từ chối đề nghị thanh toán', 'Modal', 'N/A',
             '{{Tiêu đề: "Từ chối đề nghị thanh toán"}}\n'
             '{{Mô tả: "Nhập lý do trước khi chuyển {n} đơn sang Từ chối."}}\n'
             'Trường: Lý do từ chối (Textarea, bắt buộc nhập)\n'
             'Thao tác:\n'
             '- Ấn "Hủy" → Đóng modal\n'
             '- Ấn "Từ chối" → Chuyển status sang 0 {{cho cả chứng từ (NCC + Khách hàng + Người tạm ứng)}}',
             'Lưu: latest.reject_reason, latest.status = 0'], hl=True),
    ]
    list_tbl = '<h2>Danh sách màn hình</h2><h3>Danh sách đơn và Lọc nâng cao</h3>' + table(SCREEN_HEAD, list_rows, SCREEN_W, 1425)

    detail_rows = [
        group('Header', N),
        row(['1', 'Header', 'Section', 'N/A', [
            '{{Dùng chung màn Chi tiết đề nghị thanh toán ở chế độ chỉ xem. Header cố định trên cùng khi cuộn}}\n'
            'Thông tin bao gồm:\n'
            '- Mã đơn hàng {{(Kèm label Loại đơn ĐƠN LẺ / ĐƠN GÓI)}}\n'
            '- {{Trạng thái đề nghị}}\n'
            '- Điều phối viên',
            'Tab auto scroll section:\n'
            '- Thông tin đơn hàng\n'
            '- Nhà cung cấp\n'
            '- Khách hàng: {{Luôn hiển thị}}\n'
            '- Người tạm ứng: {{Luôn hiển thị}}\n'
            'Thao tác: Ấn vào tab → Tự động scroll xuống section tương ứng.',
            'Button:',
            mini(['Trạng thái', 'Quay lại', 'Phê duyệt', 'Từ chối', 'Lịch sử'], [
                ['Chờ phê duyệt', 'x', 'x', 'x', 'x'],
                ['Chờ thanh toán', 'x', 'x', '', 'x'],
                ['Đã thanh toán', 'x', '', '', 'x'],
                ['Từ chối', 'x', '', '', 'x'],
            ]),
            'Thao tác:\n'
            '- Ấn "Quay lại" → Chuyển về màn hình danh sách đơn và **giữ nguyên điều kiện lọc**\n'
            '- Ấn "Lịch sử" → Mở modal Lịch sử đề nghị thanh toán\n'
            '- Ấn "Phê duyệt" [[ICON_APPROVE]] → Chuyển trạng thái đề nghị thanh toán sang trạng thái tiếp theo (Tùy theo trạng thái hiện tại: 1 → 2, 2 → 3)\n'
            '- Ấn "Từ chối" → Mở modal nhập Lý do từ chối. Ấn "Từ chối" hệ thống sẽ chuyển status sang 0\n'
            '- {{Không hiển thị Sync / Lưu nháp / Trình duyệt}}\n'
            '{{Lưu ý: UI hiện chưa có nút Phê duyệt / Từ chối trên Header chi tiết, cần design bổ sung}}',
        ], 'Trạng thái: latest.status\n{{Phê duyệt / Từ chối: Xem Logic dữ liệu mục 3}}'], hl=True),

        group('Thông tin đơn hàng', N),
        row(['2', 'Thông tin đơn hàng', 'Section', 'N/A',
             'Mục này chỉ hiển thị các thông tin của đơn hàng. Không nhập gì.\n'
             '{{Giống hệt với màn Đề nghị thanh toán (Chi phí, Hình ảnh theo v.5)}}', '{{Giống màn Đề nghị thanh toán}}'], hl=True),

        group('Nhà cung cấp', N),
        row(['3', 'Nhà cung cấp', 'Section', 'N/A',
             'Hiển thị thông tin nhà cung cấp, trạm cứu hộ và thông tin đề nghị thanh toán cho NCC.\n'
             'Thông tin nhà cung cấp và trạm cứu hộ: Đối tác cứu hộ, {{Mã số thuế}}, Biển số xe cứu hộ, Trạm cứu hộ, Số điện thoại, {{Địa chỉ trạm}}\n'
             'Thông tin đề nghị thanh toán: **Giống hệt với màn Đề nghị thanh toán**\n'
             '{{Tất cả trường ở chế độ chỉ xem, ẩn nút Upload và nút Xóa file}}',
             '{{Đọc từ bản ghi order_payment_request mới nhất (Không tính lại từ đơn)}}'], hl=True),

        group('Khách hàng', N),
        row(['4', 'Khách hàng', 'Section', 'N/A',
             'Hiển thị thông tin khách hàng và thông tin đề nghị thanh toán hoàn tiền cho khách hàng.\n'
             '{{Luôn hiển thị, không kiểm tra điều kiện}}\n'
             'Thông tin hiển thị:\n'
             '- Khách hàng\n'
             '- Số điện thoại\n'
             '- {{Số tiền: Số tiền còn phải hoàn}} (Kèm nút "Lịch sử" → Modal Lịch sử thanh toán)\n'
             'Thông tin đề nghị thanh toán: **Giống hệt với màn Đề nghị thanh toán**\n'
             '- {{Số tiền thanh toán, Số tài khoản, Tên tài khoản, Ngân hàng, Ghi chú: Chỉ xem}}\n'
             '- {{Chứng từ hoàn tiền, Hình ảnh chuyển khoản: Cho phép mở / xem ảnh, ẩn Upload và Xóa}}',
             '{{Khách hàng, Số điện thoại: ro2.rescuer_name, ro2.rescuer_phone}}\n'
             '{{Thông tin đề nghị: Dòng order_payment_request_payee (payee_type = CUSTOMER) của latest}}'], hl=True),

        group('Người tạm ứng', N),
        row(['5', '{{Người tạm ứng}}', 'Section', 'N/A',
             '{{Đổi tên mục từ "Tạm ứng" thành "Người tạm ứng"}}\n'
             'Hiển thị thông tin lịch sử tạm ứng và thông tin hoàn ứng.\n'
             '{{Luôn hiển thị, không kiểm tra điều kiện}}\n'
             '{{Tiêu đề mục: Hiển thị bên phải "Số tiền hoàn ứng {Tổng số tiền các đối tượng thụ hưởng}"}}\n'
             'Lịch sử tạm ứng: {{Bảng các yêu cầu tạm ứng CONFIRMED (Người tạm ứng, Mục đích, Người hoàn ứng, Lý do, Số yêu cầu, Số thực chi, Ủy nhiệm chi)}}\n'
             'Đối tượng thụ hưởng: **Giống hệt với màn Đề nghị thanh toán**\n'
             '- {{Chỉ xem dạng thẻ: Ngân hàng, Số tài khoản, Tên tài khoản, Số tiền}}\n'
             '- {{Ẩn nút Thêm / Sửa / Xóa và nút Upload chứng từ hoàn ứng}}\n'
             'Thao tác:\n'
             '- Ấn nút "QR thanh toán" → Mở modal QR thanh toán của đối tượng thụ hưởng {{(Số tiền cần thanh toán, Ngân hàng, Số tài khoản, Nội dung = Mã đơn + Tên tài khoản)}}\n'
             '- Ấn nút Copy trên từng mục để sao chép thông tin (Ngân hàng, Số tài khoản, Tên tài khoản, Số tiền)',
             '{{Lịch sử tạm ứng: rescue_advance_request (CONFIRMED) join staff}}\n'
             '{{Đối tượng thụ hưởng: Các dòng order_payment_request_payee (payee_type = ADVANCER) của latest}}\n'
             '{{QR: Sinh từ bank_name, account_number, amount của dòng payee}}'], hl=True),
    ]
    detail_tbl = '<h3>Chi tiết đề nghị thanh toán</h3>' + table(SCREEN_HEAD, detail_rows, SCREEN_W, 1425)

    return rev + reference(Raw('<p><br /></p>')) + permission() + flow + list_tbl + detail_tbl + data_logic_approve()


if __name__ == '__main__':
    # tao-de-nghi-thanh-toan: từ v.6 (2026-12-22) trang được sửa trực tiếp trên Confluence.
    # File .storage.xhtml là bản lưu từ trang thật, không sinh lại từ page_create để tránh mất chỉnh sửa.
    for name, fn in [('duyet-thanh-toan', page_approve)]:
        path = os.path.join(HERE, f'{name}.storage.xhtml')
        with open(path, 'w', encoding='utf-8') as f:
            f.write(fn())
        print(path, os.path.getsize(path))
