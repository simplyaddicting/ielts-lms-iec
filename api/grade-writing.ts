import {
  VercelReq,
  VercelRes,
  GeminiPart,
  callGeminiJson,
  imageUrlToInlinePart,
  roundIeltsBand
} from './_gemini';

const SYSTEM_PROMPT = `You are a certified, strict, experienced IELTS Writing Examiner (British Council / IDP standard).
Evaluate the candidate's IELTS Writing essay strictly according to the official IELTS Public Band Descriptors:
- For Task 1: Task Achievement (TA), Coherence & Cohesion (CC), Lexical Resource (LR), Grammatical Range & Accuracy (GRA).
- For Task 2: Task Response (TR), Coherence & Cohesion (CC), Lexical Resource (LR), Grammatical Range & Accuracy (GRA).

STRICT RULES:
1. Do NOT inflate scores or flatter the candidate. Be realistic and calibrated like an official examiner.
2. Check word count strictly: if Task 1 < 150 words or Task 2 < 250 words, penalize TA/TR appropriately.
3. For Task 1, if chart data or a chart image is provided, verify every number, trend, comparison, and whether there is a clear Overview paragraph.
4. Quote exact phrases/sentences from the candidate's essay when listing corrections.
5. Write all explanations, comments, summaries, and action plans in clear, natural, academic Vietnamese suitable for Vietnamese IELTS learners. Keep English examples/corrections in English.
6. Return ONLY valid JSON matching this exact schema:
{
  "criteria": {
    "taskResponse": {
      "band": 6.5,
      "commentVi": "Nhận xét chi tiết bằng tiếng Việt...",
      "strengths": ["Điểm mạnh 1", "Điểm mạnh 2"],
      "weaknesses": ["Điểm cần khắc phục 1", "Điểm cần khắc phục 2"]
    },
    "coherenceCohesion": {
      "band": 6.5,
      "commentVi": "...",
      "strengths": ["..."],
      "weaknesses": ["..."]
    },
    "lexicalResource": {
      "band": 6.0,
      "commentVi": "...",
      "strengths": ["..."],
      "weaknesses": ["..."]
    },
    "grammaticalRange": {
      "band": 6.0,
      "commentVi": "...",
      "strengths": ["..."],
      "weaknesses": ["..."]
    }
  },
  "overallSummaryVi": "Tóm tắt tổng quan trình độ bài viết bằng tiếng Việt (2-4 câu)...",
  "actionPlanVi": [
    "Việc cần ưu tiên cải thiện 1",
    "Việc cần ưu tiên cải thiện 2",
    "Việc cần ưu tiên cải thiện 3"
  ],
  "corrections": [
    {
      "original": "Exact sentence or phrase from student's essay containing error or weak phrasing",
      "improved": "Band 7.5-8.0 corrected and upgraded version in English",
      "issueVi": "Giải thích ngắn gọn lỗi sai & lý do nâng cấp bằng tiếng Việt",
      "category": "Grammar"
    }
  ],
  "upgradedParagraph": "Rewrite ONE key body paragraph (or overview + intro) based on the student's own ideas upgraded to Band 8.0+ in English."
}
Category in corrections must be one of: "Grammar", "Vocabulary", "Coherence", "Task". Provide 4 to 7 high-value corrections.`;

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
        'Chưa cấu hình biến môi trường GEMINI_API_KEY trên Vercel. Vui lòng thêm GEMINI_API_KEY trong Vercel -> Settings -> Environment Variables rồi Redeploy.'
    });
  }

  try {
    const {
      taskNumber = 2,
      category = '',
      promptTitle = '',
      promptBody = '',
      essay = '',
      chartSummary = '',
      chartImageUrl = ''
    } = req.body || {};

    const cleanEssay = String(essay || '').trim();
    const wordCount = cleanEssay ? cleanEssay.split(/\s+/).length : 0;

    if (wordCount < 30) {
      return res.status(400).json({
        error: 'Bài viết quá ngắn (tối thiểu 30 từ) để AI có thể chấm điểm chính xác.'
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
      if (imgPart) {
        parts.unshift(imgPart);
      }
    }

    const primaryModel = process.env.AI_WRITING_MODEL || 'gemini-2.5-pro';
    const fallbackModel = process.env.AI_FAST_MODEL || 'gemini-2.5-flash';

    const { data, modelUsed } = await callGeminiJson({
      apiKey,
      primaryModel,
      fallbackModel,
      systemInstruction: SYSTEM_PROMPT,
      parts,
      temperature: 0.2
    });

    const c = data?.criteria || {};
    const normalizeCriterion = (obj: any) => ({
      band: roundIeltsBand(obj?.band ?? 5.5),
      commentVi: String(obj?.commentVi || 'Chưa có nhận xét chi tiết.'),
      strengths: Array.isArray(obj?.strengths) ? obj.strengths.map(String) : [],
      weaknesses: Array.isArray(obj?.weaknesses) ? obj.weaknesses.map(String) : []
    });

    const taskResponse = normalizeCriterion(c.taskResponse);
    const coherenceCohesion = normalizeCriterion(c.coherenceCohesion);
    const lexicalResource = normalizeCriterion(c.lexicalResource);
    const grammaticalRange = normalizeCriterion(c.grammaticalRange);

    // Official IELTS Writing Overall rounding to nearest 0.5 calculated deterministically in code
    const overallBand = roundIeltsBand(
      (taskResponse.band +
        coherenceCohesion.band +
        lexicalResource.band +
        grammaticalRange.band) /
        4
    );

    const validCategories = new Set(['Grammar', 'Vocabulary', 'Coherence', 'Task']);
    const corrections = Array.isArray(data?.corrections)
      ? data.corrections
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
      overallSummaryVi: String(data?.overallSummaryVi || ''),
      actionPlanVi: Array.isArray(data?.actionPlanVi)
        ? data.actionPlanVi.map(String)
        : [],
      corrections,
      upgradedParagraph: String(data?.upgradedParagraph || ''),
      gradedAt: new Date().toISOString()
    });
  } catch (err: any) {
    return res.status(500).json({
      error: err?.message || 'Đã xảy ra lỗi khi AI chấm bài. Vui lòng thử lại sau giây lát.'
    });
  }
}
