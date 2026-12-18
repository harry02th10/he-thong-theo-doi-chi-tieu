'use client';

import Link from 'next/link';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import { PageShell } from '@/components/PageShell';
import { formatTienVND } from '@/components/AppNav';
import { KeHoachChiTieuDB } from '@/lib/db/keHoachChiTieuDB';
import { AuthService } from '@/lib/services/authService';
import { BudgetService } from '@/lib/services/budgetService';
import { TransactionService } from '@/lib/services/transactionService';
import { DanhMuc } from '@/lib/types';

export default function KeHoachChiTieuPage() {
  const now = new Date();
  const [maNguoiDung, setMaNguoiDung] = useState('ND002');
  const [thang, setThang] = useState<number>(now.getMonth() + 1);
  const [nam, setNam] = useState<number>(now.getFullYear());
  const [thuNhapDuKien, setThuNhapDuKien] = useState<string>('4000000');

  const [dsDanhMucChi, setDsDanhMucChi] = useState<DanhMuc[]>([]);
  const [hanMucMap, setHanMucMap] = useState<Record<string, number>>({});
  const [daChiMap, setDaChiMap] = useState<Record<string, number>>({});
  const [dangTai, setDangTai] = useState(false);
  const [dangLuu, setDangLuu] = useState(false);

  const [thongBao, setThongBao] = useState<{
    loai: 'loi' | 'thanh-cong' | 'canh-bao';
    noiDung: string;
  } | null>(null);

  const taiKeHoachHienTai = useCallback(async (maND: string, t: number, n: number) => {
    setDangTai(true);
    try {
      const [dms, khDb, dsGiaoDich] = await Promise.all([
        TransactionService.layDanhSachDanhMuc(maND, 'CHI'),
        KeHoachChiTieuDB.layKeHoachThang(maND, t, n),
        TransactionService.layDanhSachGiaoDich(maND),
      ]);

      setDsDanhMucChi(dms);

      const prefixThang = `${n}-${String(t).padStart(2, '0')}`;
      const thucTeMap: Record<string, number> = {};
      for (const gd of dsGiaoDich) {
        if (
          gd.loaiGiaoDich === 'CHI' &&
          String(gd.ngayGiaoDich).startsWith(prefixThang)
        ) {
          thucTeMap[gd.maDanhMuc] =
            (thucTeMap[gd.maDanhMuc] ?? 0) + Number(gd.soTien || 0);
        }
      }

      const nextHM: Record<string, number> = {};
      const nextDaChi: Record<string, number> = {};

      if (khDb) {
        setThuNhapDuKien(String(khDb.keHoach.thuNhapDuKien));
        for (const hm of khDb.dsHanMuc) {
          nextHM[hm.maDanhMuc] = hm.soTienHanMuc;
          nextDaChi[hm.maDanhMuc] = thucTeMap[hm.maDanhMuc] ?? hm.soTienDaChi ?? 0;
        }
      }

      for (const dm of dms) {
        if (nextDaChi[dm.maDanhMuc] === undefined) {
          nextDaChi[dm.maDanhMuc] = thucTeMap[dm.maDanhMuc] ?? 0;
        }
      }

      setHanMucMap(nextHM);
      setDaChiMap(nextDaChi);
    } finally {
      setDangTai(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const user = await AuthService.layNguoiDungHienTai();
        const maND = user?.maNguoiDung ?? 'ND002';
        if (!active) return;
        setMaNguoiDung(maND);
        await taiKeHoachHienTai(maND, thang, nam);
      } catch (err) {
        console.error('Lỗi tải kế hoạch chi tiêu:', err);
      }
    })();

    return () => {
      active = false;
    };
  }, [thang, nam, taiKeHoachHienTai]);

  const tongHanMuc = BudgetService.tinhTongHanMuc(
    Object.values(hanMucMap).map((soTienHanMuc) => ({ soTienHanMuc }))
  );
  const thuNhapSo = Number(thuNhapDuKien) || 0;
  const canDoiDuKien = thuNhapSo - tongHanMuc;
  const vuotThuNhap = thuNhapSo > 0 && tongHanMuc > thuNhapSo;

  const xuLySaoChepThangTruoc = async () => {
    const kq = await BudgetService.saoChepThangTruoc(maNguoiDung, thang, nam);
    if (!kq) {
      setThongBao({
        loai: 'loi',
        noiDung: 'Không có kế hoạch của tháng liền trước để sao chép.',
      });
      return;
    }

    setThuNhapDuKien(String(kq.thuNhapDuKien));
    const copied: Record<string, number> = {};
    for (const item of kq.dsHanMuc) {
      copied[item.maDanhMuc] = item.soTienHanMuc;
    }
    setHanMucMap(copied);
    setThongBao({
      loai: 'thanh-cong',
      noiDung:
        'Đã sao chép hạn mức từ tháng trước. Bạn có thể điều chỉnh và nhấn Lưu kế hoạch.',
    });
  };

  const xuLyLuuKeHoach = async (e: FormEvent) => {
    e.preventDefault();
    if (dangLuu) return;

    setDangLuu(true);
    try {
      const chiTietHanMuc = dsDanhMucChi.map((dm) => ({
        maDanhMuc: dm.maDanhMuc,
        soTienHanMuc: Number(hanMucMap[dm.maDanhMuc] || 0),
        soTienDaChi: Number(daChiMap[dm.maDanhMuc] || 0),
      }));

      const kq = await BudgetService.taoKeHoach({
        maNguoiDung,
        thang,
        nam,
        thuNhapDuKien: thuNhapSo,
        chiTietHanMuc,
      });

      if (!kq.thanhCong) {
        setThongBao({ loai: 'loi', noiDung: kq.thongBao });
        return;
      }

      if (kq.canhBaoVuotThuNhap) {
        setThongBao({
          loai: 'canh-bao',
          noiDung: `${kq.thongBao} ${kq.canhBaoVuotThuNhap}`,
        });
      } else {
        setThongBao({ loai: 'thanh-cong', noiDung: kq.thongBao });
      }

      await taiKeHoachHienTai(maNguoiDung, thang, nam);
    } finally {
      setDangLuu(false);
    }
  };

  return (
    <PageShell
      title="Kế hoạch chi tiêu & Hạn mức tháng"
      subtitle="Dự trù thu nhập, phân bổ hạn mức từng danh mục chi và sao chép tháng trước"
      badge="Ngân sách tháng"
      actions={
        <>
          <button
            type="button"
            onClick={xuLySaoChepThangTruoc}
            className="inline-flex items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 px-4 py-2 text-sm font-semibold cursor-pointer whitespace-nowrap transition-colors"
          >
            Sao chép tháng trước
          </button>
          <Link
            href="/canh-bao"
            className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-4 py-2 text-sm font-semibold text-slate-700 whitespace-nowrap transition-colors"
          >
            Xem cảnh báo
          </Link>
        </>
      }
    >
      {thongBao && (
        <div
          className={`rounded-xl px-4 py-3.5 text-sm font-medium border flex items-center justify-between ${thongBao.loai === 'thanh-cong'
            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
            : thongBao.loai === 'canh-bao'
              ? 'bg-amber-50 text-amber-900 border-amber-300'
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

      {/* 3 thẻ KPI đối chiếu thu nhập dự kiến & tổng hạn mức */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Thu nhập dự kiến
            </span>
            <span className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 font-bold flex items-center justify-center">
              ↗
            </span>
          </div>
          <p className="money-num text-2xl xl:text-3xl font-bold text-slate-900 mt-3">
            {formatTienVND(thuNhapSo)}
          </p>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Tổng hạn mức chi
            </span>
            <span className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 font-bold flex items-center justify-center">
              ↘
            </span>
          </div>
          <p
            className={`money-num text-2xl xl:text-3xl font-bold mt-3 ${vuotThuNhap ? 'text-rose-700' : 'text-slate-900'
              }`}
          >
            {formatTienVND(tongHanMuc)}
          </p>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Cân đối dự kiến
            </span>
            <span className="w-9 h-9 rounded-xl bg-slate-100 text-slate-700 font-bold flex items-center justify-center">
              ≡
            </span>
          </div>
          <p
            className={`money-num text-2xl xl:text-3xl font-bold mt-3 ${canDoiDuKien >= 0 ? 'text-emerald-700' : 'text-rose-700'
              }`}
          >
            {formatTienVND(canDoiDuKien)}
          </p>
        </div>
      </section>

      <form
        onSubmit={xuLyLuuKeHoach}
        className="bg-white border border-slate-200/90 rounded-2xl p-6 md:p-7 shadow-2xs space-y-6"
      >
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
              Tháng kế hoạch
            </label>
            <select
              value={thang}
              onChange={(e) => setThang(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-medium"
            >
              {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                <option key={m} value={m}>
                  Tháng {String(m).padStart(2, '0')}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
              Năm
            </label>
            <input
              type="number"
              min={2000}
              value={nam}
              onChange={(e) => setNam(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-medium"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
              Thu nhập dự kiến (VNĐ)
            </label>
            <input
              type="number"
              min={0}
              value={thuNhapDuKien}
              onChange={(e) => setThuNhapDuKien(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-semibold money-num"
            />
          </div>
        </div>

        {vuotThuNhap && (
          <div className="rounded-xl bg-amber-50 border border-amber-300/80 px-4 py-3 text-xs sm:text-sm font-medium text-amber-900">
            Cảnh báo: Tổng hạn mức phân bổ đang vượt thu nhập dự kiến của tháng. Bạn vẫn có thể lưu hoặc điều chỉnh lại hạn mức từng danh mục bên dưới.
          </div>
        )}

        {/* Bảng phân bổ hạn mức từng danh mục chi */}
        <div className="overflow-x-auto border border-slate-200/80 rounded-xl">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50/90 text-xs font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-6 py-3.5">Danh mục chi</th>
                <th className="px-6 py-3.5">Hạn mức tháng (VNĐ)</th>
                <th className="px-6 py-3.5 text-right">Đã chi</th>
                <th className="px-6 py-3.5 text-right w-56">Tỷ lệ sử dụng</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {dsDanhMucChi.map((dm) => {
                const hmVal = Number(hanMucMap[dm.maDanhMuc] || 0);
                const daChiVal = Number(daChiMap[dm.maDanhMuc] || 0);
                const tyLe = BudgetService.tinhTyLeSuDung(daChiVal, hmVal);
                const widthBar = Math.min(Math.max(tyLe, 0), 100);
                const barClass =
                  tyLe >= 100
                    ? 'bg-rose-500'
                    : tyLe >= 80
                      ? 'bg-amber-500'
                      : 'bg-emerald-500';

                return (
                  <tr
                    key={dm.maDanhMuc}
                    className="hover:bg-slate-50/80 transition-colors"
                  >
                    <td className="px-6 py-3.5 font-semibold text-slate-900">
                      {dm.tenDanhMuc}
                    </td>
                    <td className="px-6 py-3.5">
                      <input
                        type="number"
                        min={0}
                        step={1000}
                        value={hanMucMap[dm.maDanhMuc] ?? ''}
                        onChange={(e) =>
                          setHanMucMap((prev) => ({
                            ...prev,
                            [dm.maDanhMuc]: Number(e.target.value),
                          }))
                        }
                        placeholder="0"
                        className="w-48 rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-medium money-num"
                      />
                    </td>
                    <td className="px-6 py-3.5 text-right money-num text-slate-700 font-medium">
                      {formatTienVND(daChiVal)}
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      {hmVal > 0 ? (
                        <div className="space-y-1.5">
                          <div className="flex justify-end">
                            <span
                              className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold tabular-nums ${tyLe >= 100
                                ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                : tyLe >= 80
                                  ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                  : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                }`}
                            >
                              {tyLe}%
                            </span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${barClass}`}
                              style={{ width: `${widthBar}%` }}
                            />
                          </div>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={dangTai || dangLuu}
            className="rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-semibold px-6 py-2.5 text-sm cursor-pointer transition-colors"
          >
            {dangLuu ? 'Đang lưu...' : 'Lưu kế hoạch'}
          </button>
        </div>
      </form>
    </PageShell>
  );
}