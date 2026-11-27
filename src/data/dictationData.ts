import { DictationTopic } from '../types';

export const DICTATION_TOPICS: DictationTopic[] = [
  {
    id: 'dict-daily',
    title: 'Everyday Campus & Services',
    level: 'Band 5.5 – 6.5',
    accent: 'British / Neutral English',
    description: 'Luyện nghe bắt từ khóa số liệu, lịch hẹn và giao tiếp đời sống (chuẩn Part 1).',
    sentences: [
      {
        id: 'd1-s1',
        fullText: 'Some students say that we should reserve study rooms online in advance.',
        blanks: ['students', 'reserve', 'advance'],
        translationVi: 'Một số sinh viên nói rằng chúng ta nên đặt trước phòng học trực tuyến.'
      },
      {
        id: 'd1-s2',
        fullText: 'The sports centre offers a free induction session every Thursday morning.',
        blanks: ['centre', 'induction', 'Thursday'],
        translationVi: 'Trung tâm thể thao cung cấp một buổi hướng dẫn miễn phí vào mỗi sáng thứ Năm.'
      },
      {
        id: 'd1-s3',
        fullText: 'Please remember to bring your student card when collecting library books.',
        blanks: ['remember', 'collecting', 'library'],
        translationVi: 'Vui lòng nhớ mang theo thẻ sinh viên khi đến nhận sách thư viện.'
      }
    ]
  },
  {
    id: 'dict-env',
    title: 'Environment & Green Cities',
    level: 'Band 6.5 – 7.5',
    accent: 'Academic English',
    description: 'Nghe chép chính tả từ vựng học thuật về khí hậu, năng lượng và đô thị xanh (chuẩn Part 4).',
    sentences: [
      {
        id: 'd2-s1',
        fullText: 'Coastal mangrove forests reduce wave energy and prevent shoreline erosion.',
        blanks: ['mangrove', 'energy', 'erosion'],
        translationVi: 'Rừng ngập mặn ven biển làm giảm năng lượng sóng và ngăn chặn xói mòn bờ biển.'
      },
      {
        id: 'd2-s2',
        fullText: 'Vertical farms recirculate unused moisture to cut water consumption dramatically.',
        blanks: ['recirculate', 'moisture', 'consumption'],
        translationVi: 'Nông trại thẳng đứng tuần hoàn độ ẩm dư thừa để cắt giảm đáng kể lượng nước tiêu thụ.'
      },
      {
        id: 'd2-s3',
        fullText: 'Urban planners are promoting rooftop gardens to counter the heat island effect.',
        blanks: ['planners', 'rooftop', 'effect'],
        translationVi: 'Các nhà quy hoạch đô thị đang thúc đẩy vườn trên mái để đối phó hiệu ứng đảo nhiệt.'
      }
    ]
  },
  {
    id: 'dict-work',
    title: 'Work, Career & Technology',
    level: 'Band 6.5 – 8.0',
    accent: 'International English',
    description: 'Luyện nghe tốc độ tự nhiên chủ đề làm việc từ xa, kỹ năng số và đổi mới.',
    sentences: [
      {
        id: 'd3-s1',
        fullText: 'Remote working arrangements allow employees to eliminate stressful daily commutes.',
        blanks: ['arrangements', 'eliminate', 'commutes'],
        translationVi: 'Chế độ làm việc từ xa cho phép nhân viên loại bỏ việc di chuyển hằng ngày căng thẳng.'
      },
      {
        id: 'd3-s2',
        fullText: 'Cloud software helps growing businesses streamline their accounting operations.',
        blanks: ['software', 'streamline', 'operations'],
        translationVi: 'Phần mềm đám mây giúp các doanh nghiệp đang phát triển tinh giản quy trình kế toán.'
      }
    ]
  },
  {
    id: 'dict-travel',
    title: 'Travel & Cultural Heritage',
    level: 'Band 6.0 – 7.0',
    accent: 'British English',
    description: 'Luyện nghe chủ đề du lịch bền vững, bảo tàng và di sản văn hóa (chuẩn Part 2).',
    sentences: [
      {
        id: 'd4-s1',
        fullText: 'Guided walking tours depart from the main museum entrance every hour.',
        blanks: ['Guided', 'depart', 'entrance'],
        translationVi: 'Các tour đi bộ có hướng dẫn khởi hành từ cổng chính bảo tàng mỗi giờ.'
      },
      {
        id: 'd4-s2',
        fullText: 'Public museums preserve cultural heritage and attract international visitors.',
        blanks: ['preserve', 'heritage', 'visitors'],
        translationVi: 'Các bảo tàng công lập bảo tồn di sản văn hóa và thu hút du khách quốc tế.'
      }
    ]
  }
];
