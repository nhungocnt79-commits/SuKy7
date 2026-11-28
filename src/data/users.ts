import type {
  Account,
  CompanionMessage,
  NotificationItem,
  StudentPerformanceProfile,
  TopicProgressState,
} from '../types';

// Exact 101-row dataset from CSDL_NenTangHocTapThichUng_AppSheet_5ef5dc5b
const RAW_USERS_CSV = `MaND,TenDangNhap,HoTen,Email,VaiTro,TrangThai,NgayTao
ND01,gv_ngoc,Nguyễn Khánh Ngọc,ngoc.nk@hcmue.edu.vn,GiaoVien,HoatDong,2026-09-05
ND02,admin,Quản trị hệ thống,nhungocnt.79@gmail.com,Admin,HoatDong,2026-09-05
ND03,hs_huylhg,Lê Hoàng Gia Huy,huy.lhg@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND04,hs_hapn,Phạm Ngọc Hà,ha.pn@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND05,hs_tungvt,Võ Thanh Tùng,tung.vt@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND06,hs_linhdk,Đặng Khánh Linh,linh.dk@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND07,hs_anhbd,Bùi Đức Anh,anh.bd@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND08,hs_vyht,Hoàng Thảo Vy,vy.ht@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND09,hs_minhpn,Phan Nhật Minh,minh.pn@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND10,hs_chihm,Huỳnh Mai Chi,chi.hm@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND11,hs_hungnq,Ngô Quang Hưng,hung.nq@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND12,hs_thaodp,Đỗ Phương Thảo,thao.dp@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND13,hs_kietdt,Dương Tuấn Kiệt,kiet.dt@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND14,hs_duyenlm,Lý Mỹ Duyên,duyen.lm@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND15,hs_baocq,Cao Quốc Bảo,bao.cq@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND16,hs_thuma,Mai Anh Thư,thu.ma@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND17,hs_baotg,Trương Gia Bảo,bao.tg@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND18,hs_chautm,Tạ Minh Châu,chau.tm@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND19,hs_datvt,Vũ Thành Đạt,dat.vt@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND20,hs_nhihy,Hồ Yến Nhi,nhi.hy@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND21,hs_namdh,Đinh Hải Nam,nam.dh@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND22,hs_vynk,Nguyễn Khánh Vy,vy.nk@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND23,hs_minhtd,Trần Đức Minh,minh.td@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND24,hs_tranglt,Lê Thu Trang,trang.lt@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND25,hs_anph,Phạm Hoài An,an.ph@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND26,hs_khangvm,Võ Minh Khang,khang.vm@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND27,hs_landn,Đặng Ngọc Lan,lan.dn@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND28,hs_anhbt,Bùi Tuệ Anh,anh.bt@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND29,hs_vinhhq,Hoàng Quang Vinh,vinh.hq@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND30,hs_trampb,Phan Bảo Trâm,tram.pb@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND31,hs_phuchg,Huỳnh Gia Phúc,phuc.hg@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND32,hs_hant,Ngô Thanh Hà,ha.nt@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND33,hs_khoada,Đỗ Anh Khoa,khoa.da@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND34,hs_diepdn,Dương Ngọc Diệp,diep.dn@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND35,hs_longlt,Lý Thành Long,long.lt@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND36,hs_tucm,Cao Minh Tú,tu.cm@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND37,hs_khanhmq,Mai Quốc Khánh,khanh.mq@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND38,hs_uyentp,Trương Phương Uyên,uyen.tp@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND39,hs_sonth,Tạ Hoàng Sơn,son.th@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND40,hs_hoavk,Vũ Khánh Hòa,hoa.vk@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND41,hs_thinhhd,Hồ Đức Thịnh,thinh.hd@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND42,hs_anhdb,Đinh Bảo Anh,anh.db@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND43,hs_anhnt,Nguyễn Tuấn Anh,anh.nt@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND44,hs_anhtn,Trần Ngọc Ánh,anh.tn@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND45,hs_quanlm,Lê Minh Quân,quan.lm@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND46,hs_linhpt,Phạm Thùy Linh,linh.pt@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND47,hs_hanvg,Võ Gia Hân,han.vg@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND48,hs_vietdq,Đặng Quốc Việt,viet.dq@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND49,hs_maibn,Bùi Ngọc Mai,mai.bn@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND50,hs_duyhd,Hoàng Đức Duy,duy.hd@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND51,hs_binhpt,Phan Thanh Bình,binh.pt@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND52,hs_nguyenhk,Huỳnh Khôi Nguyên,nguyen.hk@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND53,hs_hieunm,Ngô Minh Hiếu,hieu.nm@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND54,hs_bichdn,Đỗ Ngọc Bích,bich.dn@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND55,hs_yendh,Dương Hải Yến,yen.dh@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND56,hs_tula,Lý Anh Tú,tu.la@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND57,hs_nguyenct,Cao Thảo Nguyên,nguyen.ct@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND58,hs_thanhmd,Mai Đức Thành,thanh.md@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND59,hs_ngoctm,Trương Minh Ngọc,ngoc.tm@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND60,hs_linhtg,Tạ Gia Linh,linh.tg@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND61,hs_phucvh,Vũ Hoàng Phúc,phuc.vh@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND62,hs_trucht,Hồ Thanh Trúc,truc.ht@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND63,hs_huydq,Đinh Quốc Huy,huy.dq@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND64,hs_nhinp,Nguyễn Phương Nhi,nhi.np@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND65,hs_khanhtg,Trần Gia Khánh,khanh.tg@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND66,hs_longlb,Lê Bảo Long,long.lb@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND67,hs_thupm,Phạm Minh Thư,thu.pm@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND68,hs_namvh,Võ Hoàng Nam,nam.vh@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND69,hs_phongdt,Đặng Tuấn Phong,phong.dt@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND70,hs_nganbk,Bùi Khánh Ngân,ngan.bk@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND71,hs_duchm,Hoàng Minh Đức,duc.hm@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND72,hs_quynhpn,Phan Ngọc Quỳnh,quynh.pn@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND73,hs_dungha,Huỳnh Anh Dũng,dung.ha@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND74,hs_mynt,Ngô Thảo My,my.nt@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND75,hs_huydg,Đỗ Gia Huy,huy.dg@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND76,hs_chaudm,Dương Minh Châu,chau.dm@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND77,hs_anlq,Lý Quốc An,an.lq@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND78,hs_hancn,Cao Ngọc Hân,han.cn@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND79,hs_kietmt,Mai Tuấn Kiệt,kiet.mt@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND80,hs_tamtt,Trương Thanh Tâm,tam.tt@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND81,hs_vytb,Tạ Bảo Vy,vy.tb@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND82,hs_khoivm,Vũ Minh Khôi,khoi.vm@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND83,hs_linhhp,Hồ Phương Linh,linh.hp@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND84,hs_trungdt,Đinh Thành Trung,trung.dt@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND85,hs_vynn,Nguyễn Nhật Vy,vy.nn@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND86,hs_anhth,Trần Hoàng Anh,anh.th@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND87,hs_linhlg,Lê Gia Linh,linh.lg@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND88,hs_tuanpq,Phạm Quốc Tuấn,tuan.pq@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND89,hs_tramvn,Võ Ngọc Trâm,tram.vn@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND90,hs_khoadm,Đặng Minh Khoa,khoa.dm@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND91,hs_dangbh,Bùi Hải Đăng,dang.bh@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND92,hs_diemhn,Hoàng Ngọc Diễm,diem.hn@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND93,hs_hoapd,Phan Đức Hòa,hoa.pd@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND94,hs_phuonght,Huỳnh Thanh Phương,phuong.ht@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND95,hs_baong,Ngô Gia Bảo,bao.ng@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND96,hs_tamdm,Đỗ Minh Tâm,tam.dm@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND97,hs_toandk,Dương Khánh Toàn,toan.dk@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND98,hs_huonglt,Lý Thu Hương,huong.lt@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND99,hs_ancg,Cao Gia An,an.cg@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND100,hs_sonmt,Mai Thanh Sơn,son.mt@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05
ND101,hs_chautb,Trương Bảo Châu,chau.tb@student.thcs.edu.vn,HocSinh,HoatDong,2026-09-05`;

