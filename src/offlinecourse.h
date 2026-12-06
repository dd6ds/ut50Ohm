// The 50ohm.de course built into the app by tools/build-course.sh
// ("OfflineCourse" in QML). Without it the app shows the course online.

#ifndef OFFLINECOURSE_H
#define OFFLINECOURSE_H

#include <QDir>
#include <QObject>
#include <QString>

class OfflineCourse : public QObject
{
    Q_OBJECT
    Q_PROPERTY(bool available READ available CONSTANT)
    Q_PROPERTY(QString rootUrl READ rootUrl CONSTANT)

public:
    explicit OfflineCourse(const QString &dir, QObject *parent = nullptr);

    bool available() const { return m_available; }
    QString rootUrl() const;

    // The installed copy of a 50ohm.de page as a file URL, or "" when the
    // course or that page is not installed.
    Q_INVOKABLE QString localUrl(const QString &webUrl) const;

private:
    QDir m_dir;
    bool m_available;
};

#endif
