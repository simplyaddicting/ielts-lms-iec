import {
  WritingAIFeedback,
  ParaphraseAIFeedback,
  SpeakingAIFeedback,
  WritingChartData
} from '../types';

export function serializeChartSummary(chart?: WritingChartData): string {
  if (!chart) return '';
  const lines: string[] = [`Chart Type: ${chart.kind.toUpperCase()}`, `Title: ${chart.title}`];
  if (chart.subtitle) lines.push(`Subtitle: ${chart.subtitle}`);

  if ((chart.kind === 'line' || chart.kind === 'bar') && chart.xLabels && chart.series) {
    lines.push(`X-axis labels: ${chart.xLabels.join(', ')}`);
    chart.series.forEach((s) => {
      const pairs = chart.xLabels!.map((lbl, i) => `${lbl}: ${s.values[i]}%`).join(', ');
      lines.push(`- ${s.name}: ${pairs}`);
    });
  } else if (chart.kind === 'pie' && chart.pieSlices) {
    chart.pieSlices.forEach((sl) => {
      lines.push(`- ${sl.label}: ${sl.value}%`);
    });
  } else if (chart.kind === 'process' && chart.processSteps) {
    chart.processSteps.forEach((st, i) => {
      lines.push(`Step ${i + 1}: ${st}`);
    });
  }

  return lines.join('\n');
}

export interface GradeWritingParams {
  taskNumber: 1 | 2;
  category: string;
  promptTitle: string;
  promptBody: string;
  essay: string;
  chart?: WritingChartData;
  chartImageUrl?: string;
}

export async function gradeWritingWithAI(
  params: GradeWritingParams
): Promise<WritingAIFeedback> {
  const response = await fetch('/api/grade-writing', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      taskNumber: params.taskNumber,
      category: params.category,
      promptTitle: params.promptTitle,
      promptBody: params.promptBody,
      essay: params.essay,
      chartSummary: serializeChartSummary(params.chart),
      chartImageUrl: params.chartImageUrl || ''
    })
  });

  if (response.status === 404) {
    throw new Error(
      'API chấm bài AI (/api/grade-writing) chỉ hoạt động sau khi bạn đẩy lên Vercel (có gắn GEMINI_API_KEY) hoặc chạy lệnh "vercel dev" trên máy.'
    );
  }

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(
      data?.error || `Lỗi chấm bài AI (HTTP ${response.status}). Vui lòng thử lại.`
    );
  }

  return data as WritingAIFeedback;
}

export interface ReviewParaphraseParams {
  taskNumber: 1 | 2;
  category: string;
  originalPrompt: string;
  userParaphrase: string;
}

export async function reviewParaphraseWithAI(
  params: ReviewParaphraseParams
): Promise<ParaphraseAIFeedback> {
  const response = await fetch('/api/review-paraphrase', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params)
  });

  if (response.status === 404) {
    throw new Error(
      'API nhận xét Paraphrase (/api/review-paraphrase) cần chạy trên Vercel (đã cấu hình GEMINI_API_KEY) hoặc chạy "vercel dev".'
    );
  }

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(
      data?.error || `Lỗi kết nối AI nhận xét (HTTP ${response.status}).`
    );
  }

  return data as ParaphraseAIFeedback;
}

export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = String(reader.result || '');
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Không thể đọc dữ liệu file ghi âm.'));
    reader.readAsDataURL(blob);
  });
}

export interface GradeSpeakingParams {
  partNumber: 1 | 2 | 3;
  topicTitle: string;
  question: string;
  cueBullets?: string[];
  audioBlob: Blob;
  durationSeconds: number;
}

export async function gradeSpeakingWithAI(
  params: GradeSpeakingParams
): Promise<SpeakingAIFeedback> {
  const audioBase64 = await blobToBase64(params.audioBlob);

  const response = await fetch('/api/grade-speaking', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      partNumber: params.partNumber,
      topicTitle: params.topicTitle,
      question: params.question,
      cueBullets: params.cueBullets || [],
      audioBase64,
      audioMimeType: params.audioBlob.type || 'audio/webm',
      durationSeconds: params.durationSeconds
    })
  });

  if (response.status === 404) {
    throw new Error(
      'API chấm Speaking (/api/grade-speaking) cần chạy trên Vercel (đã cấu hình GEMINI_API_KEY) hoặc chạy "vercel dev".'
    );
  }

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(
      data?.error || `Lỗi chấm Speaking AI (HTTP ${response.status}). Vui lòng thử lại.`
    );
  }

  return data as SpeakingAIFeedback;
}
