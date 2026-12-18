import {
  BaoCaoThongKe,
  DinhDangBaoCao,
  DuLieuThongKe,
  ThongKeDanhMucItem,
} from '../types';
import { DanhMucDB } from './danhMucDB';
import { GiaoDichDB } from './giaoDichDB';

/**
 * Lớp Truy cập dữ liệu BaoCaoThongKeDB (Mục 2.3.4 - Bảng 2.3)
 * Ánh xạ bảng CSDL: BAO_CAO_THONG_KE (Mục 2.4.3 - Bảng 2.10)
 * Hỗ trợ: UC-09 (Thống kê thu, chi & xem biểu đồ), UC-10 (Xuất báo cáo chi tiêu PDF/Excel)
 */
export class BaoCaoThongKeDB {
  // Kho lưu trữ tạm mô phỏng bảng BAO_CAO_THONG_KE
  private static dsBaoCao: BaoCaoThongKe[] = [];

  /**
   * +tongHopTheoKy(maND: string, tuNgay: string, denNgay: string): DuLieuThongKe
   * Tổng hợp tổng thu, tổng chi, chênh lệch, số dư hiện tại và tỷ lệ phần trăm chi tiêu theo từng danh mục
   */
  static async tongHopTheoKy(
    maND: string,
    tuNgay: string,
    denNgay: string
  ): Promise<DuLieuThongKe> {
    // Lấy toàn bộ giao dịch của người dùng để tính số dư tích lũy hiện tại
    const tatCaGD = await GiaoDichDB.truyVanLoc({ maNguoiDung: maND });
    let soDuHienTai = 0;
    for (const gd of tatCaGD) {
      soDuHienTai += gd.loaiGiaoDich === 'THU' ? gd.soTien : -gd.soTien;
    }

    // Lọc các giao dịch thuộc kỳ [tuNgay, denNgay]
    const dsTrongKy = await GiaoDichDB.truyVanLoc({
      maNguoiDung: maND,
      tuNgay,
      denNgay,
    });

    const dsDanhMuc = await DanhMucDB.truyVanDanhMuc(maND);
    const mapTenDanhMuc = new Map<string, string>(
      dsDanhMuc.map((dm) => [dm.maDanhMuc, dm.tenDanhMuc])
    );

    let tongThu = 0;
    let tongChi = 0;
    const nhomChiTheoDM = new Map<
      string,
      { tongTien: number; soLuongGiaoDich: number }
    >();

    for (const gd of dsTrongKy) {
      if (gd.loaiGiaoDich === 'THU') {
        tongThu += gd.soTien;
      } else {
        tongChi += gd.soTien;
        const hienTai = nhomChiTheoDM.get(gd.maDanhMuc) ?? {
          tongTien: 0,
          soLuongGiaoDich: 0,
        };
        nhomChiTheoDM.set(gd.maDanhMuc, {
          tongTien: hienTai.tongTien + gd.soTien,
          soLuongGiaoDich: hienTai.soLuongGiaoDich + 1,
        });
      }
    }

    // Tính tỷ lệ phần trăm từng danh mục chi so với tổng chi trong kỳ
    const chiTietTheoDanhMuc: ThongKeDanhMucItem[] = Array.from(
      nhomChiTheoDM.entries()
    )
      .map(([maDanhMuc, thongSo]) => ({
        maDanhMuc,
        tenDanhMuc: mapTenDanhMuc.get(maDanhMuc) ?? maDanhMuc,
        tongTien: thongSo.tongTien,
        tyLePhanTram:
          tongChi > 0
            ? Number(((thongSo.tongTien / tongChi) * 100).toFixed(2))
            : 0,
        soLuongGiaoDich: thongSo.soLuongGiaoDich,
      }))
      .sort((a, b) => b.tongTien - a.tongTien);

    return {
      tongThu,
      tongChi,
      chenhLech: tongThu - tongChi,
      soDuHienTai,
      chiTietTheoDanhMuc,
    };
  }

  /**
   * +luuLichSuBaoCao(bc: BaoCaoThongKe): boolean
   * Lưu lịch sử mỗi lần người dùng kết xuất báo cáo PDF hoặc Excel (Bảng 2.10)
   */
  static async luuLichSuBaoCao(bc: BaoCaoThongKe): Promise<boolean> {
    const dinhDangHopLe: DinhDangBaoCao[] = ['PDF', 'EXCEL'];

    // Ràng buộc Bảng 2.10: denNgay >= tuNgay, tongThu >= 0, tongChi >= 0, dinhDang IN ('PDF', 'EXCEL')
    if (
      !bc.maBaoCao ||
      !bc.maNguoiDung ||
      !bc.tuNgay ||
      !bc.denNgay ||
      bc.denNgay < bc.tuNgay ||
      bc.tongThu < 0 ||
      bc.tongChi < 0 ||
      !dinhDangHopLe.includes(bc.dinhDang)
    ) {
      return false;
    }

    const banGhiMoi: BaoCaoThongKe = {
      maBaoCao: bc.maBaoCao,
      maNguoiDung: bc.maNguoiDung,
      tuNgay: bc.tuNgay,
      denNgay: bc.denNgay,
      tongThu: bc.tongThu,
      tongChi: bc.tongChi,
      chenhLech: bc.tongThu - bc.tongChi,
      dinhDang: bc.dinhDang,
    };

    this.dsBaoCao.push(banGhiMoi);
    return true;
  }

  /**
   * Lấy lịch sử các báo cáo đã xuất của người dùng
   */
  static async layLichSuBaoCao(maND: string): Promise<BaoCaoThongKe[]> {
    return this.dsBaoCao
      .filter((bc) => bc.maNguoiDung === maND)
      .reverse()
      .map((bc) => ({ ...bc }));
  }
}
