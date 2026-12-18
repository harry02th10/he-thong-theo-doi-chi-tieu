-- ============================================================================
-- HỆ THỐNG THEO DÕI CHI TIÊU CÁ NHÂN (NHÓM 3 - KTPM K24A)
-- Thiết kế dữ liệu chuẩn 3NF (Mục 2.4): 9 bảng quan hệ + ràng buộc + dữ liệu mẫu
-- Tương thích chuẩn SQL (MySQL 8+ / PostgreSQL / SQL Server chỉnh sửa nhẹ kiểu dữ liệu)
-- ============================================================================

-- 1. Bảng NGUOI_DUNG
CREATE TABLE NGUOI_DUNG (
    maNguoiDung       VARCHAR(20)  NOT NULL,
    hoTen             VARCHAR(100) NOT NULL,
    email             VARCHAR(150) NOT NULL,
    matKhau           VARCHAR(255) NOT NULL,
    vaiTro            VARCHAR(20)  NOT NULL DEFAULT 'USER',
    trangThai         BOOLEAN      NOT NULL DEFAULT TRUE,
    nguongCanhBao     INT          NOT NULL DEFAULT 80,
    nhanEmailCanhBao  BOOLEAN      NOT NULL DEFAULT TRUE,
    CONSTRAINT PK_NGUOI_DUNG PRIMARY KEY (maNguoiDung),
    CONSTRAINT UQ_NGUOI_DUNG_EMAIL UNIQUE (email),
    CONSTRAINT CHK_NGUOI_DUNG_VAITRO CHECK (vaiTro IN ('USER', 'ADMIN')),
    CONSTRAINT CHK_NGUOI_DUNG_NGUONG CHECK (nguongCanhBao BETWEEN 1 AND 100)
);

-- 2. Bảng DANH_MUC
CREATE TABLE DANH_MUC (
    maDanhMuc     VARCHAR(20)  NOT NULL,
    maNguoiDung   VARCHAR(20)  NULL,
    tenDanhMuc    VARCHAR(100) NOT NULL,
    loaiDanhMuc   VARCHAR(10)  NOT NULL,
    laMacDinh     BOOLEAN      NOT NULL DEFAULT FALSE,
    moTa          VARCHAR(255) NULL,
    CONSTRAINT PK_DANH_MUC PRIMARY KEY (maDanhMuc),
    CONSTRAINT FK_DANH_MUC_NGUOI_DUNG FOREIGN KEY (maNguoiDung)
        REFERENCES NGUOI_DUNG(maNguoiDung)
        ON DELETE SET NULL
        ON UPDATE CASCADE,
    CONSTRAINT CHK_DANH_MUC_LOAI CHECK (loaiDanhMuc IN ('THU', 'CHI'))
);

-- 3. Bảng GIAO_DICH
CREATE TABLE GIAO_DICH (
    maGiaoDich    VARCHAR(20)  NOT NULL,
    maNguoiDung   VARCHAR(20)  NOT NULL,
    maDanhMuc     VARCHAR(20)  NOT NULL,
    loaiGiaoDich  VARCHAR(10)  NOT NULL,
    soTien        BIGINT       NOT NULL,
    ngayGiaoDich  DATE         NOT NULL,
    ghiChu        VARCHAR(255) NULL,
    ngayTao       TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT PK_GIAO_DICH PRIMARY KEY (maGiaoDich),
    CONSTRAINT FK_GIAO_DICH_NGUOI_DUNG FOREIGN KEY (maNguoiDung)
        REFERENCES NGUOI_DUNG(maNguoiDung)
        ON DELETE CASCADE
        ON UPDATE CASCADE,
    CONSTRAINT FK_GIAO_DICH_DANH_MUC FOREIGN KEY (maDanhMuc)
        REFERENCES DANH_MUC(maDanhMuc)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,
    CONSTRAINT CHK_GIAO_DICH_LOAI CHECK (loaiGiaoDich IN ('THU', 'CHI')),
    CONSTRAINT CHK_GIAO_DICH_SOTIEN CHECK (soTien > 0)
);

-- 4. Bảng GIAO_DICH_THU (quan hệ 1-1 kế thừa từ GIAO_DICH)
CREATE TABLE GIAO_DICH_THU (
    maGiaoDich  VARCHAR(20)  NOT NULL,
    nguonThu    VARCHAR(100) NOT NULL,
    CONSTRAINT PK_GIAO_DICH_THU PRIMARY KEY (maGiaoDich),
    CONSTRAINT FK_GIAO_DICH_THU_GD FOREIGN KEY (maGiaoDich)
        REFERENCES GIAO_DICH(maGiaoDich)
        ON DELETE CASCADE
        ON UPDATE CASCADE
);

