/**
 * Cac diem ngan phap theo cap HSK.
 * Noi dung rut gon, kem vi du, dung cho phan giai thich ngay trong khu giao tiep.
 */

import type { GrammarPoint } from "@/core/types";

export const hsk1Grammar: GrammarPoint[] = [
  {
    id: "hsk1-g01",
    level: 1,
    title: "Câu từ kinh điển: 主语 + 谓语 + 宾语",
    explanation:
      "Câu tiếng Trung cơ bản nhất: chủ ngữ + động từ + từ ngắn. Không có giới từ, không chia động từ theo số ngữi.",
    pattern: "A (是) B  ·  A (有) B  ·  A + V + O",
    examples: [
      { zh: "我是学生。", py: "Wǒ shì xuéshēng.", vi: "Tôi là học sinh." },
      { zh: "我有一本书。", py: "Wǒ yǒu yì běn shū.", vi: "Tôi có một cuốn sách." },
      { zh: "他看书。", py: "Tā kàn shū.", vi: "Anh ấy xem sách." },
    ],
  },
  {
    id: "hsk1-g02",
    level: 1,
    title: "Dùng 是 để định danh, 有 để chỉ sở hữu",
    explanation:
      "是: “là” — nối hai danh từ để chỉ đẳng cấp/đặc điểm. 有: “có” — chỉ sự tồn tại/sở hữu. 有 luôn đi với số lượng từ.",
    pattern: "是 + 名词  ·  有 + 数量词 + 名词",
    examples: [
      { zh: "这是我的包。", py: "Zhè shì wǒ de bāo.", vi: "Đây là túi của tôi." },
      { zh: "我有三本书。", py: "Wǒ yǒu sān běn shū.", vi: "Tôi có ba cuốn sách." },
    ],
  },
  {
    id: "hsk1-g03",
    level: 1,
    title: "Trợ từ 的 (của) đặt sau danh từ",
    explanation:
      "的 nối danh từ sở hữu với danh từ sau nó. Rất phổ biến, dùng để thu hẹp ý nghĩa.",
    pattern: "名词 + 的 + 名词",
    examples: [
      { zh: "我的书。", py: "Wǒ de shū.", vi: "Sách của tôi." },
      { zh: "老师的手机。", py: "Lǎoshī de shǒujī.", vi: "Điện thoại của thầy." },
    ],
  },
  {
    id: "hsk1-g04",
    level: 1,
    title: "Trợ từ le (了) và bị động trạng thái",
    explanation:
      "了 đặt sau động từ để chỉ việc đã hoàn thành hoặc thay đổi trạng thái mới.",
    pattern: "动词 + 了  · 形容词 + 了",
    examples: [
      { zh: "我吃了饭。", py: "Wǒ chī le fàn.", vi: "Tôi đã ăn cơm rồi." },
      { zh: "他来了。", py: "Tā lái le.", vi: "Anh ấy đến rồi." },
    ],
  },
  {
    id: "hsk1-g05",
    level: 1,
    title: "Đặt câu hỏi bằng trợ từ ma (吗) và ne (呢)",
    explanation:
      "Câu hỏi trung tính giữ nguyên trật tự, chỉ thêm 吗 ở cuối. 呢 dùng khi câu đã có chủ ngữ nhưng cần hỏi lại về chủ ngữ.",
    pattern: "陈述句 + 吗？  ·  X + 呢？",
    examples: [
      { zh: "你去吗？", py: "Nǐ qù ma?", vi: "Bạn đi à?" },
      { zh: "你在哪里呢？", py: "Nǐ zài nǎlǐ ne?", vi: "Bạn ở đâu nhỉ?" },
    ],
  },
  {
    id: "hsk1-g06",
    level: 1,
    title: "Lượng từ (数量词): num + measure",
    explanation:
      "Tiếng Trung dùng lượng từ đứng giữa số và danh từ: ba běn shū (ba cuốn sách), hai ge rén (hai người).",
    pattern: "数字 + 量词 + 名词",
    examples: [
      { zh: "三个苹果。", py: "Sān ge píngguǒ.", vi: "Ba quả táo." },
      { zh: "两个人。", py: "Liǎng ge rén.", vi: "Hai người." },
    ],
  },
  {
    id: "hsk1-g07",
    level: 1,
    title: "Vị trí chỉ nơi chốn bằng 在",
    explanation:
      "在 đứng trước danh từ nơi chốn, và cũng dùng để chỉ hành động đang diễn ra.",
    pattern: "在 + 地点  ·  在 + V-ing",
    examples: [
      { zh: "我在学校。", py: "Wǒ zài xuéxiào.", vi: "Tôi ở trường học." },
      { zh: "他在吃饭。", py: "Tā zài chīfàn.", vi: "Anh ấy đang ăn cơm." },
    ],
  },
  {
    id: "hsk1-g08",
    level: 1,
    title: "Không phủ định và phủ định với khẳng định hạn",
    explanation:
      "Không dùng 不 trước động từ, mà dùng 没有 cho “không có”. 不 đứng trước tính từ/động từ để phủ định.",
    pattern: "不 + V/Adj  ·  没有 + N",
    examples: [
      { zh: "我不去。", py: "Wǒ bù qù.", vi: "Tôi không đi." },
      { zh: "我没有钱。", py: "Wǒ méiyǒu qián.", vi: "Tôi không có tiền." },
    ],
  },
  {
    id: "hsk1-g09",
    level: 1,
    title: "Xưng hô lịch sự: 老师 / 同学 / 先生 / 女士",
    explanation:
      "Gọi tên người trong tiếng Trung luôn kèm danh xưng lịch sự. 老师 cho người dạy hoặc người lớn tuổi, 同学 cho bạn cùng học, 先生 và 女士 cho người lớn nam và nữ.",
    pattern: "姓 + 老师  ·  名 + 同学  ·  张先生 / 李女士",
    examples: [
      { zh: "王老师您好。", py: "Wáng lǎoshī nínhǎo.", vi: "Chào thầy Vương ạ." },
      { zh: "他是我的同学。", py: "Tā shì wǒ de tóngxué.", vi: "Anh ấy là bạn cùng học của tôi." },
      { zh: "这位是张女士。", py: "Zhè wèi shì Zhāng nǚshì.", vi: "Vị này là cô Trương." },
    ],
  },
  {
    id: "hsk1-g10",
    level: 1,
    title: "Hỏi và nói thời gian: 几点 / 星期几 / 点半",
    explanation:
      "几点 hỏi giờ trong ngày, 星期几 hỏi thứ trong tuần. Giờ trong tiếng Trung dùng 点; giờ lẻ thêm 半 (ba giờ rưỡi) và 差/快 để nói gần đúng.",
    pattern: "现在几点？  ·  今天星期三  ·  三点 / 三点半",
    examples: [
      { zh: "现在几点？", py: "Xiànzài jǐ diǎn?", vi: "Bây giờ là mấy giờ?" },
      { zh: "今天星期三。", py: "Jīntiān xīngqī sān.", vi: "Hôm nay là thứ Ba." },
      { zh: "我们三点半见面。", py: "Wǒmen sān diǎn bàn jiànmiàn.", vi: "Chúng ta gặp nhau lúc ba giờ rưỡi." },
    ],
  },
];

