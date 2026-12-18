import {
  BoLocGiaoDich,
  GiaoDich,
  GiaoDichChi,
  GiaoDichChiTiet,
  GiaoDichThu,
  LoaiGiaoDich,
} from '../types';
import { supabase } from '../supabase';

interface GiaoDichRow {
  ma_giao_dich: string;
  ma_nguoi_dung: string;
  ma_danh_muc: string;
  loai_giao_dich: LoaiGiaoDich;
  so_tien: number;
  ngay_giao_dich: string;
  ghi_chu: string | null;
  ngay_tao: string | null;
}

interface GiaoDichThuRow {
  ma_giao_dich: string;
  nguon_thu: string | null;
}

interface GiaoDichChiRow {
  ma_giao_dich: string;
  phuong_thuc_thanh_toan: string | null;
}

function mapRowToGiaoDich(row: GiaoDichRow): GiaoDich {
  return {
    maGiaoDich: String(row.ma_giao_dich),
    maNguoiDung: String(row.ma_nguoi_dung),
    maDanhMuc: String(row.ma_danh_muc),
    loaiGiaoDich: row.loai_giao_dich,
    soTien: Number(row.so_tien),
    ngayGiaoDich: String(row.ngay_giao_dich).slice(0, 10),
    ghiChu: row.ghi_chu ?? undefined,
    ngayTao: row.ngay_tao ?? undefined,
  };
}

/**
 * Lớp Truy cập dữ liệu GiaoDichDB (Mục 2.3.4 - Bảng 2.3)
 * Ánh xạ các bảng CSDL: giao_dich, giao_dich_thu, giao_dich_chi (Mục 2.4.3 - Bảng 2.4, 2.5, 2.6)
 * Hỗ trợ: UC-04 (Thêm khoản thu), UC-05 (Thêm khoản chi), UC-06 (Sửa, xóa, tìm kiếm/lọc), UC-09 (Thống kê)
 */
export class GiaoDichDB {
  /**
   * Ghép dữ liệu chi tiết 1-1 từ giao_dich_thu hoặc giao_dich_chi
   */
  private static async ganChiTietDanhSach(
    dsCha: GiaoDich[]
  ): Promise<GiaoDichChiTiet[]> {
    if (dsCha.length === 0) return [];

    const maThuIds = dsCha
      .filter((gd) => gd.loaiGiaoDich === 'THU')
      .map((gd) => gd.maGiaoDich);
    const maChiIds = dsCha
      .filter((gd) => gd.loaiGiaoDich === 'CHI')
      .map((gd) => gd.maGiaoDich);

    const thuMap = new Map<string, string>();
    const chiMap = new Map<string, string>();

    if (maThuIds.length > 0) {
      const { data: thuRows, error: thuErr } = await supabase
        .from('giao_dich_thu')
        .select('ma_giao_dich, nguon_thu')
        .in('ma_giao_dich', maThuIds);

      if (thuErr) {
        console.error('Lỗi đọc giao_dich_thu:', thuErr.message);
      } else {
        for (const r of (thuRows ?? []) as GiaoDichThuRow[]) {
          thuMap.set(
            String(r.ma_giao_dich),
            r.nguon_thu?.trim() || 'Thu nhập khác'
          );
        }
      }
    }

    if (maChiIds.length > 0) {
      const { data: chiRows, error: chiErr } = await supabase
        .from('giao_dich_chi')
        .select('ma_giao_dich, phuong_thuc_thanh_toan')
        .in('ma_giao_dich', maChiIds);

      if (chiErr) {
        console.error('Lỗi đọc giao_dich_chi:', chiErr.message);
      } else {
        for (const r of (chiRows ?? []) as GiaoDichChiRow[]) {
          chiMap.set(
            String(r.ma_giao_dich),
            r.phuong_thuc_thanh_toan?.trim() || 'Tiền mặt'
          );
        }
      }
    }

    return dsCha.map((gd): GiaoDichChiTiet => {
      if (gd.loaiGiaoDich === 'THU') {
        const chiTietThu: GiaoDichThu = {
          ...gd,
          loaiGiaoDich: 'THU',
          nguonThu: thuMap.get(gd.maGiaoDich) ?? 'Thu nhập khác',
        };
        return chiTietThu;
      }

      const chiTietChi: GiaoDichChi = {
        ...gd,
        loaiGiaoDich: 'CHI',
        phuongThucThanhToan: chiMap.get(gd.maGiaoDich) ?? 'Tiền mặt',
      };
      return chiTietChi;
    });
  }