function assignClassName(id: string, role: Account['role']): string | undefined {
  if (role === 'Admin') return undefined;
  if (role === 'GiaoVien') return '7A';
  const num = Number(id.replace(/\D/g, '')) || 3;
  if (num <= 35) return '7A'; // ND03..ND35 (33 học sinh)
  if (num <= 68) return '7B'; // ND36..ND68 (33 học sinh)
  return '7C'; // ND69..ND101 (33 học sinh)
}

export function parseUsersCsv(csvText: string): Account[] {
  const lines = csvText
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length <= 1) return [];

  return lines.slice(1).map((line, index) => {
    const parts = line.split(',').map((cell) => cell.trim());
    const id = parts[0] || `ND${String(index + 1).padStart(2, '0')}`;
    const username = parts[1] || `user_${index + 1}`;
    const fullName = parts[2] || username;
    const email = parts[3] || `${username}@student.thcs.edu.vn`;
    const rawRole = parts[4];
    const role: Account['role'] =
      rawRole === 'GiaoVien' || rawRole === 'Admin' || rawRole === 'HocSinh'
        ? rawRole
        : 'HocSinh';
    const status: Account['status'] = parts[5] === 'TamKhoa' ? 'TamKhoa' : 'HoatDong';
    const createdAt = parts[6] || '2026-09-05';
    return {
      id,
      username,
      fullName,
      email,
      role,
      className: assignClassName(id, role),
      status,
      createdAt,
    };
  });
}

