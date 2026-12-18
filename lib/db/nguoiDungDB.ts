import { supabase } from '@/lib/supabase';
import { NguoiDung, VaiTro } from '../types';

const NGUOI_DUNG_COLUMNS =
  'ma_nguoi_dung, ho_ten, email, vai_tro, trang_thai, nguong_canh_bao, nhan_email_canh_bao';

type NguoiDungRow = {
  ma_nguoi_dung: string;
  ho_ten: string | null;
  email: string | null;
  vai_tro: string | null;
  trang_thai: boolean | null;
  nguong_canh_bao: number | null;
  nhan_email_canh_bao: boolean | null;
};

function mapRowToNguoiDung(row: NguoiDungRow): NguoiDung {
  const vaiTro: VaiTro = row.vai_tro === 'ADMIN' ? 'ADMIN' : 'USER';
  return {
    maNguoiDung: String(row.ma_nguoi_dung),
    hoTen: String(row.ho_ten ?? ''),
    email: String(row.email ?? ''),
    vaiTro,
    trangThai: row.trang_thai !== false,
    nguongCanhBao: Number(row.nguong_canh_bao ?? 80),
    nhanEmailCanhBao: row.nhan_email_canh_bao !== false,
  };
}

export class NguoiDungDB {
  static async timTheoEmail(email: string): Promise<NguoiDung | null> {
    const chuanHoaEmail = email.trim().toLowerCase();
    if (!chuanHoaEmail) return null;

    const { data, error } = await supabase
      .from('nguoi_dung')
      .select(NGUOI_DUNG_COLUMNS)
      .ilike('email', chuanHoaEmail)
      .maybeSingle();

    if (error || !data) {
      return null;
    }

    return mapRowToNguoiDung(data as NguoiDungRow);
  }

  static async timTheoMa(maNguoiDung: string): Promise<NguoiDung | null> {
    if (!maNguoiDung) return null;

    const { data, error } = await supabase
      .from('nguoi_dung')
      .select(NGUOI_DUNG_COLUMNS)
      .eq('ma_nguoi_dung', maNguoiDung)
      .maybeSingle();

    if (error || !data) {
      return null;
    }

    return mapRowToNguoiDung(data as NguoiDungRow);
  }

  static async them(nd: NguoiDung): Promise<boolean> {
    const emailChuan = nd.email.trim().toLowerCase();
    const hoTenChuan = nd.hoTen.trim();
    if (!emailChuan || !hoTenChuan) return false;

    const daTonTai = await this.timTheoEmail(emailChuan);
    if (daTonTai) {
      return false;
    }

    const maND = nd.maNguoiDung || `ND_${Date.now()}`;
    const nguong =
      typeof nd.nguongCanhBao === 'number' &&
        nd.nguongCanhBao >= 1 &&
        nd.nguongCanhBao <= 100
        ? Math.round(nd.nguongCanhBao)
        : 80;

    const { error } = await supabase.from('nguoi_dung').insert({
      ma_nguoi_dung: maND,
      ho_ten: hoTenChuan,
      email: emailChuan,
      vai_tro: nd.vaiTro ?? 'USER',
      trang_thai: nd.trangThai ?? true,
      nguong_canh_bao: nguong,
      nhan_email_canh_bao: nd.nhanEmailCanhBao ?? true,
    });

    if (error) {
      console.error('Lỗi thêm người dùng vào Supabase:', error.message);
      return false;
    }

    return true;
  }

  static async capNhatCauHinh(
    maND: string,
    nguong: number,
    nhanEmail: boolean
  ): Promise<boolean> {
    if (!maND || nguong < 1 || nguong > 100) {
      return false;
    }

    const { error } = await supabase
      .from('nguoi_dung')
      .update({
        nguong_canh_bao: Math.round(nguong),
        nhan_email_canh_bao: Boolean(nhanEmail),
      })
      .eq('ma_nguoi_dung', maND);

    if (error) {
      console.error('Lỗi cập nhật cấu hình cảnh báo:', error.message);
      return false;
    }

    return true;
  }

  static async capNhatTrangThai(
    maND: string,
    trangThai: boolean
  ): Promise<boolean> {
    if (!maND) return false;

    const { error } = await supabase
      .from('nguoi_dung')
      .update({ trang_thai: Boolean(trangThai) })
      .eq('ma_nguoi_dung', maND);

    if (error) {
      console.error('Lỗi cập nhật trạng thái tài khoản:', error.message);
      return false;
    }

    return true;
  }

  static async layDanhSachNguoiDung(): Promise<Omit<NguoiDung, 'matKhau'>[]> {
    const { data, error } = await supabase
      .from('nguoi_dung')
      .select(NGUOI_DUNG_COLUMNS)
      .order('ma_nguoi_dung', { ascending: true });

    if (error || !data) {
      console.error('Lỗi tải danh sách người dùng:', error?.message);
      return [];
    }

    return data.map((row) => {
      const nd = mapRowToNguoiDung(row as NguoiDungRow);
      return {
        maNguoiDung: nd.maNguoiDung,
        hoTen: nd.hoTen,
        email: nd.email,
        vaiTro: nd.vaiTro,
        trangThai: nd.trangThai,
        nguongCanhBao: nd.nguongCanhBao,
        nhanEmailCanhBao: nd.nhanEmailCanhBao,
        ngayTao: nd.ngayTao,
      };
    });
  }
}