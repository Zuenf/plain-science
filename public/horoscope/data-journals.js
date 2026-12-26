/* ============================================================
   Данные обзора: научные статьи об астрологии и гороскопах
   Срез: 17.12.2026. Источники: OpenAlex API, Crossref API,
   сайты издателей, абстракты статей.
   ============================================================ */

const JOURNALS = {
  nature: {
    name: "Nature", metric2y: 21.59, h: 1984, works: 449113, kind: "mainstream",
    status: "Топ-1, мультидисциплинарный",
    flags: "Ретрагированы Wakefield (2010), Obokata (2014), Schön (2002–2003) — журнал сам отзывает проблемные работы."
  },
  pia: {
    name: "Personality and Individual Differences", metric2y: 4.26, h: 361, works: 17324, kind: "contested",
    status: "Сильный профильный журнал, но «родовой» скандал",
    flags: "Основан Г. Айзенком. В 2019 г. King's College London признал 26 его работ «unsafe»; журнал отказался их ретрагировать и выпустил лишь выражения беспокойства (2020). В 2020 г. ретрагирована расистская статья 2012 г."
  },
  jgp: {
    name: "The Journal of General Psychology", metric2y: 2.4, h: 116, works: 4801, kind: "mainstream",
    status: "Рецензируемый, основан в 1927 г.",
    flags: "Крупных скандалов не найдено."
  },
  jpsychol: {
    name: "The Journal of Psychology", metric2y: 4.06, h: 179, works: 6407, kind: "mainstream",
    status: "Рецензируемый, старый журнал",
    flags: "Крупных скандалов не найдено."
  },
  psychreports: {
    name: "Psychological Reports", metric2y: 3.08, h: 189, works: 26322, kind: "mainstream",
    status: "Рецензируемый, SAGE",
    flags: "Крупных скандалов не найдено."
  },
  jpa: {
    name: "Journal of Psychology in Africa", metric2y: 2.05, h: 58, works: 2038, kind: "mainstream",
    status: "Региональный рецензируемый журнал",
    flags: "Крупных скандалов не найдено."
  },
  bjsm: {
    name: "British Journal of Sports Medicine", metric2y: 5.11, h: 358, works: 13951, kind: "mainstream",
    status: "Топ-1 в спортивной медицине (BMJ)",
    flags: "Опубликовано двухстраничное письмо о знаках зодиака (2000) без репликаций. Сам журнал — высокоавторитетный; скандал — не журнала, а конкретной статьи."
  },
  jse: {
    name: "Journal of Scientific Exploration", metric2y: 0.52, h: 20, works: 1190, kind: "fringe",
    status: "Маргинальный: парапсихология, уфология, астрология",
    flags: "Не «хищный»: рецензируется, издаётся Society for Scientific Exploration. Но 2yr citedness 0.52 и h=20 — на порядок ниже мейнстрима; здесь вышли 3 из 4 «за»-работ обзора."
  },
  ijar: {
    name: "International Journal of Applied Research", metric2y: 0.31, h: 46, works: 9952, kind: "predatory",
    status: "Слабая редакционная репутация (AkiNik Publications)",
    flags: "Журнал удалён из списка UGC; на Reviewer Credits — 0 зарегистрированных рецензий; 2yr citedness 0.31. Здесь вышла единственная «про-ведическая» проверка."
  },
  kyklos: {
    name: "Kyklos", metric2y: 2.8, h: 129, works: 3231, kind: "mainstream",
    status: "Респектабельный экономический журнал (Wiley)",
    flags: "Крупных скандалов не найдено."
  },
  jcs: {
    name: "Journal of Consciousness Studies", metric2y: 1.48, h: 80, works: 1083, kind: "mainstream",
    status: "Нишевый рецензируемый журнал",
    flags: "Крупных скандалов не найдено."
  },
  jpa_assess: {
    name: "Journal of Personality Assessment", metric2y: 3.33, h: 208, works: 5266, kind: "mainstream",
    status: "Респектабельный журнал (Taylor & Francis)",
    flags: "Крупных скандалов не найдено."
  },
  apfm: {
    name: "Asia-Pacific Financial Markets", metric2y: 4.45, h: 47, works: 858, kind: "mainstream",
    status: "Рецензируемый финансовый журнал (Springer)",
    flags: "Крупных скандалов не найдено."
  }
};

/* Типы выводов:
   contra    — эффекта не найдено / опровержение
   pro       — заявлен положительный эффект
   mechanism — объяснение веры или поведения, не физическая валидность */
