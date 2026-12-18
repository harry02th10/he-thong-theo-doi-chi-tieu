import { NextResponse } from 'next/server';
import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);

export async function POST(req: Request) {
    try {
        const body = await req.json();
        const {
            to,
            message,
            mucDo,
            tyLeSuDung = 0,
            nguongApDung = 80,
            tenNguoiDung = 'bạn',
            tenDanhMuc = 'Danh mục chi tiêu',
            thang,
            nam,
            soTienDaChi,
            soTienHanMuc,
        } = body;

        if (!to || !to.includes('@') || !message) {
            return NextResponse.json(
                { ok: false, error: 'Thiếu email người nhận hoặc nội dung cảnh báo.' },
                { status: 400 }
            );
        }

        const isVuotHanMuc = mucDo === 'VUOT_HAN_MUC';
        const formatVND = (n?: number) =>
            typeof n === 'number' && Number.isFinite(n)
                ? `${Math.round(n).toLocaleString('vi-VN')} đ`
                : '—';

        const { data, error } = await resend.emails.send({
            from: process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev',
            to: [to],
            template: {
                id: 'c62f3241-2361-44c9-b22e-fb0fa889ccfc',
                variables: {
                    ACCENT_COLOR: isVuotHanMuc ? '#DC2626' : '#D97706',
                    BADGE_BG: isVuotHanMuc ? '#FEF2F2' : '#FFFBEB',
                    BADGE_BORDER: isVuotHanMuc ? '#FECACA' : '#FDE68A',
                    BADGE_TEXT: isVuotHanMuc ? 'VƯỢT HẠN MỨC 100%' : 'SẮP VƯỢT HẠN MỨC',
                    TIEU_DE_CHINH: isVuotHanMuc
                        ? 'Chi tiêu đã vượt ngân sách dự kiến'
                        : 'Chi tiêu đang tiến sát ngưỡng cảnh báo',
                    TEN_NGUOI_DUNG: tenNguoiDung,
                    TEN_DANH_MUC: tenDanhMuc,
                    KY_THANG: thang && nam ? `Tháng ${thang}/${nam}` : 'Tháng hiện tại',
                    NOI_DUNG_CHI_TIET: message,
                    TY_LE_SU_DUNG: String(tyLeSuDung),
                    NGUONG_AP_DUNG: String(nguongApDung),
                    BAR_WIDTH: String(Math.min(100, Math.max(0, Math.round(tyLeSuDung)))),
                    SO_TIEN_DA_CHI: formatVND(soTienDaChi),
                    SO_TIEN_HAN_MUC: formatVND(soTienHanMuc),
                    APP_URL: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
                },
            },
        });

        if (error) {
            return NextResponse.json(
                { ok: false, error: error.message || 'Gửi email qua Resend thất bại.' },
                { status: 500 }
            );
        }

        return NextResponse.json({ ok: true, id: data?.id });
    } catch (err) {
        const loi = err instanceof Error ? err.message : 'Lỗi không xác định khi gửi email.';
        return NextResponse.json({ ok: false, error: loi }, { status: 500 });
    }
}