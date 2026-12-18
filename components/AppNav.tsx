'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { AuthService } from '@/lib/services/authService';
import { VaiTro } from '@/lib/types';

const USER_NAV_ITEMS = [
  { href: '/giao-dich', label: 'Giao dịch', short: 'GD' },
  { href: '/giao-dich/them-thu', label: 'Thêm thu', short: '+T' },
  { href: '/giao-dich/them-chi', label: 'Thêm chi', short: '-C' },
  { href: '/ke-hoach-chi-tieu', label: 'Kế hoạch tháng', short: 'KH' },
  { href: '/canh-bao', label: 'Cảnh báo', short: 'CB' },
  { href: '/thong-ke', label: 'Thống kê & Biểu đồ', short: 'TK' },
  { href: '/danh-muc-va-canh-bao', label: 'Danh mục & Ngưỡng', short: 'DM' },
  { href: '/xuat-bao-cao', label: 'Xuất báo cáo', short: 'BC' },
];

const ADMIN_NAV_ITEMS = [
  { href: '/quan-tri', label: 'Quản trị hệ thống', short: 'QT' },
];

const SIDEBAR_MODE_KEY = 'qlct_sidebar_mode';
type SidebarMode = 'full' | 'compact' | 'hidden';

function docCheDoSidebarLuuTru(): SidebarMode {
  if (typeof window === 'undefined') return 'full';
  try {
    const saved = localStorage.getItem(SIDEBAR_MODE_KEY) as SidebarMode | null;
    if (saved === 'full' || saved === 'compact' || saved === 'hidden') {
      return saved;
    }
  } catch {
    // Bỏ qua lỗi lưu trữ trình duyệt
  }
  return 'full';
}

