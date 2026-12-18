import { DanhMucDB } from '../db/danhMucDB';
import { GiaoDichDB } from '../db/giaoDichDB';
import {
  BoLocGiaoDich,
  DanhMuc,
  GiaoDichChi,
  GiaoDichChiTiet,
  GiaoDichThu,
  LoaiGiaoDich,
  VaiTro,
} from '../types';
import { BudgetService, KetQuaKiemTraNganSach } from './budgetService';

export type { LoaiGiaoDich };

export interface KetQuaGiaoDich {
  thanhCong: boolean;
  thongBao: string;
  giaoDich?: GiaoDichChiTiet;
  canhBaoNganSach?: KetQuaKiemTraNganSach;
}

export interface KetQuaDanhMuc {
  thanhCong: boolean;
  thongBao: string;
  danhMuc?: DanhMuc;
}

export interface TongQuanSoDu {
  tongThu: number;
  tongChi: number;
  soDuHienTai: number;
}

/**
 * Lớp Nghiệp vụ TransactionService
 * Ánh xạ các lớp: DanhMuc, GiaoDich, GiaoDichThu, GiaoDichChi (Mục 2.3.3 - Bảng 2.2)
 * Hỗ trợ: UC-03 (Quản lý danh mục), UC-04 (Thêm khoản thu), UC-05 (Thêm khoản chi), UC-06 (Sửa, xóa, lọc giao dịch)
 */