export const hsk2Grammar: GrammarPoint[] = [
  {
    id: "hsk2-g01",
    level: 2,
    title: "So sánh với 比",
    explanation:
      "比 đặt trước đối tượng so sánh, đi kèm trạng từ so sánh và adjective sau: A 比 B + Adj.",
    pattern: "A 比 B + Adj / + 数量",
    examples: [
      { zh: "他比我高。", py: "Tā bǐ wǒ gāo.", vi: "Anh ấy cao hơn tôi." },
      { zh: "这个比那个贵。", py: "Zhège bǐ nàge guì.", vi: "Cái này đắt hơn cái kia." },
    ],
  },
  {
    id: "hsk2-g02",
    level: 2,
    title: "Câu chuyển ý với 因为…所以…",
    explanation:
      "因为 đặt ở đầu câu (nguyên nhân), 所以 đặt ở câu sau (kết quả). Có thể dùng riêng lẻ.",
    pattern: "因为 A，所以 B  ·  因为 A  ·  所以 B",
    examples: [
      { zh: "因为下雨，我们在家。", py: "Yīnwèi xiàyǔ, wǒmen zài jiā.", vi: "Vì trời mưa, chúng ta ở nhà." },
      { zh: "所以我来晚了。", py: "Suǒyǐ wǒ lái wǎn le.", vi: "Vì thế tôi đến muộn." },
    ],
  },
  {
    id: "hsk2-g03",
    level: 2,
    title: "Điều kiện với 如果…就…",
    explanation:
      "如果 đưa ra giả định, 就 nêu kết quả. Có thể dùng 那么 thay cho 就 trong câu dài.",
    pattern: "如果 A，就 B  ·  如果 A，那么 B",
    examples: [
      { zh: "如果下雨就不去了。", py: "Rúguǒ xiàyǔ jiù bù qù le.", vi: "Nếu mưa thì không đi nữa." },
      { zh: "如果你有时间，我们明天见。", py: "Rúguǒ nǐ yǒu shíjiān, wǒmen míngtiān jiàn.", vi: "Nếu bạn rảnh, mai gặp nhé." },
    ],
  },
  {
    id: "hsk2-g04",
    level: 2,
    title: "Mệnh đề song song với 虽然…但是…",
    explanation:
      "虽然 nhận nhượng, nhưng/但是 nêu điểm chính. Hai vế có thể đảo vị trí.",
    pattern: "虽然 A，但是 B  ·  虽然 A，不过 B",
    examples: [
      { zh: "虽然难，但是我会努力。", py: "Suīrán nán, dànshì wǒ huì nǔlì.", vi: "Mặc dù khó, nhưng tôi sẽ cố gắng." },
      { zh: "他很努力，不过压力也很大。", py: "Tā hěn nǔlì, búguò yālì yě hěn dà.", vi: "Anh ấy rất cố gắng, nhưng áp lực cũng rất lớn." },
    ],
  },
  {
    id: "hsk2-g05",
    level: 2,
    title: "Trạng thái tiếp diễn với 着",
    explanation:
      "着 đặt sau động từ chỉ hành động đang kéo dài trong thời điểm nói.",
    pattern: "V + 着",
    examples: [
      { zh: "他笑着。", py: "Tā xiàozhe.", vi: "Anh ấy đang cười." },
      { zh: "外面下着雨。", py: "Wàimiàn xiàzhe yǔ.", vi: "Bên ngoài đang mưa." },
    ],
  },
  {
    id: "hsk2-g06",
    level: 2,
    title: "Câu chuyển ý với 不但…而且…",
    explanation:
      "Không chỉ… mà còn… để nhấn mạnh mức độ tăng dần. Có thể dùng 不仅…而且… hoặc 不仅…还….",
    pattern: "不但 A，而且 B  ·  不仅 A，还 B",
    examples: [
      { zh: "他不但会说中文，而且写得很好。", py: "Tā búdàn huì shuō Zhōngwén, érqiě xiě de hěn hǎo.", vi: "Anh ấy không chỉ nói tiếng Trung mà còn viết rất tốt." },
    ],
  },
  {
    id: "hsk2-g07",
    level: 2,
    title: "Vị trí trạng ngữ với 把 (bā)",
    explanation:
      "把 đưa tân ngữ lên trước động từ, nhấn mạnh tác động lên đối tượng: 把 + O + V.",
    pattern: "把 + O + V + (结果)",
    examples: [
      { zh: "我把书放在桌子上。", py: "Wǒ bǎ shū fàng zài zhuōzi shàng.", vi: "Tôi đặt sách lên bàn." },
      { zh: "请把门关上。", py: "Qǐng bǎ mén guān shàng.", vi: "Xin đóng cửa lại." },
    ],
  },
  {
    id: "hsk2-g08",
    level: 2,
    title: "Mức độ mạnh với 一些 / 一点",
    explanation:
      "一些 và 一点 đều nghĩa là “một chút”, dùng để giảm nhẹ lượng từ, tránh khẳng định quá mạnh.",
    pattern: "V + 一些/一点 + N",
    examples: [
      { zh: "我要一些水。", py: "Wǒ yào yìxiē shuǐ.", vi: "Tôi muốn một ít nước." },
      { zh: "我懂一点中文。", py: "Wǒ dǒng yìdiǎn Zhōngwén.", vi: "Tôi hiểu một ít tiếng Trung." },
    ],
  },
  {
    id: "hsk2-g09",
    level: 2,
    title: "Cũng và còn nữa: 也 / 还有 / 也…也…",
    explanation:
      "也 đặt sau động từ để nói “cũng vậy”. 还有 nối với danh từ để nói “còn nữa”. Khi hai vế cùng dùng động từ, có thể dùng cặp 也…也… để nhấn mạnh.",
    pattern: "V + 也  ·  还有 + N  ·  也…也…",
    examples: [
      { zh: "我也想去。", py: "Wǒ yě xiǎng qù.", vi: "Tôi cũng muốn đi." },
      { zh: "他学中文，我也学中文。", py: "Tā xué Zhōngwén, wǒ yě xué Zhōngwén.", vi: "Anh ấy học tiếng Trung, tôi cũng học tiếng Trung." },
      { zh: "还有别的问题吗？", py: "Háiyǒu bié de wèntí ma?", vi: "Còn câu hỏi nào khác không?" },
    ],
  },
  {
    id: "hsk2-g10",
    level: 2,
    title: "Cấu trúc 一…就… (vừa… thì…)",
    explanation:
      "一 đặt trước động từ hoặc cụm từ chỉ thời điểm, 就 đặt sau chủ ngữ để chỉ kết quả ngay lập tức. Cấu trúc này nhấn mạnh quan hệ nhân quả hoặc phản ứng tức thời.",
    pattern: "一 + V  ·  就 + V  (cùng một câu)",
    examples: [
      { zh: "下课我们就走。", py: "Xiàkè wǒmen jiù zǒu.", vi: "Tan học là chúng tôi đi luôn." },
      { zh: "他一看到老师就紧张。", py: "Tā yī kàndào lǎoshī jiù jǐnzhāng.", vi: "Vừa nhìn thấy thầy giáo là anh ấy căng thẳng." },
      { zh: "天气一冷就想吃火锅。", py: "Tiānqì yī lěng jiù xiǎng chī huǒguō.", vi: "Trời vừa lạnh là lại thèm ăn lẩu." },
    ],
  },
];

