// The screens apart from practice (practice.js) and the exam (examscreen.js).
"use strict";

const Screens = (() => {
    const CLASS_COLORS = { N: "n", NE: "e", NEA: "a", E: "e", EA: "a", A: "a" };

    function tile(href, title, detail, share, cls) {
        return el("a", { class: "tile " + (cls || ""), href },
            el("span", { class: "ttitle" }, title),
            detail ? el("span", { class: "tdetail" }, detail) : null,
            share !== undefined ? progressBar(share) : null);
    }

    function courseIds(c) {
        return c.chapters.flatMap(ch => ch.sections.flatMap(s => s.ids));
    }

    function home(view) {
        App.setTitle("ut50Ohm");
        const c = Practice.course(Store.course);
        if (!c) return chooseCourse(view);

        const ids = courseIds(c);
        const learnt = ids.filter(id => Store.level(id) >= Store.MASTERED).length;
        view.append(
            el("a", { class: "course " + CLASS_COLORS[c.id], href: "#course" },
                el("span", { class: "ttitle" }, c.title),
                el("span", { class: "tdetail" }, `${learnt} von ${ids.length} Fragen gelernt · Lernweg wechseln`),
                progressBar(Store.progress(ids))),
            el("div", { class: "grid" },
                tile(`#chapters/${c.id}`, "Lernen", "Kapitel für Kapitel"),
                tile(`#practice/mix/${c.id}`, "Gemischt üben", "20 Fragen, die du am wenigsten kannst"),
                tile("#exam", "Prüfungs­simulation", "25 Fragen je Prüfungsteil"),
                tile("#aids", "Hilfsmittel", "Hilfsmittel-PDF, Formelsammlung, Frequenzen"),
                tile("#search", "Suche", "Nach Nummer oder Text"),
                tile("#practice/bookmarks", "Merkliste", questionCount(Store.bookmarks.length))),
            el("a", { class: "tile online", href: "https://50ohm.de/" },
                el("span", { class: "ttitle" }, "Lehrgang auf 50ohm.de"),
                el("span", { class: "tdetail" }, App.offlineCourse
                    ? "Die Lektionen zum Lernen (offline)" : "Die Lektionen zum Lernen (online)")),
            el("a", { class: "footer-link", href: "#about" }, "Über ut50Ohm · Lizenzen · Lernstand"));
    }

    function chooseCourse(view) {
        App.setTitle("Lernweg wählen");
        view.append(el("p", { class: "hint" },
            "Welche Prüfung möchtest du ablegen? Den Lernweg kannst du jederzeit wechseln."));
        for (const c of window.CATALOG.courses) {
            view.append(el("button", {
                class: "tile " + CLASS_COLORS[c.id],
                onclick() {
                    Store.course = c.id;
                    if (location.hash) history.back(); else App.refresh();
                },
            }, el("span", { class: "ttitle" }, c.title),
               el("span", { class: "tdetail" }, questionCount(courseIds(c).length))));
        }
    }

    function chapters(view, courseId) {
        const c = Practice.course(courseId);
        App.setTitle(c.title);
        c.chapters.forEach((ch, i) => {
            const ids = ch.sections.flatMap(s => s.ids);
            view.append(tile(`#sections/${c.id}/${i}`, ch.title,
                `${ch.sections.length} Lektionen · ${questionCount(ids.length)}`, Store.progress(ids)));
        });
    }

    function sections(view, courseId, chapter) {
        const c = Practice.course(courseId);
        const ch = c.chapters[chapter];
        App.setTitle(ch.title);
        view.append(el("a", { class: "primary wide", href: `#practice/ch/${c.id}/${chapter}` },
            "Ganzes Kapitel üben"));
        ch.sections.forEach((s, i) => {
            const row = tile(`#practice/sec/${c.id}/${chapter}/${i}`, s.title,
                questionCount(s.ids.length), Store.progress(s.ids));
            const lesson = lessonUrl(c.id, s.slug);
            if (lesson) row.querySelector(".tdetail").append(" · ", el("a", { href: lesson }, "Lektion lesen"));
            view.append(row);
        });
    }

    function search(view) {
        App.setTitle("Suche");
        const input = el("input", { type: "search", placeholder: "z. B. NE205 oder Dipol", autofocus: true });
        const results = el("div");
        view.append(input, results);
        const norm = s => s.toLowerCase().replace(/\$[^$]*\$/g, " ");
        input.addEventListener("input", () => {
            const term = input.value.trim().toLowerCase();
            results.replaceChildren();
            if (term.length < 2) return;
            const hits = Object.entries(Q).filter(([id, q]) =>
                id.toLowerCase().startsWith(term) || norm(q.t).includes(term)
                || q.a.some(a => norm(a).includes(term))).slice(0, 50);
            results.append(el("p", { class: "hint" }, hits.length === 50 ? "Die ersten 50 Treffer" : `${hits.length} Treffer`));
            for (const [id, q] of hits) {
                const row = el("a", { class: "hit", href: `#practice/q/${id}` }, el("span", { class: "qid" }, id));
                row.append(rich("span", "", q.t));
                results.append(row);
            }
        });
    }

    function aids(view) {
        App.setTitle("Hilfsmittel");
        view.append(el("p", { class: "hint" },
            "In der Prüfung stellt die Bundesnetzagentur diese Unterlagen zur Verfügung. Übe am besten mit ihnen."));
        for (const aid of window.CATALOG.aids) {
            const row = tile(`#aid/${aid.id}`, aid.title, aid.pages.length === 1 ? "1 Seite" : `${aid.pages.length} Seiten`);
            row.querySelector(".tdetail").append(" · ", el("a", { href: aid.pdf }, "als PDF öffnen"));
            view.append(row);
        }
    }

    function aid(view, id) {
        const doc = window.CATALOG.aids.find(a => a.id === id);
        App.setTitle(doc.title);
        view.append(el("a", { class: "wide", href: doc.pdf }, "Original-PDF öffnen"));
        for (const page of doc.pages) view.append(el("img", { class: "page", src: page, loading: "lazy", alt: "Seite" }));
    }

    function about(view) {
        App.setTitle("Über ut50Ohm");
        const meta = window.CATALOG.meta;
        view.append(el("div", { class: "text" },
            el("p", {}, "ut50Ohm ist ein inoffizieller Fragentrainer für die deutsche Amateurfunkprüfung auf Ubuntu Touch, " +
                "aufgebaut auf den freien Daten der App 50Ohm pocket und der Lernplattform 50ohm.de des DARC e.V. " +
                "Fragen, Prüfungssimulation und Hilfsmittel funktionieren ohne Internet."),
            el("h2", {}, "Prüfungsfragen"),
            el("p", {}, `Bundesnetzagentur, Prüfungsfragen zum Erwerb von Amateurfunkprüfungsbescheinigungen, ${meta.edition}, ` +
                `gültig ab ${meta.valid_from}. Lizenz: Datenlizenz Deutschland – Namensnennung – Version 2.0. ` +
                "Aufbereitung, Bilder und Kapitelzuordnung: 50Ohm pocket (DARC e.V., AGPL-3.0)."),
            el("p", {}, el("a", { href: "https://www.bundesnetzagentur.de/amateurfunk" }, "bundesnetzagentur.de/amateurfunk"),
                " · ", el("a", { href: "https://www.govdata.de/dl-de/by-2-0" }, "dl-de/by-2-0")),
            el("h2", {}, "Software"),
            el("p", {}, "ut50Ohm: GPL-3.0. Formelsatz: KaTeX (MIT). Lehrgang: 50ohm.de (Inhalte CC BY 4.0, Generator AGPL-3.0)."),
            el("p", {}, el("a", { href: "https://github.com/DARC-e-V/50ohm-pocket" }, "github.com/DARC-e-V/50ohm-pocket")),
            el("p", {}, "Fehler in Fragen bitte an fragenkatalog@darc.de melden."),
            el("h2", {}, "Lernstand"),
            el("button", {
                class: "wide danger",
                onclick() {
                    if (!confirm("Lernstand und Prüfungsergebnisse löschen? Die Merkliste bleibt.")) return;
                    Store.resetLearning();
                    history.back();
                },
            }, "Lernstand zurücksetzen")));
    }

    return { home, chooseCourse, chapters, sections, search, aids, aid, about };
})();
