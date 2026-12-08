// Mock dich vu OpenAI-compatible de kiem thu AI roleplay + TTS ma khong can key that.
//
//   POST /v1/chat/completions -> phai JSON { zh, py, vi, note }
//   POST /v1/audio/speech    -> file WAV ngan (tone 440 Hz, 0.4 giay)
const http = require("http");

/** Tao file WAV 16 bit mono 22050 Hz voi mot tone sin. */
function makeWav(seconds = 0.4, freq = 440, sampleRate = 22050) {
  const n = Math.floor(seconds * sampleRate);
  const data = Buffer.alloc(n * 2);
  for (let i = 0; i < n; i++) {
    const v = Math.sin((2 * Math.PI * freq * i) / sampleRate) * 0.3;
    data.writeInt16LE(Math.round(v * 32767), i * 2);
  }
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + data.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(data.length, 40);
  return Buffer.concat([header, data]);
}

const server = http.createServer((req, res) => {
  if (req.method === "POST" && req.url.includes("/chat/completions")) {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      const payload = JSON.parse(body || "{}");
      const system = (payload.messages || []).find((m) => m.role === "system");
      const last = [...(payload.messages || [])].reverse().find((m) => m.role === "user");
      console.log("[mock] system:", (system && system.content || "").slice(0, 80));
      console.log("[mock] user:", last && last.content);
      const reply = {
        zh: "你好，请问需要什么帮助吗？",
        py: "Nǐ hǎo, qǐngwèn xūyào shénme bāngzhù ma?",
        vi: "Xin chào, bạn cần tôi giúp gì ạ?",
        note: "Dùng 请问 để mở đầu câu hỏi lịch sự.",
      };
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(
        JSON.stringify({
          choices: [{ message: { content: JSON.stringify(reply) } }],
        }),
      );
    });
    return;
  }

  if (req.method === "POST" && req.url.includes("/audio/speech")) {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      const payload = JSON.parse(body || "{}");
      console.log("[mock] tts:", payload.input, "| voice:", payload.voice);
      res.writeHead(200, { "Content-Type": "audio/wav" });
      res.end(makeWav());
    });
    return;
  }

  res.writeHead(200, { "Content-Type": "application/json" });
  res.end(JSON.stringify({ text: "" }));
});

server.listen(3999, () => console.log("mock llm on :3999"));
