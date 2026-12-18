import { DanhMuc, LoaiGiaoDich } from '../types';
import { supabase } from '../supabase';

interface DanhMucRow {
  ma_danh_muc: string;
  ma_nguoi_dung: string | null;
  ten_danh_muc: string;
  loai_danh_muc: LoaiGiaoDich;
  la_mac_dinh: boolean;
  mo_ta: string | null;
}

function chuanHoaMaND(maND?: string | null): string {
  if (!maND) return '';
  return String(maND)
    .replace(/[\r\n]+/g, '')
    .trim()
    .replace(/^["']+|["']+$/g, '');
}

function mapRowToDanhMuc(row: DanhMucRow): DanhMuc {
  return {
    maDanhMuc: row.ma_danh_muc,
    maNguoiDung: row.ma_nguoi_dung,
    tenDanhMuc: row.ten_danh_muc,
    loaiDanhMuc: row.loai_danh_muc,
    laMacDinh: Boolean(row.la_mac_dinh),
    moTa: row.mo_ta ?? undefined,
  };
}

export class DanhMucDB {
  // Giữ tương thích với các file khởi tạo cũ (kiểm tra GD hiện truy vấn trực tiếp bảng giao_dich)
  static dangKyKiemTraGiaoDich(): void {
    // No-op: kiểm tra giao dịch hiện truy vấn trực tiếp bảng giao_dich qua kiemTraDaPhatSinhGD
  }

  static async truyVanDanhMuc(
    maND?: string,
    loai?: LoaiGiaoDich
  ): Promise<DanhMuc[]> {
    const cleanUserId = chuanHoaMaND(maND);
    const filterOr = cleanUserId
      ? `la_mac_dinh.eq.true,ma_nguoi_dung.eq.${cleanUserId}`
      : 'la_mac_dinh.eq.true';

    let query = supabase
      .from('danh_muc')
      .select(
        'ma_danh_muc, ma_nguoi_dung, ten_danh_muc, loai_danh_muc, la_mac_dinh, mo_ta'
      )
      .or(filterOr)
      .order('ma_danh_muc', { ascending: true });

    if (loai) {
      query = query.eq('loai_danh_muc', loai);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Lỗi truy vấn danh_muc:', error.message);
      return [];
    }

    return ((data ?? []) as DanhMucRow[]).map(mapRowToDanhMuc);
  }

  static async layDanhMucMacDinh(): Promise<DanhMuc[]> {
    const { data, error } = await supabase
      .from('danh_muc')
      .select(
        'ma_danh_muc, ma_nguoi_dung, ten_danh_muc, loai_danh_muc, la_mac_dinh, mo_ta'
      )
      .eq('la_mac_dinh', true)
      .order('ma_danh_muc', { ascending: true });

    if (error) {
      console.error('Lỗi lấy danh mục mặc định:', error.message);
      return [];
    }

    return ((data ?? []) as DanhMucRow[]).map(mapRowToDanhMuc);
  }

  static async timTheoMa(maDM: string): Promise<DanhMuc | null> {
    if (!maDM?.trim()) return null;

    const { data, error } = await supabase
      .from('danh_muc')
      .select(
        'ma_danh_muc, ma_nguoi_dung, ten_danh_muc, loai_danh_muc, la_mac_dinh, mo_ta'
      )
      .eq('ma_danh_muc', maDM)
      .maybeSingle();

    if (error || !data) {
      return null;
    }

    return mapRowToDanhMuc(data as DanhMucRow);
  }

  static async kiemTraTrungTen(
    tenDM: string,
    loaiDM?: LoaiGiaoDich,
    maND?: string | null,
    boQuaMaDM?: string
  ): Promise<boolean> {
    const chuanHoa = tenDM.trim().toLowerCase();
    if (!chuanHoa) return false;

    const cleanUserId = chuanHoaMaND(maND);
    const ds = await this.truyVanDanhMuc(cleanUserId, loaiDM);

    return ds.some((dm) => {
      if (boQuaMaDM && dm.maDanhMuc === boQuaMaDM) return false;
      if (loaiDM && dm.loaiDanhMuc !== loaiDM) return false;
      const thuocPhamVi =
        dm.laMacDinh ||
        (cleanUserId ? dm.maNguoiDung === cleanUserId : dm.maNguoiDung === null);
      return thuocPhamVi && dm.tenDanhMuc.trim().toLowerCase() === chuanHoa;
    });
  }

  static async kiemTraDaPhatSinhGD(maDM: string): Promise<boolean> {
    if (!maDM?.trim()) return false;

    const { count, error } = await supabase
      .from('giao_dich')
      .select('ma_giao_dich', { count: 'exact', head: true })
      .eq('ma_danh_muc', maDM);

    if (error) {
      console.error('Lỗi kiểm tra giao dịch của danh mục:', error.message);
      return true;
    }

    return (count ?? 0) > 0;
  }

  static async themSuaXoa(
    dm: DanhMuc,
    hanhDong: 'THEM' | 'SUA' | 'XOA' = 'THEM'
  ): Promise<boolean> {
    if (hanhDong === 'THEM') {
      const tenClean = dm.tenDanhMuc.trim();
      if (!tenClean) return false;

      const cleanUserId = chuanHoaMaND(dm.maNguoiDung) || null;
      const trungTen = await this.kiemTraTrungTen(
        tenClean,
        dm.loaiDanhMuc,
        dm.laMacDinh ? null : cleanUserId
      );
      if (trungTen) return false;

      const maDM = dm.maDanhMuc || `DM_${Date.now()}`;

      const { error } = await supabase.from('danh_muc').insert({
        ma_danh_muc: maDM,
        ma_nguoi_dung: dm.laMacDinh ? null : cleanUserId,
        ten_danh_muc: tenClean,
        loai_danh_muc: dm.loaiDanhMuc,
        la_mac_dinh: Boolean(dm.laMacDinh),
        mo_ta: dm.moTa?.trim() || null,
      });

      if (error) {
        console.error('Lỗi thêm danh_muc:', error.message);
        return false;
      }

      return true;
    }

    if (hanhDong === 'SUA') {
      const tenClean = dm.tenDanhMuc.trim();
      if (!tenClean) return false;

      const cleanUserId = chuanHoaMaND(dm.maNguoiDung) || null;
      const trungTen = await this.kiemTraTrungTen(
        tenClean,
        dm.loaiDanhMuc,
        dm.laMacDinh ? null : cleanUserId,
        dm.maDanhMuc
      );
      if (trungTen) return false;

      const { error } = await supabase
        .from('danh_muc')
        .update({
          ten_danh_muc: tenClean,
          loai_danh_muc: dm.loaiDanhMuc,
          mo_ta: dm.moTa?.trim() || null,
        })
        .eq('ma_danh_muc', dm.maDanhMuc);

      if (error) {
        console.error('Lỗi cập nhật danh_muc:', error.message);
        return false;
      }

      return true;
    }

    if (hanhDong === 'XOA') {
      const daPhatSinhGD = await this.kiemTraDaPhatSinhGD(dm.maDanhMuc);
      if (daPhatSinhGD) return false;

      const { error } = await supabase
        .from('danh_muc')
        .delete()
        .eq('ma_danh_muc', dm.maDanhMuc);

      if (error) {
        console.error('Lỗi xóa danh_muc:', error.message);
        return false;
      }

      return true;
    }

    return false;
  }
}