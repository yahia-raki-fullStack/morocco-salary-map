import type { Dict } from './en'

/** Arabic counts change form: 1, 2, 3 to 10, and 11 or more. */
const count = (n: number, one: string, two: string, few: string, many: string) =>
  n === 1 ? one : n === 2 ? two : n >= 3 && n <= 10 ? `${n} ${few}` : `${n} ${many}`
const answers = (n: number) => count(n, 'إجابة واحدة', 'إجابتان', 'إجابات', 'إجابة')
// After a preposition or as an object, the dual is إجابتين, not إجابتان.
const answersObj = (n: number) => count(n, 'إجابة واحدة', 'إجابتين', 'إجابات', 'إجابةً')
const moreAnswers = (n: number) => count(n, 'إجابة واحدة أخرى', 'إجابتين أخريين', 'إجابات أخرى', 'إجابةً أخرى')

const ar: Dict = {
  title: 'خريطة الأجور في المغرب: كم تدفع المهن',
  currency: 'درهم',
  thousand: (k: number) => (k === 1 ? 'ألف' : k === 2 ? 'ألفان' : k >= 3 && k <= 10 ? `${k} آلاف` : `${k} ألف`),
  range: (lo: string, hi: string) => `من ${lo} إلى ${hi}`,

  nav: {
    brand: 'خريطة الأجور',
    aria: 'الأقسام',
    cities: 'المدن',
    jobs: 'المهن',
    sectors: 'القطاعات',
    age: 'العمر',
    sources: 'المصادر',
    cta: 'أضف أجرك',
    skip: 'انتقل إلى الرسوم البيانية',
    language: 'اللغة',
  },

  state: {
    loading: 'جارٍ تحميل الأجور…',
    failed: 'تعذّر تحميل بيانات الأجور',
    retry: 'أعد المحاولة',
    timeout: 'استغرق الخادم وقتًا طويلًا للرد.',
    offline: 'تعذّر الاتصال بالخادم. تحقّق من اتصالك.',
    status: (code: number) => `ردّ الخادم بخطأ (${code}).`,
  },

  footer:
    'من إنجاز يحيى راكي. الأرقام تقديرية وليست إحصاءات رسمية: تحقّق من مصدر كل رقم، ومن كونه أجرًا إجماليًا أو صافيًا أو أجرًا يطلبه المرشحون.',

  basis: {
    gross: 'أجر إجمالي',
    net: 'أجر صافٍ',
    expectation: 'ما يطلبه المرشحون',
    unspecified: 'إجمالي أو صافٍ غير محدد',
  },
  trust: { high: 'رسمي', medium: 'استطلاع واسع', low: 'غير موثّق' },
  unverified: '(غير موثّق)',

  figure: {
    average: (v: string) => `${v} في المتوسط`,
    median: (v: string) => `${v} وسيطًا`,
    medianMid: (v: string, lo: string, hi: string) => `${v} وسيطًا، والنصف الأوسط من ${lo} إلى ${hi}`,
  },

  hero: {
    tagline: { text: 'Combien gagnent les Marocains ?', lang: 'fr' },
    title: 'كم تدفع المهن في المغرب',
    ledeTop: (job: string, times: number) => `يتقاضى ${job} نحو ${times} أضعاف الحد الأدنى للأجور. `,
    lede: 'إليك السلّم بينهما، بالأجر الشهري الإجمالي، وأين يقع أجرك أنت عليه.',
    ladderAria: 'الأجر الشهري الإجمالي، من الأعلى إلى الأدنى',
    p90: '9 من كل 10 عاملين يتقاضون أقل من هذا',
    average: 'متوسط الأجر',
    smig: 'الحد الأدنى القانوني للأجور',
    p10: 'عامل من كل 10 يتقاضى أقل من هذا',
    you: 'أنت',
    noteJobs: 'الأجر الشهري الإجمالي بالدرهم. المهن والمتوسط وخطّا «1 من 10»:',
    noteSmig: 'الحد الأدنى للأجور:',
    payLabel: 'أجرك الشهري الإجمالي، بالدرهم',
    sliderAria: 'أجرك الشهري، شريط التمرير',
    placeholder: 'مثلًا 8000',
    hint: 'اكتب أجرك أو حرّك الشريط لترى موقعه على السلّم. لا يغادر ما تكتبه هذه الصفحة.',
    belowSmig: (smig: string) => `هذا أقل من الحد الأدنى القانوني للأجور البالغ ${smig} للعمل بدوام كامل.`,
    low10: 'أنت ضمن أقل 10% من العاملين أجرًا.',
    top10: 'أنت ضمن أعلى 10% من العاملين أجرًا.',
    middle: 'أنت ضمن الـ80% من العاملين في الوسط.',
    aboutAverage: (avg: string) => `هذا قريب من المتوسط البالغ ${avg}.`,
    timesAverage: (x: string, avg: string) => `هذا نحو ${x} أضعاف المتوسط البالغ ${avg}.`,
    aboveAverage: (pct: number, avg: string) => `هذا أعلى بـ${pct}% من المتوسط البالغ ${avg}.`,
    belowAverage: (pct: number, avg: string) => `هذا أقل بـ${pct}% من المتوسط البالغ ${avg}.`,
    closeTo: (job: string, v: string) => `قريب من متوسط أجر مهنة ${job} (${v}).`,
    factMedian: 'نصف أرقام هذه الصفحة أقل من',
    factCivil: 'متوسط أجر الموظفين العموميين',
    factCivilValue: (v: string) => `${v} صافيًا`,
    factGap: 'يتقاضى الرجال أكثر من النساء بنسبة',
    factGapValue: (g: number) => `${g}% في المتوسط`,
  },

  cities: {
    title: 'الدار البيضاء تدفع أكثر من المتوسط بالربع إلى الثلث',
    lede: 'الرباط وطنجة أيضًا فوق المتوسط الوطني، وفاس ومكناس ووجدة أقل منه بـ10 إلى 20%. لا يقدّم أي مصدر عمومي أجور المدن بالدرهم، لذا فالمبالغ هنا تقديرنا: المتوسط الوطني معدّلًا بالفارق المنشور لكل مدينة.',
    mapAria: 'خريطة المدن المغربية حسب مستوى الأجور',
    aboutAverage: 'في حدود المتوسط',
    compared: (diff: string) => `${diff} مقارنة بالمتوسط الوطني`,
    visitorsSummary: (median: string, n: number) => `وسيط ${median} إجمالي شهريًا، من ${answersObj(n)} للزوار`,
    noFigure: 'لا رقم بعد',
    captionData: (diff: string, est: string) => `${diff} مقارنة بالمتوسط الوطني، أي نحو ${est} شهريًا.`,
    captionVisitors: (n: number, median: string) =>
      `لا رقم منشور، لكنّ ${answersObj(n)} من الزوار تعطي وسيطًا قدره ${median} إجمالي شهريًا. عدد قليل لا يكفي للجزم، وغير موثّق.`,
    captionNone: 'لا رقم منشور بعد',
    captionSoFar: (n: number) => `، و${answers(n)} من الزوار حتى الآن (يظهر الوسيط ابتداءً من 3)`,
    addLink: 'أضف أجرك',
    captionAddTail: ' للمساعدة في إكماله.',
    colCity: 'المدينة',
    colDiff: 'مقارنة بالمتوسط',
    colPay: 'الأجر المعتاد التقديري',
    rowVisitors: (n: number, median: string) => `${count(n, 'زائر واحد', 'زائران', 'زوار', 'زائرًا')}، الوسيط ${median}`,
    rowSoFar: (n: number) => `${answers(n)} من الزوار حتى الآن`,
    rowVisitorOnly: (n: number) => `${answers(n)} من الزوار، غير موثّق`,
    fromVisitors: 'من الزوار',
    medianSuffix: (v: string) => `${v} وسيطًا`,
    diffsFrom: 'الفوارق من',
    estimatesUse: (avg: string) => `. تعتمد التقديرات على المتوسط الوطني البالغ ${avg} حسب Paylab. حدود الخريطة من `,
    noFigureFor: (list: string) => `لا رقم بعد لـ${list}. `,
    fillTail: ' لإكمالها: تُظهر المدينة وسيطًا عندما يجيب 3 أشخاص.',
  },

  jobs: {
    title: 'ابحث عن مهنة',
    lede: 'النقطة المصمتة متوسط أجر. والشريط نطاق: النصف الأوسط من الإجابات، أو حد أدنى وأعلى منشوران. الأشرطة الباهتة المخطّطة مصدرها صفحات لا تذكر أي استطلاع، فاعتبرها تقريبية.',
    job: 'المهنة',
    placeholder: 'ممرض، مطوّر، محاسب',
    sector: 'القطاع',
    allSectors: 'كل القطاعات',
    order: 'الترتيب',
    high: 'الأعلى أجرًا أولًا',
    low: 'الأدنى أجرًا أولًا',
    az: 'أبجديًا',
    hideRough: 'إخفاء الأرقام غير الموثّقة',
    noMatch: 'لا أرقام مطابقة.',
    showing: (v: number, f: number) => `عرض ${v} من أصل ${f} رقمًا`,
    count: (n: number) => count(n, 'رقم واحد', 'رقمان', 'أرقام', 'رقمًا'),
    emptyQuery: (q: string) => `لا رقم لـ«${q}» بعد.`,
    emptyRough: 'لا توجد هنا سوى أرقام غير موثّقة حتى الآن.',
    empty: 'لا رقم هنا بعد.',
    emptyTail: ' وسيُحتسب لمدينتك.',
    showAll: (n: number) => `عرض كل الأرقام (${n})`,
    showFirst: (n: number) => `عرض أول ${n} فقط`,
  },

  sectors: {
    title: 'الباحثون عن عمل في الهندسة يطلبون الأجر الأعلى',
    lede: 'مصدران لا يقيسان الشيء نفسه. الأول ما قال نحو 7,500 باحث عن عمل إنهم يقبلونه. والثاني جدول منشور لنطاقات الأجور حسب القطاع.',
    tabsAria: 'اختر مصدرًا',
    tabAsk: 'ما يطلبه المرشحون',
    tabRanges: 'نطاقات القطاعات المنشورة',
    cvs: (n: string) => `${n} سيرة ذاتية`,
    noteAsk: 'تُظهر الأشرطة النصف الأوسط من المرشحين، والخط هو الوسيط، والمربع الفارغ وسيط الأطر. ',
    noteRanges: 'تُظهر الأشرطة الحد الأدنى والأعلى المنشورين. ',
    noteTail: 'لكل تبويب سلّمه الخاص. المصدر:',
  },

  age: {
    title: 'يرتفع الأجر حتى بداية الأربعينات ثم يستقر',
    lede: (first: string, peak: string, peakLabel: string) =>
      `ينتقل الوسيط من ${first} لمن هم دون 25 سنة إلى ${peak} في فئة ${peakLabel}. والفارق بين الأقل والأعلى أجرًا يكون أوسع بين 35 و54 سنة.`,
    aria: 'الأجر الشهري حسب الفئة العمرية',
    pointAria: (label: string, med: string, avg: string) => `${label}: الوسيط ${med}، والمتوسط ${avg}`,
    readout: (med: string, avg: string, p25: string, p75: string, p10: string, p90: string) =>
      `: الوسيط ${med}، والمتوسط ${avg}. نصف العاملين يتقاضون من ${p25} إلى ${p75}، و80% منهم من ${p10} إلى ${p90}.`,
    hint: 'أشر إلى فئة عمرية لترى تفاوت الأجور فيها.',
    median: 'الوسيط',
    average: 'المتوسط',
    middleHalf: 'النصف الأوسط من العاملين',
    eighty: '80% من العاملين.',
    tail: 'الأجر الشهري الإجمالي بالدرهم. المصدر:',
  },

  form: {
    title: 'أضف أجرك',
    lede: 'لا اسم ولا بريد إلكتروني ولا حساب. نحتفظ فقط بالإجابات الخمس أدناه، ولا تُظهر المدينة وسيطًا إلا بعد 3 إجابات، فلا يمكن التعرّف على أجر أحد.',
    job: 'المسمّى الوظيفي',
    jobPlaceholder: 'مطوّر ويب',
    sector: 'القطاع',
    chooseSector: 'اختر قطاعًا',
    city: 'المدينة',
    chooseCity: 'اختر مدينة',
    years: 'سنوات الخبرة',
    pay: 'الأجر الشهري الإجمالي، بالدرهم',
    payHint: 'قبل الضريبة والاقتطاعات الاجتماعية، مع المكافآت المنتظمة.',
    submit: 'أضف أجري',
    sending: 'جارٍ الإرسال…',
    waking: 'كان الخادم في وضع السكون وهو يعمل الآن. قد يستغرق ذلك دقيقة.',
    thanks: 'تمت إضافة أجرك.',
    needsMore: (city: string, left: number) => `تم الحفظ. تحتاج ${city} إلى ${moreAnswers(left)} قبل أن يظهر وسيطها.`,
    counted: (city: string, n: number) => `تم الحفظ. أصبح وسيط ${city} يضم ${answersObj(n)}.`,
    another: 'أضف أجرًا آخر',
    errPay: 'أدخل أجرًا شهريًا إجماليًا بين 1,000 و500,000 درهم.',
    errOther: 'لم تُقبل بعض الإجابات. راجعها ثم أعد المحاولة.',
  },

  sources: {
    title: 'من أين تأتي الأرقام',
    lede: 'لا يتوفر المغرب على استطلاع رسمي للأجور حسب المهنة، والمصادر أدناه لا تتفق فيما بينها. لذلك يحتفظ كل رقم في هذه الصفحة بمصدره، ويبيّن هل هو أجر إجمالي أو صافٍ أو ما يطلبه المرشحون، ومدى الثقة فيه.',
    colSource: 'المصدر',
    colMeasures: 'ما يقيسه',
    colTrust: 'الموثوقية',
    colNotes: 'ملاحظات',
  },
}

export default ar
