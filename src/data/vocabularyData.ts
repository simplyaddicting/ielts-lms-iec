import { VocabTopic } from '../types';

export const VOCAB_TOPICS: VocabTopic[] = [
  {
    id: 'vocab-env',
    title: 'Environment & Climate',
    subtitle: 'Từ vựng học thuật về môi trường, biến đổi khí hậu & năng lượng xanh',
    iconName: 'Leaf',
    color: 'from-emerald-600 to-teal-500',
    bandRange: 'Band 6.5 – 8.0',
    cards: [
      {
        id: 'env-1',
        word: 'Sustainable',
        pos: 'ADJ.',
        ipa: '/səˈsteɪ.nə.bəl/',
        meaningVi: 'Bền vững, có thể duy trì lâu dài không gây hại tài nguyên',
        definitionEn: 'Able to continue over a period of time without causing damage to the environment.',
        example: 'Cities must invest in sustainable public transport to lower carbon emissions.',
        collocations: ['sustainable development', 'environmentally sustainable', 'sustainable agriculture'],
        bandLevel: 'Band 7.0'
      },
      {
        id: 'env-2',
        word: 'Mitigate',
        pos: 'VERB',
        ipa: '/ˈmɪt.ɪ.ɡeɪt/',
        meaningVi: 'Giảm nhẹ, làm dịu bớt (tác hại, rủi ro)',
        definitionEn: 'To make something less harmful, unpleasant, or severe.',
        example: 'Planting coastal mangroves helps mitigate the impact of tropical storms.',
        collocations: ['mitigate climate change', 'mitigate the effects of', 'mitigate risks'],
        bandLevel: 'Band 7.5'
      },
      {
        id: 'env-3',
        word: 'Degradation',
        pos: 'NOUN',
        ipa: '/ˌdeɡ.rəˈdeɪ.ʃən/',
        meaningVi: 'Sự suy thoái, xuống cấp (đất đai, môi trường)',
        definitionEn: 'The process in which the beauty or quality of something is destroyed or spoiled.',
        example: 'Intensive farming has accelerated soil degradation across arid regions.',
        collocations: ['environmental degradation', 'soil degradation', 'habitat degradation'],
        bandLevel: 'Band 7.5'
      },
      {
        id: 'env-4',
        word: 'Renewable',
        pos: 'ADJ.',
        ipa: '/rɪˈnjuː.ə.bəl/',
        meaningVi: 'Có thể tái tạo được (năng lượng mặt trời, gió...)',
        definitionEn: 'Energy sources that are naturally replenished on a human timescale.',
        example: 'Transitioning to renewable energy is vital for long-term energy security.',
        collocations: ['renewable energy sources', 'renewable power', 'non-renewable fuels'],
        bandLevel: 'Band 6.5'
      }
    ],
    quiz: [
      {
        id: 'env-q1',
        question: 'Governments need urgent policies to ________ the severe consequences of rising sea levels.',
        options: ['mitigate', 'degradation', 'pollute', 'accelerate'],
        correctIndex: 0,
        explanation: '"Mitigate" (giảm nhẹ tác hại) đi rất tự nhiên với "the severe consequences".'
      },
      {
        id: 'env-q2',
        question: 'Overgrazing and deforestation are two leading causes of land ________.',
        options: ['renewable', 'sustainable', 'degradation', 'mitigate'],
        correctIndex: 2,
        explanation: '"Land degradation" (suy thoái đất) là collocation chuẩn học thuật IELTS.'
      },
      {
        id: 'env-q3',
        question: 'Which collocation best fits IELTS Writing Task 2?',
        options: ['sustainable development', 'sustainably grow up', 'mitigate happiness', 'renewable plastic'],
        correctIndex: 0,
        explanation: '"Sustainable development" (phát triển bền vững) là cụm từ ghi điểm cao.'
      }
    ]
  },
  {
    id: 'vocab-tech',
    title: 'Technology & Innovation',
    subtitle: 'Chủ đề công nghệ, tự động hóa, làm việc từ xa & trí tuệ nhân tạo',
    iconName: 'Cpu',
    color: 'from-brand-700 to-brand-500',
    bandRange: 'Band 7.0 – 8.5',
    cards: [
      {
        id: 'tech-1',
        word: 'Ubiquitous',
        pos: 'ADJ.',
        ipa: '/juːˈbɪk.wɪ.təs/',
        meaningVi: 'Có mặt ở khắp mọi nơi, phổ biến rộng rãi',
        definitionEn: 'Seeming to be everywhere or in several places at the same time.',
        example: 'Smartphones have become ubiquitous in both classrooms and workplaces.',
        collocations: ['become ubiquitous', 'ubiquitous technology', 'ubiquitous presence'],
        bandLevel: 'Band 8.0'
      },
      {
        id: 'tech-2',
        word: 'Streamline',
        pos: 'VERB',
        ipa: '/ˈstriːm.laɪn/',
        meaningVi: 'Tinh giản, tối ưu hóa quy trình cho hiệu quả hơn',
        definitionEn: 'To improve the effectiveness of an organisation or process by making it simpler.',
        example: 'Cloud software helps small firms streamline their accounting workflows.',
        collocations: ['streamline operations', 'streamline the process', 'streamline production'],
        bandLevel: 'Band 7.5'
      },
      {
        id: 'tech-3',
        word: 'Obsolete',
        pos: 'ADJ.',
        ipa: '/ˌɒb.səlˈiːt/',
        meaningVi: 'Lỗi thời, không còn được sử dụng nữa',
        definitionEn: 'No longer used because something newer and more effective exists.',
        example: 'Rapid automation may render certain repetitive factory jobs obsolete.',
        collocations: ['become obsolete', 'render something obsolete', 'obsolete equipment'],
        bandLevel: 'Band 7.5'
      }
    ],
    quiz: [
      {
        id: 'tech-q1',
        question: 'Modern digital tools can ________ administrative procedures and save valuable staff time.',
        options: ['obsolete', 'streamline', 'ubiquitous', 'hinder'],
        correctIndex: 1,
        explanation: '"Streamline administrative procedures" = tinh giản thủ tục hành chính.'
      },
      {
        id: 'tech-q2',
        question: 'Streaming platforms have rendered physical DVD rentals almost completely ________.',
        options: ['obsolete', 'sustainable', 'ubiquitous', 'mitigated'],
        correctIndex: 0,
        explanation: 'Cấu trúc "render something obsolete" (khiến cái gì trở nên lỗi thời) rất ăn điểm.'
      }
    ]
  },
  {
    id: 'vocab-edu',
    title: 'Education & Research',
    subtitle: 'Từ vựng về giáo dục đại học, kỹ năng tư duy & phương pháp học',
    iconName: 'GraduationCap',
    color: 'from-accent-600 to-amber-500',
    bandRange: 'Band 6.5 – 8.0',
    cards: [
      {
        id: 'edu-1',
        word: 'Curriculum',
        pos: 'NOUN',
        ipa: '/kəˈrɪk.jə.ləm/',
        meaningVi: 'Chương trình giảng dạy (ở trường học)',
        definitionEn: 'The group of subjects studied in a school, college, or university.',
        example: 'Financial literacy should be integrated into the secondary school curriculum.',
        collocations: ['national curriculum', 'school curriculum', 'broaden the curriculum'],
        bandLevel: 'Band 7.0'
      },
      {
        id: 'edu-2',
        word: 'Foster',
        pos: 'VERB',
        ipa: '/ˈfɒs.tər/',
        meaningVi: 'Nuôi dưỡng, thúc đẩy sự phát triển (tư duy, sáng tạo)',
        definitionEn: 'To encourage the development or growth of ideas or feelings.',
        example: 'Project-based learning fosters critical thinking and teamwork among students.',
        collocations: ['foster creativity', 'foster critical thinking', 'foster a sense of community'],
        bandLevel: 'Band 7.5'
      },
      {
        id: 'edu-3',
        word: 'Holistic',
        pos: 'ADJ.',
        ipa: '/həʊˈlɪs.tɪk/',
        meaningVi: 'Toàn diện, tổng thể',
        definitionEn: 'Dealing with or treating the whole of something and not just a part.',
        example: 'A holistic education balances academic exams with arts and physical well-being.',
        collocations: ['holistic approach', 'holistic education', 'holistic development'],
        bandLevel: 'Band 8.0'
      }
    ],
    quiz: [
      {
        id: 'edu-q1',
        question: 'Interactive classrooms ________ curiosity much more effectively than rote memorisation.',
        options: ['foster', 'curriculum', 'obsolete', 'degrade'],
        correctIndex: 0,
        explanation: '"Foster curiosity" = nuôi dưỡng trí tò mò.'
      },
      {
        id: 'edu-q2',
        question: 'Many educators advocate a ________ approach that values emotional well-being alongside grades.',
        options: ['holistic', 'ubiquitous', 'renewable', 'rigid'],
        correctIndex: 0,
        explanation: '"A holistic approach" = cách tiếp cận toàn diện.'
      }
    ]
  },
  {
    id: 'vocab-urban',
    title: 'Urbanization & Society',
    subtitle: 'Đô thị hóa, hạ tầng giao thông, nhà ở & chất lượng sống',
    iconName: 'Building2',
    color: 'from-indigo-700 to-purple-600',
    bandRange: 'Band 7.0 – 8.0',
    cards: [
      {
        id: 'urb-1',
        word: 'Congestion',
        pos: 'NOUN',
        ipa: '/kənˈdʒes.tʃən/',
        meaningVi: 'Sự tắc nghẽn (giao thông)',
        definitionEn: 'The state of being too crowded and blocked with traffic.',
        example: 'Expanding metro lines is the most reliable way to ease traffic congestion.',
        collocations: ['traffic congestion', 'alleviate congestion', 'congestion charges'],
        bandLevel: 'Band 7.0'
      },
      {
        id: 'urb-2',
        word: 'Infrastructure',
        pos: 'NOUN',
        ipa: '/ˈɪn.frə.strʌk.tʃər/',
        meaningVi: 'Cơ sở hạ tầng (đường sá, điện, nước, viễn thông)',
        definitionEn: 'The basic systems and services that a country or city needs to work properly.',
        example: 'Rapid population growth puts immense pressure on urban infrastructure.',
        collocations: ['public infrastructure', 'transport infrastructure', 'upgrade infrastructure'],
        bandLevel: 'Band 7.0'
      },
      {
        id: 'urb-3',
        word: 'Affordability',
        pos: 'NOUN',
        ipa: '/əˌfɔː.dəˈbɪl.ə.ti/',
        meaningVi: 'Khả năng chi trả, mức giá hợp túi tiền',
        definitionEn: 'The state of being cheap enough for ordinary people to buy or pay for.',
        example: 'Housing affordability remains a pressing concern for young professionals.',
        collocations: ['housing affordability', 'improve affordability', 'affordability crisis'],
        bandLevel: 'Band 7.5'
      }
    ],
    quiz: [
      {
        id: 'urb-q1',
        question: 'Congestion charges in city centres are designed to discourage driving and ease ________.',
        options: ['infrastructure', 'congestion', 'affordability', 'curriculum'],
        correctIndex: 1,
        explanation: '"Ease congestion" = giảm tắc nghẽn giao thông.'
      }
    ]
  }
];
