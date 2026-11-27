import { VideoLesson } from '../types';

export const VIDEO_LESSONS: VideoLesson[] = [
  {
    id: 'vid-intro-1',
    title: 'Lộ trình tự học IELTS từ 5.0 lên 7.5+ chuẩn CBT',
    category: 'Introduction',
    duration: '12:40',
    instructor: 'Cô Hòa IELTS',
    description: 'Hướng dẫn cách lập mục tiêu, phân bổ thời gian luyện 3 kỹ năng Reading, Listening, Writing và khai thác tối đa phòng thi CBT.',
    thumbnailGradient: 'from-brand-800 via-brand-600 to-accent-500',
    keyTakeaways: [
      'Cách đặt Band mục tiêu thực tế theo số tháng còn lại trước ngày thi.',
      'Quy tắc 70/30: 70% luyện chuyên sâu từng dạng bài (Practice), 30% bấm giờ thi thử (Mock).',
      'Cách ghi chép từ vựng theo chủ đề và ôn lại bằng Flashcard mỗi ngày.'
    ]
  },
  {
    id: 'vid-intro-2',
    title: 'Hướng dẫn sử dụng công cụ Highlight & Note trong bài thi máy',
    category: 'Introduction',
    duration: '08:15',
    instructor: 'Cô Hòa IELTS',
    description: 'Mẹo tận dụng giao diện chia đôi màn hình, bôi đen từ khóa và điều hướng nhanh câu hỏi trên máy tính.',
    thumbnailGradient: 'from-purple-800 via-brand-600 to-violet-500',
    keyTakeaways: [
      'Chỉ highlight từ khóa định vị (tên riêng, năm, thuật ngữ) để tránh rối mắt.',
      'Dùng nút Flag đánh dấu câu phân vân để quay lại kiểm tra ở 5 phút cuối.'
    ]
  },
  {
    id: 'vid-read-1',
    title: 'Chiến thuật xử lý True / False / Not Given không bị bẫy',
    category: 'Reading',
    duration: '18:25',
    instructor: 'Cô Hòa IELTS',
    description: 'Phân biệt rạch ròi giữa FALSE (mâu thuẫn trực tiếp) và NOT GIVEN (không đủ cơ sở kết luận) qua 5 ví dụ thực chiến.',
    thumbnailGradient: 'from-indigo-800 via-brand-600 to-sky-500',
    keyTakeaways: [
      'Gạch chân từ cực đoan (all, only, never, most) trong câu hỏi trước khi đọc bài.',
      'Không bao giờ suy diễn bằng kiến thức ngoài bài đọc.',
      'Luôn đối chiếu chủ ngữ, động từ chính và trạng từ chỉ mức độ.'
    ]
  },
  {
    id: 'vid-read-2',
    title: 'Kỹ năng Skimming & Scanning cho Gap Filling tốc độ cao',
    category: 'Reading',
    duration: '15:50',
    instructor: 'Cô Hòa IELTS',
    description: 'Xác định từ loại cần điền (danh từ, động từ, tính từ) và bắt Paraphrase chuẩn xác trong đoạn văn.',
    thumbnailGradient: 'from-violet-800 via-purple-600 to-fuchsia-500',
    keyTakeaways: [
      'Đọc kỹ giới hạn từ (ONE WORD ONLY / NO MORE THAN TWO WORDS).',
      'Dự đoán loại từ và nghĩa của ô trống trước khi dò vào bài đọc.'
    ]
  },
  {
    id: 'vid-list-1',
    title: 'Tránh bẫy đổi thông tin (Distractors) trong Listening Part 1',
    category: 'Listening',
    duration: '14:10',
    instructor: 'Thầy Minh Quân',
    description: 'Nhận diện các tín hiệu sửa thông tin như "Actually", "Wait, sorry", "Used to be" để đạt trọn 10/10 Part 1.',
    thumbnailGradient: 'from-accent-600 via-orange-500 to-amber-400',
    keyTakeaways: [
      'Không vội chốt đáp án ngay khi nghe con số đầu tiên.',
      'Chú ý chính tả tên riêng, đơn vị tiền tệ và số ít/số nhiều.'
    ]
  },
  {
    id: 'vid-list-2',
    title: 'Bắt Signposting Words khi nghe bài giảng Academic Part 4',
    category: 'Listening',
    duration: '16:30',
    instructor: 'Thầy Minh Quân',
    description: 'Theo kịp mạch bài giảng dài 5 phút liên tục nhờ nhận diện từ nối chuyển ý và phương pháp nghe chính tả đục lỗ.',
    thumbnailGradient: 'from-brand-700 via-purple-600 to-orange-500',
    keyTakeaways: [
      'Đọc trước toàn bộ tiêu đề phụ của Note Completion trong 30 giây chuẩn bị.',
      'Luyện Dictation 10 phút mỗi ngày để tăng tốc độ phản xạ âm nối.'
    ]
  },
  {
    id: 'vid-write-1',
    title: 'Công thức viết Overview Band 7.5+ cho Writing Task 1',
    category: 'Writing',
    duration: '21:05',
    instructor: 'Cô Hòa IELTS',
    description: 'Cách chọn 2–3 đặc điểm nổi bật nhất của Line Graph, Bar Chart, Pie Chart mà không sa đà liệt kê số liệu.',
    thumbnailGradient: 'from-brand-900 via-brand-600 to-accent-500',
    keyTakeaways: [
      'Overview chỉ cần 2 câu súc tích: xu hướng tổng thể + đối tượng cao nhất/thấp nhất.',
      'Tuyệt đối không đưa số liệu chi tiết vào đoạn Overview.'
    ]
  },
  {
    id: 'vid-write-2',
    title: 'Nghệ thuật Paraphrase đề bài Writing Task 2 không bị gượng ép',
    category: 'Writing',
    duration: '19:45',
    instructor: 'Cô Hòa IELTS',
    description: 'Kết hợp 3 kỹ thuật: đổi cấu trúc câu (chủ động ↔ bị động), đổi từ loại (Word Form) và thay cụm từ đồng nghĩa học thuật.',
    thumbnailGradient: 'from-orange-600 via-accent-500 to-brand-600',
    keyTakeaways: [
      'Tránh dịch word-by-word bằng từ điển đồng nghĩa gây sai sắc thái.',
      'Ưu tiên thay đổi cấu trúc ngữ pháp kết hợp với collocation tự nhiên.'
    ]
  }
];
