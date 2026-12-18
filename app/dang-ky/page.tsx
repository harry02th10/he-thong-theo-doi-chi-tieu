'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useState } from 'react';
import { AuthService } from '@/lib/services/authService';

export default function DangKyPage() {
  const router = useRouter();
  const [hoTen, setHoTen] = useState('');
  const [email, setEmail] = useState('');
  const [matKhau, setMatKhau] = useState('');
  const [xacNhanMatKhau, setXacNhanMatKhau] = useState('');
  const [dangXuLy, setDangXuLy] = useState(false);
  const [thongBao, setThongBao] = useState<{
    loai: 'loi' | 'thanh-cong';
    noiDung: string;
  } | null>(null);

  const xuLyDangKy = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const tenSach = hoTen.trim();
    const emailSach = email.trim();

    if (!tenSach || !emailSach || !matKhau) {
      setThongBao({
        loai: 'loi',
        noiDung: 'Vui lòng nhập đầy đủ họ tên, email và mật khẩu.',
      });
      return;
    }

    if (matKhau.length < 6) {
      setThongBao({
        loai: 'loi',
        noiDung: 'Mật khẩu phải có tối thiểu 6 ký tự.',
      });
      return;
    }

    if (matKhau !== xacNhanMatKhau) {
      setThongBao({
        loai: 'loi',
        noiDung: 'Mật khẩu xác nhận không khớp.',
      });
      return;
    }

    setDangXuLy(true);
    setThongBao(null);

    try {
      const kq = await AuthService.dangKy(tenSach, emailSach, matKhau, 'USER');
      setThongBao({
        loai: kq.thanhCong ? 'thanh-cong' : 'loi',
        noiDung: kq.thongBao,
      });

      if (kq.thanhCong) {
        setTimeout(() => {
          router.push('/dang-nhap');
        }, 700);
      }
    } finally {
      setDangXuLy(false);
    }
  };

  return (
    <main className="min-h-screen bg-vibrant-canvas flex items-center justify-center p-4">
      <div className="animate-fade-in-up w-full max-w-md bg-white/95 backdrop-blur border border-slate-200/90 rounded-2xl shadow-lg p-6 sm:p-8 space-y-5">
        <div className="space-y-1">
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
            Đăng ký tài khoản
          </p>
          <h1 className="text-2xl font-bold text-slate-900">Đăng ký tài khoản</h1>
          <p className="text-sm text-slate-500">
            Tạo tài khoản cá nhân để theo dõi thu chi và lập kế hoạch ngân sách.
          </p>
        </div>

        {thongBao && (
          <div
            className={`rounded-xl px-4 py-3 text-sm font-medium border ${thongBao.loai === 'thanh-cong'
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-rose-50 text-rose-700 border-rose-200'
              }`}
          >
            {thongBao.noiDung}
          </div>
        )}

        <form onSubmit={xuLyDangKy} className="space-y-4">
          <div>
            <label
              htmlFor="hoTen"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Họ và tên
            </label>
            <input
              id="hoTen"
              name="hoTen"
              type="text"
              value={hoTen}
              onChange={(e) => setHoTen(e.target.value)}
              placeholder="Ví dụ: Chu Văn Vinh"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 transition"
              required
            />
          </div>

          <div>
            <label
              htmlFor="email"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="vinhchu2k7@gmail.com"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 transition"
              required
            />
          </div>

          <div>
            <label
              htmlFor="matKhau"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Mật khẩu (tối thiểu 6 ký tự)
            </label>
            <input
              id="matKhau"
              name="matKhau"
              type="password"
              value={matKhau}
              onChange={(e) => setMatKhau(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 transition"
              required
            />
          </div>

          <div>
            <label
              htmlFor="xacNhanMatKhau"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Xác nhận mật khẩu
            </label>
            <input
              id="xacNhanMatKhau"
              name="xacNhanMatKhau"
              type="password"
              value={xacNhanMatKhau}
              onChange={(e) => setXacNhanMatKhau(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 transition"
              required
            />
          </div>

          <button
            type="submit"
            disabled={dangXuLy}
            className="w-full rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:opacity-60 active:scale-[0.99] text-white font-semibold py-2.5 text-sm shadow-sm cursor-pointer transition"
          >
            {dangXuLy ? 'Đang đăng ký...' : 'Đăng ký'}
          </button>
        </form>

        <p className="text-center text-xs text-slate-500">
          Đã có tài khoản?{' '}
          <Link
            href="/dang-nhap"
            className="font-semibold text-blue-700 hover:underline"
          >
            Đăng nhập
          </Link>
        </p>
      </div>
    </main>
  );
}
