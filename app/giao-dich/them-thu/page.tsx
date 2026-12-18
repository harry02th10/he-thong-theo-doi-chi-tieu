'use client';

import Link from 'next/link';
import { FormEvent, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PageShell } from '@/components/PageShell';
import { AuthService } from '@/lib/services/authService';
import { TransactionService } from '@/lib/services/transactionService';
import { DanhMuc } from '@/lib/types';

export default function ThemThuPage() {
  const router = useRouter();

  const [maNguoiDung, setMaNguoiDung] = useState('ND002');
  const [dsDanhMuc, setDsDanhMuc] = useState<DanhMuc[]>([]);
  const [maDanhMuc, setMaDanhMuc] = useState('');
  const [soTien, setSoTien] = useState('');
  const [ngayGiaoDich, setNgayGiaoDich] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [nguonThu, setNguonThu] = useState('');
  const [ghiChu, setGhiChu] = useState('');
  const [loi, setLoi] = useState<string | null>(null);
  const [dangLuu, setDangLuu] = useState(false);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const user = await AuthService.layNguoiDungHienTai();
        const maND = user?.maNguoiDung ?? 'ND002';
        const locLoai = await TransactionService.layDanhSachDanhMuc(maND, 'THU');
        if (!active) return;
        setMaNguoiDung(maND);
        setDsDanhMuc(locLoai);
        if (locLoai[0]) setMaDanhMuc(locLoai[0].maDanhMuc);
      } catch (err) {
        console.error('Lỗi tải danh mục thu:', err);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const xuLySubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoi(null);

    const tien = Math.round(Number(soTien));
    if (!Number.isFinite(tien) || tien <= 0) {
      setLoi('Số tiền giao dịch phải là số nguyên dương lớn hơn 0 VNĐ.');
      return;
    }

    if (!maDanhMuc) {
      setLoi('Vui lòng chọn danh mục thu.');
      return;
    }

    setDangLuu(true);
    try {
      const kq = await TransactionService.themKhoanThu({
        maNguoiDung,
        soTien: tien,
        ngayGiaoDich,
        maDanhMuc,
        nguonThu: nguonThu.trim() || undefined,
        ghiChu,
      });

      if (!kq.thanhCong) {
        setLoi(kq.thongBao);
        return;
      }

      router.push('/giao-dich');
    } catch (err) {
      console.error('Lỗi lưu khoản thu:', err);
      setLoi('Không thể lưu khoản thu do lỗi kết nối hoặc dữ liệu.');
    } finally {
      setDangLuu(false);
    }
  };

  return (
    <PageShell
      title="Thêm khoản thu mới"
      subtitle="Ghi nhận nguồn tiền vào và phân loại theo danh mục thu"
      badge="Dòng tiền vào"
      actions={
        <Link
          href="/giao-dich/them-chi"
          className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-slate-700 whitespace-nowrap transition-colors"
        >
          Chuyển sang Thêm chi
        </Link>
      }
    >
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 sm:gap-6">
        <form
          onSubmit={xuLySubmit}
          className="xl:col-span-8 bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-6 md:p-8 space-y-5 shadow-2xs"
        >
          {loi && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 text-rose-700 px-4 py-3 text-xs sm:text-sm font-medium">
              {loi}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
              Số tiền thu (VNĐ)
            </label>
            <input
              type="number"
              min={1}
              step={1}
              placeholder="0"
              value={soTien}
              onChange={(e) => setSoTien(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-xl sm:text-2xl font-bold money-num text-slate-900"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Danh mục thu
              </label>
              <select
                value={maDanhMuc}
                onChange={(e) => setMaDanhMuc(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-medium"
                required
              >
                {dsDanhMuc.map((dm) => (
                  <option key={dm.maDanhMuc} value={dm.maDanhMuc}>
                    {dm.tenDanhMuc}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Ngày giao dịch
              </label>
              <input
                type="date"
                value={ngayGiaoDich}
                onChange={(e) => setNgayGiaoDich(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-medium"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
              Nguồn thu (tùy chọn)
            </label>
            <input
              type="text"
              value={nguonThu}
              onChange={(e) => setNguonThu(e.target.value)}
              placeholder="VD: Lương công ty, thưởng dự án, bán hàng..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
              Ghi chú
            </label>
            <textarea
              rows={3}
              value={ghiChu}
              onChange={(e) => setGhiChu(e.target.value)}
              placeholder="Ghi chú chi tiết về khoản thu..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 sm:gap-3 pt-2">
            <Link
              href="/giao-dich"
              className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors"
            >
              Hủy
            </Link>
            <button
              type="submit"
              disabled={dangLuu}
              className="inline-flex items-center justify-center rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold px-6 py-2.5 cursor-pointer disabled:opacity-60 transition-colors"
            >
              {dangLuu ? 'Đang lưu...' : 'Lưu khoản thu'}
            </button>
          </div>
        </form>

        <aside className="xl:col-span-4 bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 space-y-3 h-fit shadow-2xs">
          <h2 className="text-sm font-bold text-slate-900">Ghi chú thao tác</h2>
          <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
            Khoản thu sau khi lưu sẽ cập nhật ngay vào tổng thu và số dư hiện tại trên trang Giao dịch & Thống kê.
          </p>
        </aside>
      </div>
    </PageShell>
  );
}