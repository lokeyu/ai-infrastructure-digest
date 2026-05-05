/**
 * AI Infrastructure Digest — плавный скролл, подписка, фильтр чипами,
 * липкая шапка, подсветка пункта меню при прокрутке, мобильное меню.
 */

(function () {
  "use strict";

  var HEADER_SCROLL_CLASS = "site-header--scrolled";
  var HEADER_OFFSET = 76;

  function scrollToHash(hash) {
    if (!hash || hash === "#") return;
    var target = document.querySelector(hash);
    if (!target) return;
    var top = target.getBoundingClientRect().top + window.scrollY - HEADER_OFFSET;
    window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
  }

  /** Плавный переход по якорям */
  document.querySelectorAll('a[href^="#"]').forEach(function (link) {
    link.addEventListener("click", function (ev) {
      var href = link.getAttribute("href");
      if (href && href.length > 1 && document.querySelector(href)) {
        ev.preventDefault();
        scrollToHash(href);
        closeMobileNav();
      }
    });
  });

  document.querySelectorAll(".js-scroll-to-materials, .js-scroll-subscribe").forEach(function (btn) {
    btn.addEventListener("click", function (ev) {
      var href = btn.getAttribute("href");
      if (href && href.startsWith("#")) {
        ev.preventDefault();
        scrollToHash(href);
      }
    });
  });

  /** Липкая шапка: фон при прокрутке */
  var siteHeader = document.getElementById("site-header");
  if (siteHeader) {
    function updateHeader() {
      siteHeader.classList.toggle(HEADER_SCROLL_CLASS, window.scrollY > 20);
    }
    updateHeader();
    window.addEventListener("scroll", updateHeader, { passive: true });
  }

  /** Подсветка пункта навигации по секции */
  var navSections = ["values", "materials", "audience", "subscribe"];
  var navLinks = document.querySelectorAll(".nav-link[data-nav-anchor]");

  function updateNavFromScroll() {
    if (!navLinks.length) return;
    var pos = window.scrollY + HEADER_OFFSET + 32;
    var currentId = "";

    for (var i = 0; i < navSections.length; i++) {
      var sec = document.getElementById(navSections[i]);
      if (sec && sec.offsetTop <= pos) {
        currentId = navSections[i];
      }
    }

    navLinks.forEach(function (link) {
      var href = link.getAttribute("href") || "";
      var match = href === "#" + currentId;
      link.classList.toggle("is-active", match);
    });
  }

  window.addEventListener("scroll", updateNavFromScroll, { passive: true });
  window.addEventListener("load", updateNavFromScroll);

  /** Форма подписки */
  var digestForm = document.getElementById("digest-form");
  var successMsg = document.getElementById("subscribe-success");

  if (digestForm && successMsg) {
    digestForm.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var emailInput = digestForm.querySelector("#digest-email");
      if (!emailInput) return;

      if (!emailInput.checkValidity()) {
        emailInput.reportValidity();
        return;
      }

      successMsg.hidden = false;
      digestForm.reset();
      successMsg.focus({ preventScroll: true });
      successMsg.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  }

  /** Фильтр материалов чипами */
  var filterChips = document.querySelectorAll(".filter-chip");

  function applyMaterialFilter(value) {
    document.querySelectorAll(".js-material-card").forEach(function (card) {
      var cat = card.getAttribute("data-category") || "";
      var show = value === "all" || cat === value;
      card.classList.toggle("is-filtered-out", !show);
    });
  }

  /** Показать все карточки — нужно навигатору рекомендаций после фильтрации */
  function resetMaterialFilterToAll() {
    filterChips.forEach(function (c) {
      var isAll = c.getAttribute("data-filter") === "all";
      c.classList.toggle("is-active", isAll);
      c.setAttribute("aria-pressed", isAll ? "true" : "false");
    });
    applyMaterialFilter("all");
  }

  filterChips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      var value = chip.getAttribute("data-filter") || "all";

      filterChips.forEach(function (c) {
        var active = c === chip;
        c.classList.toggle("is-active", active);
        c.setAttribute("aria-pressed", active ? "true" : "false");
      });

      applyMaterialFilter(value);
    });
  });

  /** Мобильное меню */
  var navToggle = document.querySelector(".nav-toggle");
  var mobileNav = document.getElementById("mobile-nav");

  function closeMobileNav() {
    if (!mobileNav || !navToggle) return;
    mobileNav.hidden = true;
    navToggle.setAttribute("aria-expanded", "false");
  }

  if (navToggle && mobileNav) {
    navToggle.addEventListener("click", function () {
      var expanded = navToggle.getAttribute("aria-expanded") === "true";
      mobileNav.hidden = expanded;
      navToggle.setAttribute("aria-expanded", expanded ? "false" : "true");
    });

    mobileNav.querySelectorAll('a[href^="#"]').forEach(function (link) {
      link.addEventListener("click", closeMobileNav);
    });
  }

  /**
   * AI Digest Navigator — короткая анкета, простые правила профиля,
   * подбор slug’ов материалов и сохранение последнего результата в localStorage.
   */
  var NAV_STORAGE_KEY = "aiDigestNavigatorLastResult";
  var NAV_HIGHLIGHT_MS = 4500;
  var NAV_STEP_QUESTIONS = ["role", "focus", "level", "time", "problem"];

  var NAV_PROFILE = {
    finops: {
      title: "FinOps Optimizer",
      description:
        "Вы усиливаете контур «затраты → гипотезы → тикеты»: прозрачность биллинга, поиск потерь и опоры для переговоров с владельцами сервисов.",
      takeaway:
        "Зафиксируйте один источник правды по allocation и еженедельный слот на три рекомендации из отчётов — без этого AI остаётся дашбордом, а не экономией.",
    },
    automation: {
      title: "Automation Builder",
      description:
        "Ваш фокус — меньше ручного формата и быстрее цикл от сигнала до действия: отчёты, инциденты и управляемые DevOps-паттерны с AI.",
      takeaway:
        "Выберите один повторяющийся артефакт (status, постмортем, черновик RCA) и опишите для него шаблон + границы автоматизации — так пилот измерим.",
    },
    strategist: {
      title: "AI Infrastructure Strategist",
      description:
        "Вы связываете технику, людей и бизнес: ясные решения по инфраструктуре, промпты для PM и понятная подача AI-инициатив.",
      takeaway:
        "Сформулируйте «одну страницу» для руководства: цель пилота, данные, риски и критерий успеха — это быстрее любого длинного roadmap.",
    },
  };

  /** Приоритет slug’ов для каждого профиля (первые релевантнее теме). */
  var NAV_PROFILE_SLUGS = {
    finops: ["ai-cloud-waste", "ai-assisted-finops", "ai-capacity-planning"],
    automation: ["ai-weekly-status-report", "ai-incident-analysis", "ai-agents-devops"],
    strategist: ["ai-infra-decisions", "prompt-engineering-pm", "ai-it-infra-teams"],
  };

  var NAV_TIME_HINT = {
    "10m": "Формат короткой сессии (~10 минут): один материал и три тезиса в заметках.",
    "30m": "Спокойный темп (~30 минут): чтение и одна пометка «что попробовать на неделе».",
    "60m": "Блок глубокой работы (~1 час): чтение, мини-применение и короткий разбор выводов.",
  };

  var navigatorForm = document.getElementById("navigator-form");
  var navigatorSubmit = document.getElementById("navigator-submit");
  var navigatorHint = document.getElementById("navigator-hint");
  var navigatorResult = document.getElementById("navigator-result");
  var navigatorLastWrap = document.getElementById("navigator-last-route");
  var navigatorLastTitleEl = document.getElementById("navigator-last-route-title");

  /** Ответы пользователя: ключ — имя вопроса. */
  var navigatorAnswers = {};

  function navEscapeSelector(value) {
    if (typeof CSS !== "undefined" && CSS.escape) {
      return CSS.escape(value);
    }
    return String(value).replace(/\\/g, "\\\\").replace(/"/g, '\\"');
  }

  /** Читаем заголовок, уровень и ссылку прямо с карточек на странице — без дублирования базы материалов. */
  function navGetMaterialInfo(slug) {
    var card = document.querySelector('[data-material-slug="' + navEscapeSelector(slug) + '"]');
    var linkEl = card ? card.querySelector('a[href*="/material/"]') : null;
    var titleEl = card ? card.querySelector(".material-title, .material-featured-title") : null;
    var catEl = card ? card.querySelector(".material-cat") : null;
    var level = card ? (card.getAttribute("data-material-level") || "").toLowerCase() : "";

    return {
      slug: slug,
      title: titleEl ? titleEl.textContent.trim() : slug,
      category: catEl ? catEl.textContent.trim() : "",
      level: level === "intermediate" ? "intermediate" : "beginner",
      url: linkEl ? linkEl.getAttribute("href") : "#materials",
    };
  }

  function navLevelRank(slug) {
    var info = navGetMaterialInfo(slug);
    return info.level === "intermediate" ? 1 : 0;
  }

  /** Начисляем «очки» профилям по ответам — простые правила без машины состояний. */
  function navComputeProfileKey(answers) {
    var F = 0;
    var A = 0;
    var S = 0;

    switch (answers.role) {
      case "finops":
        F += 4;
        break;
      case "pm":
        S += 3;
        A += 1;
        break;
      case "infra":
        S += 3;
        break;
      case "devops":
        A += 3;
        S += 1;
        break;
      case "lead":
        S += 2;
        A += 1;
        break;
      default:
        break;
    }

    switch (answers.focus) {
      case "cost":
        F += 3;
        break;
      case "reporting":
        A += 3;
        break;
      case "incidents":
        A += 2;
        break;
      case "ai_tools":
        S += 3;
        break;
      case "business":
        S += 3;
        break;
      default:
        break;
    }

    switch (answers.problem) {
      case "manual":
        A += 3;
        break;
      case "cloud_budget":
        F += 3;
        break;
      case "explain_ai":
        S += 3;
        break;
      case "no_plan":
        S += 2;
        break;
      case "tools":
        A += 2;
        break;
      default:
        break;
    }

    if (F >= A && F >= S) return "finops";
    if (A >= F && A >= S) return "automation";
    return "strategist";
  }

  /** Упорядочиваем slug’и с учётом уровня пользователя. */
  function navPickSlugs(profileKey, answers) {
    var base = NAV_PROFILE_SLUGS[profileKey].slice();
    var userLevel = answers.level || "beginner";

    if (userLevel === "beginner") {
      base.sort(function (a, b) {
        return navLevelRank(a) - navLevelRank(b);
      });
    } else {
      var firstIntIdx = base.findIndex(function (s) {
        return navGetMaterialInfo(s).level === "intermediate";
      });
      if (firstIntIdx > 0) {
        var moved = base.splice(firstIntIdx, 1)[0];
        base.unshift(moved);
      }
    }

    return base.slice(0, 3);
  }

  function navWeekOneSlug(slugs) {
    var beginnerSlug = "";
    for (var i = 0; i < slugs.length; i++) {
      if (navGetMaterialInfo(slugs[i]).level === "beginner") {
        beginnerSlug = slugs[i];
        break;
      }
    }
    return beginnerSlug || slugs[0];
  }

  function navSyncStepIndicators() {
    var stepEls = document.querySelectorAll(".navigator-step");
    if (!stepEls.length) return;

    var firstIncomplete = -1;
    for (var i = 0; i < NAV_STEP_QUESTIONS.length; i++) {
      if (!navigatorAnswers[NAV_STEP_QUESTIONS[i]]) {
        firstIncomplete = i;
        break;
      }
    }
    if (firstIncomplete === -1) {
      firstIncomplete = NAV_STEP_QUESTIONS.length;
    }

    stepEls.forEach(function (el, i) {
      var q = NAV_STEP_QUESTIONS[i];
      var done = q ? !!navigatorAnswers[q] : false;
      el.classList.toggle("is-complete", done);
      el.classList.toggle("is-current", !done && i === firstIncomplete);
    });
  }

  function navUpdateSubmitState() {
    var complete =
      navigatorAnswers.role &&
      navigatorAnswers.focus &&
      navigatorAnswers.level &&
      navigatorAnswers.time &&
      navigatorAnswers.problem;

    if (navigatorSubmit) {
      navigatorSubmit.disabled = !complete;
    }
    if (navigatorHint) {
      navigatorHint.textContent = complete
        ? "Готово — можно собрать персональный маршрут."
        : "Выберите ответы во всех блоках — кнопка станет активной.";
    }
    navSyncStepIndicators();
  }

  function navWireQuestionGroups() {
    document.querySelectorAll(".navigator-options[data-question]").forEach(function (group) {
      var q = group.getAttribute("data-question") || "";
      var pills = group.querySelectorAll(".navigator-pill");

      pills.forEach(function (pill) {
        pill.setAttribute("aria-pressed", "false");
        pill.addEventListener("click", function () {
          var val = pill.getAttribute("data-value") || "";
          pills.forEach(function (p) {
            var on = p === pill;
            p.classList.toggle("is-selected", on);
            p.setAttribute("aria-pressed", on ? "true" : "false");
          });
          navigatorAnswers[q] = val;
          navUpdateSubmitState();
        });
      });
    });
  }

  function navScrollToResult() {
    if (!navigatorResult) return;
    navigatorResult.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function navRenderResult(profileKey, slugs, answers) {
    var meta = NAV_PROFILE[profileKey];
    var week1Slug = navWeekOneSlug(slugs);
    var week1 = navGetMaterialInfo(week1Slug);

    var titleEl = document.getElementById("navigator-result-title");
    var descEl = document.getElementById("navigator-result-desc");
    var profileChip = document.getElementById("navigator-result-profile-chip");
    var levelChip = document.getElementById("navigator-result-level-chip");
    var listEl = document.getElementById("navigator-material-list");
    var weekEl = document.getElementById("navigator-week-list");
    var takeawayEl = document.getElementById("navigator-takeaway");
    var openFirst = document.getElementById("navigator-open-first");

    if (titleEl) titleEl.textContent = meta.title;
    if (descEl) descEl.textContent = meta.description;
    if (profileChip) profileChip.textContent = "Профиль маршрута";
    if (levelChip) {
      levelChip.textContent = answers.level === "intermediate" ? "Intermediate track" : "Beginner track";
    }

    if (listEl) {
      listEl.innerHTML = "";
      slugs.forEach(function (slug, idx) {
        var info = navGetMaterialInfo(slug);
        var li = document.createElement("li");
        li.className = "navigator-material-item";
        li.innerHTML =
          '<span class="navigator-material-idx">' +
          String(idx + 1) +
          '</span>' +
          '<div class="navigator-material-body">' +
          '<p class="navigator-material-title"></p>' +
          '<p class="navigator-material-meta"></p>' +
          "</div>" +
          '<a class="navigator-material-link" href="#">Открыть</a>';

        li.querySelector(".navigator-material-title").textContent = info.title;
        li.querySelector(".navigator-material-meta").textContent =
          info.category + " · " + (info.level === "intermediate" ? "Intermediate" : "Beginner");
        var link = li.querySelector(".navigator-material-link");
        link.setAttribute("href", info.url);
        link.textContent = "Открыть";
        listEl.appendChild(li);
      });
    }

    var timeKey = answers.time || "30m";
    var timeLine = NAV_TIME_HINT[timeKey] || NAV_TIME_HINT["30m"];

    if (weekEl) {
      weekEl.innerHTML = "";
      var w1 = document.createElement("li");
      w1.textContent =
        "Неделя 1 — прочитайте материал «" +
        week1.title +
        "». " +
        timeLine;
      var w2 = document.createElement("li");
      w2.textContent =
        "Неделя 2 — примените одну идею из прочитанного к реальному отчёту, инциденту или тикету (маленький шаг, но настоящий артефакт).";
      var w3 = document.createElement("li");
      w3.textContent =
        "Неделя 3 — подготовьте для команды или руководства короткое резюме (5–7 тезисов) и один следующий шаг на следующую неделю.";
      weekEl.appendChild(w1);
      weekEl.appendChild(w2);
      weekEl.appendChild(w3);
    }

    if (takeawayEl) takeawayEl.textContent = meta.takeaway;

    var firstInfo = navGetMaterialInfo(slugs[0]);
    if (openFirst) {
      openFirst.setAttribute("href", firstInfo.url);
    }

    navigatorResult.dataset.profileKey = profileKey;
    navigatorResult.dataset.slugs = slugs.join(",");
  }

  function navPersist(profileKey, slugs, answers) {
    try {
      localStorage.setItem(
        NAV_STORAGE_KEY,
        JSON.stringify({
          profileKey: profileKey,
          slugs: slugs,
          answers: answers,
          savedAt: Date.now(),
        })
      );
    } catch (_e) {
      /* игнорируем переполнение или режим приватного окна */
    }
  }

  function navLoadStored() {
    try {
      var raw = localStorage.getItem(NAV_STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (_e) {
      return null;
    }
  }

  function navRefreshLastRouteBanner() {
    var data = navLoadStored();
    if (!navigatorLastWrap || !navigatorLastTitleEl) return;

    if (!data || !data.profileKey || !NAV_PROFILE[data.profileKey]) {
      navigatorLastWrap.hidden = true;
      return;
    }

    navigatorLastTitleEl.textContent = NAV_PROFILE[data.profileKey].title + " · персональный план";
    navigatorLastWrap.hidden = false;
  }

  function navHighlightMaterials(slugs) {
    slugs.forEach(function (slug) {
      var card = document.querySelector('[data-material-slug="' + navEscapeSelector(slug) + '"]');
      if (!card || !card.classList.contains("js-material-card")) return;
      card.classList.add("navigator-material-highlight");
      window.setTimeout(function () {
        card.classList.remove("navigator-material-highlight");
      }, NAV_HIGHLIGHT_MS);
    });
  }

  function navBuildPlanText(profileKey, slugs, answers) {
    var meta = NAV_PROFILE[profileKey];
    var lines = [];
    lines.push("AI Digest Navigator — персональный маршрут");
    lines.push("");
    lines.push("Профиль: " + meta.title);
    lines.push(meta.description);
    lines.push("");
    lines.push("Рекомендованные материалы:");
    slugs.forEach(function (slug, i) {
      var info = navGetMaterialInfo(slug);
      lines.push(String(i + 1) + ". " + info.title + " — " + info.url);
    });
    lines.push("");
    lines.push("План на 3 недели:");
    var week1Slug = navWeekOneSlug(slugs);
    var week1 = navGetMaterialInfo(week1Slug);
    var timeKey = answers.time || "30m";
    lines.push(
      "Неделя 1: прочитать «" +
        week1.title +
        "». " +
        (NAV_TIME_HINT[timeKey] || "")
    );
    lines.push("Неделя 2: применить одну идею к реальной задаче команды.");
    lines.push("Неделя 3: краткое резюме для команды или руководства.");
    lines.push("");
    lines.push("Практический вывод для IT-менеджера:");
    lines.push(meta.takeaway);
    return lines.join("\n");
  }

  function navShowStoredPlan() {
    var data = navLoadStored();
    if (!data || !data.profileKey || !navigatorResult) return;

    var slugs = data.slugs && data.slugs.length ? data.slugs : NAV_PROFILE_SLUGS[data.profileKey];
    navRenderResult(data.profileKey, slugs, data.answers || {});
    navigatorResult.hidden = false;
    navScrollToResult();
  }

  if (navigatorForm && navigatorResult) {
    navWireQuestionGroups();
    navUpdateSubmitState();
    navRefreshLastRouteBanner();

    navigatorForm.addEventListener("submit", function (ev) {
      ev.preventDefault();
      navUpdateSubmitState();
      if (navigatorSubmit && navigatorSubmit.disabled) return;

      var profileKey = navComputeProfileKey(navigatorAnswers);
      var slugs = navPickSlugs(profileKey, navigatorAnswers);

      navRenderResult(profileKey, slugs, navigatorAnswers);
      navigatorResult.hidden = false;
      navPersist(profileKey, slugs, navigatorAnswers);
      navRefreshLastRouteBanner();

      window.requestAnimationFrame(function () {
        navScrollToResult();
      });
    });

    var showMaterialsBtn = document.getElementById("navigator-show-materials");
    if (showMaterialsBtn) {
      showMaterialsBtn.addEventListener("click", function () {
        var raw = navigatorResult.dataset.slugs || "";
        var slugs = raw.split(",").filter(Boolean);
        resetMaterialFilterToAll();
        scrollToHash("#materials");
        window.setTimeout(function () {
          navHighlightMaterials(slugs);
        }, 420);
      });
    }

    var copyBtn = document.getElementById("navigator-copy-plan");
    var copyToast = document.getElementById("navigator-copy-toast");
    if (copyBtn) {
      copyBtn.addEventListener("click", function () {
        var stored = navLoadStored();
        var answersForCopy =
          navigatorAnswers && navigatorAnswers.role ? navigatorAnswers : stored && stored.answers ? stored.answers : {};

        var pk = navigatorResult.dataset.profileKey || (stored && stored.profileKey) || "strategist";
        var raw = navigatorResult.dataset.slugs || "";
        var slugs = raw.split(",").filter(Boolean);
        if (!slugs.length && stored && stored.slugs) {
          slugs = stored.slugs;
        }

        var text = navBuildPlanText(pk, slugs, answersForCopy);

        function fallbackCopy(str) {
          var ta = document.createElement("textarea");
          ta.value = str;
          ta.setAttribute("readonly", "");
          ta.style.position = "fixed";
          ta.style.left = "-9999px";
          document.body.appendChild(ta);
          ta.select();
          try {
            document.execCommand("copy");
          } catch (_err) {
            /* без действия */
          }
          document.body.removeChild(ta);
        }

        function showToast() {
          if (!copyToast) return;
          copyToast.hidden = false;
          window.setTimeout(function () {
            copyToast.hidden = true;
          }, 2200);
        }

        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard
            .writeText(text)
            .then(showToast)
            .catch(function () {
              fallbackCopy(text);
              showToast();
            });
        } else {
          fallbackCopy(text);
          showToast();
        }
      });
    }

    var resetBtn = document.getElementById("navigator-reset");
    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        navigatorAnswers = {};
        document.querySelectorAll(".navigator-pill.is-selected").forEach(function (p) {
          p.classList.remove("is-selected");
          p.setAttribute("aria-pressed", "false");
        });
        navigatorResult.hidden = true;
        delete navigatorResult.dataset.profileKey;
        delete navigatorResult.dataset.slugs;
        navUpdateSubmitState();
      });
    }

    document.querySelectorAll(".js-navigator-show-last").forEach(function (btn) {
      btn.addEventListener("click", function () {
        navShowStoredPlan();
      });
    });
  }
})();
