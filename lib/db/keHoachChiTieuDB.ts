import { HanMucDanhMuc, KeHoachChiTieu } from '../types';
import { GiaoDichDB } from './giaoDichDB';

/**
 * Lớp Truy cập dữ liệu KeHoachChiTieuDB (Mục 2.3.4 - Bảng 2.3)
 * Ánh xạ các bảng CSDL: KE_HOACH_CHI_TIEU, HAN_MUC_DANH_MUC (Mục 2.4.3 - Bảng 2.7, 2.8)
 * Hỗ trợ: UC-05 (Thêm khoản chi), UC-07 (Lập kế hoạch chi tiêu tháng), UC-08 (Cảnh báo vượt ngân sách)
 */
export class KeHoachChiTieuDB {
  // Lưu trữ kế hoạch chi tiêu tháng (KE_HOACH_CHI_TIEU)
  private static dsKeHoach: KeHoachChiTieu[] = [];

  // Lưu trữ chi tiết hạn mức theo từng danh mục trong kế hoạch (HAN_MUC_DANH_MUC)
  private static dsHanMuc: HanMucDanhMuc[] = [];

  /**
   * Tính tổng hạn mức hợp lệ từ danh sách hạn mức danh mục
   */
  private static tinhTongHanMucHopLe(dsHM: HanMucDanhMuc[]): number {
    return dsHM.reduce((tong, hm) => {
      if (Number.isInteger(hm.soTienHanMuc) && hm.soTienHanMuc > 0) {
        return tong + hm.soTienHanMuc;
      }
      return tong;
    }, 0);
  }

  /**
   * +luuKeHoach(kh: KeHoachChiTieu, dsHM: HanMucDanhMuc[]): boolean
   * Lưu (hoặc cập nhật nếu đã có cùng maNguoiDung, thang, nam) kế hoạch tháng và danh sách hạn mức danh mục
   */
  static async luuKeHoach(
    kh: KeHoachChiTieu,
    dsHM: HanMucDanhMuc[] = []
  ): Promise<boolean> {
    // Ràng buộc Bảng 2.7: thang IN 1..12, nam >= 2000, thuNhapDuKien >= 0, tongHanMuc >= 0
    if (
      !kh.maKeHoach ||
      !kh.maNguoiDung ||
      !Number.isInteger(kh.thang) ||
      kh.thang < 1 ||
      kh.thang > 12 ||
      !Number.isInteger(kh.nam) ||
      kh.nam < 2000 ||
      kh.thuNhapDuKien < 0
    ) {
      return false;
    }

    // Kiểm tra tính hợp lệ từng hạn mức (soTienHanMuc > 0, soTienDaChi >= 0)
    for (const hm of dsHM) {
      if (
        !hm.maDanhMuc ||
        !Number.isInteger(hm.soTienHanMuc) ||
        hm.soTienHanMuc <= 0 ||
        (hm.soTienDaChi ?? 0) < 0
      ) {
        return false;
      }
    }

    const tongHanMucTinhToan =
      dsHM.length > 0 ? this.tinhTongHanMucHopLe(dsHM) : Math.max(0, kh.tongHanMuc);

    // Xử lý ràng buộc UNIQUE(maNguoiDung, thang, nam)
    const indexTonTai = this.dsKeHoach.findIndex(
      (item) =>
        item.maNguoiDung === kh.maNguoiDung &&
        item.thang === kh.thang &&
        item.nam === kh.nam
    );

    const maKeHoachSuDung =
      indexTonTai !== -1 ? this.dsKeHoach[indexTonTai].maKeHoach : kh.maKeHoach;

    const banGhiKH: KeHoachChiTieu = {
      maKeHoach: maKeHoachSuDung,
      maNguoiDung: kh.maNguoiDung,
      thang: kh.thang,
      nam: kh.nam,
      thuNhapDuKien: kh.thuNhapDuKien,
      tongHanMuc: tongHanMucTinhToan,
    };

    if (indexTonTai !== -1) {
      this.dsKeHoach[indexTonTai] = banGhiKH;
    } else {
      this.dsKeHoach.push(banGhiKH);
    }

    // Thay thế danh sách hạn mức thuộc kế hoạch này (giữ soTienDaChi nếu đã có cho cùng danh mục)
    const hanMucCuTheoDM = new Map<string, number>();
    for (const hmCu of this.dsHanMuc) {
      if (hmCu.maKeHoach === maKeHoachSuDung) {
        hanMucCuTheoDM.set(hmCu.maDanhMuc, hmCu.soTienDaChi ?? 0);
      }
    }

    this.dsHanMuc = this.dsHanMuc.filter(
      (hm) => hm.maKeHoach !== maKeHoachSuDung
    );

    const dsHanMucMoi: HanMucDanhMuc[] = dsHM.map((hm, idx) => ({
      maHanMuc: hm.maHanMuc || `HM_${maKeHoachSuDung}_${idx + 1}`,
      maKeHoach: maKeHoachSuDung,
      maDanhMuc: hm.maDanhMuc,
      soTienHanMuc: hm.soTienHanMuc,
      soTienDaChi:
        typeof hm.soTienDaChi === 'number' && hm.soTienDaChi >= 0
          ? hm.soTienDaChi
          : hanMucCuTheoDM.get(hm.maDanhMuc) ?? 0,
    }));

    this.dsHanMuc.push(...dsHanMucMoi);
    return true;
  }

