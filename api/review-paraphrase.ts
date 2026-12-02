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

    const modelsToTry = Array.from(
      new Set([
        process.env.AI_FAST_MODEL || 'gemini-2.5-flash',
        'gemini-2.0-flash'
      ])
    );

    let parsed: any = null;
    let modelUsed = '';
    let lastError = 'Không thể kết nối tới Gemini API.';

    for (const model of modelsToTry) {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        model
      )}:generateContent?key=${encodeURIComponent(apiKey)}`;

      try {
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
            contents: [{ role: 'user', parts: [{ text: userText }] }],
            generationConfig: {
              temperature: 0.25,
              responseMimeType: 'application/json'
            }
          })
        });

        const payload: any = await response.json().catch(() => ({}));
        if (!response.ok) {
          lastError = `${model}: ${payload?.error?.message || `HTTP ${response.status}`}`;
          if ([400, 404, 429, 500, 503].includes(response.status)) continue;
          throw new Error(lastError);
        }

        const text: string =
          payload?.candidates?.[0]?.content?.parts
            ?.map((p: any) => p?.text || '')
            .join('') || '';
        if (!text) {
          lastError = `${model}: Phản hồi rỗng từ AI.`;
          continue;
        }
        parsed = extractJson(text);
        modelUsed = model;
        break;
      } catch (e: any) {
        lastError = e?.message || lastError;
      }
    }

    if (!parsed) {
      return res.status(502).json({ error: lastError });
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
