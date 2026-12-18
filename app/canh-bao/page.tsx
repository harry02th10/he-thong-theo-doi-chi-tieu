'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { AppNav } from '@/components/AppNav';
import { AuthService } from '@/lib/services/authService';
import { BudgetService } from '@/lib/services/budgetService';
import { CanhBao } from '@/lib/types';

function dinhDangThoiGianCanhBao(cb: CanhBao): string {
  const thoiGian = cb.thoiGianGui ?? cb.ngayTao;
  if (!thoiGian) return 'Vừa cập nhật';
  const date = new Date(thoiGian);
  if (Number.isNaN(date.getTime())) return String(thoiGian);
  return date.toLocaleString('vi-VN');
}

export default function CanhBaoPage() {
  const [maNguoiDung, setMaNguoiDung] = useState('ND002');
  const [nguongHienTai, setNguongHienTai] = useState(80);
  const [batEmail, setBatEmail] = useState(true);
  const [dsCanhBao, setDsCanhBao] = useState<CanhBao[]>([]);

  const taiCanhBao = useCallback(async (maND: string) => {
    const list = await BudgetService.layDanhSachCanhBao(maND);
    setDsCanhBao(list);
  }, []);

  useEffect(() => {
    let active = true;

    void (async () => {
      const user = await AuthService.layNguoiDungHienTai();
      const maND = user?.maNguoiDung ?? 'ND002';
      const list = await BudgetService.layDanhSachCanhBao(maND);
      if (!active) return;

      setMaNguoiDung(maND);
      if (user) {
        setNguongHienTai(user.nguongCanhBao);
        setBatEmail(user.nhanEmailCanhBao);
      }
      setDsCanhBao(list);
    })();

    return () => {
      active = false;
    };
  }, []);

  const xuLyDanhDauDaXem = async (maCanhBao: string) => {
    const ok = await BudgetService.danhDauDaXem(maCanhBao);
    if (ok) {
      await taiCanhBao(maNguoiDung);
    }
  };

  const soChuaXem = dsCanhBao.filter((cb) => !cb.daXem).length;

  return (
    <div className="min-h-screen lg:flex bg-slate-50 text-slate-900">
      <AppNav
        roleScope="USER"
        title="Cảnh báo ngân sách"
        subtitle="Theo dõi thông báo chạm hoặc vượt hạn mức chi tiêu"
        backHref="/giao-dich"
      />

      <main className="flex-1 min-w-0 p-4 md:p-6 lg:p-8">
        <div className="w-full max-w-[1536px] mx-auto space-y-6">
          <header className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-2 rounded-full bg-amber-50 border border-amber-200/80 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                Giám sát hạn mức
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Thông báo cảnh báo ngân sách
              </h1>
              <p className="text-sm text-slate-500">
                Tự động ghi nhận khi khoản chi chạm ngưỡng {nguongHienTai}% hoặc vượt 100% kế hoạch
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
                href="/danh-muc-va-canh-bao"
                className="inline-flex items-center justify-center px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 font-medium text-slate-700 whitespace-nowrap transition-colors"
              >
                Ngưỡng ({nguongHienTai}%)
              </Link>
              <Link
                href="/ke-hoach-chi-tieu"
                className="inline-flex items-center justify-center px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 font-medium text-slate-700 whitespace-nowrap transition-colors"
              >
                Kế hoạch tháng
              </Link>
              <Link
                href="/giao-dich/them-chi"
                className="inline-flex items-center justify-center px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold whitespace-nowrap transition-colors"
              >
                + Thêm khoản chi
              </Link>
            </nav>
          </header>

          {/* Thanh trạng thái cấu hình */}
          <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-5 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Ngưỡng kích hoạt
                </p>
                <p className="money-num text-2xl font-bold text-slate-900 mt-1">
                  {nguongHienTai}%
                </p>
              </div>
              <span className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 font-bold flex items-center justify-center">
                %
              </span>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Thông báo qua Email
                </p>
                <p className="text-lg font-bold text-slate-900 mt-1">
                  {batEmail ? 'Đang kích hoạt' : 'Đang tạm tắt'}
                </p>
              </div>
              <span
                className={`px-2.5 py-1 rounded-full text-xs font-semibold ${batEmail
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-slate-100 text-slate-600'
                  }`}
              >
                {batEmail ? 'Bật' : 'Tắt'}
              </span>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Cảnh báo chưa đọc
                </p>
                <p className="money-num text-2xl font-bold text-slate-900 mt-1">
                  {soChuaXem} <span className="text-sm font-normal text-slate-400">/ {dsCanhBao.length}</span>
                </p>
              </div>
              <span className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 font-bold flex items-center justify-center">
                !
              </span>
            </div>
          </section>

          {/* Danh sách cảnh báo */}
          <section className="space-y-3">
            {dsCanhBao.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center space-y-1">
                <p className="text-base font-semibold text-slate-700">
                  Chưa có thông báo cảnh báo nào
                </p>
                <p className="text-sm text-slate-500">
                  Khi khoản chi chạm ngưỡng {nguongHienTai}% hoặc vượt 100% hạn mức, cảnh báo sẽ hiển thị tại đây.
                </p>
              </div>
            ) : (
              dsCanhBao.map((cb) => {
                const isVuot = cb.mucDo === 'VUOT_HAN_MUC';
                return (
                  <div
                    key={cb.maCanhBao}
                    className={`bg-white border rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-opacity ${isVuot ? 'border-rose-200' : 'border-amber-200'
                      } ${cb.daXem ? 'opacity-65' : ''}`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${isVuot
                              ? 'bg-rose-50 text-rose-700 border border-rose-200'
                              : 'bg-amber-50 text-amber-800 border border-amber-200'
                            }`}
                        >
                          {isVuot ? 'Vượt hạn mức' : 'Chạm ngưỡng cảnh báo'}
                        </span>
                        <span className="text-xs text-slate-400">
                          {dinhDangThoiGianCanhBao(cb)}
                        </span>
                        {!cb.daXem && (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                            Mới
                          </span>
                        )}
                      </div>
                      <p className="text-sm sm:text-base font-semibold text-slate-900">
                        {cb.noiDung}
                      </p>
                      <p className="text-xs text-slate-400 font-mono">
                        Mã GD chi: {cb.maGiaoDichChi}
                      </p>
                    </div>

                    <div className="shrink-0">
                      {!cb.daXem ? (
                        <button
                          type="button"
                          onClick={() => xuLyDanhDauDaXem(cb.maCanhBao)}
                          className="rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3.5 py-2 text-xs font-semibold text-slate-700 cursor-pointer transition-colors"
                        >
                          Đánh dấu đã xem
                        </button>
                      ) : (
                        <span className="inline-block px-3 py-1.5 text-xs font-medium text-slate-400">
                          Đã xem
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </section>
        </div>
      </main>
    </div>
  );
}