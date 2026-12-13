const TIPS_HTML = `
<details class="card tip" open>
  <summary>🌱 Nguyên tắc chung – có đủ sức làm hết không?</summary>
  <ul>
    <li><b>Không cần hoàn hảo 100%.</b> Đạt 70–80% lịch mỗi ngày là rất tốt. Thói quen hình thành sau khoảng 2–3 tháng lặp lại, không phải 1 tuần.</li>
    <li><b>Thêm dần từng thói quen:</b> Tuần 1–2 chỉ cần giữ <i>giờ ngủ + tập lưng buổi sáng + uống nước</i>. Tuần 3–4 thêm thiền & nhật ký. Tháng 2 thêm piano đều đặn và tiếng Anh/Trung với con.</li>
    <li><b>Ngủ là nền móng:</b> thiếu ngủ thì dễ đau lưng, dễ nóng giận và không đủ ý chí. Giữ 22:30 → 5:30 là ưu tiên số 1.</li>
    <li><b>Tối Chủ nhật họp gia đình 15 phút:</b> xem lại tuần, sửa lịch trong app cho tuần sau.</li>
    <li>Ngày nào có việc phát sinh (họp muộn, con ốm…) → bỏ qua việc của bản thân hôm đó, đừng tự trách. Hôm sau làm lại.</li>
  </ul>
</details>

<details class="card tip">
  <summary>😌 Kiềm chế nóng giận – sống chậm lại</summary>
  <p><b>Hiểu cơn giận:</b> cơn giận dâng lên mạnh nhất trong khoảng 90 giây đầu. Nếu không nói gì trong 90 giây đó, phần lớn câu nặng lời sẽ không bật ra.</p>
  <ol>
    <li><b>Dấu hiệu báo trước:</b> nóng mặt, nắm tay, nói nhanh và to dần. Thấy dấu hiệu là bấm <b>🆘 Đang bực</b> trong app.</li>
    <li><b>Câu thoát đã thống nhất trước với vợ:</b> <i>"Anh cần 2 phút."</i> Rồi ra ban công, hít thở. Vợ hiểu đây không phải bỏ đi mà là tránh cãi nhau.</li>
    <li><b>Nói bằng "Bố/Anh thấy… – Bố cần…"</b> thay vì "Con lúc nào cũng…", "Em chẳng bao giờ…".</li>
    <li><b>Hạ giọng xuống ngang tầm con:</b> ngồi xuống, nhìn mắt con, nói nhỏ. Trẻ nghe lời nói nhỏ tốt hơn tiếng quát.</li>
    <li><b>Sửa sai sau khi lỡ lớn tiếng:</b> xin lỗi đơn giản – "Lúc nãy bố to tiếng là bố sai. Bố đang tập bình tĩnh hơn." Con học được cách nhận lỗi từ chính bố.</li>
    <li><b>Ghi lại nguyên nhân trong nhật ký tối:</b> sau 2–3 tuần sẽ thấy cơn giận hay đến lúc nào (đói, mệt, đau lưng, bé ăn chậm, trễ giờ…). Nhiều cơn giận đến từ <i>đau lưng + vội vàng</i>, nên sửa lịch cho đỡ vội cũng là cách bớt nóng.</li>
  </ol>
  <p><b>Thiền cho người mới bắt đầu (10 phút):</b> ngồi trên ghế (đỡ cho lưng hơn ngồi xếp bằng), lưng thẳng tựa nhẹ. Đếm hơi thở 1→10 rồi đếm lại. Tâm chạy đi đâu thì nhẹ nhàng quay về đếm tiếp, đó chính là bài tập.</p>
  <p><b>Gợi ý nghe:</b> tìm trên YouTube/Spotify các chủ đề như <i>"quản lý cơn giận"</i>, <i>"ái ngữ – lời nói yêu thương"</i>, <i>"làm cha mẹ tỉnh thức"</i>, <i>"thiền hơi thở cho người mới"</i>. Chọn một người giảng mà anh thấy hợp rồi nghe theo thứ tự trên đường đi làm (T2-T4-T6).</p>
  <p class="hint">Nếu nóng giận ảnh hưởng nhiều tới gia đình, gặp chuyên gia tâm lý vài buổi là cách làm mạnh mẽ và có trách nhiệm, không phải là yếu đuối.</p>
</details>

<details class="card tip">
  <summary>🧘 Bài tập lưng (thoát vị đĩa đệm) & cổ – 20 phút buổi sáng</summary>
  <p class="warn">⚠️ Đưa danh sách này cho bác sĩ / kỹ thuật viên vật lý trị liệu đang theo dõi anh xem trước. Dừng ngay nếu đau tăng, tê hoặc đau lan xuống chân.</p>
  <p><b>Lưng</b> (giữ cột sống trung tính, không gập người):</p>
  <ol>
    <li><b>Mèo – lạc đà</b> (quỳ 4 chân, cong/võng lưng thật nhẹ): 8 lần, khởi động.</li>
    <li><b>McGill curl-up</b> (nằm ngửa, 1 chân co, 2 tay đặt dưới thắt lưng, nâng nhẹ đầu-vai 2–3cm, giữ 8 giây): 5 lần × 2 bên.</li>
    <li><b>Side plank trên gối</b> (nằm nghiêng, chống khuỷu tay, gối co): giữ 10 giây × 4 lần mỗi bên.</li>
    <li><b>Bird-dog</b> (quỳ 4 chân, duỗi tay trái + chân phải, giữ 8 giây): 6 lần mỗi bên.</li>
    <li><b>Cầu mông</b> (nằm ngửa, nâng hông lên): 10 lần, giữ 3 giây.</li>
  </ol>
  <p><b>Cổ</b> (chống gù, đầu đưa ra trước):</p>
  <ol>
    <li><b>Chin tuck</b> – thu cằm ra sau như tạo "cằm đôi": 10 lần × giữ 5 giây. Làm thêm mỗi lần đứng dậy ở cơ quan.</li>
    <li><b>Ép bả vai</b> – kéo 2 bả vai ra sau – xuống: 10 lần.</li>
    <li><b>Giãn cơ ngực ở khung cửa</b>: 2 × 20 giây.</li>
    <li>Màn hình ngang tầm mắt, điện thoại đưa lên ngang mặt thay vì cúi xuống.</li>
  </ol>
  <p><b>Tránh:</b> gập bụng (sit-up), cúi gập lấy đồ (hãy ngồi xổm, giữ lưng thẳng), bế bé lâu, xoay vặn người khi đang cầm đồ nặng, ngồi liên tục quá 45 phút.</p>
  <p><b>Rất tốt:</b> đi bộ 20–30 phút mỗi ngày, bơi (cuối tuần). Đai lưng: đeo khi đi xe, làm việc nặng. Hỏi bác sĩ thời điểm giảm dần đai để cơ lưng tự khoẻ lên.</p>
</details>

<details class="card tip">
  <summary>💧 Uống đủ nước</summary>
  <ul>
    <li>Bố ~2–2,2 lít/ngày ≈ 9 ly 250ml. App sẽ nhắc theo giờ trong Cài đặt → Hồ sơ.</li>
    <li>Để 1 bình 1 lít ở bàn làm việc: uống hết trước 12h, rót đầy lại, hết trước 17h.</li>
    <li>Đĩa đệm cần nước. Uống đủ cũng giúp đỡ mệt và đỡ cáu vào buổi chiều.</li>
    <li>Bé 5 tuổi: khoảng 1–1,2 lít tổng (gồm sữa, canh). Cho bé bình nước riêng có vạch mốc.</li>
  </ul>
</details>

<details class="card tip">
  <summary>🍚 Bé ăn chậm – rèn ăn nhanh hơn</summary>
  <ul>
    <li><b>Không bánh kẹo, sữa trong 2 tiếng trước bữa chính.</b> Bé ăn bánh nhanh vì đó là đồ ngọt, còn ăn cơm chậm vì bụng chưa đói.</li>
    <li><b>Giới hạn 25–30 phút</b> bằng đồng hồ cát/timer. Hết giờ thì dọn, không la mắng, không cho ăn vặt bù. Vài ngày bé sẽ tự ăn nhanh hơn.</li>
    <li><b>Phần nhỏ, xin thêm:</b> múc ít, ăn hết thì khen và cho xin thêm, bé có cảm giác chiến thắng.</li>
    <li><b>Không TV / điện thoại</b> trong bữa. Bố mẹ ngồi ăn cùng, ăn nhanh gọn để làm mẫu.</li>
    <li><b>Cho bé tự xúc</b>, cắt thức ăn vừa miệng, cơm hơi mềm, món dễ nhai (cá, trứng, thịt bằm) cho bữa sáng.</li>
    <li><b>Cho bé phụ nấu</b> cuối tuần (rửa rau, đập trứng): đồ mình làm thì ăn ngon hơn.</li>
    <li>Lên lớp 1 sẽ cần ăn sáng trong 15 phút. Bắt đầu tập từ bây giờ, mỗi tháng giảm 5 phút.</li>
  </ul>
</details>

<details class="card tip">
  <summary>🌙 Cho bé ngủ sớm – chuẩn bị vào lớp 1</summary>
  <ul>
    <li><b>Năm sau</b> bé có mặt ở trường lúc 6:45 → dậy lúc 5:45–6:00 → <b>cần ngủ lúc 20:30–20:45</b> (trẻ 5–6 tuổi cần 10–11 tiếng).</li>
    <li><b>Dời dần 10 phút mỗi tuần</b>: 21:20 → 21:10 → 21:00 → 20:50 → 20:45. Khi đổi giờ trong app, sửa cả việc "Tắm" và "Đọc truyện".</li>
    <li>Nếu lịch tối kín vì các lớp năng khiếu, khi lên lớp 1, cân nhắc <b>giữ tối đa 2–3 buổi năng khiếu/tuần</b>.</li>
    <li>Thói quen trước ngủ cố định: tắm → đánh răng → 1 cuốn truyện → tắt đèn. Không màn hình sau 20:00.</li>
    <li>Bố mẹ cũng tắt điện thoại, giảm đèn trong nhà lúc 20:45: cả nhà cùng "đi vào chế độ ngủ".</li>
  </ul>
</details>

<details class="card tip">
  <summary>🇬🇧🇨🇳 Tiếng Anh & tiếng Trung tại nhà (bố học cùng con)</summary>
  <ul>
    <li><b>Ngắn & đều:</b> 15–20 phút, 3–4 buổi/tuần tốt hơn 2 tiếng cuối tuần.</li>
    <li><b>Tiếng Anh:</b> bài hát + video ngắn có phụ đề (Super Simple Songs, Alphablocks, Peppa Pig tiếng Anh), flashcard đồ vật trong nhà, Oxford Reading Tree level 1. Mỗi tuần 1 chủ đề (màu sắc, con vật, đồ ăn…).</li>
    <li><b>Tiếng Trung:</b> bắt đầu bằng nghe & nói: bài hát thiếu nhi, đếm số, chào hỏi, 3 từ mới/buổi. Chưa cần dạy chữ Hán.</li>
    <li><b>Tiếng Anh đời sống:</b> chọn 5 câu cố định dùng hằng ngày: "Good morning", "Let's brush your teeth", "Put on your shoes", "Are you hungry?", "Good night".</li>
    <li>Bố học trước 5 phút buổi trưa rồi dạy lại con: <b>dạy lại là cách học tốt nhất</b>.</li>
    <li>Ứng dụng miễn phí bố con có thể dùng chung: Duolingo ABC / Duolingo, Khan Academy Kids.</li>
  </ul>
</details>

<details class="card tip">
  <summary>📱 Góc học vui của bé: video, app, web</summary>
  <p><b>Quy tắc iPad (5 tuổi):</b> tối đa ~1 tiếng/ngày, chia làm 2–3 lần ngắn. Ưu tiên lúc có bố mẹ xem cùng và hỏi lại con. Không dùng iPad trong bữa ăn, không dùng sau 20:00, không dùng iPad làm phần thưởng để ăn cơm. Bật <i>Thời gian sử dụng</i> (Screen Time) và <i>Truy cập được hướng dẫn</i> (Guided Access) trên iPad, YouTube thì dùng <b>YouTube Kids</b> và chỉ duyệt các kênh dưới đây.</p>

  <p><b>🎨 Vẽ (bé thích nhất, dùng làm "cửa vào"):</b></p>
  <ul>
    <li><a href="https://www.youtube.com/results?search_query=Art+for+Kids+Hub" target="_blank" rel="noopener">Art for Kids Hub</a> (YouTube): bố con cùng vẽ theo từng bước, lời tiếng Anh rất dễ hiểu. <b>Vừa học vẽ vừa học tiếng Anh.</b></li>
    <li><a href="https://quickdraw.withgoogle.com" target="_blank" rel="noopener">Quick, Draw!</a> (web): vẽ nhanh để máy đoán, bé nghe tên đồ vật bằng tiếng Anh.</li>
    <li><a href="https://www.autodraw.com" target="_blank" rel="noopener">AutoDraw</a> (web): vẽ tự do trên iPad.</li>
  </ul>

  <p><b>🇬🇧 Tiếng Anh:</b></p>
  <ul>
    <li><a href="https://learn.khanacademy.org/khan-academy-kids/" target="_blank" rel="noopener">Khan Academy Kids</a> (app, <b>miễn phí hoàn toàn, không quảng cáo</b>): tiếng Anh, toán, tư duy, cảm xúc. Nên cài đầu tiên.</li>
    <li>Duolingo ABC (app iPad, miễn phí): đánh vần, đọc chữ tiếng Anh.</li>
    <li><a href="https://www.starfall.com" target="_blank" rel="noopener">Starfall</a> (web): học chữ cái, ghép vần qua trò chơi.</li>
    <li>YouTube: <i>Super Simple Songs</i>, <i>Alphablocks</i> (chữ cái), <i>Peppa Pig tiếng Anh</i>.</li>
  </ul>

  <p><b>🧩 Tư duy logic & toán:</b></p>
  <ul>
    <li><i>Numberblocks</i> (YouTube): hoạt hình dạy số đếm và phép cộng rất trực quan.</li>
    <li><a href="https://www.scratchjr.org" target="_blank" rel="noopener">ScratchJr</a> (app iPad, miễn phí): lập trình bằng kéo thả khối hình, làm nhân vật tự vẽ chuyển động. Hợp với bé thích vẽ.</li>
    <li><a href="https://pbskids.org/games" target="_blank" rel="noopener">PBS Kids Games</a> (web/app, miễn phí): hàng trăm trò chơi học tập.</li>
    <li>Trò chơi không màn hình: xếp hình Lego/Duplo, tangram, cờ cá ngựa (đếm bước), tìm điểm khác nhau.</li>
  </ul>

  <p><b>🎹 Âm nhạc (bổ trợ học đàn):</b></p>
  <ul>
    <li><a href="https://musiclab.chromeexperiments.com" target="_blank" rel="noopener">Chrome Music Lab</a> (web, miễn phí): bé tự sáng tác giai điệu, nghe cao độ, nhịp. Bố con cùng chơi được.</li>
  </ul>

  <p><b>❤️ Kỹ năng sống & cảm xúc:</b></p>
  <ul>
    <li><i>Daniel Tiger's Neighborhood</i>: mỗi tập là 1 bài học (chờ đến lượt, xử lý khi tức giận, đi ngủ, đi khám bệnh…). Bài hát ngắn giúp bé nhớ cách bình tĩnh. <b>Bố xem cùng cũng có ích.</b></li>
    <li><i>Bluey</i>: gia đình, chơi cùng bố mẹ, chia sẻ (tiếng Anh tự nhiên).</li>
    <li><i>Sesame Street</i>: cảm xúc, tình bạn, chữ cái.</li>
  </ul>

  <p><b>🇨🇳 Tiếng Trung:</b> tìm trên YouTube "<i>Little Fox Chinese</i>" hoặc "<i>bài hát thiếu nhi tiếng Trung</i>" (两只老虎, 数字歌). Nghe và hát theo, chưa cần học chữ.</p>
  <p class="hint">Mẹo: sau mỗi video, hỏi bé 1 câu ("Con thấy bạn Daniel làm gì khi tức giận?"). 1 câu hỏi biến xem thụ động thành học thật.</p>
</details>

<details class="card tip">
  <summary>🧒 Rèn bé tự lập (5 tuổi)</summary>
  <ul>
    <li><b>Bảng hình buổi sáng & buổi tối</b> dán ở cửa: đánh răng, thay đồ, đi giày, mang cặp / cất đồ chơi, soạn cặp, tắm. Mỗi việc bé tự làm = 1 ngôi sao, 10 sao = 1 phần thưởng nhỏ (đi công viên, chọn truyện).</li>
    <li><b>Việc vừa sức 5 tuổi:</b> tự mặc đồ, cất giày dép, dọn chén của mình, tưới cây, gấp khăn, phụ rửa rau, tự xếp cặp.</li>
    <li><b>Kiên nhẫn chờ:</b> chuẩn bị sớm hơn 10 phút để bé tự làm thay vì bố mẹ làm hộ cho nhanh. Đây cũng là cách bố bớt vội và bớt nóng.</li>
    <li><b>Cho bé chọn trong giới hạn:</b> "Con mặc áo xanh hay áo vàng?" thay vì ra lệnh.</li>
    <li><b>Khen cố gắng cụ thể</b> ("Con tự đi giày nhanh quá!") hơn khen chung chung ("Giỏi quá").</li>
    <li>Bé tự lập + bố mẹ khoẻ, bình tĩnh, có nếp sinh hoạt ổn định: đó là nền tảng tốt trước khi tính chuyện có thêm em bé.</li>
  </ul>
</details>

<details class="card tip">
  <summary>🍳 Nấu ăn nhanh cho cả tuần</summary>
  <ul>
    <li><b>Chủ nhật 10:30–12:00 meal prep:</b> ướp sẵn thịt/cá chia hộp từng bữa, sơ chế rau củ, nấu 1 nồi nước dùng xương chia hộp đông lạnh.</li>
    <li><b>Thực đơn xoay vòng 2 tuần</b> ghi sẵn lên tủ lạnh, khỏi nghĩ "hôm nay ăn gì".</li>
    <li><b>Nấu 1 lần, ăn 2 bữa:</b> trưa nấu luôn suất chiều cho bé (mẹ hâm lại lúc 16:30).</li>
    <li><b>Bữa sáng 15 phút:</b> cháo nấu nồi áp suất/nồi hẹn giờ từ tối, trứng hấp, bánh mì sandwich trứng-thịt, xôi hâm, phở/bún nước dùng có sẵn.</li>
    <li>Dụng cụ đáng đầu tư: nồi cơm/nồi hầm hẹn giờ, nồi chiên không dầu, hộp thuỷ tinh chia phần.</li>
  </ul>
</details>

<details class="card tip">
  <summary>🎉 Quan tâm người thân – sống tình nghĩa</summary>
  <ul>
    <li><b>Điền đủ ngày</b> trong tab Kỷ niệm: sinh nhật ông bà 2 bên (nhiều người lớn tuổi tính theo <b>âm lịch</b>), ngày giỗ, sinh nhật anh chị em, bạn thân, ngày cưới, ngày quen nhau…</li>
    <li><b>Nhắc trước 7–14 ngày</b> cho những ngày quan trọng để kịp chuẩn bị quà và sắp xếp lịch, khỏi phải lo vào phút chót.</li>
    <li><b>Ghi ý tưởng quà ngay khi nghe được.</b> Vợ hay mẹ lỡ nhắc "thích cái này" thì ghi ngay vào ghi chú của ngày đó.</li>
    <li><b>Món quà ý nghĩa nhất là thời gian:</b> một cuộc gọi video có bé hát tặng, một tấm thiệp bé tự vẽ, một bữa cơm về quê.</li>
    <li><b>Cho bé tham gia:</b> bé vẽ thiệp sinh nhật ông bà, chọn quà cho mẹ ngày 20/10. Con học cách quan tâm từ chính những việc này.</li>
    <li><b>Mỗi tối Chủ nhật</b> gọi video hỏi thăm ông bà (đã có trong lịch). Mở tab Kỷ niệm xem tuần sau có dịp gì.</li>
    <li>Sống tình nghĩa với người thân, đến lúc khó khăn sẽ có người sẵn lòng giúp mình, và bé lớn lên cũng biết sống như vậy.</li>
  </ul>
</details>

<details class="card tip">
  <summary>❤️ Dành thời gian cho vợ</summary>
  <ul>
    <li>30 phút mỗi tối sau khi bé ngủ: không điện thoại, hỏi "Hôm nay của em thế nào?" và lắng nghe, chưa vội góp ý.</li>
    <li>Massage vai gáy 10–15 phút. <i>Bố tránh cúi gập lưng, hãy để vợ ngồi ghế, bố đứng thẳng phía sau.</i></li>
    <li>Tối T7 "hẹn hò tại nhà". Mỗi tháng 1 lần đi ăn riêng 2 vợ chồng nếu có người trông bé.</li>
    <li>Chủ động nhận bớt việc nhà và việc con để vợ có 1 buổi tối nghỉ trọn vẹn mỗi tuần.</li>
    <li>Cho vợ xem lịch này và tự sửa hồ sơ <b>Mẹ</b> cho đúng giờ làm việc của mình.</li>
  </ul>
</details>
`;
