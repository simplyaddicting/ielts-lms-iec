import { ListeningExam } from '../types';

export const LISTENING_EXAMS: ListeningExam[] = [
  {
    id: 'list-single-1',
    title: 'Part 1: Booking a Community Sports Membership',
    format: 'single',
    source: 'Đề trung tâm Cô Hòa',
    partLabel: 'Part 1',
    partNumber: 1,
    questionTypes: ['Form Completion', 'Multiple Choice'],
    defaultMinutes: 10,
    attemptsCount: 1180,
    tag: 'Giao tiếp hàng ngày',
    parts: [
      {
        partNumber: 1,
        title: 'Community Sports Centre Registration',
        context: 'You will hear a telephone conversation between a receptionist at Riverside Sports Centre and a new resident asking about membership.',
        transcript: [
          {
            speaker: 'Receptionist',
            text: 'Good morning, Riverside Sports Centre, Hannah speaking. How can I help you today?'
          },
          {
            speaker: 'Daniel',
            text: 'Hi Hannah. I just moved into the neighbourhood and I would like to sign up for an off-peak gym and swimming membership.'
          },
          {
            speaker: 'Receptionist',
            text: 'Certainly! Our off-peak plan covers weekdays from six in the morning until four in the afternoon. The monthly fee is forty-two pounds, or you can save ten percent by paying annually.'
          },
          {
            speaker: 'Daniel',
            text: 'Forty-two pounds a month sounds reasonable. Does that include access to the badminton courts?'
          },
          {
            speaker: 'Receptionist',
            text: 'The swimming pool and fitness studio are completely included, though badminton courts require a small booking fee of six pounds per hour. Also, we offer a free induction session with a trainer every Thursday.'
          },
          {
            speaker: 'Daniel',
            text: 'Great, I would love to book the Thursday session. My surname is Whitaker—that is W-H-I-T-A-K-E-R. And I live at twenty-eight Maple Avenue.'
          },
          {
            speaker: 'Receptionist',
            text: 'Got it, Mr. Whitaker. Please bring a photo ID and a reusable water bottle when you come in, as we no longer sell single-use plastic bottles at reception.'
          }
        ],
        questionGroups: [
          {
            title: 'Questions 1–3',
            instruction: 'Complete the form below. Write ONE WORD AND/OR A NUMBER for each answer.',
            type: 'Form Completion',
            questions: [
              {
                id: 1,
                type: 'Form Completion',
                prompt: 'Monthly fee for off-peak membership: £________',
                answer: '42',
                hint: 'Nghe phần nhân viên lễ tân báo giá gói off-peak theo tháng.',
                explanation: 'Receptionist nói: "The monthly fee is forty-two pounds".'
              },
              {
                id: 2,
                type: 'Form Completion',
                prompt: 'Free trainer induction is held every ________.',
                answer: 'Thursday',
                hint: 'Chú ý thứ trong tuần có buổi hướng dẫn miễn phí với huấn luyện viên.',
                explanation: 'Receptionist: "we offer a free induction session with a trainer every Thursday."'
              },
              {
                id: 3,
                type: 'Form Completion',
                prompt: 'Applicant’s surname: ________',
                answer: 'Whitaker',
                hint: 'Nghe phần Daniel đánh vần họ của mình.',
                explanation: 'Daniel đánh vần: "W-H-I-T-A-K-E-R".'
              }
            ]
          },
          {
            title: 'Questions 4–5',
            instruction: 'Choose the correct letter, A, B, or C.',
            type: 'Multiple Choice',
            questions: [
              {
                id: 4,
                type: 'Multiple Choice',
                prompt: 'Which facility requires an extra hourly charge?',
                options: [
                  { key: 'A', text: 'The swimming pool' },
                  { key: 'B', text: 'The badminton courts' },
                  { key: 'C', text: 'The fitness studio' }
                ],
                answer: 'B',
                hint: 'Nghe câu trả lời của lễ tân khi Daniel hỏi về sân cầu lông.',
                explanation: 'Lễ tân nói hồ bơi và phòng tập đã bao gồm, chỉ có sân cầu lông (badminton courts) thu phí đặt 6 bảng/giờ.'
              },
              {
                id: 5,
                type: 'Multiple Choice',
                prompt: 'Why should Daniel bring his own reusable water bottle?',
                options: [
                  { key: 'A', text: 'The café is closed for renovation.' },
                  { key: 'B', text: 'Single-use plastic bottles are not sold at reception.' },
                  { key: 'C', text: 'Tap water is unavailable in the gym.' }
                ],
                answer: 'B',
                hint: 'Nghe câu cuối cùng của nhân viên lễ tân.',
                explanation: 'Lễ tân nói: "we no longer sell single-use plastic bottles at reception."'
              }
            ]
          }
        ]
      }
    ]
  },
  {
    id: 'list-full-1',
    title: '[Full Test 01] Campus Orientation & Marine Biology Lecture',
    format: 'full',
    source: 'Bộ đề chuẩn Cô Hòa 2026',
    partLabel: 'Full 4 Parts',
    questionTypes: ['Multiple Choice', 'Note Completion', 'Matching', 'Gap Filling'],
    defaultMinutes: 32,
    attemptsCount: 530,
    tag: 'Full Test CBT',
    parts: [
      {
        partNumber: 1,
        title: 'Part 1: Library Orientation Tour',
        context: 'A university librarian is welcoming first-year students to the main campus library.',
        transcript: [
          {
            speaker: 'Librarian',
            text: 'Welcome everyone to the Northgate University Library. Our ground floor houses the self-service borrowing machines and the quiet café. If you need group study rooms, head up to the second floor—remember you must reserve them online at least twenty-four hours in advance.'
          },
          {
            speaker: 'Librarian',
            text: 'Undergraduates may borrow up to fifteen books at a time for three weeks. Late returns incur a fine of fifty pence per day, except for short-loan textbooks which are charged hourly.'
          }
        ],
        questionGroups: [
          {
            title: 'Questions 1–3',
            instruction: 'Choose the correct letter, A, B, or C.',
            type: 'Multiple Choice',
            questions: [
              {
                id: 1,
                type: 'Multiple Choice',
                prompt: 'Where are the group study rooms located?',
                options: [
                  { key: 'A', text: 'On the ground floor' },
                  { key: 'B', text: 'On the first floor' },
                  { key: 'C', text: 'On the second floor' }
                ],
                answer: 'C',
                hint: 'Nghe vị trí của "group study rooms".',
                explanation: 'Thủ thư hướng dẫn: "head up to the second floor".'
              },
              {
                id: 2,
                type: 'Multiple Choice',
                prompt: 'How far in advance must students book a group room?',
                options: [
                  { key: 'A', text: '12 hours' },
                  { key: 'B', text: '24 hours' },
                  { key: 'C', text: '48 hours' }
                ],
                answer: 'B',
                hint: 'Nghe yêu cầu đặt phòng trực tuyến.',
                explanation: 'Thủ thư nói: "at least twenty-four hours in advance."'
              },
              {
                id: 3,
                type: 'Multiple Choice',
                prompt: 'How many books can an undergraduate borrow simultaneously?',
                options: [
                  { key: 'A', text: '10 books' },
                  { key: 'B', text: '15 books' },
                  { key: 'C', text: '20 books' }
                ],
                answer: 'B',
                hint: 'Nghe số lượng sách sinh viên đại học (undergraduates) được mượn.',
                explanation: 'Thủ thư nói: "Undergraduates may borrow up to fifteen books at a time".'
              }
            ]
          }
        ]
      },
      {
        partNumber: 2,
        title: 'Part 2: Protecting Coastal Mangroves',
        context: 'You will hear part of a lecture on the ecological value of coastal mangrove forests.',
        transcript: [
          {
            speaker: 'Lecturer',
            text: 'Today we are examining mangrove forests—remarkable salt-tolerant trees that thrive along tropical coastlines. Their tangled root systems act as natural barriers, reducing wave energy during severe storms and preventing shoreline erosion.'
          },
          {
            speaker: 'Lecturer',
            text: 'Beyond coastal protection, mangroves are exceptional carbon sinks. Scientists estimate that mangrove soils store up to four times more carbon per hectare than inland tropical rainforests. Restoring degraded mangrove belts is therefore one of the most cost-effective climate solutions available.'
          }
        ],
        questionGroups: [
          {
            title: 'Questions 4–6',
            instruction: 'Complete the lecture notes below. Write ONE WORD ONLY for each answer.',
            type: 'Note Completion',
            questions: [
              {
                id: 4,
                type: 'Note Completion',
                prompt: 'Mangrove root networks protect coastlines by lowering wave energy and stopping ________.',
                answer: 'erosion',
                hint: 'Nghe tác dụng của rễ rừng ngập mặn đối với bờ biển.',
                explanation: 'Giảng viên nói: "...preventing shoreline erosion."'
              },
              {
                id: 5,
                type: 'Note Completion',
                prompt: 'Mangrove soils lock away up to four times more ________ per hectare than inland rainforests.',
                answer: 'carbon',
                hint: 'Nghe đoạn nhắc đến "carbon sinks".',
                explanation: 'Giảng viên nói: "mangrove soils store up to four times more carbon per hectare".'
              },
              {
                id: 6,
                type: 'Note Completion',
                prompt: 'Rebuilding damaged mangrove zones is considered a highly cost-effective ________ solution.',
                answer: 'climate',
                hint: 'Nghe câu kết thúc bài giảng.',
                explanation: 'Giảng viên nói: "one of the most cost-effective climate solutions available."'
              }
            ]
          }
        ]
      },
      {
        partNumber: 3,
        title: 'Part 3: Research Project on Urban Microclimates',
        context: 'Two environmental science students, Maya and Liam, are discussing their field assignment with Dr. Evans.',
        transcript: [
          {
            speaker: 'Maya',
            text: 'Dr. Evans, we compared temperature readings across three city parks and noticed the shaded square with mature trees stayed nearly four degrees cooler than the concrete plaza.'
          },
          {
            speaker: 'Dr. Evans',
            text: 'Good observation. Before you submit the final report, make sure you calibrate the humidity sensors again—early morning condensation often skews the raw figures.'
          }
        ],
        questionGroups: [
          {
            title: 'Questions 7–9',
            instruction: 'Choose the correct letter, A, B, or C.',
            type: 'Multiple Choice',
            questions: [
              {
                id: 7,
                type: 'Multiple Choice',
                prompt: 'How much cooler was the tree-shaded square compared with the concrete plaza?',
                options: [
                  { key: 'A', text: 'About 2 degrees' },
                  { key: 'B', text: 'Nearly 4 degrees' },
                  { key: 'C', text: 'Over 6 degrees' }
                ],
                answer: 'B',
                hint: 'Nghe so sánh nhiệt độ của Maya.',
                explanation: 'Maya nói: "stayed nearly four degrees cooler than the concrete plaza."'
              },
              {
                id: 8,
                type: 'Multiple Choice',
                prompt: 'What does Dr. Evans advise the students to recalibrate before submission?',
                options: [
                  { key: 'A', text: 'The wind speed meters' },
                  { key: 'B', text: 'The humidity sensors' },
                  { key: 'C', text: 'The solar panels' }
                ],
                answer: 'B',
                hint: 'Nghe lời khuyên của Dr. Evans.',
                explanation: 'Dr. Evans nhắc: "make sure you calibrate the humidity sensors again".'
              },
              {
                id: 9,
                type: 'Multiple Choice',
                prompt: 'What causes the raw sensor readings to become inaccurate?',
                options: [
                  { key: 'A', text: 'Early morning condensation' },
                  { key: 'B', text: 'Traffic vibrations' },
                  { key: 'C', text: 'Battery voltage drops' }
                ],
                answer: 'A',
                hint: 'Nghe lý do sai số buổi sáng.',
                explanation: 'Dr. Evans giải thích: "early morning condensation often skews the raw figures."'
              }
            ]
          }
        ]
      },
      {
        partNumber: 4,
        title: 'Part 4: Deep-Ocean Thermal Vents and Early Life',
        context: 'You will hear part of a university marine biology lecture on hydrothermal vents.',
        transcript: [
          {
            speaker: 'Lecturer',
            text: 'In 1977, oceanographers exploring the Galapagos Rift discovered thriving ecosystems clustered around hydrothermal vents—places where superheated, mineral-rich water erupts from the ocean floor. Unlike surface food webs driven by sunlight, vent communities rely on chemosynthesis, a process in which specialized bacteria convert dissolved sulfur into organic nutrients.'
          },
          {
            speaker: 'Lecturer',
            text: 'Because these extreme environments mirror conditions thought to exist on ancient Earth—and potentially beneath the icy crust of moons like Europa—biologists study vent microbes to understand how life first emerged.'
          }
        ],
        questionGroups: [
          {
            title: 'Questions 10–12',
            instruction: 'Complete the lecture notes below. Write ONE WORD ONLY for each answer.',
            type: 'Gap Filling',
            questions: [
              {
                id: 10,
                type: 'Gap Filling',
                prompt: 'Hydrothermal vents release superheated water rich in minerals from the ocean ________.',
                answer: 'floor',
                hint: 'Nghe vị trí nước phun ra.',
                explanation: 'Giảng viên nói: "erupts from the ocean floor."'
              },
              {
                id: 11,
                type: 'Gap Filling',
                prompt: 'Bacteria around vents produce nutrients from dissolved ________ instead of sunlight.',
                answer: 'sulfur',
                hint: 'Nghe chất hóa học vi khuẩn chuyển hóa.',
                explanation: 'Giảng viên nói: "convert dissolved sulfur into organic nutrients."'
              },
              {
                id: 12,
                type: 'Gap Filling',
                prompt: 'Studying vent microbes may reveal clues about life on icy moons such as ________.',
                answer: 'Europa',
                hint: 'Nghe tên mặt trăng được nhắc ở câu cuối.',
                explanation: 'Giảng viên nhắc đến: "beneath the icy crust of moons like Europa".'
              }
            ]
          }
        ]
      }
    ]
  }
];
