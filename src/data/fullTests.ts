import { FullTestExam } from '../types';

export const FULL_TESTS: FullTestExam[] = [
  {
    id: 'full-test-01',
    title: 'Full Test 01: Science, Campus & Global Trends',
    readingId: 'read-full-1',
    listeningId: 'list-full-1',
    writingId: 'write-full-1',
    speakingId: 'speak-full-1',
    source: 'Đề trung tâm Cô Hòa',
    tag: 'Full 4 Kĩ năng Chuẩn CBT',
    attemptsCount: 640
  },
  {
    id: 'full-test-02',
    title: 'Full Test 02: Full 4 Kĩ năng (Speaking ghép 3 chủ đề Part 1 + P2 + P3)',
    readingId: 'read-full-1',
    listeningId: 'list-full-1',
    writingId: 'write-full-1',
    speakingId: 'speak-full-1',
    speakingPart1Ids: ['speak-p1-work-study', 'speak-p1-hometown', 'speak-p1-hobbies'],
    speakingPart2Id: 'speak-p2-skill',
    speakingPart3Id: 'speak-p3-technology',
    source: 'Bộ đề chuẩn Cô Hòa 2026',
    tag: 'Full 4 Kĩ năng Chuẩn CBT',
    attemptsCount: 412
  }
];
