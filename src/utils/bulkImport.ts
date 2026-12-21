import { BuiltQuestionGroup } from '../components/QuestionGroupBuilder';
import { stripLeadingQuestionNumber } from './ieltsQuestionNumbers';
import {
  ReadingQuestionType,
  ListeningQuestionType,
  SpeakingPartLabel,
  SpeakingQuestionItem
} from '../types';

export function downloadTextFile(filename: string, content: string, isCsv = false) {
  // Add UTF-8 BOM for CSV so Excel displays Vietnamese cleanly
  const blobContent = isCsv ? `\uFEFF${content}` : content;
  const blob = new Blob([blobContent], {
    type: isCsv ? 'text/csv;charset=utf-8;' : 'text/plain;charset=utf-8;'
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

// ==================== SAMPLE TEMPLATES ====================

export const READING_TEMPLATE = `TITLE: Urban Vertical Farming and Future Food Security
PASSAGE: Passage 1
SOURCE: Cambridge 19 Test 1

[PASSAGE]
As global urban populations expand rapidly, traditional horizontal agriculture faces mounting pressure from soil degradation and unpredictable weather. Vertical farming has emerged as a promising supplement.

Unlike open-field farms, indoor facilities rely on hydroponic or aeroponic systems. Both techniques drastically reduce water consumption because unused moisture is captured, filtered, and recirculated.

[GROUP]
TYPE: True - False - Not Given
INSTRUCTION: Do the following statements agree with the passage? Choose TRUE, FALSE, or NOT GIVEN.
Q: Aeroponic farming uses a liquid mist rather than soil. | A: TRUE | E: Xem đoạn 2.
Q: Vertical farms completely replace rural wheat farming. | A: FALSE | E: Chỉ bổ sung (supplement), không thay thế hoàn toàn.

[GROUP]
TYPE: Matching Headings
INSTRUCTION: Choose the correct heading for each paragraph.
LEGEND: i. Water saving mechanisms indoors
LEGEND: ii. Pressure on traditional agriculture
Q: Paragraph 1 | A: ii | E: Đoạn 1 nói về áp lực lên nông nghiệp truyền thống.
Q: Paragraph 2 | A: i | E: Đoạn 2 nói về tiết kiệm nước.

[GROUP]
TYPE: Multiple Choice (Many Answers)
INSTRUCTION: Choose TWO letters, A-E.
Q: Which TWO systems are mentioned in indoor vertical farms? | OPTS: A. Hydroponics; B. Open irrigation; C. Aeroponics; D. Crop rotation; E. Soil tilling | A: A,C | E: Đoạn 2 nhắc tới hydroponic và aeroponic.

[GROUP]
TYPE: Gap Filling
INSTRUCTION: Complete the summary. Write ONE WORD ONLY.
Q: Leftover moisture is captured, filtered, and ________. | A: recirculated | E: Cuối đoạn 2.
`;

export const LISTENING_TEMPLATE = `TITLE: Part 1: Hotel Booking Enquiry
PART: Part 1
SOURCE: Cambridge 19 Test 1

[TRANSCRIPT]
Receptionist: Good morning, Riverside Hotel. How may I assist you?
Guest: Hello, I would like to reserve a double room starting this Thursday for three nights.
Receptionist: Certainly. The nightly rate is eighty-five pounds including breakfast.

[GROUP]
TYPE: Gap Filling
INSTRUCTION: Complete the booking notes. Write ONE WORD AND/OR A NUMBER.
Q: Check-in day: ________ | A: Thursday | E: Khách nói "starting this Thursday".
Q: Price per night: £________ | A: 85 | E: Lễ tân báo giá "eighty-five pounds".

[GROUP]
TYPE: Multiple Choice (One Answer)
INSTRUCTION: Choose the correct letter, A, B, or C.
Q: How many nights will the guest stay? | OPTS: A. Two nights; B. Three nights; C. Four nights | A: B | E: Khách nói "for three nights".
`;

export const VOCAB_CSV_TEMPLATE = `Word,POS,IPA,MeaningVi,Example
Sustainable,ADJ.,/səˈsteɪ.nə.bəl/,Bền vững,Cities must invest in sustainable public transport.
Mitigate,VERB,/ˈmɪt.ɪ.ɡeɪt/,Giảm nhẹ tác hại,Planting mangroves helps mitigate coastal storms.
Ubiquitous,ADJ.,/juːˈbɪk.wɪ.təs/,Có mặt khắp nơi,Smartphones have become ubiquitous in classrooms.
Streamline,VERB,/ˈstriːm.laɪn/,Tinh giản quy trình,Cloud software helps firms streamline accounting workflows.
`;

export const DICTATION_TEMPLATE = `TITLE: Everyday Campus & Services
LEVEL: Band 6.0 – 7.0

S: Some [students] say that we should [reserve] study rooms online in [advance]. | VI: Một số sinh viên nói rằng chúng ta nên đặt trước phòng học trực tuyến.
S: The sports [centre] offers a free [induction] session every [Thursday] morning. | VI: Trung tâm thể thao cung cấp một buổi hướng dẫn miễn phí vào mỗi sáng thứ Năm.
`;

export const SPEAKING_TEMPLATE = `TITLE: Daily Routine & Useful Technology
PART: Full 3 Parts
TAG: Đề mới quý này
SOURCE: Đề trung tâm Cô Hòa
MINUTES: 14

[QUESTION]
PART: 1
Q: Do you prefer working or studying in the morning or in the afternoon?
SAMPLE: Personally, I feel far more focused in the morning because my energy levels are at their peak and my surroundings are noticeably quieter.

[QUESTION]
PART: 2
Q: Describe a piece of technology you find useful in your daily life.
CUE: What the device or software is
CUE: How long you have been using it
CUE: What you normally use it for
CUE: And explain why it is important to you
SAMPLE: One indispensable piece of technology I rely on daily is my tablet with a digital stylus, which I started using about a year ago for university note-taking and reading academic articles.

[QUESTION]
PART: 3
Q: How has modern technology changed the way people learn new skills?
SAMPLE: Online platforms have democratised education by giving learners instant access to expert tutorials and interactive feedback, though self-discipline remains essential.
`;

// ==================== PARSERS ====================

function normalizeGroupType(rawType: string): string {
  const t = rawType.trim();
  if (/map|diagram|flow[\s-]?chart|plan/i.test(t)) return 'Map, Diagram Label';
  if (/many answers|two answers|multiple.*many/i.test(t)) return 'Multiple Choice (Many Answers)';
  if (/multiple choice/i.test(t)) return 'Multiple Choice (One Answer)';
  if (/matching information/i.test(t)) return 'Matching Information';
  if (/matching headings/i.test(t)) return 'Matching Headings';
  if (/matching features/i.test(t)) return 'Matching Features';
  if (/^matching/i.test(t)) return 'Matching';
  if (/note completion/i.test(t)) return 'Note Completion';
  if (/form completion/i.test(t)) return 'Form Completion';
  if (/gap|summary|sentence|table|completion/i.test(t)) return 'Gap Filling';
  return t;
}

function parseGroupsSection(rawGroups: string[]): BuiltQuestionGroup[] {
  const groups: BuiltQuestionGroup[] = [];

  rawGroups.forEach((block, gIdx) => {
    const lines = block
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    let type = 'Gap Filling';
    let instruction = '';
    const legend: { key: string; text: string }[] = [];
    const questions: BuiltQuestionGroup['questions'] = [];

    lines.forEach((line) => {
      if (/^TYPE:/i.test(line)) {
        type = normalizeGroupType(line.replace(/^TYPE:/i, '').trim());
      } else if (/^INSTRUCTION:/i.test(line)) {
        instruction = line.replace(/^INSTRUCTION:/i, '').trim();
      } else if (/^LEGEND:/i.test(line)) {
        const body = line.replace(/^LEGEND:/i, '').trim();
        const segments = body
          .split(/\s*;\s*(?=(?:[ivx]+|[A-H])[.):\s]+)/i)
          .map((s) => s.trim())
          .filter(Boolean);
        segments.forEach((seg) => {
          const m = seg.match(/^([ivx]+|[A-H])[.):\s]+(.*)$/i);
          if (m) {
            legend.push({ key: m[1].trim(), text: m[2].trim() });
          } else {
            legend.push({ key: String(legend.length + 1), text: seg });
          }
        });
      } else if (/^Q:/i.test(line)) {
        const parts = line.split('|').map((p) => p.trim());
        let prompt = '';
        let answer = '';
        let explanation = '';
        let options: string[] | undefined;

        parts.forEach((p) => {
          if (/^Q:/i.test(p)) prompt = stripLeadingQuestionNumber(p.replace(/^Q:/i, '').trim());
          else if (/^A:/i.test(p)) answer = p.replace(/^A:/i, '').trim();
          else if (/^E:/i.test(p)) explanation = p.replace(/^E:/i, '').trim();
          else if (/^OPTS:/i.test(p)) {
            options = p
              .replace(/^OPTS:/i, '')
              .split(';')
              .map((o) => o.trim())
              .filter(Boolean);
          }
        });

        if (prompt && answer) {
          const isMany = /Many Answers|Two Answers/i.test(type);
          const isTFNG = /True.*False.*Not Given/i.test(type);
          const isYNNG = /Yes.*No.*Not Given/i.test(type);
          const finalOptions =
            options ||
            (isTFNG
              ? ['TRUE', 'FALSE', 'NOT GIVEN']
              : isYNNG
              ? ['YES', 'NO', 'NOT GIVEN']
              : legend.length > 0
              ? legend.map((l) => l.key)
              : undefined);

          const cleanPrompt =
            finalOptions && /\s+_{3,}$/.test(prompt)
              ? prompt.replace(/\s+_{3,}$/, '').trim()
              : prompt;

          questions.push({
            prompt: cleanPrompt,
            options: finalOptions,
            maxSelect: isMany ? Math.max(2, answer.split(',').filter(Boolean).length) : undefined,
            answer: isMany
              ? answer
                  .split(',')
                  .map((s) => s.trim().toUpperCase())
                  .filter(Boolean)
                  .sort()
                  .join(',')
              : answer,
            explanation
          });
        }
      }
    });

    if (questions.length > 0) {
      groups.push({
        id: `imp-grp-${Date.now()}-${gIdx}`,
        type: type as ReadingQuestionType | ListeningQuestionType,
        instruction: instruction || 'Answer the questions below.',
        legend: legend.length > 0 ? legend : undefined,
        questions
      });
    }
  });

  return groups;
}

export function parseReadingImportText(raw: string): {
  title: string;
  passageLabel: string;
  source: string;
  paragraphsText: string;
  groups: BuiltQuestionGroup[];
} {
  const titleMatch = raw.match(/^TITLE:\s*(.+)$/im);
  const passageMatch = raw.match(/^PASSAGE:\s*(.+)$/im);
  const sourceMatch = raw.match(/^SOURCE:\s*(.+)$/im);

  const passageSectionMatch = raw.match(/\[PASSAGE\]([\s\S]*?)(?=\[GROUP\]|$)/i);
  const paragraphsText = passageSectionMatch ? passageSectionMatch[1].trim() : '';

  const groupBlocks = raw.split(/\[GROUP\]/i).slice(1);
  const groups = parseGroupsSection(groupBlocks);

  return {
    title: titleMatch ? titleMatch[1].trim() : '',
    passageLabel: passageMatch ? passageMatch[1].trim() : 'Passage 1',
    source: sourceMatch ? sourceMatch[1].trim() : '',
    paragraphsText,
    groups
  };
}

export function parseListeningImportText(raw: string): {
  title: string;
  partLabel: string;
  source: string;
  transcriptText: string;
  groups: BuiltQuestionGroup[];
} {
  const titleMatch = raw.match(/^TITLE:\s*(.+)$/im);
  const partMatch = raw.match(/^PART:\s*(.+)$/im);
  const sourceMatch = raw.match(/^SOURCE:\s*(.+)$/im);

  const transcriptMatch = raw.match(/\[TRANSCRIPT\]([\s\S]*?)(?=\[GROUP\]|$)/i);
  const transcriptText = transcriptMatch ? transcriptMatch[1].trim() : '';

  const groupBlocks = raw.split(/\[GROUP\]/i).slice(1);
  const groups = parseGroupsSection(groupBlocks);

  return {
    title: titleMatch ? titleMatch[1].trim() : '',
    partLabel: partMatch ? partMatch[1].trim() : 'Part 1',
    source: sourceMatch ? sourceMatch[1].trim() : '',
    transcriptText,
    groups
  };
}

function splitCsvLine(line: string, sep: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === sep && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export interface ParsedVocabCard {
  word: string;
  pos: string;
  ipa: string;
  meaningVi: string;
  definitionEn?: string;
  example: string;
  synonyms?: string[];
  antonyms?: string[];
}

export function parseVocabCsv(raw: string): ParsedVocabCard[] {
  const lines = raw
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const cards: ParsedVocabCard[] = [];
  let isCenterSheetFormat = false;

  const hasVietnamese = (s: string) =>
    /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(s);

  lines.forEach((line, idx) => {
    const sep = line.includes('\t')
      ? '\t'
      : line.includes('|')
      ? '|'
      : line.includes(';') && !line.includes(',')
      ? ';'
      : ',';
    const cols = splitCsvLine(line, sep);

    // Detect header row & format
    if (idx === 0) {
      const joined = cols.join(' ').toLowerCase();
      if (joined.includes('định nghĩa') || joined.includes('đồng nghĩa') || joined.includes('trái nghĩa')) {
        isCenterSheetFormat = true;
        return;
      }
      if (/^(word|từ vựng|từ|vocabulary)$/i.test(cols[0] || '')) {
        return;
      }
    }

    if (cols.length < 2 || !cols[0]) return;

    // Auto-detect center Google Sheet format:
    // [0] Từ vựng | [1] Định nghĩa tiếng Anh | [2] Nghĩa tiếng Việt (e.g. (coll) ...) | [3] Từ đồng nghĩa | [4] Từ trái nghĩa
    const looksLikeCenterSheet =
      isCenterSheetFormat ||
      (cols.length >= 3 &&
        (/^\((coll|np|n|v|adj|adv|phr|idiom)\)/i.test(cols[2]) ||
          (!hasVietnamese(cols[1]) && cols[1].split(' ').length >= 3 && hasVietnamese(cols[2]))));

    if (looksLikeCenterSheet) {
      let rawVi = cols[2] || '';
      let detectedPos = 'PHRASE';
      const posMatch = rawVi.match(/^\(([^)]+)\)\s*/);
      if (posMatch) {
        detectedPos = posMatch[1].trim().toUpperCase();
        rawVi = rawVi.slice(posMatch[0].length).trim();
      }
      const synonyms = (cols[3] || '')
        .split(/[;,]/)
        .map((s) => s.trim())
        .filter(Boolean);
      const antonyms = (cols[4] || '')
        .split(/[;,]/)
        .map((s) => s.trim())
        .filter(Boolean);

      cards.push({
        word: cols[0],
        pos: detectedPos,
        ipa: '',
        definitionEn: cols[1] || '',
        meaningVi: rawVi || cols[1],
        example: '',
        synonyms: synonyms.length > 0 ? synonyms : undefined,
        antonyms: antonyms.length > 0 ? antonyms : undefined
      });
      return;
    }

    // Standard 5-column format: Word | POS | IPA | MeaningVi | Example
    if (cols.length >= 4 && cols[3]) {
      cards.push({
        word: cols[0],
        pos: cols[1] || 'NOUN',
        ipa: cols[2] || '',
        meaningVi: cols[3],
        example: cols[4] || ''
      });
    } else if (cols.length >= 2 && cols[1]) {
      cards.push({
        word: cols[0],
        pos: 'WORD',
        ipa: '',
        meaningVi: cols[1],
        example: cols[2] || ''
      });
    }
  });

  return cards;
}

// ==================== FREE AUTO IPA LOOKUP ====================
const COMMON_IPA: Record<string, string> = {
  to: 'tuː',
  a: 'ə',
  an: 'ən',
  the: 'ðə',
  of: 'əv',
  in: 'ɪn',
  on: 'ɒn',
  at: 'æt',
  for: 'fɔː',
  and: 'ænd',
  or: 'ɔː',
  with: 'wɪð',
  from: 'frɒm',
  by: 'baɪ',
  as: 'æz',
  our: 'aʊə',
  your: 'jɔː',
  their: 'ðeə',
  be: 'biː',
  have: 'hæv',
  go: 'ɡəʊ',
  see: 'siː',
  get: 'ɡet',
  make: 'meɪk',
  take: 'teɪk',
  play: 'pleɪ',
  new: 'njuː',
  more: 'mɔː',
  high: 'haɪ',
  wide: 'waɪd',
  great: 'ɡreɪt',
  way: 'weɪ'
};

const ipaMemoryCache = new Map<string, string>(Object.entries(COMMON_IPA));

async function fetchWordIpa(rawWord: string): Promise<string> {
  const clean = rawWord.toLowerCase().replace(/[^a-z'-]/g, '');
  if (!clean) return '';
  if (ipaMemoryCache.has(clean)) return ipaMemoryCache.get(clean)!;

  try {
    const res = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(clean)}`);
    if (!res.ok) {
      ipaMemoryCache.set(clean, '');
      return '';
    }
    const data = await res.json();
    const entry = Array.isArray(data) ? data[0] : null;
    const rawPhonetic: string =
      entry?.phonetic ||
      entry?.phonetics?.find((p: any) => p?.text)?.text ||
      '';
    const stripped = rawPhonetic.replace(/^\/|\/$/g, '').trim();
    ipaMemoryCache.set(clean, stripped);
    return stripped;
  } catch {
    return '';
  }
}

export async function lookupPhraseIpa(phrase: string): Promise<string> {
  // Handle slashes like "important/vital/crucial" by taking the first variant
  const primary = phrase.replace(/\.\.\./g, '').trim();
  const tokens = primary
    .split(/\s+/)
    .map((t) => t.split('/')[0])
    .filter(Boolean);

  if (tokens.length === 0) return '';

  const parts: string[] = [];
  for (const tk of tokens) {
    const ipa = await fetchWordIpa(tk);
    if (ipa) parts.push(ipa);
  }
  if (parts.length === 0) return '';
  return `/${parts.join(' ')}/`;
}

export function parseDictationImportText(raw: string): {
  title: string;
  level: string;
  sentences: { fullText: string; blanks: string[]; translationVi: string }[];
} {
  const titleMatch = raw.match(/^TITLE:\s*(.+)$/im);
  const levelMatch = raw.match(/^LEVEL:\s*(.+)$/im);

  const sentences: { fullText: string; blanks: string[]; translationVi: string }[] = [];
  const lines = raw.split(/\r?\n/).map((l) => l.trim());

  lines.forEach((line) => {
    if (!/^S:/i.test(line)) return;
    const [left, right] = line.split('|');
    const rawSentence = left.replace(/^S:/i, '').trim();
    const translationVi = right ? right.replace(/^VI:/i, '').trim() : rawSentence;

    const blanks: string[] = [];
    const fullText = rawSentence.replace(/\[([^\]]+)\]/g, (_m, word) => {
      const clean = String(word).trim();
      if (clean) blanks.push(clean);
      return clean;
    });

    if (fullText && blanks.length > 0) {
      sentences.push({ fullText, blanks, translationVi });
    }
  });

  return {
    title: titleMatch ? titleMatch[1].trim() : '',
    level: levelMatch ? levelMatch[1].trim() : 'Band 6.0 – 7.0',
    sentences
  };
}

export function parseSpeakingImportText(raw: string): {
  title: string;
  partLabel: SpeakingPartLabel;
  tag: string;
  source: string;
  defaultMinutes: number;
  questions: Omit<SpeakingQuestionItem, 'id'>[];
} {
  const headerPart = raw.split(/\[QUESTION\]/i)[0] || raw;
  const titleMatch = headerPart.match(/^TITLE:\s*(.+)$/im);
  const partHeaderMatch = headerPart.match(/^PART:\s*(.+)$/im);
  const tagMatch = headerPart.match(/^TAG:\s*(.+)$/im);
  const sourceMatch = headerPart.match(/^SOURCE:\s*(.+)$/im);
  const minMatch = headerPart.match(/^MINUTES:\s*(\d+)/im);

  const rawPartLabel = partHeaderMatch ? partHeaderMatch[1].trim() : 'Part 1';
  const validParts: SpeakingPartLabel[] = ['Part 1', 'Part 2', 'Part 3', 'Full 3 Parts'];
  const partLabel: SpeakingPartLabel =
    validParts.find((p) => p.toLowerCase() === rawPartLabel.toLowerCase()) || 'Part 1';

  const defaultPartNum: 1 | 2 | 3 =
    partLabel === 'Part 2' ? 2 : partLabel === 'Part 3' ? 3 : 1;

  const blocks = /\[QUESTION\]/i.test(raw)
    ? raw.split(/\[QUESTION\]/i).slice(1)
    : raw
        .split(/(?=^Q:\s*)/im)
        .filter((b) => /^Q:\s*/im.test(b.trim()));

  const questions: Omit<SpeakingQuestionItem, 'id'>[] = [];

  blocks.forEach((block) => {
    const lines = block
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    let partNumber: 1 | 2 | 3 = defaultPartNum;
    let question = '';
    const cueBullets: string[] = [];
    let sampleAnswer = '';

    lines.forEach((line) => {
      if (/^PART:\s*/i.test(line)) {
        const val = Number(line.replace(/^PART:\s*/i, '').replace(/part\s*/i, '').trim());
        if (val === 1 || val === 2 || val === 3) partNumber = val;
      } else if (/^Q:\s*/i.test(line)) {
        question = line.replace(/^Q:\s*/i, '').trim();
      } else if (/^CUE:\s*/i.test(line)) {
        const c = line.replace(/^CUE:\s*/i, '').trim();
        if (c) cueBullets.push(c);
      } else if (/^-\s+/.test(line) && partNumber === 2) {
        cueBullets.push(line.replace(/^-\s+/, '').trim());
      } else if (/^SAMPLE:\s*/i.test(line)) {
        sampleAnswer = line.replace(/^SAMPLE:\s*/i, '').trim();
      }
    });

    if (question) {
      questions.push({
        partNumber,
        question,
        cueBullets: cueBullets.length > 0 ? cueBullets : undefined,
        prepSeconds: partNumber === 2 ? 60 : undefined,
        speakSeconds: partNumber === 2 ? 120 : partNumber === 3 ? 60 : 45,
        sampleAnswer: sampleAnswer || 'Bài nói mẫu tham khảo đang được giáo viên cập nhật.'
      });
    }
  });

  return {
    title: titleMatch ? titleMatch[1].trim() : '',
    partLabel,
    tag: tagMatch ? tagMatch[1].trim() : 'Đề thường gặp',
    source: sourceMatch ? sourceMatch[1].trim() : 'Đề trung tâm Cô Hòa',
    defaultMinutes: minMatch
      ? Number(minMatch[1])
      : partLabel === 'Full 3 Parts'
      ? 14
      : partLabel === 'Part 3'
      ? 6
      : partLabel === 'Part 2'
      ? 4
      : 5,
    questions
  };
}

export function parseWritingImportText(raw: string): {
  title: string;
  taskNumber: 1 | 2;
  category: string;
  source: string;
  promptTitle: string;
  promptBody: string;
  sampleAnswer: string;
  outline: string[];
  usefulVocab: string[];
  band7: string;
  band8: string;
} {
  const titleMatch = raw.match(/^TITLE:\s*(.+)$/im);
  const taskMatch = raw.match(/^TASK:\s*(.+)$/im);
  const catMatch = raw.match(/^CATEGORY:\s*(.+)$/im);
  const sourceMatch = raw.match(/^SOURCE:\s*(.+)$/im);
  const promptTitleMatch = raw.match(/^PROMPT_TITLE:\s*(.+)$/im);

  const promptBlock = raw.match(/\[PROMPT\]([\s\S]*?)(?=\[SAMPLE\]|\[OUTLINE\]|\[VOCAB\]|\[BAND7\]|\[BAND8\]|$)/i);
  const sampleBlock = raw.match(/\[SAMPLE\]([\s\S]*?)(?=\[OUTLINE\]|\[VOCAB\]|\[BAND7\]|\[BAND8\]|$)/i);
  const outlineBlock = raw.match(/\[OUTLINE\]([\s\S]*?)(?=\[SAMPLE\]|\[VOCAB\]|\[BAND7\]|\[BAND8\]|$)/i);
  const vocabBlock = raw.match(/\[VOCAB\]([\s\S]*?)(?=\[SAMPLE\]|\[OUTLINE\]|\[BAND7\]|\[BAND8\]|$)/i);
  const band7Block = raw.match(/\[BAND7\]([\s\S]*?)(?=\[SAMPLE\]|\[OUTLINE\]|\[VOCAB\]|\[BAND8\]|$)/i);
  const band8Block = raw.match(/\[BAND8\]([\s\S]*?)(?=\[SAMPLE\]|\[OUTLINE\]|\[VOCAB\]|\[BAND7\]|$)/i);

  const rawTaskStr = taskMatch?.[1] || '';
  const taskNumber: 1 | 2 = /1/.test(rawTaskStr) ? 1 : 2;
  const fallbackPrompt = raw
    .replace(/^(TITLE|TASK|CATEGORY|SOURCE|PROMPT_TITLE):.*$/gim, '')
    .trim();

  return {
    title: titleMatch?.[1]?.trim() || '',
    taskNumber,
    category: catMatch?.[1]?.trim() || (taskNumber === 1 ? 'Line Graph' : 'Opinion'),
    source: sourceMatch?.[1]?.trim() || 'Đề trung tâm Cô Hòa',
    promptTitle: promptTitleMatch?.[1]?.trim() || titleMatch?.[1]?.trim() || `Writing Task ${taskNumber}`,
    promptBody: promptBlock ? promptBlock[1].trim() : fallbackPrompt,
    sampleAnswer: sampleBlock ? sampleBlock[1].trim() : '',
    outline: outlineBlock
      ? outlineBlock[1].split(/\r?\n/).map((s) => s.replace(/^[-*]\s*/, '').trim()).filter(Boolean)
      : [],
    usefulVocab: vocabBlock
      ? vocabBlock[1].split(/\r?\n|,/).map((s) => s.trim()).filter(Boolean)
      : [],
    band7: band7Block ? band7Block[1].trim() : '',
    band8: band8Block ? band8Block[1].trim() : ''
  };
}
