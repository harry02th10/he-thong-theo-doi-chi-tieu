'use client';

import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { AppNav } from '@/components/AppNav';
import { RoleGuard } from '@/components/RoleGuard';
import { AuthService, PhienNguoiDung } from '@/lib/services/authService';
import { supabase } from '@/lib/supabase';
import { VaiTro } from '@/lib/types';

interface NguoiDungRow {
  ma_nguoi_dung: string;
  ho_ten: string;
  email: string;
  vai_tro: VaiTro;
  trang_thai: boolean;
  nguong_canh_bao: number;
  nhan_email_canh_bao: boolean;
}

interface DanhMucMacDinhRow {
  ma_danh_muc: string;
  ten_danh_muc: string;
  loai_danh_muc: 'THU' | 'CHI';
  la_mac_dinh: boolean;
  mo_ta: string | null;
}

type TabQuanTri = 'TAI_KHOAN' | 'DANH_MUC';

async function truyVanDuLieuQuanTri() {
  return Promise.all([
    AuthService.layPhienTheoVaiTro('ADMIN'),
    supabase
      .from('nguoi_dung')
      .select(
        'ma_nguoi_dung, ho_ten, email, vai_tro, trang_thai, nguong_canh_bao, nhan_email_canh_bao'
      )
      .order('ho_ten', { ascending: true }),
    supabase
      .from('danh_muc')
      .select('ma_danh_muc, ten_danh_muc, loai_danh_muc, la_mac_dinh, mo_ta')
      .eq('la_mac_dinh', true)
      .order('loai_danh_muc', { ascending: true })
      .order('ten_danh_muc', { ascending: true }),
  ]);
}

