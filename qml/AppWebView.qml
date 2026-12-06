import QtQuick 2.12
import QtWebEngine 1.10

// A web view on the app's profile, scaled for the phone.
WebEngineView {
    id: view
    property var app
    // Text of the last failed page load, "" while all is well.
    property string loadError: ""

    // net::ERR_ABORTED: a load replaced by the next one, not a failure.
    readonly property int abortedError: -3

    // QtWebEngine draws pages at 1 CSS pixel per device pixel; a grid unit is
    // 8 CSS pixels on the desktop.
    zoomFactor: app.gu / 8
    profile: app.webProfile
    backgroundColor: app.colorBackground
    settings.showScrollBars: false

    // Windows a page wants to open (target="_blank") go where links go.
    onNewViewRequested: app.openLink(request.requestedUrl)

    onLoadingChanged: {
        if (loadRequest.status === WebEngineLoadRequest.LoadSucceededStatus)
            loadError = ""
        else if (loadRequest.status === WebEngineLoadRequest.LoadFailedStatus
                 && loadRequest.errorCode !== abortedError)
            loadError = loadRequest.errorString
    }
}
