// Данные схем-иллюстраций («Простыми словами») для лэндингов.
// Раньше каждая схема была отдельным SVG; теперь это HTML/CSS-вёрстка (components/Scheme.astro),
// которая адаптируется к ширине экрана и к светлой/тёмной теме.

export type Tone = 'accent' | 'accent2' | 'neutral';

export interface SchemeItem {
  num?: number | string;
  title?: string;
  chip?: string;
  lines?: string[];
  source?: string;
  tone?: Tone;
}

export type SchemeBlock =
  | { kind: 'steps'; kicker?: string; tone?: Tone; items: SchemeItem[] }
  | { kind: 'cards'; kicker?: string; tone?: Tone; cols?: 2 | 3 | 4; items: SchemeItem[] }
  | { kind: 'chain'; kicker?: string; tone?: Tone; items: SchemeItem[] }
  | { kind: 'chips'; label?: string; tone?: Tone; items: SchemeItem[] }
  | { kind: 'note'; num?: number | string; title?: string; text: string; tone?: Tone }
  | { kind: 'formula'; text: string };

export interface SchemeFact {
  kicker: string;
  lines: string[];
  source?: string;
  tone?: Tone;
}

export interface SchemeData {
  title: string;
  subtitle?: string;
  blocks: SchemeBlock[];
  facts?: SchemeFact[];
  footnote?: { label: string; text: string };
}

