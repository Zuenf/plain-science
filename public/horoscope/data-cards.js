/* Аргументы «за» и «против» для блока дебатов */
const PRO_CARDS = [
  {
    tag: "Пересчёт Карлсона · 2010",
    title: "«Астрологи угадывали чуть лучше случая»",
    body: "Зюйтберт Эртель из Гёттингена пересчитал данные Карлсона и заявил, что дизайн был несправедливым, а результат — маргинально положительным: p = .054 для выбора из трёх и p = .04 для 10-балльных оценок.",
    quote: `...astrologers matched profiles of the California Personality Inventory to natal charts better than expected by chance with marginal significance (three-way forced choice, p = .054)... The results are regarded as insufficient to deem astrology as empirically verified, but they are sufficient to regard Carlson's negative verdict on astrology as untenable.`,
    quoteRu: `«...астрологи сопоставили профили Калифорнийского личностного опросника с натальными картами лучше, чем ожидалось случайно, с маргинальной значимостью (p = .054)... Результаты недостаточны, чтобы считать астрологию эмпирически подтверждённой, но достаточны, чтобы считать негативный вердикт Карлсона несостоятельным».`,
    src: "Ertel, 2010 · Journal of Scientific Exploration",
    url: "https://journalofscientificexploration.org/index.php/jse/article/view/99",
    chip: "Слабое «за»: p = 0,054 — на грани, разбор задним числом",
    chipClass: "warn",
    counter: "Пересчёт сделан после публикации, на тех же 116 картах; независимой репликации нет. Журнал JSE (2yr citedness 0.52, h = 20). Сам Эртель пишет, что данных «недостаточно, чтобы считать астрологию подтверждённой», а его результат — p = .054, то есть выше порога .05."
  },
  {
    tag: "ЧМ-1998 · 2000 · British Journal of Sports Medicine",
    title: "Футболисты рождаются под соседними Солнцем и Луной?",
    body: "Йос Верхулст проанализировал 704 даты рождения участников ЧМ-1998 и нашёл «очень выраженную тенденцию» (p = 0.00001): рождение чаще приходится на дни, когда Солнце и Луна находятся в соседних знаках зодиака.",
    quote: `The World Cup players show a very pronounced tendency (p = 0.00001) to be born on days when the sun and moon are in adjacent zodiacal signs.`,
    quoteRu: `«Футболисты ЧМ показали очень выраженную тенденцию (p = 0,00001) рождаться в дни, когда Солнце и Луна находятся в соседних зодиакальных знаках».`,
    src: "Verhulst, 2000 · British Journal of Sports Medicine",
    url: "https://bjsm.bmj.com/content/34/6/465",
    chip: "Громкое «за» — но короткое письмо",
    chipClass: "warn",
    counter: "Это двухстраничное письмо, а не запланированная проверка гипотезы. При переборе множества сочетаний «планета × сектор × знак» p = 0.00001 легко получить случайно (data dredging). Репликаций нет, цитирований — 5. Высокий рейтинг журнала не делает конкретное письмо доказательством."
  },
  {
    tag: "Ведическая астрология и психиатрия · 2018",
    title: "Каппа 0,56–0,63: астрологи «увидели» диагноз?",
    body: "150 человек: 75 с психическим расстройством и 75 без. Астрологи не знали диагноз, карты генерировал компьютер. Согласие с клиническим диагнозом — от умеренного до существенного.",
    quote: `Kappa coefficient ... found a moderate agreement in the prediction of life time mental illness (k=0.560, p=.001) and a substantial agreement in predicting current state of mental illness (k=0.626, p=.001). ... the findings in this study are at best tentative and need more extensive enquiry.`,
    quoteRu: `«Каппа показала умеренное согласие в предсказании психического расстройства на протяжении жизни (k=0,560, p=.001) и существенное — в предсказании текущего состояния (k=0,626, p=.001). ... результаты в лучшем случае предварительны и требуют более широкой проверки».`,
    src: "Bhandary, Sharma & Tharoor, 2018 · Journal of Scientific Exploration",
    url: "https://doi.org/10.31275/2018/1260",
    chip: "Самое сильное «за» — но предварительное",
    chipClass: "warn",
    counter: "Авторы сами сообщают: кластер симптомов угадан на 34,6% / 42,6%, начало — на 28%, межэкспертное согласие плохое, выводы «at best tentative». Выборка мала, центр один, репликаций нет, журнал JSE."
  },
  {
    tag: "Эффект Марса · Гоклен, 1955 → 1990-е",
    title: "Марс в «ключевых секторах» у чемпионов",
    body: "Мишель Гоклен заявил, что среди выдающихся спортсменов Марс чаще оказывался в определённых секторах неба на момент рождения. Эту линию защищал Ганс Айзенк, а позже — Эртель. «Эффект Марса» до сих пор приводят как главный аргумент в пользу астрологии.",
    quote: `Essentially their findings were negative. ... It seems plausible that the Gauquelins did not realize that said artifact had to be tightly controlled for.`,
    quoteRu: `«По сути, их результаты были негативными. ... Похоже, Гоклены не осознавали, что этот артефакт требовал жёсткого контроля».`,
    src: "Nienhuys, 1993 · Journal of Scientific Exploration (проверка эффекта)",
    url: "https://en.wikipedia.org/wiki/Mars_effect",
    chip: "Спорно: обвинения в отборе данных",
    chipClass: "warn",
    counter: "Французский комитет CFEPP (1 066 чемпионов, 1996) эффекта не нашёл и указал на избирательный отбор спортсменов Гокленом. Часть скептиков (Д. Роулинс) обвиняла CSICOP в нечестной проверке — спор остался методологическим. В данных после 1950 г. эффект не воспроизводится."
  },
  {
    tag: "Финансовая астрология · 2020",
    title: "Ретроградный Меркурий и индийские индексы",
    body: "Модель EGARCH на индийских биржевых индексах Nifty50 и BSE Sensex (1998–2018): в периоды ретроградного Меркурия доходность и разброс цен ведут себя иначе. Похожие работы находят «эффект Меркурия» и на других рынках.",
    quote: `The study culminates that Indian stock indices observe the presence of asymmetry or the leverage effect during the retrogratory movement of Mercury, and a positive impact of Mercury retrograde movement on market returns.`,
    quoteRu: `«Исследование приходит к выводу, что индийские фондовые индексы демонстрируют асимметрию (эффект левериджа) в период ретроградного движения Меркурия и положительное влияние ретроградного Меркурия на доходность рынка».`,
    src: "Mahendra, Mohanty & Sudalaimuthu, 2020 · Asia-Pacific Financial Markets",
    url: "https://doi.org/10.1007/s10690-020-09310-8",
    chip: "Не про физику, а про веру",
    chipClass: "neutral",
    counter: "Авторы прямо называют это поведенческим искажением и культурной переменной. Это не подтверждает астрологию как космическую причинность. 9 цитирований, репликаций нет; Qi et al. (2022, SSRN) объясняют сходный эффект верой инвесторов."
  },
  {
    tag: "Книга, не статья · 1982",
    title: "Айзенк: «Астрология: наука или суеверие?»",
    body: "Один из самых влиятельных психологов XX века вместе с Д. Найасом написал книгу, где отнёсся к астрологии как к гипотезе, заслуживающей эмпирической проверки, и с интересом отозвался об эффекте Гоклена.",
    quote: null, quoteRu: null,
    src: "Eysenck & Nias, 1982 · Astrology: Science or Superstition?",
    url: "https://en.wikipedia.org/wiki/Hans_Eysenck",
    chip: "Аргумент к авторитету",
    chipClass: "bad",
    counter: "В 2019 г. King's College London признал 26 работ Айзенка «unsafe»; он получал сотни тысяч фунтов от табачной индустрии. Журнал PIA, который он основал, отказался ретрагировать три его статьи. Его симпатия к астрологии — часть той же линии некритичности, а не независимое подтверждение."
  }
];

