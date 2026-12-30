import { useEffect, useState } from 'react';
import { api } from './api';

const STATUSES = ['Cho duyet', 'Da duyet', 'Tu choi', 'Da tham'];
const INITIAL_FORM = {
  visitor_name: '',
  cccd: '',
  phone: '',
  detainee_name: '',
  visit_date: '',
  note: '',
};

export default function App() {
  const [view, setView] = useState(window.location.hash === '#/admin' ? 'admin' : 'user');
  const [form, setForm] = useState(INITIAL_FORM);
  const [userMsg, setUserMsg] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [token, setToken] = useState(() => sessionStorage.getItem('tg_admin_token') || '');
  const [creds, setCreds] = useState({ username: '', password: '' });
  const [adminErr, setAdminErr] = useState('');
  const [rows, setRows] = useState([]);
  const [filterDate, setFilterDate] = useState('');
  const [loadingRows, setLoadingRows] = useState(false);

  useEffect(() => {
    window.location.hash = view === 'admin' ? '#/admin' : '#/';
  }, [view]);

  async function loadRows(activeToken = token) {
    if (!activeToken) return;
    setLoadingRows(true);
    const res = await api.list(activeToken);
    setLoadingRows(false);
    if (!res.ok) {
      setToken('');
      sessionStorage.removeItem('tg_admin_token');
      setAdminErr(res.message || 'Phiên hết hạn.');
      return;
    }
    setRows(res.rows || []);
  }

  useEffect(() => {
    if (view === 'admin' && token) loadRows(token);
  }, [view, token]);

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setUserMsg(null);
    try {
      const res = await api.submit(form);
      setUserMsg({ ok: res.ok, text: res.message });
      if (res.ok) setForm(INITIAL_FORM);
    } catch (err) {
      setUserMsg({ ok: false, text: err.message || 'Không gửi được yêu cầu.' });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLogin(e) {
    e.preventDefault();
    setAdminErr('');
    const res = await api.login(creds.username, creds.password);
    if (!res.ok) {
      setAdminErr(res.message || 'Đăng nhập thất bại.');
      return;
    }
    sessionStorage.setItem('tg_admin_token', res.token);
    setToken(res.token);
    setCreds({ username: '', password: '' });
  }

  async function handleStatusChange(rowIndex, status) {
    const res = await api.updateStatus(token, rowIndex, status);
    if (res.ok) loadRows(token);
    else alert(res.message || 'Cập nhật thất bại.');
  }

  function exportCsv() {
    const headers = ['ID', 'ThoiGianTao', 'HoTenNguoiTham', 'CCCD', 'SoDienThoai', 'TenCanPhamNhan', 'NgayTham', 'TrangThai', 'GhiChu'];
    const lines = [headers.join(',')].concat(
      rows.map((r) =>
        [r.id, r.created_at, r.visitor_name, r.cccd, r.phone, r.detainee_name, r.visit_date, r.status, r.note]
          .map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`)
          .join(',')
      )
    );
    const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'dang-ky-tham-gap.csv';
    a.click();
  }

  const visibleRows = filterDate ? rows.filter((r) => r.visit_date === filterDate) : rows;

  return (
    <div className="container">
      <div className="nav">
        <h2 style={{ margin: 0 }}>Cổng đăng ký thăm gặp</h2>
        <div className="tabs">
          <button className={view === 'user' ? '' : 'ghost'} onClick={() => setView('user')}>Trang đăng ký</button>
          <button className={view === 'admin' ? '' : 'ghost'} onClick={() => setView('admin')}>Trang Admin</button>
        </div>
      </div>

      {view === 'user' ? (
        <div className="card">
          <form className="form-grid" onSubmit={handleSubmit}>
            <label>
              Họ tên người thăm *
              <input required value={form.visitor_name} onChange={(e) => setForm({ ...form, visitor_name: e.target.value })} />
            </label>
            <label>
              Số CCCD *
              <input required value={form.cccd} onChange={(e) => setForm({ ...form, cccd: e.target.value })} />
            </label>
            <label>
              Số điện thoại *
              <input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </label>
            <label>
              Họ tên can phạm nhân *
              <input required value={form.detainee_name} onChange={(e) => setForm({ ...form, detainee_name: e.target.value })} />
            </label>
            <label>
              Ngày thăm dự kiến *
              <input type="date" required value={form.visit_date} onChange={(e) => setForm({ ...form, visit_date: e.target.value })} />
            </label>
            <label>
              Ghi chú
              <textarea rows={2} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
            </label>
            <button type="submit" disabled={submitting}>{submitting ? 'Đang gửi...' : 'Gửi đăng ký'}</button>
          </form>
          {userMsg && <div className={`alert ${userMsg.ok ? 'ok' : 'err'}`}>{userMsg.text}</div>}
        </div>
      ) : !token ? (
        <div className="card" style={{ maxWidth: 380, margin: '24px auto' }}>
          <h3 style={{ marginTop: 0 }}>Đăng nhập Admin</h3>
          <form className="form-grid" onSubmit={handleLogin}>
            <label>
              Tài khoản
              <input required value={creds.username} onChange={(e) => setCreds({ ...creds, username: e.target.value })} />
            </label>
            <label>
              Mật khẩu
              <input type="password" required value={creds.password} onChange={(e) => setCreds({ ...creds, password: e.target.value })} />
            </label>
            <button type="submit">Đăng nhập</button>
          </form>
          {adminErr && <div className="alert err">{adminErr}</div>}
        </div>
      ) : (
        <div className="card">
          <div className="toolbar">
            <h3 style={{ margin: 0, marginRight: 'auto' }}>Danh sách đăng ký ({visibleRows.length})</h3>
            <input type="date" value={filterDate} onChange={(e) => setFilterDate(e.target.value)} style={{ width: 'auto' }} />
            <button className="ghost" onClick={() => loadRows(token)} disabled={loadingRows}>
              {loadingRows ? 'Đang tải...' : 'Tải lại'}
            </button>
            <button className="ghost" onClick={exportCsv}>Xuất CSV</button>
            <button onClick={() => { sessionStorage.removeItem('tg_admin_token'); setToken(''); }}>Đăng xuất</button>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Mã</th><th>Người thăm</th><th>CCCD</th><th>SĐT</th>
                  <th>Can phạm nhân</th><th>Ngày thăm</th><th>Trạng thái</th><th>Ghi chú</th>
                </tr>
              </thead>
              <tbody>
                {visibleRows.map((r) => (
                  <tr key={`${r.id}-${r.rowIndex}`}>
                    <td>{r.id}</td>
                    <td>{r.visitor_name}</td>
                    <td>{r.cccd}</td>
                    <td>{r.phone}</td>
                    <td>{r.detainee_name}</td>
                    <td>{r.visit_date}</td>
                    <td>
                      <select value={r.status} onChange={(e) => handleStatusChange(r.rowIndex, e.target.value)}>
                        {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </td>
                    <td>{r.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}