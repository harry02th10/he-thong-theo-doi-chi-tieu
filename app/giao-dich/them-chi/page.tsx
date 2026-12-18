'use client';

import Link from 'next/link';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PageShell } from '@/components/PageShell';
import { AuthService } from '@/lib/services/authService';
import { BudgetService } from '@/lib/services/budgetService';
import { TransactionService } from '@/lib/services/transactionService';
import { DanhMuc } from '@/lib/types';

interface ThongTinHanMuc {
  hanMuc: number;
  daChi: number;
}

const formatTienVND = (value: number) =>
  `${Math.round(value).toLocaleString('vi-VN')} đ`;

export default function ThemChiPage() {
  const router = useRouter();

  const [maNguoiDung, setMaNguoiDung] = useState('ND002');
  const [dsDanhMuc, setDsDanhMuc] = useState<DanhMuc[]>([]);
  const [maDanhMuc, setMaDanhMuc] = useState('');
  const [soTien, setSoTien] = useState('');
  const [ngayGiaoDich, setNgayGiaoDich] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [phuongThucThanhToan, setPhuongThucThanhToan] = useState('Tiền mặt');
  const [ghiChu, setGhiChu] = useState('');
  const [thongTinHanMuc, setThongTinHanMuc] = useState<ThongTinHanMuc>({
    hanMuc: 0,
    daChi: 0,
  });
  const [dangTaiHanMuc, setDangTaiHanMuc] = useState(false);
  const [thongBao, setThongBao] = useState<{
    loai: 'loi' | 'canh-bao';
    noiDung: string;
  } | null>(null);
  const [dangLuu, setDangLuu] = useState(false);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const user = await AuthService.layNguoiDungHienTai();
        const maND = user?.maNguoiDung ?? 'ND002';
        const locLoai = await TransactionService.layDanhSachDanhMuc(maND, 'CHI');
        if (!active) return;
        setMaNguoiDung(maND);
        setDsDanhMuc(locLoai);
        if (locLoai[0]) setMaDanhMuc(locLoai[0].maDanhMuc);
      } catch (err) {
        console.error('Lỗi tải danh mục chi:', err);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!maDanhMuc || !ngayGiaoDich) return;
    let active = true;

    const [namStr, thangStr] = ngayGiaoDich.split('-');
    const nam = Number(namStr);
    const thang = Number(thangStr);
    if (!nam || !thang) return;

    void (async () => {
      setDangTaiHanMuc(true);
      try {
        const [dsHanMuc, dsGiaoDich] = await Promise.all([
          BudgetService.layDanhSachHanMuc(maNguoiDung, thang, nam),
          TransactionService.layDanhSachGiaoDich(maNguoiDung),
        ]);
        if (!active) return;

        const hanMucItem = dsHanMuc.find(
          (item) => item.maDanhMuc === maDanhMuc
        );
        const hanMuc = Number(hanMucItem?.soTienHanMuc ?? 0);

        const prefixThang = `${namStr}-${thangStr}`;
        const daChi = dsGiaoDich
          .filter(
            (gd) =>
              gd.loaiGiaoDich === 'CHI' &&
              gd.maDanhMuc === maDanhMuc &&
              String(gd.ngayGiaoDich).startsWith(prefixThang)
          )
          .reduce((sum, gd) => sum + Number(gd.soTien || 0), 0);

        setThongTinHanMuc({ hanMuc, daChi });
      } catch (err) {
        console.error('Lỗi tải hạn mức danh mục:', err);
        if (active) setThongTinHanMuc({ hanMuc: 0, daChi: 0 });
      } finally {
        if (active) setDangTaiHanMuc(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [maNguoiDung, maDanhMuc, ngayGiaoDich]);

  const metricsHanMuc = useMemo(() => {
    const soTienNhap = Math.max(0, Number(soTien) || 0);
    const { hanMuc, daChi } = thongTinHanMuc;
    const tongSauKhiThem = daChi + soTienNhap;
    const phanTram = hanMuc > 0 ? (tongSauKhiThem / hanMuc) * 100 : 0;
    const widthBar = Math.min(Math.max(phanTram, 0), 100);
    const laVuot = hanMuc > 0 && phanTram >= 100;
    const laCanhBao = hanMuc > 0 && phanTram >= 80 && phanTram < 100;

    return {
      soTienNhap,
      hanMuc,
      daChi,
      tongSauKhiThem,
      phanTram,
      widthBar,
      laVuot,
      laCanhBao,
    };
  }, [soTien, thongTinHanMuc]);

  const xuLySubmit = async (e: FormEvent) => {
    e.preventDefault();
    setThongBao(null);

    const tien = Math.round(Number(soTien));
    if (!Number.isFinite(tien) || tien <= 0) {
      setThongBao({
        loai: 'loi',
        noiDung: 'Số tiền giao dịch phải là số nguyên dương lớn hơn 0 VNĐ.',
      });
      return;
    }

    if (!maDanhMuc) {
      setThongBao({
        loai: 'loi',
        noiDung: 'Vui lòng chọn danh mục chi.',
      });
      return;
    }

    setDangLuu(true);
    try {
      const kq = await TransactionService.themKhoanChi({
        maNguoiDung,
        soTien: tien,
        ngayGiaoDich,
        maDanhMuc,
        phuongThucThanhToan,
        ghiChu,
      });

      if (!kq.thanhCong) {
        setThongBao({ loai: 'loi', noiDung: kq.thongBao });
        return;
      }

      if (kq.canhBaoNganSach?.coCanhBao) {
        setThongBao({
          loai: 'canh-bao',
          noiDung: `${kq.thongBao} Đang chuyển về danh sách giao dịch...`,
        });
        setTimeout(() => {
          router.push('/giao-dich');
        }, 1400);
        return;
      }

      router.push('/giao-dich');
    } catch (err) {
      console.error('Lỗi lưu khoản chi:', err);
      setThongBao({
        loai: 'loi',
        noiDung: 'Không thể lưu khoản chi do lỗi kết nối hoặc dữ liệu.',
      });
    } finally {
      setDangLuu(false);
    }
  };

  const tenDanhMucChon =
    dsDanhMuc.find((dm) => dm.maDanhMuc === maDanhMuc)?.tenDanhMuc ??
    'Danh mục';
  const [namLabel, thangLabel] = ngayGiaoDich.split('-');
  const thangNamLabel =
    thangLabel && namLabel ? `${thangLabel}/${namLabel}` : ngayGiaoDich;

  const boxClass = metricsHanMuc.laVuot
    ? 'border-rose-200 bg-rose-50/90'
    : metricsHanMuc.laCanhBao
      ? 'border-amber-200 bg-amber-50/90'
      : 'border-emerald-200 bg-emerald-50/80';

  const textClass = metricsHanMuc.laVuot
    ? 'text-rose-700'
    : metricsHanMuc.laCanhBao
      ? 'text-amber-700'
      : 'text-emerald-700';

  const barClass = metricsHanMuc.laVuot
    ? 'bg-rose-500'
    : metricsHanMuc.laCanhBao
      ? 'bg-amber-500'
      : 'bg-emerald-500';

  return (
    <PageShell
      title="Thêm khoản chi mới"
      subtitle="Ghi nhận chi tiêu thực tế, phương thức thanh toán và tự động kiểm tra hạn mức tháng"
      badge="Dòng tiền ra"
      actions={
        <Link
          href="/giao-dich/them-thu"
          className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-slate-700 whitespace-nowrap transition-colors"
        >
          Chuyển sang Thêm thu
        </Link>
      }
    >
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 sm:gap-6">
        <form
          onSubmit={xuLySubmit}
          className="xl:col-span-8 bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-6 md:p-8 space-y-5 shadow-2xs"
        >
          {thongBao && (
            <div
              className={`rounded-xl px-4 py-3 text-xs sm:text-sm font-medium border ${thongBao.loai === 'canh-bao'
                  ? 'bg-amber-50 border-amber-300 text-amber-900'
                  : 'bg-rose-50 border-rose-200 text-rose-700'
                }`}
            >
              {thongBao.noiDung}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
              Số tiền chi (VNĐ)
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
                Danh mục chi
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

          {metricsHanMuc.hanMuc > 0 && (
            <div
              className={`rounded-xl border px-4 py-3 transition-colors ${boxClass}`}
            >
              <div
                className={`mb-2 flex flex-wrap items-center justify-between gap-2 text-xs font-bold ${textClass}`}
              >
                <span>
                  Hạn mức {tenDanhMucChon} (Tháng {thangNamLabel})
                </span>
                <span className="tabular-nums">
                  {dangTaiHanMuc
                    ? 'Đang cập nhật...'
                    : `${formatTienVND(metricsHanMuc.tongSauKhiThem)} / ${formatTienVND(metricsHanMuc.hanMuc)} (${metricsHanMuc.phanTram.toFixed(1)}%)`}
                </span>
              </div>

              <div className="h-2 w-full overflow-hidden rounded-full bg-white/90">
                <div
                  className={`h-full rounded-full transition-all duration-300 ease-out ${barClass}`}
                  style={{ width: `${metricsHanMuc.widthBar}%` }}
                />
              </div>

              <p className="mt-1.5 text-[11px] font-medium text-slate-600">
                {metricsHanMuc.laVuot
                  ? 'Khoản chi này sẽ làm vượt hạn mức tháng của danh mục.'
                  : metricsHanMuc.laCanhBao
                    ? 'Đã chạm ngưỡng cảnh báo chi tiêu tháng (≥ 80%).'
                    : `Đã chi hiện tại: ${formatTienVND(metricsHanMuc.daChi)}. Mức chi tiêu vẫn trong vùng an toàn.`}
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Phương thức thanh toán
              </label>
              <select
                value={phuongThucThanhToan}
                onChange={(e) => setPhuongThucThanhToan(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-medium"
              >
                <option value="Tiền mặt">Tiền mặt</option>
                <option value="Chuyển khoản">Chuyển khoản</option>
                <option value="Ví điện tử">Ví điện tử</option>
                <option value="Thẻ ngân hàng">Thẻ ngân hàng</option>
              </select>
            </div>

            <div className="hidden sm:block" />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
              Ghi chú
            </label>
            <textarea
              rows={3}
              value={ghiChu}
              onChange={(e) => setGhiChu(e.target.value)}
              placeholder="VD: Tiền trọ, ăn trưa, mua sắm, xăng xe..."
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
              className="inline-flex items-center justify-center rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold px-6 py-2.5 cursor-pointer disabled:opacity-60 transition-colors"
            >
              {dangLuu ? 'Đang lưu...' : 'Lưu khoản chi'}
            </button>
          </div>
        </form>

        <aside className="xl:col-span-4 bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 space-y-3 h-fit shadow-2xs">
          <h2 className="text-sm font-bold text-slate-900">
            Kiểm soát ngân sách tự động
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
            Sau khi lưu, hệ thống sẽ cập nhật tổng chi và số dư hiện tại, đồng thời đối chiếu tổng chi của danh mục trong tháng với hạn mức đã lập để phát cảnh báo nếu chạm ngưỡng hoặc vượt hạn mức.
          </p>
          <div className="pt-1 flex flex-wrap gap-3 text-xs font-semibold">
            <Link
              href="/ke-hoach-chi-tieu"
              className="text-emerald-700 hover:underline"
            >
              Xem kế hoạch tháng →
            </Link>
            <Link href="/canh-bao" className="text-amber-700 hover:underline">
              Danh sách cảnh báo →
            </Link>
          </div>
        </aside>
      </div>
    </PageShell>
  );
}