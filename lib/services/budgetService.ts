import { CanhBaoDB } from '../db/canhBaoDB';
import { KeHoachChiTieuDB } from '../db/keHoachChiTieuDB';
import { NguoiDungDB } from '../db/nguoiDungDB';
import {
  CanhBao,
  HanMucDanhMuc,
  KeHoachChiTieu,
  MucDoCanhBao,
} from '../types';

export interface KetQuaLapKeHoach {
  thanhCong: boolean;
  thongBao: string;
  canhBaoVuotThuNhap?: string;
  keHoach?: KeHoachChiTieu;
  dsHanMuc?: HanMucDanhMuc[];
}

export interface KetQuaKiemTraNganSach {
  coCanhBao: boolean;
  mucDo?: MucDoCanhBao;
  tyLeSuDung?: number;
  nguongApDung?: number;
  canhBao?: CanhBao;
  daGuiEmail?: boolean;
  loiEmail?: string;
  thongBao?: string;
}

/**
 * Lớp Nghiệp vụ BudgetService (ánh xạ các lớp KeHoachChiTieu, HanMucDanhMuc, CanhBao - Mục 2.3.3 - Bảng 2.2)
 * Hỗ trợ: UC-03 (Cài đặt ngưỡng cảnh báo & nhận email), UC-07 (Lập kế hoạch chi tiêu tháng),
 * UC-08 (Cảnh báo vượt ngân sách)
 */
export class BudgetService {
  /**
   * +tinhTongHanMuc(dsHanMuc): long (KeHoachChiTieu)
   */
  static tinhTongHanMuc(
    dsHanMuc: Array<Pick<HanMucDanhMuc, 'soTienHanMuc'>>
  ): number {
    return dsHanMuc.reduce((tong, item) => {
      if (Number.isFinite(item.soTienHanMuc) && item.soTienHanMuc > 0) {
        return tong + Math.round(item.soTienHanMuc);
      }
      return tong;
    }, 0);
  }

  /**
   * +tinhTyLeSuDung(soTienDaChi, soTienHanMuc): float (HanMucDanhMuc)
   */
  static tinhTyLeSuDung(soTienDaChi: number, soTienHanMuc: number): number {
    if (!Number.isFinite(soTienHanMuc) || soTienHanMuc <= 0) {
      return 0;
    }
    const tyLe = (Math.max(0, soTienDaChi) / soTienHanMuc) * 100;
    return Number(tyLe.toFixed(2));
  }

  /**
   * +saoChepThangTruoc(maND, thang, nam): Object | null (UC-07 - E1)
   * Nạp mức phân bổ của tháng liền trước để chỉnh sửa nhanh
   */
  static async saoChepThangTruoc(
    maNguoiDung: string,
    thang: number,
    nam: number
  ): Promise<{
    thuNhapDuKien: number;
    tongHanMuc: number;
    dsHanMuc: Array<{
      maDanhMuc: string;
      soTienHanMuc: number;
      soTienDaChi: number;
    }>;
  } | null> {
    const duLieuTruoc = await KeHoachChiTieuDB.layKeHoachThangTruoc(
      maNguoiDung,
      thang,
      nam
    );
    if (!duLieuTruoc) return null;

    return {
      thuNhapDuKien: duLieuTruoc.keHoach.thuNhapDuKien,
      tongHanMuc: duLieuTruoc.keHoach.tongHanMuc,
      dsHanMuc: duLieuTruoc.dsHanMuc.map((hm) => ({
        maDanhMuc: hm.maDanhMuc,
        soTienHanMuc: hm.soTienHanMuc,
        soTienDaChi: 0,
      })),
    };
  }