-- 5. Bảng GIAO_DICH_CHI (quan hệ 1-1 kế thừa từ GIAO_DICH)
CREATE TABLE GIAO_DICH_CHI (
    maGiaoDich          VARCHAR(20) NOT NULL,
    phuongThucThanhToan VARCHAR(50) NOT NULL,
    CONSTRAINT PK_GIAO_DICH_CHI PRIMARY KEY (maGiaoDich),
    CONSTRAINT FK_GIAO_DICH_CHI_GD FOREIGN KEY (maGiaoDich)
        REFERENCES GIAO_DICH(maGiaoDich)
        ON DELETE CASCADE
        ON UPDATE CASCADE
);

-- 6. Bảng KE_HOACH_CHI_TIEU
CREATE TABLE KE_HOACH_CHI_TIEU (
    maKeHoach      VARCHAR(20) NOT NULL,
    maNguoiDung    VARCHAR(20) NOT NULL,
    thang          INT         NOT NULL,
    nam            INT         NOT NULL,
    thuNhapDuKien  BIGINT      NOT NULL,
    tongHanMuc     BIGINT      NOT NULL,
    CONSTRAINT PK_KE_HOACH_CHI_TIEU PRIMARY KEY (maKeHoach),
    CONSTRAINT FK_KE_HOACH_NGUOI_DUNG FOREIGN KEY (maNguoiDung)
        REFERENCES NGUOI_DUNG(maNguoiDung)
        ON DELETE CASCADE
        ON UPDATE CASCADE,
    CONSTRAINT UQ_KE_HOACH_ND_THANG_NAM UNIQUE (maNguoiDung, thang, nam),
    CONSTRAINT CHK_KE_HOACH_THANG CHECK (thang BETWEEN 1 AND 12),
    CONSTRAINT CHK_KE_HOACH_NAM CHECK (nam >= 2000),
    CONSTRAINT CHK_KE_HOACH_THUNHAP CHECK (thuNhapDuKien >= 0),
    CONSTRAINT CHK_KE_HOACH_TONGHANMUC CHECK (tongHanMuc >= 0)
);

-- 7. Bảng HAN_MUC_DANH_MUC (thực thể kết hợp phân rã quan hệ N-N)
CREATE TABLE HAN_MUC_DANH_MUC (
    maHanMuc      VARCHAR(20) NOT NULL,
    maKeHoach     VARCHAR(20) NOT NULL,
    maDanhMuc     VARCHAR(20) NOT NULL,
    soTienHanMuc  BIGINT      NOT NULL,
    soTienDaChi   BIGINT      NOT NULL DEFAULT 0,
    CONSTRAINT PK_HAN_MUC_DANH_MUC PRIMARY KEY (maHanMuc),
    CONSTRAINT FK_HAN_MUC_KE_HOACH FOREIGN KEY (maKeHoach)
        REFERENCES KE_HOACH_CHI_TIEU(maKeHoach)
        ON DELETE CASCADE
        ON UPDATE CASCADE,
    CONSTRAINT FK_HAN_MUC_DANH_MUC FOREIGN KEY (maDanhMuc)
        REFERENCES DANH_MUC(maDanhMuc)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,
    CONSTRAINT UQ_HAN_MUC_KH_DM UNIQUE (maKeHoach, maDanhMuc),
    CONSTRAINT CHK_HAN_MUC_SOTIEN CHECK (soTienHanMuc > 0),
    CONSTRAINT CHK_HAN_MUC_DACHI CHECK (soTienDaChi >= 0)
);

