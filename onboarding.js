/*! OpenFlash onboarding popup | https://github.com/bobaka10/openflash
 *  Copyright (c) 2026 @bobaka10
 *  SPDX-License-Identifier: MIT. See the LICENSE file. */
/* Asks a first-time visitor how experienced they are, then shows a tutorial of
   matching depth (short for advanced users, longer for beginners). Skippable,
   shown only once automatically, remembered in localStorage, and can be
   reopened at any time from the header. Bilingual: follows window.OFLang. */
(function () {
  "use strict";
  var KEY_LEVEL = "openflash-skill-level";
  var KEY_SEEN = "openflash-onboarding-seen";
  var KEY_LANG_CHOSEN = "openflash-lang-chosen";

  function read(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function write(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function lang() { return (window.OFLang && window.OFLang.get()) || "en"; }

  var TXT = {
    en: {
      title: "How experienced are you?",
      subtitle: "Pick the one that fits, and this page will explain things at the right depth. You can change this later.",
      skip: "Skip this",
      back: "Back",
      done: "Got it, let's go",
      levels: [
        { id: "beginner", title: "Beginner", desc: "I have never flashed a phone before." },
        { id: "intermediate", title: "Intermediate", desc: "I have installed a ROM before, just not through this site." },
        { id: "advanced", title: "Advanced", desc: "I know fastboot and adb well — just show me the options." }
      ],
      tutorials: {
        beginner: { title: "Before you start", body: [
          "A <b>ROM</b> is a replacement for your phone's operating system. Installing one swaps your current Android for a new one.",
          "Your phone's <b>bootloader</b> has to be unlocked first — that's a one-time step, done on the <a href=\"unlock.html\">Unlock page</a>.",
          "Installing a ROM <b>erases everything</b> on the phone, so back up your photos and files first.",
          "Below, the installer checks each file and your phone before it writes anything, so most mistakes are caught before they can do harm.",
          "If any word on this page is unfamiliar, the <a href=\"learn.html\">Learn page</a> explains ROM, bootloader and recovery in plain words, with no assumptions."
        ]},
        intermediate: { title: "Quick orientation", body: [
          "Pick your phone and ROM below; the install flow then lists the exact files and fastboot steps for that build.",
          "The bootloader needs to already be unlocked — use the <a href=\"unlock.html\">Unlock page</a> first if you haven't.",
          "Each file is checked (type, size, internal signature, optional SHA-256) before anything is flashed.",
          "Sideloading the ROM happens straight from the browser over WebUSB — you do not need adb or fastboot installed."
        ]},
        advanced: { title: "The short version", body: [
          "Device and ROM catalog is below; each entry shows its own partition flash plan (dtbo/boot/vendor_boot or recovery, depending on device).",
          "Bootloader unlock: the <a href=\"unlock.html\">Unlock page</a> runs <code>fastboot flashing unlock</code> for you, or do it yourself.",
          "Sideload is a from-scratch ADB-over-WebUSB client built into the page — no local adb installation involved."
        ]}
      }
    },
    bg: {
      title: "Доколко си опитен?",
      subtitle: "Избери това, което ти пасва, и страницата ще обяснява нещата с подходящата дълбочина. Можеш да го смениш по-късно.",
      skip: "Пропусни това",
      back: "Назад",
      done: "Разбрах, да действаме",
      levels: [
        { id: "beginner", title: "Начинаещ", desc: "Никога не съм флашвал телефон преди." },
        { id: "intermediate", title: "Среден", desc: "Инсталирал съм ROM преди, но не през този сайт." },
        { id: "advanced", title: "Напреднал", desc: "Познавам fastboot и adb добре — просто ми покажи опциите." }
      ],
      tutorials: {
        beginner: { title: "Преди да започнеш", body: [
          "<b>ROM</b> е заместител на операционната система на телефона ти. Инсталирането на такъв сменя текущия ти Android с нов.",
          "<b>Bootloader-ът</b> на телефона трябва първо да е отключен — това е еднократна стъпка, на <a href=\"unlock.html\">страницата за отключване</a>.",
          "Инсталирането на ROM <b>изтрива всичко</b> на телефона, затова направи резервно копие на снимките и файловете си първо.",
          "По-долу инсталаторът проверява всеки файл и телефона ти, преди да запише каквото и да е, така че повечето грешки се хващат преди да навредят.",
          "Ако някоя дума на тази страница ти е непозната, <a href=\"learn.html\">страницата „Научи повече“</a> обяснява ROM, bootloader и recovery с прости думи, без да приема, че вече знаеш нещо."
        ]},
        intermediate: { title: "Бърза ориентация", body: [
          "Избери телефона и ROM-а си по-долу; инсталационният процес после показва точните файлове и fastboot стъпки за този build.",
          "Bootloader-ът трябва вече да е отключен — ползвай <a href=\"unlock.html\">страницата за отключване</a> първо, ако не си го направил.",
          "Всеки файл се проверява (тип, размер, вътрешен подпис, по избор SHA-256), преди каквото и да е да бъде флашнато.",
          "Sideload на ROM-а става директно от браузъра през WebUSB — не ти трябват инсталирани adb или fastboot."
        ]},
        advanced: { title: "Накратко", body: [
          "Каталогът с устройства и ROM-ове е по-долу; всеки запис показва собствения си план за флашване на дялове (dtbo/boot/vendor_boot или recovery, според устройството).",
          "Отключване на bootloader-а: <a href=\"unlock.html\">страницата за отключване</a> пуска <code>fastboot flashing unlock</code> вместо теб, или го направи сам.",
          "Sideload е собствен ADB-over-WebUSB клиент, вграден в страницата — без локална инсталация на adb."
        ]}
      }
    }
  };

  var overlay, built = false;

  function build() {
    overlay = document.createElement("div");
    overlay.className = "ofov";
    overlay.hidden = true;
    overlay.innerHTML =
      '<div class="ofmodal" role="dialog" aria-modal="true" aria-labelledby="of-title">' +
      '<button class="ofclose" type="button" aria-label="Close">✕</button>' +
      '<div id="of-langpick"></div>' +
      '<div id="of-chooser"></div>' +
      '<div id="of-tutorial" class="oftutorial"></div>' +
      '</div>';
    document.body.appendChild(overlay);
    overlay.querySelector(".ofclose").addEventListener("click", close);
    overlay.addEventListener("click", function (e) { if (e.target === overlay) close(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !overlay.hidden) close(); });
    built = true;
  }

  function renderLangPick() {
    var chooser = overlay.querySelector("#of-chooser");
    var tutorial = overlay.querySelector("#of-tutorial");
    var langpick = overlay.querySelector("#of-langpick");
    chooser.style.display = "none"; chooser.innerHTML = "";
    tutorial.classList.remove("on"); tutorial.innerHTML = "";
    langpick.style.display = "block";
    langpick.innerHTML =
      '<h2 id="of-title">🌐 Choose your language / Избери език</h2>' +
      '<p>This site works in English and Bulgarian, switchable any time from the header menu.<br>' +
      'Сайтът работи на английски и на български, сменяеми по всяко време от менюто горе.</p>' +
      '<div class="oflevels"></div>';
    var wrap = langpick.querySelector(".oflevels");
    [{ id: "en", label: "English" }, { id: "bg", label: "Български" }].forEach(function (l) {
      var b = document.createElement("button");
      b.className = "oflevel"; b.type = "button";
      b.innerHTML = "<b>" + l.label + "</b>";
      b.addEventListener("click", function () {
        if (window.OFLang) window.OFLang.set(l.id);
        write(KEY_LANG_CHOSEN, "1");
        var lvl = read(KEY_LEVEL);
        if (lvl) renderTutorial(lvl); else renderChooser();
      });
      wrap.appendChild(b);
    });
  }

  function renderChooser() {
    var t = TXT[lang()];
    var chooser = overlay.querySelector("#of-chooser");
    var tutorial = overlay.querySelector("#of-tutorial");
    var langpick = overlay.querySelector("#of-langpick");
    tutorial.classList.remove("on");
    tutorial.innerHTML = "";               // avoid a duplicate #of-title while hidden
    langpick.style.display = "none"; langpick.innerHTML = "";
    chooser.style.display = "block";
    chooser.innerHTML =
      '<h2 id="of-title">' + t.title + '</h2><p>' + t.subtitle + '</p>' +
      '<div class="oflevels"></div>' +
      '<button class="ofskip" type="button">' + t.skip + '</button>';
    var wrap = chooser.querySelector(".oflevels");
    t.levels.forEach(function (l) {
      var b = document.createElement("button");
      b.className = "oflevel"; b.type = "button";
      b.innerHTML = "<b>" + l.title + "</b><small>" + l.desc + "</small>";
      b.addEventListener("click", function () {
        write(KEY_LEVEL, l.id); write(KEY_SEEN, "1");
        renderTutorial(l.id);
      });
      wrap.appendChild(b);
    });
    chooser.querySelector(".ofskip").addEventListener("click", function () { write(KEY_SEEN, "1"); close(); });
  }

  function renderTutorial(id) {
    var t = TXT[lang()], tt = t.tutorials[id] || t.tutorials.beginner;
    var chooser = overlay.querySelector("#of-chooser");
    chooser.style.display = "none";
    chooser.innerHTML = "";                // avoid a duplicate #of-title while hidden
    var langpick = overlay.querySelector("#of-langpick");
    langpick.style.display = "none"; langpick.innerHTML = "";
    var el = overlay.querySelector("#of-tutorial");
    el.classList.add("on");
    var items = tt.body.map(function (s) { return "<li>" + s + "</li>"; }).join("");
    el.innerHTML =
      '<h2 id="of-title">' + tt.title + '</h2><ol>' + items + '</ol>' +
      '<button class="ofback" type="button">' + t.back + '</button>' +
      '<button class="btn" type="button" id="of-done">' + t.done + '</button>';
    el.querySelector(".ofback").addEventListener("click", renderChooser);
    el.querySelector("#of-done").addEventListener("click", close);
  }

  function open() {
    if (!built) build();
    overlay.hidden = false;
    if (!read(KEY_LANG_CHOSEN)) { renderLangPick(); return; }
    var lvl = read(KEY_LEVEL);
    if (lvl) renderTutorial(lvl); else renderChooser();
  }
  function close() { if (overlay) overlay.hidden = true; }

  document.addEventListener("DOMContentLoaded", function () {
    if (!read(KEY_SEEN) || !read(KEY_LANG_CHOSEN)) open();
    var reopen = document.getElementById("level-toggle");
    if (reopen) reopen.addEventListener("click", open);
  });

  document.addEventListener("openflash-lang", function () {
    if (!overlay || overlay.hidden) return;
    var langpick = overlay.querySelector("#of-langpick");
    if (langpick && langpick.innerHTML) return; // mid language pick, nothing to re-render
    var lvl = read(KEY_LEVEL);
    if (overlay.querySelector("#of-tutorial").classList.contains("on") && lvl) renderTutorial(lvl);
    else renderChooser();
  });

  window.OFLevel = { get: function () { return read(KEY_LEVEL); }, open: open };
})();
