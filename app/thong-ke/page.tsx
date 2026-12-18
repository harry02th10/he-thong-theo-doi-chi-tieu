'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import { PageShell } from '@/components/PageShell';
import { formatNgayVN, formatTienVND } from '@/components/AppNav';
import { DanhMucDB } from '@/lib/db/danhMucDB';
import { AuthService } from '@/lib/services/authService';
import { ReportService, DuLieuBieuDo } from '@/lib/services/reportService';
import { TransactionService } from '@/lib/services/transactionService';
import { DuLieuThongKe, GiaoDichChiTiet } from '@/lib/types';

const PIE_COLORS = [
  '#059669',
  '#2563eb',
  '#d97706',
  '#e11d48',
  '#7c3aed',
  '#0891b2',
  '#65a30d',
];

type CheDoChiTiet =
  | { loai: 'DANH_MUC'; maDanhMuc: string; tenDanhMuc: string }
  | { loai: 'NGAY'; ngay: string }
  | null;

function polarToCartesian(
  cx: number,
  cy: number,
  r: number,
  angleInDegrees: number
) {
  const angleInRadians = ((angleInDegrees - 90) * Math.PI) / 180.0;
  return {
    x: cx + r * Math.cos(angleInRadians),
    y: cy + r * Math.sin(angleInRadians),
  };
}

function describePieSlice(
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number
) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1';
  return [
    'M',
    cx,
    cy,
    'L',
    start.x,
    start.y,
    'A',
    r,
    r,
    0,
    largeArcFlag,
    0,
    end.x,
    end.y,
    'Z',
  ].join(' ');
}

function formatRutGonTien(soTien: number): string {
  const abs = Math.abs(soTien || 0);
  if (abs >= 1_000_000_000) {
    return `${(soTien / 1_000_000_000).toFixed(1).replace('.', ',')}tỷ`;
  }
  if (abs >= 1_000_000) {
    return `${(soTien / 1_000_000).toFixed(1).replace('.', ',')}tr`;
  }
  if (abs >= 1_000) {
    return `${Math.round(soTien / 1_000).toLocaleString('vi-VN')}k`;
  }
  return `${Math.round(soTien || 0).toLocaleString('vi-VN')}đ`;
}