export function serializeUsersCsv(accounts: Account[]): string {
  const header = 'MaND,TenDangNhap,HoTen,Email,VaiTro,TrangThai,NgayTao';
  const rows = accounts.map(
    (a) =>
      `${a.id},${a.username},${a.fullName.replace(/,/g, ' ')},${a.email},${a.role},${a.status},${a.createdAt}`
  );
  return [header, ...rows].join('\n');
}

export const INITIAL_ACCOUNTS: Account[] = parseUsersCsv(RAW_USERS_CSV);

const REVIEW_TOPICS = [
  'Xã hội phong kiến Tây Âu',
  'Hệ quả của các cuộc phát kiến',
  'Nguyên nhân các cuộc phát kiến địa lí',
  'Kinh tế lãnh địa phong kiến',
  'Văn hóa Phục hưng',
];

function buildProfileForStudent(acc: Account): StudentPerformanceProfile {
  if (acc.id === 'ND03') {
    return {
      studentId: 'ND03',
      className: '7A',
      overallMastery: 85,
      completedLessons: 1,
      totalLessons: 5,
      weeklyMinutes: 46,
      streakDays: 4,
      levelScores: { nhanBiet: 90, thongHieu: 82, vanDung: 74 },
      suggestedReviewTopic: 'Hệ quả của các cuộc phát kiến',
      topicMastery: { CD01: 85, CD02: 75, CD03: 0, CD04: 0, CD05: 0 },
      recentActivity: [
        {
          id: 'ACT-1',
          date: 'Hôm nay · 19:46',
          title: 'Luyện tập Bài 2: Các cuộc phát kiến địa lí',
          scoreLabel: '4/5 câu đúng',
          delta: '+15% thành thạo',
        },
        {
          id: 'ACT-2',
          date: 'Hôm qua · 20:15',
          title: 'Hoàn thành Bài 1: Xã hội phong kiến Tây Âu',
          scoreLabel: '5/5 câu đúng',
          delta: 'Đạt 85% Vững vàng',
        },
      ],
    };
  }
  if (acc.id === 'ND04') {
    return {
      studentId: 'ND04',
      className: '7A',
      overallMastery: 65,
      completedLessons: 1,
      totalLessons: 5,
      weeklyMinutes: 32,
      streakDays: 2,
      levelScores: { nhanBiet: 76, thongHieu: 64, vanDung: 52 },
      suggestedReviewTopic: 'Nguyên nhân các cuộc phát kiến địa lí',
      topicMastery: { CD01: 72, CD02: 58, CD03: 0, CD04: 0, CD05: 0 },
      recentActivity: [
        {
          id: 'ACT-4',
          date: 'Hôm nay · 18:10',
          title: 'Luyện tập Bài 2: Các cuộc phát kiến địa lí',
          scoreLabel: '3/5 câu đúng',
          delta: '+10% thành thạo',
        },
      ],
    };
  }
  if (acc.id === 'ND05') {
    return {
      studentId: 'ND05',
      className: '7A',
      overallMastery: 45,
      completedLessons: 0,
      totalLessons: 5,
      weeklyMinutes: 18,
      streakDays: 1,
      levelScores: { nhanBiet: 68, thongHieu: 48, vanDung: 30 },
      suggestedReviewTopic: 'Xã hội phong kiến Tây Âu',
      topicMastery: { CD01: 45, CD02: 40, CD03: 0, CD04: 0, CD05: 0 },
      recentActivity: [
        {
          id: 'ACT-6',
          date: 'Hôm qua · 21:05',
          title: 'Luyện tập Bài 1: Xã hội phong kiến Tây Âu',
          scoreLabel: '2/5 câu đúng',
          delta: 'Cần củng cố',
        },
      ],
    };
  }

  // Deterministic realistic distribution for ND06..ND101
  const n = Number(acc.id.replace(/\D/g, '')) || 6;
  const bucket = n % 10;
  let overallMastery: number;
  if (bucket === 0 || bucket === 5) {
    overallMastery = 40 + (n % 9); // < 50% cần hỗ trợ (~20% lớp)
  } else if (bucket === 1 || bucket === 4 || bucket === 7) {
    overallMastery = 80 + (n % 14); // Vững vàng (~30% lớp)
  } else {
    overallMastery = 56 + ((n * 7) % 23); // Đang tiến bộ (~50% lớp)
  }

  const cd01 = Math.min(96, Math.max(38, overallMastery + 4));
  const cd02 = overallMastery >= 50 ? Math.min(92, Math.max(42, overallMastery - 5)) : 0;
  const cd03 = overallMastery >= 84 ? 60 + (n % 22) : 0;
  const completedLessons = (cd01 >= 80 ? 1 : 0) + (cd02 >= 80 ? 1 : 0);

  return {
    studentId: acc.id,
    className: acc.className || '7A',
    overallMastery,
    completedLessons,
    totalLessons: 5,
    weeklyMinutes: 18 + ((n * 11) % 45),
    streakDays: 1 + (n % 6),
    levelScores: {
      nhanBiet: Math.min(98, overallMastery + 10),
      thongHieu: overallMastery,
      vanDung: Math.max(28, overallMastery - 11),
    },
    suggestedReviewTopic: REVIEW_TOPICS[n % REVIEW_TOPICS.length],
    topicMastery: {
      CD01: cd01,
      CD02: cd02,
      CD03: cd03,
      CD04: 0,
      CD05: 0,
    },
    recentActivity: [
      {
        id: `ACT-${acc.id}-1`,
        date: 'Hôm qua · 19:30',
        title:
          cd02 > 0
            ? 'Luyện tập Bài 2: Các cuộc phát kiến địa lí'
            : 'Luyện tập Bài 1: Xã hội phong kiến Tây Âu',
        scoreLabel: overallMastery >= 80 ? '4/5 câu đúng' : overallMastery >= 50 ? '3/5 câu đúng' : '2/5 câu đúng',
        delta: overallMastery < 50 ? 'Cần củng cố' : '+12% thành thạo',
      },
    ],
  };
}

