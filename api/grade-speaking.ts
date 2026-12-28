interface VercelReq {
  method?: string;
  body?: any;
}

interface VercelRes {
  status: (code: number) => VercelRes;
  json: (data: any) => void;
  setHeader: (name: string, value: string) => void;
  end: () => void;
}

function roundWholeBand(val: unknown): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return 5;
  return Math.max(0, Math.min(9, Math.round(num)));
}

function calcIeltsOverall(a: number, b: number, c: number, d: number): number {
  const scores = [a, b, c, d];
  const total = scores.reduce((sum, score) => sum + score, 0);
  const avg = total / 4;
  const lowerHalfBand = Math.floor(avg * 2) / 2;

  // On exact quarter-band ties, follow the majority when three criteria agree.
  // A lone low score rounds up; a lone high score rounds down.
  if (total % 2 !== 0) {
    const majorityBand = scores.find(
      (score) => scores.filter((candidate) => candidate === score).length === 3
    );
    if (majorityBand !== undefined) {
      const outlier = scores.find((score) => score !== majorityBand)!;
      return outlier > majorityBand ? lowerHalfBand : lowerHalfBand + 0.5;
    }
  }

  // IELTS rounds .25 and .75 averages up when there is no 3-to-1 majority.
  return Math.round(avg * 2) / 2;
}

function extractJson(raw: string): any {
  const trimmed = raw.trim();
  const fence = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  const candidate = fence ? fence[1].trim() : trimmed;
  try {
    return JSON.parse(candidate);
  } catch {
    const first = candidate.indexOf('{');
    const last = candidate.lastIndexOf('}');
    if (first >= 0 && last > first) {
      return JSON.parse(candidate.slice(first, last + 1));
    }
    throw new Error('AI trả về định dạng JSON không hợp lệ.');
  }
}

const SYSTEM_PROMPT = `You are a certified, strict, experienced IELTS Speaking Examiner (British Council / IDP standard).
You are listening DIRECTLY to the candidate's audio recording. Evaluate BOTH the audio delivery (fluency, pauses, intonation, word stress, final consonants, vowel/consonant clarity) AND the spoken language content.

Evaluate strictly according to official IELTS Speaking Band Descriptors:
1. Fluency & Coherence (FC)
2. Lexical Resource (LR)
3. Grammatical Range & Accuracy (GRA)
4. Pronunciation (PR)

STRICT RULES:
1. WHOLE BANDS ONLY FOR CRITERIA: Each of the 4 criteria MUST be an INTEGER whole number from 0 to 9 (e.g., 5, 6, 7, 8). NEVER award half-bands like 6.5 or 7.5 for individual criteria.
2. STRICT CALIBRATION (NO INFLATION): Be realistic like an official examiner. If the recording is silent, mostly noise, or only 1-2 words, give Band 0-3 and explain clearly. If a Part 2 answer is under 45 seconds, penalize FC appropriately.
3. TRANSCRIPTION: Transcribe accurately what the candidate actually said (including noticeable hesitations like "uhm/ah" if frequent).
4. PRONUNCIATION & WORD-LEVEL STRESS ANALYSIS FROM AUDIO: Listen closely for dropped ending sounds (-s, -ed, -t, -d), flat/monotone intonation, misplaced word stress, or unclear phonemes typical for Vietnamese speakers.
   - Provide "wordAnalysis": analyze the spoken words in transcript order (for very long Part 2 speeches over 70 words, analyze the most representative ~60–70 words preserving full sentence context, prioritizing all content words and any mispronounced words). For EVERY entry include:
     * "word": exact spoken word
     * "ipa": British English IPA (e.g. "/ɪnˈvaɪ.rən.mənt/")
     * "stress": syllable breakdown with stressed syllable in CAPS for multi-syllable words (e.g. "in-VI-ron-ment", or single syllable as-is)
     * "status": "good" (clear & accurate), "minor" (slightly unclear vowel/ending or weak stress), or "error" (wrong stress, dropped key consonant, or hard to understand)
     * "noteVi": concise Vietnamese note when status is "minor" or "error" (empty string when "good")
   - Also provide "pronunciationNotes" summarizing the top 3-5 recurring pronunciation/stress patterns.
5. Write all explanations, summaries, pronunciation tips, and action plans in clear, encouraging Vietnamese. Keep English transcript, corrections, and upgraded answer in natural English.
6. Return ONLY valid JSON matching this exact schema:
{
  "transcript": "Verbatim transcript of what the candidate said in English...",
  "criteria": {
    "fluencyCoherence": {
      "band": 6,
      "commentVi": "Nhận xét chi tiết về tốc độ nói, độ trôi chảy, ngập ngừng và cách nối ý...",
      "strengths": ["Điểm mạnh 1"],
      "weaknesses": ["Điểm cần cải thiện 1"]
    },
    "lexicalResource": { "band": 6, "commentVi": "...", "strengths": ["..."], "weaknesses": ["..."] },
    "grammaticalRange": { "band": 6, "commentVi": "...", "strengths": ["..."], "weaknesses": ["..."] },
    "pronunciation": { "band": 6, "commentVi": "Nhận xét trực tiếp về ngữ điệu, trọng âm, âm đuôi từ bản ghi âm...", "strengths": ["..."], "weaknesses": ["..."] }
  },
  "overallSummaryVi": "Nhận xét tổng quan 2-3 câu bằng tiếng Việt...",
  "actionPlanVi": ["Việc ưu tiên cải thiện 1", "Việc ưu tiên cải thiện 2", "Việc ưu tiên cải thiện 3"],
  "pronunciationNotes": [
    {
      "wordOrPhrase": "environment / worked / ...",
      "issueVi": "Mô tả lỗi phát âm hoặc trọng âm/ngữ điệu nghe được trong audio",
      "tipVi": "Mẹo chỉnh khẩu hình / trọng âm dễ áp dụng"
    }
  ],
  "wordAnalysis": [
    {
      "word": "environment",
      "ipa": "/ɪnˈvaɪ.rən.mənt/",
      "stress": "in-VI-ron-ment",
      "status": "error",
      "noteVi": "Nhấn trọng âm vào âm tiết thứ 2 (VI), bật rõ âm cuối /t/"
    }
  ],
  "corrections": [
    {
      "original": "Exact spoken sentence/phrase with grammar or vocab issue",
      "improved": "Natural spoken Band 7.5-8.0 version in English",
      "issueVi": "Giải thích ngắn gọn bằng tiếng Việt"
    }
  ],
  "upgradedAnswer": "A natural, spoken-style Band 8.0+ version built directly from the candidate's own ideas."
}`;