export default function ThongKePage() {
  const now = new Date();
  const thangHienTai = `${now.getFullYear()}-${String(
    now.getMonth() + 1
  ).padStart(2, '0')}`;
  const homNayStr = now.toISOString().slice(0, 10);

  const [maNguoiDung, setMaNguoiDung] = useState('ND002');
  const [tuNgay, setTuNgay] = useState(`${thangHienTai}-01`);
  const [denNgay, setDenNgay] = useState(homNayStr);
  const [kyDangChon, setKyDangChon] = useState<
    'THANG' | 'QUY' | 'NAM' | 'TUY_CHINH'
  >('THANG');

  const [thongKe, setThongKe] = useState<DuLieuThongKe>({
    tongThu: 0,
    tongChi: 0,
    chenhLech: 0,
    soDuHienTai: 0,
    chiTietTheoDanhMuc: [],
  });
  const [bieuDo, setBieuDo] = useState<DuLieuBieuDo>({
    bieuDoTronCoCauChi: [],
    bieuDoXuHuongTheoNgay: [],
  });

  const [chiTietDangChon, setChiTietDangChon] = useState<CheDoChiTiet>(null);
  const [dsChiTiet, setDsChiTiet] = useState<GiaoDichChiTiet[]>([]);
  const [dangTaiChiTiet, setDangTaiChiTiet] = useState(false);
  const [mapTenDM, setMapTenDM] = useState<Record<string, string>>({});

  const taiThongKe = useCallback(async (maND: string, tu: string, den: string) => {
    try {
      const [tk, bd, dms] = await Promise.all([
        ReportService.thongKeTheoKy(maND, tu, den),
        ReportService.taoDuLieuBieuDo(maND, tu, den),
        DanhMucDB.truyVanDanhMuc(maND),
      ]);
      setThongKe(tk);
      setBieuDo(bd);
      const dict: Record<string, string> = {};
      for (const dm of dms) dict[dm.maDanhMuc] = dm.tenDanhMuc;
      setMapTenDM(dict);
      setChiTietDangChon(null);
      setDsChiTiet([]);
    } catch (err) {
      console.error('Lỗi tải thống kê:', err);
    }
  }, []);

  useEffect(() => {
    let active = true;

    void (async () => {
      try {
        const user = await AuthService.layNguoiDungHienTai();
        const maND = user?.maNguoiDung ?? 'ND002';
        const [tk, bd, dms] = await Promise.all([
          ReportService.thongKeTheoKy(maND, `${thangHienTai}-01`, homNayStr),
          ReportService.taoDuLieuBieuDo(maND, `${thangHienTai}-01`, homNayStr),
          DanhMucDB.truyVanDanhMuc(maND),
        ]);
        if (!active) return;

        setMaNguoiDung(maND);
        setThongKe(tk);
        setBieuDo(bd);
        const dict: Record<string, string> = {};
        for (const dm of dms) dict[dm.maDanhMuc] = dm.tenDanhMuc;
        setMapTenDM(dict);
      } catch (err) {
        console.error('Lỗi khởi tạo trang thống kê:', err);
      }
    })();

    return () => {
      active = false;
    };
  }, [thangHienTai, homNayStr]);

  const chonKyNhanh = async (ky: 'THANG' | 'QUY' | 'NAM') => {
    setKyDangChon(ky);
    const current = new Date();
    const y = current.getFullYear();
    const m = current.getMonth();
    const todayStr = current.toISOString().slice(0, 10);
    let nextTu = `${y}-${String(m + 1).padStart(2, '0')}-01`;
    if (ky === 'QUY') {
      const startM = Math.floor(m / 3) * 3 + 1;
      nextTu = `${y}-${String(startM).padStart(2, '0')}-01`;
    } else if (ky === 'NAM') {
      nextTu = `${y}-01-01`;
    }
    setTuNgay(nextTu);
    setDenNgay(todayStr);
    await taiThongKe(maNguoiDung, nextTu, todayStr);
  };

  const xuLyXemThongKe = async (e: FormEvent) => {
    e.preventDefault();
    setKyDangChon('TUY_CHINH');
    await taiThongKe(maNguoiDung, tuNgay, denNgay);
  };

  const xuLyXemChiTietDanhMuc = async (
    maDanhMuc: string,
    tenDanhMuc: string
  ) => {
    setChiTietDangChon({ loai: 'DANH_MUC', maDanhMuc, tenDanhMuc });
    setDangTaiChiTiet(true);
    try {
      const rows = await ReportService.xemChiTietGiaoDichTheoDanhMuc(
        maNguoiDung,
        maDanhMuc,
        tuNgay,
        denNgay
      );
      setDsChiTiet(rows);
    } catch (err) {
      console.error('Lỗi tải chi tiết danh mục:', err);
      setDsChiTiet([]);
    } finally {
      setDangTaiChiTiet(false);
    }
  };

  const xuLyXemChiTietNgay = async (ngay: string) => {
    setChiTietDangChon({ loai: 'NGAY', ngay });
    setDangTaiChiTiet(true);
    try {
      const rows = await TransactionService.layDanhSachGiaoDich(maNguoiDung, {
        tuNgay: ngay,
        denNgay: ngay,
      });
      setDsChiTiet(rows);
    } catch (err) {
      console.error('Lỗi tải chi tiết theo ngày:', err);
      setDsChiTiet([]);
    } finally {
      setDangTaiChiTiet(false);
    }
  };

  const tongChiDanhMuc = bieuDo.bieuDoTronCoCauChi.reduce(
    (sum, item) => sum + Math.max(0, item.soTien || 0),
    0
  );

  const pieSlices = bieuDo.bieuDoTronCoCauChi
    .map((item, idx) => {
      const value = Math.max(0, item.soTien || 0);
      const ratio = tongChiDanhMuc > 0 ? value / tongChiDanhMuc : 0;
      const sweep = ratio * 360;
      return {
        ...item,
        color: PIE_COLORS[idx % PIE_COLORS.length],
        sweep,
        isFullCircle: sweep >= 359.99,
      };
    })
    .reduce<
      Array<
        (typeof bieuDo.bieuDoTronCoCauChi)[number] & {
          color: string;
          startAngle: number;
          endAngle: number;
          isFullCircle: boolean;
        }
      >
    >((acc, slice) => {
      const startAngle = acc.length > 0 ? acc[acc.length - 1].endAngle : 0;
      const endAngle = startAngle + slice.sweep;
      acc.push({
        ...slice,
        startAngle,
        endAngle,
      });
      return acc;
    }, []);

  const maxXuHuong = Math.max(
    1,
    ...bieuDo.bieuDoXuHuongTheoNgay.flatMap((d) => [d.tongThu, d.tongChi])
  );

  const tyLeTietKiem =
    thongKe.tongThu > 0
      ? Math.round(((thongKe.tongThu - thongKe.tongChi) / thongKe.tongThu) * 100)
      : 0;

  const coDuLieu =
    thongKe.tongThu > 0 ||
    thongKe.tongChi > 0 ||
    thongKe.soDuHienTai !== 0 ||
    thongKe.chiTietTheoDanhMuc.length > 0;

  return (
    <PageShell
      title="Thống kê thu, chi & Biểu đồ trực quan"
      subtitle="Phân tích cơ cấu chi tiêu theo danh mục và xu hướng dòng tiền theo ngày"
      badge="Phân tích dữ liệu"
    >
      {/* Bộ lọc khoảng thời gian */}
      <form
        onSubmit={xuLyXemThongKe}
        className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 md:p-6 shadow-2xs space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Khoảng thời gian thống kê
          </span>
          <div className="inline-flex flex-wrap rounded-xl bg-slate-100 p-1 gap-1">
            <button
              type="button"
              onClick={() => chonKyNhanh('THANG')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${kyDangChon === 'THANG'
                ? 'bg-blue-600 text-white shadow-2xs'
                : 'text-slate-600 hover:bg-white hover:text-slate-900'
                }`}
            >
              Tháng này
            </button>
            <button
              type="button"
              onClick={() => chonKyNhanh('QUY')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${kyDangChon === 'QUY'
                ? 'bg-blue-600 text-white shadow-2xs'
                : 'text-slate-600 hover:bg-white hover:text-slate-900'
                }`}
            >
              Quý này
            </button>
            <button
              type="button"
              onClick={() => chonKyNhanh('NAM')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${kyDangChon === 'NAM'
                ? 'bg-blue-600 text-white shadow-2xs'
                : 'text-slate-600 hover:bg-white hover:text-slate-900'
                }`}
            >
              Năm nay
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-end gap-3 sm:gap-4">
          <div className="w-full sm:w-auto">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
              Từ ngày
            </label>
            <input
              type="date"
              value={tuNgay}
              onChange={(e) => {
                setKyDangChon('TUY_CHINH');
                setTuNgay(e.target.value);
              }}
              className="w-full sm:w-auto rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-medium"
              required
            />
          </div>

          <div className="w-full sm:w-auto">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
              Đến ngày
            </label>
            <input
              type="date"
              value={denNgay}
              onChange={(e) => {
                setKyDangChon('TUY_CHINH');
                setDenNgay(e.target.value);
              }}
              className="w-full sm:w-auto rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-medium"
              required
            />
          </div>

          <button
            type="submit"
            className="w-full sm:w-auto rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-5 py-2.5 cursor-pointer transition-colors"
          >
            Xem thống kê
          </button>
        </div>
      </form>

      {/* 4 thẻ KPI phong cách dashboard */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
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
            {formatTienVND(thongKe.soDuHienTai)}
          </p>
          <span className="inline-block mt-3 rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-semibold">
            Số dư khả dụng
          </span>
        </div>

        <div className="kpi-green text-white rounded-2xl p-5 sm:p-6 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs sm:text-sm font-semibold text-white/90">
              Tổng thu trong kỳ
            </span>
            <span className="w-8 h-8 rounded-xl bg-white/20 font-bold flex items-center justify-center text-sm">
              ↗
            </span>
          </div>
          <p className="money-num text-xl sm:text-2xl xl:text-3xl font-extrabold mt-3 break-words">
            {formatTienVND(thongKe.tongThu)}
          </p>
          <span className="inline-block mt-3 rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-semibold">
            Dòng tiền vào
          </span>
        </div>

        <div className="kpi-rose text-white rounded-2xl p-5 sm:p-6 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs sm:text-sm font-semibold text-white/90">
              Tổng chi trong kỳ
            </span>
            <span className="w-8 h-8 rounded-xl bg-white/20 font-bold flex items-center justify-center text-sm">
              ↘
            </span>
          </div>
          <p className="money-num text-xl sm:text-2xl xl:text-3xl font-extrabold mt-3 break-words">
            {formatTienVND(thongKe.tongChi)}
          </p>
          <span className="inline-block mt-3 rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-semibold">
            Dòng tiền ra
          </span>
        </div>

        <div className="kpi-amber text-white rounded-2xl p-5 sm:p-6 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs sm:text-sm font-semibold text-white/90">
              Chênh lệch (Thu - Chi)
            </span>
            <span className="w-8 h-8 rounded-xl bg-white/20 font-bold flex items-center justify-center text-sm">
              ≡
            </span>
          </div>
          <p className="money-num text-xl sm:text-2xl xl:text-3xl font-extrabold mt-3 break-words">
            {formatTienVND(thongKe.chenhLech)}
          </p>
          <span className="inline-block mt-3 rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-semibold">
            {thongKe.tongThu > 0
              ? `${tyLeTietKiem}% tỷ lệ chênh lệch`
              : thongKe.chenhLech >= 0
                ? 'Cân đối dương'
                : 'Chi vượt thu'}
          </span>
        </div>
      </section>

      {!coDuLieu ? (
        <div className="bg-white border border-slate-200/90 rounded-2xl p-10 sm:p-12 text-center text-sm text-slate-500 shadow-2xs">
          Chưa có dữ liệu giao dịch trong khoảng thời gian này.
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 sm:gap-6">
          {/* Biểu đồ tròn: Cơ cấu chi theo danh mục */}
          <section className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-6 shadow-2xs space-y-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm sm:text-base font-bold text-slate-900">
                Biểu đồ tròn — Cơ cấu chi theo danh mục
              </h2>
              <span className="text-xs font-medium text-slate-400 shrink-0">
                Bấm để xem chi tiết
              </span>
            </div>

            {pieSlices.length === 0 || tongChiDanhMuc <= 0 ? (
              <p className="text-sm text-slate-500 py-8 text-center">
                Chưa có khoản chi trong khoảng thời gian đã chọn.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 sm:gap-6 items-center">
                <div className="sm:col-span-5 flex items-center justify-center">
                  <svg
                    viewBox="0 0 200 200"
                    className="w-44 h-44 sm:w-52 sm:h-52 xl:w-56 xl:h-56"
                    role="img"
                    aria-label="Biểu đồ tròn cơ cấu chi theo danh mục"
                  >
                    {pieSlices.map((slice) => {
                      const isSelected =
                        chiTietDangChon?.loai === 'DANH_MUC' &&
                        chiTietDangChon.maDanhMuc === slice.maDanhMuc;
                      return (
                        <g
                          key={slice.maDanhMuc}
                          onClick={() =>
                            xuLyXemChiTietDanhMuc(
                              slice.maDanhMuc,
                              slice.tenDanhMuc
                            )
                          }
                          className="cursor-pointer transition-opacity hover:opacity-90"
                        >
                          {slice.isFullCircle ? (
                            <circle
                              cx="100"
                              cy="100"
                              r="86"
                              fill={slice.color}
                              stroke="#ffffff"
                              strokeWidth={isSelected ? '4' : '2'}
                            />
                          ) : (
                            <path
                              d={describePieSlice(
                                100,
                                100,
                                86,
                                slice.startAngle,
                                slice.endAngle
                              )}
                              fill={slice.color}
                              stroke="#ffffff"
                              strokeWidth={isSelected ? '4' : '2'}
                            />
                          )}
                        </g>
                      );
                    })}
                    <circle cx="100" cy="100" r="42" fill="#ffffff" />
                    <text
                      x="100"
                      y="95"
                      textAnchor="middle"
                      className="fill-slate-400 text-[9px] font-semibold"
                    >
                      TỔNG CHI
                    </text>
                    <text
                      x="100"
                      y="112"
                      textAnchor="middle"
                      className="fill-slate-900 text-[11px] font-extrabold"
                    >
                      {formatRutGonTien(tongChiDanhMuc)}
                    </text>
                  </svg>
                </div>

                <div className="sm:col-span-7 space-y-2.5">
                  {pieSlices.map((item) => {
                    const selected =
                      chiTietDangChon?.loai === 'DANH_MUC' &&
                      chiTietDangChon.maDanhMuc === item.maDanhMuc;
                    return (
                      <button
                        key={item.maDanhMuc}
                        type="button"
                        onClick={() =>
                          xuLyXemChiTietDanhMuc(item.maDanhMuc, item.tenDanhMuc)
                        }
                        className={`w-full text-left p-3 rounded-xl border cursor-pointer transition-colors ${selected
                          ? 'border-blue-500 bg-blue-50/60'
                          : 'border-slate-200/80 hover:bg-slate-50'
                          }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-sm">
                          <span className="inline-flex items-center gap-2.5 font-semibold text-slate-800 truncate">
                            <span
                              className="w-3 h-3 rounded-full shrink-0"
                              style={{ backgroundColor: item.color }}
                            />
                            <span className="truncate">{item.tenDanhMuc}</span>
                          </span>
                          <span className="money-num font-bold text-slate-900 whitespace-nowrap">
                            {item.tyLePhanTram}%
                          </span>
                        </div>
                        <p className="money-num text-xs text-slate-500 pl-5 mt-1">
                          {formatTienVND(item.soTien)}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </section>

          {/* Biểu đồ cột: Xu hướng Thu / Chi theo ngày */}
          <section className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-6 shadow-2xs space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm sm:text-base font-bold text-slate-900">
                Biểu đồ cột — Xu hướng Thu / Chi theo ngày
              </h2>
              <div className="flex items-center gap-4 text-xs font-semibold text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Thu
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500" /> Chi
                </span>
                <span className="text-slate-400 font-medium hidden sm:inline">
                  Bấm cột để xem chi tiết
                </span>
              </div>
            </div>

            {bieuDo.bieuDoXuHuongTheoNgay.length === 0 ? (
              <p className="text-sm text-slate-500 py-8 text-center">
                Không có dữ liệu theo ngày.
              </p>
            ) : (
              <div className="overflow-x-auto pb-2">
                <div className="min-w-[320px] sm:min-w-[380px] h-64 flex items-end gap-2 sm:gap-3 pt-6 px-2 border-b border-slate-200">
                  {bieuDo.bieuDoXuHuongTheoNgay.map((d) => {
                    const heightThuPct = Math.max(
                      d.tongThu > 0 ? 6 : 0,
                      Math.round((d.tongThu / maxXuHuong) * 100)
                    );
                    const heightChiPct = Math.max(
                      d.tongChi > 0 ? 6 : 0,
                      Math.round((d.tongChi / maxXuHuong) * 100)
                    );
                    const isSelectedDay =
                      chiTietDangChon?.loai === 'NGAY' &&
                      chiTietDangChon.ngay === d.ngay;

                    return (
                      <button
                        key={d.ngay}
                        type="button"
                        onClick={() => xuLyXemChiTietNgay(d.ngay)}
                        className={`flex-1 min-w-[52px] sm:min-w-[56px] h-full flex flex-col items-center justify-end gap-2 rounded-xl px-1 py-1 cursor-pointer transition-colors group ${isSelectedDay
                          ? 'bg-blue-50/80 ring-1 ring-blue-400'
                          : 'hover:bg-slate-50'
                          }`}
                        title={`${formatNgayVN(d.ngay)} — Thu: ${formatTienVND(
                          d.tongThu
                        )}, Chi: ${formatTienVND(d.tongChi)} (Bấm để xem chi tiết)`}
                      >
                        <div className="w-full h-44 flex items-end justify-center gap-1.5">
                          <div
                            className="w-3.5 sm:w-4 rounded-t-lg bg-emerald-500 transition-all duration-300 group-hover:bg-emerald-600"
                            style={{ height: `${heightThuPct}%` }}
                          />
                          <div
                            className="w-3.5 sm:w-4 rounded-t-lg bg-rose-500 transition-all duration-300 group-hover:bg-rose-600"
                            style={{ height: `${heightChiPct}%` }}
                          />
                        </div>
                        <span
                          className={`text-xs font-medium whitespace-nowrap ${isSelectedDay
                            ? 'text-blue-700 font-bold'
                            : 'text-slate-500'
                            }`}
                        >
                          {formatNgayVN(d.ngay).slice(0, 5)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </section>
        </div>
      )}

      {chiTietDangChon && (
        <section className="bg-white border border-slate-200/90 rounded-2xl shadow-2xs overflow-hidden">
          <div className="px-4 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
            <h2 className="text-sm sm:text-base font-bold text-slate-900 truncate">
              {chiTietDangChon.loai === 'DANH_MUC'
                ? `Chi tiết giao dịch danh mục: ${chiTietDangChon.tenDanhMuc} (${dsChiTiet.length})`
                : `Chi tiết giao dịch ngày ${formatNgayVN(chiTietDangChon.ngay)} (${dsChiTiet.length})`}
            </h2>
            <button
              type="button"
              onClick={() => {
                setChiTietDangChon(null);
                setDsChiTiet([]);
              }}
              className="text-xs font-semibold text-slate-500 hover:text-slate-900 shrink-0 cursor-pointer"
            >
              Đóng
            </button>
          </div>

          {dangTaiChiTiet ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Đang tải chi tiết giao dịch...
            </div>
          ) : dsChiTiet.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Không có giao dịch nào trong mục này.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[540px] text-sm text-left">
                <thead className="bg-slate-50/90 text-xs font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-4 sm:px-6 py-3.5">Ngày</th>
                    <th className="px-4 sm:px-6 py-3.5">Loại</th>
                    <th className="px-4 sm:px-6 py-3.5">Danh mục</th>
                    <th className="px-4 sm:px-6 py-3.5">Ghi chú</th>
                    <th className="px-4 sm:px-6 py-3.5 text-right">Số tiền</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {dsChiTiet.map((gd) => {
                    const isThu = gd.loaiGiaoDich === 'THU';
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
                          {mapTenDM[gd.maDanhMuc] ?? gd.maDanhMuc}
                        </td>
                        <td className="px-4 sm:px-6 py-3.5 text-slate-500">
                          {gd.ghiChu || '—'}
                        </td>
                        <td
                          className={`px-4 sm:px-6 py-3.5 text-right money-num font-bold whitespace-nowrap ${isThu ? 'text-emerald-600' : 'text-rose-600'
                            }`}
                        >
                          {isThu ? '+' : '-'}
                          {formatTienVND(gd.soTien)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </PageShell>
  );
}