'use client';

import Link from 'next/link';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import { AppNav } from '@/components/AppNav';
import { BaoCaoThongKeDB } from '@/lib/db/baoCaoThongKeDB';
import { AuthService } from '@/lib/services/authService';
import { ReportService } from '@/lib/services/reportService';
import { BaoCaoThongKe, DinhDangBaoCao, DuLieuThongKe } from '@/lib/types';

export default function XuatBaoCaoPage() {
  const now = new Date();
  const thangStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const homNayStr = now.toISOString().slice(0, 10);

  const [maNguoiDung, setMaNguoiDung] = useState('ND002');
  const [kyBaoCao, setKyBaoCao] = useState<'THANG' | 'QUY' | 'NAM' | 'TUY_CHON'>('THANG');
  const [tuNgay, setTuNgay] = useState(`${thangStr}-01`);
  const [denNgay, setDenNgay] = useState(homNayStr);
  const [dinhDang, setDinhDang] = useState<DinhDangBaoCao>('PDF');

  const [xemTruoc, setXemTruoc] = useState<DuLieuThongKe | null>(null);
  const [lichSu, setLichSu] = useState<BaoCaoThongKe[]>([]);
  const [thongBao, setThongBao] = useState<{
    loai: 'loi' | 'thanh-cong';
    noiDung: string;
  } | null>(null);

  const apDungKyMau = (ky: 'THANG' | 'QUY' | 'NAM' | 'TUY_CHON') => {
    setKyBaoCao(ky);
    const current = new Date();
    const y = current.getFullYear();
    const m = current.getMonth();
    const todayStr = current.toISOString().slice(0, 10);

    if (ky === 'THANG') {
      setTuNgay(`${y}-${String(m + 1).padStart(2, '0')}-01`);
      setDenNgay(todayStr);
    } else if (ky === 'QUY') {
      const startMonth = Math.floor(m / 3) * 3 + 1;
      setTuNgay(`${y}-${String(startMonth).padStart(2, '0')}-01`);
      setDenNgay(todayStr);
    } else if (ky === 'NAM') {
      setTuNgay(`${y}-01-01`);
      setDenNgay(todayStr);
    }
  };

  const taiLichSuVaXemTruoc = useCallback(async (maND: string, tu: string, den: string) => {
    const [tk, ls] = await Promise.all([
      ReportService.thongKeTheoKy(maND, tu, den),
      BaoCaoThongKeDB.layLichSuBaoCao(maND),
    ]);
    setXemTruoc(tk);
    setLichSu(ls);
  }, []);

  useEffect(() => {
    let active = true;

    void (async () => {
      const user = await AuthService.layNguoiDungHienTai();
      const maND = user?.maNguoiDung ?? 'ND002';
      const [tk, ls] = await Promise.all([
        ReportService.thongKeTheoKy(maND, `${thangStr}-01`, homNayStr),
        BaoCaoThongKeDB.layLichSuBaoCao(maND),
      ]);
      if (!active) return;

      setMaNguoiDung(maND);
      setXemTruoc(tk);
      setLichSu(ls);
    })();

    return () => {
      active = false;
    };
  }, [thangStr, homNayStr]);

  const xuLyXemTruoc = async () => {
    const tk = await ReportService.thongKeTheoKy(maNguoiDung, tuNgay, denNgay);
    setXemTruoc(tk);
    setThongBao(null);
  };

  const xuLyXuatBaoCao = async (e: FormEvent) => {
    e.preventDefault();
    const kq = await ReportService.xuatBaoCao({
      maNguoiDung,
      tuNgay,
      denNgay,
      dinhDang,
    });

    if (!kq.thanhCong || !kq.tep) {
      setThongBao({ loai: 'loi', noiDung: kq.thongBao });
      return;
    }

    const blob = new Blob([kq.tep.noiDung], { type: kq.tep.mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = kq.tep.tenTep;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);

    setThongBao({ loai: 'thanh-cong', noiDung: kq.thongBao });
    await taiLichSuVaXemTruoc(maNguoiDung, tuNgay, denNgay);
  };

  return (
    <div className="min-h-screen lg:flex bg-slate-50 text-slate-900">
      <AppNav
        roleScope="USER"
        title="Xuất báo cáo"
        subtitle="Xuất báo cáo chi tiêu theo kỳ (PDF / Excel)"
        backHref="/giao-dich"
      />

      <main className="flex-1 min-w-0 p-4 md:p-6 lg:p-8">
        <div className="w-full max-w-[1536px] mx-auto space-y-6">
          <header className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-2 rounded-full bg-teal-50 border border-teal-200/80 px-2.5 py-0.5 text-xs font-semibold text-teal-700">
                <span className="h-1.5 w-1.5 rounded-full bg-teal-500" />
                Tổng hợp & Lưu trữ
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Xuất báo cáo chi tiêu (PDF / Excel)
              </h1>
              <p className="text-sm text-slate-500">
                Chọn khoảng thời gian, xem trước tổng hợp thu chi và tải tệp báo cáo về máy
              </p>
            </div>

            <nav className="flex flex-wrap items-center gap-2.5 text-sm">
              <Link
                href="/giao-dich"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 font-semibold text-slate-700 whitespace-nowrap transition-colors"
              >
                <span aria-hidden="true">⌂</span>
                <span>Trang chủ</span>
              </Link>
              <Link
                href="/thong-ke"
                className="inline-flex items-center justify-center px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 font-medium text-slate-700 whitespace-nowrap transition-colors"
              >
                Thống kê & Biểu đồ
              </Link>
            </nav>
          </header>

          {thongBao && (
            <div
              className={`rounded-xl px-4 py-3.5 text-sm font-medium border flex items-center justify-between ${thongBao.loai === 'thanh-cong'
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-rose-50 text-rose-700 border-rose-200'
                }`}
            >
              <span>{thongBao.noiDung}</span>
              <button
                type="button"
                onClick={() => setThongBao(null)}
                className="text-xs font-semibold opacity-70 hover:opacity-100 cursor-pointer"
              >
                Đóng
              </button>
            </div>
          )}

          <form
            onSubmit={xuLyXuatBaoCao}
            className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                  Kỳ báo cáo
                </label>
                <select
                  value={kyBaoCao}
                  onChange={(e) =>
                    apDungKyMau(
                      e.target.value as 'THANG' | 'QUY' | 'NAM' | 'TUY_CHON'
                    )
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                >
                  <option value="THANG">Tháng này</option>
                  <option value="QUY">Quý này</option>
                  <option value="NAM">Năm nay</option>
                  <option value="TUY_CHON">Tùy chọn</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                  Từ ngày
                </label>
                <input
                  type="date"
                  value={tuNgay}
                  onChange={(e) => {
                    setKyBaoCao('TUY_CHON');
                    setTuNgay(e.target.value);
                  }}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                  Đến ngày
                </label>
                <input
                  type="date"
                  value={denNgay}
                  onChange={(e) => {
                    setKyBaoCao('TUY_CHON');
                    setDenNgay(e.target.value);
                  }}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                  Định dạng tệp
                </label>
                <select
                  value={dinhDang}
                  onChange={(e) => setDinhDang(e.target.value as DinhDangBaoCao)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                >
                  <option value="PDF">PDF (.pdf)</option>
                  <option value="EXCEL">Excel (.csv)</option>
                </select>
              </div>
            </div>

            {xemTruoc && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-4">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 block">
                    Tổng thu kỳ chọn
                  </span>
                  <strong className="money-num text-emerald-700 text-xl font-bold mt-1 block">
                    {xemTruoc.tongThu.toLocaleString('vi-VN')} đ
                  </strong>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-4">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 block">
                    Tổng chi kỳ chọn
                  </span>
                  <strong className="money-num text-amber-700 text-xl font-bold mt-1 block">
                    {xemTruoc.tongChi.toLocaleString('vi-VN')} đ
                  </strong>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-4">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 block">
                    Chênh lệch (Thu - Chi)
                  </span>
                  <strong className="money-num text-slate-900 text-xl font-bold mt-1 block">
                    {xemTruoc.chenhLech.toLocaleString('vi-VN')} đ
                  </strong>
                </div>
              </div>
            )}

            <div className="flex flex-wrap justify-end gap-3 pt-1">
              <button
                type="button"
                onClick={xuLyXemTruoc}
                className="rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold px-4 py-2.5 cursor-pointer transition-colors"
              >
                Xem trước kỳ
              </button>
              <button
                type="submit"
                className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold px-5 py-2.5 cursor-pointer transition-colors"
              >
                Xuất & tải tệp
              </button>
            </div>
          </form>

          <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="text-base font-bold text-slate-900">
                Lịch sử báo cáo đã xuất ({lichSu.length})
              </h2>
            </div>
            {lichSu.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-500">
                Chưa có báo cáo nào được xuất.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50/90 text-xs font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="px-6 py-3.5">Mã BC</th>
                      <th className="px-6 py-3.5">Khoảng thời gian</th>
                      <th className="px-6 py-3.5">Định dạng</th>
                      <th className="px-6 py-3.5 text-right">Tổng thu</th>
                      <th className="px-6 py-3.5 text-right">Tổng chi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {lichSu.map((bc) => (
                      <tr key={bc.maBaoCao} className="hover:bg-slate-50/80 transition-colors">
                        <td className="px-6 py-3.5 font-mono text-xs text-slate-600">{bc.maBaoCao}</td>
                        <td className="px-6 py-3.5 text-slate-800">
                          {bc.tuNgay} → {bc.denNgay}
                        </td>
                        <td className="px-6 py-3.5">
                          <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
                            {bc.dinhDang}
                          </span>
                        </td>
                        <td className="px-6 py-3.5 text-right money-num font-semibold text-emerald-700">
                          {bc.tongThu.toLocaleString('vi-VN')} đ
                        </td>
                        <td className="px-6 py-3.5 text-right money-num font-semibold text-amber-700">
                          {bc.tongChi.toLocaleString('vi-VN')} đ
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}