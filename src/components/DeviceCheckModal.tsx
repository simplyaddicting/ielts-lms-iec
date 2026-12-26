import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Mic,
  Headphones,
  Volume2,
  CheckCircle2,
  AlertTriangle,
  X,
  Square,
  Play,
  SlidersHorizontal
} from 'lucide-react';

interface DeviceCheckModalProps {
  open: boolean;
  requireMic?: boolean;
  requireSpeaker?: boolean;
  examTitle?: string;
  onClose: () => void;
  onProceed?: () => void;
}

export const PREFERRED_MIC_KEY = 'ielts_preferred_mic_id';
export const SESSION_AUDIO_CHECKED_KEY = 'ielts_device_checked_audio';
export const SESSION_MIC_CHECKED_KEY = 'ielts_device_checked_mic';

export const DeviceCheckModal: React.FC<DeviceCheckModalProps> = ({
  open,
  requireMic = true,
  requireSpeaker = true,
  examTitle,
  onClose,
  onProceed
}) => {
  const [speakerTested, setSpeakerTested] = useState(
    () => sessionStorage.getItem(SESSION_AUDIO_CHECKED_KEY) === '1'
  );
  const [speakerPlaying, setSpeakerPlaying] = useState(false);

  const [mics, setMics] = useState<MediaDeviceInfo[]>([]);
  const [selectedMicId, setSelectedMicId] = useState<string>(
    () => localStorage.getItem(PREFERRED_MIC_KEY) || ''
  );
  const [micActive, setMicActive] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [micVerified, setMicVerified] = useState(
    () => sessionStorage.getItem(SESSION_MIC_CHECKED_KEY) === '1'
  );
  const [micError, setMicError] = useState('');

  // Optional 3s test recording playback
  const [testRecording, setTestRecording] = useState(false);
  const [testAudioUrl, setTestAudioUrl] = useState<string | null>(null);

  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);

  const cleanupMic = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      try {
        recorderRef.current.stop();
      } catch {
        // ignore
      }
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setMicActive(false);
    setMicLevel(0);
    setTestRecording(false);
  };

  useEffect(() => {
    if (!open) {
      cleanupMic();
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      return;
    }
    // Load available audio input devices
    if (navigator.mediaDevices?.enumerateDevices) {
      navigator.mediaDevices
        .enumerateDevices()
        .then((list) => {
          const audioInputs = list.filter((d) => d.kind === 'audioinput');
          setMics(audioInputs);
        })
        .catch(() => {});
    }
    return () => {
      cleanupMic();
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    };
  }, [open]);

  if (!open) return null;

  const playTestSound = () => {
    setSpeakerPlaying(true);
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        const freqs = [440, 554.37, 659.25];
        freqs.forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.value = freq;
          gain.gain.setValueAtTime(0.1, ctx.currentTime + idx * 0.14);
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.14 + 0.25);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(ctx.currentTime + idx * 0.14);
          osc.stop(ctx.currentTime + idx * 0.14 + 0.26);
        });
      }
    } catch {
      // ignore
    }

    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(
        'Audio check. If you can hear this voice clearly, your headphones or speakers are ready.'
      );
      u.lang = 'en-GB';
      u.rate = 0.96;
      u.onend = () => setSpeakerPlaying(false);
      u.onerror = () => setSpeakerPlaying(false);
      window.speechSynthesis.speak(u);
    } else {
      globalThis.setTimeout(() => setSpeakerPlaying(false), 900);
    }
  };

  const confirmSpeaker = () => {
    setSpeakerTested(true);
    sessionStorage.setItem(SESSION_AUDIO_CHECKED_KEY, '1');
  };

  const startMicCheck = async (deviceIdOverride?: string) => {
    cleanupMic();
    setMicError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setMicError('Trình duyệt hiện tại không hỗ trợ truy cập Micro.');
      return;
    }
    try {
      const targetId = deviceIdOverride !== undefined ? deviceIdOverride : selectedMicId;
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: targetId ? { deviceId: { ideal: targetId } } : true
      });
      streamRef.current = stream;
      setMicActive(true);

      // Refresh labeled mic list after permission granted
      const devices = await navigator.mediaDevices.enumerateDevices();
      const inputs = devices.filter((d) => d.kind === 'audioinput');
      setMics(inputs);
      const activeTrackId = stream.getAudioTracks()[0]?.getSettings()?.deviceId || targetId;
      if (activeTrackId) {
        setSelectedMicId(activeTrackId);
        localStorage.setItem(PREFERRED_MIC_KEY, activeTrackId);
      }

      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);

      const data = new Uint8Array(analyser.frequencyBinCount);
      const tick = () => {
        analyser.getByteTimeDomainData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) {
          const norm = (data[i] - 128) / 128;
          sum += norm * norm;
        }
        const rms = Math.sqrt(sum / data.length);
        const pct = Math.min(100, Math.round(rms * 380));
        setMicLevel(pct);
        if (pct >= 12) {
          setMicVerified(true);
          sessionStorage.setItem(SESSION_MIC_CHECKED_KEY, '1');
        }
        rafRef.current = requestAnimationFrame(tick);
      };
      tick();
    } catch {
      setMicError(
        'Không mở được Micro. Vui lòng bấm biểu tượng ổ khóa trên thanh địa chỉ trình duyệt để cấp quyền Micro rồi thử lại.'
      );
    }
  };

  const recordSampleClip = () => {
    if (!streamRef.current) return;
    setTestRecording(true);
    if (testAudioUrl) {
      URL.revokeObjectURL(testAudioUrl);
      setTestAudioUrl(null);
    }
    const chunks: Blob[] = [];
    const rec = new MediaRecorder(streamRef.current);
    recorderRef.current = rec;
    rec.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };
    rec.onstop = () => {
      const blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' });
      setTestAudioUrl(URL.createObjectURL(blob));
      setTestRecording(false);
      setMicVerified(true);
      sessionStorage.setItem(SESSION_MIC_CHECKED_KEY, '1');
    };
    rec.start();
    window.setTimeout(() => {
      if (rec.state !== 'inactive') rec.stop();
    }, 3000);
  };

  const readyToStart =
    (!requireSpeaker || speakerTested) && (!requireMic || micVerified);

  return createPortal(
    <div className="fixed inset-0 z-[95] bg-[#1F1B16]/50 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div className="w-full max-w-lg rounded-2xl bg-[#FDFBF7] border border-[#1F1B16]/[0.1] shadow-floating overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 bg-[#F7F4EE] border-b border-[#1F1B16]/[0.08] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-[#EFE9DF] text-[#5B21B6] flex items-center justify-center shrink-0">
              <SlidersHorizontal className="w-4 h-4" strokeWidth={1.5} />
            </div>
            <div className="min-w-0">
              <h3 className="text-[15px] font-medium text-[#1F1B16] truncate">
                {examTitle ? 'Kiểm tra thiết bị trước khi vào thi' : 'Cài đặt & Kiểm tra Mic / Tai nghe'}
              </h3>
              {examTitle && (
                <p className="text-[12px] text-[#5E554A] truncate">{examTitle}</p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              cleanupMic();
              onClose();
            }}
            className="p-1.5 rounded-lg text-[#7B7266] hover:bg-[#EFE9DF] hover:text-[#1F1B16]"
            aria-label="Đóng"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5">
          {/* Step 1: Speaker / Headphone Check */}
          {requireSpeaker && (
            <div className="rounded-xl bg-[#F7F4EE] border border-[#1F1B16]/[0.08] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[14px] font-medium text-[#1F1B16]">
                  <Headphones className="w-4 h-4 text-[#5B21B6]" strokeWidth={1.5} />
                  <span>1. Kiểm tra Tai nghe / Loa</span>
                </div>
                {speakerTested && (
                  <span className="inline-flex items-center gap-1 text-[12px] font-medium text-[#15803D]">
                    <CheckCircle2 className="w-4 h-4" /> Đã kiểm tra
                  </span>
                )}
              </div>
              <p className="text-[12px] text-[#5E554A] leading-relaxed">
                Bấm nút nghe thử để đảm bảo tai nghe hoặc loa của bạn nghe rõ giọng giám khảo và bài nghe.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={playTestSound}
                  className="h-9 px-3.5 rounded-lg bg-[#FDFBF7] hover:bg-[#EFE9DF] border border-[#1F1B16]/[0.12] text-[12px] font-medium text-[#1F1B16] inline-flex items-center gap-1.5 transition-colors"
                >
                  <Volume2 className="w-4 h-4 text-[#5B21B6]" strokeWidth={1.5} />
                  {speakerPlaying ? 'Đang phát âm thanh mẫu...' : 'Phát âm thanh kiểm tra'}
                </button>
                <button
                  type="button"
                  onClick={confirmSpeaker}
                  className={`h-9 px-3.5 rounded-lg text-[12px] font-medium transition-colors ${
                    speakerTested
                      ? 'bg-[#15803D] text-white'
                      : 'bg-[#EFE9DF] hover:bg-[#E5DDD0] text-[#1F1B16]'
                  }`}
                >
                  {speakerTested ? '✓ Đã nghe rõ' : 'Tôi nghe rõ'}
                </button>
              </div>
            </div>
          )}

          {/* Step 2: Microphone Check */}
          {requireMic && (
            <div className="rounded-xl bg-[#F7F4EE] border border-[#1F1B16]/[0.08] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[14px] font-medium text-[#1F1B16]">
                  <Mic className="w-4 h-4 text-[#5B21B6]" strokeWidth={1.5} />
                  <span>{requireSpeaker ? '2.' : '1.'} Kiểm tra Micro đầu vào</span>
                </div>
                {micVerified && (
                  <span className="inline-flex items-center gap-1 text-[12px] font-medium text-[#15803D]">
                    <CheckCircle2 className="w-4 h-4" /> Mic hoạt động tốt
                  </span>
                )}
              </div>

              {mics.length > 0 && (
                <div>
                  <label className="block text-[11px] font-medium text-[#5E554A] mb-1">
                    Chọn nguồn Micro đầu vào
                  </label>
                  <select
                    value={selectedMicId}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setSelectedMicId(nextId);
                      localStorage.setItem(PREFERRED_MIC_KEY, nextId);
                      if (micActive) void startMicCheck(nextId);
                    }}
                    className="w-full h-9 rounded-lg bg-[#FDFBF7] border border-[#1F1B16]/[0.12] px-3 text-[12px] text-[#1F1B16]"
                  >
                    <option value="">Micro mặc định của hệ thống</option>
                    {mics.map((d, i) => (
                      <option key={d.deviceId || i} value={d.deviceId}>
                        {d.label || `Microphone ${i + 1}`}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2">
                {!micActive ? (
                  <button
                    type="button"
                    onClick={() => void startMicCheck()}
                    className="h-9 px-3.5 rounded-lg bg-[#5B21B6] hover:bg-[#4C1D95] text-white text-[12px] font-medium inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Mic className="w-4 h-4" strokeWidth={1.5} /> Bật kiểm tra Micro
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={cleanupMic}
                      className="h-9 px-3.5 rounded-lg bg-[#EFE9DF] hover:bg-[#E5DDD0] text-[#1F1B16] text-[12px] font-medium inline-flex items-center gap-1.5"
                    >
                      <Square className="w-3.5 h-3.5" /> Tắt Mic
                    </button>
                    <button
                      type="button"
                      disabled={testRecording}
                      onClick={recordSampleClip}
                      className="h-9 px-3.5 rounded-lg bg-[#FDFBF7] hover:bg-[#EFE9DF] border border-[#1F1B16]/[0.12] text-[#1F1B16] text-[12px] font-medium inline-flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <Play className="w-3.5 h-3.5 text-[#5B21B6]" />
                      {testRecording ? 'Đang thu 3 giây...' : 'Thu thử 3 giây & nghe lại'}
                    </button>
                  </>
                )}
              </div>

              {micActive && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] text-[#5E554A]">
                    <span>Hãy nói thử “Hello, testing my microphone”...</span>
                    <span className="font-mono tabular-nums">{micLevel}%</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-[#EFE9DF] overflow-hidden border border-[#1F1B16]/[0.06]">
                    <div
                      className={`h-full rounded-full transition-[width] duration-75 ${
                        micLevel >= 12 ? 'bg-[#15803D]' : 'bg-[#7B7266]'
                      }`}
                      style={{ width: `${Math.max(4, micLevel)}%` }}
                    />
                  </div>
                </div>
              )}

              {testAudioUrl && (
                <div className="pt-1 space-y-1">
                  <div className="text-[11px] font-medium text-[#5E554A]">Nghe lại bản thu thử:</div>
                  <audio src={testAudioUrl} controls className="w-full h-9" />
                </div>
              )}

              {micError && (
                <div className="rounded-lg bg-[#FEF2F2] border border-[#DC2626]/20 p-3 text-[12px] text-[#991B1B] flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{micError}</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-[#F7F4EE] border-t border-[#1F1B16]/[0.08] flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              cleanupMic();
              onClose();
            }}
            className="h-9 px-4 rounded-lg text-[13px] font-medium text-[#5E554A] hover:bg-[#EFE9DF]"
          >
            Đóng
          </button>

          {onProceed ? (
            <button
              type="button"
              disabled={!readyToStart}
              onClick={() => {
                cleanupMic();
                onProceed();
              }}
              className="h-9 px-5 rounded-lg bg-[#5B21B6] hover:bg-[#4C1D95] text-white text-[13px] font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {readyToStart ? 'Thiết bị sẵn sàng — Vào làm bài' : 'Hoàn tất kiểm tra để vào bài'}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                cleanupMic();
                onClose();
              }}
              className="h-9 px-5 rounded-lg bg-[#5B21B6] hover:bg-[#4C1D95] text-white text-[13px] font-medium transition-colors"
            >
              Lưu cài đặt
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};