export default function QuanTriPage() {
  const [adminHienTai, setAdminHienTai] = useState<PhienNguoiDung | null>(null);
  const [tabDangChon, setTabDangChon] = useState<TabQuanTri>('TAI_KHOAN');
  const [dangTai, setDangTai] = useState(true);
  const [dangXuLy, setDangXuLy] = useState(false);

  const [thongBao, setThongBao] = useState<{
    loai: 'thanh-cong' | 'loi';
    noiDung: string;
  } | null>(null);

  // Dữ liệu người dùng
  const [dsNguoiDung, setDsNguoiDung] = useState<NguoiDungRow[]>([]);
  const [tuKhoaUser, setTuKhoaUser] = useState('');
  const [locTrangThai, setLocTrangThai] = useState<'ALL' | 'ACTIVE' | 'LOCKED'>('ALL');
  const [userDangSua, setUserDangSua] = useState<NguoiDungRow | null>(null);

  // Dữ liệu danh mục mặc định
  const [dsDanhMuc, setDsDanhMuc] = useState<DanhMucMacDinhRow[]>([]);
  const [locLoaiDanhMuc, setLocLoaiDanhMuc] = useState<'ALL' | 'THU' | 'CHI'>('ALL');
  const [tenDanhMucMoi, setTenDanhMucMoi] = useState('');
  const [loaiDanhMucMoi, setLoaiDanhMucMoi] = useState<'THU' | 'CHI'>('CHI');
  const [moTaDanhMucMoi, setMoTaDanhMucMoi] = useState('');
  const [danhMucDangSua, setDanhMucDangSua] = useState<DanhMucMacDinhRow | null>(null);

  const apDungDuLieuQuanTri = useCallback(
    (
      phien: PhienNguoiDung | null,
      resUsers: Awaited<ReturnType<typeof truyVanDuLieuQuanTri>>[1],
      resCats: Awaited<ReturnType<typeof truyVanDuLieuQuanTri>>[2]
    ) => {
      setAdminHienTai(phien);

      if (resUsers.data) {
        setDsNguoiDung(
          resUsers.data.map((u) => ({
            ma_nguoi_dung: String(u.ma_nguoi_dung),
            ho_ten: String(u.ho_ten ?? ''),
            email: String(u.email ?? ''),
            vai_tro: u.vai_tro === 'ADMIN' ? 'ADMIN' : 'USER',
            trang_thai: u.trang_thai !== false,
            nguong_canh_bao: Number(u.nguong_canh_bao ?? 80),
            nhan_email_canh_bao: u.nhan_email_canh_bao !== false,
          }))
        );
      }

      if (resCats.data) {
        setDsDanhMuc(
          resCats.data.map((c) => ({
            ma_danh_muc: String(c.ma_danh_muc),
            ten_danh_muc: String(c.ten_danh_muc ?? ''),
            loai_danh_muc: c.loai_danh_muc === 'THU' ? 'THU' : 'CHI',
            la_mac_dinh: Boolean(c.la_mac_dinh),
            mo_ta: c.mo_ta ? String(c.mo_ta) : '',
          }))
        );
      }
    },
    []
  );

  useEffect(() => {
    let cancelled = false;

    const loadInitial = async () => {
      try {
        const [phien, resUsers, resCats] = await truyVanDuLieuQuanTri();
        if (cancelled) return;
        apDungDuLieuQuanTri(phien, resUsers, resCats);
      } finally {
        if (!cancelled) {
          setDangTai(false);
        }
      }
    };

    void loadInitial();

    return () => {
      cancelled = true;
    };
  }, [apDungDuLieuQuanTri]);

  const xuLyLamMoiDuLieu = async () => {
    setDangTai(true);
    try {
      const [phien, resUsers, resCats] = await truyVanDuLieuQuanTri();
      apDungDuLieuQuanTri(phien, resUsers, resCats);
    } finally {
      setDangTai(false);
    }
  };

  // Thống kê KPI nhanh
  const thongKe = useMemo(() => {
    const tongUser = dsNguoiDung.length;
    const dangHoatDong = dsNguoiDung.filter((u) => u.trang_thai).length;
    const biKhoa = tongUser - dangHoatDong;
    const tongDanhMucMacDinh = dsDanhMuc.length;
    return { tongUser, dangHoatDong, biKhoa, tongDanhMucMacDinh };
  }, [dsNguoiDung, dsDanhMuc]);

  // Lọc danh sách người dùng
  const dsNguoiDungLoc = useMemo(() => {
    const kw = tuKhoaUser.trim().toLowerCase();
    return dsNguoiDung.filter((u) => {
      if (locTrangThai === 'ACTIVE' && !u.trang_thai) return false;
      if (locTrangThai === 'LOCKED' && u.trang_thai) return false;
      if (!kw) return true;
      return (
        u.ho_ten.toLowerCase().includes(kw) ||
        u.email.toLowerCase().includes(kw) ||
        u.ma_nguoi_dung.toLowerCase().includes(kw)
      );
    });
  }, [dsNguoiDung, tuKhoaUser, locTrangThai]);

  // Lọc danh mục mặc định
  const dsDanhMucLoc = useMemo(() => {
    if (locLoaiDanhMuc === 'ALL') return dsDanhMuc;
    return dsDanhMuc.filter((c) => c.loai_danh_muc === locLoaiDanhMuc);
  }, [dsDanhMuc, locLoaiDanhMuc]);

  // Khóa / Mở khóa tài khoản
  const xuLyKhoaMo = async (user: NguoiDungRow) => {
    if (adminHienTai?.maNguoiDung === user.ma_nguoi_dung) {
      setThongBao({
        loai: 'loi',
        noiDung: 'Không thể tự khóa tài khoản quản trị viên đang đăng nhập.',
      });
      return;
    }

    setDangXuLy(true);
    setThongBao(null);
    const trangThaiMoi = !user.trang_thai;
    const kq = await AuthService.khoaMoTaiKhoan(user.ma_nguoi_dung, trangThaiMoi);
    setDangXuLy(false);

    if (!kq.thanhCong) {
      setThongBao({ loai: 'loi', noiDung: kq.thongBao });
      return;
    }

    setDsNguoiDung((prev) =>
      prev.map((item) =>
        item.ma_nguoi_dung === user.ma_nguoi_dung
          ? { ...item, trang_thai: trangThaiMoi }
          : item
      )
    );
    setThongBao({ loai: 'thanh-cong', noiDung: kq.thongBao });
  };

  // Lưu chỉnh sửa thông tin người dùng
  const xuLyLuuSuaUser = async (e: FormEvent) => {
    e.preventDefault();
    if (!userDangSua) return;

    const hoTenChuan = userDangSua.ho_ten.trim();
    if (!hoTenChuan) {
      setThongBao({ loai: 'loi', noiDung: 'Họ tên không được để trống.' });
      return;
    }

    setDangXuLy(true);
    setThongBao(null);

    const { error } = await supabase
      .from('nguoi_dung')
      .update({
        ho_ten: hoTenChuan,
        vai_tro: userDangSua.vai_tro,
        nguong_canh_bao: Math.min(
          100,
          Math.max(1, Number(userDangSua.nguong_canh_bao) || 80)
        ),
      })
      .eq('ma_nguoi_dung', userDangSua.ma_nguoi_dung);

    setDangXuLy(false);

    if (error) {
      setThongBao({ loai: 'loi', noiDung: error.message });
      return;
    }

    setDsNguoiDung((prev) =>
      prev.map((u) =>
        u.ma_nguoi_dung === userDangSua.ma_nguoi_dung
          ? { ...userDangSua, ho_ten: hoTenChuan }
          : u
      )
    );
    setUserDangSua(null);
    setThongBao({ loai: 'thanh-cong', noiDung: 'Đã cập nhật thông tin tài khoản.' });
  };

  // Xóa tài khoản người dùng
  const xuLyXoaUser = async (user: NguoiDungRow) => {
    if (adminHienTai?.maNguoiDung === user.ma_nguoi_dung) {
      setThongBao({
        loai: 'loi',
        noiDung: 'Không thể xóa tài khoản quản trị viên đang đăng nhập.',
      });
      return;
    }
    if (!window.confirm(`Xác nhận xóa tài khoản "${user.ho_ten}" (${user.email})?`)) {
      return;
    }

    setDangXuLy(true);
    setThongBao(null);
    const { error } = await supabase
      .from('nguoi_dung')
      .delete()
      .eq('ma_nguoi_dung', user.ma_nguoi_dung);
    setDangXuLy(false);

    if (error) {
      setThongBao({ loai: 'loi', noiDung: error.message });
      return;
    }

    setDsNguoiDung((prev) =>
      prev.filter((u) => u.ma_nguoi_dung !== user.ma_nguoi_dung)
    );
    setThongBao({ loai: 'thanh-cong', noiDung: 'Đã xóa tài khoản người dùng.' });
  };

  // Thêm danh mục mặc định mới
  const xuLyThemDanhMucMacDinh = async (e: FormEvent) => {
    e.preventDefault();
    const tenChuan = tenDanhMucMoi.trim();
    if (!tenChuan) {
      setThongBao({ loai: 'loi', noiDung: 'Vui lòng nhập tên danh mục mặc định.' });
      return;
    }

    setDangXuLy(true);
    setThongBao(null);

    const maMoi = `DM_MD_${Date.now()}`;
    const banGhiMoi: DanhMucMacDinhRow = {
      ma_danh_muc: maMoi,
      ten_danh_muc: tenChuan,
      loai_danh_muc: loaiDanhMucMoi,
      la_mac_dinh: true,
      mo_ta: moTaDanhMucMoi.trim() || null,
    };

    const { error } = await supabase.from('danh_muc').insert({
      ...banGhiMoi,
      ma_nguoi_dung: null,
    });

    setDangXuLy(false);

    if (error) {
      setThongBao({ loai: 'loi', noiDung: error.message });
      return;
    }

    setDsDanhMuc((prev) => [...prev, banGhiMoi]);
    setTenDanhMucMoi('');
    setMoTaDanhMucMoi('');
    setThongBao({ loai: 'thanh-cong', noiDung: 'Đã thêm danh mục mặc định mới.' });
  };

  // Lưu chỉnh sửa danh mục mặc định
  const xuLyLuuSuaDanhMuc = async (e: FormEvent) => {
    e.preventDefault();
    if (!danhMucDangSua) return;

    const tenChuan = danhMucDangSua.ten_danh_muc.trim();
    if (!tenChuan) {
      setThongBao({ loai: 'loi', noiDung: 'Tên danh mục không được để trống.' });
      return;
    }

    setDangXuLy(true);
    setThongBao(null);

    const { error } = await supabase
      .from('danh_muc')
      .update({
        ten_danh_muc: tenChuan,
        loai_danh_muc: danhMucDangSua.loai_danh_muc,
        mo_ta: danhMucDangSua.mo_ta?.trim() || null,
      })
      .eq('ma_danh_muc', danhMucDangSua.ma_danh_muc)
      .eq('la_mac_dinh', true);

    setDangXuLy(false);

    if (error) {
      setThongBao({ loai: 'loi', noiDung: error.message });
      return;
    }

    setDsDanhMuc((prev) =>
      prev.map((c) =>
        c.ma_danh_muc === danhMucDangSua.ma_danh_muc
          ? { ...danhMucDangSua, ten_danh_muc: tenChuan }
          : c
      )
    );
    setDanhMucDangSua(null);
    setThongBao({ loai: 'thanh-cong', noiDung: 'Đã cập nhật danh mục mặc định.' });
  };

  // Xóa danh mục mặc định
  const xuLyXoaDanhMuc = async (dm: DanhMucMacDinhRow) => {
    if (!window.confirm(`Xác nhận xóa danh mục mặc định "${dm.ten_danh_muc}"?`)) {
      return;
    }

    setDangXuLy(true);
    setThongBao(null);

    const { error } = await supabase
      .from('danh_muc')
      .delete()
      .eq('ma_danh_muc', dm.ma_danh_muc)
      .eq('la_mac_dinh', true);

    setDangXuLy(false);

    if (error) {
      setThongBao({
        loai: 'loi',
        noiDung:
          'Không thể xóa danh mục này vì đã có giao dịch hoặc hạn mức đang sử dụng.',
      });
      return;
    }

    setDsDanhMuc((prev) => prev.filter((c) => c.ma_danh_muc !== dm.ma_danh_muc));
    setThongBao({ loai: 'thanh-cong', noiDung: 'Đã xóa danh mục mặc định.' });
  };

  return (
    <RoleGuard requiredRole="ADMIN">
      <div className="min-h-screen lg:flex bg-slate-100/70 text-slate-900">
        <AppNav
          roleScope="ADMIN"
          title="Quản trị hệ thống"
          subtitle="Quản lý tài khoản người dùng và danh mục mặc định"
        />

        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">
          <div className="max-w-6xl mx-auto space-y-6">
            {/* Banner đầu trang Quản trị */}
            <section className="relative overflow-hidden rounded-3xl bg-slate-900 text-white p-6 sm:p-7 shadow-lg border border-slate-800">
              <div className="absolute -right-16 -top-16 w-64 h-64 rounded-full bg-indigo-500/20 blur-2xl pointer-events-none" />
              <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <span className="inline-flex items-center gap-2 rounded-full bg-indigo-500/20 border border-indigo-400/30 px-3 py-1 text-xs font-mono text-indigo-200 uppercase">
                    <span className="w-2 h-2 rounded-full bg-amber-400" />
                    Admin Control Center
                  </span>
                  <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                    Bảng điều khiển Quản trị viên
                  </h1>
                  <p className="text-sm text-slate-300">
                    Kiểm soát trạng thái tài khoản người dùng và chuẩn hóa bộ danh mục thu/chi mặc định toàn hệ thống.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => void xuLyLamMoiDuLieu()}
                  disabled={dangTai}
                  className="rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white cursor-pointer transition-colors disabled:opacity-60"
                >
                  {dangTai ? 'Đang tải dữ liệu...' : 'Làm mới dữ liệu'}
                </button>
              </div>
            </section>

            {/* 4 Thẻ thống kê tổng quan */}
            <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 shadow-2xs">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                  Tổng tài khoản
                </p>
                <p className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1.5">
                  {thongKe.tongUser}
                </p>
                <p className="text-xs text-slate-400 mt-1">Tất cả vai trò trên hệ thống</p>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 shadow-2xs">
                <p className="text-xs font-semibold text-emerald-700 uppercase tracking-wide">
                  Đang hoạt động
                </p>
                <p className="text-2xl sm:text-3xl font-bold text-emerald-600 mt-1.5">
                  {thongKe.dangHoatDong}
                </p>
                <p className="text-xs text-slate-400 mt-1">Được phép đăng nhập & ghi sổ</p>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 shadow-2xs">
                <p className="text-xs font-semibold text-rose-700 uppercase tracking-wide">
                  Tài khoản bị khóa
                </p>
                <p className="text-2xl sm:text-3xl font-bold text-rose-600 mt-1.5">
                  {thongKe.biKhoa}
                </p>
                <p className="text-xs text-slate-400 mt-1">Tạm ngưng quyền truy cập</p>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 shadow-2xs">
                <p className="text-xs font-semibold text-indigo-700 uppercase tracking-wide">
                  Danh mục mặc định
                </p>
                <p className="text-2xl sm:text-3xl font-bold text-indigo-600 mt-1.5">
                  {thongKe.tongDanhMucMacDinh}
                </p>
                <p className="text-xs text-slate-400 mt-1">Dùng chung cho mọi người dùng</p>
              </div>
            </section>

            {/* Thông báo phản hồi thao tác */}
            {thongBao && (
              <div
                className={`rounded-2xl px-4 py-3 text-sm font-medium border flex items-center justify-between gap-3 ${thongBao.loai === 'thanh-cong'
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : 'bg-rose-50 text-rose-700 border-rose-200'
                  }`}
              >
                <span>{thongBao.noiDung}</span>
                <button
                  type="button"
                  onClick={() => setThongBao(null)}
                  className="text-xs font-bold opacity-70 hover:opacity-100 cursor-pointer"
                >
                  Đóng
                </button>
              </div>
            )}

            {/* Thanh chuyển Tab chức năng quản trị */}
            <div className="flex flex-wrap gap-2 bg-white p-1.5 rounded-2xl border border-slate-200/90 w-fit shadow-2xs">
              <button
                type="button"
                onClick={() => setTabDangChon('TAI_KHOAN')}
                className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer transition-colors ${tabDangChon === 'TAI_KHOAN'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
              >
                Quản lý tài khoản ({dsNguoiDung.length})
              </button>
              <button
                type="button"
                onClick={() => setTabDangChon('DANH_MUC')}
                className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer transition-colors ${tabDangChon === 'DANH_MUC'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
              >
                Danh mục mặc định ({dsDanhMuc.length})
              </button>
            </div>

            {/* =============================================================== */}
            {/* TAB 1: QUẢN LÝ TÀI KHOẢN NGƯỜI DÙNG                             */}
            {/* =============================================================== */}
            {tabDangChon === 'TAI_KHOAN' && (
              <section className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
                <div className="p-5 sm:p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">
                      Danh sách tài khoản hệ thống
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Khóa/mở khóa quyền đăng nhập, điều chỉnh thông tin hoặc xóa tài khoản.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <input
                      type="text"
                      value={tuKhoaUser}
                      onChange={(e) => setTuKhoaUser(e.target.value)}
                      placeholder="Tìm theo tên hoặc email..."
                      className="rounded-xl border border-slate-200 bg-slate-50 focus:bg-white px-3.5 py-2 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                    />
                    <select
                      value={locTrangThai}
                      onChange={(e) =>
                        setLocTrangThai(e.target.value as 'ALL' | 'ACTIVE' | 'LOCKED')
                      }
                      className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs sm:text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                    >
                      <option value="ALL">Tất cả trạng thái</option>
                      <option value="ACTIVE">Đang hoạt động</option>
                      <option value="LOCKED">Đã khóa</option>
                    </select>
                  </div>
                </div>

                {/* Form chỉnh sửa nhanh nếu đang chọn user */}
                {userDangSua && (
                  <form
                    onSubmit={xuLyLuuSuaUser}
                    className="p-5 bg-indigo-50/60 border-b border-indigo-100 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
                  >
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Họ và tên
                      </label>
                      <input
                        type="text"
                        value={userDangSua.ho_ten}
                        onChange={(e) =>
                          setUserDangSua({ ...userDangSua, ho_ten: e.target.value })
                        }
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Vai trò
                      </label>
                      <select
                        value={userDangSua.vai_tro}
                        onChange={(e) =>
                          setUserDangSua({
                            ...userDangSua,
                            vai_tro: e.target.value as VaiTro,
                          })
                        }
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                      >
                        <option value="USER">USER (Người dùng)</option>
                        <option value="ADMIN">ADMIN (Quản trị viên)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Ngưỡng cảnh báo (%)
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={100}
                        value={userDangSua.nguong_canh_bao}
                        onChange={(e) =>
                          setUserDangSua({
                            ...userDangSua,
                            nguong_canh_bao: Number(e.target.value),
                          })
                        }
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="submit"
                        disabled={dangXuLy}
                        className="flex-1 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2 px-3 text-xs sm:text-sm cursor-pointer"
                      >
                        Lưu
                      </button>
                      <button
                        type="button"
                        onClick={() => setUserDangSua(null)}
                        className="rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold py-2 px-3 text-xs sm:text-sm cursor-pointer"
                      >
                        Hủy
                      </button>
                    </div>
                  </form>
                )}

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        <th className="py-3.5 px-5">Người dùng</th>
                        <th className="py-3.5 px-4">Vai trò</th>
                        <th className="py-3.5 px-4">Ngưỡng CB</th>
                        <th className="py-3.5 px-4">Trạng thái</th>
                        <th className="py-3.5 px-5 text-right">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {dangTai ? (
                        <tr>
                          <td colSpan={5} className="py-8 text-center text-slate-400">
                            Đang tải danh sách tài khoản...
                          </td>
                        </tr>
                      ) : dsNguoiDungLoc.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-8 text-center text-slate-400">
                            Không tìm thấy tài khoản phù hợp.
                          </td>
                        </tr>
                      ) : (
                        dsNguoiDungLoc.map((u) => {
                          const laChinhMinh = adminHienTai?.maNguoiDung === u.ma_nguoi_dung;
                          return (
                            <tr
                              key={u.ma_nguoi_dung}
                              className="hover:bg-slate-50/80 transition-colors"
                            >
                              <td className="py-3.5 px-5">
                                <p className="font-semibold text-slate-900">
                                  {u.ho_ten}{' '}
                                  {laChinhMinh && (
                                    <span className="ml-1.5 text-[11px] font-medium px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                                      Bạn
                                    </span>
                                  )}
                                </p>
                                <p className="text-xs text-slate-500">{u.email}</p>
                              </td>

                              <td className="py-3.5 px-4">
                                <span
                                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${u.vai_tro === 'ADMIN'
                                      ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                                      : 'bg-slate-100 text-slate-700'
                                    }`}
                                >
                                  {u.vai_tro}
                                </span>
                              </td>

                              <td className="py-3.5 px-4 text-xs font-semibold text-slate-700">
                                {u.nguong_canh_bao}%
                              </td>

                              <td className="py-3.5 px-4">
                                <span
                                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${u.trang_thai
                                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                      : 'bg-rose-50 text-rose-700 border border-rose-200'
                                    }`}
                                >
                                  <span
                                    className={`w-1.5 h-1.5 rounded-full ${u.trang_thai ? 'bg-emerald-500' : 'bg-rose-500'
                                      }`}
                                  />
                                  {u.trang_thai ? 'Hoạt động' : 'Đã khóa'}
                                </span>
                              </td>

                              <td className="py-3.5 px-5 text-right">
                                <div className="inline-flex items-center justify-end gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => setUserDangSua(u)}
                                    className="rounded-lg border border-slate-200 bg-white hover:bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700 cursor-pointer"
                                  >
                                    Sửa
                                  </button>

                                  <button
                                    type="button"
                                    disabled={dangXuLy || laChinhMinh}
                                    onClick={() => void xuLyKhoaMo(u)}
                                    className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold cursor-pointer disabled:opacity-40 ${u.trang_thai
                                        ? 'bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100'
                                        : 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                                      }`}
                                  >
                                    {u.trang_thai ? 'Khóa' : 'Mở khóa'}
                                  </button>

                                  <button
                                    type="button"
                                    disabled={dangXuLy || laChinhMinh}
                                    onClick={() => void xuLyXoaUser(u)}
                                    className="rounded-lg bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 px-2.5 py-1.5 text-xs font-semibold cursor-pointer disabled:opacity-40"
                                  >
                                    Xóa
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* =============================================================== */}
            {/* TAB 2: QUẢN LÝ DANH MỤC MẶC ĐỊNH HỆ THỐNG                      */}
            {/* =============================================================== */}
            {tabDangChon === 'DANH_MUC' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Cột thêm danh mục mặc định */}
                <section className="lg:col-span-4 bg-white rounded-3xl border border-slate-200/90 p-5 sm:p-6 shadow-xs h-fit space-y-4">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">
                      Thêm danh mục mặc định
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Áp dụng sẵn cho tất cả tài khoản người dùng.
                    </p>
                  </div>

                  <form onSubmit={xuLyThemDanhMucMacDinh} className="space-y-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Tên danh mục
                      </label>
                      <input
                        type="text"
                        value={tenDanhMucMoi}
                        onChange={(e) => setTenDanhMucMoi(e.target.value)}
                        placeholder="Ví dụ: Học phí, Ăn uống, Lương..."
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 focus:bg-white px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Loại danh mục
                      </label>
                      <select
                        value={loaiDanhMucMoi}
                        onChange={(e) =>
                          setLoaiDanhMucMoi(e.target.value as 'THU' | 'CHI')
                        }
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm font-medium"
                      >
                        <option value="CHI">CHI (Khoản chi tiêu)</option>
                        <option value="THU">THU (Khoản thu nhập)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Mô tả ngắn
                      </label>
                      <input
                        type="text"
                        value={moTaDanhMucMoi}
                        onChange={(e) => setMoTaDanhMucMoi(e.target.value)}
                        placeholder="Ghi chú phạm vi áp dụng..."
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 focus:bg-white px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={dangXuLy}
                      className="w-full rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-semibold py-2.5 text-sm cursor-pointer transition-colors"
                    >
                      {dangXuLy ? 'Đang lưu...' : '+ Thêm danh mục mặc định'}
                    </button>
                  </form>
                </section>

                {/* Cột danh sách danh mục mặc định */}
                <section className="lg:col-span-8 bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
                  <div className="p-5 sm:p-6 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-bold text-slate-900">
                        Bộ danh mục mặc định
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Người dùng không thể tự sửa hoặc xóa các danh mục này.
                      </p>
                    </div>

                    <select
                      value={locLoaiDanhMuc}
                      onChange={(e) =>
                        setLocLoaiDanhMuc(e.target.value as 'ALL' | 'THU' | 'CHI')
                      }
                      className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs sm:text-sm font-medium text-slate-700"
                    >
                      <option value="ALL">Tất cả (THU & CHI)</option>
                      <option value="THU">Chỉ danh mục THU</option>
                      <option value="CHI">Chỉ danh mục CHI</option>
                    </select>
                  </div>

                  {danhMucDangSua && (
                    <form
                      onSubmit={xuLyLuuSuaDanhMuc}
                      className="p-4 bg-indigo-50/60 border-b border-indigo-100 grid grid-cols-1 sm:grid-cols-4 gap-2.5 items-end"
                    >
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Tên danh mục
                        </label>
                        <input
                          type="text"
                          value={danhMucDangSua.ten_danh_muc}
                          onChange={(e) =>
                            setDanhMucDangSua({
                              ...danhMucDangSua,
                              ten_danh_muc: e.target.value,
                            })
                          }
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Loại
                        </label>
                        <select
                          value={danhMucDangSua.loai_danh_muc}
                          onChange={(e) =>
                            setDanhMucDangSua({
                              ...danhMucDangSua,
                              loai_danh_muc: e.target.value as 'THU' | 'CHI',
                            })
                          }
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm"
                        >
                          <option value="CHI">CHI</option>
                          <option value="THU">THU</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Mô tả
                        </label>
                        <input
                          type="text"
                          value={danhMucDangSua.mo_ta ?? ''}
                          onChange={(e) =>
                            setDanhMucDangSua({
                              ...danhMucDangSua,
                              mo_ta: e.target.value,
                            })
                          }
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm"
                        />
                      </div>
                      <div className="flex gap-1.5">
                        <button
                          type="submit"
                          disabled={dangXuLy}
                          className="flex-1 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-1.5 px-3 text-xs cursor-pointer"
                        >
                          Lưu
                        </button>
                        <button
                          type="button"
                          onClick={() => setDanhMucDangSua(null)}
                          className="rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold py-1.5 px-3 text-xs cursor-pointer"
                        >
                          Hủy
                        </button>
                      </div>
                    </form>
                  )}

                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                          <th className="py-3.5 px-5">Tên danh mục</th>
                          <th className="py-3.5 px-4">Loại</th>
                          <th className="py-3.5 px-4">Mô tả</th>
                          <th className="py-3.5 px-5 text-right">Thao tác</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-sm">
                        {dangTai ? (
                          <tr>
                            <td colSpan={4} className="py-8 text-center text-slate-400">
                              Đang tải danh mục mặc định...
                            </td>
                          </tr>
                        ) : dsDanhMucLoc.length === 0 ? (
                          <tr>
                            <td colSpan={4} className="py-8 text-center text-slate-400">
                              Chưa có danh mục mặc định nào.
                            </td>
                          </tr>
                        ) : (
                          dsDanhMucLoc.map((dm) => (
                            <tr
                              key={dm.ma_danh_muc}
                              className="hover:bg-slate-50/80 transition-colors"
                            >
                              <td className="py-3.5 px-5 font-semibold text-slate-900">
                                {dm.ten_danh_muc}
                              </td>
                              <td className="py-3.5 px-4">
                                <span
                                  className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${dm.loai_danh_muc === 'THU'
                                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                      : 'bg-amber-50 text-amber-700 border border-amber-200'
                                    }`}
                                >
                                  {dm.loai_danh_muc}
                                </span>
                              </td>
                              <td className="py-3.5 px-4 text-xs text-slate-500">
                                {dm.mo_ta || '—'}
                              </td>
                              <td className="py-3.5 px-5 text-right">
                                <div className="inline-flex items-center justify-end gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => setDanhMucDangSua(dm)}
                                    className="rounded-lg border border-slate-200 bg-white hover:bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700 cursor-pointer"
                                  >
                                    Sửa
                                  </button>
                                  <button
                                    type="button"
                                    disabled={dangXuLy}
                                    onClick={() => void xuLyXoaDanhMuc(dm)}
                                    className="rounded-lg bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 px-2.5 py-1.5 text-xs font-semibold cursor-pointer disabled:opacity-40"
                                  >
                                    Xóa
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </section>
              </div>
            )}
          </div>
        </main>
      </div>
    </RoleGuard>
  );
}