'use client';

import Link from 'next/link';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import { AppNav } from '@/components/AppNav';
import { AuthService } from '@/lib/services/authService';
import { TransactionService } from '@/lib/services/transactionService';
import { DanhMuc, LoaiGiaoDich } from '@/lib/types';

export default function DanhMucVaCanhBaoPage() {
  const [maNguoiDung, setMaNguoiDung] = useState('ND002');
  const [nguongCanhBao, setNguongCanhBao] = useState<number>(80);
  const [nhanEmailCanhBao, setNhanEmailCanhBao] = useState<boolean>(true);

  const [dsDanhMuc, setDsDanhMuc] = useState<DanhMuc[]>([]);
  const [tenDanhMucMoi, setTenDanhMucMoi] = useState('');
  const [loaiDanhMucMoi, setLoaiDanhMucMoi] = useState<LoaiGiaoDich>('CHI');
  const [moTaMoi, setMoTaMoi] = useState('');
  const [dangSuaId, setDangSuaId] = useState<string | null>(null);

  const [thongBao, setThongBao] = useState<{ loai: 'loi' | 'thanh-cong'; noiDung: string } | null>(null);

  const taiDuLieu = useCallback(async (maND: string) => {
    const ds = await TransactionService.layDanhSachDanhMuc(maND);
    setDsDanhMuc(ds);
  }, []);

  useEffect(() => {
    let active = true;

    void (async () => {
      const hienTai = await AuthService.layNguoiDungHienTai();
      const maND = hienTai?.maNguoiDung ?? 'ND002';
      const ds = await TransactionService.layDanhSachDanhMuc(maND);
      if (!active) return;

      setMaNguoiDung(maND);
      if (hienTai) {
        setNguongCanhBao(hienTai.nguongCanhBao);
        setNhanEmailCanhBao(hienTai.nhanEmailCanhBao);
      }
      setDsDanhMuc(ds);
    })();

    return () => {
      active = false;
    };
  }, []);

  const xuLyLuuCauHinhCanhBao = async (e: FormEvent) => {
    e.preventDefault();
    const kq = await AuthService.caiDatCanhBao(
      maNguoiDung,
      Number(nguongCanhBao),
      nhanEmailCanhBao
    );
    setThongBao({
      loai: kq.thanhCong ? 'thanh-cong' : 'loi',
      noiDung: kq.thongBao,
    });
  };

  const xuLyLuuDanhMuc = async (e: FormEvent) => {
    e.preventDefault();
    if (dangSuaId) {
      const kq = await TransactionService.suaDanhMuc({
        maDanhMuc: dangSuaId,
        tenDanhMuc: tenDanhMucMoi,
        loaiDanhMuc: loaiDanhMucMoi,
        moTa: moTaMoi,
        maNguoiDung,
      });
      setThongBao({
        loai: kq.thanhCong ? 'thanh-cong' : 'loi',
        noiDung: kq.thongBao,
      });
      if (kq.thanhCong) {
        setDangSuaId(null);
        setTenDanhMucMoi('');
        setMoTaMoi('');
        await taiDuLieu(maNguoiDung);
      }
      return;
    }

    const kq = await TransactionService.themDanhMuc({
      maNguoiDung,
      tenDanhMuc: tenDanhMucMoi,
      loaiDanhMuc: loaiDanhMucMoi,
      moTa: moTaMoi,
    });

    setThongBao({
      loai: kq.thanhCong ? 'thanh-cong' : 'loi',
      noiDung: kq.thongBao,
    });

    if (kq.thanhCong) {
      setTenDanhMucMoi('');
      setMoTaMoi('');
      await taiDuLieu(maNguoiDung);
    }
  };

  const batDauSua = (dm: DanhMuc) => {
    setDangSuaId(dm.maDanhMuc);
    setTenDanhMucMoi(dm.tenDanhMuc);
    setLoaiDanhMucMoi(dm.loaiDanhMuc);
    setMoTaMoi(dm.moTa ?? '');
  };

  const xuLyXoaDanhMuc = async (maDM: string) => {
    const kq = await TransactionService.xoaDanhMuc(maDM, maNguoiDung);
    setThongBao({
      loai: kq.thanhCong ? 'thanh-cong' : 'loi',
      noiDung: kq.thongBao,
    });
    if (kq.thanhCong) {
      await taiDuLieu(maNguoiDung);
    }
  };

  return (
    <div className="min-h-screen lg:flex bg-slate-50 text-slate-900">
      <AppNav
        roleScope="USER"
        title="Danh mục & Ngưỡng"
        subtitle="Quản lý danh mục thu/chi và cài đặt ngưỡng cảnh báo"
        backHref="/giao-dich"
      />

      <main className="flex-1 min-w-0 p-4 md:p-6 lg:p-8">
        <div className="w-full max-w-[1536px] mx-auto space-y-6">
          <header className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-2 rounded-full bg-cyan-50 border border-cyan-200/80 px-2.5 py-0.5 text-xs font-semibold text-cyan-700">
                <span className="h-1.5 w-1.5 rounded-full bg-cyan-500" />
                Tùy chỉnh hệ thống
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Danh mục thu/chi & Ngưỡng cảnh báo
              </h1>
              <p className="text-sm text-slate-500">
                Thiết lập tỷ lệ cảnh báo ngân sách và quản lý danh mục giao dịch cá nhân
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
                href="/ke-hoach-chi-tieu"
                className="inline-flex items-center justify-center px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 font-medium text-slate-700 whitespace-nowrap transition-colors"
              >
                Kế hoạch tháng
              </Link>
              <Link
                href="/canh-bao"
                className="inline-flex items-center justify-center px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 font-medium text-slate-700 whitespace-nowrap transition-colors"
              >
                Cảnh báo
              </Link>
              <Link
                href="/thong-ke"
                className="inline-flex items-center justify-center px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 font-medium text-slate-700 whitespace-nowrap transition-colors"
              >
                Thống kê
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

          {/* Cấu hình ngưỡng + Thêm danh mục xếp 2 cột trên màn hình rộng */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
            <section className="xl:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Cấu hình ngưỡng cảnh báo
                </h2>
                <p className="text-xs text-slate-500 mt-0.5 mb-4">
                  Hệ thống gửi cảnh báo khi mức chi đạt tỷ lệ phần trăm hạn mức
                </p>

                <form onSubmit={xuLyLuuCauHinhCanhBao} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                      Ngưỡng cảnh báo (1% – 100%)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={nguongCanhBao}
                      onChange={(e) => setNguongCanhBao(Number(e.target.value))}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-semibold"
                      required
                    />
                  </div>

                  <label className="flex items-start gap-2.5 text-sm text-slate-700 cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={nhanEmailCanhBao}
                      onChange={(e) => setNhanEmailCanhBao(e.target.checked)}
                      className="mt-0.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                    />
                    <span>Nhận email cảnh báo tự động khi chạm ngưỡng hoặc vượt hạn mức</span>
                  </label>

                  <button
                    type="submit"
                    className="w-full rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold px-4 py-2.5 transition-colors cursor-pointer"
                  >
                    Lưu cấu hình cảnh báo
                  </button>
                </form>
              </div>
            </section>

            <section className="xl:col-span-7 bg-white border border-slate-200 rounded-2xl p-6">
              <h2 className="text-base font-bold text-slate-900">
                {dangSuaId ? 'Cập nhật danh mục cá nhân' : 'Thêm danh mục cá nhân mới'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 mb-4">
                Tạo danh mục riêng để phân loại chi tiết các khoản thu và chi của bạn
              </p>

              <form onSubmit={xuLyLuuDanhMuc} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                    Tên danh mục
                  </label>
                  <input
                    type="text"
                    placeholder="VD: Tiền trọ, Điện nước..."
                    value={tenDanhMucMoi}
                    onChange={(e) => setTenDanhMucMoi(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                    Loại giao dịch
                  </label>
                  <select
                    value={loaiDanhMucMoi}
                    onChange={(e) => setLoaiDanhMucMoi(e.target.value as LoaiGiaoDich)}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                  >
                    <option value="CHI">Danh mục CHI</option>
                    <option value="THU">Danh mục THU</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                    Mô tả ngắn (không bắt buộc)
                  </label>
                  <input
                    type="text"
                    placeholder="Ghi chú thêm cho danh mục này"
                    value={moTaMoi}
                    onChange={(e) => setMoTaMoi(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div className="sm:col-span-2 flex flex-wrap gap-2.5 pt-1">
                  <button
                    type="submit"
                    className="rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold px-5 py-2.5 transition-colors cursor-pointer"
                  >
                    {dangSuaId ? 'Cập nhật danh mục' : '+ Thêm danh mục'}
                  </button>
                  {dangSuaId && (
                    <button
                      type="button"
                      onClick={() => {
                        setDangSuaId(null);
                        setTenDanhMucMoi('');
                        setMoTaMoi('');
                      }}
                      className="rounded-xl border border-slate-200 hover:bg-slate-50 px-4 py-2.5 text-sm font-medium text-slate-600 cursor-pointer"
                    >
                      Hủy sửa
                    </button>
                  )}
                </div>
              </form>
            </section>
          </div>

          {/* Bảng danh sách danh mục */}
          <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                Danh sách danh mục thu/chi ({dsDanhMuc.length})
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50/90 text-xs font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-6 py-3.5">Tên danh mục</th>
                    <th className="px-6 py-3.5">Loại</th>
                    <th className="px-6 py-3.5">Nguồn</th>
                    <th className="px-6 py-3.5">Mô tả</th>
                    <th className="px-6 py-3.5 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {dsDanhMuc.map((dm) => (
                    <tr key={dm.maDanhMuc} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-6 py-3.5 font-semibold text-slate-900">{dm.tenDanhMuc}</td>
                      <td className="px-6 py-3.5">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${dm.loaiDanhMuc === 'THU'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-amber-50 text-amber-800 border border-amber-200'
                            }`}
                        >
                          {dm.loaiDanhMuc}
                        </span>
                      </td>
                      <td className="px-6 py-3.5 text-slate-600">
                        {dm.laMacDinh ? 'Mặc định hệ thống' : 'Cá nhân tự tạo'}
                      </td>
                      <td className="px-6 py-3.5 text-slate-500">{dm.moTa || '—'}</td>
                      <td className="px-6 py-3.5 text-right space-x-3">
                        {dm.laMacDinh ? (
                          <span className="text-xs text-slate-400">Mặc định</span>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => batDauSua(dm)}
                              className="text-blue-600 hover:text-blue-800 text-xs font-semibold cursor-pointer"
                            >
                              Sửa
                            </button>
                            <button
                              type="button"
                              onClick={() => xuLyXoaDanhMuc(dm.maDanhMuc)}
                              className="text-rose-600 hover:text-rose-800 text-xs font-semibold cursor-pointer"
                            >
                              Xóa
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}