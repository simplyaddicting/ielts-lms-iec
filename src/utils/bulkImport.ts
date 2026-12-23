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

export const READING_TEMPLATE = `TITLE: [Mẫu Chuẩn Đầy Đủ Các Dạng] Tidal Energy and Coastal Engineering
PASSAGE: Passage 2
SOURCE: Bộ đề chuẩn Cô Hòa

[PASSAGE]
A Throughout history, coastal communities have observed the rhythmic rise and fall of ocean tides caused by the gravitational pull of the moon and the sun. Unlike wind or solar power, which fluctuate unpredictably with cloud cover and weather systems, tidal cycles can be calculated accurately decades in advance. This remarkable predictability makes tidal energy an attractive complement to modern renewable electricity grids.

B Engineers harness tidal motion primarily through two technologies: tidal barrages and underwater tidal stream turbines. A tidal barrage resembles a low dam built across an estuary; as the tide rises, seawater flows through sluice gates into a basin, and when the tide recedes, the trapped water is released through hydroelectric turbines. In contrast, tidal stream turbines operate like submerged wind turbines anchored to the seabed, capturing kinetic energy directly from fast-moving underwater currents without blocking the entire waterway.

C Despite strong technical promise, large-scale adoption has been slow due to high capital costs and harsh marine environments. Saltwater corrosion, biofouling from barnacles, and intense storm surges demand specialised alloys and frequent underwater maintenance. Marine engineer Dr. Hannah Cho argues that standardised modular turbine blades could cut manufacturing expenses by thirty percent within a decade. Meanwhile, economist Professor David Miller cautions that government subsidies remain essential until grid connection cables become cheaper.

D Environmental researchers hold mixed views on tidal installations. Ecologist Dr. Priya Nair warns that barrages can alter sediment patterns and disrupt migrating fish species if fish-friendly passages are omitted. However, field monitoring at Scotland’s MeyGen underwater turbine array suggests that slow-rotating blades pose minimal collision risk to marine mammals, and the concrete foundations even act as artificial reefs supporting crabs and small fish.

E Looking ahead to 2040, energy analysts predict that island nations such as Japan and the United Kingdom will pair offshore tidal arrays with large-scale battery storage. Because peak electricity demand rarely coincides with maximum tidal flow, storing surplus power during spring tides will allow coastal towns to rely on marine power around the clock.

[GROUP]
TYPE: Matching Headings
INSTRUCTION: Choose the correct heading for Paragraphs A–E from the list of headings below.
LEGEND: i. Engineering designs for capturing tidal motion
LEGEND: ii. Ecological concerns and unexpected seabed benefits
LEGEND: iii. Why tidal power is more reliable than weather-dependent renewables
LEGEND: iv. Financial and maintenance barriers to wider deployment
LEGEND: v. Combining marine generation with future energy storage
LEGEND: vi. Historical shipping routes across northern estuaries
Q: Paragraph A | A: iii | E: Đoạn A nhấn mạnh tính dự đoán chính xác hàng thập kỷ của thủy triều so với gió và mặt trời.
Q: Paragraph B | A: i | E: Đoạn B mô tả hai công nghệ chính là tidal barrages và underwater tidal stream turbines.
Q: Paragraph C | A: iv | E: Đoạn C phân tích chi phí đầu tư, ăn mòn nước mặn và bảo trì dưới nước.
Q: Paragraph D | A: ii | E: Đoạn D nêu lo ngại sinh thái về cá di cư đồng thời chỉ ra lợi ích rạn nhân tạo.
Q: Paragraph E | A: v | E: Đoạn E nói về kết hợp tua-bin thủy triều với lưu trữ pin đến năm 2040.

[GROUP]
TYPE: True - False - Not Given
INSTRUCTION: Do the following statements agree with the information given in the passage? Choose TRUE, FALSE, or NOT GIVEN.
Q: Tidal cycles can be predicted accurately many years ahead of time. | A: TRUE | E: Đoạn A: "tidal cycles can be calculated accurately decades in advance."
Q: Tidal stream turbines completely block estuaries in the same way as tidal barrages. | A: FALSE | E: Đoạn B nói tidal stream turbines hoạt động "without blocking the entire waterway".
Q: Scotland’s MeyGen project generates enough electricity to power half of Europe. | A: NOT GIVEN | E: Đoạn D không đề cập sản lượng điện cho châu Âu.

[GROUP]
TYPE: Yes - No - Not Given
INSTRUCTION: Do the following statements agree with the views of the writer in the passage? Choose YES, NO, or NOT GIVEN.
Q: Predictability is a key advantage that makes tidal power useful alongside other renewables. | A: YES | E: Đoạn A khẳng định "This remarkable predictability makes tidal energy an attractive complement".
Q: All environmental researchers completely oppose every form of tidal power. | A: NO | E: Đoạn D nêu rõ các nhà nghiên cứu có "mixed views" và ghi nhận kết quả tích cực ở MeyGen.

[GROUP]
TYPE: Multiple Choice (One Answer)
INSTRUCTION: Choose the correct letter, A, B, C, or D.
Q: How does a tidal barrage generate electricity? | OPTS: A. By burning marine biomass collected near estuaries; B. By trapping high-tide water and releasing it through turbines as the tide drops; C. By using floating solar mirrors on calm ocean surfaces; D. By pumping freshwater into underground reservoirs | A: B | E: Đoạn B mô tả nước được giữ lại khi triều lên và xả qua tua-bin khi triều rút.
Q: What would be the most suitable title for the passage? | OPTS: A. The Decline of Global Fishing; B. Harnessing the Tides: Technology, Costs, and Future Potential; C. Why Wind Farms Are Obsolete; D. Ancient Coastal Navigation | A: B | E: Bao quát toàn bộ nội dung 5 đoạn A–E.

[GROUP]
TYPE: Multiple Choice (Many Answers)
INSTRUCTION: Choose TWO letters, A–E.
Q: Which TWO challenges of operating tidal machinery in the ocean are mentioned in Paragraph C? | OPTS: A. Damage from salty seawater corrosion; B. Lack of moonlight during winter months; C. Accumulation of barnacles on equipment; D. Shortage of coastal wind speeds; E. Prohibition of underwater cables | A: A,C | E: Đoạn C nhắc rõ "Saltwater corrosion" và "biofouling from barnacles".

[GROUP]
TYPE: Matching Information
INSTRUCTION: Which paragraph (A–E) contains the following information? NB You may use any letter more than once.
LEGEND: A. Paragraph A; B. Paragraph B; C. Paragraph C; D. Paragraph D; E. Paragraph E
Q: A reference to sea creatures living around the concrete bases of underwater turbines | A: D | E: Cuối đoạn D: "concrete foundations even act as artificial reefs supporting crabs and small fish."
Q: Mention of biological build-up caused by barnacles on underwater machinery | A: C | E: Đoạn C: "Saltwater corrosion, biofouling from barnacles..."
Q: Why electricity needs to be stored rather than used immediately | A: E | E: Đoạn E: "peak electricity demand rarely coincides with maximum tidal flow".

[GROUP]
TYPE: Matching Features
INSTRUCTION: Match each statement with the correct expert (A, B, or C). NB You may use any letter more than once.
LEGEND: A. Dr. Hannah Cho; B. Professor David Miller; C. Dr. Priya Nair
Q: Modular standardised components could lower production costs by nearly a third. | A: A | E: Đoạn C: Dr. Hannah Cho đề xuất lưỡi tua-bin mô-đun giúp giảm 30% chi phí.
Q: Barrages may negatively affect migratory fish unless safe passages are included. | A: C | E: Đoạn D: Dr. Priya Nair cảnh báo về cá di cư.
Q: State financial support is still needed while subsea grid cables remain costly. | A: B | E: Đoạn C: Professor David Miller nhấn mạnh vai trò trợ cấp chính phủ.

[GROUP]
TYPE: Matching Sentence Endings
INSTRUCTION: Complete each sentence with the correct ending, A–E, below.
LEGEND: A. can be forecast accurately for decades.
LEGEND: B. requires battery storage to match peak household demand.
LEGEND: C. completely blocks river shipping traffic.
LEGEND: D. may serve as an artificial habitat for crabs and small fish.
LEGEND: E. eliminates the need for specialised marine alloys.
Q: Unlike solar and wind energy, ocean tidal cycles | A: A | E: Đoạn A: "tidal cycles can be calculated accurately decades in advance."
Q: The submerged concrete base of an underwater turbine | A: D | E: Đoạn D: "concrete foundations even act as artificial reefs supporting crabs and small fish."
Q: Supplying coastal towns continuously with tidal electricity | A: B | E: Đoạn E nói cần kết hợp battery storage vì nhu cầu cao điểm không trùng lúc triều mạnh.

[GROUP]
TYPE: Classification
INSTRUCTION: Classify the following characteristics as belonging to: A. Tidal barrages; B. Tidal stream turbines; C. Both technologies.
LEGEND: A. Tidal barrages; B. Tidal stream turbines; C. Both technologies
Q: Rely on a dam-like structure with sluice gates across an estuary | A: A | E: Đoạn B mô tả đặc trưng riêng của tidal barrages.
Q: Operate underwater without sealing off the entire waterway | A: B | E: Đoạn B mô tả tidal stream turbines.
Q: Convert moving seawater into renewable electricity | A: C | E: Cả hai công nghệ đều khai thác chuyển động thủy triều phát điện.

[GROUP]
TYPE: Summary Completion (Word Bank)
INSTRUCTION: Complete the summary using the list of words, A–F, below.
LEGEND: A. unpredictable; B. seabed; C. subsidies; D. corrosion; E. modular; F. battery
Q: Underwater turbines are anchored directly to the ________ to capture ocean currents. | A: B | E: Đoạn B: "anchored to the seabed".
Q: Engineers hope that ________ blade designs will significantly lower manufacturing costs. | A: E | E: Đoạn C: "standardised modular turbine blades".
Q: Economist David Miller believes government ________ are still necessary in the short term. | A: C | E: Đoạn C: "government subsidies remain essential".

[GROUP]
TYPE: Gap Filling
INSTRUCTION: Complete the notes/summary/table/flow-chart below. Write NO MORE THAN TWO WORDS AND/OR A NUMBER for each answer.
Q: Step 1 (High tide): Seawater enters the holding basin through ________ gates. | A: sluice | E: Đoạn B: "seawater flows through sluice gates into a basin."
Q: Step 2 (Low tide): Released water turns hydroelectric ________ to generate power. | A: turbine(s) | E: Đoạn B: "released through hydroelectric turbines" (hệ thống tự chấp nhận cả turbine và turbines).
Q: Estimated cost reduction from standardised blades: ________. | A: 30%/thirty percent | E: Đoạn C: "by thirty percent" (dấu / cho phép chấp nhận nhiều đáp án tương đương).

[GROUP]
TYPE: Map, Diagram Label
INSTRUCTION: Label the diagram below using the options A–D (hoặc bỏ dòng LEGEND để học viên tự gõ từ).
LEGEND: A. Sluice gate; B. Hydroelectric turbine; C. Concrete foundation; D. Holding basin
Q: Component 1 — Controls seawater entering during rising tide | A: A | E: Đoạn B: "seawater flows through sluice gates".
Q: Component 2 — Anchors underwater turbine and forms an artificial reef | A: C | E: Đoạn D: "concrete foundations even act as artificial reefs".

[GROUP]
TYPE: Short Answer
INSTRUCTION: Answer the questions below. Choose NO MORE THAN TWO WORDS AND/OR A NUMBER from the passage for each answer.
Q: What type of specialised metal mixtures are needed to resist harsh ocean conditions? | A: (specialised) alloys | E: Đoạn C: "demand specialised alloys" (từ trong ngoặc đơn là tùy chọn).
Q: By which year do analysts expect island nations to pair tidal arrays with battery storage? | A: 2040 | E: Đầu đoạn E: "Looking ahead to 2040".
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
  if (/true.*false.*not\s*given/i.test(t)) return 'True - False - Not Given';
  if (/yes.*no.*not\s*given/i.test(t)) return 'Yes - No - Not Given';
  if (/sentence\s*ending/i.test(t)) return 'Matching Sentence Endings';
  if (/word\s*bank|box\s*of\s*words|summary.*list|summary.*word/i.test(t)) {
    return 'Summary Completion (Word Bank)';
  }
  if (/short[\s-]?answer/i.test(t)) return 'Short Answer';
  if (/classification|categor/i.test(t)) return 'Classification';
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

function formatOptionLine(seg: string): string {
  const m = seg.trim().match(/^([A-Z])[.):\s]+(.*)$/i);
  if (!m) return seg.trim();
  return `${m[1].toUpperCase()}. ${m[2].trim()}`;
}

function detectParagraphLettersFromPassage(passageText: string, answersList: string[]): string[] {
  const letters = new Set<string>();
  const lines = passageText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  for (const line of lines) {
    const m = line.match(
      /^(?:(?:Paragraph|Section)\s+([A-Z])|([A-Z])[.)]|\[([A-Z])\]|([A-Z])(?=\s+[A-Z"“‘(]))\b/
    );
    if (m) {
      const ch = m[1] || m[2] || m[3] || m[4];
      if (ch && ch >= 'A' && ch <= 'N') letters.add(ch);
    }
  }
  let maxCode = 'A'.charCodeAt(0);
  for (const ans of answersList) {
    ans.split(',').forEach((part) => {
      const ch = part.trim().toUpperCase();
      if (/^[A-N]$/.test(ch)) maxCode = Math.max(maxCode, ch.charCodeAt(0));
    });
  }
  const highest = Math.max(
    maxCode,
    ...Array.from(letters).map((l) => l.charCodeAt(0))
  );
  const res: string[] = [];
  for (let c = 'A'.charCodeAt(0); c <= highest; c++) res.push(String.fromCharCode(c));
  return res;
}

function parseGroupsSection(rawGroups: string[], passageText = ''): BuiltQuestionGroup[] {
  const groups: BuiltQuestionGroup[] = [];

  rawGroups.forEach((block, gIdx) => {
    const rawLines = block
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    // Pre-pass: merge standalone OPTS: lines (either before or after Q:) onto the corresponding Q: line
    const lines: string[] = [];
    let pendingOpts: string | null = null;
    for (const line of rawLines) {
      if (/^OPTS:/i.test(line)) {
        const optsBody = line
          .replace(/^OPTS:/i, '')
          .trim()
          .split(';')
          .map((s) => s.trim())
          .filter(Boolean)
          .map(formatOptionLine)
          .join('; ');
        if (
          lines.length > 0 &&
          /^Q:/i.test(lines[lines.length - 1]) &&
          !/\|\s*OPTS:/i.test(lines[lines.length - 1])
        ) {
          lines[lines.length - 1] = `${lines[lines.length - 1]} | OPTS: ${optsBody}`;
        } else {
          pendingOpts = optsBody;
        }
      } else if (/^Q:/i.test(line) && pendingOpts) {
        lines.push(/\|\s*OPTS:/i.test(line) ? line : `${line} | OPTS: ${pendingOpts}`);
        pendingOpts = null;
      } else {
        lines.push(line);
      }
    }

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
          .split(/\s*[;|]\s*(?=(?:[ivx]+|[A-Z])[.):\s]+)/i)
          .map((s) => s.trim())
          .filter(Boolean);
        segments.forEach((seg) => {
          const m = seg.match(/^([ivx]+|[A-Z])[.):\s]+(.*)$/i);
          if (m) {
            legend.push({ key: m[1].trim(), text: m[2].trim() });
          } else {
            legend.push({ key: String(legend.length + 1), text: seg });
          }
        });
      } else if (/^Q:/i.test(line)) {
        const parts = line.split(/\s*\|\s*(?=(?:OPTS|A|E):)/i).map((p) => p.trim());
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
              .filter(Boolean)
              .map(formatOptionLine);
          }
        });

        // Auto-extract inline parenthesized legend like "(A Nigel Franks; B Marc Hauser; ...)" if group has no LEGEND yet
        if (legend.length === 0 && /Matching|Classification/i.test(type)) {
          const inlineMatch = prompt.match(
            /^([\s\S]*?)\s*\(([A-Z][\s.):]+[^)]+(?:;\s*[A-Z][\s.):]+[^)]+)+)\)\s*$/i
          );
          if (inlineMatch) {
            prompt = inlineMatch[1].trim();
            inlineMatch[2]
              .split(';')
              .map((s) => s.trim())
              .filter(Boolean)
              .forEach((seg) => {
                const m = seg.match(/^([A-Z])[.):\s]+(.*)$/i);
                if (m) legend.push({ key: m[1].toUpperCase(), text: m[2].trim() });
              });
          }
        } else if (legend.length > 0 && /Matching|Classification/i.test(type)) {
          prompt = prompt
            .replace(/\s*\(([A-Z][\s.):]+[^)]+(?:;\s*[A-Z][\s.):]+[^)]+)+)\)\s*$/i, '')
            .trim();
        }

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
            finalOptions && !/Gap Filling|Summary Completion/i.test(type) && /\s+_{3,}$/.test(prompt)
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

    // Post-pass safeguards so imported groups are NEVER unanswerable:
    if (questions.length > 0) {
      // 1. Gap Filling with LEGEND -> Summary Completion (Word Bank)
      if (type === 'Gap Filling' && legend.length > 0) {
        type = 'Summary Completion (Word Bank)';
      }

      // 2. Matching Information with multi-answer (e.g. A: B,F) -> Multiple Choice (Many Answers)
      if (type === 'Matching Information' && questions.some((q) => q.answer.includes(','))) {
        type = 'Multiple Choice (Many Answers)';
        const letters = detectParagraphLettersFromPassage(
          passageText,
          questions.map((q) => q.answer)
        );
        const paraOpts = letters.map((ch) => `${ch}. Paragraph ${ch}`);
        questions.forEach((q) => {
          if (!q.options || q.options.length === 0) q.options = paraOpts;
          const ansList = q.answer
            .split(',')
            .map((s) => s.trim().toUpperCase())
            .filter(Boolean)
            .sort();
          q.answer = ansList.join(',');
          q.maxSelect = Math.max(2, ansList.length);
        });
      }

      // 3. Matching Information missing LEGEND -> auto-build A..N from [PASSAGE]
      if (type === 'Matching Information' && legend.length === 0) {
        const letters = detectParagraphLettersFromPassage(
          passageText,
          questions.map((q) => q.answer)
        );
        letters.forEach((ch) => legend.push({ key: ch, text: `Paragraph ${ch}` }));
        questions.forEach((q) => {
          if (!q.options || q.options.length === 0) q.options = letters;
        });
      }

      // Ensure all Matching / Legend groups propagate legend keys to question.options
      if (legend.length > 0) {
        const keys = legend.map((l) => l.key);
        questions.forEach((q) => {
          if (!q.options || q.options.length === 0) q.options = keys;
        });
      }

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
  const groups = parseGroupsSection(groupBlocks, paragraphsText);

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