-- 8. Bảng CANH_BAO (quan hệ 1-0..1 với GIAO_DICH_CHI)
CREATE TABLE CANH_BAO (
    maCanhBao      VARCHAR(20)  NOT NULL,
    maNguoiDung    VARCHAR(20)  NOT NULL,
    maGiaoDichChi  VARCHAR(20)  NOT NULL,
    noiDung        VARCHAR(255) NOT NULL,
    mucDo          VARCHAR(20)  NOT NULL,
    thoiGianGui    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    daXem          BOOLEAN      NOT NULL DEFAULT FALSE,
    CONSTRAINT PK_CANH_BAO PRIMARY KEY (maCanhBao),
    CONSTRAINT FK_CANH_BAO_NGUOI_DUNG FOREIGN KEY (maNguoiDung)
        REFERENCES NGUOI_DUNG(maNguoiDung)
        ON DELETE CASCADE
        ON UPDATE CASCADE,
    CONSTRAINT FK_CANH_BAO_GD_CHI FOREIGN KEY (maGiaoDichChi)
        REFERENCES GIAO_DICH_CHI(maGiaoDich)
        ON DELETE CASCADE
        ON UPDATE CASCADE,
    CONSTRAINT UQ_CANH_BAO_GD_CHI UNIQUE (maGiaoDichChi),
    CONSTRAINT CHK_CANH_BAO_MUCDO CHECK (mucDo IN ('CANH_BAO', 'VUOT_HAN_MUC'))
);

-- 9. Bảng BAO_CAO_THONG_KE
CREATE TABLE BAO_CAO_THONG_KE (
    maBaoCao     VARCHAR(20) NOT NULL,
    maNguoiDung   VARCHAR(20) NOT NULL,
    tuNgay       DATE        NOT NULL,
    denNgay      DATE        NOT NULL,
    tongThu      BIGINT      NOT NULL,
    tongChi      BIGINT      NOT NULL,
    chenhLech    BIGINT      NOT NULL,
    dinhDang     VARCHAR(10) NOT NULL,
    CONSTRAINT PK_BAO_CAO_THONG_KE PRIMARY KEY (maBaoCao),
    CONSTRAINT FK_BAO_CAO_NGUOI_DUNG FOREIGN KEY (maNguoiDung)
        REFERENCES NGUOI_DUNG(maNguoiDung)
        ON DELETE CASCADE
        ON UPDATE CASCADE,
    CONSTRAINT CHK_BAO_CAO_NGAY CHECK (denNgay >= tuNgay),
    CONSTRAINT CHK_BAO_CAO_TONGTHU CHECK (tongThu >= 0),
    CONSTRAINT CHK_BAO_CAO_TONGCHI CHECK (tongChi >= 0),
    CONSTRAINT CHK_BAO_CAO_DINHDANG CHECK (dinhDang IN ('PDF', 'EXCEL'))
);

-- Chỉ mục hỗ trợ truy vấn thống kê, lọc giao dịch và cảnh báo nhanh (NFR-01, NFR-02)
CREATE INDEX IDX_GIAO_DICH_ND_NGAY ON GIAO_DICH (maNguoiDung, ngayGiaoDich);
CREATE INDEX IDX_GIAO_DICH_ND_DM ON GIAO_DICH (maNguoiDung, maDanhMuc);
CREATE INDEX IDX_CANH_BAO_ND_DAXEM ON CANH_BAO (maNguoiDung, daXem);

-- ============================================================================
-- DỮ LIỆU MẪU (SEED DATA)
-- ============================================================================

-- Tài khoản mẫu (mật khẩu minh họa đã băm)
INSERT INTO NGUOI_DUNG (maNguoiDung, hoTen, email, matKhau, vaiTro, trangThai, nguongCanhBao, nhanEmailCanhBao) VALUES
('ND001', 'Quản Trị Viên Hệ Thống', 'admin@quanlychitieu.vn', '$2b$10$AdminHashedPasswordExample01', 'ADMIN', TRUE, 80, FALSE),
('ND002', 'Nguyễn Minh Lan', 'lan.sv@quanlychitieu.vn', '$2b$10$UserLanHashedPasswordExample02', 'USER', TRUE, 80, TRUE),
('ND003', 'Trần Quốc Hưng', 'hung.nv@quanlychitieu.vn', '$2b$10$UserHungHashedPasswordExample03', 'USER', TRUE, 75, TRUE);

