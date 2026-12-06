// Exam simulation after the rules of the Bundesnetzagentur, as 50ohm-pocket
// implements them: 25 questions per part, passed with 19 correct; one part
// with 17 or 18 leads to an oral exam.
"use strict";

const Exam = (() => {
    const QUESTIONS = 25;
    const PASS = 19;
    const ORAL = 17;

    const PARTS = {
        B: { label: "Betriebliche Kenntnisse", minutes: 45 },
        V: { label: "Kenntnisse von Vorschriften", minutes: 45 },
        N: { label: "Technische Kenntnisse Klasse N", minutes: 45 },
        E: { label: "Technische Kenntnisse Klasse E", minutes: 45 },
        A: { label: "Technische Kenntnisse Klasse A", minutes: 60 },
    };

    const CHOICES = [
        { group: "Prüfung", label: "Klasse N", detail: "B + V + N", parts: ["B", "V", "N"], cls: "n" },
        { group: "Prüfung", label: "Klasse E", detail: "B + V + N + E", parts: ["B", "V", "N", "E"], cls: "e" },
        { group: "Prüfung", label: "Klasse A", detail: "B + V + N + E + A", parts: ["B", "V", "N", "E", "A"], cls: "a" },
        { group: "Aufstieg", label: "N → E", detail: "Technik E", parts: ["E"], cls: "e" },
        { group: "Aufstieg", label: "N → A", detail: "Technik E + A", parts: ["E", "A"], cls: "a" },
        { group: "Aufstieg", label: "E → A", detail: "Technik A", parts: ["A"], cls: "a" },
        { group: "Einzelner Prüfungsteil", label: "B", detail: "Betrieb", parts: ["B"], cls: "n" },
        { group: "Einzelner Prüfungsteil", label: "V", detail: "Vorschriften", parts: ["V"], cls: "n" },
        { group: "Einzelner Prüfungsteil", label: "N", detail: "Technik N", parts: ["N"], cls: "n" },
        { group: "Einzelner Prüfungsteil", label: "E", detail: "Technik E", parts: ["E"], cls: "e" },
        { group: "Einzelner Prüfungsteil", label: "A", detail: "Technik A", parts: ["A"], cls: "a" },
    ];

    // Questions of a part as a tree of catalogue chapters, so a sample draws
    // from every chapter in proportion to its size.
    function tree(part) {
        const root = { size: 0, children: new Map(), items: [] };
        for (const [id, q] of Object.entries(Q)) {
            if (q.part !== part) continue;
            let node = root;
            root.size++;
            for (const index of q.cat) {
                if (!node.children.has(index)) node.children.set(index, { size: 0, children: new Map(), items: [] });
                node = node.children.get(index);
                node.size++;
            }
            node.items.push(id);
        }
        return root;
    }

    function pick(node, quota) {
        if (quota <= 0) return [];
        if (!node.children.size) return shuffled(node.items).slice(0, quota);
        const shares = [...node.children.values()].map(child => {
            const target = quota * child.size / node.size;
            return { child, quota: Math.floor(target), rest: target - Math.floor(target) };
        });
        let assigned = shares.reduce((sum, s) => sum + s.quota, 0);
        while (assigned < quota) {
            const open = shares.filter(s => s.quota < s.child.size);
            const weight = open.reduce((sum, s) => sum + s.rest, 0);
            let chosen;
            if (weight > 0) {
                let draw = Math.random() * weight;
                chosen = open.find(s => (draw -= s.rest) <= 0) || open[open.length - 1];
            } else {
                chosen = open[Math.floor(Math.random() * open.length)];
            }
            chosen.quota++;
            chosen.rest = 0;
            assigned++;
        }
        return shares.flatMap(s => pick(s.child, s.quota));
    }

    function build(choice) {
        return choice.parts.map(part => ({
            part,
            label: PARTS[part].label,
            minutes: PARTS[part].minutes,
            questions: shuffled(pick(tree(part), QUESTIONS)).map(id => ({
                id, order: shuffled([0, 1, 2, 3]), chosen: undefined,
            })),
        }));
    }

    function score(part) {
        return part.questions.filter(q => q.chosen !== undefined && q.order[q.chosen] === 0).length;
    }

    // "passed", "oral" or "failed" for scored parts.
    function verdict(scores) {
        const failed = scores.filter(s => s < PASS);
        if (!failed.length) return "passed";
        if (failed.length === 1 && failed[0] >= ORAL) return "oral";
        return "failed";
    }

    return { QUESTIONS, PASS, CHOICES, build, score, verdict };
})();