export class TransactionService {
  /**
   * Làm sạch chuỗi mã định danh (loại bỏ ký tự xuống dòng, khoảng trắng thừa, dấu ngoặc kép bao quanh)
   */
  private static lamSachId(giaTri?: string | null): string {
    if (!giaTri) return '';
    return String(giaTri)
      .replace(/[\r\n]+/g, '')
      .trim()
      .replace(/^["']+|["']+$/g, '');
  }

  /**
   * Trả về chuỗi YYYY-MM-DD đầu tháng và cuối tháng đúng số ngày của tháng
   */
  private static layKhoangNgayThang(ngayGiaoDich: string): {
    tuNgayThang: string;
    denNgayThang: string;
  } {
    const [namStr, thangStr] = ngayGiaoDich.split('-');
    const nam = Number(namStr);
    const thang = Number(thangStr);
    const thangChuan = String(thang).padStart(2, '0');
    const ngayCuoi =
      Number.isInteger(nam) && Number.isInteger(thang) && thang >= 1 && thang <= 12
        ? new Date(nam, thang, 0).getDate()
        : 31;
    const ngayCuoiStr = String(ngayCuoi).padStart(2, '0');

    return {
      tuNgayThang: `${namStr}-${thangChuan}-01`,
      denNgayThang: `${namStr}-${thangChuan}-${ngayCuoiStr}`,
    };
  }

  /**
   * #kiemTraHopLe(input): boolean (GiaoDich)
   * Kiểm tra số tiền > 0 (số nguyên dương), danh mục và ngày giao dịch hợp lệ
   */
  protected static kiemTraHopLe(input: {
    soTien: number;
    maDanhMuc: string;
    ngayGiaoDich: string;
  }): { hopLe: boolean; loi?: string } {
    if (!Number.isInteger(input.soTien) || input.soTien <= 0) {
      return {
        hopLe: false,
        loi: 'Số tiền giao dịch phải là số nguyên dương (lớn hơn 0 VNĐ).',
      };
    }

    if (!input.maDanhMuc || !input.maDanhMuc.trim()) {
      return {
        hopLe: false,
        loi: 'Vui lòng chọn danh mục cho giao dịch.',
      };
    }

    if (!input.ngayGiaoDich || !/^\d{4}-\d{2}-\d{2}$/.test(input.ngayGiaoDich)) {
      return {
        hopLe: false,
        loi: 'Ngày giao dịch không hợp lệ (định dạng YYYY-MM-DD).',
      };
    }

    return { hopLe: true };
  }

  /**
   * Tính tổng thu, tổng chi và số dư hiện tại của người dùng (UC-04, UC-05, UC-06)
   */
  static async tinhTongQuanSoDu(maNguoiDung: string): Promise<TongQuanSoDu> {
    const cleanUserId = this.lamSachId(maNguoiDung);
    const tatCaGD = await GiaoDichDB.truyVanLoc({ maNguoiDung: cleanUserId });
    let tongThu = 0;
    let tongChi = 0;

    for (const gd of tatCaGD) {
      if (gd.loaiGiaoDich === 'THU') {
        tongThu += gd.soTien;
      } else {
        tongChi += gd.soTien;
      }
    }

    return {
      tongThu,
      tongChi,
      soDuHienTai: tongThu - tongChi,
    };
  }

  /**
   * +layDanhSachDanhMuc(maND, loai?): DanhMuc[] (DanhMuc)
   */
  static async layDanhSachDanhMuc(
    maNguoiDung: string,
    loai?: LoaiGiaoDich
  ): Promise<DanhMuc[]> {
    return DanhMucDB.truyVanDanhMuc(this.lamSachId(maNguoiDung), loai);
  }

  /**
   * +themDanhMuc(params): KetQuaDanhMuc (UC-03, UC-04 E2, UC-05 E2, UC-11)
   */
  static async themDanhMuc(params: {
    maNguoiDung: string;
    tenDanhMuc: string;
    loaiDanhMuc: LoaiGiaoDich;
    moTa?: string;
    laMacDinh?: boolean;
    vaiTroNguoiThucHien?: VaiTro;
  }): Promise<KetQuaDanhMuc> {
    const tenClean = params.tenDanhMuc.trim();
    if (!tenClean) {
      return {
        thanhCong: false,
        thongBao: 'Tên danh mục không được để trống.',
      };
    }

    const cleanUserId = this.lamSachId(params.maNguoiDung);
    const taoMacDinh = Boolean(
      params.laMacDinh && params.vaiTroNguoiThucHien === 'ADMIN'
    );

    const daTrung = await DanhMucDB.kiemTraTrungTen(
      tenClean,
      params.loaiDanhMuc,
      taoMacDinh ? null : cleanUserId
    );

    if (daTrung) {
      return {
        thanhCong: false,
        thongBao: `Danh mục "${tenClean}" (${params.loaiDanhMuc === 'THU' ? 'Thu' : 'Chi'}) đã tồn tại.`,
      };
    }

    const danhMucMoi: DanhMuc = {
      maDanhMuc: `DM_${Date.now()}_${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
      maNguoiDung: taoMacDinh ? null : cleanUserId,
      tenDanhMuc: tenClean,
      loaiDanhMuc: params.loaiDanhMuc,
      laMacDinh: taoMacDinh,
      moTa: params.moTa?.trim(),
    };

    const ok = await DanhMucDB.themSuaXoa(danhMucMoi, 'THEM');
    if (!ok) {
      return {
        thanhCong: false,
        thongBao: 'Không thể lưu danh mục mới.',
      };
    }

    return {
      thanhCong: true,
      thongBao: 'Đã thêm danh mục mới thành công.',
      danhMuc: danhMucMoi,
    };
  }

  /**
   * +suaDanhMuc(params): KetQuaDanhMuc (UC-03, UC-11)
   */
  static async suaDanhMuc(params: {
    maDanhMuc: string;
    tenDanhMuc: string;
    loaiDanhMuc: LoaiGiaoDich;
    moTa?: string;
    maNguoiDung: string;
    vaiTroNguoiThucHien?: VaiTro;
  }): Promise<KetQuaDanhMuc> {
    const maDMSach = this.lamSachId(params.maDanhMuc);
    const hienTai = await DanhMucDB.timTheoMa(maDMSach);
    if (!hienTai) {
      return {
        thanhCong: false,
        thongBao: 'Không tìm thấy danh mục cần sửa.',
      };
    }

    if (hienTai.laMacDinh && params.vaiTroNguoiThucHien !== 'ADMIN') {
      return {
        thanhCong: false,
        thongBao: 'Chỉ Quản trị viên mới có thể chỉnh sửa danh mục mặc định.',
      };
    }

    const tenClean = params.tenDanhMuc.trim();
    if (!tenClean) {
      return {
        thanhCong: false,
        thongBao: 'Tên danh mục không được để trống.',
      };
    }

    const cleanOwnerId = hienTai.laMacDinh
      ? null
      : this.lamSachId(hienTai.maNguoiDung) || this.lamSachId(params.maNguoiDung);

    const daTrung = await DanhMucDB.kiemTraTrungTen(
      tenClean,
      params.loaiDanhMuc,
      cleanOwnerId,
      hienTai.maDanhMuc
    );
    if (daTrung) {
      return {
        thanhCong: false,
        thongBao: `Tên danh mục "${tenClean}" đã tồn tại.`,
      };
    }

    const capNhatDM: DanhMuc = {
      ...hienTai,
      tenDanhMuc: tenClean,
      loaiDanhMuc: params.loaiDanhMuc,
      moTa: params.moTa?.trim(),
    };

    const ok = await DanhMucDB.themSuaXoa(capNhatDM, 'SUA');
    return {
      thanhCong: ok,
      thongBao: ok
        ? 'Đã cập nhật danh mục thành công.'
        : 'Không thể cập nhật danh mục.',
      danhMuc: ok ? capNhatDM : undefined,
    };
  }

  /**
   * +xoaDanhMuc(maDM, maND, vaiTro?): KetQuaDanhMuc (UC-03 E1, UC-11)
   */
  static async xoaDanhMuc(
    maDanhMuc: string,
    maNguoiDung: string,
    vaiTroNguoiThucHien: VaiTro = 'USER'
  ): Promise<KetQuaDanhMuc> {
    const maDMSach = this.lamSachId(maDanhMuc);
    const cleanUserId = this.lamSachId(maNguoiDung);

    const hienTai = await DanhMucDB.timTheoMa(maDMSach);
    if (!hienTai) {
      return {
        thanhCong: false,
        thongBao: 'Không tìm thấy danh mục cần xóa.',
      };
    }

    if (hienTai.laMacDinh && vaiTroNguoiThucHien !== 'ADMIN') {
      return {
        thanhCong: false,
        thongBao: 'Không thể xóa danh mục mặc định của hệ thống.',
      };
    }

    const ownerId = this.lamSachId(hienTai.maNguoiDung);
    if (
      !hienTai.laMacDinh &&
      ownerId &&
      ownerId !== cleanUserId &&
      vaiTroNguoiThucHien !== 'ADMIN'
    ) {
      return {
        thanhCong: false,
        thongBao: 'Bạn không có quyền xóa danh mục của người dùng khác.',
      };
    }

    const daCoGiaoDich = await DanhMucDB.kiemTraDaPhatSinhGD(maDMSach);
    if (daCoGiaoDich) {
      return {
        thanhCong: false,
        thongBao:
          'Không thể xóa danh mục này vì đã có giao dịch phát sinh.',
      };
    }

    const ok = await DanhMucDB.themSuaXoa(hienTai, 'XOA');
    return {
      thanhCong: ok,
      thongBao: ok ? 'Đã xóa danh mục thành công.' : 'Không thể xóa danh mục.',
    };
  }

  /**
   * +themKhoanThu(params): KetQuaGiaoDich (UC-04, GiaoDichThu)
   */
  static async themKhoanThu(params: {
    maNguoiDung: string;
    soTien: number;
    ngayGiaoDich: string;
    maDanhMuc: string;
    nguonThu?: string;
    ghiChu?: string;
  }): Promise<KetQuaGiaoDich> {
    const cleanUserId = this.lamSachId(params.maNguoiDung);
    const maDMSach = this.lamSachId(params.maDanhMuc);

    const check = this.kiemTraHopLe({
      soTien: params.soTien,
      maDanhMuc: maDMSach,
      ngayGiaoDich: params.ngayGiaoDich,
    });
    if (!check.hopLe) {
      return {
        thanhCong: false,
        thongBao: check.loi ?? 'Dữ liệu khoản thu không hợp lệ.',
      };
    }

    const dm = await DanhMucDB.timTheoMa(maDMSach);
    const maGiaoDich = `GD_THU_${Date.now()}_${Math.random().toString(36).slice(2, 5).toUpperCase()}`;

    const khoanThu: GiaoDichThu = {
      maGiaoDich,
      maNguoiDung: cleanUserId,
      maDanhMuc: maDMSach,
      loaiGiaoDich: 'THU',
      soTien: params.soTien,
      ngayGiaoDich: params.ngayGiaoDich,
      ghiChu: params.ghiChu?.trim(),
      ngayTao: new Date().toISOString(),
      nguonThu: params.nguonThu?.trim() || dm?.tenDanhMuc || 'Thu nhập khác',
    };

    const ok = await GiaoDichDB.luuGiaoDich(khoanThu);
    if (!ok) {
      return {
        thanhCong: false,
        thongBao: 'Không thể lưu khoản thu vào cơ sở dữ liệu.',
      };
    }

    return {
      thanhCong: true,
      thongBao: 'Đã lưu khoản thu, cập nhật tổng thu và số dư hiện tại.',
      giaoDich: khoanThu,
    };
  }

  /**
   * +themKhoanChi(params): KetQuaGiaoDich (UC-05, UC-08, GiaoDichChi)
   */
  static async themKhoanChi(params: {
    maNguoiDung: string;
    soTien: number;
    ngayGiaoDich: string;
    maDanhMuc: string;
    phuongThucThanhToan?: string;
    ghiChu?: string;
  }): Promise<KetQuaGiaoDich> {
    const cleanUserId = this.lamSachId(params.maNguoiDung);
    const maDMSach = this.lamSachId(params.maDanhMuc);

    const check = this.kiemTraHopLe({
      soTien: params.soTien,
      maDanhMuc: maDMSach,
      ngayGiaoDich: params.ngayGiaoDich,
    });
    if (!check.hopLe) {
      return {
        thanhCong: false,
        thongBao: check.loi ?? 'Dữ liệu khoản chi không hợp lệ.',
      };
    }

    const maGiaoDich = `GD_CHI_${Date.now()}_${Math.random().toString(36).slice(2, 5).toUpperCase()}`;

    const khoanChi: GiaoDichChi = {
      maGiaoDich,
      maNguoiDung: cleanUserId,
      maDanhMuc: maDMSach,
      loaiGiaoDich: 'CHI',
      soTien: params.soTien,
      ngayGiaoDich: params.ngayGiaoDich,
      ghiChu: params.ghiChu?.trim(),
      ngayTao: new Date().toISOString(),
      phuongThucThanhToan:
        params.phuongThucThanhToan?.trim() || 'Tiền mặt',
    };

    const ok = await GiaoDichDB.luuGiaoDich(khoanChi);
    if (!ok) {
      return {
        thanhCong: false,
        thongBao: 'Không thể lưu khoản chi vào cơ sở dữ liệu.',
      };
    }

    const { tuNgayThang, denNgayThang } = this.layKhoangNgayThang(
      params.ngayGiaoDich
    );

    const dsChiCungDanhMucThang = await GiaoDichDB.truyVanLoc({
      maNguoiDung: cleanUserId,
      maDanhMuc: maDMSach,
      loaiGiaoDich: 'CHI',
      tuNgay: tuNgayThang,
      denNgay: denNgayThang,
    });

    const tongChiDanhMucThang = dsChiCungDanhMucThang.reduce(
      (tong, item) => tong + item.soTien,
      0
    );

    const canhBaoNganSach = await BudgetService.kiemTraNganSach({
      maNguoiDung: cleanUserId,
      maDanhMuc: maDMSach,
      maGiaoDichChi: maGiaoDich,
      ngayGiaoDich: params.ngayGiaoDich,
      tongChiDanhMucThang,
    });

    return {
      thanhCong: true,
      thongBao: canhBaoNganSach.coCanhBao
        ? `Đã lưu khoản chi. ${canhBaoNganSach.thongBao ?? ''}`
        : 'Đã lưu khoản chi và cập nhật số dư hiện tại.',
      giaoDich: khoanChi,
      canhBaoNganSach,
    };
  }

  /**
   * +timKiemLocGiaoDich(maND, boLoc): GiaoDichChiTiet[] (UC-06)
   */
  static async timKiemLocGiaoDich(
    maNguoiDung: string,
    boLoc: BoLocGiaoDich = {}
  ): Promise<GiaoDichChiTiet[]> {
    return GiaoDichDB.truyVanLoc({
      ...boLoc,
      maNguoiDung: this.lamSachId(maNguoiDung),
    });
  }

  /**
   * Lấy danh sách giao dịch chi tiết của người dùng (UC-06)
   */
  static async layDanhSachGiaoDich(
    maNguoiDung: string,
    boLoc: BoLocGiaoDich = {}
  ): Promise<GiaoDichChiTiet[]> {
    return GiaoDichDB.truyVanLoc({
      ...boLoc,
      maNguoiDung: this.lamSachId(maNguoiDung),
    });
  }

  /**
   * +suaGiaoDich(params): KetQuaGiaoDich (UC-06)
   */
  static async suaGiaoDich(params: {
    maGiaoDich: string;
    maNguoiDung: string;
    soTien: number;
    ngayGiaoDich: string;
    maDanhMuc: string;
    loaiGiaoDich?: LoaiGiaoDich;
    ghiChu?: string;
    nguonThu?: string;
    phuongThucThanhToan?: string;
  }): Promise<KetQuaGiaoDich> {
    const maGDSach = this.lamSachId(params.maGiaoDich);
    const cleanUserId = this.lamSachId(params.maNguoiDung);
    const maDMSach = this.lamSachId(params.maDanhMuc);

    const check = this.kiemTraHopLe({
      soTien: params.soTien,
      maDanhMuc: maDMSach,
      ngayGiaoDich: params.ngayGiaoDich,
    });
    if (!check.hopLe) {
      return {
        thanhCong: false,
        thongBao: check.loi ?? 'Dữ liệu cập nhật không hợp lệ.',
      };
    }

    const hienTai = await GiaoDichDB.timTheoMa(maGDSach);
    if (!hienTai || this.lamSachId(hienTai.maNguoiDung) !== cleanUserId) {
      return {
        thanhCong: false,
        thongBao: 'Không tìm thấy giao dịch hoặc bạn không có quyền sửa.',
      };
    }

    const loaiMoi: LoaiGiaoDich = params.loaiGiaoDich ?? hienTai.loaiGiaoDich;
    const dm = await DanhMucDB.timTheoMa(maDMSach);
    const ghiChuSach = params.ghiChu?.trim() ? params.ghiChu.trim() : undefined;

    const capNhat: GiaoDichChiTiet =
      loaiMoi === 'THU'
        ? {
          ...hienTai,
          loaiGiaoDich: 'THU',
          soTien: params.soTien,
          ngayGiaoDich: params.ngayGiaoDich,
          maDanhMuc: maDMSach,
          ghiChu: ghiChuSach,
          nguonThu:
            params.nguonThu?.trim() ||
            dm?.tenDanhMuc ||
            (hienTai.loaiGiaoDich === 'THU' ? hienTai.nguonThu : 'Thu nhập khác'),
        }
        : {
          ...hienTai,
          loaiGiaoDich: 'CHI',
          soTien: params.soTien,
          ngayGiaoDich: params.ngayGiaoDich,
          maDanhMuc: maDMSach,
          ghiChu: ghiChuSach,
          phuongThucThanhToan:
            params.phuongThucThanhToan?.trim() ||
            (hienTai.loaiGiaoDich === 'CHI'
              ? hienTai.phuongThucThanhToan
              : 'Tiền mặt'),
        };

    const ok = await GiaoDichDB.capNhatGiaoDich(capNhat);
    if (!ok) {
      return {
        thanhCong: false,
        thongBao: 'Không thể cập nhật giao dịch.',
      };
    }

    if (loaiMoi === 'CHI') {
      const { tuNgayThang, denNgayThang } = this.layKhoangNgayThang(
        params.ngayGiaoDich
      );

      const dsChiCungDanhMucThang = await GiaoDichDB.truyVanLoc({
        maNguoiDung: cleanUserId,
        maDanhMuc: maDMSach,
        loaiGiaoDich: 'CHI',
        tuNgay: tuNgayThang,
        denNgay: denNgayThang,
      });

      const tongChiDanhMucThang = dsChiCungDanhMucThang.reduce(
        (tong, item) => tong + item.soTien,
        0
      );

      const canhBaoNganSach = await BudgetService.kiemTraNganSach({
        maNguoiDung: cleanUserId,
        maDanhMuc: maDMSach,
        maGiaoDichChi: maGDSach,
        ngayGiaoDich: params.ngayGiaoDich,
        tongChiDanhMucThang,
      });

      return {
        thanhCong: true,
        thongBao: canhBaoNganSach.coCanhBao
          ? `Đã cập nhật giao dịch. ${canhBaoNganSach.thongBao ?? ''}`
          : 'Đã cập nhật giao dịch và đồng bộ lại số dư.',
        giaoDich: capNhat,
        canhBaoNganSach,
      };
    }

    return {
      thanhCong: true,
      thongBao: 'Đã cập nhật giao dịch và đồng bộ lại số dư.',
      giaoDich: capNhat,
    };
  }

  /**
   * +xoaGiaoDich(maGD, maND): KetQuaGiaoDich (UC-06)
   */
  static async xoaGiaoDich(
    maGiaoDich: string,
    maNguoiDung: string
  ): Promise<KetQuaGiaoDich> {
    const maGDSach = this.lamSachId(maGiaoDich);
    const cleanUserId = this.lamSachId(maNguoiDung);

    const hienTai = await GiaoDichDB.timTheoMa(maGDSach);
    if (!hienTai || this.lamSachId(hienTai.maNguoiDung) !== cleanUserId) {
      return {
        thanhCong: false,
        thongBao: 'Không tìm thấy giao dịch hoặc bạn không có quyền xóa.',
      };
    }

    const ok = await GiaoDichDB.xoaGiaoDich(maGDSach);
    return {
      thanhCong: ok,
      thongBao: ok
        ? 'Đã xóa giao dịch và cập nhật lại số dư.'
        : 'Không thể xóa giao dịch.',
    };
  }
}

export async function suaGiaoDich(
  params: Parameters<typeof TransactionService.suaGiaoDich>[0]
): Promise<KetQuaGiaoDich> {
  return TransactionService.suaGiaoDich(params);
}