const schemes = {
  trenirovki: {
    title: 'Как нагрузка превращается в результат',
    blocks: [
      {
        kind: 'steps',
        items: [
          {
            num: 1,
            title: 'Нагрузка',
            lines: ['Тяжёлый подход, быстрый прыжок или долгая работа дают сигнал к изменениям.'],
          },
          {
            num: 2,
            title: 'Восстановление',
            lines: ['Сон, еда и отдых запускают синтез мышечного белка и починку тканей.'],
          },
          {
            num: 3,
            title: 'Адаптация',
            lines: ['Тело собирает чуть больше, чем было, — и прежняя нагрузка снова кажется лёгкой.'],
          },
        ],
      },
    ],
  },

  sila: {
    title: 'Как растёт сила: три шага',
    blocks: [
      {
        kind: 'steps',
        items: [
          {
            num: 1,
            title: 'Тяжёлый подход',
            lines: ['80–90% 1ПМ, 3–6 повторов, полная амплитуда движения.'],
          },
          {
            num: 2,
            title: 'Нервная система учится',
            lines: ['Моторные единицы включаются раньше и разряжаются чаще.'],
          },
          {
            num: 3,
            title: 'Мышца и сухожилие крепнут',
            lines: ['Больше сократительных белков, плотнее сухожилие — больше силы.'],
          },
        ],
      },
    ],
    footnote: {
      label: 'Факт:',
      text: 'за 4 недели силовых тренировок частота разрядов мотонейронов выросла на 3,3 имп/с (Del Vecchio et al., 2019).',
    },
  },

  gipetrofiya: {
    title: 'Почему мышца становится больше',
    blocks: [
      {
        kind: 'cards',
        cols: 3,
        items: [
          {
            num: 1,
            title: 'Нагрузка',
            lines: ['Подход с достаточным усилием: механическое напряжение волокон.'],
            tone: 'accent',
          },
          {
            num: 2,
            title: 'Сигнал',
            lines: ['Запускается синтез белка — клетка строит новые миофибриллы.'],
            tone: 'accent2',
          },
          {
            num: 3,
            title: 'Рост',
            lines: ['Миофибриллы добавляются, волокно становится толще.'],
            tone: 'accent',
          },
        ],
      },
    ],
    footnote: {
      label: 'Факт:',
      text: 'каждый дополнительный подход в неделю давал в среднем +0,37% прироста мышц (метарегрессия, Schoenfeld et al., 2016).',
    },
  },

  vynoslivost: {
    title: 'Почему ты устаёшь и что даёт выносливость',
    blocks: [
      {
        kind: 'cards',
        kicker: 'Три опоры',
        cols: 3,
        items: [
          {
            num: 1,
            title: 'Двигатель',
            lines: ['VO2max: сколько кислорода организм может использовать.'],
          },
          {
            num: 2,
            title: 'Порог',
            lines: ['Какая доля VO2max доступна долго — лактатный порог.'],
          },
          {
            num: 3,
            title: 'Экономичность',
            lines: ['Сколько кислорода стоит каждый метр или каждый ватт.'],
          },
        ],
      },
      { kind: 'formula', text: 'Результат = двигатель × доля на пороге × экономичность' },
      {
        kind: 'note',
        num: 4,
        tone: 'accent2',
        title: 'Четвёртое измерение: устойчивость',
        text: 'Опоры проседают по ходу работы: критическая мощность падает в среднем на 10% за 2 часа — у разных людей от <1% до ~32%.',
      },
      {
        kind: 'chips',
        label: 'Что прибавляет тренировка:',
        items: [{ title: 'митохондрии' }, { title: 'капилляры' }, { title: 'волокна I типа' }],
      },
    ],
    footnote: {
      label: 'Факт:',
      text: 'интервалы дали +5,5 мл/кг/мин к VO2max, ровная работа — +4,9 (Milanović et al., 2015).',
    },
  },

  aerobnaya: {
    title: 'Кислородная цепочка: где растёт VO2max',
    subtitle: 'Доставка кислорода к мышцам и его использование — два конца одной цепочки',
    blocks: [
      {
        kind: 'chain',
        kicker: 'Цепочка доставки',
        items: [
          { title: 'Лёгкие', lines: ['Кислород из воздуха в кровь'] },
          { title: 'Сердце', lines: ['Ударный объём и частота — насос'] },
          { title: 'Кровь', lines: ['Гемоглобин и капилляры у мышц'] },
          { title: 'Мышцы', lines: ['Митохондрии волокна I типа'] },
        ],
      },
      {
        kind: 'formula',
        text: 'VO2max = доставка O2 сердцем и кровью × извлечение O2 мышцами',
      },
      {
        kind: 'cards',
        kicker: 'Три зоны интенсивности',
        cols: 3,
        items: [
          {
            title: 'Умеренная',
            lines: ['ниже первого порога', 'база, капилляры, экономичность'],
            tone: 'accent',
          },
          {
            title: 'Пороговая',
            lines: ['между порогами', 'рабочая зона для 25 мин – 3 ч'],
            tone: 'accent2',
          },
          {
            title: 'Высокая',
            lines: ['выше критической мощности: VO2max, сердце, митохондрии'],
            tone: 'accent',
          },
        ],
      },
    ],
    facts: [
      {
        kicker: '6 недель, 84 человека',
        lines: ['**HIIT +6,2** мл/кг/мин к VO2max', 'умеренная работа — **+1,8** (не значимо)'],
        source: 'Inglis et al., 2024 · 3 занятия в неделю',
        tone: 'accent',
      },
      {
        kicker: '122 007 человек, 8,4 года',
        lines: ['Элитный фитнес vs низкий:', '**HR 0,20** — риск смерти ниже в 5 раз'],
        source: 'Mandsager et al., 2018 · наблюдательно',
        tone: 'accent2',
      },
    ],
    footnote: {
      label: 'Важно:',
      text: 'лёгкая база занимает большую часть объёма, но без высокой интенсивности потолок не растёт.',
    },
  },

  moshchnost: {
    title: 'Мощность: сила × скорость',
    subtitle: 'Откуда берётся мощность, чем её тренировать и что показывают данные',
    blocks: [
      {
        kind: 'cards',
        kicker: 'Мощность — это работа за единицу времени',
        cols: 2,
        items: [
          {
            title: 'P = F × V',
            lines: ['работа за единицу времени', 'максимум — на средней нагрузке и скорости'],
            tone: 'accent',
          },
          {
            title: 'Не просто сила',
            lines: ['сила — фундамент, но без скорости мощность не растёт'],
            tone: 'accent2',
          },
        ],
      },
      {
        kind: 'cards',
        kicker: 'Чем тренируют мощность',
        cols: 4,
        items: [
          { title: 'Тяжёлая сила', chip: '75–90% 1ПМ', lines: ['фундамент мощности'], tone: 'accent' },
          { title: 'Баллистика', chip: '0–50% 1ПМ', lines: ['прыжки, броски', 'взрывной темп'], tone: 'accent2' },
          { title: 'Штанга', chip: '50–90% 1ПМ', lines: ['рывок, толчок, подъём на грудь'], tone: 'accent' },
          { title: 'Плиометрика', chip: 'почти без веса', lines: ['прыжки вверх, спрыгивания'], tone: 'accent2' },
        ],
      },
      {
        kind: 'cards',
        kicker: 'Что показали данные',
        cols: 3,
        items: [
          {
            title: 'Баллистика vs сила',
            chip: 'Присед: +31,2%',
            lines: ['vs +4,5% — тяжёлая', 'мощность 17,7 vs 17,6%'],
            tone: 'accent',
          },
          {
            title: 'Плиометрика',
            chip: 'Прыжок: SMD 0,61',
            lines: ['сухожилия 0,55', 'толщина мышц 0,59'],
            tone: 'accent2',
          },
          {
            title: 'Пожилые: мощность',
            chip: 'Мощность 0,99',
            lines: ['скорость 0,43', 'активность 0,37'],
            tone: 'accent',
          },
        ],
      },
    ],
    facts: [
      {
        kicker: 'Потеря скорости 10–30%',
        lines: ['мощность держится по подходам'],
        source: 'Weakley 2019 · Pérez-Castilla 2017',
        tone: 'accent',
      },
      {
        kicker: 'Пожилые: функция +0,30',
        lines: ['мощность растёт, гипертрофия та же'],
        source: 'Balachandran 2022 · Orssatto 2020',
        tone: 'accent2',
      },
    ],
    footnote: {
      label: 'Главное:',
      text: 'сила — фундамент, скорость — вектор, а нагрузка — регулятор.',
    },
  },

  silovaya: {
    title: 'Почему мышца устаёт и что её тренирует',
    subtitle: 'Два способа измерить выносливость, механизмы утомления и три режима нагрузки',
    blocks: [
      {
        kind: 'cards',
        kicker: 'Два способа измерить выносливость',
        cols: 2,
        items: [
          {
            title: 'Абсолютная',
            lines: ['больше повторов с тем же весом', 'растёт почти после любой силовой тренировки'],
            tone: 'accent2',
          },
          {
            title: 'Относительная',
            lines: ['вес пересчитывают от 1ПМ:', 'растёт от лёгких нагрузок и больших чисел повторов'],
            tone: 'accent',
          },
        ],
      },
      {
        kind: 'cards',
        kicker: 'Почему мышца устаёт — это не только «закисление»',
        cols: 4,
        items: [
          { title: 'ЦНС', lines: ['снижение нейронного драйва'], tone: 'accent' },
          { title: 'Ионы и запас', lines: ['K⁺, H⁺, Ca²⁺', 'фосфокреатин и его распад'], tone: 'accent2' },
          { title: 'Метаболиты', lines: ['лактат — маркер и топливо, а не главный виновник'], tone: 'accent' },
          { title: 'Аэробная база', lines: ['капилляры, митохондрии, буферы'], tone: 'accent2' },
        ],
      },
      {
        kind: 'cards',
        kicker: 'Что растёт от режима · Schoenfeld 2015',
        cols: 3,
        items: [
          {
            title: 'Тяжёлые 8–12',
            chip: 'Сила +19,6%',
            lines: ['присед, 1ПМ'],
            source: 'Schoenfeld 2015',
            tone: 'accent',
          },
          {
            title: 'Лёгкие 25–35',
            chip: 'Жим 50%: +16,6%',
            lines: ['выносливость до отказа'],
            source: 'Schoenfeld 2015',
            tone: 'accent2',
          },
          {
            title: 'Гипертрофия',
            chip: '9,3 vs 9,5%',
            lines: ['квадрицепс: без разницы'],
            source: 'Schoenfeld 2015',
            tone: 'accent2',
          },
        ],
      },
    ],
    facts: [
      {
        kicker: '1–3–5 подходов за 6 месяцев',
        lines: ['**5 > 3 > 1**: больше силы и выносливости'],
        source: 'Radaelli et al., 2015 · 48 мужчин-новичков',
        tone: 'accent',
      },
      {
        kicker: 'Равный объём: отказ vs не-отказ',
        lines: ['сила и выносливость — без разницы'],
        source: 'Willardson et al., 2008 · 6 недель',
        tone: 'accent2',
      },
    ],
    footnote: {
      label: 'Главное:',
      text: 'объём важнее отказа, а лёгкий вес — инструмент выносливости, а не «второй сорт».',
    },
  },

  zdorove: {
    title: 'Из чего складывается здоровье',
    subtitle: 'Шаги, аэробика, сила, сон и психика — что показали когорты и метаанализы',
    blocks: [
      {
        kind: 'cards',
        kicker: 'Каждый день',
        cols: 3,
        items: [
          {
            title: 'Шаги',
            chip: '7 000 → −47%',
            lines: ['смертность против 2 000/день', 'плато: 6–8 тыс. после 60'],
            source: 'Ding 2025 · Paluch 2022',
            tone: 'accent',
          },
          {
            title: 'Аэробика',
            chip: '150–300 мин/нед',
            lines: ['150 мин: −14% смертности', '300 мин: −26%'],
            source: 'Samitz 2011 · Lee 2022',
            tone: 'accent2',
          },
          {
            title: 'Меньше сидеть',
            chip: '30 мин ходьбы',
            lines: ['замена сидения: −3,5%', 'дыхание: −15,5%'],
            source: 'Chang 2024 · Diaz 2017',
            tone: 'accent',
          },
        ],
      },
      {
        kind: 'cards',
        kicker: 'Сила и мышцы',
        cols: 3,
        items: [
          {
            title: 'Силовая',
            chip: '−15% смертности',
            lines: ['любой объём; максимум', '~60 мин/нед — −27%'],
            source: 'Shailendra 2022',
            tone: 'accent',
          },
          {
            title: 'Сила + кардио',
            chip: 'HR 0,60',
            lines: ['против 0,71 у аэробики', 'и 0,89 у одной силовой'],
            source: 'Zhao 2020 · Saeidifard 2019',
            tone: 'accent2',
          },
          {
            title: 'Сила важнее массы',
            chip: 'OR 2,66',
            lines: ['слабая сила ↑ смертность', 'даже при нормальной массе'],
            source: 'Li 2017 · 4 449 пожилых',
            tone: 'accent',
          },
        ],
      },
    ],
    facts: [
      {
        kicker: 'Сон + движение',
        lines: ['нет кардио и плохой сон: **HR 1,57**', 'риск выше, чем по отдельности'],
        source: 'Huang 2021 · 380 055 человек',
        tone: 'accent2',
      },
      {
        kicker: 'Женщины и мужчины',
        lines: ['смертность: **−24%** против **−15%**', 'максимум: 140 против 300 мин/нед'],
        source: 'Ji 2024 · 412 413 человек',
        tone: 'accent',
      },
    ],
    footnote: {
      label: 'Факт:',
      text: '10 000 шагов — ориентир, а не порог: польза начинается с первых шагов, а плато наступает раньше (Paluch 2022; Ding 2025).',
    },
  },
} satisfies Record<string, SchemeData>;

export type SchemeName = keyof typeof schemes;

export { schemes };
