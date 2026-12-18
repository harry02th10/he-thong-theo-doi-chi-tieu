import { CanhBao, MucDoCanhBao } from '../types';

/**
 * Lớp Truy cập dữ liệu CanhBaoDB (Mục 2.3.4 - Bảng 2.3)
 * Ánh xạ bảng CSDL: CANH_BAO (Mục 2.4.3 - Bảng 2.9)
 * Hỗ trợ: UC-05 (Thêm khoản chi), UC-08 (Cảnh báo vượt ngân sách)
 */
export class CanhBaoDB {
  // Kho lưu trữ tạm trong bộ nhớ mô phỏng bảng CANH_BAO
  private static dsCanhBao: CanhBao[] = [];

  /**
   * +luuCanhBao(cb: CanhBao): boolean
   * Lưu bản ghi cảnh báo (quan hệ 1 - 0..1 với GIAO_DICH_CHI: mỗi maGiaoDichChi tối đa 1 cảnh báo)
   */
  static async luuCanhBao(cb: CanhBao): Promise<boolean> {
    const mucDoHopLe: MucDoCanhBao[] = ['CANH_BAO', 'VUOT_HAN_MUC'];

    if (
      !cb.maCanhBao ||
      !cb.maNguoiDung ||
      !cb.maGiaoDichChi ||
      !cb.noiDung?.trim() ||
      !mucDoHopLe.includes(cb.mucDo)
    ) {
      return false;
    }

    // Ràng buộc UNIQUE(maGiaoDichChi) & PK maCanhBao (Bảng 2.9)
    const daTonTai = this.dsCanhBao.some(
      (item) =>
        item.maCanhBao === cb.maCanhBao ||
        item.maGiaoDichChi === cb.maGiaoDichChi
    );
    if (daTonTai) {
      return false;
    }

    const banGhiMoi: CanhBao = {
      maCanhBao: cb.maCanhBao,
      maNguoiDung: cb.maNguoiDung,
      maGiaoDichChi: cb.maGiaoDichChi,
      noiDung: cb.noiDung.trim(),
      mucDo: cb.mucDo,
      thoiGianGui: cb.thoiGianGui || new Date().toISOString(),
      daXem: cb.daXem ?? false,
    };

    this.dsCanhBao.push(banGhiMoi);
    return true;
  }

  /**
   * +layDanhSachCanhBao(maND: string): CanhBao[]
   * Lấy danh sách cảnh báo của người dùng theo thứ tự mới nhất trước
   */
  static async layDanhSachCanhBao(maND: string): Promise<CanhBao[]> {
    return this.dsCanhBao
      .filter((cb) => cb.maNguoiDung === maND)
      .sort((a, b) => (b.thoiGianGui ?? b.ngayTao ?? "").localeCompare(a.thoiGianGui ?? a.ngayTao ?? ""))
      .map((cb) => ({ ...cb }));
  }

  /**
   * Đếm số cảnh báo chưa đọc (daXem = false) của người dùng
   */
  static async demChuaXem(maND: string): Promise<number> {
    return this.dsCanhBao.filter(
      (cb) => cb.maNguoiDung === maND && !cb.daXem
    ).length;
  }

  /**
   * +danhDauDaXem(maCB: string): boolean
   * Đánh dấu cảnh báo đã được người dùng xem trên ứng dụng (daXem = true)
   */
  static async danhDauDaXem(maCB: string): Promise<boolean> {
    const index = this.dsCanhBao.findIndex((cb) => cb.maCanhBao === maCB);
    if (index === -1) return false;

    this.dsCanhBao[index] = {
      ...this.dsCanhBao[index],
      daXem: true,
    };
    return true;
  }
}