  /**
   * Lấy kế hoạch chi tiêu theo người dùng, tháng, năm kèm danh sách hạn mức danh mục
   */
  static async layKeHoachThang(
    maND: string,
    thang: number,
    nam: number
  ): Promise<{ keHoach: KeHoachChiTieu; dsHanMuc: HanMucDanhMuc[] } | null> {
    const kh = this.dsKeHoach.find(
      (item) =>
        item.maNguoiDung === maND && item.thang === thang && item.nam === nam
    );
    if (!kh) return null;

    const dsHM = this.dsHanMuc
      .filter((hm) => hm.maKeHoach === kh.maKeHoach)
      .map((hm) => ({ ...hm }));

    return {
      keHoach: { ...kh },
      dsHanMuc: dsHM,
    };
  }

  /**
   * +layKeHoachThangTruoc(maND: string, thang: number, nam: number): Object | null
   * Dùng cho UC-07 (E1 - Sao chép kế hoạch tháng trước)
   */
  static async layKeHoachThangTruoc(
    maND: string,
    thang: number,
    nam: number
  ): Promise<{ keHoach: KeHoachChiTieu; dsHanMuc: HanMucDanhMuc[] } | null> {
    const thangTruoc = thang === 1 ? 12 : thang - 1;
    const namTruoc = thang === 1 ? nam - 1 : nam;
    return this.layKeHoachThang(maND, thangTruoc, namTruoc);
  }

  /**
   * +capNhatSoTienDaChi(maDM: string, thang: number, soTien: number, nam?: number, maND?: string): void
   * Cập nhật số tiền đã chi của danh mục trong kế hoạch tháng (UC-05, UC-06, UC-08)
   */
  static async capNhatSoTienDaChi(
    maDM: string,
    thang: number,
    soTien: number,
    nam: number = new Date().getFullYear(),
    maND?: string
  ): Promise<void> {
    const giaTriMoi = Math.max(0, Math.round(soTien));

    const cacKeHoachPhuHop = this.dsKeHoach.filter(
      (kh) =>
        kh.thang === thang &&
        kh.nam === nam &&
        (!maND || kh.maNguoiDung === maND)
    );

    for (const kh of cacKeHoachPhuHop) {
      const idx = this.dsHanMuc.findIndex(
        (hm) => hm.maKeHoach === kh.maKeHoach && hm.maDanhMuc === maDM
      );
      if (idx !== -1) {
        this.dsHanMuc[idx] = {
          ...this.dsHanMuc[idx],
          soTienDaChi: giaTriMoi,
        };
      }
    }
  }

  /**
   * Đồng bộ lại số tiền đã chi cho toàn bộ hạn mức danh mục trong kế hoạch tháng từ giao dịch CHI
   */
  static async dongBoSoTienDaChiThang(
    maND: string,
    thang: number,
    nam: number = new Date().getFullYear(),
    maDanhMucUuTien?: string
  ): Promise<void> {
    const keHoachThang = this.dsKeHoach.filter(
      (kh) => kh.maNguoiDung === maND && kh.thang === thang && kh.nam === nam
    );
    if (keHoachThang.length === 0) return;

    const dsGiaoDich = await GiaoDichDB.truyVanLoc({
      maNguoiDung: maND,
      loaiGiaoDich: 'CHI',
    });

    const tongChiTheoDanhMuc = new Map<string, number>();
    for (const gd of dsGiaoDich) {
      const ngay = new Date(gd.ngayGiaoDich);
      const gdThang = Number.isNaN(ngay.getTime()) ? thang : ngay.getMonth() + 1;
      const gdNam = Number.isNaN(ngay.getTime()) ? nam : ngay.getFullYear();
      if (gdThang === thang && gdNam === nam) {
        tongChiTheoDanhMuc.set(
          gd.maDanhMuc,
          (tongChiTheoDanhMuc.get(gd.maDanhMuc) ?? 0) + Number(gd.soTien || 0)
        );
      }
    }

    for (const kh of keHoachThang) {
      this.dsHanMuc = this.dsHanMuc.map((hm) => {
        if (hm.maKeHoach !== kh.maKeHoach) return hm;
        if (maDanhMucUuTien && hm.maDanhMuc !== maDanhMucUuTien && tongChiTheoDanhMuc.size === 0) {
          return hm;
        }
        return {
          ...hm,
          soTienDaChi: Math.max(0, Math.round(tongChiTheoDanhMuc.get(hm.maDanhMuc) ?? 0)),
        };
      });
    }
  }
}