export const STUDENT_PROFILES: Record<string, StudentPerformanceProfile> = INITIAL_ACCOUNTS.filter(
  (acc) => acc.role === 'HocSinh'
).reduce<Record<string, StudentPerformanceProfile>>((map, student) => {
  map[student.id] = buildProfileForStudent(student);
  return map;
}, {});

export function createInitialProgressForStudent(
  studentId: string
): Record<string, TopicProgressState> {
  const profile = STUDENT_PROFILES[studentId] || STUDENT_PROFILES.ND03;
  const cd01 = profile.topicMastery.CD01 ?? 0;
  const cd02 = profile.topicMastery.CD02 ?? 0;
  const cd03 = profile.topicMastery.CD03 ?? 0;

  return {
    CD01: {
      topicId: 'CD01',
      status: cd01 >= 70 ? 'completed' : 'in_progress',
      completedParts: cd01 >= 70 ? 3 : 2,
      mastery: cd01,
      lastSavedAt: 'Hôm qua · 20:15',
      weakSubTopic: cd01 < 60 ? 'Kinh tế lãnh địa' : undefined,
    },
    CD02: {
      topicId: 'CD02',
      status: cd02 >= 80 ? 'completed' : cd01 >= 70 ? 'in_progress' : 'locked',
      completedParts: cd02 >= 80 ? 3 : cd01 >= 70 ? 2 : 0,
      mastery: cd02,
      lastSavedAt: cd01 >= 70 ? '19:42' : '',
      weakSubTopic: cd02 > 0 && cd02 < 85 ? 'Hệ quả của các cuộc phát kiến' : undefined,
    },
    CD03: {
      topicId: 'CD03',
      status: cd03 > 0 || cd02 >= 75 ? 'in_progress' : 'locked',
      completedParts: cd03 > 0 ? 1 : 0,
      mastery: cd03,
      lastSavedAt: cd03 > 0 ? '18:20' : '',
    },
    CD04: {
      topicId: 'CD04',
      status: 'locked',
      completedParts: 0,
      mastery: 0,
      lastSavedAt: '',
    },
    CD05: {
      topicId: 'CD05',
      status: 'locked',
      completedParts: 0,
      mastery: 0,
      lastSavedAt: '',
    },
  };
}

