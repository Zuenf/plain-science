/* ============================================================
   Словарь простыми словами + всплывающие сноски
   ------------------------------------------------------------
   • GLOSSARY — термины, которые встречаются в обзоре.
     title — как термин называется, text — объяснение без науки.
     res — регулярные выражения, по которым термин узнаётся в тексте.
   • Glossary.apply(root) — находит термины в тексте и подчёркивает
     их пунктиром (не больше 3 на абзац/ячейку, каждый термин один раз).
   • Glossary.renderDictionary(host) — рисует раздел «Словарь».
   • Glossary.init() — включает всплывающую подсказку: наведение
     мышью, фокус с клавиатуры, нажатие/тап.
   ============================================================ */
(function () {
  "use strict";

  var GLOSSARY = [
    /* ---------- Статистика и методы ---------- */
    {
      id: "pvalue", group: "stat", term: "p-значение", title: "p-значение (p = …)",
      text: "Число, показывающее, насколько результат может быть простой случайностью. Чем меньше p, тем труднее объяснить совпадение случаем; в науке обычно требуют p < 0,05. Поэтому p = 0,054 — «на грани», а не доказательство.",
      res: [/p-значени[ея]/gi, /p\s*[=≈]\s*[.,]?\d+(?:[.,]\d+)?/g]
    },
    {
      id: "significance", group: "stat", term: "статистическая значимость", title: "Статистическая значимость",
      text: "Формальный вывод: «такая разница вряд ли случайна». Звучит как «важно», но означает лишь, что результат прошёл порог p < 0,05 — при этом сам эффект может быть крошечным.",
      res: [/статистическ[а-яё]*\s+значим[а-яё]*/gi, /незначим[а-яё]*/gi, /значим[а-яё]*\s+различи[а-яё]*/gi, /значимо\s+лучше/gi]
    },
    {
      id: "marginal", group: "stat", term: "маргинальная значимость", title: "Маргинальная значимость",
      text: "Результат чуть-чуть не дотянул до общепринятого порога p < 0,05. Он «на грани»: обсуждать его можно, но считать доказательством — рано.",
      res: [/маргинальн[а-яё]*\s+(?:значим|положительн)[а-яё]*/gi, /маргинальн[а-яё]*\s+значимост[а-яё]*/gi]
    },
    {
      id: "posthoc", group: "stat", term: "post hoc", title: "Постфактум (post hoc)",
      text: "«После этого» — разбор или гипотеза, придуманные уже после того, как посмотрели на данные. Так легче случайно отыскать «эффект» и выдать желаемое за закономерность.",
      res: [/post[-\s]*hoc/gi, /постфактум/gi, /задним\s+числом/gi]
    },
    {
      id: "dredging", group: "stat", term: "перебор данных", title: "Перебор данных (data dredging)",
      text: "Если проверить много разных комбинаций, какая-нибудь почти наверняка «сработает» просто по случайности. Найденное так «совпадение» — не открытие, а подгонка под данные.",
      res: [/data\s*dredging/gi, /перебор[а-яё]*\s+(?:сочетаний|данных|вариантов)/gi]
    },
    {
      id: "metaanalysis", group: "stat", term: "мета-анализ", title: "Мета-анализ",
      text: "Исследование, которое собирает результаты многих уже опубликованных работ и обрабатывает их вместе, как один большой набор данных. Так общая картина виднее, чем по отдельным статьям.",
      res: [/мета-?анализ[а-яё]*/gi]
    },
    {
      id: "replication", group: "stat", term: "репликация", title: "Репликация (повторная проверка)",
      text: "Повторение эксперимента другой, независимой группой учёных. Если результат не воспроизводится, относиться к нему как к установленному факту нельзя.",
      res: [/репликац[а-яё]*/gi, /реплицир[а-яё]*/gi, /реплицирован[а-яё]*/gi, /воспроизвед[а-яё]*/gi, /воспроизвод[а-яё]*/gi, /воспроизводим[а-яё]*/gi]
    },
    {
      id: "peerreview", group: "stat", term: "рецензирование", title: "Рецензирование",
      text: "Проверка статьи независимыми специалистами до публикации. Это базовый фильтр науки, но он не гарантирует, что выводы верны.",
      res: [/рецензируем[а-яё]*/gi, /рецензирован[а-яё]*/gi, /рецензир[а-яё]*/gi, /рецензи[а-яё]*/gi]
    },
    {
      id: "blind", group: "stat", term: "слепой метод", title: "Слепой метод",
      text: "Испытуемый не знает, какой вариант настоящий, а какой — проверочный. В «двойном слепом» тесте и сами оценщики не знают, где что: так на результат не влияют ожидания.",
      res: [/двойн[а-яё]*\s+слеп[а-яё]*/gi, /слеп[а-яё]*\s+(?:метод[а-яё]*|тест[а-яё]*|дизайн[а-яё]*)/gi]
    },
    {
      id: "controlled", group: "stat", term: "контролируемый тест", title: "Контролируемый тест",
      text: "Опыт, где условия заранее заданы и выровнены, а результат сравнивают со случайностью или с контрольной группой — а не с общими впечатлениями.",
      res: [/контролируем[а-яё]*/gi]
    },
    {
      id: "design", group: "stat", term: "дизайн исследования", title: "Дизайн исследования",
      text: "План эксперимента: кого отобрали, что и с чем сравнивали, как защитились от обмана и случайности. От дизайна зависит, можно ли верить результату.",
      res: [/дизайн[а-яё]*/gi]
    },
    {
      id: "sample", group: "stat", term: "выборка", title: "Выборка",
      text: "Группа людей, на которой проводили исследование. Чем она больше и разнообразнее, тем надёжнее выводы; на маленькой выборке легко получить случайное совпадение.",
      res: [/выборк[а-яё]*/gi]
    },
    {
      id: "cohort", group: "stat", term: "когорта", title: "Когорта",
      text: "Большая группа людей, объединённых общим признаком (например, годом рождения), которую изучают целиком. В обзоре это общенациональные группы США.",
      res: [/когорт[а-яё]*/gi]
    },
    {
      id: "representative", group: "stat", term: "репрезентативная выборка", title: "Репрезентативная выборка",
      text: "Группа, которая по составу похожа на всё население страны — по возрасту, полу, достатку. Тогда выводы можно переносить на всех.",
      res: [/репрезентативн[а-яё]*/gi]
    },
    {
      id: "variance", group: "stat", term: "дисперсия", title: "Дисперсия",
      text: "Разброс данных вокруг среднего. Фраза «эффект объясняет 0,3% дисперсии» означает: этот признак почти ничего не предсказывает.",
      res: [/дисперси[а-яё]*/gi]
    },
    {
      id: "effectsize", group: "stat", term: "размер эффекта", title: "Размер эффекта",
      text: "Насколько сильно выражена связь — а не просто «есть ли она». Большой эффект заметен в жизни, крошечный — практически нет.",
      res: [/размер[а-яё]*\s+эффект[а-яё]*/gi]
    },
    {
      id: "power", group: "stat", term: "мощность", title: "Мощность исследования",
      text: "Насколько велики шансы заметить эффект, если он на самом деле есть. Маленькая выборка часто просто не способна его увидеть.",
      res: [/мощност[а-яё]*/gi]
    },
    {
      id: "prereg", group: "stat", term: "предрегистрация", title: "Предрегистрация",
      text: "Заранее опубликованный план исследования: какую гипотезу проверяем и по каким правилам. Он не позволяет поменять правила задним числом, когда уже увидел данные.",
      res: [/предрегистр[а-яё]*/gi, /предрегистрирован[а-яё]*/gi]
    },
    {
      id: "anova", group: "stat", term: "дисперсионный анализ", title: "Дисперсионный анализ (ANOVA)",
      text: "Статистический метод: проверяет, различаются ли средние значения в нескольких группах. «Незначимый результат» значит, что надёжных отличий не видно.",
      res: [/ANOVA/g, /дисперсионн[а-яё]*\s+анализ[а-яё]*/gi, /F-отношени[а-яё]*/gi]
    },
    {
      id: "kappa", group: "stat", term: "каппа", title: "Каппа (κ)",
      text: "Мера согласия двух оценок: 1 — полное совпадение, 0 — случайное. Значения 0,56–0,63 означают «умеренное» согласие: заметно лучше случая, но далеко не всегда.",
      res: [/капп[а-яё]*/gi]
    },
    {
      id: "interexpert", group: "stat", term: "межэкспертное согласие", title: "Межэкспертное согласие",
      text: "Насколько разные специалисты, оценивавшие одно и то же, приходят к одинаковым выводам. Плохое согласие значит, что оценки субъективны.",
      res: [/межэкспертн[а-яё]*\s+соглас[а-яё]*/gi]
    },
    {
      id: "validity", group: "stat", term: "валидность", title: "Валидность",
      text: "Насколько метод измеряет именно то, что обещает. «Прогнозы невалидны» — значит, они не предсказывают реальность, даже если звучат убедительно.",
      res: [/валидн[а-яё]*/gi, /невалидн[а-яё]*/gi]
    },
    {
      id: "logscale", group: "stat", term: "логарифмическая шкала", title: "Логарифмическая шкала",
      text: "Шкала, где каждый шаг — не «плюс сто», а «умножить в 10 раз». Нужна, чтобы на одном графике поместились и 0,3, и 2 000.",
      res: [/логарифмическ[а-яё]*/gi]
    },
    {
      id: "predictive", group: "stat", term: "предсказательная сила", title: "Предсказательная сила",
      text: "Насколько по одному признаку (знаку зодиака) можно реально предсказать другое (характер, здоровье, доход). Ноль значит: по знаку зодиака это предсказать нельзя.",
      res: [/предсказательн[а-яё]*\s+(?:сил|способн|теори)[а-яё]*/gi]
    },

    /* ---------- Психология веры ---------- */
    {
      id: "barnum", group: "psy", term: "эффект Барнума", title: "Эффект Барнума",
      text: "Склонность считать общие, подходящие почти всем описания точным портретом себя. На этом держатся гороскопы, гадания и «холодное чтение».",
      res: [/эффект[а-яё]*\s+Барнума/gi, /профил[а-яё]*\s+Барнума/gi]
    },
    {
      id: "familiarity", group: "psy", term: "эффект знакомства", title: "Эффект знакомства",
      text: "Знакомые формулировки кажутся более правдивыми и «про меня» просто потому, что мы уже встречали их раньше.",
      res: [/эффект[а-яё]*\s+знакомств[а-яё]*/gi]
    },
    {
      id: "coldreading", group: "psy", term: "холодное чтение", title: "Холодное чтение",
      text: "Приём гадалок и астрологов: говорить общие, но лестные вещи и подстраиваться под реакцию собеседника, создавая ощущение «он меня видит».",
      res: [/холодн[а-яё]*\s+чтени[а-яё]*/gi]
    },
    {
      id: "bias", group: "psy", term: "поведенческое искажение", title: "Поведенческое искажение",
      text: "Систематическая ошибка мышления, влияющая на решения — например, когда инвесторы покупают или продают акции, ориентируясь на приметы и гороскопы.",
      res: [/поведенческ[а-яё]*\s+искажен[а-яё]*/gi, /поведенческ[а-яё]*\s+переменн[а-яё]*/gi]
    },
    {
      id: "controlvar", group: "psy", term: "контрольная переменная", title: "Контрольная переменная",
      text: "Посторонний фактор, который учитывают в расчёте, чтобы не приписать его влияние изучаемому признаку.",
      res: [/контрольн[а-яё]*\s+переменн[а-яё]*/gi]
    },
    {
      id: "confirmation", group: "psy", term: "подтверждающая предвзятость", title: "Подтверждающая предвзятость",
      text: "Склонность замечать и запоминать в первую очередь то, что подтверждает нашу веру, и не замечать то, что её опровергает.",
      res: [/подтверждающ[а-яё]*\s+предвзят[а-яё]*/gi]
    },
    {
      id: "authority", group: "psy", term: "аргумент к авторитету", title: "Аргумент к авторитету",
      text: "Опора на мнение известного человека вместо данных. Даже крупный учёный может ошибаться — особенно за пределами своей области.",
      res: [/аргумент[а-яё]*\s+к\s+авторитет[а-яё]*/gi]
    },
    {
      id: "extraversion", group: "psy", term: "экстраверсия", title: "Экстраверсия",
      text: "Черта характера: общительность, энергичность, ориентация на людей и внешний мир. Её чаще всего проверяли астрологи.",
      res: [/экстраверси[а-яё]*/gi]
    },
    {
      id: "inventory", group: "psy", term: "личностный опросник", title: "Личностные опросники (CPI, NEO-FFI)",
      text: "Тесты из десятков вопросов о поведении и привычках. По ответам строят профиль черт характера: экстраверсию, доброжелательность, эмоциональную устойчивость и другие.",
      res: [/NEO-FFI/gi, /\bCPI\b/g, /Basic Traits Inventory/gi, /Eysenck Personality Inventory/gi, /личностн[а-яё]*\s+(?:опросник[а-яё]*|профил[а-яё]*)/gi]
    },

    /* ---------- Журналы, цитирования и базы ---------- */
    {
      id: "metadata", group: "metrics", term: "метаданные", title: "Метаданные",
      text: "Сведения о статье, а не её содержание: кто авторы, где и когда опубликована, сколько раз её цитируют, что известно о журнале. Мы разбирали и сами работы, и такие данные.",
      res: [/метаданн[а-яё]*/gi]
    },
    {
      id: "citation", group: "metrics", term: "цитирование", title: "Цитирование",
      text: "Ссылка на статью в другой научной работе. Показывает, насколько работа заметна, но не доказывает её правоту.",
      res: [/цитирован[а-яё]*/gi, /цитируем[а-яё]*/gi, /цитир\./gi]
    },
    {
      id: "openalex", group: "metrics", term: "OpenAlex", title: "OpenAlex",
      text: "Открытая база научных публикаций: авторы, журналы, число ссылок. Один из двух источников цифр в этом обзоре.",
      res: [/OpenAlex/gi]
    },
    {
      id: "crossref", group: "metrics", term: "Crossref", title: "Crossref",
      text: "Международная база данных о научных статьях и ссылках между ними. Второй источник, по которому мы сверяем цитирования.",
      res: [/Crossref/gi]
    },
    {
      id: "doi", group: "metrics", term: "DOI", title: "DOI",
      text: "Постоянный идентификатор статьи в интернете. По ссылке вида doi.org/… открывается оригинал публикации.",
      res: [/\bDOI\b/g]
    },
    {
      id: "oa", group: "metrics", term: "открытый доступ (OA)", title: "Открытый доступ (OA)",
      text: "Статья доступна бесплатно. Green OA — бесплатная версия в архиве, diamond OA — бесплатен сам журнал. Доступность не равна качеству.",
      res: [/\bOA\b/g, /открыт[а-яё]*\s+доступ[а-яё]*/gi, /открытом\s+доступе/gi]
    },
    {
      id: "cr", group: "metrics", term: "CR", title: "CR — Crossref",
      text: "Число цитирований по данным базы Crossref. В таблицах стоит рядом с OA — цифрой из OpenAlex: расхождение показывает, насколько счётчик зависит от базы.",
      res: [/\bCR\b/g]
    },
    {
      id: "citedness", group: "metrics", term: "2yr citedness", title: "2yr citedness (2-летняя цитируемость)",
      text: "Среднее число ссылок в год на свежую статью этого журнала. У Nature — 21,6, у JSE — 0,5, у IJAR — 0,3: разница в десятки раз.",
      res: [/2yr(?:\s+citedness)?/gi, /2-?летн[а-яё]*\s+(?:средн[а-яё]*\s+)?цитируемост[а-яё]*/gi]
    },
    {
      id: "hindex", group: "metrics", term: "h-индекс", title: "h-индекс",
      text: "Метрика влиятельности журнала или учёного: h статей, на каждую из которых сослались минимум h раз. У Nature h = 1984, у JSE — 20.",
      res: [/h-индекс[а-яё]*/gi, /\bh\b/g]
    },
    {
      id: "altmetric", group: "metrics", term: "Altmetric", title: "Altmetric",
      text: "Счётчик упоминаний статьи в новостях, соцсетях и блогах. Показывает общественный резонанс, а не научную правоту.",
      res: [/Altmetric/gi]
    },
    {
      id: "mainstream", group: "metrics", term: "мейнстрим-журнал", title: "Мейнстрим-журнал",
      text: "Основной научный журнал с широкой читательской аудиторией, строгим отбором статей и высокой цитируемостью.",
      res: [/мейнстрим(?:-журнал[а-яё]*)?[а-яё]*/gi]
    },
    {
      id: "fringe", group: "metrics", term: "маргинальный журнал", title: "Маргинальный журнал (fringe)",
      text: "Журнал на обочине науки: парапсихология, уфология, астрология. Не обязательно «хищный», но его публикации почти не цитируют и не считают авторитетными.",
      res: [/маргинальн[а-яё]*/gi, /\bfringe\b/gi]
    },
    {
      id: "predatory", group: "metrics", term: "хищный журнал", title: "Хищный журнал (predatory)",
      text: "Издание, которое берёт деньги за публикацию почти без проверки. Публикация в нём не придаёт статье научного веса.",
      res: [/хищн[а-яё]*/gi, /\bpredatory\b/gi]
    },
    {
      id: "ugc", group: "metrics", term: "UGC", title: "UGC",
      text: "Всеиндийская комиссия по университетам. Ведёт список признанных научных журналов; исключение из списка — сигнал плохой репутации.",
      res: [/\bUGC\b/g]
    },
    {
      id: "retraction", group: "metrics", term: "ретрагация", title: "Ретрагация (отзыв статьи)",
      text: "Официальный отзыв редакцией уже вышедшей статьи — обычно из-за серьёзных ошибок или нарушений. Отозванную работу нельзя считать доказательством.",
      res: [/ретракц[а-яё]*/gi, /ретрагир[а-яё]*/gi, /ретрагирован[а-яё]*/gi, /отзывать/gi, /отзывает/gi]
    },
    {
      id: "unsafe", group: "metrics", term: "unsafe", title: "«Unsafe» (ненадёжные работы)",
      text: "Так King's College London в 2019 году назвал 26 работ психолога Ганса Айзенка: их данные и выводы признаны ненадёжными.",
      res: [/unsafe/gi]
    },

    /* ---------- Астрология ---------- */
    {
      id: "natal", group: "astro", term: "натальная карта", title: "Натальная карта",
      text: "Схема расположения планет на небе в момент и в месте рождения — то, что обычно называют гороскопом.",
      res: [/натальн[а-яё]*\s+карт[а-яё]*/gi, /натальн[а-яё]*/gi]
    },
    {
      id: "ascendant", group: "astro", term: "Асцендент", title: "Асцендент",
      text: "Знак зодиака, который восходил над горизонтом в момент рождения. В астрологии ему приписывают влияние на внешность и поведение.",
      res: [/Асцендент[а-яё]*/gi]
    },
    {
      id: "timetwins", group: "astro", term: "«временные близнецы»", title: "«Временные близнецы»",
      text: "Люди, родившиеся почти в одну и ту же минуту. Астрология предсказывает им очень похожие судьбы и характер; проверки этого не подтвердили.",
      res: [/«?временн[а-яё]*\s+близнец[а-яё]*»?/gi]
    },
    {
      id: "marseffect", group: "astro", term: "«эффект Марса»", title: "«Эффект Марса»",
      text: "Утверждение Мишеля Гоклена: у выдающихся спортсменов Марс при рождении чаще попадает в определённые участки неба. Независимые проверки его не подтвердили.",
      res: [/«?эффект[а-яё]*\s+Марса»?/gi]
    },
    {
      id: "astrogender", group: "astro", term: "«астрологический пол»", title: "«Астрологический пол»",
      text: "В астрологии — сочетание положений Марса и Венеры, которому приписывают «мужские» или «женские» черты. Проверялось, связано ли это с личностью.",
      res: [/«?астрологическ[а-яё]*\s+пол[а-яё]*»?/gi]
    },
    {
      id: "retrograde", group: "astro", term: "ретроградный Меркурий", title: "Ретроградный Меркурий",
      text: "Астрономическое явление: с Земли кажется, что планета движется по небу назад. В астрологии ему приписывают влияние на удачу, технику и даже биржу.",
      res: [/ретроградн[а-яё]*(?:\s+Меркури[а-яё]*)?/gi]
    },
    {
      id: "vedic", group: "astro", term: "ведическая астрология", title: "Ведическая астрология",
      text: "Древнеиндийская система (джйотиш): использует положение планет, дома и «управителей» для прогнозов. Её принципы проверяли отдельно — 23 правила, ни одно не прошло.",
      res: [/ведическ[а-яё]*/gi]
    },

    /* ---------- Организации и сокращения ---------- */
    {
      id: "jse", group: "orgs", term: "JSE", title: "JSE — Journal of Scientific Exploration",
      text: "Журнал Общества научного исследования: публикует парапсихологию, уфологию и астрологию. Рецензируется, но по цитируемости и h-индексу сильно уступает мейнстриму.",
      res: [/\bJSE\b/g]
    },
    {
      id: "pia", group: "orgs", term: "PIA", title: "PIA — Personality and Individual Differences",
      text: "Крупный психологический журнал, основанный Гансом Айзенком. Сам по себе солидный, но связан с его «ненадёжными» работами: журнал отказался их отзывать.",
      res: [/\bPIA\b/g]
    },
    {
      id: "ijar", group: "orgs", term: "IJAR", title: "IJAR — International Journal of Applied Research",
      text: "Индийский журнал со слабой редакционной репутацией: исключён из списка UGC, почти не цитируется. В нём вышла единственная статья, проверявшая ведическую астрологию, — и она дала ноль.",
      res: [/\bIJAR\b/g]
    },
    {
      id: "bjsm", group: "orgs", term: "BJSM", title: "BJSM — British Journal of Sports Medicine",
      text: "Ведущий журнал по спортивной медицине (издательство BMJ). Высокий рейтинг журнала не делает автоматически убедительным короткое письмо о футболистах, опубликованное в нём.",
      res: [/\bBJSM\b/g]
    },
    {
      id: "cfepp", group: "orgs", term: "CFEPP", title: "CFEPP",
      text: "Французский комитет по изучению паранормальных явлений. В 1996 году проверил «эффект Марса» на 1 066 чемпионах Франции и эффекта не нашёл.",
      res: [/\bCFEPP\b/g]
    },
    {
      id: "csicop", group: "orgs", term: "CSICOP", title: "CSICOP",
      text: "Американский комитет научного расследования паранормальных явлений (сейчас CSI) — объединение учёных-скептиков. Вёл проверки астрологов, включая «тест Зелена».",
      res: [/\bCSICOP\b/g]
    },
    {
      id: "ncgr", group: "orgs", term: "NCGR", title: "NCGR",
      text: "Американская ассоциация астрологов (Национальный совет геокосмических исследований). Помогала Карлсону отбирать астрологов для эксперимента в Nature.",
      res: [/\bNCGR\b/g]
    }
  ];

  var GLOSSARY_GROUPS = {
    stat: "Статистика и как проверяют гипотезы",
    psy: "Почему люди верят",
    metrics: "Журналы, цитирования и базы данных",
    astro: "Астрология",
    orgs: "Организации и сокращения"
  };

  var BY_ID = {};
  GLOSSARY.forEach(function (g) { BY_ID[g.id] = g; });

  var MAX_PER_BLOCK = 3;
  var BLOCK_SEL = "p, li, td, th, h1, h2, h3, h4, h5, h6, dd, figcaption, summary, div";
  var SKIP_SEL = "script, style, noscript, svg, canvas, textarea, code, pre, a, button, .term, .no-gloss, #glossaryGrid, #glossaryPop, #tooltip";
  var WORD_RE = /[0-9A-Za-zА-Яа-яЁё]/;

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function isWordChar(ch) { return !!ch && WORD_RE.test(ch); }

  function collectMatches(text) {
    var out = [];
    for (var ti = 0; ti < GLOSSARY.length; ti++) {
      var g = GLOSSARY[ti];
      for (var ri = 0; ri < g.res.length; ri++) {
        var re = g.res[ri];
        re.lastIndex = 0;
        var m;
        while ((m = re.exec(text))) {
          if (!m[0]) { re.lastIndex++; continue; }
          var s = m.index, e = s + m[0].length;
          if (isWordChar(m[0].charAt(0)) && isWordChar(text.charAt(s - 1))) continue;
          if (isWordChar(m[0].charAt(m[0].length - 1)) && isWordChar(text.charAt(e))) continue;
          out.push({ start: s, end: e, term: g, text: m[0], order: ti });
        }
      }
    }
    out.sort(function (a, b) { return a.start - b.start || (b.end - b.start) - (a.end - a.start) || a.order - b.order; });
    return out;
  }

  function apply(root) {
    if (!root || !document.createTreeWalker) return;
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null, false);
    var nodes = [], n;
    while ((n = walker.nextNode())) nodes.push(n);
    var blockState = typeof WeakMap === "function" ? new WeakMap() : null;
    var stateMap = blockState || {};
    function stateFor(block) {
      if (blockState) {
        var st = blockState.get(block);
        if (!st) { st = { count: 0, ids: {} }; blockState.set(block, st); }
        return st;
      }
      var key = "_" + Math.random();
      if (!block.__gKey) block.__gKey = key;
      if (!stateMap[block.__gKey]) stateMap[block.__gKey] = { count: 0, ids: {} };
      return stateMap[block.__gKey];
    }

    nodes.forEach(function (node) {
      var parent = node.parentElement;
      if (!parent) return;
      if (parent.closest(SKIP_SEL)) return;
      var text = node.nodeValue;
      if (!text || text.length < 2) return;
      var block = parent.closest(BLOCK_SEL) || parent;
      var st = stateFor(block);
      if (st.count >= MAX_PER_BLOCK) return;
      var cands = collectMatches(text);
      if (!cands.length) return;

      var picks = [];
      var lastEnd = -1;
      for (var i = 0; i < cands.length && st.count + picks.length < MAX_PER_BLOCK; i++) {
        var c = cands[i];
        if (c.start < lastEnd) continue;
        if (st.ids[c.term.id]) continue;
        var dup = false;
        for (var k = 0; k < picks.length; k++) if (picks[k].term.id === c.term.id) { dup = true; break; }
        if (dup) continue;
        picks.push(c);
        lastEnd = c.end;
      }
      if (!picks.length) return;

      var frag = document.createDocumentFragment();
      var pos = 0;
      picks.forEach(function (c) {
        if (c.start > pos) frag.appendChild(document.createTextNode(text.slice(pos, c.start)));
        var span = document.createElement("span");
        span.className = "term";
        span.setAttribute("data-g", c.term.id);
        span.setAttribute("role", "button");
        span.setAttribute("tabindex", "0");
        span.setAttribute("aria-expanded", "false");
        span.textContent = c.text;
        frag.appendChild(span);
        pos = c.end;
        st.count++;
        st.ids[c.term.id] = true;
      });
      if (pos < text.length) frag.appendChild(document.createTextNode(text.slice(pos)));
      node.parentNode.replaceChild(frag, node);
    });
  }

  /* ---------- Раздел «Словарь» ---------- */
  function renderDictionary(host) {
    if (!host) return;
    var html = "";
    Object.keys(GLOSSARY_GROUPS).forEach(function (gkey) {
      var items = GLOSSARY.filter(function (g) { return g.group === gkey; });
      if (!items.length) return;
      html += '<section class="glossary-group">' +
        '<h3 class="glossary-group-title">' + esc(GLOSSARY_GROUPS[gkey]) + "</h3>" +
        '<div class="glossary-cards">' +
        items.map(function (g) {
          return '<article class="glossary-card" id="gl-' + esc(g.id) + '">' +
            "<h4>" + esc(g.title || g.term) + "</h4>" +
            "<p>" + esc(g.text) + "</p></article>";
        }).join("") +
        "</div></section>";
    });
    host.innerHTML = html;
  }

  /* ---------- Всплывающая подсказка ---------- */
  var pop = null, activeTerm = null, pinned = false, hideTimer = 0, initialized = false, suppressFocus = false;

  function clearHide() { if (hideTimer) { clearTimeout(hideTimer); hideTimer = 0; } }
  function scheduleHide() {
    clearHide();
    hideTimer = setTimeout(function () { hideTimer = 0; hidePop(false); }, 180);
  }

  function positionPop(term) {
    if (!pop || !term) return;
    var r = term.getBoundingClientRect();
    var vw = window.innerWidth || document.documentElement.clientWidth;
    var vh = window.innerHeight || document.documentElement.clientHeight;
    var pw = pop.offsetWidth, ph = pop.offsetHeight;
    var gap = 10, pad = 10;
    var left = r.left + r.width / 2 - pw / 2;
    left = Math.max(pad, Math.min(vw - pw - pad, left));
    var top = r.bottom + gap;
    if (top + ph > vh - pad) {
      var above = r.top - ph - gap;
      top = above >= pad ? above : Math.max(pad, Math.min(vh - ph - pad, r.bottom + gap));
    }
    pop.style.left = Math.round(left) + "px";
    pop.style.top = Math.round(top) + "px";
  }

  function showPop(term) {
    if (!pop || !term) return;
    var g = BY_ID[term.getAttribute("data-g")];
    if (!g) return;
    clearHide();
    if (activeTerm && activeTerm !== term) {
      activeTerm.classList.remove("is-open");
      activeTerm.setAttribute("aria-expanded", "false");
    }
    activeTerm = term;
    term.classList.add("is-open");
    term.setAttribute("aria-expanded", "true");
    pop.querySelector(".gp-title").textContent = g.title || g.term;
    pop.querySelector(".gp-text").textContent = g.text;
    pop.hidden = false;
    positionPop(term);
  }

  function hidePop(force) {
    clearHide();
    if (pinned && !force) return;
    if (activeTerm) {
      activeTerm.classList.remove("is-open");
      activeTerm.setAttribute("aria-expanded", "false");
    }
    activeTerm = null;
    pinned = false;
    if (pop) pop.hidden = true;
  }

  function init() {
    if (initialized) return;
    initialized = true;
    pop = document.getElementById("glossaryPop");
    if (!pop) return;

    var closeBtn = pop.querySelector(".gp-close");
    if (closeBtn) closeBtn.addEventListener("click", function () { hidePop(true); });
    pop.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse" || e.pointerType === "pen") clearHide(); });
    pop.addEventListener("pointerleave", function (e) {
      if ((e.pointerType === "mouse" || e.pointerType === "pen") && !pinned) scheduleHide();
    });

    // наведение мышью / пером
    document.addEventListener("pointerover", function (e) {
      if (e.pointerType === "touch") return;
      var t = e.target && e.target.closest ? e.target.closest(".term") : null;
      if (!t) return;
      if (t === activeTerm) { clearHide(); return; }
      if (pinned) return;
      showPop(t);
    }, true);
    document.addEventListener("pointerout", function (e) {
      if (e.pointerType === "touch") return;
      var t = e.target && e.target.closest ? e.target.closest(".term") : null;
      if (!t || pinned) return;
      var to = e.relatedTarget;
      if (to && (to === pop || (to.closest && (to.closest("#glossaryPop") || to.closest(".term"))))) return;
      scheduleHide();
    }, true);

    // клик / тап: фиксируем подсказку; не даём клику открыть строку таблицы
    document.addEventListener("click", function (e) {
      var t = e.target && e.target.closest ? e.target.closest(".term") : null;
      if (!t) return;
      e.preventDefault();
      e.stopPropagation();
      if (activeTerm === t && pinned) { hidePop(true); return; }
      showPop(t);
      pinned = true;
    }, true);
    document.addEventListener("click", function (e) {
      if (!pop || pop.hidden) return;
      if (e.target && e.target.closest && (e.target.closest(".term") || e.target.closest("#glossaryPop"))) return;
      hidePop(true);
    });

    // клавиатура
    document.addEventListener("keydown", function (e) {
      var t = e.target && e.target.closest ? e.target.closest(".term") : null;
      if (t && (e.key === "Enter" || e.key === " " || e.key === "Spacebar")) {
        e.preventDefault();
        e.stopPropagation();
        if (activeTerm === t && pinned) { hidePop(true); return; }
        showPop(t);
        pinned = true;
        return;
      }
      if (e.key === "Escape" && pop && !pop.hidden) {
        var cur = activeTerm;
        var inPop = pop.contains(document.activeElement);
        hidePop(true);
        if (cur && inPop && cur.focus) { suppressFocus = true; cur.focus(); setTimeout(function () { suppressFocus = false; }, 0); }
      }
    }, true);
    document.addEventListener("focusin", function (e) {
      var t = e.target && e.target.closest ? e.target.closest(".term") : null;
      if (t) { if (suppressFocus) { suppressFocus = false; return; } if (activeTerm !== t) showPop(t); }
      else if (pop && !pop.hidden && !pinned && !(e.target.closest && e.target.closest("#glossaryPop"))) hidePop(true);
    });
    document.addEventListener("focusout", function (e) {
      var t = e.target && e.target.closest ? e.target.closest(".term") : null;
      if (!t || pinned) return;
      scheduleHide();
    });

    // при прокрутке и изменении размера подсказка следует за словом
    function follow() {
      if (!pop || pop.hidden) return;
      if (activeTerm && activeTerm.isConnected) {
        if (pinned) {
          var r = activeTerm.getBoundingClientRect();
          var vh = window.innerHeight || document.documentElement.clientHeight;
          if (r.bottom < 0 || r.top > vh) { hidePop(true); return; }
        }
        positionPop(activeTerm);
      } else hidePop(true);
    }
    window.addEventListener("scroll", follow, { passive: true, capture: true });
    window.addEventListener("resize", follow, { passive: true });
  }

  window.Glossary = {
    items: GLOSSARY,
    groups: GLOSSARY_GROUPS,
    apply: apply,
    renderDictionary: renderDictionary,
    init: init
  };
})();
