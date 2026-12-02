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

function roundIeltsBand(val: unknown): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return 5.0;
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
1. Do NOT inflate scores or flatter the candidate. Be realistic and calibrated like an official examiner.
2. Check word count strictly: if Task 1 < 150 words or Task 2 < 250 words, penalize TA/TR appropriately.
3. For Task 1, if chart data or a chart image is provided, verify numbers, main trends, comparisons, and whether there is a clear Overview.
4. Quote exact phrases/sentences from the candidate's essay when listing corrections.
5. Write all explanations, comments, summaries, and action plans in clear, natural, academic Vietnamese. Keep English corrections/samples in English.
6. Return ONLY valid JSON matching this exact schema:
{
  "criteria": {
    "taskResponse": {
      "band": 6.5,
      "commentVi": "Nhận xét chi tiết bằng tiếng Việt...",
      "strengths": ["Điểm mạnh 1"],
      "weaknesses": ["Điểm cần khắc phục 1"]
    },
    "coherenceCohesion": { "band": 6.5, "commentVi": "...", "strengths": ["..."], "weaknesses": ["..."] },
    "lexicalResource": { "band": 6.0, "commentVi": "...", "strengths": ["..."], "weaknesses": ["..."] },
    "grammaticalRange": { "band": 6.0, "commentVi": "...", "strengths": ["..."], "weaknesses": ["..."] }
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

    const initialModels = Array.from(
      new Set(
        [
          process.env.AI_WRITING_MODEL,
          'gemini-2.5-pro',
          'gemini-3.8-flash',
          process.env.AI_FAST_MODEL,
          'gemini-2.5-flash',
          'gemini-flash-latest'
        ].filter(Boolean) as string[]
      )
    );

    // Helper: discover live generateContent models from user's API key if hardcoded ones fail
    const discoverLiveModels = async (): Promise<string[]> => {
      try {
        const listRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`
        );
        if (!listRes.ok) return [];
        const listJson: any = await listRes.json();
        const models: any[] = Array.isArray(listJson?.models) ? listJson.models : [];
        return models
          .filter(
            (m) =>
              typeof m?.name === 'string' &&
              m.name.includes('gemini') &&
              !m.name.includes('embedding') &&
              !m.name.includes('imagen') &&
              !m.name.includes('veo') &&
              Array.isArray(m.supportedGenerationMethods) &&
              m.supportedGenerationMethods.includes('generateContent')
          )
          .map((m) => String(m.name).replace(/^models\//, ''))
          .sort((a, b) => {
            // Prefer pro/flash latest versions
            const score = (n: string) =>
              (n.includes('flash') ? 20 : 0) + (n.includes('pro') ? 15 : 0) + (n.includes('3.') ? 10 : 0);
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
      try {
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
            contents: [{ role: 'user', parts }],
            generationConfig: {
              temperature: 0.2,
              responseMimeType: 'application/json'
            }
          })
        });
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

    // Auto-discover available models from API key if none of initialModels worked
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
        error: errors[0] || 'Không thể kết nối tới Gemini API.'
      });
    }

    const c = parsed?.criteria || {};
    const norm = (obj: any) => ({
      band: roundIeltsBand(obj?.band ?? 5.5),
      commentVi: String(obj?.commentVi || 'Chưa có nhận xét chi tiết.'),
      strengths: Array.isArray(obj?.strengths) ? obj.strengths.map(String) : [],
      weaknesses: Array.isArray(obj?.weaknesses) ? obj.weaknesses.map(String) : []
    });

    const taskResponse = norm(c.taskResponse);
    const coherenceCohesion = norm(c.coherenceCohesion);
    const lexicalResource = norm(c.lexicalResource);
    const grammaticalRange = norm(c.grammaticalRange);

    const overallBand = roundIeltsBand(
      (taskResponse.band +
        coherenceCohesion.band +
        lexicalResource.band +
        grammaticalRange.band) /
        4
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
