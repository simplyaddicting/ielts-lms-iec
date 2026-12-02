import { VercelReq, VercelRes, callGeminiJson, roundIeltsBand } from './_gemini';

const SYSTEM_PROMPT = `You are an expert IELTS Writing tutor specializing in academic paraphrasing for Vietnamese learners.
Evaluate the student's paraphrase of an IELTS Writing prompt.

Check carefully:
1. Meaning Preservation: Did the student keep the exact core meaning without distorting or dropping key details?
2. Lexical Naturalness: Did they avoid awkward word-by-word thesaurus swaps or wrong collocations?
3. Grammatical Accuracy & Structural Variety: Did they change sentence structure cleanly (active/passive, nominalization, word forms) without grammar mistakes?
4. Write all feedback and explanations in clear, concise, encouraging Vietnamese. Keep English sentences in English.

Return ONLY valid JSON with this exact schema:
{
  "scoreOutOf10": 7.5,
  "estimatedBand": 7.0,
  "meaningPreserved": true,
  "feedbackVi": "Nhận xét tổng quan ngắn gọn, chỉ thẳng điểm làm tốt và điểm cần sửa bằng tiếng Việt...",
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
        'Chưa cấu hình GEMINI_API_KEY trên Vercel. Vui lòng thêm GEMINI_API_KEY vào Vercel Environment Variables rồi Redeploy.'
    });
  }

  try {
    const {
      taskNumber = 2,
      category = '',
      originalPrompt = '',
      userParaphrase = ''
    } = req.body || {};

    const cleanUser = String(userParaphrase || '').trim();
    if (cleanUser.length < 10) {
      return res.status(400).json({ error: 'Câu Paraphrase quá ngắn để AI nhận xét.' });
    }

    const userText = [
      `IELTS WRITING TASK ${taskNumber} (${category})`,
      `ORIGINAL PROMPT:\n"${originalPrompt}"`,
      `STUDENT PARAPHRASE:\n"${cleanUser}"`
    ].join('\n\n');

    const fastModel = process.env.AI_FAST_MODEL || 'gemini-2.5-flash';

    const { data, modelUsed } = await callGeminiJson({
      apiKey,
      primaryModel: fastModel,
      fallbackModel: 'gemini-2.5-flash',
      systemInstruction: SYSTEM_PROMPT,
      parts: [{ text: userText }],
      temperature: 0.25
    });

    const rawScore = Number(data?.scoreOutOf10 ?? 6.5);
    const scoreOutOf10 = Math.max(0, Math.min(10, Math.round(rawScore * 2) / 2));

    return res.status(200).json({
      scoreOutOf10,
      estimatedBand: roundIeltsBand(data?.estimatedBand ?? 6.5),
      meaningPreserved: Boolean(data?.meaningPreserved),
      modelUsed,
      feedbackVi: String(data?.feedbackVi || ''),
      issues: Array.isArray(data?.issues)
        ? data.issues
            .filter((i: any) => i?.original && i?.fix)
            .map((i: any) => ({
              original: String(i.original),
              fix: String(i.fix),
              reasonVi: String(i.reasonVi || '')
            }))
        : [],
      improvedFromYours: String(data?.improvedFromYours || ''),
      alternativeBand8: String(data?.alternativeBand8 || '')
    });
  } catch (err: any) {
    return res.status(500).json({
      error: err?.message || 'Không thể kết nối AI nhận xét lúc này. Vui lòng thử lại.'
    });
  }
}