  /**
   * +taoKeHoach(kh, dsHanMucInput) / +datHanMuc / +capNhatHanMuc (UC-07)
   * Kiểm tra hợp lệ, tính tổng hạn mức, đối chiếu thu nhập dự kiến (E2) và lưu vào CSDL
   */
  static async taoKeHoach(params: {
    maNguoiDung: string;
    thang: number;
    nam: number;
    thuNhapDuKien: number;
    chiTietHanMuc: Array<{
      maDanhMuc: string;
      soTienHanMuc: number;
      soTienDaChi?: number;
    }>;
  }): Promise<KetQuaLapKeHoach> {
    if (!params.maNguoiDung) {
      return {
        thanhCong: false,
        thongBao: 'Thiếu thông tin người dùng lập kế hoạch.',
      };
    }

    if (
      !Number.isInteger(params.thang) ||
      params.thang < 1 ||
      params.thang > 12
    ) {
      return {
        thanhCong: false,
        thongBao: 'Tháng lập kế hoạch phải nằm trong khoảng từ 1 đến 12.',
      };
    }

    if (!Number.isInteger(params.nam) || params.nam < 2000) {
      return {
        thanhCong: false,
        thongBao: 'Năm lập kế hoạch phải lớn hơn hoặc bằng 2000.',
      };
    }

    if (!Number.isFinite(params.thuNhapDuKien) || params.thuNhapDuKien < 0) {
      return {
        thanhCong: false,
        thongBao: 'Thu nhập dự kiến không được là số âm.',
      };
    }

    const hanMucHopLe = params.chiTietHanMuc.filter(
      (item) => Number.isFinite(item.soTienHanMuc) && item.soTienHanMuc > 0
    );

    for (const item of hanMucHopLe) {
      if (!Number.isInteger(item.soTienHanMuc)) {
        return {
          thanhCong: false,
          thongBao: 'Hạn mức của từng danh mục phải là số nguyên dương (VNĐ).',
        };
      }
    }

    const tongHanMuc = this.tinhTongHanMuc(hanMucHopLe);
    const thuNhapDuKien = Math.round(params.thuNhapDuKien);
    const maKeHoach = `KH_${params.maNguoiDung}_${params.nam}_${String(params.thang).padStart(2, '0')}`;

    const keHoach: KeHoachChiTieu = {
      maKeHoach,
      maNguoiDung: params.maNguoiDung,
      thang: params.thang,
      nam: params.nam,
      thuNhapDuKien,
      tongHanMuc,
    };

    const dsHanMuc: HanMucDanhMuc[] = hanMucHopLe.map((item, index) => ({
      maHanMuc: `HM_${maKeHoach}_${index + 1}`,
      maKeHoach,
      maDanhMuc: item.maDanhMuc,
      soTienHanMuc: item.soTienHanMuc,
      soTienDaChi: Math.max(0, Math.round(item.soTienDaChi ?? 0)),
    }));

    const daLuu = await KeHoachChiTieuDB.luuKeHoach(keHoach, dsHanMuc);
    if (!daLuu) {
      return {
        thanhCong: false,
        thongBao: 'Không thể lưu kế hoạch chi tiêu tháng vào CSDL.',
      };
    }

    // UC-07 - E2: Tổng hạn mức > thu nhập dự kiến
    const canhBaoVuotThuNhap =
      thuNhapDuKien > 0 && tongHanMuc > thuNhapDuKien
        ? `Cảnh báo: Tổng hạn mức chi tiêu (${tongHanMuc.toLocaleString('vi-VN')} đ) đang vượt thu nhập dự kiến (${thuNhapDuKien.toLocaleString('vi-VN')} đ). Bạn nên cân nhắc điều chỉnh.`
        : undefined;

    return {
      thanhCong: true,
      thongBao: `Đã lưu kế hoạch chi tiêu tháng ${params.thang}/${params.nam}.`,
      canhBaoVuotThuNhap,
      keHoach,
      dsHanMuc,
    };
  }

