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

function roundIeltsBand(val: unknown): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return 5.5;
  return Math.round(Math.max(0, Math.min(9, num)) * 2) / 2;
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

const SYSTEM_PROMPT = `You are an expert IELTS Writing tutor specializing in academic paraphrasing for Vietnamese learners.
Evaluate the student's paraphrase of an IELTS Writing prompt.

Check carefully:
1. Meaning Preservation: Did the student keep the exact core meaning without distorting or dropping key details?
2. Lexical Naturalness: Did they avoid awkward word-by-word thesaurus swaps or wrong collocations?
3. Grammatical Accuracy & Structural Variety: Did they change sentence structure cleanly without grammar mistakes?
4. Write all feedback and explanations in clear, concise, encouraging Vietnamese. Keep English sentences in English.

Return ONLY valid JSON with this exact schema:
{
  "scoreOutOf10": 7.5,
  "estimatedBand": 7.0,
  "meaningPreserved": true,
  "feedbackVi": "Nhận xét tổng quan ngắn gọn bằng tiếng Việt...",
  "issues": [
    {
      "original": "cụm từ chưa ổn trong câu học viên",
      "fix": "cụm từ sửa lại tự nhiên hơn",
      "reasonVi": "lý do ngắn gọn bằng tiếng Việt"
    }
  ],
  "improvedFromYours": "Một câu nâng cấp Band 8.0 viết lại dựa sát trên chính câu của học viên",
  "alternativeBand8": "Một cách paraphrase học thuật tự nhiên khác ở mức Band 8.0+"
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
        'Chưa cấu hình GEMINI_API_KEY trên Vercel (Settings -> Environment Variables).'
    });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    const {
      taskNumber = 2,
      category = '',
      originalPrompt = '',
      userParaphrase = ''
    } = body;

    const cleanUser = String(userParaphrase || '').trim();
    if (cleanUser.length < 10) {
      return res.status(400).json({ error: 'Câu Paraphrase quá ngắn để AI nhận xét.' });
    }

    const userText = [
      `IELTS WRITING TASK ${taskNumber} (${category})`,
      `ORIGINAL PROMPT:\n"${originalPrompt}"`,
      `STUDENT PARAPHRASE:\n"${cleanUser}"`
    ].join('\n\n');

    const initialModels = Array.from(
      new Set(
        [
          process.env.AI_FAST_MODEL,
          'gemini-3.5-flash-lite',
          'gemini-3.8-flash',
          'gemini-3.1-flash-lite'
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
              (n.includes('2.5') ? 5 : 0);
            return score(b) - score(a);
          })
          .slice(0, 4);
      } catch {
        return [];
      }
    };

    const tryModel = async (model: string): Promise<{ parsed?: any; error?: string }> => {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        model
      )}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 14000);
      try {
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: ctrl.signal,
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
            contents: [{ role: 'user', parts: [{ text: userText }] }],
            generationConfig: {
              temperature: 0.25,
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
        if (e?.name === 'AbortError') return { error: `${model}: Timeout` };
        return { error: `${model}: ${e?.message || 'Lỗi mạng'}` };
      }
    };

    let parsed: any = null;
    let modelUsed = '';
    const errors: string[] = [];
    const tried = new Set<string>();

    for (const model of initialModels) {
      tried.add(model);
      const resTry = await tryModel(model);
      if (resTry.parsed) {
        parsed = resTry.parsed;
        modelUsed = model;
        break;
      }
      if (resTry.error) errors.push(resTry.error);
    }

    if (!parsed) {
      const liveModels = await discoverLiveModels();
      for (const model of liveModels) {
        if (tried.has(model)) continue;
        tried.add(model);
        const resTry = await tryModel(model);
        if (resTry.parsed) {
          parsed = resTry.parsed;
          modelUsed = model;
          break;
        }
        if (resTry.error) errors.push(resTry.error);
      }
    }

    if (!parsed) {
      return res.status(502).json({
        error: errors.slice(0, 3).join(' | ') || 'Không thể kết nối tới Gemini API.'
      });
    }

    const rawScore = Number(parsed?.scoreOutOf10 ?? 6.5);
    const scoreOutOf10 = Math.max(0, Math.min(10, Math.round(rawScore * 2) / 2));

    return res.status(200).json({
      scoreOutOf10,
      estimatedBand: roundIeltsBand(parsed?.estimatedBand ?? 6.5),
      meaningPreserved: Boolean(parsed?.meaningPreserved),
      modelUsed,
      feedbackVi: String(parsed?.feedbackVi || ''),
      issues: Array.isArray(parsed?.issues)
        ? parsed.issues
            .filter((i: any) => i?.original && i?.fix)
            .map((i: any) => ({
              original: String(i.original),
              fix: String(i.fix),
              reasonVi: String(i.reasonVi || '')
            }))
        : [],
      improvedFromYours: String(parsed?.improvedFromYours || ''),
      alternativeBand8: String(parsed?.alternativeBand8 || '')
    });
  } catch (err: any) {
    return res.status(500).json({
      error: err?.message || 'Không thể kết nối AI nhận xét lúc này.'
    });
  }
}
