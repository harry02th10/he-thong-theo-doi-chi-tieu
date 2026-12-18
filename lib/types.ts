export type VaiTro = 'USER' | 'ADMIN';
export type LoaiGiaoDich = 'THU' | 'CHI';
export type MucDoCanhBao = 'CANH_BAO' | 'VUOT_HAN_MUC';
export type DinhDangBaoCao = 'CSV' | 'PDF' | 'XLSX' | 'JSON' | string;

export interface NguoiDung {
  maNguoiDung: string;
  hoTen: string;
  email: string;
  matKhau?: string;
  vaiTro: VaiTro;
  trangThai: boolean;
  nguongCanhBao: number;
  nhanEmailCanhBao?: boolean;
  ngayTao?: string;
}

export interface PhienNguoiDung {
  maNguoiDung: string;
  hoTen: string;
  email: string;
  vaiTro: VaiTro;
  trangThai?: boolean;
  nguongCanhBao?: number;
  nhanEmailCanhBao?: boolean;
  accessToken?: string;
}

export interface KetQuaXacThuc {
  thanhCong: boolean;
  thongBao: string;
  nguoiDung?: NguoiDung | PhienNguoiDung | null;
}

export interface DanhMuc {
  maDanhMuc: string;
  tenDanhMuc: string;
  loaiDanhMuc: LoaiGiaoDich;
  loai?: LoaiGiaoDich;
  moTa?: string | null;
  laMacDinh?: boolean;
  maNguoiDung?: string | null;
  mauSac?: string;
  bieuTuong?: string;
}

export interface GiaoDich {
  maGiaoDich: string;
  maNguoiDung: string;
  maDanhMuc: string;
  loaiGiaoDich: LoaiGiaoDich;
  loai?: LoaiGiaoDich;
  soTien: number;
  ngayGiaoDich: string;
  ghiChu?: string | null;
  nguonThu?: string | null;
  phuongThucThanhToan?: string | null;
  ngayTao?: string;
}

export interface GiaoDichThu extends GiaoDich {
  loaiGiaoDich: 'THU';
  nguonThu?: string | null;
}

export interface GiaoDichChi extends GiaoDich {
  loaiGiaoDich: 'CHI';
  phuongThucThanhToan?: string | null;
  mucDoUuTien?: string | null;
}

export interface GiaoDichChiTiet extends GiaoDich {
  tenDanhMuc?: string;
  mauSac?: string;
}

export interface BoLocGiaoDich {
  tuKhoa?: string;
  loaiGiaoDich?: LoaiGiaoDich | 'TAT_CA' | string;
  loai?: LoaiGiaoDich | 'TAT_CA' | string;
  maDanhMuc?: string;
  maNguoiDung?: string;
  tuNgay?: string;
  denNgay?: string;
  soTienTu?: number;
  soTienDen?: number;
  thang?: number | string;
  nam?: number;
}

export interface HanMucDanhMuc {
  maHanMuc?: string;
  maKeHoach?: string;
  maDanhMuc: string;
  tenDanhMuc?: string;
  soTienHanMuc: number;
  soTienDaChi?: number;
}

export interface KeHoachChiTieu {
  maKeHoach: string;
  maNguoiDung: string;
  thang: number;
  nam: number;
  thuNhapDuKien: number;
  tongHanMuc: number;
  tongHanMucChi?: number;
  hanMucDanhMuc?: HanMucDanhMuc[];
}

export interface CanhBao {
  maCanhBao: string;
  maNguoiDung: string;
  maGiaoDichChi: string;
  maKeHoach?: string | null;
  maDanhMuc?: string | null;
  mucDo: MucDoCanhBao;
  tyLeSuDung?: number;
  soTienVuot?: number;
  noiDung: string;
  daXem?: boolean;
  thoiGianGui?: string;
  ngayTao?: string;
}

export interface ThongKeDanhMucItem {
  maDanhMuc: string;
  tenDanhMuc: string;
  tongTien: number;
  tyLe?: number;
  tyLePhanTram: number;
  soLuongGiaoDich?: number;
  mauSac?: string;
}

export interface DuLieuThongKe {
  tongThu: number;
  tongChi: number;
  soDu?: number;
  soDuHienTai: number;
  chenhLech: number;
  chiTietTheoDanhMuc: ThongKeDanhMucItem[];
  xuHuongTheoThang?: Array<{
    nhan: string;
    thu: number;
    chi: number;
  }>;
}

export interface BaoCaoThongKe {
  maBaoCao: string;
  maNguoiDung: string;
  kyBaoCao?: string;
  tuNgay?: string;
  denNgay?: string;
  tongThu: number;
  tongChi: number;
  chenhLech?: number;
  dinhDang: DinhDangBaoCao;
  ngayTao?: string;
  duLieu?: DuLieuThongKe;
}