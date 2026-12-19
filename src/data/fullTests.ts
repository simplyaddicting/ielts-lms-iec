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
    title: 'Full Test 02: Urban Life & Work Culture',
    readingId: 'read-single-1',
    listeningId: 'list-single-1',
    writingId: 'write-t1-line',
    speakingId: 'speak-full-1',
    speakingPart1Ids: ['speak-p1-work-study', 'speak-p1-hometown', 'speak-p1-hobbies'],
    speakingPart2Id: 'speak-p2-skill',
    speakingPart3Id: 'speak-p3-technology',
    source: 'Đề trung tâm Cô Hòa',
    tag: 'Bộ đề luyện tốc độ',
    attemptsCount: 412
  },
  {
    id: 'full-test-03',
    title: 'Full Test 03: Mind, Tech & Society',
    readingId: 'read-single-2',
    listeningId: 'list-full-1',
    writingId: 'write-t2-opinion',
    speakingId: 'speak-full-1',
    speakingPart1Ids: ['speak-p1-hometown', 'speak-p1-hobbies', 'speak-p1-work-study'],
    speakingPart2Id: 'speak-p2-skill',
    speakingPart3Id: 'speak-p3-technology',
    source: 'Simulation Q4',
    tag: 'Tổng hợp nâng cao',
    attemptsCount: 295
  }
];
