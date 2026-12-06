// Building blocks for the screens: elements, question text with formulas,
// and a question with its four answers.
"use strict";

const Q = window.CATALOG.questions;

// The catalogue writes a few units as macros of its own.
const TEX_MACROS = {
    "\\milliOhm": "\\mathrm{m\\Omega}",
    "\\mOhm": "\\mathrm{m\\Omega}",
    "\\kiloOhm": "\\mathrm{k\\Omega}",
    "\\glqq": "\\text{„}",
};

function el(tag, attrs, ...children) {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(attrs || {})) {
        if (key === "class") node.className = value;
        else if (key.startsWith("on")) node.addEventListener(key.slice(2), value);
        else if (value !== false && value != null) node.setAttribute(key, value === true ? "" : value);
    }
    for (const child of children.flat()) {
        if (child == null || child === false) continue;
        node.append(child instanceof Node ? child : document.createTextNode(child));
    }
    return node;
}

function escapeHtml(text) {
    return text.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
}

// Text with $...$ formulas as HTML.
function richText(text) {
    return text.split("$").map((part, i) => {
        if (i % 2 === 0) return escapeHtml(part).replace(/\n/g, "<br>");
        try {
            return katex.renderToString(part, { macros: TEX_MACROS, throwOnError: false });
        } catch (e) {
            return escapeHtml("$" + part + "$");
        }
    }).join("");
}

function rich(tag, cls, text) {
    const node = el(tag, { class: cls });
    node.innerHTML = richText(text);
    return node;
}

function questionCount(n) {
    return n === 1 ? "1 Frage" : `${n} Fragen`;
}

function shuffled(items) {
    const a = items.slice();
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}

function picture(src) {
    return el("img", { class: "pic", src, alt: "Abbildung", loading: "lazy" });
}

function progressBar(share) {
    return el("div", { class: "bar" }, el("div", { style: `width:${Math.round(share * 100)}%` }));
}

// Links that the app opens itself: 50ohm.de pages in its course view,
// videos in the browser (AppWebView.qml).
function solutionUrl(id) {
    return window.CATALOG.solutions.includes(id) ? `https://50ohm.de/${id}.html` : null;
}

function lessonUrl(courseId, slug) {
    return slug ? `https://50ohm.de/${courseId}_${slug}.html` : null;
}

// One question. Answer A of the catalogue is the correct one; the order is
// shuffled unless opts.order is given (exam review). opts.onAnswer(correct,
// index) is called once; opts.chosen shows a given choice without asking.
function questionCard(id, opts = {}) {
    const q = Q[id];
    const order = opts.order || shuffled([0, 1, 2, 3]);
    const card = el("article", { class: "question" });

    const star = el("button", {
        class: "icon star" + (Store.isBookmarked(id) ? " on" : ""),
        "aria-label": "Merken",
        onclick: () => star.classList.toggle("on", Store.toggleBookmark(id)),
    }, "★");
    card.append(el("div", { class: "qhead" }, el("span", { class: "qid" }, id), star));
    card.append(rich("p", "qtext", q.t));
    if (q.p && q.p.q) card.append(picture(q.p.q));

    const list = el("div", { class: "answers" });
    const buttons = order.map((answer, pos) => {
        const button = el("button", { class: "answer" },
            el("span", { class: "letter" }, "ABCD"[pos]));
        const body = el("span", { class: "abody" });
        if (q.a[answer]) body.innerHTML = richText(q.a[answer]);
        if (q.p && q.p["abcd"[answer]]) body.append(picture(q.p["abcd"[answer]]));
        button.append(body);
        button.addEventListener("click", () => choose(pos));
        list.append(button);
        return button;
    });
    card.append(list);

    let answered = false;
    function choose(pos) {
        if (answered && !opts.changeable) return;
        answered = true;
        const correct = order[pos] === 0;
        if (opts.changeable) {
            buttons.forEach((b, i) => b.classList.toggle("chosen", i === pos));
        } else {
            buttons.forEach((b, i) => {
                b.disabled = true;
                if (order[i] === 0) b.classList.add("right");
                else if (i === pos) b.classList.add("wrong");
            });
        }
        if (opts.onAnswer) opts.onAnswer(correct, pos);
    }
    if (opts.chosen !== undefined) {
        buttons.forEach((b, i) => {
            b.disabled = true;
            if (order[i] === 0) b.classList.add("right");
            else if (i === opts.chosen) b.classList.add("wrong");
        });
        answered = true;
    } else if (opts.preselected !== undefined) {
        buttons[opts.preselected].classList.add("chosen");
    }

    if (!opts.hideLinks) card.append(questionLinks(id, opts.lesson));
    return card;
}

function questionLinks(id, lesson) {
    const links = el("div", { class: "links" });
    const solution = solutionUrl(id);
    if (solution) links.append(el("a", { href: solution }, "Lösungsweg"));
    if (lesson) links.append(el("a", { href: lesson }, "Lektion auf 50ohm.de"));
    const video = window.CATALOG.videos[id];
    if (video) links.append(el("a", { href: video }, "Video"));
    return links;
}
