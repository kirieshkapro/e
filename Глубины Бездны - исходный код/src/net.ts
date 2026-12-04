// P2P-мультиплеер через WebRTC: серверы не нужны.
// Р ежим «Локальная сеть» работает поверх Radmin VPN вЂ” оба компьютера
// видят друг друга как в одной сети и соединяются напрямую.
// Р ежим «Интернет» добавляет публичный STUN-сервер (запасной вариант).

export type NetRole = "host" | "guest";

const enc = (o: unknown) => btoa(unescape(encodeURIComponent(JSON.stringify(o))));
const dec = <T>(s: string): T => JSON.parse(decodeURIComponent(escape(atob(s.trim())))) as T;

const RELIABLE = new Set(["floor", "room", "pick", "hello", "bye"]);

type SdpMsg = { t: string; s: string };

export class Net {
  pc: RTCPeerConnection;
  role: NetRole;
  dc: RTCDataChannel | null = null;
  du: RTCDataChannel | null = null;
  open = false;
  onOpen: () => void = () => {};
  onClose: () => void = () => {};
  onMessage: (m: Record<string, unknown>) => void = () => {};

  private constructor(role: NetRole, pc: RTCPeerConnection) {
    this.role = role;
    this.pc = pc;
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === "connected" && !this.open) {
        this.open = true;
        this.onOpen();
      }
      if (pc.connectionState === "failed" || pc.connectionState === "disconnected" || pc.connectionState === "closed") {
        if (this.open) {
          this.open = false;
          this.onClose();
        }
      }
    };
  }

  private wire(dc: RTCDataChannel) {
    dc.onmessage = (e) => {
      try {
        this.onMessage(JSON.parse(String(e.data)) as Record<string, unknown>);
      } catch {
        // игнорируем битые пакеты
      }
    };
  }

  send(m: Record<string, unknown> & { t: string }) {
    const data = JSON.stringify(m);
    const ch = RELIABLE.has(m.t) ? this.dc : this.du;
    if (ch && ch.readyState === "open") {
      if (ch.bufferedAmount > 120000) return;
      try {
        ch.send(data);
      } catch {
        // канал закрылся
      }
    }
  }

  close() {
    try {
      this.du?.close();
      this.dc?.close();
      this.pc.close();
    } catch {
      // уже закрыт
    }
    this.open = false;
  }

  private static ice(stun: boolean): RTCConfiguration {
    return stun ? { iceServers: [{ urls: "stun:stun.l.google.com:19302" }] } : { iceServers: [] };
  }

  private static gathered(pc: RTCPeerConnection): Promise<void> {
    return new Promise((res) => {
      if (pc.iceGatheringState === "complete") return res();
      const to = window.setTimeout(res, 4000);
      pc.addEventListener("icegatheringstatechange", () => {
        if (pc.iceGatheringState === "complete") {
          window.clearTimeout(to);
          res();
        }
      });
    });
  }

  static async createHost(stun: boolean): Promise<{ net: Net; code: string }> {
    const pc = new RTCPeerConnection(Net.ice(stun));
    const net = new Net("host", pc);
    const dc = pc.createDataChannel("ctrl");
    net.wire(dc);
    net.dc = dc;
    const du = pc.createDataChannel("state", { ordered: false, maxRetransmits: 0 });
    net.wire(du);
    net.du = du;
    await pc.setLocalDescription(await pc.createOffer());
    await Net.gathered(pc);
    const code = enc({ t: "o", s: pc.localDescription?.sdp ?? "" });
    return { net, code };
  }

  static async joinWithOffer(code: string, stun: boolean): Promise<{ net: Net; answer: string }> {
    const msg = dec<SdpMsg>(code);
    if (!msg || typeof msg.s !== "string" || !msg.s) throw new Error("Некорректный код приглашения");
    const pc = new RTCPeerConnection(Net.ice(stun));
    const net = new Net("guest", pc);
    pc.ondatachannel = (e) => {
      const dc = e.channel;
      net.wire(dc);
      if (dc.label === "state") net.du = dc;
      else net.dc = dc;
    };
    await pc.setRemoteDescription({ type: "offer", sdp: msg.s });
    await pc.setLocalDescription(await pc.createAnswer());
    await Net.gathered(pc);
    return { net, answer: enc({ t: "a", s: pc.localDescription?.sdp ?? "" }) };
  }

  static async acceptAnswer(net: Net, answerCode: string): Promise<void> {
    const msg = dec<SdpMsg>(answerCode);
    if (!msg || typeof msg.s !== "string" || !msg.s) throw new Error("Некорректный код ответа");
    await net.pc.setRemoteDescription({ type: "answer", sdp: msg.s });
  }
}