'use client';

import React, { useState } from 'react';
import { LoaiGiaoDich, suaGiaoDich } from '@/lib/services/transactionService'; // chỉnh lại path nếu khác

export interface DanhMucOption {
    maDanhMuc: string;
    tenDanhMuc: string;
    loaiDanhMuc: LoaiGiaoDich;
}

export interface GiaoDichSuaItem {
    maGiaoDich: string;
    maNguoiDung: string;
    maDanhMuc: string;
    loaiGiaoDich: LoaiGiaoDich;
    soTien: number;
    ngayGiaoDich: string;
    ghiChu?: string;
}

interface SuaGiaoDichModalProps {
    giaoDich: GiaoDichSuaItem;
    dsDanhMuc: DanhMucOption[];
    onClose: () => void;
    onSuccess: (thongBao: string) => Promise<void> | void;
}

export default function SuaGiaoDichModal({
    giaoDich,
    dsDanhMuc,
    onClose,
    onSuccess,
}: SuaGiaoDichModalProps) {
    const [loaiGiaoDich, setLoaiGiaoDich] = useState<LoaiGiaoDich>(giaoDich.loaiGiaoDich);
    const [soTien, setSoTien] = useState<string>(String(Math.round(giaoDich.soTien || 0)));
    const [ngayGiaoDich, setNgayGiaoDich] = useState<string>(
        giaoDich.ngayGiaoDich.slice(0, 10)
    );
    const [ghiChu, setGhiChu] = useState<string>(giaoDich.ghiChu ?? '');

    const danhMucTheoLoai = dsDanhMuc.filter((dm) => dm.loaiDanhMuc === loaiGiaoDich);
    const [maDanhMuc, setMaDanhMuc] = useState<string>(() => {
        if (danhMucTheoLoai.some((dm) => dm.maDanhMuc === giaoDich.maDanhMuc)) {
            return giaoDich.maDanhMuc;
        }
        return danhMucTheoLoai[0]?.maDanhMuc ?? '';
    });

    const [dangLuu, setDangLuu] = useState(false);
    const [loi, setLoi] = useState('');

    const handleDoiLoai = (loaiMoi: LoaiGiaoDich) => {
        setLoaiGiaoDich(loaiMoi);
        const hopLe = dsDanhMuc.filter((dm) => dm.loaiDanhMuc === loaiMoi);
        if (!hopLe.some((dm) => dm.maDanhMuc === maDanhMuc)) {
            setMaDanhMuc(hopLe[0]?.maDanhMuc ?? '');
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoi('');
        setDangLuu(true);

        try {
            const kq = await suaGiaoDich({
                maGiaoDich: giaoDich.maGiaoDich,
                maNguoiDung: giaoDich.maNguoiDung,
                maDanhMuc,
                loaiGiaoDich,
                soTien: Number(soTien),
                ngayGiaoDich,
                ghiChu,
            });

            if (!kq.thanhCong) {
                setLoi(kq.thongBao);
                return;
            }

            await onSuccess(kq.thongBao);
            onClose();
        } finally {
            setDangLuu(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
            <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
                <div className="mb-4 flex items-center justify-between">
                    <div>
                        <h2 className="text-lg font-bold text-slate-900">Sửa giao dịch</h2>
                        <p className="text-xs text-slate-500">
                            Cập nhật thông tin thu/chi và đồng bộ với cơ sở dữ liệu
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg px-2.5 py-1 text-sm font-semibold text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                    >
                        ✕
                    </button>
                </div>

                {loi && (
                    <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
                        {loi}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                            Loại giao dịch
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                            <button
                                type="button"
                                onClick={() => handleDoiLoai('CHI')}
                                className={`rounded-xl border py-2 text-sm font-semibold transition ${loaiGiaoDich === 'CHI'
                                        ? 'border-rose-600 bg-rose-600 text-white'
                                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                                    }`}
                            >
                                Khoản chi (CHI)
                            </button>
                            <button
                                type="button"
                                onClick={() => handleDoiLoai('THU')}
                                className={`rounded-xl border py-2 text-sm font-semibold transition ${loaiGiaoDich === 'THU'
                                        ? 'border-emerald-600 bg-emerald-600 text-white'
                                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                                    }`}
                            >
                                Khoản thu (THU)
                            </button>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
                                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-600"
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
                                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-600"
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
                            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-600"
                        >
                            {danhMucTheoLoai.map((dm) => (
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
                        <textarea
                            rows={2}
                            value={ghiChu}
                            onChange={(e) => setGhiChu(e.target.value)}
                            placeholder="Nhập ghi chú (tùy chọn)..."
                            className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-blue-600"
                        />
                    </div>

                    <div className="flex items-center justify-end gap-2.5 pt-2">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={dangLuu}
                            className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                        >
                            Hủy
                        </button>
                        <button
                            type="submit"
                            disabled={dangLuu}
                            className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                        >
                            {dangLuu ? 'Đang lưu...' : 'Lưu thay đổi'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}