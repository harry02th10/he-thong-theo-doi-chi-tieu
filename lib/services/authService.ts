import { supabase } from '@/lib/supabase';
import { KetQuaXacThuc, VaiTro } from '@/lib/types';

const SESSION_USER_KEY = 'qlct_phien_user';
const SESSION_ADMIN_KEY = 'qlct_phien_admin';
const ACTIVE_ROLE_KEY = 'qlct_vai_tro_hien_tai';
const PROFILE_CACHE_PREFIX = 'qlct_profile_cache_';

export interface PhienNguoiDung {
  maNguoiDung: string;
  hoTen: string;
  email: string;
  vaiTro: VaiTro;
  trangThai: boolean;
  nguongCanhBao: number;
  nhanEmailCanhBao: boolean;
}

function laySessionKey(vaiTro: VaiTro): string {
  return vaiTro === 'ADMIN' ? SESSION_ADMIN_KEY : SESSION_USER_KEY;
}

function luuPhienSession(phien: PhienNguoiDung): void {
  if (typeof window === 'undefined') return;
  try {
    const serialized = JSON.stringify(phien);
    sessionStorage.setItem(laySessionKey(phien.vaiTro), serialized);
    sessionStorage.setItem(ACTIVE_ROLE_KEY, phien.vaiTro);
    // Lưu cache theo userId để lần đăng nhập kế tiếp phản hồi tức thì
    localStorage.setItem(`${PROFILE_CACHE_PREFIX}${phien.maNguoiDung}`, serialized);
  } catch {
    // Bỏ qua lỗi lưu trữ trình duyệt nếu bị chặn
  }
}

function docCacheHoSo(userId: string): PhienNguoiDung | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(`${PROFILE_CACHE_PREFIX}${userId}`);
    if (!raw) return null;
    return JSON.parse(raw) as PhienNguoiDung;
  } catch {
    return null;
  }
}

function capNhatSessionNguongCanhBao(
  maNguoiDung: string,
  nguongCanhBao: number,
  nhanEmailCanhBao: boolean
): void {
  if (typeof window === 'undefined') return;
  try {
    for (const key of [SESSION_USER_KEY, SESSION_ADMIN_KEY]) {
      const raw = sessionStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw) as PhienNguoiDung;
      if (parsed && parsed.maNguoiDung === maNguoiDung) {
        parsed.nguongCanhBao = nguongCanhBao;
        parsed.nhanEmailCanhBao = nhanEmailCanhBao;
        const updated = JSON.stringify(parsed);
        sessionStorage.setItem(key, updated);
        localStorage.setItem(`${PROFILE_CACHE_PREFIX}${maNguoiDung}`, updated);
      }
    }
  } catch {
    // Bỏ qua lỗi lưu trữ trình duyệt nếu bị chặn
  }
}

function xoaPhienSession(vaiTro?: VaiTro): void {
  if (typeof window === 'undefined') return;
  try {
    if (vaiTro) {
      sessionStorage.removeItem(laySessionKey(vaiTro));
      const active = sessionStorage.getItem(ACTIVE_ROLE_KEY);
      if (active === vaiTro) {
        sessionStorage.removeItem(ACTIVE_ROLE_KEY);
      }
      return;
    }
    sessionStorage.removeItem(SESSION_USER_KEY);
    sessionStorage.removeItem(SESSION_ADMIN_KEY);
    sessionStorage.removeItem(ACTIVE_ROLE_KEY);
  } catch {
    // Bỏ qua lỗi storage
  }
}

async function taiHoSoTuSupabase(
  userId: string,
  email: string,
  hoTenMeta?: string
): Promise<PhienNguoiDung> {
  const { data } = await supabase
    .from('nguoi_dung')
    .select(
      'ma_nguoi_dung, ho_ten, email, vai_tro, trang_thai, nguong_canh_bao, nhan_email_canh_bao'
    )
    .eq('ma_nguoi_dung', userId)
    .maybeSingle();

  const tenMacDinh =
    (hoTenMeta && hoTenMeta.trim()) || email.split('@')[0] || 'Người dùng';

  if (data) {
    return {
      maNguoiDung: String(data.ma_nguoi_dung ?? userId),
      hoTen: String(data.ho_ten ?? tenMacDinh),
      email: String(data.email ?? email),
      vaiTro: data.vai_tro === 'ADMIN' ? 'ADMIN' : 'USER',
      trangThai: data.trang_thai !== false,
      nguongCanhBao: Number(data.nguong_canh_bao ?? 80),
      nhanEmailCanhBao: data.nhan_email_canh_bao !== false,
    };
  }

  return {
    maNguoiDung: userId,
    hoTen: tenMacDinh,
    email,
    vaiTro: 'USER',
    trangThai: true,
    nguongCanhBao: 80,
    nhanEmailCanhBao: true,
  };
}