-- Danh mục mặc định (laMacDinh = TRUE, maNguoiDung = NULL) và danh mục cá nhân
INSERT INTO DANH_MUC (maDanhMuc, maNguoiDung, tenDanhMuc, loaiDanhMuc, laMacDinh, moTa) VALUES
('DM01', NULL, 'Ăn uống', 'CHI', TRUE, 'Tiền ăn sáng, trưa, tối, cà phê, đồ uống'),
('DM02', NULL, 'Di chuyển', 'CHI', TRUE, 'Xăng xe, xe buýt, gửi xe, gọi xe công nghệ'),
('DM03', NULL, 'Học tập', 'CHI', TRUE, 'Học phí, sách vở, tài liệu, khóa học'),
('DM04', NULL, 'Giải trí', 'CHI', TRUE, 'Xem phim, vui chơi, mua sắm giải trí'),
('DM05', NULL, 'Sinh hoạt & Hóa đơn', 'CHI', TRUE, 'Tiền phòng, điện, nước, internet'),
('DM06', NULL, 'Lương & Thu nhập', 'THU', TRUE, 'Tiền lương, làm thêm, thưởng'),
('DM07', NULL, 'Gia đình gửi', 'THU', TRUE, 'Tiền trợ cấp, sinh hoạt phí từ gia đình'),
('DM08', 'ND002', 'Nấu ăn tại nhà', 'CHI', FALSE, 'Đi chợ mua thực phẩm tự nấu cho ND002');

-- Kế hoạch chi tiêu tháng 12/2026 cho ND002 (thu nhập dự kiến 4.000.000 đ)
INSERT INTO KE_HOACH_CHI_TIEU (maKeHoach, maNguoiDung, thang, nam, thuNhapDuKien, tongHanMuc) VALUES
('KH202612_ND002', 'ND002', 12, 2026, 4000000, 3400000);

-- Hạn mức từng danh mục chi trong kế hoạch tháng 12/2026
INSERT INTO HAN_MUC_DANH_MUC (maHanMuc, maKeHoach, maDanhMuc, soTienHanMuc, soTienDaChi) VALUES
('HM01', 'KH202612_ND002', 'DM01', 1800000, 1480000),
('HM02', 'KH202612_ND002', 'DM02', 500000,  220000),
('HM03', 'KH202612_ND002', 'DM03', 700000,  350000),
('HM04', 'KH202612_ND002', 'DM04', 400000,  120000);

-- Giao dịch mẫu (bảng cha GIAO_DICH + bảng con GIAO_DICH_THU / GIAO_DICH_CHI)
INSERT INTO GIAO_DICH (maGiaoDich, maNguoiDung, maDanhMuc, loaiGiaoDich, soTien, ngayGiaoDich, ghiChu) VALUES
('GD001', 'ND002', 'DM07', 'THU', 4000000, '2026-12-01', 'Tiền sinh hoạt phí tháng 12'),
('GD002', 'ND002', 'DM01', 'CHI', 900000,  '2026-12-03', 'Ăn trưa và ăn tối tuần 1'),
('GD003', 'ND002', 'DM02', 'CHI', 220000,  '2026-12-04', 'Đổ xăng và gửi xe'),
('GD004', 'ND002', 'DM03', 'CHI', 350000,  '2026-12-05', 'Mua giáo trình và in tài liệu'),
('GD005', 'ND002', 'DM01', 'CHI', 580000,  '2026-12-08', 'Ăn uống cùng bạn bè (chạm ngưỡng 82.2% hạn mức 1.800.000đ)'),
('GD006', 'ND002', 'DM04', 'CHI', 120000,  '2026-12-10', 'Xem phim cuối tuần');

INSERT INTO GIAO_DICH_THU (maGiaoDich, nguonThu) VALUES
('GD001', 'Gia đình gửi');

INSERT INTO GIAO_DICH_CHI (maGiaoDich, phuongThucThanhToan) VALUES
('GD002', 'Tiền mặt'),
('GD003', 'Ví điện tử'),
('GD004', 'Chuyển khoản'),
('GD005', 'Chuyển khoản'),
('GD006', 'Ví điện tử');

-- Cảnh báo mẫu phát sinh từ GD005 khi danh mục Ăn uống (DM01) đạt 1.480.000 / 1.800.000 (82.2% >= 80%)
INSERT INTO CANH_BAO (maCanhBao, maNguoiDung, maGiaoDichChi, noiDung, mucDo, daXem) VALUES
('CB001', 'ND002', 'GD005', 'Danh mục Ăn uống đã chi 1.480.000 đ / 1.800.000 đ (82.2% hạn mức) — Sắp vượt hạn mức.', 'CANH_BAO', FALSE);

-- Lịch sử xuất báo cáo mẫu
INSERT INTO BAO_CAO_THONG_KE (maBaoCao, maNguoiDung, tuNgay, denNgay, tongThu, tongChi, chenhLech, dinhDang) VALUES
('BC001', 'ND002', '2026-12-01', '2026-12-11', 4000000, 2170000, 1830000, 'PDF');
