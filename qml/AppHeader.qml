import QtQuick 2.12
import QtQuick.Controls 2.12
import QtQuick.Layouts 1.12

// Title bar of a page: back button, title, and buttons the page adds as
// children on the right.
Rectangle {
    id: header
    property var app
    property string title
    default property alias actions: actionRow.data

    signal back()

    implicitHeight: app.gu * 7
    color: app.colorBackground

    RowLayout {
        anchors.fill: parent
        anchors.leftMargin: app.gu
        anchors.rightMargin: app.gu
        spacing: app.gu

        ToolButton {
            text: "‹"
            font.pixelSize: app.fontTitle * 1.6
            Accessible.name: qsTr("Zurück")
            onClicked: header.back()
        }

        Label {
            Layout.fillWidth: true
            text: header.title
            color: app.colorText
            font.pixelSize: app.fontTitle * 1.1
            font.weight: Font.DemiBold
            elide: Text.ElideRight
        }

        Row {
            id: actionRow
            spacing: app.gu
        }
    }

    Rectangle {
        anchors.bottom: parent.bottom
        width: parent.width
        height: 1
        color: app.colorBorder
    }
}
