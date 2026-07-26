/* data.js — dữ liệu tĩnh: cảnh giới, linh căn, vật phẩm, bí cảnh, NPC */

const REALMS = [
  { name: 'Phàm Nhân',  tiers: 1,  baseReq: 30 },
  { name: 'Luyện Khí',  tiers: 13, baseReq: 60 },
  { name: 'Trúc Cơ',    tiers: 9,  baseReq: 2.4e3 },
  { name: 'Kim Đan',    tiers: 9,  baseReq: 6e4 },
  { name: 'Nguyên Anh', tiers: 9,  baseReq: 1.5e6 },
  { name: 'Hóa Thần',   tiers: 9,  baseReq: 4e7 },
  { name: 'Luyện Hư',   tiers: 9,  baseReq: 1e9 },
  { name: 'Hợp Thể',    tiers: 9,  baseReq: 2.5e10 },
  { name: 'Đại Thừa',   tiers: 9,  baseReq: 6e11 },
  { name: 'Độ Kiếp',    tiers: 9,  baseReq: 1.5e13 },
  { name: 'Tiên Nhân',  tiers: 1,  baseReq: Infinity }
];

const TIER_GROWTH = 1.32;      // tu vi cần cho mỗi tầng kế tiếp
const REALM_RATE_MULT = 3;     // mỗi đại cảnh giới nhân tốc độ hấp thu

const LINH_CAN = [
  { name: 'Ngũ Hành Tạp Linh Căn', mult: 1,   weight: 40 },
  { name: 'Tứ Linh Căn',           mult: 1.3, weight: 25 },
  { name: 'Tam Linh Căn',          mult: 1.7, weight: 18 },
  { name: 'Song Linh Căn',         mult: 2.2, weight: 10 },
  { name: 'Thiên Linh Căn',        mult: 3,   weight: 5.5 },
  { name: 'Thánh Linh Căn',        mult: 5,   weight: 1.5 }
];

const CONG_PHAP = [
  { id: 'cp1', name: 'Dẫn Khí Quyết',      mult: 2,  cost: 80,   desc: 'Nhập môn dẫn linh khí vào cơ thể. Tốc độ tu luyện ×2' },
  { id: 'cp2', name: 'Thanh Vân Công',     mult: 3,  cost: 600,  desc: 'Công pháp trấn phái Thanh Vân Môn. Tốc độ ×3' },
  { id: 'cp3', name: 'Tử Tiêu Thần Công',  mult: 5,  cost: 5e3,  desc: 'Thần công thất truyền ngàn năm. Tốc độ ×5' },
  { id: 'cp4', name: 'Hỗn Nguyên Đạo Kinh', mult: 10, cost: 5e4, desc: 'Đạo kinh thượng cổ luyện hỗn nguyên. Tốc độ ×10' },
  { id: 'cp5', name: 'Đại Diễn Thiên Kinh', mult: 25, cost: 8e5, desc: 'Thiên thư suy diễn vạn đạo. Tốc độ ×25' }
];

const PHAP_BAO = [
  { id: 'pb1', name: 'Hồ Lô Tụ Linh',      base: 50,   inc: 0.30, desc: 'Hút linh khí trời đất. +30%/cấp' },
  { id: 'pb2', name: 'Tụ Linh Trận',        base: 400,  inc: 0.35, desc: 'Trận pháp tụ linh quanh động phủ. +35%/cấp' },
  { id: 'pb3', name: 'Cửu Long Đỉnh',       base: 5e3,  inc: 0.40, desc: 'Đỉnh cổ chín rồng phun linh khí. +40%/cấp' },
  { id: 'pb4', name: 'Chu Thiên Tinh Bàn',  base: 1e5,  inc: 0.50, desc: 'Dẫn tinh lực chu thiên vào thân. +50%/cấp' }
];

const DAN_DUOC = [
  { id: 'd1', name: 'Tụ Khí Đan',      cost: 150,  desc: 'Tốc độ tu luyện ×3 trong 120 giây', effect: { type: 'qi', mult: 3, dur: 120 } },
  { id: 'd2', name: 'Phá Cảnh Đan',    cost: 800,  desc: '+20% tỉ lệ thành công cho lần đại đột phá kế tiếp', effect: { type: 'break', bonus: 0.2 } },
  { id: 'd3', name: 'Thái Cổ Thần Đan', cost: 2e4, desc: 'Tốc độ tu luyện ×10 trong 300 giây', effect: { type: 'qi', mult: 10, dur: 300 } }
];

const BI_CANH = [
  { id: 'b1', icon: '🐺', name: 'Rừng Yêu Vụ',        mob: 'Huyết Lang Yêu',     pow: 30,   reward: 120 },
  { id: 'b2', icon: '🐍', name: 'Hang Hắc Phong',     mob: 'Hắc Phong Xà',       pow: 150,  reward: 500 },
  { id: 'b3', icon: '🦂', name: 'Cốc Vạn Độc',        mob: 'Vạn Niên Độc Giao',  pow: 700,  reward: 2200 },
  { id: 'b4', icon: '🦊', name: 'Tháp Trấn Yêu',      mob: 'Cửu Vĩ Yêu Hồ',      pow: 3200, reward: 1e4 },
  { id: 'b5', icon: '🦅', name: 'Biển Lôi Vực',       mob: 'Tử Lôi Bằng',        pow: 16e3, reward: 5e4 },
  { id: 'b6', icon: '👹', name: 'Cấm Địa Thượng Cổ',  mob: 'Thượng Cổ Ma Thần',  pow: 9e4,  reward: 3e5 }
];

const FIGHT_COOLDOWN = 45; // giây

const NPCS = [
  { name: 'Bạch Tiểu Thuần', title: 'Trường Sinh Đường', pow: 45 },
  { name: 'Vô Danh Tán Tu',  title: 'Tán tu',            pow: 130 },
  { name: 'Tần Vũ',          title: 'Nghịch Thiên Tông', pow: 380 },
  { name: 'Sở Dương',        title: 'Đại Chu Hoàng Triều', pow: 900 },
  { name: 'Đường Tam',       title: 'Đường Môn',         pow: 2100 },
  { name: 'Lâm Động',        title: 'Đạo Tông',          pow: 5200 },
  { name: 'Tiêu Viêm',       title: 'Diễm Minh Tông',    pow: 1.2e4 },
  { name: 'Thanh Vân Tử',    title: 'Thanh Vân Môn',     pow: 2.8e4 },
  { name: 'La Phong',        title: 'Cực Hạn Võ Quán',   pow: 6.5e4 },
  { name: 'Diệp Phàm',       title: 'Thiên Đình',        pow: 1.5e5 },
  { name: 'Huyền Nguyệt Tiên Tử', title: 'Nguyệt Cung', pow: 3.4e5 },
  { name: 'Mạnh Hạo',        title: 'Phá Thiên Tông',    pow: 8e5 },
  { name: 'Vương Lâm',       title: 'Hằng Nhạc Phái',    pow: 1.9e6 },
  { name: 'Hàn Lập',         title: 'Hoàng Phong Cốc',   pow: 4.5e6 },
  { name: 'Đạo Tổ Hồng Quân', title: 'Tử Tiêu Cung',     pow: 1e7 }
];
