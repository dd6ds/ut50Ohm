import QtQuick 2.12
import QtQuick.Controls 2.12
import QtWebEngine 1.10

// The course of 50ohm.de: the copy built into the app if there is one, else
// online. Links within the course stay here (offline where possible); the
// back button goes back in the page's history first, then to the trainer.
Page {
    id: page
    property var app
    property string startUrl
    background: Rectangle { color: page.app.colorBackground }

    header: AppHeader {
        app: page.app
        title: view.title || "50ohm.de"
        onBack: view.canGoBack ? view.goBack() : page.app.stack.pop()

        ToolButton {
            text: "⟳"
            font.pixelSize: page.app.fontTitle * 1.2
            Accessible.name: qsTr("Neu laden")
            onClicked: view.reload()
        }
        ToolButton {
            text: "✕"
            font.pixelSize: page.app.fontTitle
            Accessible.name: qsTr("Zum Trainer")
            onClicked: page.app.stack.pop()
        }
    }

    AppWebView {
        id: view
        app: page.app
        anchors.fill: parent
        url: page.startUrl
        visible: loadError === ""

        onNavigationRequested: {
            var url = request.url.toString()
            if (!request.isMainFrame || page.app.isOfflineCourseUrl(url) || /^(about|data|blob):/.test(url))
                return
            if (page.app.isCourseUrl(url)) {
                var local = page.app.courseUrl(url)
                if (local === url)
                    return
                request.action = WebEngineNavigationRequest.IgnoreRequest
                view.url = local
                return
            }
            request.action = WebEngineNavigationRequest.IgnoreRequest
            page.app.openLink(url)
        }
    }

    ProgressBar {
        anchors.top: parent.top
        width: parent.width
        visible: view.loading
        value: view.loadProgress / 100
    }

    Column {
        visible: view.loadError !== ""
        anchors.centerIn: parent
        width: parent.width - page.app.gu * 6
        spacing: page.app.gu * 2

        Label {
            width: parent.width
            wrapMode: Text.WordWrap
            horizontalAlignment: Text.AlignHCenter
            color: page.app.colorText
            text: qsTr("50ohm.de ist gerade nicht erreichbar. Der Fragentrainer funktioniert auch ohne Internet.")
        }
        Button {
            anchors.horizontalCenter: parent.horizontalCenter
            text: qsTr("Erneut versuchen")
            onClicked: view.reload()
        }
    }
}
