import { WritingExam } from '../types';

export const WRITING_EXAMS: WritingExam[] = [
  {
    id: 'write-t1-line',
    title: 'Digital vs Traditional Advertising Spend (2015–2030)',
    format: 'single',
    source: 'Đề trung tâm Cô Hòa',
    taskLabel: 'Task 1',
    taskType: 'Task 1',
    category: 'Line Graph',
    defaultMinutes: 20,
    attemptsCount: 1650,
    tag: 'Line Graph',
    tasks: [
      {
        taskNumber: 1,
        minWords: 150,
        recommendedMinutes: 20,
        category: 'Line Graph',
        promptTitle: 'Advertising Budget Allocation Across Four Media Channels',
        promptBody:
          'The line graph below shows the percentage of total advertising budgets spent on four different media channels in a European country from 2015, with projections to 2030. Summarise the information by selecting and reporting the main features, and make comparisons where relevant.',
        chart: {
          kind: 'line',
          title: 'Share of Advertising Spend by Channel (2015–2030)',
          subtitle: 'Percentage (%) of total annual budget',
          xLabels: ['2015', '2020', '2025', '2030 (Proj.)'],
          series: [
            { name: 'Online & Social', color: '#6D28D9', values: [18, 36, 52, 61] },
            { name: 'Television', color: '#F97316', values: [44, 38, 29, 24] },
            { name: 'Print Media', color: '#0EA5E9', values: [26, 17, 11, 8] },
            { name: 'Radio', color: '#10B981', values: [12, 9, 8, 7] }
          ]
        },
        hints: {
          outline: [
            'Introduction: Paraphrase đề bài (chuyển "shows the percentage" → "illustrates the proportion").',
            'Overview: Xu hướng rõ nhất là Online & Social tăng vọt để dẫn đầu, trong khi 3 kênh truyền thống (TV, Print, Radio) đều giảm.',
            'Body 1: Mô tả chi tiết Online & Television (điểm giao cắt quanh năm 2020–2021).',
            'Body 2: So sánh Print Media (giảm mạnh từ 26% xuống 8%) và Radio (giảm nhẹ và ổn định ở mức thấp nhất).'
          ],
          usefulVocab: [
            'experience a dramatic surge',
            'overtake ... to become the dominant channel',
            'witness a steady downward trajectory',
            'is projected to decline further to...'
          ]
        },
        sampleAnswer:
          'The line graph illustrates the proportion of advertising expenditure allocated to four media platforms in a European nation between 2015 and 2025, alongside forecasts up to 2030.\n\nOverall, spending on online and social media is expected to rise sharply and surpass all traditional channels, whereas television, print media, and radio all show declining shares over the entire period.\n\nIn 2015, television commanded the largest share of advertising budgets at 44%, more than double the figure for online platforms (18%). However, digital spending doubled to 36% by 2020, nearly matching television at 38%. From that point onward, online advertising overtook television and climbed to 52% in 2025, with projections indicating a further rise to 61% by 2030. Conversely, television is forecast to drop steadily to 24%.\n\nMeanwhile, print media experienced a substantial contraction from 26% in 2015 to 11% in 2025, and is anticipated to fall to just 8% by 2030. Radio consistently held the smallest share, edging down gradually from 12% to a projected 7%.',
        paraphraseModels: {
          band7:
            'The line chart compares the proportion of marketing budgets allocated to four types of media in a European nation between 2015 and 2030.',
          band8:
            'The given line graph illustrates historical and projected shifts in the share of total advertising expenditure across four media platforms in a European country over a 15-year period starting in 2015.',
          keyUpgrades: [
            { original: 'shows the percentage', upgraded: 'illustrates the proportion / share' },
            { original: 'spent on', upgraded: 'allocated to / expenditure across' },
            { original: 'with projections to 2030', upgraded: 'alongside forecasts up to 2030' }
          ]
        }
      }
    ]
  },
  {
    id: 'write-t1-bar',
    title: 'Commuting Modes by Age Group in Metro Cities',
    format: 'single',
    source: 'Simulation Q4',
    taskLabel: 'Task 1',
    taskType: 'Task 1',
    category: 'Bar Chart',
    defaultMinutes: 20,
    attemptsCount: 1120,
    tag: 'Bar Chart',
    tasks: [
      {
        taskNumber: 1,
        minWords: 150,
        recommendedMinutes: 20,
        category: 'Bar Chart',
        promptTitle: 'Preferred Daily Transport Modes by Age Bracket',
        promptBody:
          'The bar chart compares the percentage of commuters in three different age groups who primarily use public transit, private cars, or bicycles to travel to work in a major city. Summarise the information by selecting and reporting the main features, and make comparisons where relevant.',
        chart: {
          kind: 'bar',
          title: 'Primary Commuting Mode by Age Group (%)',
          xLabels: ['18–30 yrs', '31–50 yrs', '51+ yrs'],
          series: [
            { name: 'Public Transit', color: '#6D28D9', values: [54, 38, 32] },
            { name: 'Private Car', color: '#F97316', values: [22, 48, 58] },
            { name: 'Bicycle', color: '#14B8A6', values: [24, 14, 10] }
          ]
        },
        hints: {
          outline: [
            'Introduction: Paraphrase đề bài (commuters → working residents, three different age groups → three age cohorts).',
            'Overview: Người trẻ (18–30) ưu tiên phương tiện công cộng & xe đạp, trong khi nhóm lớn tuổi hơn phụ thuộc nhiều vào ô tô cá nhân.',
            'Body 1: So sánh xu hướng tăng dần của Private Car theo độ tuổi (22% → 48% → 58%).',
            'Body 2: So sánh xu hướng giảm dần của Public Transit và Bicycle khi độ tuổi tăng.'
          ],
          usefulVocab: [
            'age cohorts / age brackets',
            'rely predominantly on',
            'in stark contrast to',
            'account for just over half of...'
          ]
        },
        sampleAnswer:
          'The bar chart illustrates how commuters across three age cohorts choose between public transport, private vehicles, and cycling for their daily journey to work in a large city.\n\nOverall, younger workers favour public transit and cycling far more than older generations, whereas reliance on private cars increases markedly with age.\n\nAmong commuters aged 18 to 30, public transit is the most popular option at 54%, while bicycles and private cars account for 24% and 22% respectively. By contrast, in the 31–50 bracket, private cars become the leading mode of travel at 48%, surpassing public transport (38%) and bicycles (14%).\n\nThis shift toward personal vehicles is even more pronounced among residents aged 51 and above, with 58% driving to work. Only 32% of this oldest group use public transit, and cycling drops to a mere 10%.',
        paraphraseModels: {
          band7:
            'The bar chart shows the proportion of workers in three age brackets who mainly commute by public transport, personal cars, or cycling in a large urban area.',
          band8:
            'The bar graph compares daily commuting preferences across three distinct age cohorts in a metropolitan area, broken down by public transit, private vehicles, and bicycles.',
          keyUpgrades: [
            { original: 'three different age groups', upgraded: 'three distinct age cohorts' },
            { original: 'primarily use', upgraded: 'rely predominantly on / mainly commute by' },
            { original: 'travel to work', upgraded: 'daily commuting preferences' }
          ]
        }
      }
    ]
  },
  {
    id: 'write-t2-opinion',
    title: 'Remote Work: Benefits for Employees vs Team Cohesion',
    format: 'single',
    source: 'Đề trung tâm Cô Hòa',
    taskLabel: 'Task 2',
    taskType: 'Task 2',
    category: 'Opinion',
    defaultMinutes: 40,
    attemptsCount: 2040,
    tag: 'Opinion Essay',
    tasks: [
      {
        taskNumber: 2,
        minWords: 250,
        recommendedMinutes: 40,
        category: 'Opinion',
        promptTitle: 'Working From Home vs Office Collaboration',
        promptBody:
          'Some people believe that allowing employees to work remotely from home brings more advantages to both workers and companies than working in a traditional office. To what extent do you agree or disagree?',
        hints: {
          outline: [
            'Introduction: Paraphrase quan điểm về làm việc từ xa + Nêu rõ lập trường (Partly agree / Strongly agree).',
            'Body 1 (Lợi ích): Tiết kiệm thời gian di chuyển, cân bằng cuộc sống, doanh nghiệp giảm chi phí mặt bằng và tuyển dụng nhân tài không giới hạn địa lý.',
            'Body 2 (Thách thức / Mặt trái): Giảm sự gắn kết đội nhóm, khó đào tạo nhân sự mới, dễ mờ nhạt ranh giới giữa công việc và nghỉ ngơi.',
            'Conclusion: Khẳng định lại quan điểm (mô hình hybrid hoặc quản trị tốt giúp tối ưu lợi ích).'
          ],
          usefulVocab: [
            'eliminate daily commuting stress',
            'overhead operational costs',
            'erode spontaneous collaboration',
            'blur the boundary between personal and professional life'
          ]
        },
        sampleAnswer:
          'The widespread adoption of digital communication tools has enabled many organisations to let staff work from home. While remote work presents certain challenges for workplace cohesion, I largely agree that its benefits for both employees and employers outweigh the drawbacks of traditional office routines.\n\nFrom the employee’s perspective, telecommuting eliminates daily travel, saving hours each week that can be redirected toward family, exercise, or rest. This flexibility typically lowers stress levels and enhances job satisfaction. Companies also stand to gain considerably: reducing the need for large urban offices cuts overhead expenses such as rent and utilities, while opening recruitment to skilled candidates regardless of geographic location.\n\nAdmittedly, full-time remote arrangements are not without limitations. Spontaneous brainstorming happens less naturally over video calls, and newly hired staff may struggle to absorb company culture without face-to-face mentorship. Nevertheless, these issues can be mitigated through structured communication protocols and periodic in-person team gatherings.\n\nIn conclusion, although physical offices still hold value for mentorship and social bonding, the productivity, cost savings, and work-life balance offered by remote work make it a net positive for modern workplaces.',
        paraphraseModels: {
          band7:
            'Many people argue that letting staff work from home provides greater benefits for both individuals and businesses compared with conventional office-based work.',
          band8:
            'It is widely contended that remote working arrangements deliver more substantial advantages to employees and organisations alike than operating within a traditional physical workplace.',
          keyUpgrades: [
            { original: 'Some people believe that', upgraded: 'It is widely contended that' },
            { original: 'allowing employees to work remotely', upgraded: 'remote working arrangements / telecommuting' },
            { original: 'brings more advantages', upgraded: 'deliver more substantial advantages' }
          ]
        }
      }
    ]
  },
  {
    id: 'write-t2-discussion',
    title: 'Public Funding: Arts & Culture vs Healthcare & Infrastructure',
    format: 'single',
    source: 'Bộ đề chuẩn Cô Hòa 2026',
    taskLabel: 'Task 2',
    taskType: 'Task 2',
    category: 'Discussion',
    defaultMinutes: 40,
    attemptsCount: 1340,
    tag: 'Discussion Essay',
    tasks: [
      {
        taskNumber: 2,
        minWords: 250,
        recommendedMinutes: 40,
        category: 'Discussion',
        promptTitle: 'Government Spending Priorities',
        promptBody:
          'Some people argue that governments should spend public money on museums, theatres, and the arts, while others believe this funding should be directed entirely toward essential services such as healthcare and public transport. Discuss both views and give your own opinion.',
        hints: {
          outline: [
            'Introduction: Paraphrase hai luồng quan điểm + Nêu quan điểm cá nhân (ưu tiên dịch vụ thiết yếu nhưng vẫn cần ngân sách hợp lý cho nghệ thuật).',
            'Body 1 (Quan điểm ưu tiên dịch vụ thiết yếu): Y tế và giao thông tác động trực tiếp đến sức khỏe, năng suất lao động và giảm bất bình đẳng.',
            'Body 2 (Quan điểm ủng hộ nghệ thuật & văn hóa): Bảo tồn di sản, thúc đẩy du lịch, nuôi dưỡng sáng tạo và sức khỏe tinh thần cộng đồng.',
            'Conclusion: Tóm tắt 2 phía và nhấn mạnh sự phân bổ cân bằng.'
          ],
          usefulVocab: [
            'allocate taxpayer funds',
            'pressing socio-economic needs',
            'preserve cultural heritage',
            'strike a pragmatic balance'
          ]
        },
        sampleAnswer:
          'How governments distribute limited public budgets is a recurring subject of debate. While some citizens insist that taxpayer money should focus strictly on vital services like hospitals and transit networks, others maintain that public investment in cultural institutions remains indispensable. In my view, essential services must take priority, yet modest funding for the arts is still necessary for a healthy society.\n\nAdvocates of prioritising healthcare and public transport point to immediate, tangible needs. Underfunded clinics lead to longer waiting times and preventable illnesses, while unreliable transit systems hinder economic productivity and worsen traffic congestion. From this standpoint, channelling funds into galleries or orchestras can seem irresponsible when basic living standards are under strain.\n\nOn the other hand, supporters of the arts highlight benefits that extend beyond mere entertainment. Museums and theatres preserve national heritage, foster creativity among young people, and attract international tourism that generates local jobs and tax revenue. Without state subsidies, many cultural spaces would close or charge ticket prices unaffordable to lower-income families.\n\nIn conclusion, although healthcare and infrastructure clearly deserve the lion’s share of national budgets, eliminating support for the arts altogether would be short-sighted. A balanced fiscal approach ensures both material security and cultural vitality.',
        paraphraseModels: {
          band7:
            'While certain people think state budgets should support cultural venues like museums and theatres, others feel these funds ought to be spent solely on vital services such as medical care and public transit.',
          band8:
            'There is ongoing debate over whether public expenditure should subsidise cultural institutions and the arts, or be channelled exclusively into core infrastructure and healthcare services.',
          keyUpgrades: [
            { original: 'spend public money on', upgraded: 'allocate public expenditure / subsidise' },
            { original: 'directed entirely toward', upgraded: 'channelled exclusively into' },
            { original: 'essential services', upgraded: 'core infrastructure and vital services' }
          ]
        }
      }
    ]
  },
  {
    id: 'write-full-1',
    title: '[Full Writing Test 01] Energy Pie Chart + Urban Green Spaces',
    format: 'full',
    source: 'Bộ đề chuẩn Cô Hòa 2026',
    taskLabel: 'Full Writing (T1 + T2)',
    category: 'Pie Chart',
    defaultMinutes: 60,
    attemptsCount: 780,
    tag: 'Full Test CBT',
    tasks: [
      {
        taskNumber: 1,
        minWords: 150,
        recommendedMinutes: 20,
        category: 'Pie Chart',
        promptTitle: 'Household Electricity Generation Sources (2025)',
        promptBody:
          'The pie chart below illustrates the breakdown of electricity generation by energy source in a Nordic region in 2025. Summarise the information by selecting and reporting the main features, and make comparisons where relevant.',
        chart: {
          kind: 'pie',
          title: 'Electricity Generation Mix — Nordic Region (2025)',
          pieSlices: [
            { label: 'Hydropower', value: 46, color: '#6D28D9' },
            { label: 'Wind Energy', value: 28, color: '#F97316' },
            { label: 'Solar Power', value: 14, color: '#FACC15' },
            { label: 'Biomass', value: 8, color: '#10B981' },
            { label: 'Natural Gas', value: 4, color: '#64748B' }
          ]
        },
        hints: {
          outline: [
            'Introduction: Paraphrase nguồn phát điện tại khu vực Bắc Âu năm 2025.',
            'Overview: Năng lượng tái tạo chiếm áp đảo (96%), dẫn đầu là thủy điện (46%) và điện gió (28%).',
            'Body: So sánh chi tiết nhóm dẫn đầu (Hydro + Wind = 74%) và nhóm nhỏ hơn (Solar, Biomass, Natural Gas).'
          ],
          usefulVocab: [
            'account for nearly half of total output',
            'renewable sources dominate the energy mix',
            'a negligible fraction (4%)',
            'combined share of nearly three-quarters'
          ]
        },
        sampleAnswer:
          'The pie chart shows the proportion of electricity produced from five different energy sources in a Nordic region in 2025.\n\nOverall, renewable energy overwhelmingly dominated the region’s power supply, with hydropower and wind energy together generating almost three-quarters of total electricity, while fossil fuels represented only a tiny fraction.\n\nHydropower was by far the largest contributor, accounting for 46% of output. Wind energy ranked second at 28%, followed by solar power at 14%. Smaller shares came from biomass at 8% and natural gas at just 4%.',
        paraphraseModels: {
          band7:
            'The pie chart displays the percentage of power generated from various energy sources in a Nordic area in 2025.',
          band8:
            'The given pie chart breaks down the share of total electricity output contributed by five distinct energy sources across a Nordic region in 2025.',
          keyUpgrades: [
            { original: 'illustrates the breakdown of', upgraded: 'breaks down the share of' },
            { original: 'electricity generation', upgraded: 'total electricity output' }
          ]
        }
      },
      {
        taskNumber: 2,
        minWords: 250,
        recommendedMinutes: 40,
        category: 'Problem & Solution',
        promptTitle: 'Declining Green Spaces in Rapidly Growing Cities',
        promptBody:
          'In many rapidly expanding cities, parks and green spaces are disappearing to make way for housing and commercial buildings. What problems does this cause, and what solutions can urban planners implement?',
        hints: {
          outline: [
            'Introduction: Paraphrase hiện tượng thu hẹp mảng xanh đô thị + nêu rõ bài viết phân tích hệ lụy và giải pháp.',
            'Body 1 (Problems): Hiệu ứng đảo nhiệt đô thị, ô nhiễm không khí, suy giảm sức khỏe tinh thần và thiếu không gian vận động.',
            'Body 2 (Solutions): Quy định tỉ lệ mảng xanh bắt buộc cho dự án mới, phát triển vườn trên mái (rooftop gardens) và công viên bỏ túi (pocket parks).'
          ],
          usefulVocab: [
            'urban heat island effect',
            'deteriorating air quality',
            'mandatory green-space quotas',
            'vertical greenery and rooftop parks'
          ]
        },
        sampleAnswer:
          'Rapid urbanisation has placed intense demand on metropolitan land, frequently resulting in the replacement of public parks with residential towers and shopping complexes. This trend generates serious environmental and public-health problems, though thoughtful urban planning can reverse much of the damage.\n\nThe loss of urban vegetation worsens the heat island effect, as concrete and asphalt absorb solar radiation and raise city temperatures. Fewer trees also mean poorer air filtration and reduced stormwater absorption, increasing flood risks during heavy rainfall. Equally concerning is the human cost: residents without access to green spaces experience higher stress levels and fewer opportunities for outdoor exercise.\n\nTo address these challenges, municipal authorities should enforce strict zoning laws that require every new housing development to preserve a minimum proportion of green land. In densely built districts where ground space is scarce, planners can subsidise rooftop gardens, green walls, and small pocket parks converted from unused street corners.\n\nIn summary, although urban growth is unavoidable, integrating mandatory greenery regulations and innovative vertical spaces can keep cities both liveable and resilient.',
        paraphraseModels: {
          band7:
            'Across numerous fast-growing urban areas, public parks are being cleared to build residential and commercial properties.',
          band8:
            'In many rapidly urbanising metropolises, natural green spaces are increasingly sacrificed to accommodate residential developments and commercial infrastructure.',
          keyUpgrades: [
            { original: 'rapidly expanding cities', upgraded: 'rapidly urbanising metropolises' },
            { original: 'are disappearing to make way for', upgraded: 'are increasingly sacrificed to accommodate' }
          ]
        }
      }
    ]
  }
];
