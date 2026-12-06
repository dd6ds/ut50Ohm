// Exam simulation screens: choice, the running exam (one part after the
// other, each with its own time) and the result with a review.
"use strict";

const ExamScreen = (() => {
    const VERDICTS = {
        passed: "Bestanden",
        oral: "Mündliche Nachprüfung",
        failed: "Nicht bestanden",
    };
    // The running exam; kept here so the aids can be looked at in between.
    let run = null;
    let timer = null;

    function choose(view) {
        App.setTitle("Prüfungssimulation");
        view.append(el("p", { class: "hint" },
            `Je Prüfungsteil ${Exam.QUESTIONS} Fragen, bestanden ab ${Exam.PASS} richtigen Antworten. ` +
            "Hilfsmittel wie in der echten Prüfung erreichst du während der Simulation oben rechts."));
        let group = "";
        for (const choice of Exam.CHOICES) {
            if (choice.group !== group) view.append(el("h2", {}, group = choice.group));
            view.append(el("button", {
                class: "tile " + choice.cls,
                onclick: () => start(choice),
            }, el("span", { class: "ttitle" }, choice.label), el("span", { class: "tdetail" }, choice.detail)));
        }
        if (Store.exams.length) {
            view.append(el("h2", {}, "Letzte Ergebnisse"));
            for (const r of Store.exams.slice(0, 5)) {
                view.append(el("div", { class: "result-row " + r.verdict },
                    `${new Date(r.date).toLocaleDateString("de-DE")} · ${r.label} · ${r.scores.join(" / ")} · ${VERDICTS[r.verdict]}`));
            }
        }
    }

    function start(choice) {
        run = { choice, parts: Exam.build(choice), part: 0, index: 0, deadline: 0 };
        startPart();
        location.hash = "#examrun";
    }

    function startPart() {
        run.index = 0;
        run.deadline = Date.now() + run.parts[run.part].minutes * 60000;
    }

    function clock() {
        const left = Math.max(0, run.deadline - Date.now());
        const min = Math.floor(left / 60000), sec = Math.floor(left / 1000) % 60;
        return `${min}:${String(sec).padStart(2, "0")}`;
    }

    function stopTimer() {
        clearInterval(timer);
        timer = null;
    }

    function running(view) {
        stopTimer();
        if (!run || run.result) { location.replace("#exam"); return; }
        // Time ran out while the aids were open.
        if (Date.now() >= run.deadline) { finishPart(); return; }
        const part = run.parts[run.part];
        const q = part.questions[run.index];
        App.setTitle(`Teil ${run.part + 1}/${run.parts.length}`);
        App.setExtra(el("a", { class: "icon-text", href: "#aids" }, "Hilfsmittel"));

        const time = el("span", { class: "clock" }, clock());
        view.append(el("div", { class: "counter" }, part.label, " · ", time));
        timer = setInterval(() => {
            time.textContent = clock();
            if (Date.now() >= run.deadline) finishPart();
        }, 1000);

        view.append(el("div", { class: "counter" }, `Frage ${run.index + 1} von ${part.questions.length}`));
        view.append(questionCard(q.id, {
            order: q.order, changeable: true, hideLinks: true, preselected: q.chosen,
            onAnswer(correct, pos) { q.chosen = pos; },
        }));
        view.append(el("div", { class: "row" },
            el("button", { disabled: run.index === 0, onclick: () => go(run.index - 1) }, "‹ Zurück"),
            el("button", { class: "primary", disabled: run.index === part.questions.length - 1,
                           onclick: () => go(run.index + 1) }, "Weiter ›")));
        view.append(el("div", { class: "numbers" }, part.questions.map((item, i) =>
            el("button", { class: (item.chosen !== undefined ? "set" : "") + (i === run.index ? " here" : ""),
                           onclick: () => go(i) }, String(i + 1)))));
        view.append(el("button", {
            class: "wide danger",
            onclick() {
                const open = part.questions.filter(x => x.chosen === undefined).length;
                if (!open || confirm(`${open} Fragen sind noch offen. Teil trotzdem abgeben?`)) finishPart();
            },
        }, "Teil abgeben"));
    }

    function go(index) {
        run.index = index;
        App.refresh();
    }

    function finishPart() {
        stopTimer();
        if (run.part < run.parts.length - 1) {
            run.part++;
            startPart();
            App.refresh();
            return;
        }
        const scores = run.parts.map(Exam.score);
        run.result = { date: Date.now(), label: run.choice.label, scores, verdict: Exam.verdict(scores) };
        Store.addExam(run.result);
        for (const p of run.parts)
            for (const q of p.questions) Store.answer(q.id, q.chosen !== undefined && q.order[q.chosen] === 0);
        location.replace("#examresult");
    }

    function result(view) {
        stopTimer();
        if (!run || !run.result) { location.replace("#exam"); return; }
        App.setTitle("Ergebnis");
        const r = run.result;
        view.append(el("div", { class: "verdict " + r.verdict }, VERDICTS[r.verdict]));
        run.parts.forEach((p, i) => view.append(el("div", { class: "result-row " + (r.scores[i] >= Exam.PASS ? "passed" : "failed") },
            `${p.label}: ${r.scores[i]} von ${p.questions.length}`)));
        view.append(el("h2", {}, "Falsch oder nicht beantwortet"));
        for (const p of run.parts) {
            for (const q of p.questions) {
                if (q.chosen !== undefined && q.order[q.chosen] === 0) continue;
                view.append(questionCard(q.id, { order: q.order, chosen: q.chosen === undefined ? -1 : q.chosen }));
            }
        }
        view.append(el("a", { class: "primary wide", href: "#" }, "Zur Startseite"));
    }

    return { choose, running, result, stopTimer };
})();
