import { SqlExecutor } from './pool';

/**
 * Mẫu truy vấn Prepared Statement cho các lớp *DB (Bảng 2.3 - Mục 2.3.4):
 * - NguoiDungDB: tìm theo email, cập nhật ngưỡng & nhận email cảnh báo, khóa/mở tài khoản
 * - DanhMucDB: truy vấn danh mục dùng chung + cá nhân, kiểm tra trùng tên, kiểm tra đang dùng
 * - GiaoDichDB: thêm giao dịch cha + bảng con (1-1), lọc giao dịch, sửa/xóa
 * - KeHoachChiTieuDB: lưu kế hoạch tháng, sao chép tháng trước, cập nhật số tiền đã chi
 * - CanhBaoDB: lưu cảnh báo (1-0..1 với GIAO_DICH_CHI), lấy danh sách, đánh dấu đã xem
 * - BaoCaoThongKeDB: tổng hợp thu/chi/chênh lệch theo kỳ, lưu lịch sử báo cáo
 */

export async function timNguoiDungTheoEmail(db: SqlExecutor, email: string) {
  const sql = `
    SELECT maNguoiDung, hoTen, email, matKhau, vaiTro, trangThai, nguongCanhBao, nhanEmailCanhBao
    FROM NGUOI_DUNG
    WHERE email = ?
    LIMIT 1
  `;
  const rows = await db.query(sql, [email.trim().toLowerCase()]);
  return rows[0] ?? null;
}

export async function capNhatKhoaMoTaiKhoan(
  db: SqlExecutor,
  maNguoiDung: string,
  trangThai: boolean
) {
  const sql = `
    UPDATE NGUOI_DUNG
    SET trangThai = ?
    WHERE maNguoiDung = ?
  `;
  await db.query(sql, [trangThai, maNguoiDung]);
}

export async function layDanhSachDanhMucCuaNguoiDung(
  db: SqlExecutor,
  maNguoiDung: string
) {
  const sql = `
    SELECT maDanhMuc, maNguoiDung, tenDanhMuc, loaiDanhMuc, laMacDinh, moTa
    FROM DANH_MUC
    WHERE laMacDinh = TRUE OR maNguoiDung = ?
    ORDER BY laMacDinh DESC, tenDanhMuc ASC
  `;
  return db.query(sql, [maNguoiDung]);
}

export async function kiemTraDanhMucDaPhatSinhGD(
  db: SqlExecutor,
  maDanhMuc: string
): Promise<boolean> {
  const sql = `
    SELECT COUNT(*) AS soLuong
    FROM GIAO_DICH
    WHERE maDanhMuc = ?
  `;
  const rows = await db.query<{ soLuong: number | string }>(sql, [maDanhMuc]);
  return Number(rows[0]?.soLuong ?? 0) > 0;
}

export async function themGiaoDichChi(
  db: SqlExecutor,
  input: {
    maGiaoDich: string;
    maNguoiDung: string;
    maDanhMuc: string;
    soTien: number;
    ngayGiaoDich: string;
    ghiChu: string | null;
    phuongThucThanhToan: string;
  }
) {
  const sqlCha = `
    INSERT INTO GIAO_DICH (maGiaoDich, maNguoiDung, maDanhMuc, loaiGiaoDich, soTien, ngayGiaoDich, ghiChu)
    VALUES (?, ?, ?, 'CHI', ?, ?, ?)
  `;
  await db.query(sqlCha, [
    input.maGiaoDich,
    input.maNguoiDung,
    input.maDanhMuc,
    input.soTien,
    input.ngayGiaoDich,
    input.ghiChu,
  ]);

  const sqlCon = `
    INSERT INTO GIAO_DICH_CHI (maGiaoDich, phuongThucThanhToan)
    VALUES (?, ?)
  `;
  await db.query(sqlCon, [input.maGiaoDich, input.phuongThucThanhToan]);
}

export async function locGiaoDichTheoDieuKien(
  db: SqlExecutor,
  params: {
    maNguoiDung: string;
    tuNgay?: string;
    denNgay?: string;
    loaiGiaoDich?: 'THU' | 'CHI';
    maDanhMuc?: string;
  }
) {
  const conditions: string[] = ['gd.maNguoiDung = ?'];
  const values: Array<string | number | boolean | null> = [params.maNguoiDung];

  if (params.tuNgay) {
    conditions.push('gd.ngayGiaoDich >= ?');
    values.push(params.tuNgay);
  }
  if (params.denNgay) {
    conditions.push('gd.ngayGiaoDich <= ?');
    values.push(params.denNgay);
  }
  if (params.loaiGiaoDich) {
    conditions.push('gd.loaiGiaoDich = ?');
    values.push(params.loaiGiaoDich);
  }
  if (params.maDanhMuc) {
    conditions.push('gd.maDanhMuc = ?');
    values.push(params.maDanhMuc);
  }

  const sql = `
    SELECT
      gd.maGiaoDich, gd.maNguoiDung, gd.maDanhMuc, dm.tenDanhMuc,
      gd.loaiGiaoDich, gd.soTien, gd.ngayGiaoDich, gd.ghiChu,
      gdt.nguonThu, gdc.phuongThucThanhToan
    FROM GIAO_DICH gd
    JOIN DANH_MUC dm ON gd.maDanhMuc = dm.maDanhMuc
    LEFT JOIN GIAO_DICH_THU gdt ON gd.maGiaoDich = gdt.maGiaoDich
    LEFT JOIN GIAO_DICH_CHI gdc ON gd.maGiaoDich = gdc.maGiaoDich
    WHERE ${conditions.join(' AND ')}
    ORDER BY gd.ngayGiaoDich DESC, gd.ngayTao DESC
  `;
  return db.query(sql, values);
}

export async function tongHopThuChiTheoKy(
  db: SqlExecutor,
  maNguoiDung: string,
  tuNgay: string,
  denNgay: string
) {
  const sql = `
    SELECT
      COALESCE(SUM(CASE WHEN loaiGiaoDich = 'THU' THEN soTien ELSE 0 END), 0) AS tongThu,
      COALESCE(SUM(CASE WHEN loaiGiaoDich = 'CHI' THEN soTien ELSE 0 END), 0) AS tongChi
    FROM GIAO_DICH
    WHERE maNguoiDung = ?
      AND ngayGiaoDich >= ?
      AND ngayGiaoDich <= ?
  `;
  const rows = await db.query<{ tongThu: number | string; tongChi: number | string }>(
    sql,
    [maNguoiDung, tuNgay, denNgay]
  );
  const tongThu = Number(rows[0]?.tongThu ?? 0);
  const tongChi = Number(rows[0]?.tongChi ?? 0);
  return {
    tongThu,
    tongChi,
    chenhLech: tongThu - tongChi,
  };
}
