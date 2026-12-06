// Page frame and routing: every screen has a #hash, so the back button and
// the app's back gesture walk through history. The app (TrainerPage.qml)
// sets the theme with setTheme().
"use strict";

const App = (() => {
    const view = document.getElementById("view");
    const title = document.getElementById("title");
    const extra = document.getElementById("bar-extra");
    const back = document.getElementById("back");

    const ROUTES = {
        "": () => Screens.home(view),
        course: () => Screens.chooseCourse(view),
        chapters: c => Screens.chapters(view, c),
        sections: (c, ch) => Screens.sections(view, c, Number(ch)),
        practice: (...key) => Practice.screen(view, key.join("/")),
        exam: () => ExamScreen.choose(view),
        examrun: () => ExamScreen.running(view),
        examresult: () => ExamScreen.result(view),
        search: () => Screens.search(view),
        aids: () => Screens.aids(view),
        aid: id => Screens.aid(view, id),
        about: () => Screens.about(view),
    };

    function refresh() {
        const [name, ...args] = location.hash.replace(/^#/, "").split("/").map(decodeURIComponent);
        ExamScreen.stopTimer();
        view.replaceChildren();
        extra.replaceChildren();
        back.style.visibility = name ? "visible" : "hidden";
        (ROUTES[name] || ROUTES[""])(...args);
        window.scrollTo(0, 0);
    }

    back.addEventListener("click", () => history.back());
    window.addEventListener("hashchange", refresh);

    const params = new URLSearchParams(location.search);
    window.setTheme = dark => document.documentElement.classList.toggle("dark", dark);
    setTheme(params.get("theme") === "dark");

    return {
        refresh,
        // Whether the app has the 50ohm.de course built in (TrainerPage.qml).
        offlineCourse: params.get("course") === "offline",
        setTitle(text) { title.textContent = text; },
        setExtra(node) { extra.replaceChildren(node); },
    };
})();

App.refresh();