export function formatNgayVN(isoDate: string): string {
  if (!isoDate) return '—';
  const parts = isoDate.slice(0, 10).split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function formatTienVND(soTien: number): string {
  return `${Math.round(soTien || 0).toLocaleString('vi-VN')} đ`;
}

export function AppNav({
  title,
  subtitle,
  roleScope = 'USER',
  backHref,
}: {
  title: string;
  subtitle: string;
  roleScope?: VaiTro;
  backHref?: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [tenHienThi, setTenHienThi] = useState<string>(
    roleScope === 'ADMIN' ? 'Quản trị viên' : 'Người dùng'
  );
  const [moMobile, setMoMobile] = useState(false);
  const [dangXuat, setDangXuat] = useState(false);
  const [cheDoSidebar, setCheDoSidebar] = useState<SidebarMode>(() =>
    docCheDoSidebarLuuTru()
  );

  const trangChinhHref = roleScope === 'ADMIN' ? '/quan-tri' : '/giao-dich';
  const laTrangChinh = pathname === trangChinhHref;
  const hienThiNutQuayLai = !laTrangChinh && Boolean(backHref);

  const thuNho = cheDoSidebar === 'compact';
  const anHoanToan = cheDoSidebar === 'hidden';

  useEffect(() => {
    let active = true;
    void AuthService.layPhienTheoVaiTro(roleScope).then((phien) => {
      if (active && phien) setTenHienThi(phien.hoTen);
    });
    return () => {
      active = false;
    };
  }, [roleScope]);

  const doiCheDoSidebar = (mode: SidebarMode) => {
    setCheDoSidebar(mode);
    try {
      localStorage.setItem(SIDEBAR_MODE_KEY, mode);
    } catch {
      // Bỏ qua lỗi lưu trữ trình duyệt
    }
  };

  const xuLyQuayLai = () => {
    setMoMobile(false);
    if (backHref) {
      router.push(backHref);
      return;
    }
    if (typeof window !== 'undefined' && window.history.length > 1) {
      router.back();
      return;
    }
    router.push(trangChinhHref);
  };

  const xuLyDangXuat = async () => {
    if (dangXuat) return;
    setDangXuat(true);
    try {
      await AuthService.dangXuat(roleScope);
    } finally {
      window.location.replace('/dang-nhap');
    }
  };

  const navItems = roleScope === 'ADMIN' ? ADMIN_NAV_ITEMS : USER_NAV_ITEMS;

  const renderSidebar = (isMobileDrawer = false) => {
    const compact = !isMobileDrawer && thuNho;

    return (
      <aside
        className={`flex flex-col justify-between h-full bg-gradient-to-b from-[#174ea6] to-[#1e3a8a] text-white overflow-y-auto transition-[width] duration-150 ${compact ? 'w-20' : 'w-64'
          }`}
      >
        <div className={`${compact ? 'p-2.5' : 'p-4'} space-y-4`}>
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/15">
            {!compact ? (
              <div className="min-w-0">
                <p className="text-sm font-extrabold tracking-wide uppercase truncate">
                  CHI TIÊU NHÓM 3
                </p>
                <p className="text-[11px] text-blue-100/80 truncate">
                  {roleScope === 'ADMIN' ? 'Quản trị hệ thống' : tenHienThi}
                </p>
              </div>
            ) : (
              <div className="mx-auto w-10 h-10 rounded-xl bg-white/15 font-extrabold text-xs flex items-center justify-center">
                N3
              </div>
            )}

            {!isMobileDrawer && (
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => doiCheDoSidebar(compact ? 'full' : 'compact')}
                  title={compact ? 'Mở rộng menu' : 'Thu nhỏ menu'}
                  className="rounded-lg bg-white/10 hover:bg-white/20 px-2 py-1 text-xs font-semibold cursor-pointer transition-colors"
                >
                  {compact ? '»' : '«'}
                </button>
                <button
                  type="button"
                  onClick={() => doiCheDoSidebar('hidden')}
                  title="Ẩn thanh menu"
                  className="rounded-lg bg-white/10 hover:bg-white/20 px-2 py-1 text-xs font-semibold cursor-pointer transition-colors"
                >
                  ✕
                </button>
              </div>
            )}
          </div>

          {!compact && (
            <div className="rounded-xl bg-white/10 px-3 py-2 text-xs text-blue-50">
              <p className="font-semibold truncate">{title}</p>
              <p className="text-[11px] text-blue-100/75 line-clamp-1 mt-0.5">
                {subtitle}
              </p>
            </div>
          )}

          <nav aria-label="Menu điều hướng dọc" className="space-y-1">
            {navItems.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMoMobile(false)}
                  title={item.label}
                  className={`flex items-center ${compact ? 'justify-center px-2 py-2.5' : 'px-3 py-2.5'
                    } rounded-xl text-xs sm:text-sm font-medium transition-colors ${active
                      ? 'bg-[#2563eb] text-white font-semibold shadow-xs ring-1 ring-white/25'
                      : 'text-blue-100/85 hover:bg-white/10 hover:text-white'
                    }`}
                >
                  {compact ? (
                    <span className="text-xs font-bold">{item.short}</span>
                  ) : (
                    <span className="truncate">{item.label}</span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className={`${compact ? 'p-2.5' : 'p-4'} border-t border-white/15 space-y-2`}>
          <button
            type="button"
            onClick={xuLyDangXuat}
            disabled={dangXuat}
            className="w-full rounded-xl bg-white/10 hover:bg-rose-500/90 text-white text-xs font-semibold px-3 py-2 cursor-pointer transition-colors"
          >
            {compact ? '⎋' : dangXuat ? 'Đang đăng xuất...' : 'Đăng xuất'}
          </button>
          {!compact && (
            <p className="text-[11px] text-blue-100/70">
              KTPM K24A • Phiên bản 1.0
            </p>
          )}
        </div>
      </aside>
    );
  };

  return (
    <>
      {/* Thanh mobile */}
      <div className="lg:hidden sticky top-0 z-30 bg-white border-b border-slate-200 px-3 py-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {hienThiNutQuayLai && (
            <button
              type="button"
              onClick={xuLyQuayLai}
              className="shrink-0 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700 cursor-pointer"
            >
              ← Quay lại
            </button>
          )}
          <div className="min-w-0">
            <p className="text-sm font-bold text-slate-900 truncate">{title}</p>
            <p className="text-[11px] text-slate-500 truncate">{tenHienThi}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setMoMobile((prev) => !prev)}
          className="shrink-0 rounded-xl bg-[#174ea6] text-white px-3 py-1.5 text-xs font-semibold cursor-pointer"
        >
          {moMobile ? 'Đóng' : 'Menu'}
        </button>
      </div>

      {moMobile && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="relative z-10 h-full">{renderSidebar(true)}</div>
          <div
            className="flex-1 bg-slate-900/40"
            onClick={() => setMoMobile(false)}
          />
        </div>
      )}

      {anHoanToan ? (
        <div className="hidden lg:block fixed top-4 left-4 z-40">
          <button
            type="button"
            onClick={() => doiCheDoSidebar('full')}
            className="rounded-xl bg-[#174ea6] hover:bg-[#1e3a8a] text-white text-xs font-bold px-3.5 py-2 shadow-sm cursor-pointer"
          >
            ☰ Menu
          </button>
        </div>
      ) : (
        <>
          <div
            className={`hidden lg:block lg:shrink-0 transition-[width] duration-150 ${thuNho ? 'lg:w-20' : 'lg:w-64'
              }`}
            aria-hidden="true"
          />
          <div className="hidden lg:block fixed top-0 left-0 bottom-0 z-40">
            {renderSidebar(false)}
          </div>
        </>
      )}
    </>
  );
}