export const hsk3Grammar: GrammarPoint[] = [
  {
    id: "hsk3-g01",
    level: 3,
    title: "Câu chuyển ý nâng cao với 尽管 / 即使",
    explanation:
      "尽管 và 即使 nhấn mạnh điều kiện nghịch trong mệnh đề đầu, mệnh đề sau vẫn giữ chủ đề.",
    pattern: "尽管 A，(但) B  ·  即使 A，也 B",
    examples: [
      { zh: "尽管再难，也要试。", py: "Jǐnguǎn zài nán, yě yào shì.", vi: "Mặc dù khó, vẫn phải thử." },
      { zh: "即使下雨，我也去。", py: "Jíshǐ xiàyǔ, wǒ yě qù.", vi: "Dù mưa tôi vẫn đi." },
    ],
  },
  {
    id: "hsk3-g02",
    level: 3,
    title: "Trạng thái hoàn thành với 得 (de)",
    explanation:
      "得 sau động từ chỉ mức độ/kết quả, thường đi kèm tính từ: 说得好 (nói tốt), 跑得快 (chạy nhanh).",
    pattern: "V + 得 + Adj / + Result",
    examples: [
      { zh: "他说得很好。", py: "Tā shuō de hěn hǎo.", vi: "Anh ấy nói rất tốt." },
      { zh: "我买到了票。", py: "Wǒ mǎidào le piào.", vi: "Tôi đã mua được vé." },
    ],
  },
  {
    id: "hsk3-g03",
    level: 3,
    title: "Động từ tiếp nối với vì phụ (v1 + v2)",
    explanation:
      "Một số động từ cần hai vế: 想 + V + (V). Vế sau bổ nghĩa động từ chính.",
    pattern: "V1 + V2  ·  想 + V + (V)",
    examples: [
      { zh: "我打算明年去中国。", py: "Wǒ dǎsuàn míngnián qù Zhōngguó.", vi: "Tôi định năm sau đi Trung Quốc." },
      { zh: "我让他先走。", py: "Wǒ ràng tā xiān zǒu.", vi: "Tôi bảo anh ấy đi trước." },
    ],
  },
  {
    id: "hsk3-g04",
    level: 3,
    title: "Chủ ngữ ghép với và / cùng",
    explanation:
      "Với hai chủ ngữ người, dùng 和/跟/与; với người và vật thì dùng và (和) để tránh mơ hồ.",
    pattern: "A 和 B + V",
    examples: [
      { zh: "他和我一起去。", py: "Tā hé wǒ yìqǐ qù.", vi: "Anh ấy đi cùng tôi." },
      { zh: "我和朋友去吃饭。", py: "Wǒ hé péngyou qù chīfàn.", vi: "Tôi đi ăn cùng bạn." },
    ],
  },
  {
    id: "hsk3-g05",
    level: 3,
    title: "Cấu trúc 把 kết hợp với 得 (kết quả)",
    explanation:
      "把 + O + V + 得 + Adj mô tả kết quả tác động: 把书看完了, 把作业写好了.",
    pattern: "把 + O + V + 得 + Adj",
    examples: [
      { zh: "我把作业写完了。", py: "Wǒ bǎ zuòyè xiě wán le.", vi: "Tôi đã viết xong bài tập." },
      { zh: "他把这件事处理得很好。", py: "Tā bǎ zhè jiànshì chǔlǐ de hěn hǎo.", vi: "Anh ấy xử lý việc này rất tốt." },
    ],
  },
  {
    id: "hsk3-g06",
    level: 3,
    title: "Mệnh đề danh ngữ với 的 và 既…又…",
    explanation:
      "既…又… nối hai tính chất song song; 的 nối thành danh ngữ: 他是昨天来的老师.",
    pattern: "既 A 又 B  ·  N + 的 + N",
    examples: [
      { zh: "他既聪明又努力。", py: "Tā jì cōngming yòu nǔlì.", vi: "Anh ấy vừa thông minh vừa cố gắng." },
      { zh: "这是我的建议。", py: "Zhè shì wǒ de jiànyì.", vi: "Đây là đề nghị của tôi." },
    ],
  },
  {
    id: "hsk3-g07",
    level: 3,
    title: "Danh từ trừu tượng + 的 để giới hạn phạm vi",
    explanation:
      "Trong tiếng Trung trình độ cao, “vấn đề + 的 + danh từ” dùng để tạo cụm danh ngữ chuyên biệt: 环保的问题.",
    pattern: "N + 的 + N",
    examples: [
      { zh: "环境的问题很重要。", py: "Huánjìng de wèntí hěn zhòngyào.", vi: "Vấn đề môi trường rất quan trọng." },
      { zh: "产品的质量要提高。", py: "Chǎnpǐn de zhìliàng yào tí gāo.", vi: "Chất lượng sản phẩm phải nâng cao." },
    ],
  },
  {
    id: "hsk3-g08",
    level: 3,
    title: "Câu bổ sung tiếp nối với 于是 / 因此",
    explanation:
      "于是 và 因此 dùng để nối kết quả ở câu sau, trang trọng hơn 所以.",
    pattern: "…，于是 B  ·  …，因此 B",
    examples: [
      { zh: "他生病了，因此没来。", py: "Tā shēngbìng le, yīncǐ méi lái.", vi: "Anh ấy ốm nên không đến." },
    ],
  },
  {
    id: "hsk3-g09",
    level: 3,
    title: "Mệnh đề với 无论…都… (dù… thì…)",
    explanation:
      "无论 đặt trước danh từ hoặc cụm từ, 都 đặt sau động từ để nhấn mạnh “dù… cũng…”. Cấu trúc này dùng để nói một sự thật không đổi trong mọi trường hợp.",
    pattern: "无论 + danh từ/cụm từ  ·  都 + V/Adj",
    examples: [
      { zh: "无论多难，我都要试。", py: "Wúlùn duō nán, wǒ dōu yào shì.", vi: "Dù khó đến đâu, tôi vẫn phải thử." },
      { zh: "无论什么时候，他都在办公室。", py: "Wúlùn shénme shíhou, tā dōu zài bàngōngshì.", vi: "Dù lúc nào, anh ấy cũng ở văn phòng." },
      { zh: "无论是谁来，都要登记。", py: "Wúlùn shì shuí lái, dōu yào dēngjì.", vi: "Dù ai đến thì cũng phải đăng ký." },
    ],
  },
  {
    id: "hsk3-g10",
    level: 3,
    title: "Dùng 一下 và 一点 để giảm nhẹ động từ",
    explanation:
      "V + 一下 làm động từ nhẹ hơn, nghe tự nhiên và lịch sự hơn (看一下, 试一下). 一点 đặt sau động từ để nói mức độ nhỏ, nhẹ.",
    pattern: "V + 一下  ·  V + 一点  ·  再 + V + 一次",
    examples: [
      { zh: "我看一下这份文件。", py: "Wǒ kàn yíxià zhège wénjiàn.", vi: "Tôi xem qua tài liệu này nhé." },
      { zh: "你说一说你的看法。", py: "Nǐ shuō yishuō nǐ de kànfa.", vi: "Bạn nói tôi nghe quan điểm của bạn." },
      { zh: "我想再试一次。", py: "Wǒ xiǎng zài shì yí cì.", vi: "Tôi muốn thử thêm một lần nữa." },
    ],
  },
];

