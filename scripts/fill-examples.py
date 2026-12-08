# -*- coding: utf-8 -*-
"""Bo sung vi du cho cac tu vung con thieu vi du."""
import re, glob

NEW = {
 "不用谢": '["不用谢", "búyòngxiè", "không cần cảm ơn", "phrase", "不用谢，举手就行。", "Búyòngxiè, jǔshǒu jiù xíng.", "Không cần cảm ơn, giơ tay là được."],',
 "同学": '["同学", "tóngxué", "bạn học / bạn cùng lớp", "noun", "我们都是同学。", "Wǒmen dōu shì tóngxué.", "Chúng tôi đều là bạn cùng lớp."],',
 "便宜": '["便宜", "piányi", "rẻ", "adj", "这个市场的东西很便宜。", "Zhège shìchǎng de dōngxi hěn piányi.", "Hàng ở chợ này rất rẻ."],',
 "喜欢": '["喜欢", "xǐhuan", "thích", "verb", "她喜欢喝中国茶。", "Tā xǐhuan hē Zhōngguó chá.", "Cô ấy thích uống trà Trung Quốc."],',
 "容易": '["容易", "róngyì", "dễ, dễ dàng", "adj", "这个问题不太容易。", "Zhège wèntí bú tài róngyì.", "Câu hỏi này không dễ lắm."],',
 "讨论": '["讨论", "tǎolùn", "thảo luận, bàn bạc", "verb", "我们明天讨论这个问题。", "Wǒmen míngtiān tǎolùn zhège wèntí.", "Mai chúng ta thảo luận vấn đề này."],',
 "已经": '["已经", "yǐjīng", "đã, rồi", "adv", "他已经走了。", "Tā yǐjīng zǒu le.", "Anh ấy đi rồi."],',
 "其实": '["其实", "qíshí", "thực ra", "adv", "其实我也想去。", "Qíshí wǒ yě xiǎng qù.", "Thực ra tôi cũng muốn đi."],',
 "当然": '["当然", "dāngrán", "đương nhiên, tất nhiên", "adv", "当然可以，谢谢。", "Dāngrán kěyǐ, xièxie.", "Đương nhiên được, cảm ơn."],',
 "可能": '["可能", "kěnéng", "có thể, có lẽ", "adv", "他可能明天来。", "Tā kěnéng míngtiān lái.", "Có thể ngày mai anh ấy sẽ đến."],',
 "比如": '["比如", "bǐrú", "ví dụ", "adv", "我喜欢水果，比如苹果和香蕉。", "Wǒ xǐhuan shuǐguǒ, bǐrú píngguǒ hé xiāngjiāo.", "Tôi thích trái cây, ví dụ táo và chuối."],',
 "隐私": '["隐私", "yǐnsī", "quyền riêng tư", "noun", "我们要保护用户隐私。", "Wǒmen yào bǎohù yònghù yǐnsī.", "Chúng ta phải bảo vệ quyền riêng tư của người dùng."],',
 "专利": '["专利", "zhuānlì", "bằng sáng chế", "noun", "公司申请了十项专利。", "Gōngsī shēnqǐng le shí xiàng zhuānlì.", "Công ty đã đăng ký mười bằng sáng chế."],',
 "节约": '["节约", "jiéyuē", "tiết kiệm", "verb", "节约用水人人有责。", "Jiéyuē yòngshuǐ rénrén yǒuzé.", "Tiết kiệm nước là trách nhiệm của mọi người."],',
 "垃圾": '["垃圾", "lājī", "rác, rác thải", "noun", "请把垃圾扔进垃圾桶。", "Qǐng bǎ lājī rēng jìn lājītǒng.", "Xin bỏ rác vào thùng."],',
}

for f in sorted(glob.glob("src/core/data/hsk/level*.ts")):
    lines = open(f, encoding="utf-8").read().split("\n")
    changed = 0
    for i, ln in enumerate(lines):
        m = re.match(r'^\s*\["([^"]+)",.*\],?$', ln)
        if m and m.group(1) in NEW:
            zh = m.group(1)
            indent = ln[: len(ln) - len(ln.lstrip())]
            lines[i] = indent + NEW[zh]
            changed += 1
    open(f, "w", encoding="utf-8").write("\n".join(lines))
    print("%s: %d rows updated" % (f, changed))
