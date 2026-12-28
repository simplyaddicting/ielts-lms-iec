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

interface GeminiPart {
  text?: string;
  inlineData?: { mimeType: string; data: string };
}

function roundWholeBand(val: unknown): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return 5;
  return Math.max(0, Math.min(9, Math.round(num)));
}

function calcIeltsWritingOverall(ta: number, cc: number, lr: number, gra: number): number {
  const scores = [ta, cc, lr, gra];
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

async function imageUrlToInlinePart(imageUrl?: string): Promise<GeminiPart | null> {
  if (!imageUrl || typeof imageUrl !== 'string') return null;
  const dataMatch = imageUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (dataMatch) {
    return { inlineData: { mimeType: dataMatch[1], data: dataMatch[2] } };
  }
  if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
    try {
      const resp = await fetch(imageUrl);
      if (!resp.ok) return null;
      const contentType = resp.headers.get('content-type') || 'image/png';
      const arrayBuf = await resp.arrayBuffer();
      const base64 = Buffer.from(arrayBuf).toString('base64');
      return { inlineData: { mimeType: contentType.split(';')[0], data: base64 } };
    } catch {
      return null;
    }
  }
  return null;
}

const SYSTEM_PROMPT = `You are a certified, strict, experienced IELTS Writing Examiner (British Council / IDP standard).
Evaluate the candidate's IELTS Writing essay strictly according to the official IELTS Public Band Descriptors:
- For Task 1: Task Achievement (TA), Coherence & Cohesion (CC), Lexical Resource (LR), Grammatical Range & Accuracy (GRA).
- For Task 2: Task Response (TR), Coherence & Cohesion (CC), Lexical Resource (LR), Grammatical Range & Accuracy (GRA).

STRICT RULES:
1. WHOLE BANDS ONLY FOR CRITERIA: Each of the 4 criteria (taskResponse, coherenceCohesion, lexicalResource, grammaticalRange) MUST be an INTEGER whole number from 0 to 9 (e.g., 5, 6, 7, 8). NEVER give half-bands like 6.5 or 7.5 for individual criteria — official IELTS examiners only award whole integers for each criterion.
2. STRICT CALIBRATION (NO SCORE INFLATION): Do NOT flatter or inflate scores. To award Band 7 on a criterion, the essay must meet ALL Band 7 descriptors (e.g., clear overview + well-supported comparisons for TA; varied complex structures with frequent error-free sentences for GRA; natural less-common academic lexis with rare collocation errors for LR). If an essay is good but has minor repetition, basic structures, or occasional awkwardness, award Band 6 (not 7).
3. Check word count strictly: if Task 1 < 150 words or Task 2 < 250 words, cap TA/TR at Band 5.
4. For Task 1, if chart data or a chart image is provided, verify numbers, main trends, comparisons, and whether there is a clear Overview.
5. Quote exact phrases/sentences from the candidate's essay when listing corrections.
6. Write all explanations, comments, summaries, and action plans in clear, natural, academic Vietnamese. Keep English corrections/samples in English.
7. Return ONLY valid JSON matching this exact schema (notice integer bands 6, 7, etc.):
{
  "criteria": {
    "taskResponse": {
      "band": 6,
      "commentVi": "Nhận xét chi tiết bằng tiếng Việt...",
      "strengths": ["Điểm mạnh 1"],
      "weaknesses": ["Điểm cần khắc phục 1"]
    },
    "coherenceCohesion": { "band": 6, "commentVi": "...", "strengths": ["..."], "weaknesses": ["..."] },
    "lexicalResource": { "band": 6, "commentVi": "...", "strengths": ["..."], "weaknesses": ["..."] },
    "grammaticalRange": { "band": 6, "commentVi": "...", "strengths": ["..."], "weaknesses": ["..."] }
  },
  "overallSummaryVi": "Tóm tắt tổng quan trình độ bài viết bằng tiếng Việt (2-4 câu)...",
  "actionPlanVi": ["Ưu tiên 1", "Ưu tiên 2", "Ưu tiên 3"],
  "corrections": [
    {
      "original": "Exact sentence/phrase from student's essay",
      "improved": "Band 7.5-8.0 corrected and upgraded version in English",
      "issueVi": "Giải thích ngắn gọn lỗi sai bằng tiếng Việt",
      "category": "Grammar"
    }
  ],
  "upgradedParagraph": "Rewrite ONE key paragraph based on the student's own ideas upgraded to Band 8.0+ in English."
}
Category must be one of: "Grammar", "Vocabulary", "Coherence", "Task". Provide 4 to 6 high-value corrections.`;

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
      taskNumber = 2,
      category = '',
      promptTitle = '',
      promptBody = '',
      essay = '',
      chartSummary = '',
      chartImageUrl = ''
    } = body;

    const cleanEssay = String(essay || '').trim();
    const wordCount = cleanEssay ? cleanEssay.split(/\s+/).length : 0;

    if (wordCount < 30) {
      return res.status(400).json({
        error: 'Bài viết quá ngắn (tối thiểu 30 từ) để AI chấm điểm chính xác.'
      });
    }

    const userText = [
      `TASK: IELTS Writing Task ${taskNumber} (${category})`,
      `MINIMUM WORDS REQUIRED: ${taskNumber === 1 ? 150 : 250}`,
      `CANDIDATE WORD COUNT: ${wordCount} words`,
      `PROMPT TITLE: ${promptTitle}`,
      `PROMPT: ${promptBody}`,
      chartSummary ? `CHART DATA:\n${chartSummary}` : '',
      `\nCANDIDATE ESSAY:\n"""\n${cleanEssay}\n"""`
    ]
      .filter(Boolean)
      .join('\n');

    const parts: GeminiPart[] = [{ text: userText }];
    if (taskNumber === 1 && chartImageUrl) {
      const imgPart = await imageUrlToInlinePart(chartImageUrl);
      if (imgPart) parts.unshift(imgPart);
    }

    // Prioritize configured Pro/Writing model first, then active Gemini 3.5 models
    const initialModels = Array.from(
      new Set(
        [
          process.env.AI_WRITING_MODEL,
          'gemini-3.5-flash',
          'gemini-3.5-flash-lite',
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
          'native-audio',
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
              temperature: 0.15,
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
        if (e?.name === 'AbortError') {
          return { error: `${model}: Quá thời gian phản hồi (timeout)` };
        }
        return { error: `${model}: ${e?.message || 'Lỗi mạng'}` };
      }
    };

    let parsed: any = null;
    let modelUsed = '';
    const errors: string[] = [];
    const tried = new Set<string>();

    for (const model of initialModels) {
      tried.add(model);
      const isCustomWriting =
        model === process.env.AI_WRITING_MODEL ||
        model.includes('pro') ||
        model === 'gemini-3.5-flash';
      const resTry = await tryModel(model, isCustomWriting ? 32000 : 22000);
      if (resTry.parsed) {
        parsed = resTry.parsed;
        modelUsed = model;
        break;
      }
      if (resTry.error) errors.push(resTry.error);
    }

    // Auto-discover available models from API key if none of initialModels worked
    if (!parsed) {
      const liveModels = await discoverLiveModels();
      for (const model of liveModels) {
        if (tried.has(model)) continue;
        tried.add(model);
        const resTry = await tryModel(model, 22000);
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

    const c = parsed?.criteria || {};
    const norm = (obj: any) => ({
      band: roundWholeBand(obj?.band ?? 6),
      commentVi: String(obj?.commentVi || 'Chưa có nhận xét chi tiết.'),
      strengths: Array.isArray(obj?.strengths) ? obj.strengths.map(String) : [],
      weaknesses: Array.isArray(obj?.weaknesses) ? obj.weaknesses.map(String) : []
    });

    const taskResponse = norm(c.taskResponse);
    const coherenceCohesion = norm(c.coherenceCohesion);
    const lexicalResource = norm(c.lexicalResource);
    const grammaticalRange = norm(c.grammaticalRange);

    const overallBand = calcIeltsWritingOverall(
      taskResponse.band,
      coherenceCohesion.band,
      lexicalResource.band,
      grammaticalRange.band
    );

    const validCategories = new Set(['Grammar', 'Vocabulary', 'Coherence', 'Task']);
    const corrections = Array.isArray(parsed?.corrections)
      ? parsed.corrections
          .filter((item: any) => item?.original && item?.improved)
          .map((item: any) => ({
            original: String(item.original),
            improved: String(item.improved),
            issueVi: String(item.issueVi || ''),
            category: validCategories.has(item.category) ? item.category : 'Grammar'
          }))
      : [];

    return res.status(200).json({
      overallBand,
      modelUsed,
      criteria: {
        taskResponse,
        coherenceCohesion,
        lexicalResource,
        grammaticalRange
      },
      overallSummaryVi: String(parsed?.overallSummaryVi || ''),
      actionPlanVi: Array.isArray(parsed?.actionPlanVi)
        ? parsed.actionPlanVi.map(String)
        : [],
      corrections,
      upgradedParagraph: String(parsed?.upgradedParagraph || ''),
      gradedAt: new Date().toISOString()
    });
  } catch (err: any) {
    return res.status(500).json({
      error: err?.message || 'Lỗi khi AI chấm bài. Vui lòng thử lại.'
    });
  }
}