  /**
   * Gửi email cảnh báo qua API Resend tại /api/alerts/email (UC-08 - E1 & E3)
   */
  private static async guiEmailCanhBao(
    email: string,
    noiDung: string,
    meta?: {
      mucDo?: MucDoCanhBao;
      tyLeSuDung?: number;
      nguongApDung?: number;
    }
  ): Promise<{ guiThanhCong: boolean; loi?: string }> {
    try {
      if (!email || !email.includes('@')) {
        return {
          guiThanhCong: false,
          loi: 'Địa chỉ email người nhận không hợp lệ.',
        };
      }

      const baseUrl =
        typeof window !== 'undefined'
          ? ''
          : process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

      const res = await fetch(`${baseUrl}/api/alerts/email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: email,
          message: noiDung,
          mucDo: meta?.mucDo,
          tyLeSuDung: meta?.tyLeSuDung,
          nguongApDung: meta?.nguongApDung,
        }),
        signal: AbortSignal.timeout(8000),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        return {
          guiThanhCong: false,
          loi:
            data?.error ||
            'Dịch vụ Email tạm thời gặp sự cố; cảnh báo vẫn hiển thị trên ứng dụng.',
        };
      }

      return { guiThanhCong: true };
    } catch {
      // UC-08 - E3: Lỗi gửi email không làm gián đoạn cảnh báo trên ứng dụng
      return {
        guiThanhCong: false,
        loi: 'Dịch vụ Email tạm thời gặp sự cố; cảnh báo vẫn hiển thị trên ứng dụng.',
      };
    }
  }

  /**
   * Lấy danh sách hạn mức theo tháng/năm (dùng cho UI hiển thị % mức chi tiêu)
   */
  static async layDanhSachHanMuc(
    maNguoiDung: string,
    thang: number,
    nam: number
  ): Promise<HanMucDanhMuc[]> {
    const duLieu = await KeHoachChiTieuDB.layKeHoachThang(
      maNguoiDung,
      thang,
      nam
    );
    return duLieu?.dsHanMuc ?? [];
  }

  /**
   * +kiemTraNganSach(maND, maDM, maGDChi, ngayGiaoDich, tongChiDanhMucThang): KetQuaKiemTraNganSach (UC-05, UC-08)
   */
  static async kiemTraNganSach(params: {
    maNguoiDung: string;
    maDanhMuc: string;
    maGiaoDichChi: string;
    ngayGiaoDich: string; // YYYY-MM-DD
    tongChiDanhMucThang: number;
  }): Promise<KetQuaKiemTraNganSach> {
    const [namStr, thangStr] = params.ngayGiaoDich.split('-');
    const nam = Number(namStr) || new Date().getFullYear();
    const thang = Number(thangStr) || new Date().getMonth() + 1;

    const duLieuKH = await KeHoachChiTieuDB.layKeHoachThang(
      params.maNguoiDung,
      thang,
      nam
    );

    // UC-08 - E2: Chưa có kế hoạch tháng hoặc danh mục chưa đặt hạn mức
    if (!duLieuKH) {
      return { coCanhBao: false };
    }

    const hanMuc = duLieuKH.dsHanMuc.find(
      (hm) => hm.maDanhMuc === params.maDanhMuc
    );
    if (!hanMuc || hanMuc.soTienHanMuc <= 0) {
      return { coCanhBao: false };
    }

    const tongChi = Math.max(0, Math.round(params.tongChiDanhMucThang));

    // Cập nhật số tiền đã chi của danh mục trong kế hoạch tháng
    await KeHoachChiTieuDB.capNhatSoTienDaChi(
      params.maDanhMuc,
      thang,
      tongChi,
      nam,
      params.maNguoiDung
    );

    const nguoiDung = await NguoiDungDB.timTheoMa(params.maNguoiDung);
    const nguongCanhBao = nguoiDung?.nguongCanhBao ?? 80;
    const tyLeSuDung = this.tinhTyLeSuDung(tongChi, hanMuc.soTienHanMuc);

    // Chưa chạm ngưỡng cảnh báo
    if (tyLeSuDung < nguongCanhBao) {
      return {
        coCanhBao: false,
        tyLeSuDung,
        nguongApDung: nguongCanhBao,
      };
    }

    const mucDo: MucDoCanhBao =
      tyLeSuDung >= 100 ? 'VUOT_HAN_MUC' : 'CANH_BAO';

    const noiDung =
      tyLeSuDung >= 100
        ? `Đã vượt hạn mức tháng ${thang}/${nam}: chi tiêu đạt ${tongChi.toLocaleString('vi-VN')} đ / ${hanMuc.soTienHanMuc.toLocaleString('vi-VN')} đ (${tyLeSuDung}%).`
        : `Sắp vượt hạn mức tháng ${thang}/${nam}: chi tiêu đạt ${tongChi.toLocaleString('vi-VN')} đ / ${hanMuc.soTienHanMuc.toLocaleString('vi-VN')} đ (${tyLeSuDung}%, ngưỡng ${nguongCanhBao}%).`;

    const canhBaoMoi: CanhBao = {
      maCanhBao: `CB_${params.maGiaoDichChi}`,
      maNguoiDung: params.maNguoiDung,
      maGiaoDichChi: params.maGiaoDichChi,
      noiDung,
      mucDo,
      thoiGianGui: new Date().toISOString(),
      daXem: false,
    };

    await CanhBaoDB.luuCanhBao(canhBaoMoi);

    let daGuiEmail = false;
    let loiEmail: string | undefined;

    if (nguoiDung?.nhanEmailCanhBao && nguoiDung.email) {
      const kqEmail = await this.guiEmailCanhBao(nguoiDung.email, noiDung, {
        mucDo,
        tyLeSuDung,
        nguongApDung: nguongCanhBao,
      });
      daGuiEmail = kqEmail.guiThanhCong;
      loiEmail = kqEmail.loi;
    }

    return {
      coCanhBao: true,
      mucDo,
      tyLeSuDung,
      nguongApDung: nguongCanhBao,
      canhBao: canhBaoMoi,
      daGuiEmail,
      loiEmail,
      thongBao: noiDung,
    };
  }

  /**
   * Lấy danh sách cảnh báo của người dùng (UC-08)
   */
  static async layDanhSachCanhBao(maNguoiDung: string): Promise<CanhBao[]> {
    return CanhBaoDB.layDanhSachCanhBao(maNguoiDung);
  }

  /**
   * +danhDauDaXem(maCB): boolean (UC-08)
   */
  static async danhDauDaXem(maCanhBao: string): Promise<boolean> {
    return CanhBaoDB.danhDauDaXem(maCanhBao);
  }
}