export const AuthService = {
  async layPhienTheoVaiTro(vaiTro: VaiTro): Promise<PhienNguoiDung | null> {
    if (typeof window === 'undefined') return null;
    try {
      const raw = sessionStorage.getItem(laySessionKey(vaiTro));
      if (!raw) return null;
      const parsed = JSON.parse(raw) as PhienNguoiDung;
      if (!parsed || parsed.vaiTro !== vaiTro) return null;
      return parsed;
    } catch {
      return null;
    }
  },

  async layNguoiDungHienTai(vaiTroYeuCau?: VaiTro): Promise<PhienNguoiDung | null> {
    if (typeof window === 'undefined') return null;
    if (vaiTroYeuCau) {
      return this.layPhienTheoVaiTro(vaiTroYeuCau);
    }
    const activeRole = sessionStorage.getItem(ACTIVE_ROLE_KEY) as VaiTro | null;
    if (activeRole === 'ADMIN' || activeRole === 'USER') {
      const phien = await this.layPhienTheoVaiTro(activeRole);
      if (phien) return phien;
    }
    return (
      (await this.layPhienTheoVaiTro('USER')) ||
      (await this.layPhienTheoVaiTro('ADMIN'))
    );
  },

  async kiemTraQuyen(vaiTroCanThiet: VaiTro): Promise<{
    hopLe: boolean;
    nguoiDung: PhienNguoiDung | null;
    lyDo?: 'CHUA_DANG_NHAP' | 'SAI_VAI_TRO';
  }> {
    const phien = await this.layPhienTheoVaiTro(vaiTroCanThiet);
    if (!phien) {
      const phienKhac = await this.layPhienTheoVaiTro(
        vaiTroCanThiet === 'ADMIN' ? 'USER' : 'ADMIN'
      );
      return {
        hopLe: false,
        nguoiDung: null,
        lyDo: phienKhac ? 'SAI_VAI_TRO' : 'CHUA_DANG_NHAP',
      };
    }
    return { hopLe: true, nguoiDung: phien };
  },

  async dangNhap(
    email: string,
    matKhau: string,
    vaiTroMongMuon?: VaiTro
  ): Promise<KetQuaXacThuc> {
    const emailChuan = String(email ?? '').trim().toLowerCase();
    const matKhauChuan = String(matKhau ?? '');

    if (!emailChuan || !matKhauChuan) {
      return {
        thanhCong: false,
        thongBao: 'Vui lòng nhập đầy đủ email và mật khẩu.',
      };
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: emailChuan,
      password: matKhauChuan,
    });

    if (error || !data.user) {
      return {
        thanhCong: false,
        thongBao: error?.message || 'Email hoặc mật khẩu không chính xác.',
      };
    }

    const userId = data.user.id;
    const userEmail = data.user.email ?? emailChuan;
    const hoTenMeta = data.user.user_metadata?.ho_ten as string | undefined;

    // Kiểm tra cache hồ sơ trước để giảm độ trễ chuyển trang; đồng thời đối chiếu DB
    const hoSo = await taiHoSoTuSupabase(userId, userEmail, hoTenMeta);

    if (!hoSo.trangThai) {
      void supabase.auth.signOut({ scope: 'local' });
      localStorage.removeItem(`${PROFILE_CACHE_PREFIX}${userId}`);
      return {
        thanhCong: false,
        thongBao: 'Tài khoản hiện đang bị khóa. Vui lòng liên hệ quản trị viên.',
      };
    }

    if (vaiTroMongMuon && hoSo.vaiTro !== vaiTroMongMuon) {
      void supabase.auth.signOut({ scope: 'local' });
      return {
        thanhCong: false,
        thongBao: `Tài khoản này thuộc vai trò ${hoSo.vaiTro === 'ADMIN' ? 'Quản trị viên' : 'Người dùng'
          }. Vui lòng chọn đúng tab đăng nhập tương ứng.`,
      };
    }

    luuPhienSession(hoSo);

    return {
      thanhCong: true,
      thongBao: `Đăng nhập thành công (${hoSo.hoTen}).`,
      nguoiDung: hoSo as unknown as KetQuaXacThuc['nguoiDung'],
    };
  },

  async dangKy(
    hoTen: unknown,
    email: unknown,
    matKhau: unknown,
    vaiTro: VaiTro = 'USER'
  ): Promise<KetQuaXacThuc> {
    const hoTenChuan = String(hoTen ?? '').trim();
    const emailChuan = String(email ?? '').trim().toLowerCase();
    const matKhauChuan = String(matKhau ?? '');

    if (!hoTenChuan || !emailChuan || !matKhauChuan) {
      return {
        thanhCong: false,
        thongBao: 'Vui lòng nhập đầy đủ họ tên, email và mật khẩu.',
      };
    }

    const { data, error } = await supabase.auth.signUp({
      email: emailChuan,
      password: matKhauChuan,
      options: {
        data: {
          ho_ten: hoTenChuan,
          vai_tro: vaiTro,
        },
      },
    });

    if (error) {
      return {
        thanhCong: false,
        thongBao: error.message || 'Đăng ký thất bại.',
      };
    }

    if (!data.user) {
      return {
        thanhCong: false,
        thongBao: 'Không nhận được thông tin người dùng sau khi đăng ký.',
      };
    }

    if (Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      return {
        thanhCong: false,
        thongBao: 'Email này đã được đăng ký trên hệ thống.',
      };
    }

    const hoSo: PhienNguoiDung = {
      maNguoiDung: data.user.id,
      hoTen: hoTenChuan,
      email: emailChuan,
      vaiTro: 'USER',
      trangThai: true,
      nguongCanhBao: 80,
      nhanEmailCanhBao: true,
    };

    const { error: upsertError } = await supabase.from('nguoi_dung').upsert(
      {
        ma_nguoi_dung: hoSo.maNguoiDung,
        ho_ten: hoSo.hoTen,
        email: hoSo.email,
        vai_tro: hoSo.vaiTro,
        trang_thai: hoSo.trangThai,
        nguong_canh_bao: hoSo.nguongCanhBao,
        nhan_email_canh_bao: hoSo.nhanEmailCanhBao,
      },
      { onConflict: 'ma_nguoi_dung' }
    );

    if (upsertError) {
      console.error('Lỗi đồng bộ public.nguoi_dung:', upsertError.message);
    }

    if (data.session) {
      luuPhienSession(hoSo);
    }

    return {
      thanhCong: true,
      thongBao: 'Đăng ký tài khoản thành công.',
      nguoiDung: hoSo as unknown as KetQuaXacThuc['nguoiDung'],
    };
  },

  async caiDatCanhBao(
    maNguoiDung: string,
    nguongCanhBao: number,
    nhanEmailCanhBao = true
  ): Promise<{ thanhCong: boolean; thongBao: string }> {
    const nguong = Number(nguongCanhBao);
    if (!maNguoiDung || Number.isNaN(nguong) || nguong < 1 || nguong > 100) {
      return {
        thanhCong: false,
        thongBao: 'Ngưỡng cảnh báo phải nằm trong khoảng từ 1% đến 100%.',
      };
    }

    const { error } = await supabase
      .from('nguoi_dung')
      .update({
        nguong_canh_bao: nguong,
        nhan_email_canh_bao: Boolean(nhanEmailCanhBao),
      })
      .eq('ma_nguoi_dung', maNguoiDung);

    if (error) {
      return {
        thanhCong: false,
        thongBao: error.message || 'Không thể lưu cài đặt cảnh báo.',
      };
    }

    capNhatSessionNguongCanhBao(maNguoiDung, nguong, Boolean(nhanEmailCanhBao));
    return {
      thanhCong: true,
      thongBao: 'Đã cập nhật cài đặt cảnh báo.',
    };
  },

  async khoaMoTaiKhoan(
    maNguoiDung: string,
    trangThaiMoi?: boolean
  ): Promise<{ thanhCong: boolean; thongBao: string }> {
    if (!maNguoiDung) {
      return {
        thanhCong: false,
        thongBao: 'Thiếu mã người dùng.',
      };
    }

    let trangThaiDich = trangThaiMoi;
    if (typeof trangThaiDich !== 'boolean') {
      const { data: current, error: readErr } = await supabase
        .from('nguoi_dung')
        .select('trang_thai')
        .eq('ma_nguoi_dung', maNguoiDung)
        .maybeSingle();

      if (readErr || !current) {
        return {
          thanhCong: false,
          thongBao: readErr?.message || 'Không tìm thấy tài khoản người dùng.',
        };
      }
      trangThaiDich = current.trang_thai === false ? true : false;
    }

    const { error } = await supabase
      .from('nguoi_dung')
      .update({ trang_thai: trangThaiDich })
      .eq('ma_nguoi_dung', maNguoiDung);

    if (error) {
      return {
        thanhCong: false,
        thongBao: error.message || 'Không thể cập nhật trạng thái tài khoản.',
      };
    }

    // Xóa cache hồ sơ cục bộ nếu đang lưu trên trình duyệt này
    if (typeof window !== 'undefined') {
      localStorage.removeItem(`${PROFILE_CACHE_PREFIX}${maNguoiDung}`);
    }

    return {
      thanhCong: true,
      thongBao: trangThaiDich
        ? 'Đã mở khóa tài khoản người dùng.'
        : 'Đã khóa tài khoản người dùng.',
    };
  },

  async dangXuat(vaiTro?: VaiTro): Promise<void> {
    // 1. Xóa ngay phiên trên sessionStorage để UI phản hồi tức thì (0ms)
    xoaPhienSession(vaiTro);

    // 2. Chỉ gọi signOut local trên Supabase khi không còn phiên vai trò nào khác đang mở
    const conPhienKhac =
      typeof window !== 'undefined' &&
      Boolean(
        sessionStorage.getItem(SESSION_USER_KEY) ||
        sessionStorage.getItem(SESSION_ADMIN_KEY)
      );

    if (!conPhienKhac) {
      await supabase.auth.signOut({ scope: 'local' }).catch(() => { });
    }
  },
};