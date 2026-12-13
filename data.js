// Lịch mẫu ban đầu. Mọi thứ đều sửa được trực tiếp trên app.
// days: 0=CN, 1=T2, 2=T3, 3=T4, 4=T5, 5=T6, 6=T7

const CATS = {
  suckhoe:  { label: 'Sức khoẻ',          color: '#16a34a', icon: '🧘' },
  con:      { label: 'Cùng con',          color: '#f97316', icon: '🧒' },
  hoc:      { label: 'Học tập (bé)',      color: '#0891b2', icon: '✏️' },
  congviec: { label: 'Công việc',         color: '#2563eb', icon: '💼' },
  nauan:    { label: 'Nấu ăn & việc nhà', color: '#ca8a04', icon: '🍳' },
  banthan:  { label: 'Học & bản thân',    color: '#9333ea', icon: '📚' },
  giadinh:  { label: 'Vợ chồng & gia đình', color: '#db2777', icon: '❤️' },
  nghi:     { label: 'Ăn, nghỉ & ngủ',    color: '#64748b', icon: '😴' },
};

const DAY_LABELS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const DAY_FULL = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];
const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

function seedData() {
  let n = 0;
  const it = (start, end, title, days, cat, note = '', remind = true) =>
    ({ id: 'i' + (++n).toString(36) + Math.random().toString(36).slice(2, 6), start, end, title, days, cat, note, remind });
  const WD = [1, 2, 3, 4, 5], WE = [6, 0];

  // Lịch mẫu chung chung. Lịch thật của gia đình nằm trong repo dữ liệu riêng tư.
  const bo = [
    it('05:30', '05:40', 'Thức dậy · 1 ly nước ấm · 3 phút hít thở', WD, 'suckhoe'),
    it('05:40', '06:00', 'Tập phục hồi lưng + cổ', WD, 'suckhoe', 'Xem tab Mẹo → Bài tập.'),
    it('06:00', '06:30', 'Nấu bữa sáng', WD, 'nauan'),
    it('06:30', '07:10', 'Cho bé dậy · ăn sáng cùng bé', WD, 'con'),
    it('08:00', '12:00', 'Làm việc', WD, 'congviec', '', false),
    it('12:00', '13:00', 'Ăn trưa · nghỉ lưng', WD, 'nghi', '', false),
    it('13:00', '17:00', 'Làm việc', WD, 'congviec', '', false),
    it('18:00', '18:30', '🎹 Tự học / tập đàn', WD, 'banthan'),
    it('20:00', '20:20', 'Học cùng con 20 phút', WD, 'con'),
    it('21:00', '21:30', '❤️ Thời gian vợ chồng', WD, 'giadinh'),
    it('22:10', '22:20', '🧘 Thiền 10 phút + nhật ký 3 dòng', [0, 1, 2, 3, 4, 5, 6], 'suckhoe'),
    it('22:30', '22:40', 'Đi ngủ', [0, 1, 2, 3, 4, 5, 6], 'nghi'),
    it('15:00', '17:00', 'Vận động ngoài trời cùng con', WE, 'giadinh'),
  ];
  const me = [
    it('21:00', '21:30', '❤️ Thời gian vợ chồng', WD, 'giadinh'),
    it('22:30', '22:40', 'Đi ngủ', [0, 1, 2, 3, 4, 5, 6], 'nghi'),
  ];
  const be = [
    it('06:30', '06:50', 'Tự dậy · đánh răng · thay đồ', WD, 'con'),
    it('20:00', '20:20', 'Học tại nhà với bố mẹ', WD, 'hoc'),
    it('20:40', '21:00', 'Tắm · đọc truyện · đi ngủ', [0, 1, 2, 3, 4, 5, 6], 'nghi'),
  ];

  return {
    version: 1,
    profiles: {
      bo: { name: 'Bố', emoji: '👨', waterGoal: 2200, waterTimes: ['06:00', '09:00', '10:30', '14:00', '15:30', '17:00', '19:00'], items: bo },
      me: { name: 'Mẹ', emoji: '👩', waterGoal: 2000, waterTimes: ['09:00', '11:00', '14:00', '16:00', '19:00'], items: me },
      be: { name: 'Bé', emoji: '🧒', waterGoal: 1000, waterTimes: [], items: be },
    },
    done: {},   // { 'YYYY-MM-DD': { bo: [itemId,...] } }
    water: {},  // { 'YYYY-MM-DD': { bo: ml } }
    calm: {},   // { 'YYYY-MM-DD': { bo: 1 | 0 } } – ngày giữ được bình tĩnh
    events: seedEvents(),
    rewards: defaultRewards(),
    reviews: {},  // { W2026-12-07 / M2026-12 / Y2026: { notes, claimed } }
    settings: { leadMin: 5, remindFor: ['bo'], waterStep: 250, calmFor: ['bo'], veg: { on: false, days: [1, 8, 14, 15, 23, 30], eve: '20:00', morn: '05:30' } },
  };
}

