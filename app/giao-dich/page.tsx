'use client';

import Link from 'next/link';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { PageShell } from '@/components/PageShell';
import { formatNgayVN, formatTienVND } from '@/components/AppNav';
import { DanhMucDB } from '@/lib/db/danhMucDB';
import { AuthService } from '@/lib/services/authService';
import { TransactionService } from '@/lib/services/transactionService';
import { DanhMuc, GiaoDichChiTiet, LoaiGiaoDich } from '@/lib/types';

export interface GiaoDichDangSuaState {
  maGiaoDich: string;
  maNguoiDung: string;
  maDanhMuc: string;
  loaiGiaoDich: LoaiGiaoDich;
  soTien: number;
  ngayGiaoDich: string;
  ghiChu: string;
}

interface ModalSuaGiaoDichProps {
  giaoDich: GiaoDichDangSuaState;
  dsDanhMuc: DanhMuc[];
  onClose: () => void;
  onSaved: (thongBao: string, isError?: boolean) => Promise<void> | void;
}

function ModalSuaGiaoDich({
  giaoDich,
  dsDanhMuc,
  onClose,
  onSaved,
}: ModalSuaGiaoDichProps) {
  const [loaiGiaoDich, setLoaiGiaoDich] = useState<LoaiGiaoDich>(
    giaoDich.loaiGiaoDich
  );
  const [soTien, setSoTien] = useState<string>(
    String(Math.round(Number(giaoDich.soTien) || 0))
  );
  const [ngayGiaoDich, setNgayGiaoDich] = useState<string>(
    String(giaoDich.ngayGiaoDich).slice(0, 10)
  );
  const [ghiChu, setGhiChu] = useState<string>(giaoDich.ghiChu ?? '');

  const dsDanhMucTheoLoai = useMemo(
    () => dsDanhMuc.filter((dm) => dm.loaiDanhMuc === loaiGiaoDich),
    [dsDanhMuc, loaiGiaoDich]
  );

  const [maDanhMuc, setMaDanhMuc] = useState<string>(() => {
    const hopLeBanDau = dsDanhMuc.filter(
      (dm) => dm.loaiDanhMuc === giaoDich.loaiGiaoDich
    );
    if (hopLeBanDau.some((dm) => dm.maDanhMuc === giaoDich.maDanhMuc)) {
      return giaoDich.maDanhMuc;
    }
    return hopLeBanDau[0]?.maDanhMuc ?? giaoDich.maDanhMuc;
  });

  const [dangLuu, setDangLuu] = useState(false);
  const [loiForm, setLoiForm] = useState('');

  const doiLoaiGiaoDich = (loaiMoi: LoaiGiaoDich) => {
    setLoaiGiaoDich(loaiMoi);
    const hopLe = dsDanhMuc.filter((dm) => dm.loaiDanhMuc === loaiMoi);
    if (!hopLe.some((dm) => dm.maDanhMuc === maDanhMuc)) {
      setMaDanhMuc(hopLe[0]?.maDanhMuc ?? '');
    }
  };

  const xuLySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (dangLuu) return;
    setLoiForm('');

    const soTienNguyen = Math.round(Number(soTien));
    setDangLuu(true);
    try {
      const kq = await TransactionService.suaGiaoDich({
        maGiaoDich: giaoDich.maGiaoDich,
        maNguoiDung: giaoDich.maNguoiDung,
        soTien: soTienNguyen,
        ngayGiaoDich: ngayGiaoDich.trim(),
        maDanhMuc,
        loaiGiaoDich,
        ghiChu,
      });

      if (!kq.thanhCong) {
        setLoiForm(kq.thongBao);
        return;
      }

      await onSaved(kq.thongBao, false);
      onClose();
    } catch (err) {
      console.error('Lỗi cập nhật giao dịch:', err);
      setLoiForm('Không thể cập nhật giao dịch do lỗi kết nối.');
    } finally {
      setDangLuu(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-slate-900">
              Sửa giao dịch
            </h3>
            <p className="text-xs text-slate-500">
              Cập nhật số tiền, loại, danh mục, ngày và ghi chú
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2.5 py-1 text-sm font-semibold text-slate-500 hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
          >
            ✕
          </button>
        </div>

        {loiForm && (
          <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs sm:text-sm text-rose-700">
            {loiForm}
          </div>
        )}

        <form onSubmit={xuLySubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Loại giao dịch
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => doiLoaiGiaoDich('CHI')}
                className={`rounded-xl border py-2 text-xs sm:text-sm font-semibold cursor-pointer transition-colors ${loaiGiaoDich === 'CHI'
                    ? 'border-rose-600 bg-rose-600 text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
              >
                Chi tiêu (CHI)
              </button>
              <button
                type="button"
                onClick={() => doiLoaiGiaoDich('THU')}
                className={`rounded-xl border py-2 text-xs sm:text-sm font-semibold cursor-pointer transition-colors ${loaiGiaoDich === 'THU'
                    ? 'border-emerald-600 bg-emerald-600 text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
              >
                Thu nhập (THU)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Số tiền (VNĐ)
              </label>
              <input
                type="number"
                min={1}
                step={1}
                required
                value={soTien}
                onChange={(e) => setSoTien(e.target.value.replace(/[^0-9]/g, ''))}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-900 outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Ngày giao dịch
              </label>
              <input
                type="date"
                required
                value={ngayGiaoDich}
                onChange={(e) => setNgayGiaoDich(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs sm:text-sm text-slate-900 outline-none focus:border-blue-600"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Danh mục
            </label>
            <select
              value={maDanhMuc}
              onChange={(e) => setMaDanhMuc(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-900 outline-none focus:border-blue-600"
            >
              {dsDanhMucTheoLoai.map((dm) => (
                <option key={dm.maDanhMuc} value={dm.maDanhMuc}>
                  {dm.tenDanhMuc}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Ghi chú
            </label>
            <input
              type="text"
              value={ghiChu}
              onChange={(e) => setGhiChu(e.target.value)}
              placeholder="Ghi chú thêm (tùy chọn)..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs sm:text-sm text-slate-900 outline-none focus:border-blue-600"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={dangLuu}
              className="rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-4 py-2 text-xs sm:text-sm font-semibold text-slate-700 cursor-pointer disabled:opacity-50"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={dangLuu}
              className="rounded-xl bg-[#174ea6] hover:bg-blue-800 px-4 py-2 text-xs sm:text-sm font-semibold text-white cursor-pointer disabled:opacity-50"
            >
              {dangLuu ? 'Đang lưu...' : 'Lưu thay đổi'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function GiaoDichPage() {
  const [maNguoiDung, setMaNguoiDung] = useState('ND002');
  const [dsGiaoDich, setDsGiaoDich] = useState<GiaoDichChiTiet[]>([]);
  const [dsDanhMuc, setDsDanhMuc] = useState<DanhMuc[]>([]);
  const [loaiLoc, setLoaiLoc] = useState<'TAT_CA' | LoaiGiaoDich>('TAT_CA');
  const [maDanhMucLoc, setMaDanhMucLoc] = useState('');
  const [tuKhoa, setTuKhoa] = useState('');
  const [dangTai, setDangTai] = useState(true);
  const [dangXoaId, setDangXoaId] = useState<string | null>(null);
  const [giaoDichDangSua, setGiaoDichDangSua] =
    useState<GiaoDichDangSuaState | null>(null);
  const [thongBao, setThongBao] = useState<{
    loai: 'thanh-cong' | 'loi';
    noiDung: string;
  } | null>(null);

  const taiDuLieu = useCallback(async (maND: string) => {
    setDangTai(true);
    try {
      const [gds, dms] = await Promise.all([
        TransactionService.layDanhSachGiaoDich(maND),
        DanhMucDB.truyVanDanhMuc(maND),
      ]);
      setDsGiaoDich(gds);
      setDsDanhMuc(dms);
    } catch (err) {
      console.error('Lỗi tải danh sách giao dịch:', err);
      setThongBao({
        loai: 'loi',
        noiDung: 'Không thể tải danh sách giao dịch. Vui lòng thử lại.',
      });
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
        await taiDuLieu(maND);
      } catch (err) {
        console.error('Lỗi khởi tạo trang giao dịch:', err);
        if (active) setDangTai(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [taiDuLieu]);

  const mapDanhMuc = useMemo(() => {
    const dict: Record<string, DanhMuc> = {};
    for (const dm of dsDanhMuc) dict[dm.maDanhMuc] = dm;
    return dict;
  }, [dsDanhMuc]);

  const tongHop = useMemo(() => {
    let tongThu = 0;
    let tongChi = 0;
    for (const gd of dsGiaoDich) {
      if (gd.loaiGiaoDich === 'THU') tongThu += gd.soTien;
      else tongChi += gd.soTien;
    }
    const soDu = tongThu - tongChi;
    const tyLeTietKiem =
      tongThu > 0 ? Math.round(((tongThu - tongChi) / tongThu) * 100) : 0;
    return { tongThu, tongChi, soDu, tyLeTietKiem };
  }, [dsGiaoDich]);

  const dsLoc = useMemo(() => {
    const kw = tuKhoa.trim().toLowerCase();
    return dsGiaoDich.filter((gd) => {
      if (loaiLoc !== 'TAT_CA' && gd.loaiGiaoDich !== loaiLoc) return false;
      if (maDanhMucLoc && gd.maDanhMuc !== maDanhMucLoc) return false;
      if (kw) {
        const tenDM = mapDanhMuc[gd.maDanhMuc]?.tenDanhMuc?.toLowerCase() ?? '';
        const ghiChu = (gd.ghiChu ?? '').toLowerCase();
        if (!tenDM.includes(kw) && !ghiChu.includes(kw)) return false;
      }
      return true;
    });
  }, [dsGiaoDich, loaiLoc, maDanhMucLoc, tuKhoa, mapDanhMuc]);

  const coBoLoc = Boolean(loaiLoc !== 'TAT_CA' || maDanhMucLoc || tuKhoa.trim());

  const datLaiBoLoc = () => {
    setLoaiLoc('TAT_CA');
    setMaDanhMucLoc('');
    setTuKhoa('');
  };

  const moSuaGiaoDich = (gd: GiaoDichChiTiet) => {
    setThongBao(null);
    setGiaoDichDangSua({
      maGiaoDich: gd.maGiaoDich,
      maNguoiDung: gd.maNguoiDung || maNguoiDung,
      maDanhMuc: gd.maDanhMuc,
      loaiGiaoDich: gd.loaiGiaoDich,
      soTien: Math.round(Number(gd.soTien) || 0),
      ngayGiaoDich: String(gd.ngayGiaoDich).slice(0, 10),
      ghiChu: gd.ghiChu ?? '',
    });
  };

  const xuLyXoa = async (gd: GiaoDichChiTiet) => {
    if (dangXoaId) return;
    const xacNhan = window.confirm(
      `Xóa giao dịch ${gd.loaiGiaoDich === 'THU' ? 'thu' : 'chi'} ${formatTienVND(
        gd.soTien
      )} ngày ${formatNgayVN(gd.ngayGiaoDich)}?`
    );
    if (!xacNhan) return;

    setDangXoaId(gd.maGiaoDich);
    setThongBao(null);
    try {
      const kq = await TransactionService.xoaGiaoDich(gd.maGiaoDich, maNguoiDung);
      setThongBao({
        loai: kq.thanhCong ? 'thanh-cong' : 'loi',
        noiDung: kq.thongBao,
      });
      if (kq.thanhCong) {
        await taiDuLieu(maNguoiDung);
      }
    } catch (err) {
      console.error('Lỗi xóa giao dịch:', err);
      setThongBao({
        loai: 'loi',
        noiDung: 'Không thể xóa giao dịch do lỗi kết nối.',
      });
    } finally {
      setDangXoaId(null);
    }
  };

  return (
    <PageShell
      title="Tổng quan & Quản lý giao dịch"
      subtitle="Theo dõi số dư khả dụng, dòng tiền thu chi và lịch sử ghi chép chi tiết"
      badge="Sổ giao dịch"
      showHomeButton={false}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/giao-dich/them-thu"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold whitespace-nowrap shadow-2xs transition-colors"
          >
            <span>+ Thêm thu</span>
          </Link>
          <Link
            href="/giao-dich/them-chi"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold whitespace-nowrap shadow-2xs transition-colors"
          >
            <span>- Thêm chi</span>
          </Link>
        </div>
      }
    >
      {/* 4 thẻ KPI gradient phong cách Lovely Money */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5 animate-fade-in-up">
        <div className="kpi-blue text-white rounded-2xl p-5 sm:p-6 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs sm:text-sm font-semibold text-white/90">
              Số dư hiện tại
            </span>
            <span className="w-8 h-8 rounded-xl bg-white/20 font-bold flex items-center justify-center text-sm">
              ₫
            </span>
          </div>
          <p className="money-num text-xl sm:text-2xl xl:text-3xl font-extrabold mt-3 break-words">
            {formatTienVND(tongHop.soDu)}
          </p>
          <span className="inline-block mt-3 rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-semibold">
            {dsGiaoDich.length} giao dịch đã ghi
          </span>
        </div>

        <div className="kpi-green text-white rounded-2xl p-5 sm:p-6 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs sm:text-sm font-semibold text-white/90">
              Tổng thu nhập
            </span>
            <span className="w-8 h-8 rounded-xl bg-white/20 font-bold flex items-center justify-center text-sm">
              ↗
            </span>
          </div>
          <p className="money-num text-xl sm:text-2xl xl:text-3xl font-extrabold mt-3 break-words">
            {formatTienVND(tongHop.tongThu)}
          </p>
          <span className="inline-block mt-3 rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-semibold">
            Dòng tiền vào
          </span>
        </div>

        <div className="kpi-rose text-white rounded-2xl p-5 sm:p-6 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs sm:text-sm font-semibold text-white/90">
              Tổng chi tiêu
            </span>
            <span className="w-8 h-8 rounded-xl bg-white/20 font-bold flex items-center justify-center text-sm">
              ↘
            </span>
          </div>
          <p className="money-num text-xl sm:text-2xl xl:text-3xl font-extrabold mt-3 break-words">
            {formatTienVND(tongHop.tongChi)}
          </p>
          <span className="inline-block mt-3 rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-semibold">
            Dòng tiền ra
          </span>
        </div>

        <div className="kpi-amber text-white rounded-2xl p-5 sm:p-6 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs sm:text-sm font-semibold text-white/90">
              Tỷ lệ tích lũy
            </span>
            <span className="w-8 h-8 rounded-xl bg-white/20 font-bold flex items-center justify-center text-sm">
              %
            </span>
          </div>
          <p className="money-num text-xl sm:text-2xl xl:text-3xl font-extrabold mt-3 break-words">
            {tongHop.tyLeTietKiem}%
          </p>
          <span className="inline-block mt-3 rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-semibold">
            {tongHop.soDu >= 0 ? 'Cân đối an toàn' : 'Chi vượt thu'}
          </span>
        </div>
      </section>

      {thongBao && (
        <div
          className={`rounded-xl px-4 py-3 text-xs sm:text-sm font-medium border ${thongBao.loai === 'loi'
              ? 'bg-rose-50 border-rose-200 text-rose-800'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
            }`}
        >
          {thongBao.noiDung}
        </div>
      )}

      {/* Bộ lọc & tìm kiếm */}
      <section className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-xl bg-slate-100 p-1 gap-1">
            {(
              [
                { id: 'TAT_CA', label: 'Tất cả' },
                { id: 'THU', label: 'Khoản thu' },
                { id: 'CHI', label: 'Khoản chi' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setLoaiLoc(tab.id)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${loaiLoc === tab.id
                    ? 'bg-[#174ea6] text-white shadow-2xs'
                    : 'text-slate-600 hover:bg-white hover:text-slate-900'
                  }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
            <select
              value={maDanhMucLoc}
              onChange={(e) => setMaDanhMucLoc(e.target.value)}
              aria-label="Lọc theo danh mục"
              className="w-full sm:w-48 rounded-xl border border-slate-200 px-3 py-2 text-xs sm:text-sm font-medium"
            >
              <option value="">Tất cả danh mục</option>
              {dsDanhMuc.map((dm) => (
                <option key={dm.maDanhMuc} value={dm.maDanhMuc}>
                  {dm.tenDanhMuc} ({dm.loaiDanhMuc === 'THU' ? 'Thu' : 'Chi'})
                </option>
              ))}
            </select>

            <input
              type="search"
              value={tuKhoa}
              onChange={(e) => setTuKhoa(e.target.value)}
              placeholder="Tìm ghi chú, danh mục..."
              className="w-full sm:w-56 rounded-xl border border-slate-200 px-3.5 py-2 text-xs sm:text-sm"
            />

            {coBoLoc && (
              <button
                type="button"
                onClick={datLaiBoLoc}
                className="rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 cursor-pointer transition-colors"
              >
                Xóa lọc
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Bảng lịch sử giao dịch */}
      <section className="bg-white border border-slate-200/90 rounded-2xl shadow-2xs overflow-hidden">
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
          <h2 className="text-sm sm:text-base font-bold text-slate-900">
            Lịch sử giao dịch ({dsLoc.length})
          </h2>
          <Link
            href="/thong-ke"
            className="text-xs font-semibold text-blue-600 hover:underline whitespace-nowrap"
          >
            Xem biểu đồ phân tích →
          </Link>
        </div>

        {dangTai ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Đang tải dữ liệu giao dịch...
          </div>
        ) : dsLoc.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Không có giao dịch nào phù hợp với điều kiện lọc.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm text-left">
              <thead className="bg-slate-50/90 text-xs font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 sm:px-6 py-3.5">Ngày</th>
                  <th className="px-4 sm:px-6 py-3.5">Loại</th>
                  <th className="px-4 sm:px-6 py-3.5">Danh mục</th>
                  <th className="px-4 sm:px-6 py-3.5">Ghi chú</th>
                  <th className="px-4 sm:px-6 py-3.5 text-right">Số tiền</th>
                  <th className="px-4 sm:px-6 py-3.5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {dsLoc.map((gd) => {
                  const isThu = gd.loaiGiaoDich === 'THU';
                  const dm = mapDanhMuc[gd.maDanhMuc];
                  return (
                    <tr
                      key={gd.maGiaoDich}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      <td className="px-4 sm:px-6 py-3.5 text-slate-700 whitespace-nowrap">
                        {formatNgayVN(gd.ngayGiaoDich)}
                      </td>
                      <td className="px-4 sm:px-6 py-3.5 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${isThu
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-rose-50 text-rose-700 border border-rose-200'
                            }`}
                        >
                          {isThu ? 'Thu nhập' : 'Chi tiêu'}
                        </span>
                      </td>
                      <td className="px-4 sm:px-6 py-3.5 font-semibold text-slate-900">
                        {dm?.tenDanhMuc ?? gd.maDanhMuc}
                      </td>
                      <td className="px-4 sm:px-6 py-3.5 text-slate-500 max-w-xs truncate">
                        {gd.ghiChu || '—'}
                      </td>
                      <td
                        className={`px-4 sm:px-6 py-3.5 text-right money-num font-bold whitespace-nowrap ${isThu ? 'text-emerald-600' : 'text-rose-600'
                          }`}
                      >
                        {isThu ? '+' : '-'}
                        {formatTienVND(gd.soTien)}
                      </td>
                      <td className="px-4 sm:px-6 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => moSuaGiaoDich(gd)}
                            className="rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 px-2.5 py-1 text-xs font-semibold text-blue-700 cursor-pointer transition-colors"
                          >
                            Sửa
                          </button>
                          <button
                            type="button"
                            onClick={() => xuLyXoa(gd)}
                            disabled={dangXoaId === gd.maGiaoDich}
                            className="rounded-lg border border-slate-200 hover:border-rose-200 hover:bg-rose-50 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:text-rose-700 cursor-pointer disabled:opacity-50 transition-colors"
                          >
                            {dangXoaId === gd.maGiaoDich
                              ? 'Đang xóa...'
                              : 'Xóa'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {giaoDichDangSua && (
        <ModalSuaGiaoDich
          key={giaoDichDangSua.maGiaoDich}
          giaoDich={giaoDichDangSua}
          dsDanhMuc={dsDanhMuc}
          onClose={() => setGiaoDichDangSua(null)}
          onSaved={async (noiDung, isError) => {
            setThongBao({
              loai: isError ? 'loi' : 'thanh-cong',
              noiDung,
            });
            await taiDuLieu(maNguoiDung);
          }}
        />
      )}
    </PageShell>
  );
}