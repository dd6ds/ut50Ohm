// Offline copy of the 50ohm.de course, see offlinecourse.h.

#include "offlinecourse.h"

#include <QFileInfo>
#include <QUrl>

OfflineCourse::OfflineCourse(const QString &dir, QObject *parent)
    : QObject(parent), m_dir(dir), m_available(QFileInfo::exists(m_dir.filePath(QStringLiteral("index.html"))))
{
}

QString OfflineCourse::rootUrl() const
{
    return QUrl::fromLocalFile(m_dir.absolutePath() + QLatin1Char('/')).toString();
}

QString OfflineCourse::localUrl(const QString &webUrl) const
{
    const QUrl url(webUrl);
    if (!m_available || url.host() != QLatin1String("50ohm.de"))
        return QString();
    QString path = url.path().mid(1);
    if (path.isEmpty())
        path = QStringLiteral("index.html");
    // tools/build-course.sh spells umlauts out in file names.
    path.replace(QStringLiteral("ä"), QStringLiteral("ae")).replace(QStringLiteral("ö"), QStringLiteral("oe"))
        .replace(QStringLiteral("ü"), QStringLiteral("ue")).replace(QStringLiteral("Ä"), QStringLiteral("Ae"))
        .replace(QStringLiteral("Ö"), QStringLiteral("Oe")).replace(QStringLiteral("Ü"), QStringLiteral("Ue"))
        .replace(QStringLiteral("ß"), QStringLiteral("ss"));
    // Only plain page names; the course has no subfolders with pages.
    if (path.contains(QLatin1Char('/')) || !QFileInfo::exists(m_dir.filePath(path)))
        return QString();
    QUrl local = QUrl::fromLocalFile(m_dir.filePath(path));
    local.setFragment(url.fragment());
    return local.toString();
}
