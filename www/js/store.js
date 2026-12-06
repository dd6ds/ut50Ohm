// Learning state in the page's localStorage (kept by the app's web profile):
// a level per question (0 = new or last answered wrong, MASTERED = learnt),
// the bookmarks, the chosen learning path and the last exam results.
"use strict";

const Store = (() => {
    const KEY = "ut50ohm.v1";
    const MASTERED = 3;

    function empty() {
        return { course: "", levels: {}, bookmarks: [], exams: [] };
    }

    let state;
    try {
        state = Object.assign(empty(), JSON.parse(localStorage.getItem(KEY) || "{}"));
    } catch (e) {
        state = empty();
    }

    function save() {
        try {
            localStorage.setItem(KEY, JSON.stringify(state));
        } catch (e) {
            console.warn("ut50ohm: Lernstand nicht gespeichert", e);
        }
    }

    return {
        MASTERED,

        get course() { return state.course; },
        set course(id) { state.course = id; save(); },

        level(id) { return state.levels[id] || 0; },
        seen(id) { return id in state.levels; },

        answer(id, correct) {
            state.levels[id] = correct ? Math.min(this.level(id) + 1, MASTERED) : 0;
            save();
        },

        // Share of the learning towards MASTERED, 0..1.
        progress(ids) {
            if (!ids.length) return 0;
            return ids.reduce((sum, id) => sum + this.level(id), 0) / (ids.length * MASTERED);
        },

        isBookmarked(id) { return state.bookmarks.includes(id); },
        toggleBookmark(id) {
            const i = state.bookmarks.indexOf(id);
            if (i < 0) state.bookmarks.push(id); else state.bookmarks.splice(i, 1);
            save();
            return i < 0;
        },
        get bookmarks() { return state.bookmarks.slice(); },

        get exams() { return state.exams.slice(); },
        addExam(result) {
            state.exams.unshift(result);
            state.exams.length = Math.min(state.exams.length, 20);
            save();
        },

        resetLearning() {
            state.levels = {};
            state.exams = [];
            save();
        },
    };
})();
