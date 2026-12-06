// Entry point: sets up the web engine, tells the user interface where the
// trainer's pages are installed (www/ next to the program), whether the
// 50ohm.de course is installed for offline use (OfflineCourse) and whether
// the phone uses a dark theme (SystemTheme), and loads main.qml.

#include <QDebug>
#include <QDir>
#include <QFileInfo>
#include <QGuiApplication>
#include <QQmlApplicationEngine>
#include <QQmlContext>
#include <QUrl>
#include <QtWebEngine>

#include "offlinecourse.h"
#include "systemtheme.h"

namespace {

// Ubuntu Touch exports GRID_UNIT_PX (typically 18-27 on a phone, 8 on a
// desktop). All QML sizes are multiples of it.
int gridUnitPx()
{
    bool ok = false;
    const int px = qEnvironmentVariableIntValue("GRID_UNIT_PX", &ok);
    return (ok && px > 0) ? px : 8;
}

} // namespace

int main(int argc, char *argv[])
{
    // The app sets all colours itself (main.qml), which needs the plain style.
    qputenv("QT_QUICK_CONTROLS_STYLE", QByteArrayLiteral("Default"));
    // The trainer's confirm() dialogs in the same style.
    qputenv("QTWEBENGINE_DIALOG_SET", QByteArrayLiteral("QtQuickControls2"));

    QtWebEngine::initialize();

    QGuiApplication app(argc, argv);
    // Matches the click package name, so settings and the web profile land in
    // the directories a confined app may write.
    app.setApplicationName(QStringLiteral("ut50ohm"));
    app.setOrganizationName(QStringLiteral("ut50ohm"));

    const QDir www(QCoreApplication::applicationDirPath() + QStringLiteral("/www"));
    const QString index = www.filePath(QStringLiteral("index.html"));
    if (!QFileInfo::exists(index))
        qWarning() << "ut50ohm: trainer pages missing at" << index;

    SystemTheme theme;
    OfflineCourse course(www.filePath(QStringLiteral("course")));
    qDebug() << "ut50ohm: course" << (course.available() ? "offline" : "online");

    QQmlApplicationEngine engine;
    engine.rootContext()->setContextProperty(QStringLiteral("SystemTheme"), &theme);
    engine.rootContext()->setContextProperty(QStringLiteral("OfflineCourse"), &course);
    engine.rootContext()->setContextProperty(QStringLiteral("trainerUrl"), QUrl::fromLocalFile(index));
    engine.rootContext()->setContextProperty(QStringLiteral("gridUnitPx"), gridUnitPx());
    engine.load(QUrl(QStringLiteral("qrc:/qml/main.qml")));
    if (engine.rootObjects().isEmpty()) {
        qWarning() << "ut50ohm: failed to load QML";
        return -1;
    }
    return app.exec();
}
