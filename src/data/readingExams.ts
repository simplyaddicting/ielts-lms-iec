import { ReadingExam } from '../types';

export const READING_EXAMS: ReadingExam[] = [
  {
    id: 'read-single-1',
    title: 'Urban Vertical Farming and Future Food Security',
    format: 'single',
    source: 'Đề trung tâm Cô Hòa',
    passageLabel: 'Passage 1',
    passageNumber: 1,
    questionTypes: ['True / False / Not Given', 'Gap Filling'],
    defaultMinutes: 20,
    attemptsCount: 1420,
    coverGradient: 'from-brand-700 via-brand-600 to-accent-500',
    tag: 'Chủ đề Môi trường',
    parts: [
      {
        partNumber: 1,
        title: 'Urban Vertical Farming and Future Food Security',
        subtitle: 'You should spend about 20 minutes on Questions 1–8, which are based on Reading Passage 1 below.',
        paragraphs: [
          'As global urban populations expand rapidly, traditional horizontal agriculture faces mounting pressure from soil degradation, unpredictable weather, and long-distance supply chains. Vertical farming—the practice of cultivating crops in stacked indoor layers under controlled environmental conditions—has emerged as a promising supplement to conventional food production.',
          'Unlike open-field farms, indoor vertical facilities rely on hydroponic or aeroponic systems rather than soil. In hydroponics, plant roots are suspended in mineral-rich water solutions, while aeroponics mists the roots with a fine nutrient spray. Both techniques drastically reduce water consumption, using up to 90 percent less water than standard irrigation because unused moisture is captured, filtered, and recirculated.',
          'Artificial lighting plays a decisive role in these windowless structures. Early indoor farms struggled with high electricity bills caused by inefficient fluorescent bulbs. However, advances in light-emitting diode (LED) technology now allow growers to tailor specific wavelengths of red and blue light to match each plant species, accelerating photosynthesis while generating far less waste heat.',
          'Despite these advantages, vertical farming is not a universal replacement for rural agriculture. Staple calorie crops such as wheat, rice, and maize require vast amounts of energy per kilogram harvested, making them economically unviable indoors at current electricity prices. Consequently, most commercial vertical farms focus on fast-growing, high-margin produce like leafy greens, culinary herbs, and strawberries.',
          'Proponents argue that placing farms inside former warehouses near city centres shortens transport distances, reduces spoilage, and delivers fresher produce year-round. Critics counter that unless facilities are powered by renewable energy sources such as solar or wind, their carbon footprint may rival that of conventionally transported vegetables.'
        ],
        questionGroups: [
          {
            title: 'Questions 1–4',
            instruction: 'Do the following statements agree with the information given in Reading Passage 1? Choose TRUE, FALSE, or NOT GIVEN.',
            type: 'True / False / Not Given',
            questions: [
              {
                id: 1,
                type: 'True / False / Not Given',
                prompt: 'Aeroponic farming delivers nutrients to plant roots using a liquid mist rather than submerging them in water.',
                options: ['TRUE', 'FALSE', 'NOT GIVEN'],
                answer: 'TRUE',
                hint: 'Xem đoạn 2: so sánh giữa "hydroponics" và "aeroponics".',
                explanation: 'Đoạn 2 nêu rõ: "while aeroponics mists the roots with a fine nutrient spray" — hoàn toàn khớp với nhận định.'
              },
              {
                id: 2,
                type: 'True / False / Not Given',
                prompt: 'Modern LED lights emit more waste heat than the fluorescent bulbs used in early indoor farms.',
                options: ['TRUE', 'FALSE', 'NOT GIVEN'],
                answer: 'FALSE',
                hint: 'Đọc câu cuối đoạn 3 về công nghệ đèn LED.',
                explanation: 'Đoạn 3 nói đèn LED "generating far less waste heat" (tạo ra ít nhiệt thải hơn nhiều), ngược lại với nhận định.'
              },
              {
                id: 3,
                type: 'True / False / Not Given',
                prompt: 'Most consumers prefer the taste of indoor-grown strawberries over those grown outdoors.',
                options: ['TRUE', 'FALSE', 'NOT GIVEN'],
                answer: 'NOT GIVEN',
                hint: 'Tìm từ khóa "strawberries" ở đoạn 4 xem có nhắc đến khẩu vị người tiêu dùng không.',
                explanation: 'Đoạn 4 chỉ liệt kê strawberries là loại cây có lợi nhuận cao được trồng trong nhà, không đề cập đến sở thích hương vị của người tiêu dùng.'
              },
              {
                id: 4,
                type: 'True / False / Not Given',
                prompt: 'Growing wheat indoors is currently too expensive to be practical on a commercial scale.',
                options: ['TRUE', 'FALSE', 'NOT GIVEN'],
                answer: 'TRUE',
                hint: 'Kiểm tra đoạn 4 về các loại cây lương thực chính (staple calorie crops).',
                explanation: 'Đoạn 4 ghi: "wheat, rice, and maize require vast amounts of energy... making them economically unviable indoors at current electricity prices."'
              }
            ]
          },
          {
            title: 'Questions 5–8',
            instruction: 'Complete the summary below. Choose ONE WORD ONLY from the passage for each answer.',
            type: 'Gap Filling',
            questions: [
              {
                id: 5,
                type: 'Gap Filling',
                prompt: 'Vertical farms save water because leftover moisture is collected, cleaned, and ________.',
                answer: 'recirculated',
                hint: 'Tìm câu cuối đoạn 2 nói về tiết kiệm nước (90 percent less water).',
                explanation: 'Đoạn 2: "...unused moisture is captured, filtered, and recirculated."'
              },
              {
                id: 6,
                type: 'Gap Filling',
                prompt: 'Growers adjust red and blue light wavelengths from LEDs to speed up ________.',
                answer: 'photosynthesis',
                hint: 'Đọc đoạn 3 về bước sóng ánh sáng đỏ và xanh.',
                explanation: 'Đoạn 3: "...accelerating photosynthesis while generating far less waste heat."'
              },
              {
                id: 7,
                type: 'Gap Filling',
                prompt: 'Locating indoor farms in unused ________ near urban hubs cuts down food transport time.',
                answer: 'warehouses',
                hint: 'Xem câu đầu tiên của đoạn 5.',
                explanation: 'Đoạn 5: "placing farms inside former warehouses near city centres shortens transport distances."'
              },
              {
                id: 8,
                type: 'Gap Filling',
                prompt: 'To lower their carbon footprint, vertical farms need electricity from ________ energy.',
                answer: 'renewable',
                hint: 'Đọc câu cuối cùng của bài đọc.',
                explanation: 'Đoạn 5: "...unless facilities are powered by renewable energy sources such as solar or wind..."'
              }
            ]
          }
        ]
      }
    ]
  },
  {
    id: 'read-single-2',
    title: 'How Bilingualism Reshapes the Adult Brain',
    format: 'single',
    source: 'Simulation Q4',
    passageLabel: 'Passage 2',
    passageNumber: 2,
    questionTypes: ['Classification', 'Multiple Choice'],
    defaultMinutes: 20,
    attemptsCount: 985,
    coverGradient: 'from-violet-700 via-purple-600 to-fuchsia-600',
    tag: 'Chủ đề Khoa học',
    parts: [
      {
        partNumber: 1,
        title: 'How Bilingualism Reshapes the Adult Brain',
        subtitle: 'You should spend about 20 minutes on Questions 1–6, which are based on Reading Passage 2 below.',
        paragraphs: [
          'For much of the twentieth century, educators worried that learning two languages simultaneously might confuse young learners and delay academic progress. Modern neuroimaging studies, however, have overturned this assumption, showing that managing multiple linguistic systems strengthens executive control networks across the lifespan.',
          'Cognitive neuroscientist Dr. Elena Alvarez conducted longitudinal MRI scans of adult learners enrolled in intensive language courses. Her findings revealed noticeable increases in grey-matter density within the inferior parietal cortex after just six months of structured practice, even among participants aged over forty.',
          'Meanwhile, Professor Kenneth Osei focused on task-switching efficiency rather than structural brain changes. In laboratory trials, bilingual participants consistently outperformed monolinguals when asked to ignore misleading visual cues and shift rapidly between changing sorting rules.',
          'A third researcher, Dr. Linh Nguyen, examined how active language use interacts with healthy ageing. Reviewing medical records from three urban hospitals, her team observed that lifelong bilinguals tended to display symptoms of age-related memory decline several years later than monolinguals with comparable educational backgrounds.',
          'Nevertheless, researchers caution against viewing bilingualism as a magic shield. The cognitive benefits appear strongest when both languages are used regularly in daily conversation, rather than passively understood from occasional media exposure.'
        ],
        questionGroups: [
          {
            title: 'Questions 1–4',
            instruction: 'Classify the following research findings as belonging to:',
            type: 'Classification',
            legend: [
              { key: 'A', text: 'Dr. Elena Alvarez' },
              { key: 'B', text: 'Professor Kenneth Osei' },
              { key: 'C', text: 'Dr. Linh Nguyen' }
            ],
            questions: [
              {
                id: 1,
                type: 'Classification',
                prompt: 'Regular use of two languages is linked to a delayed onset of memory decline in older adults.',
                options: ['A', 'B', 'C'],
                answer: 'C',
                hint: 'Tìm đoạn nhắc đến "healthy ageing" và hồ sơ bệnh viện.',
                explanation: 'Đoạn 4 mô tả nghiên cứu của Dr. Linh Nguyen về lão hóa khỏe mạnh và suy giảm trí nhớ.'
              },
              {
                id: 2,
                type: 'Classification',
                prompt: 'Adult language learners showed measurable physical growth in a specific brain region within half a year.',
                options: ['A', 'B', 'C'],
                answer: 'A',
                hint: 'Xem đoạn 2 có cụm từ "grey-matter density" và "six months".',
                explanation: 'Đoạn 2: Dr. Elena Alvarez phát hiện tăng mật độ chất xám sau 6 tháng học ngôn ngữ.'
              },
              {
                id: 3,
                type: 'Classification',
                prompt: 'Bilingual speakers filter out distracting visual information more effectively during rule-change tests.',
                options: ['A', 'B', 'C'],
                answer: 'B',
                hint: 'Tìm từ khóa "task-switching" và "visual cues" ở đoạn 3.',
                explanation: 'Đoạn 3 nói về thí nghiệm chuyển đổi nhiệm vụ của Professor Kenneth Osei.'
              },
              {
                id: 4,
                type: 'Classification',
                prompt: 'Participants over the age of forty still exhibited structural brain adaptation.',
                options: ['A', 'B', 'C'],
                answer: 'A',
                hint: 'Kiểm tra câu cuối đoạn 2.',
                explanation: 'Đoạn 2 đề cập nghiên cứu của Dr. Elena Alvarez trên cả người học trên 40 tuổi.'
              }
            ]
          },
          {
            title: 'Questions 5–6',
            instruction: 'Choose the correct letter, A, B, or C.',
            type: 'Multiple Choice',
            questions: [
              {
                id: 5,
                type: 'Multiple Choice',
                prompt: 'What was a common belief among educators in the twentieth century?',
                options: [
                  'A. Learning two languages helped students read faster.',
                  'B. Bilingualism could hinder children’s academic development.',
                  'C. Adults were incapable of acquiring a second language.'
                ],
                answer: 'B',
                hint: 'Đọc câu mở đầu của đoạn 1.',
                explanation: 'Đoạn 1: "educators worried that learning two languages simultaneously might confuse young learners and delay academic progress."'
              },
              {
                id: 6,
                type: 'Multiple Choice',
                prompt: 'According to the final paragraph, when are the cognitive advantages of bilingualism most evident?',
                options: [
                  'A. When learners only watch foreign films occasionally.',
                  'B. When both languages are spoken actively in everyday life.',
                  'C. When a person memorizes grammar rules without speaking.'
                ],
                answer: 'B',
                hint: 'Đọc câu cuối cùng của đoạn 5.',
                explanation: 'Đoạn 5 khẳng định lợi ích rõ nhất khi cả hai ngôn ngữ được sử dụng thường xuyên trong giao tiếp hằng ngày.'
              }
            ]
          }
        ]
      }
    ]
  },
  {
    id: 'read-full-1',
    title: '[Full Test 01] Science, Architecture & Acoustic Design',
    format: 'full',
    source: 'Bộ đề chuẩn Cô Hòa 2026',
    passageLabel: 'Full 3 Passages',
    questionTypes: ['True / False / Not Given', 'Gap Filling', 'Multiple Choice'],
    defaultMinutes: 60,
    attemptsCount: 642,
    coverGradient: 'from-brand-900 via-brand-700 to-accent-600',
    tag: 'Full Test chuẩn CBT',
    parts: [
      {
        partNumber: 1,
        title: 'Passive Cooling in Traditional Desert Architecture',
        subtitle: 'Passage 1 of 3 — Recommended time: 20 minutes.',
        paragraphs: [
          'Long before mechanical air conditioning existed, builders in arid climates engineered dwellings that remained remarkably cool despite scorching daytime temperatures. By combining thick earthen walls with shaded courtyards and wind-catching towers, traditional architects harnessed natural physics to regulate indoor comfort.',
          'Adobe and rammed-earth walls possess high thermal mass, meaning they absorb solar heat slowly throughout the afternoon and release it gradually during the chilly desert night. Narrow streets and overhanging balconies also cast continuous shade, preventing direct sunlight from striking building facades.',
          'Modern sustainable architects are now revisiting these ancient strategies. Integrating wind catchers with contemporary insulation materials can cut residential cooling energy demand by more than half in hot, dry regions.'
        ],
        questionGroups: [
          {
            title: 'Questions 1–3',
            instruction: 'Choose TRUE, FALSE, or NOT GIVEN.',
            type: 'True / False / Not Given',
            questions: [
              {
                id: 1,
                type: 'True / False / Not Given',
                prompt: 'Thick earthen walls release stored daytime heat slowly during the night.',
                options: ['TRUE', 'FALSE', 'NOT GIVEN'],
                answer: 'TRUE',
                hint: 'Xem câu đầu đoạn 2 về "thermal mass".',
                explanation: 'Đoạn 2: "...absorb solar heat slowly throughout the afternoon and release it gradually during the chilly desert night."'
              },
              {
                id: 2,
                type: 'True / False / Not Given',
                prompt: 'Wide open avenues were preferred in desert towns to maximize sunlight exposure.',
                options: ['TRUE', 'FALSE', 'NOT GIVEN'],
                answer: 'FALSE',
                hint: 'Kiểm tra câu thứ hai của đoạn 2.',
                explanation: 'Bài đọc nói "Narrow streets and overhanging balconies also cast continuous shade" để tránh ánh nắng trực tiếp.'
              },
              {
                id: 3,
                type: 'True / False / Not Given',
                prompt: 'Combining traditional wind catchers with modern insulation can halve cooling energy use.',
                options: ['TRUE', 'FALSE', 'NOT GIVEN'],
                answer: 'TRUE',
                hint: 'Đọc câu cuối cùng của đoạn 3.',
                explanation: 'Đoạn 3: "...can cut residential cooling energy demand by more than half..."'
              }
            ]
          }
        ]
      },
      {
        partNumber: 2,
        title: 'The Science of Concert Hall Acoustics',
        subtitle: 'Passage 2 of 3 — Recommended time: 20 minutes.',
        paragraphs: [
          'Designing a world-class concert hall requires balancing clarity with warmth. When a violin note is played, sound waves travel directly to the listener’s ears, followed milliseconds later by reflections bouncing off side walls and ceilings.',
          'Acousticians refer to the persistence of sound after the source stops as reverberation time. For orchestral symphonies, an ideal reverberation time sits around two seconds; shorter times sound dry and lifeless, while excessive reverberation blurs fast musical passages.',
          'Interestingly, the audience itself alters a hall’s acoustics because clothing absorbs sound waves. To keep rehearsals consistent with live performances, engineers design upholstered seats that mimic the acoustic absorption of a seated person.'
        ],
        questionGroups: [
          {
            title: 'Questions 4–6',
            instruction: 'Complete the notes using ONE WORD ONLY from Passage 2.',
            type: 'Gap Filling',
            questions: [
              {
                id: 4,
                type: 'Gap Filling',
                prompt: 'The length of time sound continues after an instrument stops playing is called ________ time.',
                answer: 'reverberation',
                hint: 'Đọc câu đầu đoạn 2.',
                explanation: 'Đoạn 2: "...refer to the persistence of sound after the source stops as reverberation time."'
              },
              {
                id: 5,
                type: 'Gap Filling',
                prompt: 'Too much reverberation makes rapid sections of music sound blurred, whereas too little sounds ________.',
                answer: 'dry',
                hint: 'Xem câu thứ hai đoạn 2.',
                explanation: 'Đoạn 2: "...shorter times sound dry and lifeless..."'
              },
              {
                id: 6,
                type: 'Gap Filling',
                prompt: 'Concert hall seats are upholstered so they absorb sound similarly to a listener’s ________.',
                answer: 'clothing',
                hint: 'Xem đoạn 3 về khán giả và ghế ngồi.',
                explanation: 'Đoạn 3: "...because clothing absorbs sound waves."'
              }
            ]
          }
        ]
      },
      {
        partNumber: 3,
        title: 'Bioluminescence in Deep-Sea Ecosystems',
        subtitle: 'Passage 3 of 3 — Recommended time: 20 minutes.',
        paragraphs: [
          'Below two hundred metres in the open ocean, sunlight fades into near-total darkness. Yet this twilight zone is far from lifeless: an estimated three-quarters of deep-sea organisms produce their own chemical light through a reaction known as bioluminescence.',
          'Marine species deploy light for remarkably diverse purposes. Some squid release glowing clouds to startle predators and escape, while deep-sea anglerfish dangle luminous lures to attract curious prey within striking distance.',
          'Because blue-green wavelengths travel farthest through seawater, most oceanic bioluminescence glows in shades of blue. Only a handful of rare dragonfish can emit and detect red light, giving them a private searchlight invisible to other creatures.'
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
                prompt: 'Approximately what proportion of deep-sea creatures can generate their own light?',
                options: ['A. One quarter', 'B. Half', 'C. Three quarters'],
                answer: 'C',
                hint: 'Xem câu thứ hai của đoạn 1.',
                explanation: 'Đoạn 1: "an estimated three-quarters of deep-sea organisms produce their own chemical light."'
              },
              {
                id: 8,
                type: 'Multiple Choice',
                prompt: 'Why is blue the most common colour of marine bioluminescence?',
                options: [
                  'A. Blue chemical reactions require less oxygen.',
                  'B. Blue-green light travels the greatest distance underwater.',
                  'C. Predators are unable to see blue wavelengths.'
                ],
                answer: 'B',
                hint: 'Đọc câu đầu tiên của đoạn 3.',
                explanation: 'Đoạn 3: "Because blue-green wavelengths travel farthest through seawater..."'
              },
              {
                id: 9,
                type: 'Multiple Choice',
                prompt: 'What special advantage do certain rare dragonfish possess?',
                options: [
                  'A. They can produce and perceive red light unseen by most other species.',
                  'B. They can survive without any oxygen in the twilight zone.',
                  'C. They release glowing clouds to blind predators.'
                ],
                answer: 'A',
                hint: 'Đọc câu cuối cùng của đoạn 3.',
                explanation: 'Đoạn 3: "Only a handful of rare dragonfish can emit and detect red light, giving them a private searchlight invisible to other creatures."'
              }
            ]
          }
        ]
      }
    ]
  }
];
