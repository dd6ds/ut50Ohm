// Practice: works through the questions of a lesson, chapter, learning path
// or list. Questions not learnt yet come first, the least known before the
// others; a wrong answer brings the question back a few questions later.
"use strict";

const Practice = (() => {
    const RETRY_GAP = 3;
    const MIXED_COUNT = 20;

    function course(id) {
        return window.CATALOG.courses.find(c => c.id === id);
    }

    // Questions and lesson links of a practice key (see App routes):
    // sec/<course>/<chapter>/<section>, ch/<course>/<chapter>,
    // mix/<course>, bookmarks, q/<id>.
    function source(key) {
        const [kind, courseId, chapter, section] = key.split("/");
        const c = course(courseId);
        const lessons = {};
        const from = sections => sections.flatMap(s => {
            s.ids.forEach(id => { lessons[id] = lessonUrl(c.id, s.slug); });
            return s.ids;
        });
        if (kind === "sec") {
            const s = c.chapters[chapter].sections[section];
            return { title: s.title, ids: from([s]), lessons };
        }
        if (kind === "ch") {
            const ch = c.chapters[chapter];
            return { title: ch.title, ids: from(ch.sections), lessons };
        }
        if (kind === "mix") {
            const ids = from(c.chapters.flatMap(ch => ch.sections));
            const weakest = shuffled(ids).sort((a, b) => Store.level(a) - Store.level(b));
            return { title: "Gemischt üben", ids: weakest.slice(0, MIXED_COUNT), lessons, keepOrder: true };
        }
        if (kind === "bookmarks") return { title: "Merkliste", ids: Store.bookmarks, lessons };
        return { title: courseId, ids: [courseId], lessons };
    }

    function queue(src) {
        if (src.keepOrder) return src.ids.slice();
        const open = shuffled(src.ids.filter(id => Store.level(id) < Store.MASTERED))
            .sort((a, b) => Store.level(a) - Store.level(b));
        return open.length ? open : shuffled(src.ids);
    }

    function screen(view, key) {
        const src = source(key);
        App.setTitle(src.title);
        if (!src.ids.length) {
            view.append(el("p", { class: "empty" }, "Hier gibt es noch keine Fragen."));
            return;
        }
        const todo = queue(src);
        const total = todo.length;
        let done = 0, mistakes = 0;

        const counter = el("div", { class: "counter" });
        const bar = el("div", { class: "bar" }, el("div"));
        const slot = el("div");
        view.append(counter, bar, slot);

        function next() {
            slot.replaceChildren();
            window.scrollTo(0, 0);
            counter.textContent = `${done} von ${total} gelöst · ${mistakes} Fehler`;
            bar.firstChild.style.width = `${Math.round(done / total * 100)}%`;
            if (!todo.length) return finish();
            const id = todo.shift();
            const nextButton = el("button", { class: "primary wide", onclick: next }, "Weiter");
            nextButton.hidden = true;
            slot.append(questionCard(id, {
                lesson: src.lessons[id],
                onAnswer(correct) {
                    Store.answer(id, correct);
                    if (correct) {
                        done++;
                    } else {
                        mistakes++;
                        todo.splice(Math.min(RETRY_GAP, todo.length), 0, id);
                    }
                    nextButton.hidden = false;
                    nextButton.scrollIntoView({ block: "nearest", behavior: "smooth" });
                },
            }), nextButton);
        }

        function finish() {
            slot.append(el("div", { class: "done" },
                el("h2", {}, "Geschafft!"),
                el("p", {}, `Alle ${total} Fragen gelöst, ${mistakes} Fehler unterwegs. Lernstand: ${Math.round(Store.progress(src.ids) * 100)} %.`),
                el("button", { class: "primary wide", onclick: () => App.refresh() }, "Noch einmal"),
                el("button", { class: "wide", onclick: () => history.back() }, "Zurück")));
        }

        next();
    }

    return { screen, course };
})();