export const hsk4Grammar: GrammarPoint[] = [
  {
    id: "hsk4-g01",
    level: 4,
    title: "Câu chủ động–bị động với 被",
    explanation:
      "被 đặt trước tân ngữ, chủ ngữ tiền động đi kèm trạng từ. Thường dùng trong văn viết, tin tức.",
    pattern: "O + 被 + S + V  ·  O + 被 + V + (tân ngữ)",
    examples: [
      { zh: "这个问题被解决了。", py: "Zhège wèntí bèi jiějué le.", vi: "Vấn đề này đã được giải quyết." },
      { zh: "项目延期了。", py: "Xiàngmù yánqī le.", vi: "Dự án đã bị hoãn." },
    ],
  },
  {
    id: "hsk4-g02",
    level: 4,
    title: "Cấu trúc chỉ đích danh với 之所以…是因为…",
    explanation:
      "Dùng để giải thích nguyên nhân ở mức trang trọng: 之所以…是因为… (lý do là vì…).",
    pattern: "之所以 A，是因为 B",
    examples: [
      { zh: "之所以成功，是因为准备充分。", py: "Zhīsuǒyǐ chénggōng, shì yīnwèi zhǔnbèi chōngfèn.", vi: "Lý do thành công là vì chuẩn bị đầy đủ." },
    ],
  },
  {
    id: "hsk4-g03",
    level: 4,
    title: "Điều kiện giả định với 一旦 / 万一",
    explanation:
      "一旦 nhấn mạnh “nếu một khi”, 万一 nhấn mạnh “trường hợp xảy ra bất ngờ”.",
    pattern: "一旦 A，就 B  ·  万一 A，就 B",
    examples: [
      { zh: "一旦发现问题，我们立刻解决。", py: "Yīdàn fāxiàn wèntí, wǒmen lìkè jiějué.", vi: "Một khi phát hiện vấn đề, chúng ta xử lý ngay." },
      { zh: "万一下雨，我们就取消。", py: "Wànyī xiàyǔ, wǒmen jiù qǔxiāo.", vi: "Trường hợp mưa, chúng ta sẽ hủy." },
    ],
  },
  {
    id: "hsk4-g04",
    level: 4,
    title: "Câu từ chối/nhượng bộ mềm với 尽管如此 / 固然",
    explanation:
      "尽管如此 dùng để chuyển ý sau khi đã nêu điều kiện: “dù vậy”. 固然…但是… nhấn mạnh điều đúng nhưng vẫn có giới hạn.",
    pattern: "…，尽管如此，…  ·  固然 A，但是 B",
    examples: [
      { zh: "尽管如此，我们还是继续。", py: "Jǐnguǎn rúcǐ, wǒmen háishi jìxù.", vi: "Dù vậy, chúng ta vẫn tiếp tục." },
    ],
  },
  {
    id: "hsk4-g05",
    level: 4,
    title: "Văn phong trang trọng với 进行 / 加以 / 予以",
    explanation:
      "Các động từ trợ này hay dùng trong văn bản hành chính, tin tức, hợp đồng.",
    pattern: "进行 + V  ·  对 + N + 加以 + V",
    examples: [
      { zh: "会议正在进行。", py: "Huìyì zhèngzài jìnxíng.", vi: "Cuộc họp đang diễn ra." },
      { zh: "对问题加以分析。", py: "Duì wèntí jiāyǐ fēnxī.", vi: "Phân tích vấn đề." },
    ],
  },
  {
    id: "hsk4-g06",
    level: 4,
    title: "Cấu trúc song song với 越…越…",
    explanation:
      "越…越… diễn đạt quan hệ tương cường: càng… càng….",
    pattern: "越 A，越 B",
    examples: [
      { zh: "他越努力，越进步。", py: "Tā yuè nǔlì, yuè jìnbù.", vi: "Anh ấy càng cố gắng càng tiến bộ." },
    ],
  },
  {
    id: "hsk4-g07",
    level: 4,
    title: "Mệnh đề mục đích với 以便 / 从而 / 之所以",
    explanation:
      "以便 và 从而 nối mệnh đề chỉ mục đích hoặc kết quả; dùng trong văn viết.",
    pattern: "…，以便 B  ·  …，从而 B",
    examples: [
      { zh: "请提前到场，以便签到。", py: "Qǐng tíqián dàochǎng, yǐbiàn qiāndào.", vi: "Xin đến sớm để ký điểm danh." },
      { zh: "优化流程，从而提高效率。", py: "Yōuhuà liúchéng, cóng’ér tí gāo xiàolǜ.", vi: "Tối ưu quy trình, từ đó nâng cao hiệu suất." },
    ],
  },
  {
    id: "hsk4-g08",
    level: 4,
    title: "So sánh mức độ với 更加 / 甚至 / 尤其",
    explanation:
      "Các từ tạo tiết tấu nhấn mạnh trong văn viết học thuật.",
    pattern: "更加 + Adj  ·  甚至 + V",
    examples: [
      { zh: "这个问题更加复杂。", py: "Zhège wèntí gèngjiā fùzá.", vi: "Vấn đề này phức tạp hơn." },
      { zh: "他甚至忘了吃饭。", py: "Tā shènzhì wàng le chīfàn.", vi: "Anh ấy thậm chí quên ăn." },
    ],
  },
  {
    id: "hsk4-g09",
    level: 4,
    title: "Cấu trúc so sánh với 与其…不如…",
    explanation:
      "与其 mở đầu một phương án không tốt, 不如 mở đầu phương án nên chọn, thường kèm động từ nguyên mẫu để nêu đề xuất. Hình thức trang trọng, thường dùng khi khuyên can hoặc đề xuất chính sách.",
    pattern: "与其 + V  ·  不如 + V",
    examples: [
      { zh: "与其抱怨，不如动手解决。", py: "Yǔqí bàoyuàn, bùrú dòngshǒu jiějué.", vi: "Thay vì than phiền, hãy tự tay giải quyết." },
      { zh: "与其追求规模，不如提升质量。", py: "Yǔqí zhuīqiú guīmó, bùrú tíshēng zhìliàng.", vi: "Thay vì đuổi theo quy mô, nâng cao chất lượng." },
      { zh: "与其等待机会，不如做好准备。", py: "Yǔqí děngdài jīhuì, bùrú zuòhǎo zhǔnbèi.", vi: "Thay vì chờ cơ hội, hãy chuẩn bị sẵn." },
    ],
  },
  {
    id: "hsk4-g10",
    level: 4,
    title: "Mệnh đề nhấn mạnh với 哪怕…也… / 无论多么…也…",
    explanation:
      "哪怕 và 无论多么 mở đầu một tình huống khó khăn, 也 đặt sau động từ để nhấn mạnh “dù… vẫn…”. Cách nói này dùng để bày tỏ quyết tâm hoặc khẳng định mạnh.",
    pattern: "哪怕 + V  ·  也 + V  ·  无论多么 + Adj  ·  也 + V",
    examples: [
      { zh: "哪怕再累，他也要完成。", py: "Nǎpài zài lèi, tā yě yào wánchéng.", vi: "Dù mệt đến đâu, anh ấy vẫn phải hoàn thành." },
      { zh: "哪怕失败了，也不应该放弃。", py: "Nǎpài shībài le, yě bù yīnggāi fàngqì.", vi: "Dù thất bại thì cũng không nên bỏ cuộc." },
      { zh: "无论多么困难，也要坚持到底。", py: "Wúlùn duōme kùnnan, yě yào jiānchí dào dǐ.", vi: "Dù khó khăn đến đâu, cũng phải kiên trì đến cùng." },
    ],
  },
];

export const allGrammarPoints: GrammarPoint[] = [
  ...hsk1Grammar,
  ...hsk2Grammar,
  ...hsk3Grammar,
  ...hsk4Grammar,
];
