'use client';

import Link from 'next/link';
import { FormEvent, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PageShell } from '@/components/PageShell';
import { AuthService } from '@/lib/services/authService';
import { TransactionService } from '@/lib/services/transactionService';
import { DanhMuc, LoaiGiaoDich } from '@/lib/types';

export function GiaoDichFormView({ loai }: { loai: LoaiGiaoDich }) {
    const router = useRouter();
    const isThu = loai === 'THU';

    const [maNguoiDung, setMaNguoiDung] = useState('ND002');
    const [dsDanhMuc, setDsDanhMuc] = useState<DanhMuc[]>([]);
    const [maDanhMuc, setMaDanhMuc] = useState('');
    const [soTien, setSoTien] = useState('');
    const [ngayGiaoDich, setNgayGiaoDich] = useState(new Date().toISOString().slice(0, 10));
    const [ghiChu, setGhiChu] = useState('');
    const [loi, setLoi] = useState<string | null>(null);
    const [dangLuu, setDangLuu] = useState(false);

    useEffect(() => {
        let active = true;
        void (async () => {
            const user = await AuthService.layNguoiDungHienTai();
            const maND = user?.maNguoiDung ?? 'ND002';
            const locLoai = await TransactionService.layDanhSachDanhMuc(maND, loai);
            if (!active) return;
            setMaNguoiDung(maND);
            setDsDanhMuc(locLoai);
            if (locLoai[0]) setMaDanhMuc(locLoai[0].maDanhMuc);
        })();
        return () => {
            active = false;
        };
    }, [loai]);

    const xuLySubmit = async (e: FormEvent) => {
        e.preventDefault();
        setLoi(null);
        const tien = Math.round(Number(soTien));
        if (!Number.isFinite(tien) || tien <= 0) {
            setLoi('Vui lòng nhập số tiền nguyên dương lớn hơn 0.');
            return;
        }
        setDangLuu(true);
        try {
            const kq = isThu
                ? await TransactionService.themKhoanThu({
                    maNguoiDung,
                    soTien: tien,
                    ngayGiaoDich,
                    maDanhMuc,
                    ghiChu,
                })
                : await TransactionService.themKhoanChi({
                    maNguoiDung,
                    soTien: tien,
                    ngayGiaoDich,
                    maDanhMuc,
                    ghiChu,
                });

            if (!kq.thanhCong) {
                setLoi(kq.thongBao);
                return;
            }
            router.push('/giao-dich');
        } finally {
            setDangLuu(false);
        }
    };

    return (
        <PageShell
            title={isThu ? 'Thêm khoản thu mới' : 'Thêm khoản chi mới'}
            subtitle={
                isThu
                    ? 'Ghi nhận nguồn tiền vào và phân loại theo danh mục thu'
                    : 'Ghi nhận chi tiêu thực tế và tự động kiểm tra hạn mức ngân sách'
            }
            badge={isThu ? 'Dòng tiền vào' : 'Dòng tiền ra'}
            actions={
                <Link
                    href={isThu ? '/giao-dich/them-chi' : '/giao-dich/them-thu'}
                    className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-4 py-2 text-sm font-semibold text-slate-700 transition-colors"
                >
                    {isThu ? 'Chuyển sang Thêm chi' : 'Chuyển sang Thêm thu'}
                </Link>
            }
        >
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
                <form
                    onSubmit={xuLySubmit}
                    className="xl:col-span-8 bg-white border border-slate-200/90 rounded-2xl p-6 md:p-8 space-y-5 shadow-2xs"
                >
                    {loi && (
                        <div className="rounded-xl bg-rose-50 border border-rose-200 text-rose-700 px-4 py-3 text-sm font-medium">
                            {loi}
                        </div>
                    )}

                    <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                            Số tiền (VNĐ)
                        </label>
                        <input
                            type="number"
                            min={1}
                            step={1}
                            placeholder="0"
                            value={soTien}
                            onChange={(e) => setSoTien(e.target.value)}
                            className="w-full rounded-xl border border-slate-200 px-4 py-3 text-xl font-bold money-num text-slate-900"
                            required
                        />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                                Danh mục {isThu ? 'thu' : 'chi'}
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
                            Ghi chú
                        </label>
                        <textarea
                            rows={3}
                            value={ghiChu}
                            onChange={(e) => setGhiChu(e.target.value)}
                            placeholder={
                                isThu
                                    ? 'VD: Lương tháng, thưởng dự án, bán hàng...'
                                    : 'VD: Tiền trọ, ăn trưa, mua sắm...'
                            }
                            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                        />
                    </div>

                    <div className="flex items-center justify-end gap-3 pt-2">
                        <Link
                            href="/giao-dich"
                            className="rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-700"
                        >
                            Hủy
                        </Link>
                        <button
                            type="submit"
                            disabled={dangLuu}
                            className={`rounded-xl text-white text-sm font-semibold px-6 py-2.5 cursor-pointer disabled:opacity-60 transition-colors ${isThu
                                ? 'bg-emerald-600 hover:bg-emerald-700'
                                : 'bg-slate-900 hover:bg-slate-800'
                                }`}
                        >
                            {dangLuu ? 'Đang lưu...' : isThu ? 'Lưu khoản thu' : 'Lưu khoản chi'}
                        </button>
                    </div>
                </form>

                <aside className="xl:col-span-4 bg-white border border-slate-200/90 rounded-2xl p-6 space-y-3 h-fit shadow-2xs">
                    <h2 className="text-sm font-bold text-slate-900">Ghi chú thao tác</h2>
                    <p className="text-xs text-slate-500 leading-relaxed">
                        {isThu
                            ? 'Khoản thu sau khi lưu sẽ cập nhật ngay vào tổng thu và số dư trên trang Giao dịch & Thống kê.'
                            : 'Khoản chi sau khi lưu sẽ tính vào tiến độ ngân sách tháng và tự động tạo cảnh báo nếu chạm ngưỡng hoặc vượt hạn mức.'}
                    </p>
                </aside>
            </div>
        </PageShell>
    );
}