import QtQuick 2.12
import QtQuick.Controls 2.12
import QtQuick.Window 2.12
import QtWebEngine 1.10

// Application window: scaling, colours, the shared web profile and the page
// stack. The trainer (TrainerPage) is the first page; 50ohm.de lessons and
// PDFs open on top of it. The pages get this window as `app`.
ApplicationWindow {
    id: rootWindow
    visible: true
    width: Screen.width
    height: Screen.height
    title: "ut50Ohm"
    color: colorBackground

    // --- Scaling -----------------------------------------------------------
    readonly property real gu: gridUnitPx
    readonly property int fontTitle: Math.round(gu * 2.0)
    readonly property int fontBody:  Math.round(gu * 1.6)

    font.pixelSize: fontBody

    // --- Colours (follow the phone's Lomiri theme) -------------------------
    readonly property bool darkMode: SystemTheme.dark
    readonly property color colorBackground: darkMode ? "#121212" : "#ffffff"
    readonly property color colorText:       darkMode ? "#e9e9e9" : "#1b1b1d"
    readonly property color colorBorder:     darkMode ? "#3a3a3c" : "#dcdce0"
    readonly property color colorAccent:     "#01acf1"

    palette.window: colorBackground
    palette.windowText: colorText
    palette.base: colorBackground
    palette.text: colorText
    palette.button: darkMode ? "#262626" : "#f2f2f4"
    palette.buttonText: colorText
    palette.highlight: colorAccent
    palette.highlightedText: "#ffffff"

    // --- Web ---------------------------------------------------------------
    // Keeps the learning state (localStorage of the trainer) across restarts.
    WebEngineProfile {
        id: webProfile
        storageName: "ut50ohm"
        persistentCookiesPolicy: WebEngineProfile.ForcePersistentCookies
        httpAcceptLanguage: "de-DE,de;q=0.9"
    }
    property alias webProfile: webProfile

    function isCourseUrl(url) {
        return /^https:\/\/(www\.)?50ohm\.de(\/|$)/.test(url.toString())
    }

    // A page of the course copy built into the app (tools/build-course.sh).
    function isOfflineCourseUrl(url) {
        return OfflineCourse.available && url.toString().indexOf(OfflineCourse.rootUrl) === 0
    }

    // The built-in copy of a 50ohm.de page if there is one, else the page online.
    function courseUrl(url) {
        return OfflineCourse.localUrl(url.toString()) || url.toString()
    }

    // Where a link from a page goes: 50ohm.de into CoursePage (offline when
    // the course is built in), PDFs of the trainer into PdfPage, everything
    // else (videos, other sites) to the phone's browser.
    function openLink(url) {
        var link = url.toString()
        if (isCourseUrl(link))
            openPage("CoursePage.qml", { startUrl: courseUrl(link) })
        else if (/^file:.*\.pdf$/.test(link))
            openPage("PdfPage.qml", { pdfUrl: link })
        else if (/^(https?|mailto):/.test(link))
            Qt.openUrlExternally(link)
    }

    // --- Navigation --------------------------------------------------------
    function openPage(file, properties) {
        var args = properties || {}
        args.app = rootWindow
        return stack.push(Qt.resolvedUrl(file), args)
    }

    StackView {
        id: stack
        anchors.fill: parent
        initialItem: TrainerPage { app: rootWindow }
    }
    property alias stack: stack
}