  /**
   * +luuGiaoDich(gd: GiaoDich | GiaoDichChiTiet): boolean
   * Lưu bản ghi vào giao_dich và bảng chi tiết tương ứng (giao_dich_thu hoặc giao_dich_chi)
   */
  static async luuGiaoDich(gd: GiaoDich | GiaoDichChiTiet): Promise<boolean> {
    if (
      !gd.maGiaoDich ||
      !gd.maNguoiDung ||
      !gd.maDanhMuc ||
      !Number.isInteger(gd.soTien) ||
      gd.soTien <= 0 ||
      !gd.ngayGiaoDich ||
      (gd.loaiGiaoDich !== 'THU' && gd.loaiGiaoDich !== 'CHI')
    ) {
      return false;
    }

    const ngayTao = gd.ngayTao || new Date().toISOString();
    const { error: chaErr } = await supabase.from('giao_dich').insert({
      ma_giao_dich: gd.maGiaoDich,
      ma_nguoi_dung: gd.maNguoiDung,
      ma_danh_muc: gd.maDanhMuc,
      loai_giao_dich: gd.loaiGiaoDich,
      so_tien: gd.soTien,
      ngay_giao_dich: gd.ngayGiaoDich,
      ghi_chu: gd.ghiChu?.trim() || null,
      ngay_tao: ngayTao,
    });

    if (chaErr) {
      console.error('Lỗi lưu giao_dich:', chaErr.message);
      return false;
    }

    if (gd.loaiGiaoDich === 'THU') {
      const nguonThu =
        ('nguonThu' in gd && gd.nguonThu?.trim()) || 'Thu nhập khác';
      const { error: thuErr } = await supabase.from('giao_dich_thu').upsert(
        {
          ma_giao_dich: gd.maGiaoDich,
          nguon_thu: nguonThu,
        },
        { onConflict: 'ma_giao_dich' }
      );

      if (thuErr) {
        console.error(
          'Lỗi lưu giao_dich_thu, rollback giao_dich:',
          thuErr.message
        );
        await supabase
          .from('giao_dich')
          .delete()
          .eq('ma_giao_dich', gd.maGiaoDich);
        return false;
      }
    } else {
      const phuongThuc =
        ('phuongThucThanhToan' in gd && gd.phuongThucThanhToan?.trim()) ||
        'Tiền mặt';
      const { error: chiErr } = await supabase.from('giao_dich_chi').upsert(
        {
          ma_giao_dich: gd.maGiaoDich,
          phuong_thuc_thanh_toan: phuongThuc,
        },
        { onConflict: 'ma_giao_dich' }
      );

      if (chiErr) {
        console.error(
          'Lỗi lưu giao_dich_chi, rollback giao_dich:',
          chiErr.message
        );
        await supabase
          .from('giao_dich')
          .delete()
          .eq('ma_giao_dich', gd.maGiaoDich);
        return false;
      }
    }

    return true;
  }

  /**
   * Tìm một giao dịch chi tiết theo mã giao dịch
   */
  static async timTheoMa(maGD: string): Promise<GiaoDichChiTiet | null> {
    if (!maGD?.trim()) return null;

    const { data, error } = await supabase
      .from('giao_dich')
      .select(
        'ma_giao_dich, ma_nguoi_dung, ma_danh_muc, loai_giao_dich, so_tien, ngay_giao_dich, ghi_chu, ngay_tao'
      )
      .eq('ma_giao_dich', maGD)
      .maybeSingle();

    if (error || !data) {
      return null;
    }

    const ds = await this.ganChiTietDanhSach([
      mapRowToGiaoDich(data as GiaoDichRow),
    ]);
    return ds[0] ?? null;
  }