export default async function handler(req: VercelReq, res: VercelRes) {
  if (req.method === 'OPTIONS') {
    res.setHeader('Allow', 'POST, OPTIONS');
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({
      error:
        'Chưa cấu hình biến GEMINI_API_KEY trên Vercel (Settings -> Environment Variables).'
    });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    const {
      partNumber = 1,
      topicTitle = '',
      question = '',
      cueBullets = [],
      audioBase64 = '',
      audioMimeType = 'audio/webm',
      durationSeconds = 0
    } = body;

    if (!audioBase64 || typeof audioBase64 !== 'string' || audioBase64.length < 200) {
      return res.status(400).json({
        error: 'Bản ghi âm quá ngắn hoặc trống. Vui lòng ghi âm câu trả lời trước khi chấm.'
      });
    }

    const cleanMime = String(audioMimeType || 'audio/webm').split(';')[0].trim();

    const promptText = [
      `IELTS SPEAKING PART ${partNumber}`,
      `TOPIC: ${topicTitle}`,
      `EXAMINER QUESTION: ${question}`,
      Array.isArray(cueBullets) && cueBullets.length > 0
        ? `CUE CARD BULLETS:\n${cueBullets.map((b: string) => `- ${b}`).join('\n')}`
        : '',
      `RECORDING DURATION: ${Math.round(Number(durationSeconds) || 0)} seconds`,
      'Listen carefully to the attached audio recording and return the strict JSON evaluation.'
    ]
      .filter(Boolean)
      .join('\n');

    const parts = [
      {
        inlineData: {
          mimeType: cleanMime,
          data: audioBase64
        }
      },
      { text: promptText }
    ];

    const initialModels = Array.from(
      new Set(
        [
          process.env.AI_SPEAKING_MODEL,
          'gemini-3.5-flash-lite',
          'gemini-3.5-flash',
          'gemini-3.8-flash',
          'gemini-3.1-flash-lite',
          process.env.AI_FAST_MODEL
        ].filter(Boolean) as string[]
      )
    );

    const discoverLiveModels = async (): Promise<string[]> => {
      try {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 5000);
        const listRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`,
          { signal: ctrl.signal }
        );
        clearTimeout(timer);
        if (!listRes.ok) return [];
        const listJson: any = await listRes.json();
        const models: any[] = Array.isArray(listJson?.models) ? listJson.models : [];
        const excluded = [
          'embedding',
          'imagen',
          'veo',
          'tts',
          '-image',
          'live',
          'robotics',
          'computer-use',
          'deep-research',
          'aqa',
          '2.0-flash'
        ];
        return models
          .filter(
            (m) =>
              typeof m?.name === 'string' &&
              m.name.includes('gemini') &&
              !excluded.some((ex) => m.name.toLowerCase().includes(ex)) &&
              Array.isArray(m.supportedGenerationMethods) &&
              m.supportedGenerationMethods.includes('generateContent')
          )
          .map((m) => String(m.name).replace(/^models\//, ''))
          .sort((a, b) => {
            const score = (n: string) =>
              (n.includes('4.') ? 40 : 0) +
              (n.includes('3.') ? 30 : 0) +
              (n.includes('flash') ? 20 : 0) +
              (n.includes('2.5') ? 5 : 0) +
              (n.includes('lite') ? -2 : 0);
            return score(b) - score(a);
          })
          .slice(0, 4);
      } catch {
        return [];
      }
    };

    const tryModel = async (
      model: string,
      timeoutMs: number
    ): Promise<{ parsed?: any; error?: string }> => {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        model
      )}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), timeoutMs);
      try {
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: ctrl.signal,
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
            contents: [{ role: 'user', parts }],
            generationConfig: {
              temperature: 0.2,
              responseMimeType: 'application/json'
            }
          })
        });
        clearTimeout(timer);
        const payload: any = await response.json().catch(() => ({}));
        if (!response.ok) {
          return { error: `${model}: ${payload?.error?.message || `HTTP ${response.status}`}` };
        }
        const text: string =
          payload?.candidates?.[0]?.content?.parts
            ?.map((p: any) => p?.text || '')
            .join('') || '';
        if (!text) return { error: `${model}: Phản hồi rỗng từ AI.` };
        return { parsed: extractJson(text) };
      } catch (e: any) {
        clearTimeout(timer);
        if (e?.name === 'AbortError') return { error: `${model}: Quá thời gian phản hồi (timeout)` };
        return { error: `${model}: ${e?.message || 'Lỗi mạng'}` };
      }
    };

    let parsed: any = null;
    let modelUsed = '';
    const errors: string[] = [];
    const tried = new Set<string>();

    for (const model of initialModels) {
      tried.add(model);
      const isPrimary =
        model === process.env.AI_SPEAKING_MODEL ||
        model === 'gemini-3.5-flash-lite' ||
        model === 'gemini-3.5-flash';
      const r = await tryModel(model, isPrimary ? 28000 : 18000);
      if (r.parsed) {
        parsed = r.parsed;
        modelUsed = model;
        break;
      }
      if (r.error) errors.push(r.error);
    }

    if (!parsed) {
      const liveModels = await discoverLiveModels();
      for (const model of liveModels) {
        if (tried.has(model)) continue;
        tried.add(model);
        const r = await tryModel(model, 24000);
        if (r.parsed) {
          parsed = r.parsed;
          modelUsed = model;
          break;
        }
        if (r.error) errors.push(r.error);
      }
    }

    if (!parsed) {
      return res.status(502).json({
        error: errors.slice(0, 3).join(' | ') || 'Không thể kết nối AI chấm Speaking.'
      });
    }

    const c = parsed?.criteria || {};
    const norm = (obj: any) => ({
      band: roundWholeBand(obj?.band ?? 5),
      commentVi: String(obj?.commentVi || 'Chưa có nhận xét chi tiết.'),
      strengths: Array.isArray(obj?.strengths) ? obj.strengths.map(String) : [],
      weaknesses: Array.isArray(obj?.weaknesses) ? obj.weaknesses.map(String) : []
    });

    const fluencyCoherence = norm(c.fluencyCoherence);
    const lexicalResource = norm(c.lexicalResource);
    const grammaticalRange = norm(c.grammaticalRange);
    const pronunciation = norm(c.pronunciation);

    const overallBand = calcIeltsOverall(
      fluencyCoherence.band,
      lexicalResource.band,
      grammaticalRange.band,
      pronunciation.band
    );

    const pronunciationNotes = Array.isArray(parsed?.pronunciationNotes)
      ? parsed.pronunciationNotes
          .filter((n: any) => n?.wordOrPhrase)
          .map((n: any) => ({
            wordOrPhrase: String(n.wordOrPhrase),
            issueVi: String(n.issueVi || ''),
            tipVi: String(n.tipVi || '')
          }))
      : [];

    const wordAnalysis = Array.isArray(parsed?.wordAnalysis)
      ? parsed.wordAnalysis
          .filter((w: any) => w?.word)
          .map((w: any) => {
            const rawStatus = String(w.status || 'good').toLowerCase();
            const status: 'good' | 'minor' | 'error' =
              rawStatus === 'error' ? 'error' : rawStatus === 'minor' ? 'minor' : 'good';
            return {
              word: String(w.word),
              ipa: w.ipa ? String(w.ipa) : undefined,
              stress: w.stress ? String(w.stress) : undefined,
              status,
              noteVi: w.noteVi ? String(w.noteVi) : undefined
            };
          })
      : [];

    const corrections = Array.isArray(parsed?.corrections)
      ? parsed.corrections
          .filter((item: any) => item?.original && item?.improved)
          .map((item: any) => ({
            original: String(item.original),
            improved: String(item.improved),
            issueVi: String(item.issueVi || '')
          }))
      : [];

    return res.status(200).json({
      overallBand,
      modelUsed,
      transcript: String(parsed?.transcript || ''),
      criteria: {
        fluencyCoherence,
        lexicalResource,
        grammaticalRange,
        pronunciation
      },
      overallSummaryVi: String(parsed?.overallSummaryVi || ''),
      actionPlanVi: Array.isArray(parsed?.actionPlanVi)
        ? parsed.actionPlanVi.map(String)
        : [],
      pronunciationNotes,
      wordAnalysis,
      corrections,
      upgradedAnswer: String(parsed?.upgradedAnswer || ''),
      gradedAt: new Date().toISOString()
    });
  } catch (err: any) {
    return res.status(500).json({
      error: err?.message || 'Lỗi khi AI chấm Speaking. Vui lòng thử lại.'
    });
  }
}
