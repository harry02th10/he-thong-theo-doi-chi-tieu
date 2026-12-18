import { BaoCaoThongKeDB } from '../db/baoCaoThongKeDB';
import { DanhMucDB } from '../db/danhMucDB';
import { GiaoDichDB } from '../db/giaoDichDB';
import {
  BaoCaoThongKe,
  DinhDangBaoCao,
  DuLieuThongKe,
  GiaoDichChiTiet,
} from '../types';

export interface DuLieuBieuDo {
  bieuDoTronCoCauChi: Array<{
    maDanhMuc: string;
    tenDanhMuc: string;
    soTien: number;
    tyLePhanTram: number;
  }>;
  bieuDoXuHuongTheoNgay: Array<{
    ngay: string;
    tongThu: number;
    tongChi: number;
  }>;
}

export interface TepBaoCaoXuat {
  tenTep: string;
  mimeType: string;
  noiDung: string;
  kichThuocBytes: number;
  banGhiLichSu?: BaoCaoThongKe;
}

export interface KetQuaXuatBaoCao {
  thanhCong: boolean;
  thongBao: string;
  khongCoDuLieu?: boolean;
  thongKe?: DuLieuThongKe;
  tep?: TepBaoCaoXuat;
}

/**
 * Lớp Nghiệp vụ ReportService (ánh xạ lớp BaoCaoThongKe - Mục 2.3.3 - Bảng 2.2)
 * Hỗ trợ: UC-09 (Thống kê thu, chi & xem biểu đồ), UC-10 (Xuất báo cáo chi tiêu PDF/Excel)
 */
export class ReportService {
  /**
   * +thongKeTheoKy(maND, tuNgay, denNgay): DuLieuThongKe (UC-09, UC-10)
   */
  static async thongKeTheoKy(
    maNguoiDung: string,
    tuNgay: string,
    denNgay: string
  ): Promise<DuLieuThongKe> {
    return BaoCaoThongKeDB.tongHopTheoKy(maNguoiDung, tuNgay, denNgay);
  }

  /**
   * +taoDuLieuBieuDo(maND, tuNgay, denNgay): DuLieuBieuDo (UC-09)
   * Chuẩn bị dữ liệu cho biểu đồ tròn (cơ cấu chi theo danh mục) và biểu đồ cột/đường (xu hướng theo thời gian)
   */
  static async taoDuLieuBieuDo(
    maNguoiDung: string,
    tuNgay: string,
    denNgay: string
  ): Promise<DuLieuBieuDo> {
    const thongKe = await BaoCaoThongKeDB.tongHopTheoKy(
      maNguoiDung,
      tuNgay,
      denNgay
    );
    const dsGD = await GiaoDichDB.truyVanLoc({
      maNguoiDung,
      tuNgay,
      denNgay,
    });

    const theoNgayMap = new Map<
      string,
      { ngay: string; tongThu: number; tongChi: number }
    >();

    for (const gd of dsGD) {
      const hienTai = theoNgayMap.get(gd.ngayGiaoDich) ?? {
        ngay: gd.ngayGiaoDich,
        tongThu: 0,
        tongChi: 0,
      };
      if (gd.loaiGiaoDich === 'THU') {
        hienTai.tongThu += gd.soTien;
      } else {
        hienTai.tongChi += gd.soTien;
      }
      theoNgayMap.set(gd.ngayGiaoDich, hienTai);
    }

    const bieuDoXuHuongTheoNgay = Array.from(theoNgayMap.values()).sort((a, b) =>
      a.ngay.localeCompare(b.ngay)
    );

    return {
      bieuDoTronCoCauChi: thongKe.chiTietTheoDanhMuc.map((item) => ({
        maDanhMuc: item.maDanhMuc,
        tenDanhMuc: item.tenDanhMuc,
        soTien: item.tongTien,
        tyLePhanTram: item.tyLePhanTram,
      })),
      bieuDoXuHuongTheoNgay,
    };
  }