export const INITIAL_MESSAGES: CompanionMessage[] = [
  {
    id: 'MSG-1',
    fromRole: 'teacher',
    fromName: 'Cô Nguyễn Khánh Ngọc',
    toStudentId: 'ND03',
    content:
      'Gia Huy nắm rất vững các mốc phát kiến địa lí (1487, 1492, 1498). Tối nay con xem thêm phần Hệ quả và làm 3 câu ôn tập nhé!',
    createdAt: 'Hôm nay · 19:50',
    tag: 'Gợi ý ôn tập',
  },
  {
    id: 'MSG-2',
    fromRole: 'teacher',
    fromName: 'Cô Nguyễn Khánh Ngọc',
    toStudentId: 'ND05',
    content:
      'Thanh Tùng ôn lại Bài 1: Xã hội phong kiến Tây Âu (phần lãnh địa) khoảng 10 phút trước khi làm lại bài tập thích ứng nhé.',
    createdAt: 'Hôm nay · 18:45',
    tag: 'Gợi ý ôn tập',
  },
];

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'N1',
    title: 'Gợi ý ôn tập thích ứng mới',
    body: 'Hệ thống đề xuất 3 câu củng cố phần "Hệ quả của các cuộc phát kiến" cho Bài 2.',
    time: '5 phút trước',
    read: false,
    roleScope: 'student',
  },
  {
    id: 'N2',
    title: 'Lời nhắn từ Cô Nguyễn Khánh Ngọc',
    body: 'Gia Huy nắm vững mốc 1487–1498, chỉ cần củng cố thêm phần hệ quả.',
    time: '12 phút trước',
    read: false,
    roleScope: 'student',
  },
  {
    id: 'N3',
    title: 'Cập nhật báo cáo Lớp 7A',
    body: 'Võ Thanh Tùng và một số học sinh dưới 50% thành thạo cần hỗ trợ ôn tập Bài 1.',
    time: '19:46',
    read: false,
    roleScope: 'teacher',
  },
];
