import QtQuick 2.12
import QtQuick.Controls 2.12
import QtWebEngine 1.10

// An exam aid as the original PDF, in Chromium's PDF viewer. The trainer
// shows the same documents as pages too (Hilfsmittel), which also works
// where the viewer is missing.
Page {
    id: page
    property var app
    property string pdfUrl
    background: Rectangle { color: page.app.colorBackground }

    header: AppHeader {
        app: page.app
        title: view.title || qsTr("Hilfsmittel")
        onBack: page.app.stack.pop()
    }

    AppWebView {
        id: view
        app: page.app
        anchors.fill: parent
        settings.pluginsEnabled: true
        settings.pdfViewerEnabled: true
        url: page.pdfUrl
    }
}