  /**
   * Xem chi tiết giao dịch theo một danh mục trong kỳ thống kê (UC-09 bước 4)
   */
  static async xemChiTietGiaoDichTheoDanhMuc(
    maNguoiDung: string,
    maDanhMuc: string,
    tuNgay?: string,
    denNgay?: string
  ): Promise<GiaoDichChiTiet[]> {
    return GiaoDichDB.truyVanLoc({
      maNguoiDung,
      maDanhMuc,
      tuNgay,
      denNgay,
    });
  }

  /**
   * Dựng nội dung báo cáo chuẩn cho định dạng PDF hoặc Excel
   */
  private static async taoNoiDungTep(params: {
    maNguoiDung: string;
    tuNgay: string;
    denNgay: string;
    dinhDang: DinhDangBaoCao;
    thongKe: DuLieuThongKe;
  }): Promise<TepBaoCaoXuat> {
    const { maNguoiDung, tuNgay, denNgay, dinhDang, thongKe } = params;
    const dsGD = await GiaoDichDB.truyVanLoc({
      maNguoiDung,
      tuNgay,
      denNgay,
    });
    const dsDM = await DanhMucDB.truyVanDanhMuc(maNguoiDung);
    const mapTenDM = new Map(dsDM.map((dm) => [dm.maDanhMuc, dm.tenDanhMuc]));

    const suffix = `${tuNgay}_den_${denNgay}`;

    if (dinhDang === 'EXCEL') {
      // Tạo nội dung CSV/Excel tương thích bảng tính kèm BOM UTF-8 để mở chuẩn tiếng Việt
      const lines: string[] = [
        '\uFEFFBAO CAO THU CHI CA NHAN',
        `Ky bao cao,"${tuNgay} - ${denNgay}"`,
        `Tong thu (VND),${thongKe.tongThu}`,
        `Tong chi (VND),${thongKe.tongChi}`,
        `Chenh lech thu - chi (VND),${thongKe.chenhLech}`,
        '',
        'TONG HOP CHI TIEU THEO DANH MUC',
        'Ma danh muc,Ten danh muc,Tong chi (VND),Ty le (%),So giao dich',
        ...thongKe.chiTietTheoDanhMuc.map(
          (dm) =>
            `"${dm.maDanhMuc}","${dm.tenDanhMuc.replace(/"/g, '""')}",${dm.tongTien},${dm.tyLePhanTram},${dm.soLuongGiaoDich}`
        ),
        '',
        'CHI TIET GIAO DICH TRONG KY',
        'Ma GD,Ngay giao dich,Loai,Danh muc,So tien (VND),Ghi chu',
        ...dsGD.map((gd) => {
          const tenDM = (mapTenDM.get(gd.maDanhMuc) ?? gd.maDanhMuc).replace(
            /"/g,
            '""'
          );
          const ghiChu = (gd.ghiChu ?? '').replace(/"/g, '""');
          return `"${gd.maGiaoDich}","${gd.ngayGiaoDich}","${gd.loaiGiaoDich}","${tenDM}",${gd.soTien},"${ghiChu}"`;
        }),
      ];

      const noiDung = lines.join('\r\n');
      return {
        tenTep: `bao-cao-chi-tieu-${suffix}.csv`,
        mimeType: 'text/csv;charset=utf-8;',
        noiDung,
        kichThuocBytes: Buffer.byteLength(noiDung, 'utf8'),
      };
    }

    // Dựng cấu trúc báo cáo PDF dạng văn bản/báo cáo chuẩn để tải xuống
    const chiTietDanhMucText =
      thongKe.chiTietTheoDanhMuc.length > 0
        ? thongKe.chiTietTheoDanhMuc
            .map(
              (dm, idx) =>
                `  ${idx + 1}. ${dm.tenDanhMuc}: ${dm.tongTien.toLocaleString('vi-VN')} đ (${dm.tyLePhanTram}% - ${dm.soLuongGiaoDich} GD)`
            )
            .join('\n')
        : '  Không có dữ liệu chi tiêu theo danh mục.';

    const noiDung = [
      '============================================================',
      'BÁO CÁO TỔNG HỢP THU CHI CÁ NHÂN',
      '============================================================',
      `Kỳ báo cáo   : ${tuNgay} -> ${denNgay}`,
      `Tổng thu     : ${thongKe.tongThu.toLocaleString('vi-VN')} đ`,
      `Tổng chi     : ${thongKe.tongChi.toLocaleString('vi-VN')} đ`,
      `Chênh lệch   : ${thongKe.chenhLech.toLocaleString('vi-VN')} đ`,
      `Số giao dịch : ${dsGD.length}`,
      '------------------------------------------------------------',
      'CƠ CẤU CHI TIÊU THEO DANH MỤC:',
      chiTietDanhMucText,
      '============================================================',
    ].join('\n');

    return {
      tenTep: `bao-cao-chi-tieu-${suffix}.pdf`,
      mimeType: 'application/pdf',
      noiDung,
      kichThuocBytes: Buffer.byteLength(noiDung, 'utf8'),
    };
  }

  /**
   * +xuatFilePDF() / +xuatFileExcel() (UC-10)
   * Tổng hợp dữ liệu kỳ, kiểm tra E1 (không có dữ liệu), lưu lịch sử BAO_CAO_THONG_KE và tạo tệp xuất
   */
  static async xuatBaoCao(params: {
    maNguoiDung: string;
    tuNgay: string;
    denNgay: string;
    dinhDang: DinhDangBaoCao;
  }): Promise<KetQuaXuatBaoCao> {
    if (!params.maNguoiDung || !params.tuNgay || !params.denNgay) {
      return {
        thanhCong: false,
        thongBao: 'Vui lòng chọn đầy đủ khoảng thời gian báo cáo.',
      };
    }

    if (params.denNgay < params.tuNgay) {
      return {
        thanhCong: false,
        thongBao: 'Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu.',
      };
    }

    const dsGiaoDich = await GiaoDichDB.truyVanLoc({
      maNguoiDung: params.maNguoiDung,
      tuNgay: params.tuNgay,
      denNgay: params.denNgay,
    });

    // UC-10 - E1: Không có giao dịch trong kỳ đã chọn
    if (dsGiaoDich.length === 0) {
      return {
        thanhCong: false,
        khongCoDuLieu: true,
        thongBao:
          'Không có dữ liệu giao dịch trong khoảng thời gian đã chọn. Vui lòng chọn kỳ khác.',
      };
    }

    const thongKe = await BaoCaoThongKeDB.tongHopTheoKy(
      params.maNguoiDung,
      params.tuNgay,
      params.denNgay
    );

    const banGhiBaoCao: BaoCaoThongKe = {
      maBaoCao: `BC_${Date.now()}`,
      maNguoiDung: params.maNguoiDung,
      tuNgay: params.tuNgay,
      denNgay: params.denNgay,
      tongThu: thongKe.tongThu,
      tongChi: thongKe.tongChi,
      chenhLech: thongKe.chenhLech,
      dinhDang: params.dinhDang,
    };

    await BaoCaoThongKeDB.luuLichSuBaoCao(banGhiBaoCao);

    const tep = await this.taoNoiDungTep({
      maNguoiDung: params.maNguoiDung,
      tuNgay: params.tuNgay,
      denNgay: params.denNgay,
      dinhDang: params.dinhDang,
      thongKe,
    });

    tep.banGhiLichSu = banGhiBaoCao;

    return {
      thanhCong: true,
      thongBao: `Đã tạo tệp báo cáo ${params.dinhDang} thành công (${tep.tenTep}).`,
      thongKe,
      tep,
    };
  }

  /**
   * Tiện ích gọi trực tiếp xuất file PDF (UC-10)
   */
  static async xuatFilePDF(
    maNguoiDung: string,
    tuNgay: string,
    denNgay: string
  ): Promise<KetQuaXuatBaoCao> {
    return this.xuatBaoCao({
      maNguoiDung,
      tuNgay,
      denNgay,
      dinhDang: 'PDF',
    });
  }

  /**
   * Tiện ích gọi trực tiếp xuất file Excel (UC-10)
   */
  static async xuatFileExcel(
    maNguoiDung: string,
    tuNgay: string,
    denNgay: string
  ): Promise<KetQuaXuatBaoCao> {
    return this.xuatBaoCao({
      maNguoiDung,
      tuNgay,
      denNgay,
      dinhDang: 'EXCEL',
    });
  }
}
