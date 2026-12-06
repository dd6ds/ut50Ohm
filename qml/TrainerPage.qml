import QtQuick 2.12
import QtQuick.Controls 2.12
import QtWebEngine 1.10

// The trainer: the offline pages in www/ (questions, exam, aids). They draw
// their own title bar; links leaving the trainer go through app.openLink.
Page {
    id: page
    property var app
    background: Rectangle { color: page.app.colorBackground }

    AppWebView {
        id: view
        app: page.app
        anchors.fill: parent
        // Set once: a later theme change goes through setTheme() below.
        Component.onCompleted: url = trainerUrl + "?theme=" + (page.app.darkMode ? "dark" : "light")
                                     + "&course=" + (OfflineCourse.available ? "offline" : "online")

        onNavigationRequested: {
            var url = request.url.toString()
            if (!request.isMainFrame || (/^file:/.test(url) && !/\.pdf$/.test(url)))
                return
            request.action = WebEngineNavigationRequest.IgnoreRequest
            page.app.openLink(url)
        }
    }

    // Recolours the open pages when the phone's theme changes.
    Connections {
        target: page.app
        function onDarkModeChanged() {
            view.runJavaScript("setTheme(" + page.app.darkMode + ")")
        }
    }
}