  /**
   * +truyVanLoc(dieuKien: BoLocGiaoDich & { maNguoiDung?: string }): GiaoDichChiTiet[]
   * Truy vấn và lọc giao dịch theo người dùng, khoảng thời gian, danh mục, loại, khoảng số tiền, từ khóa
   */
  static async truyVanLoc(
    dieuKien: BoLocGiaoDich & { maNguoiDung?: string } = {}
  ): Promise<GiaoDichChiTiet[]> {
    let query = supabase
      .from('giao_dich')
      .select(
        'ma_giao_dich, ma_nguoi_dung, ma_danh_muc, loai_giao_dich, so_tien, ngay_giao_dich, ghi_chu, ngay_tao'
      );

    if (dieuKien.maNguoiDung) {
      query = query.eq('ma_nguoi_dung', dieuKien.maNguoiDung);
    }
    if (dieuKien.tuNgay) {
      query = query.gte('ngay_giao_dich', dieuKien.tuNgay);
    }
    if (dieuKien.denNgay) {
      query = query.lte('ngay_giao_dich', dieuKien.denNgay);
    }
    if (dieuKien.maDanhMuc) {
      query = query.eq('ma_danh_muc', dieuKien.maDanhMuc);
    }
    if (dieuKien.loaiGiaoDich) {
      query = query.eq('loai_giao_dich', dieuKien.loaiGiaoDich);
    }
    if (typeof dieuKien.soTienTu === 'number') {
      query = query.gte('so_tien', dieuKien.soTienTu);
    }
    if (typeof dieuKien.soTienDen === 'number') {
      query = query.lte('so_tien', dieuKien.soTienDen);
    }

    query = query
      .order('ngay_giao_dich', { ascending: false })
      .order('ngay_tao', { ascending: false });

    const { data, error } = await query;
    if (error) {
      console.error('Lỗi truy vấn giao_dich:', error.message);
      return [];
    }

    let dsChiTiet = await this.ganChiTietDanhSach(
      (data ?? []).map((row) => mapRowToGiaoDich(row as GiaoDichRow))
    );

    if (dieuKien.tuKhoa && dieuKien.tuKhoa.trim() !== '') {
      const kw = dieuKien.tuKhoa.trim().toLowerCase();
      dsChiTiet = dsChiTiet.filter((gd) => {
        const ghiChuMatch = (gd.ghiChu || '').toLowerCase().includes(kw);
        const thuMatch =
          gd.loaiGiaoDich === 'THU' &&
          (gd.nguonThu || '').toLowerCase().includes(kw);
        const chiMatch =
          gd.loaiGiaoDich === 'CHI' &&
          (gd.phuongThucThanhToan || '').toLowerCase().includes(kw);
        return ghiChuMatch || thuMatch || chiMatch;
      });
    }

    return dsChiTiet;
  }

  /**
   * +capNhatGiaoDich(gd: GiaoDich | GiaoDichChiTiet): boolean
   * Cập nhật giao dịch trong giao_dich và bảng chi tiết THU/CHI tương ứng (UC-06)
   */
  static async capNhatGiaoDich(
    gd: GiaoDich | GiaoDichChiTiet
  ): Promise<boolean> {
    if (
      !Number.isInteger(gd.soTien) ||
      gd.soTien <= 0 ||
      !gd.maDanhMuc ||
      !gd.ngayGiaoDich
    ) {
      return false;
    }

    const { data: hienTaiRow, error: readErr } = await supabase
      .from('giao_dich')
      .select('ma_giao_dich, loai_giao_dich')
      .eq('ma_giao_dich', gd.maGiaoDich)
      .maybeSingle();

    if (readErr || !hienTaiRow) {
      return false;
    }

    const { error: updErr } = await supabase
      .from('giao_dich')
      .update({
        ma_danh_muc: gd.maDanhMuc,
        so_tien: gd.soTien,
        ngay_giao_dich: gd.ngayGiaoDich,
        ghi_chu: gd.ghiChu?.trim() || null,
      })
      .eq('ma_giao_dich', gd.maGiaoDich);

    if (updErr) {
      console.error('Lỗi cập nhật giao_dich:', updErr.message);
      return false;
    }

    if (hienTaiRow.loai_giao_dich === 'THU' && 'nguonThu' in gd && gd.nguonThu) {
      const { error: thuErr } = await supabase.from('giao_dich_thu').upsert(
        {
          ma_giao_dich: gd.maGiaoDich,
          nguon_thu: gd.nguonThu.trim(),
        },
        { onConflict: 'ma_giao_dich' }
      );
      if (thuErr) {
        console.error('Lỗi cập nhật giao_dich_thu:', thuErr.message);
        return false;
      }
    } else if (
      hienTaiRow.loai_giao_dich === 'CHI' &&
      'phuongThucThanhToan' in gd &&
      gd.phuongThucThanhToan
    ) {
      const { error: chiErr } = await supabase.from('giao_dich_chi').upsert(
        {
          ma_giao_dich: gd.maGiaoDich,
          phuong_thuc_thanh_toan: gd.phuongThucThanhToan.trim(),
        },
        { onConflict: 'ma_giao_dich' }
      );
      if (chiErr) {
        console.error('Lỗi cập nhật giao_dich_chi:', chiErr.message);
        return false;
      }
    }

    return true;
  }

  /**
   * +xoaGiaoDich(maGD: string): boolean
   * Xóa giao dịch khỏi giao_dich và bảng chi tiết tương ứng (UC-06)
   */
  static async xoaGiaoDich(maGD: string): Promise<boolean> {
    if (!maGD?.trim()) return false;

    await supabase.from('giao_dich_thu').delete().eq('ma_giao_dich', maGD);
    await supabase.from('giao_dich_chi').delete().eq('ma_giao_dich', maGD);

    const { error } = await supabase
      .from('giao_dich')
      .delete()
      .eq('ma_giao_dich', maGD);

    if (error) {
      console.error('Lỗi xóa giao_dich:', error.message);
      return false;
    }

    return true;
  }
}