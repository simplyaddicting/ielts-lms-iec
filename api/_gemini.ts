export interface VercelReq {
  method?: string;
  body?: any;
  headers?: Record<string, string | string[] | undefined>;
}

export interface VercelRes {
  status: (code: number) => VercelRes;
  json: (data: any) => void;
  setHeader: (name: string, value: string) => void;
  end: () => void;
}

export interface GeminiPart {
  text?: string;
  inlineData?: {
    mimeType: string;
    data: string;
  };
}

export function roundIeltsBand(val: number): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return 5.0;
  const clamped = Math.max(0, Math.min(9, num));
  return Math.round(clamped * 2) / 2;
}

export function extractJsonFromText(raw: string): any {
  const trimmed = raw.trim();
  // Strip optional ```json ... ``` fences
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  const candidate = fenceMatch ? fenceMatch[1].trim() : trimmed;
  try {
    return JSON.parse(candidate);
  } catch {
    // Attempt to locate outermost JSON object
    const first = candidate.indexOf('{');
    const last = candidate.lastIndexOf('}');
    if (first >= 0 && last > first) {
      return JSON.parse(candidate.slice(first, last + 1));
    }
    throw new Error('AI trả về định dạng JSON không hợp lệ.');
  }
}

export async function imageUrlToInlinePart(imageUrl?: string): Promise<GeminiPart | null> {
  if (!imageUrl || typeof imageUrl !== 'string') return null;

  // Handle data URL directly
  const dataMatch = imageUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (dataMatch) {
    return {
      inlineData: {
        mimeType: dataMatch[1],
        data: dataMatch[2]
      }
    };
  }

  // Fetch public HTTPS URL (e.g. Supabase Storage)
  if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
    try {
      const resp = await fetch(imageUrl);
      if (!resp.ok) return null;
      const contentType = resp.headers.get('content-type') || 'image/png';
      const arrayBuf = await resp.arrayBuffer();
      const base64 = Buffer.from(arrayBuf).toString('base64');
      return {
        inlineData: {
          mimeType: contentType.split(';')[0],
          data: base64
        }
      };
    } catch {
      return null;
    }
  }

  return null;
}

export async function callGeminiJson(options: {
  apiKey: string;
  primaryModel: string;
  fallbackModel?: string;
  systemInstruction: string;
  parts: GeminiPart[];
  temperature?: number;
}): Promise<{ data: any; modelUsed: string }> {
  const {
    apiKey,
    primaryModel,
    fallbackModel = 'gemini-2.5-flash',
    systemInstruction,
    parts,
    temperature = 0.2
  } = options;

  const modelsToTry =
    primaryModel === fallbackModel ? [primaryModel] : [primaryModel, fallbackModel];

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
          systemInstruction: {
            parts: [{ text: systemInstruction }]
          },
          contents: [
            {
              role: 'user',
              parts
            }
          ],
          generationConfig: {
            temperature,
            responseMimeType: 'application/json'
          }
        })
      });

      const payload: any = await response.json().catch(() => ({}));

      if (!response.ok) {
        const msg = payload?.error?.message || `HTTP ${response.status}`;
        lastError = `${model}: ${msg}`;
        // Retry with fallback model if quota/rate-limited/overloaded/not-found
        if ([404, 429, 500, 503].includes(response.status)) {
          continue;
        }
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

      const parsed = extractJsonFromText(text);
      return { data: parsed, modelUsed: model };
    } catch (err: any) {
      lastError = err?.message || lastError;
    }
  }

  throw new Error(lastError);
}
