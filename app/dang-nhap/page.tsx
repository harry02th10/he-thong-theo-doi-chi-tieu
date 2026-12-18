'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useEffect, useState } from 'react';
import { AuthService } from '@/lib/services/authService';
import { VaiTro } from '@/lib/types';

export default function DangNhapPage() {
  const router = useRouter();
  const [vaiTroChon, setVaiTroChon] = useState<VaiTro>('USER');
  const [email, setEmail] = useState('');
  const [matKhau, setMatKhau] = useState('');
  const [hienMatKhau, setHienMatKhau] = useState(false);
  const [dangXuLy, setDangXuLy] = useState(false);
  const [thongBao, setThongBao] = useState<{
    loai: 'loi' | 'thanh-cong';
    noiDung: string;
  } | null>(null);

  const laAdmin = vaiTroChon === 'ADMIN';

  useEffect(() => {
    router.prefetch('/giao-dich');
    router.prefetch('/quan-tri');
  }, [router]);

  const chonVaiTro = (vaiTro: VaiTro) => {
    setVaiTroChon(vaiTro);
    setThongBao(null);
  };

  const dienTaiKhoanMau = (vaiTro: VaiTro) => {
    setVaiTroChon(vaiTro);
    setThongBao(null);
    if (vaiTro === 'ADMIN') {
      setEmail('admin@quanlychitieu.vn');
      setMatKhau('admin123');
    } else {
      setEmail('lan.sv@quanlychitieu.vn');
      setMatKhau('123456');
    }
  };

  const xuLyDangNhap = async (e: FormEvent) => {
    e.preventDefault();
    if (dangXuLy) return;

    setDangXuLy(true);
    setThongBao(null);

    try {
      const kq = await AuthService.dangNhap(email.trim(), matKhau);

      if (!kq.thanhCong || !kq.nguoiDung) {
        setThongBao({ loai: 'loi', noiDung: kq.thongBao });
        setDangXuLy(false);
        return;
      }

      if (kq.nguoiDung.vaiTro !== vaiTroChon) {
        setThongBao({
          loai: 'loi',
          noiDung: `Tài khoản này thuộc vai trò ${kq.nguoiDung.vaiTro === 'ADMIN' ? 'Quản trị viên' : 'Người dùng'
            }. Vui lòng chọn đúng đối tượng đăng nhập.`,
        });
        setDangXuLy(false);
        return;
      }

      setThongBao({ loai: 'thanh-cong', noiDung: kq.thongBao });
      router.push(kq.nguoiDung.vaiTro === 'ADMIN' ? '/quan-tri' : '/giao-dich');
    } catch {
      setThongBao({
        loai: 'loi',
        noiDung: 'Không thể kết nối tới hệ thống xác thực. Vui lòng thử lại.',
      });
      setDangXuLy(false);
    }
  };

  return (
    <main
      className={`min-h-screen flex items-center justify-center p-4 sm:p-6 transition-colors duration-200 ${laAdmin
          ? 'bg-slate-950 text-slate-100'
          : 'bg-gradient-to-br from-emerald-50/80 via-slate-50 to-teal-50/70 text-slate-900'
        }`}
    >
      <div
        className={`w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 rounded-3xl overflow-hidden transition-colors duration-200 ${laAdmin
            ? 'bg-slate-900 border border-slate-800 shadow-2xl'
            : 'bg-white border border-slate-200 shadow-lg'
          }`}
      >
        {/* Cột giới thiệu bên trái */}
        <section
          className={`lg:col-span-5 p-7 sm:p-8 flex flex-col justify-between space-y-6 transition-colors duration-200 ${laAdmin
              ? 'bg-gradient-to-b from-slate-900 via-indigo-950/60 to-slate-950 text-white border-b lg:border-b-0 lg:border-r border-slate-800'
              : 'bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-700 text-white'
            }`}
        >
          <div className="space-y-4">
            <span
              className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold tracking-wide ${laAdmin
                  ? 'bg-indigo-500/15 text-indigo-300 border border-indigo-400/30 font-mono uppercase'
                  : 'bg-white/15 text-white border border-white/25'
                }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${laAdmin ? 'bg-amber-400' : 'bg-emerald-200'
                  }`}
              />
              {laAdmin ? 'Admin Console' : 'FinTrack ICTU'}
            </span>

            <h1 className="text-2xl sm:text-[26px] font-bold leading-snug tracking-tight">
              {laAdmin
                ? 'Cổng Quản trị & Kiểm soát Hệ thống'
                : 'Theo dõi chi tiêu cá nhân thông minh'}
            </h1>

            <p
              className={`text-sm leading-relaxed ${laAdmin ? 'text-slate-400' : 'text-emerald-50/90'
                }`}
            >
              {laAdmin
                ? 'Khu vực dành riêng cho quản trị viên hệ thống quản lý tài khoản người dùng và bộ danh mục mặc định.'
                : 'Ghi nhận thu/chi theo danh mục, thiết lập hạn mức tháng, nhận cảnh báo chạm ngưỡng 80% và theo dõi biểu đồ trực quan.'}
            </p>
          </div>

          {laAdmin ? (
            <div className="space-y-3 rounded-2xl bg-slate-950/80 border border-slate-800 p-4 text-xs">
              <div className="flex items-center justify-between text-slate-400 font-mono">
                <span>QUYỀN HẠN PHIÊN</span>
                <span className="text-amber-400 font-semibold">ROLE: ADMIN</span>
              </div>
              <ul className="space-y-2 text-slate-300">
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-400" />
                  Khóa / mở khóa & quản lý tài khoản người dùng
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-400" />
                  Quản trị bộ danh mục thu/chi mặc định
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                  Tách biệt phiên làm việc với cổng người dùng
                </li>
              </ul>
            </div>
          ) : (
            <div className="space-y-3 rounded-2xl bg-white/15 border border-white/20 p-4 text-xs">
              <div className="flex items-center justify-between text-emerald-100">
                <span>Ngân sách chi tiêu tháng</span>
                <span className="font-semibold text-white">76% / 80%</span>
              </div>
              <div className="w-full h-2 rounded-full bg-black/20 overflow-hidden">
                <div className="w-3/4 h-full rounded-full bg-emerald-200" />
              </div>
              <p className="text-emerald-100/90 leading-relaxed">
                Tự động cảnh báo khi chi tiêu chạm ngưỡng cài đặt để kiểm soát dòng tiền hiệu quả.
              </p>
            </div>
          )}
        </section>

        {/* Cột biểu mẫu đăng nhập bên phải */}
        <section className="lg:col-span-7 p-7 sm:p-9 flex flex-col justify-center">
          <div className="mb-5">
            <div className="flex items-center justify-between gap-2">
              <h2
                className={`text-xl sm:text-2xl font-bold tracking-tight ${laAdmin ? 'text-white' : 'text-slate-900'
                  }`}
              >
                {laAdmin ? 'Xác thực Quản trị viên' : 'Chào mừng trở lại'}
              </h2>
              <span
                className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${laAdmin
                    ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                    : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  }`}
              >
                {laAdmin ? 'Bảo mật cao' : 'Cá nhân'}
              </span>
            </div>
            <p
              className={`text-sm mt-1 ${laAdmin ? 'text-slate-400' : 'text-slate-500'
                }`}
            >
              {laAdmin
                ? 'Nhập tài khoản quản trị được cấp để truy cập bảng điều khiển.'
                : 'Chọn đối tượng đăng nhập và nhập thông tin tài khoản của bạn.'}
            </p>
          </div>

          <div
            className={`grid grid-cols-2 gap-1.5 p-1.5 rounded-2xl mb-5 transition-colors duration-200 ${laAdmin
                ? 'bg-slate-950 border border-slate-800'
                : 'bg-slate-100 border border-slate-200/70'
              }`}
          >
            <button
              type="button"
              onClick={() => chonVaiTro('USER')}
              className={`py-2.5 text-sm font-semibold rounded-xl cursor-pointer transition-colors ${!laAdmin
                  ? 'bg-white text-emerald-700 shadow-sm ring-1 ring-slate-200/80'
                  : 'text-slate-400 hover:text-slate-200'
                }`}
            >
              Người dùng
            </button>
            <button
              type="button"
              onClick={() => chonVaiTro('ADMIN')}
              className={`py-2.5 text-sm font-semibold rounded-xl cursor-pointer transition-colors ${laAdmin
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
                }`}
            >
              Quản trị viên
            </button>
          </div>

          {thongBao && (
            <div
              className={`mb-4 rounded-xl px-4 py-3 text-sm border ${thongBao.loai === 'thanh-cong'
                  ? laAdmin
                    ? 'bg-emerald-950/60 text-emerald-300 border-emerald-700/60'
                    : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : laAdmin
                    ? 'bg-red-950/60 text-red-300 border-red-800/70'
                    : 'bg-red-50 text-red-700 border-red-200'
                }`}
            >
              {thongBao.noiDung}
            </div>
          )}

          <form onSubmit={xuLyDangNhap} className="space-y-4">
            <div>
              <label
                className={`block text-sm font-medium mb-1.5 ${laAdmin ? 'text-slate-300' : 'text-slate-700'
                  }`}
              >
                {laAdmin ? 'Email quản trị' : 'Email'}
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={
                  laAdmin ? 'admin@quanlychitieu.vn' : 'ten@example.com'
                }
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm transition-colors focus:outline-none focus:ring-2 ${laAdmin
                    ? 'bg-slate-950 border-slate-800 text-white placeholder:text-slate-600 focus:ring-indigo-500/40 focus:border-indigo-500'
                    : 'bg-slate-50/60 border-slate-300 text-slate-900 placeholder:text-slate-400 focus:bg-white focus:ring-emerald-500/30 focus:border-emerald-500'
                  }`}
                required
              />
            </div>

            <div>
              <label
                className={`block text-sm font-medium mb-1.5 ${laAdmin ? 'text-slate-300' : 'text-slate-700'
                  }`}
              >
                Mật khẩu
              </label>
              <div className="relative">
                <input
                  type={hienMatKhau ? 'text' : 'password'}
                  value={matKhau}
                  onChange={(e) => setMatKhau(e.target.value)}
                  placeholder="••••••••"
                  className={`w-full rounded-xl border pl-3.5 pr-11 py-2.5 text-sm transition-colors focus:outline-none focus:ring-2 ${laAdmin
                      ? 'bg-slate-950 border-slate-800 text-white placeholder:text-slate-600 focus:ring-indigo-500/40 focus:border-indigo-500'
                      : 'bg-slate-50/60 border-slate-300 text-slate-900 placeholder:text-slate-400 focus:bg-white focus:ring-emerald-500/30 focus:border-emerald-500'
                    }`}
                  required
                />
                <button
                  type="button"
                  onClick={() => setHienMatKhau((prev) => !prev)}
                  aria-label={hienMatKhau ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  title={hienMatKhau ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  className={`absolute inset-y-0 right-0 flex items-center pr-3.5 cursor-pointer transition-colors ${laAdmin
                      ? 'text-slate-500 hover:text-slate-300'
                      : 'text-slate-400 hover:text-slate-600'
                    }`}
                >
                  {hienMatKhau ? (
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      strokeWidth={1.8}
                      stroke="currentColor"
                      className="w-5 h-5"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M3.98 8.223A10.477 10.477 0 0 0 1.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.451 10.451 0 0 1 12 4.5c4.756 0 8.773 3.162 10.065 7.498a10.522 10.522 0 0 1-4.293 5.774M6.228 6.228 3 3m3.228 3.228 3.65 3.65m7.894 7.894L21 21m-3.228-3.228-3.65-3.65m0 0a3 3 0 1 0-4.243-4.243m4.242 4.242L9.88 9.88"
                      />
                    </svg>
                  ) : (
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      strokeWidth={1.8}
                      stroke="currentColor"
                      className="w-5 h-5"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z"
                      />
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"
                      />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={dangXuLy}
              className={`w-full rounded-xl font-semibold py-2.5 text-sm cursor-pointer transition-colors disabled:opacity-60 ${laAdmin
                  ? 'bg-indigo-600 hover:bg-indigo-500 text-white'
                  : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                }`}
            >
              {dangXuLy
                ? 'Đang xác thực...'
                : laAdmin
                  ? 'Xác thực & Vào Quản trị'
                  : 'Đăng nhập'}
            </button>
          </form>

          <div
            className={`mt-5 pt-4 border-t flex flex-wrap items-center justify-between gap-2 text-xs ${laAdmin
                ? 'border-slate-800 text-slate-400'
                : 'border-slate-100 text-slate-500'
              }`}
          >
            <span>Điền nhanh tài khoản mẫu:</span>
            <div className="flex items-center gap-3">
              {!laAdmin ? (
                <button
                  type="button"
                  onClick={() => dienTaiKhoanMau('USER')}
                  className="text-emerald-700 hover:underline font-semibold cursor-pointer"
                >
                  User mẫu
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => dienTaiKhoanMau('ADMIN')}
                  className="text-indigo-400 hover:underline font-semibold cursor-pointer"
                >
                  Admin mẫu
                </button>
              )}
            </div>
          </div>

          {!laAdmin ? (
            <p className="text-sm text-slate-600 mt-4 text-center">
              Chưa có tài khoản?{' '}
              <Link
                href="/dang-ky"
                className="text-emerald-700 font-semibold hover:underline"
              >
                Đăng ký ngay
              </Link>
            </p>
          ) : (
            <p className="text-xs text-slate-500 mt-4 text-center">
              Tài khoản quản trị được cấp nội bộ • Không hỗ trợ tự đăng ký công khai
            </p>
          )}
        </section>
      </div>
    </main>
  );
}