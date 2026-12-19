import { SpeakingExam } from '../types';

export const SPEAKING_EXAMS: SpeakingExam[] = [
  {
    id: 'speak-p1-work-study',
    title: 'Work or Studies',
    format: 'single',
    source: 'Forecast Quý 4 / Cô Hòa',
    partLabel: 'Part 1',
    tag: 'Đề thường gặp',
    defaultMinutes: 5,
    attemptsCount: 2410,
    questions: [
      {
        id: 1,
        partNumber: 1,
        question: 'Do you work or are you a student at the moment?',
        speakSeconds: 45,
        sampleAnswer:
          'At the moment, I am a third-year university student majoring in International Business. Alongside my coursework, I also do a part-time internship at a logistics firm so I can apply what I learn in lectures to real-world projects.'
      },
      {
        id: 2,
        partNumber: 1,
        question: 'What do you enjoy most about your major or your job?',
        speakSeconds: 45,
        sampleAnswer:
          'What appeals to me most is the problem-solving aspect. Every case study requires analysing market trends and collaborating with teammates, which keeps my routine dynamic rather than repetitive.'
      },
      {
        id: 3,
        partNumber: 1,
        question: 'Would you like to change anything about your study or work schedule in the future?',
        speakSeconds: 45,
        sampleAnswer:
          'If I could tweak one thing, I would prefer slightly more flexible morning hours. I tend to be far more productive later in the day, so starting around nine-thirty would definitely boost my concentration.'
      }
    ]
  },
  {
    id: 'speak-p1-hometown',
    title: 'Hometown & Daily Neighbourhood',
    format: 'single',
    source: 'Forecast Quý 4 / Cô Hòa',
    partLabel: 'Part 1',
    tag: 'Đề thường gặp',
    defaultMinutes: 5,
    attemptsCount: 1890,
    questions: [
      {
        id: 1,
        partNumber: 1,
        question: 'Where is your hometown and what is it known for?',
        speakSeconds: 45,
        sampleAnswer:
          'I come from a lively coastal city in central Vietnam that is widely known for its sandy beaches, historic bridges, and vibrant street food culture.'
      },
      {
        id: 2,
        partNumber: 1,
        question: 'Has your neighbourhood changed much over the past few years?',
        speakSeconds: 45,
        sampleAnswer:
          'Yes, it has undergone noticeable modernisation. Several leafy walking paths and independent coffee shops have sprung up recently, making the area much more pedestrian-friendly for local residents.'
      },
      {
        id: 3,
        partNumber: 1,
        question: 'Is your hometown a good place for young people to live?',
        speakSeconds: 45,
        sampleAnswer:
          'Overall, I would say yes. Compared with mega-cities, living costs remain fairly affordable while still offering decent career prospects and plenty of outdoor recreational spaces.'
      }
    ]
  },
  {
    id: 'speak-p1-hobbies',
    title: 'Hobbies, Music & Free Time',
    format: 'single',
    source: 'Đề trung tâm Cô Hòa',
    partLabel: 'Part 1',
    tag: 'Đề thường gặp',
    defaultMinutes: 5,
    attemptsCount: 1540,
    questions: [
      {
        id: 1,
        partNumber: 1,
        question: 'What do you usually like to do in your spare time?',
        speakSeconds: 45,
        sampleAnswer:
          'When I have free time, I mostly enjoy listening to acoustic playlists and going for a light jog around the local park to clear my head after studying.'
      },
      {
        id: 2,
        partNumber: 1,
        question: 'Have your hobbies changed since you were a child?',
        speakSeconds: 45,
        sampleAnswer:
          'Yes, quite a bit. As a child I spent hours drawing and playing board games, whereas nowadays I lean toward more active outdoor pursuits and podcasts.'
      }
    ]
  },
  {
    id: 'speak-p2-skill',
    title: 'A Practical Skill You Learned Outside School',
    format: 'single',
    source: 'Đề trung tâm Cô Hòa',
    partLabel: 'Part 2',
    tag: 'Đề mới quý này',
    defaultMinutes: 4,
    attemptsCount: 1320,
    questions: [
      {
        id: 1,
        partNumber: 2,
        question: 'Describe a practical skill you learned outside of school or university.',
        cueBullets: [
          'What the skill is',
          'How and when you learned it',
          'What challenges you faced while learning it',
          'And explain why this skill is useful to you today'
        ],
        prepSeconds: 60,
        speakSeconds: 120,
        sampleAnswer:
          'One practical skill I picked up outside formal education is cooking balanced home-cooked meals, which I taught myself about two years ago when I moved into a shared apartment. At first, I relied heavily on short tutorial videos and made plenty of minor disasters—either over-seasoning sauces or burning stir-fried vegetables because I misjudged the heat. However, through steady trial and error, I learned how to prep ingredients efficiently and combine herbs and spices by taste rather than rigidly following recipes. Today, this skill saves me a considerable amount of money each month, helps me eat far more nutritiously, and even gives me a relaxing way to unwind with friends on weekends.'
      }
    ]
  },
  {
    id: 'speak-p3-technology',
    title: 'Technology, Remote Work & Communication',
    format: 'single',
    source: 'Forecast Quý 4 / Cô Hòa',
    partLabel: 'Part 3',
    tag: 'Thảo luận chuyên sâu',
    defaultMinutes: 6,
    attemptsCount: 960,
    questions: [
      {
        id: 1,
        partNumber: 3,
        question: 'How has digital communication changed the way people maintain friendships?',
        speakSeconds: 60,
        sampleAnswer:
          'Digital messaging has made staying in touch across time zones almost effortless, allowing old classmates or relatives abroad to share daily updates instantly. That said, convenience sometimes comes at the expense of depth, as brief reactions online can gradually replace meaningful face-to-face conversations.'
      },
      {
        id: 2,
        partNumber: 3,
        question: 'Do you think older generations struggle more than younger people to adapt to new technology?',
        speakSeconds: 60,
        sampleAnswer:
          'To some extent, yes, largely because younger generations grow up immersed in touchscreens and intuitive interfaces. However, when software is thoughtfully designed with clear fonts and patient guidance from family members, many older adults become surprisingly confident users.'
      }
    ]
  },
  {
    id: 'speak-full-1',
    title: '[Full Speaking Test 01] Travel, Memorable Journey & Global Tourism',
    format: 'full',
    source: 'Bộ đề chuẩn Cô Hòa 2026',
    partLabel: 'Full 3 Parts',
    tag: 'Full Test CBT',
    defaultMinutes: 14,
    attemptsCount: 845,
    questions: [
      // Part 1 Topic 1: Travel & Holidays (3 questions)
      {
        id: 1,
        partNumber: 1,
        question: 'Do you enjoy travelling to new places during your holidays?',
        speakSeconds: 45,
        sampleAnswer:
          'Absolutely. Travelling gives me a refreshing break from everyday routines and lets me experience regional cuisine and local architecture firsthand.'
      },
      {
        id: 2,
        partNumber: 1,
        question: 'Do you prefer travelling alone or with family and friends?',
        speakSeconds: 45,
        sampleAnswer:
          'Generally, I prefer travelling with a small group of close friends because sharing memorable moments and splitting accommodation costs makes the trip both livelier and more budget-friendly.'
      },
      {
        id: 3,
        partNumber: 1,
        question: 'What kind of accommodation do you usually choose when you travel?',
        speakSeconds: 45,
        sampleAnswer:
          'I usually book boutique homestays or small local hotels because they feel warmer than large chains and the hosts often give great food recommendations.'
      },
      // Part 1 Topic 2: Daily Routine & Morning Habits (3 questions)
      {
        id: 4,
        partNumber: 1,
        question: 'What is your favourite part of the day?',
        speakSeconds: 45,
        sampleAnswer:
          'My favourite time is early morning before 8 a.m. Everything feels calm and unhurried, which makes it ideal for planning my priorities over a cup of coffee.'
      },
      {
        id: 5,
        partNumber: 1,
        question: 'Do you follow the same routine on weekends as on weekdays?',
        speakSeconds: 45,
        sampleAnswer:
          'Not really. Weekdays are fairly structured around classes and deadlines, while on weekends I sleep in a little and keep my afternoons flexible for family or exercise.'
      },
      {
        id: 6,
        partNumber: 1,
        question: 'Is there anything about your daily schedule you would like to improve?',
        speakSeconds: 45,
        sampleAnswer:
          'I would like to cut down on scrolling on my phone late at night so I can fall asleep earlier and wake up feeling more refreshed.'
      },
      // Part 1 Topic 3: Weather & Seasons (2 questions)
      {
        id: 7,
        partNumber: 1,
        question: 'What kind of weather do you like the most?',
        speakSeconds: 45,
        sampleAnswer:
          'I love cool, breezy autumn weather when the humidity drops and you can walk outside comfortably without needing heavy jackets.'
      },
      {
        id: 8,
        partNumber: 1,
        question: 'Does the weather affect your mood or daily plans?',
        speakSeconds: 45,
        sampleAnswer:
          'Definitely. Bright sunshine tends to make me feel much more energetic, whereas prolonged heavy rain often nudges me toward indoor activities like reading.'
      },
      // Part 2: Cue Card
      {
        id: 9,
        partNumber: 2,
        question: 'Describe a memorable journey you took by public transport.',
        cueBullets: [
          'Where you went and why',
          'What type of transport you used',
          'What happened during the journey',
          'And explain why you still remember it clearly'
        ],
        prepSeconds: 60,
        speakSeconds: 120,
        sampleAnswer:
          'A journey that stands out vividly in my memory is a scenic coastal train trip I took with my cousin from Da Nang to Hue last spring. Instead of flying or taking a bus, we chose the daytime railway specifically for its panoramic views along the Hai Van Pass. Throughout the three-hour ride, lush mountain slopes rose steeply on one side while turquoise waves crashed against rocky cliffs on the other. We even struck up a warm conversation with an elderly retired teacher sitting across from us, who shared fascinating stories about local history. I still cherish that trip because it taught me that slowing down can turn ordinary transit into the highlight of a holiday.'
      },
      // Part 3: Discussion
      {
        id: 10,
        partNumber: 3,
        question: 'What are the main environmental impacts of mass international tourism?',
        speakSeconds: 60,
        sampleAnswer:
          'Mass tourism generates substantial carbon emissions from long-haul flights and places immense strain on local water supplies and waste management systems. In fragile coastal or heritage destinations, overcrowding can also erode ecosystems and drive up housing prices for local residents unless authorities enforce sustainable visitor limits.'
      },
      {
        id: 11,
        partNumber: 3,
        question: 'How can governments encourage tourists to travel more sustainably?',
        speakSeconds: 60,
        sampleAnswer:
          'Authorities can invest in clean rail networks to replace short-haul flights, introduce eco-certifications for hotels, and channel tourism taxes directly into conservation projects.'
      }
    ]
  }
];