const CONTRA_CARDS = [
  {
    tag: "Ключевой эксперимент · Nature · 1985",
    title: "Карлсон: 40 из 116 — это случай",
    body: "28 астрологов, отобранных NCGR, сопоставляли 116 натальных карт с тремя профилями CPI. Протокол согласовали заранее. Астрологи предсказывали ≥50% попаданий; получилось 40 из 116 (34% при шансе 33%).",
    quote: `...astrology failed to perform at a level better than chance. Tested using double-blind methods, the astrologers' predictions proved to be wrong.`,
    quoteRu: `«...астрология не показала результата лучше случайного. При проверке двойным слепым методом предсказания астрологов оказались неверными».`,
    src: "Carlson, 1985 · Nature, 318, 419–425",
    url: "https://www.nature.com/articles/318419a0",
    chip: "214 цитирований",
    chipClass: "good",
    extra: "Единственная работа, которую сторонники астрологии пытаются оспорить до сих пор (Ertel, 2010). Пересчёт не реплицирован."
  },
  {
    tag: "Крупнейшая проверка знаков · 2006",
    title: "Хартманн и др.: 15 000 человек — ноль",
    body: "Две национальные когорты (VES и NLSY79): знак зодиака, стихии, «астрологический пол», месяц и сезон рождения. Проверялись личность и общий интеллект.",
    quote: `In no cases did date of birth relate to individual differences in personality or general intelligence.`,
    quoteRu: `«Ни в одном случае дата рождения не была связана с индивидуальными различиями в личности или общем интеллекте».`,
    src: "Hartmann, Reuter & Nyborg, 2006 · Personality and Individual Differences",
    url: "https://doi.org/10.1016/j.paid.2005.11.017",
    chip: "49 цитирований",
    chipClass: "good",
    extra: "Найдены лишь сезонные сдвиги <1 IQ-пункта, причём в двух выборках они противоположны по знаку. Соавтор Ниборг — репутационный шлейф (см. ниже)."
  },
  {
    tag: "Двойной слепой тест · 2008",
    title: "Уайман и Вайз: NEO-FFI узнают, астрологию — нет",
    body: "52 студента искали свой профиль среди настоящих и «астрологических» описаний. Реальный профиль NEO-FFI узнавали лучше случая, астрологические описания — не узнавали.",
    quote: `Participants identified their real NEO-FFI profiles at a greater-than-chance level but were unable to identify their real astrological summaries.`,
    quoteRu: `«Участники узнавали свои настоящие профили NEO-FFI лучше случайного уровня, но не смогли узнать свои настоящие астрологические описания».`,
    src: "Wyman & Vyse, 2008 · The Journal of General Psychology",
    url: "https://doi.org/10.3200/genp.135.3.287-300",
    chip: "34 цитирования",
    chipClass: "good",
    extra: "Эффект Барнума проявился в обеих группах: людям нравились правдоподобные описания независимо от их происхождения."
  },
  {
    tag: "Мета-анализ 40+ исследований · 2003",
    title: "Дин и Келли: 2 000 «временных близнецов»",
    body: "Люди, родившиеся с разницей менее пяти минут, не обнаружили предсказанного астрологией сходства. Мета-анализ более 40 контролируемых исследований: астрологи не лучше случая даже в простых задачах.",
    quote: `A large-scale test of persons born less than five minutes apart found no hint of the similarities predicted by astrology. Meta-analysis of more than forty controlled studies suggests that astrologers are unable to perform significantly better than chance even on the more basic tasks such as predicting extraversion.`,
    quoteRu: `«Масштабный тест людей, родившихся с разницей менее пяти минут, не нашёл и следа сходства, предсказываемого астрологией. Мета-анализ более чем сорока контролируемых исследований показывает: астрологи не справляются значимо лучше случая даже в базовых задачах, например в предсказании экстраверсии».`,
    src: "Dean & Kelly, 2003 · Journal of Consciousness Studies",
    url: "https://openalex.org/W2106724377",
    chip: "62 цитирования",
    chipClass: "good",
    extra: "Именно эту работу безуспешно оспаривает Кеннет Макричи (2023); ответ Дина и Келли называется «Explaining Levitation By Denying Gravity»."
  },
  {
    tag: "Рекордная выборка · 2011",
    title: "Стейн: 65 268 человек — снова ноль",
    body: "Соискатели работы в ЮАР заполнили Basic Traits Inventory. Сравнение черт по 12 знакам зодиака не дало значимых различий.",
    quote: `Contrastive analysis of personality traits by astrological signs yielded no significant differences.`,
    quoteRu: `«Сравнительный анализ личностных черт по астрологическим знакам не выявил значимых различий».`,
    src: "Steyn, 2011 · Journal of Psychology in Africa",
    url: "https://doi.org/10.1080/14330237.2011.10820488",
    chip: "всего 5 цитирований",
    chipClass: "good",
    extra: "Парадокс метаданных: самая большая выборка обзора почти не цитируется — 5 против 214 у Карлсона."
  },
  {
    tag: "Свежая проверка · 2024",
    title: "Джошанлу: знак зодиака не лучше случайного числа",
    body: "12 791 респондент General Social Survey, восемь компонентов благополучия. Эффект — не более 0,3% дисперсии; знак зодиака предсказывает благополучие не лучше случайного числа от 1 до 12.",
    quote: `An additional analysis revealed that astrological signs were no more predictive of than random numbers. Thus, a randomly generated number between 1 and 12 is statistically as predictive of one's well-being as one's zodiac sign.`,
    quoteRu: `«Дополнительный анализ показал, что астрологические знаки предсказывают [благополучие] не лучше случайных чисел. Так, случайное число от 1 до 12 статистически так же предсказывает благополучие, как и знак зодиака».`,
    src: "Joshanloo, 2024 · Kyklos",
    url: "https://doi.org/10.1111/kykl.12395",
    chip: "6 цитирований",
    chipClass: "good",
    extra: "Опубликовано в респектабельном экономическом журнале Wiley; согласуется с Hartmann et al. и Steyn."
  },
  {
    tag: "Проверка самими ведическими астрологами · 2021",
    title: "Раджопадье и др.: 0 из 23 принципов",
    body: "752 карты: 254 человека с раком и 498 здоровых долгожителей. Проверили 23 фундаментальных принципа ведической астрологии по 34 сущностям (планеты, дома, управители).",
    quote: `It was however found that there was no statistically significant difference between the two data sets in terms of astrological negativity or positivity of any of the entities we tested. ... We tested 23 fundamental principles of astrology for 34 entities and found none of them pass through the empirical test.`,
    quoteRu: `«Однако не было обнаружено статистически значимых различий между двумя наборами данных по астрологической „негативности“ или „позитивности“ ни одной из проверенных сущностей. ... Мы проверили 23 фундаментальных принципа астрологии для 34 сущностей и не нашли ни одного, прошедшего эмпирическую проверку».`,
    src: "Rajopadhye et al., 2021 · International Journal of Applied Research",
    url: "https://doi.org/10.22271/allresearch.2021.v7.i5b.8548",
    chip: "Нулевой результат даже у сторонников",
    chipClass: "good",
    extra: "Работа опубликована в слабом журнале AkiNik, но её вывод показателен: проверка ведических правил на 752 картах не нашла ничего."
  },
  {
    tag: "Почему гороскопы «сбываются» · 1983",
    title: "Фихтен и Санертон: прогнозы ненадёжны",
    body: "366 студентов. Ежедневные и месячные прогнозы оказались ненадёжными и невалидными; принятие астрологических описаний объясняется эффектом знакомства и эффектом Барнума.",
    quote: `Daily and monthly forecasts were shown to be unreliable and invalid. ... These results are explained by familiarity effects and by the "Barnum effect."`,
    quoteRu: `«Ежедневные и месячные прогнозы оказались ненадёжными и невалидными. ... Эти результаты объясняются эффектами знакомства и „эффектом Барнума“».`,
    src: "Fichten & Sunerton, 1983 · The Journal of Psychology",
    url: "https://doi.org/10.1080/00223980.1983.9915405",
    chip: "Механизм веры",
    chipClass: "neutral",
    extra: "62 цитирования — работа чаще цитируется как объяснение того, почему люди верят, а не как проверка астрологии."
  },
  {
    tag: "Эффект Барнума · 1980",
    title: "Одинаковые профили принимают за «свои»",
    body: "18 старшеклассникам сказали, что эксперт-астролог составит личный профиль по дате и времени рождения. Всем выдали один и тот же текст — и почти все сочли его точным.",
    quote: `Based only on the times and dates of their births, 18 high school students were told that an expert in astrology would develop personality profiles for each of them. However, identical profiles were given to them and each was then asked to rate the validity of the profile. The result was a very high level of acceptance...`,
    quoteRu: `«Опираясь лишь на время и дату рождения, 18 старшеклассникам сказали, что эксперт-астролог составит для каждого личностный профиль. Однако им выдали одинаковые профили и попросили оценить их валидность. Результат — очень высокий уровень принятия...»`,
    src: "Stachnik & Stachnik, 1980 · Psychological Reports",
    url: "https://doi.org/10.2466/pr0.1980.47.2.537",
    chip: "Механизм веры",
    chipClass: "neutral",
    extra: "Классическая демонстрация: валидность здесь не проверяется вообще — работает лишь вера в источник описания."
  }
];