// ===== Ngày đặc biệt (dùng chung cả nhà) =====
// cal: 'solar' (dương lịch) | 'lunar' (âm lịch). day/month = 0 nghĩa là chưa nhập ngày.
// year: năm gốc (để tính tuổi / số năm kỷ niệm), có thể bỏ trống.
const EV_TYPES = {
  sinhnhat: { label: 'Sinh nhật',                   icon: '🎂', color: '#f97316' },
  cuoi:     { label: 'Ngày cưới',                   icon: '💍', color: '#db2777' },
  kyniem:   { label: 'Kỷ niệm (quen nhau, đính hôn…)', icon: '💞', color: '#e11d48' },
  gio:      { label: 'Ngày giỗ',                    icon: '🕯️', color: '#78716c' },
  le:       { label: 'Ngày lễ, Tết',                icon: '🎊', color: '#0f766e' },
  moc:      { label: 'Mốc 1 lần (sự kiện sắp tới)', icon: '🚩', color: '#2563eb' },
  khac:     { label: 'Khác',                        icon: '⭐', color: '#9333ea' },
};

function seedEvents() {
  let n = 0;
  const ev = (title, type, cal, day, month, year = null, note = '', person = '', remindBefore = 7) =>
    ({ id: 'e' + (++n).toString(36) + Math.random().toString(36).slice(2, 6), title, type, cal, day, month, year, note, person, remindBefore });
  return [
    ev('Sinh nhật Bé', 'sinhnhat', 'solar', 0, 0, null, 'Cho bé tự chọn chủ đề tiệc. Quà: sách / bộ màu vẽ. Quay 1 video bé kể về năm vừa qua.', 'Bé', 14),
    ev('Sinh nhật vợ', 'sinhnhat', 'solar', 0, 0, null, 'Chuẩn bị trước 2 tuần: quà + bữa tối + 1 lá thư tay. Bé vẽ thiệp tặng mẹ.', 'Vợ', 14),
    ev('Sinh nhật bố', 'sinhnhat', 'solar', 0, 0, null, '', 'Bố'),
    ev('Ngày cưới', 'cuoi', 'solar', 0, 0, null, 'Đi ăn riêng 2 vợ chồng, xem lại ảnh cưới, viết cho nhau vài dòng.', '', 14),
    ev('Ngày đính hôn', 'kyniem', 'solar', 0, 0, null),
    ev('Ngày quen nhau', 'kyniem', 'solar', 0, 0, null, 'Quay lại nơi lần đầu gặp nhau.'),
    ev('Sinh nhật ông nội', 'sinhnhat', 'solar', 0, 0, null, 'Gọi video cả nhà, bé tự vẽ thiệp tặng ông. Nhiều ông bà tính sinh nhật âm lịch: chọn "Âm lịch" nếu cần.'),
    ev('Sinh nhật bà nội', 'sinhnhat', 'solar', 0, 0, null, 'Gọi video cả nhà, bé tự vẽ thiệp tặng bà.'),
    ev('Sinh nhật ông ngoại', 'sinhnhat', 'solar', 0, 0, null, 'Gọi video cả nhà, bé tự vẽ thiệp tặng ông.'),
    ev('Sinh nhật bà ngoại', 'sinhnhat', 'solar', 0, 0, null, 'Gọi video cả nhà, bé tự vẽ thiệp tặng bà.'),
    ev('Ngày giỗ (sửa tên)', 'gio', 'lunar', 0, 0, null, 'Nhập ngày âm lịch. Xin nghỉ phép sớm nếu phải về quê.', '', 14),
    // Lễ, Tết
    ev('Tết Dương lịch', 'le', 'solar', 1, 1, null, 'Cả nhà mỗi người viết 3 mong ước cho năm mới.', '', 3),
    ev('Valentine', 'le', 'solar', 14, 2, null, 'Hoa / socola / thiệp cho vợ.', '', 5),
    ev('Quốc tế Phụ nữ 8/3', 'le', 'solar', 8, 3, null, 'Quà cho vợ, mẹ, mẹ vợ, cô giáo của bé. Bố và bé tự nấu bữa tối.', '', 7),
    ev('Quốc tế Thiếu nhi 1/6', 'le', 'solar', 1, 6, null, 'Một ngày bé được chọn đi đâu chơi.', '', 5),
    ev('Ngày Gia đình Việt Nam', 'le', 'solar', 28, 6, null, 'Một buổi đi chơi cả nhà, cất điện thoại.', '', 5),
    ev('Phụ nữ Việt Nam 20/10', 'le', 'solar', 20, 10, null, 'Quà cho vợ, mẹ, mẹ vợ, cô giáo của bé.', '', 7),
    ev('Nhà giáo Việt Nam 20/11', 'le', 'solar', 20, 11, null, 'Bé vẽ thiệp tặng thầy cô ở trường và các lớp năng khiếu.', '', 7),
    ev('Giáng sinh', 'le', 'solar', 24, 12, null, 'Bé vẽ thiệp, trang trí nhà cùng bố mẹ.', '', 5),
    ev('Tết Nguyên Đán', 'le', 'lunar', 1, 1, null, 'Lên kế hoạch về quê, lì xì, quà biếu 2 bên nội ngoại. Dọn nhà từ 2 tuần trước.', '', 21),
    ev('Rằm tháng Giêng', 'le', 'lunar', 15, 1, null, '', '', 3),
    ev('Giỗ Tổ Hùng Vương', 'le', 'lunar', 10, 3, null, 'Kể bé nghe sự tích Lạc Long Quân – Âu Cơ.', '', 3),
    ev('Lễ Vu Lan', 'le', 'lunar', 15, 7, null, 'Về thăm / gọi điện cho ông bà 2 bên, cảm ơn cha mẹ.', '', 5),
    ev('Tết Trung thu', 'le', 'lunar', 15, 8, null, 'Làm lồng đèn cùng bé, rước đèn, kể chuyện chú Cuội.', '', 10),
    ev('Ông Công ông Táo', 'le', 'lunar', 23, 12, null, '', '', 3),
    // Mốc tương lai
  ];
}

// Bổ sung các phần dữ liệu còn thiếu (dữ liệu cũ hoặc mới tải về)
function ensureDefaults(s) {
  s.done ??= {}; s.water ??= {}; s.calm ??= {};
  s.events ??= seedEvents(); s.rewards ??= defaultRewards(); s.reviews ??= {};
  s.kid ??= defaultKid(); s.dishes ??= defaultDishes(); s.meals ??= {}; s.shop ??= {};
  s.back ??= {}; s.fund ??= defaultFund(); s.albums ??= {};
  return s;
}
