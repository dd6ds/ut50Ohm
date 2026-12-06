cmake_minimum_required(VERSION 3.16...3.31)
project(ut50ohm CXX)

set(APP_VERSION "0.1.0")

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

set(CMAKE_AUTOMOC ON)
set(CMAKE_AUTORCC ON)
set(CMAKE_INCLUDE_CURRENT_DIR ON)

# Qt 5.15 of Ubuntu Touch 24.04. WebEngine: the trainer pages and 50ohm.de.
find_package(Qt5 COMPONENTS Core Gui Qml Quick WebEngine REQUIRED)

add_executable(ut50ohm
    src/main.cpp
    src/offlinecourse.cpp
    src/offlinecourse.h
    src/systemtheme.cpp
    src/systemtheme.h
    qml.qrc)
target_link_libraries(ut50ohm Qt5::Core Qt5::Gui Qt5::Qml Qt5::Quick Qt5::WebEngine)

# Architecture of the click package, the same way clickable's templates do.
execute_process(COMMAND dpkg-architecture -qDEB_HOST_ARCH
                OUTPUT_VARIABLE CLICK_ARCH OUTPUT_STRIP_TRAILING_WHITESPACE)
configure_file(manifest.json.in ${CMAKE_CURRENT_BINARY_DIR}/manifest.json)

install(TARGETS ut50ohm RUNTIME DESTINATION ${CMAKE_INSTALL_PREFIX})
install(FILES ${CMAKE_CURRENT_BINARY_DIR}/manifest.json DESTINATION ${CMAKE_INSTALL_PREFIX})
install(FILES ut50ohm.desktop ut50ohm.apparmor ut50ohm.png
        DESTINATION ${CMAKE_INSTALL_PREFIX})
# The trainer: pages and KaTeX from www/, question data, pictures and exam
# aids from the archive tools/update-data.py writes.
file(ARCHIVE_EXTRACT INPUT ${CMAKE_CURRENT_SOURCE_DIR}/assets/www-data.tar.gz
     DESTINATION ${CMAKE_CURRENT_BINARY_DIR}/www-data)
set_property(DIRECTORY APPEND PROPERTY CMAKE_CONFIGURE_DEPENDS assets/www-data.tar.gz)
install(DIRECTORY www/ DESTINATION ${CMAKE_INSTALL_PREFIX}/www
        PATTERN "data" EXCLUDE PATTERN "img" EXCLUDE PATTERN "pdf" EXCLUDE
        PATTERN "course" EXCLUDE)
install(DIRECTORY ${CMAKE_CURRENT_BINARY_DIR}/www-data/ DESTINATION ${CMAKE_INSTALL_PREFIX}/www)

# The 50ohm.de course for offline use, if tools/build-course.sh has built it;
# without it the app shows the course online.
set(COURSE_ARCHIVE ${CMAKE_CURRENT_SOURCE_DIR}/assets/course.tar.gz)
if(EXISTS ${COURSE_ARCHIVE})
    file(ARCHIVE_EXTRACT INPUT ${COURSE_ARCHIVE} DESTINATION ${CMAKE_CURRENT_BINARY_DIR}/course)
    set_property(DIRECTORY APPEND PROPERTY CMAKE_CONFIGURE_DEPENDS ${COURSE_ARCHIVE})
    install(DIRECTORY ${CMAKE_CURRENT_BINARY_DIR}/course/ DESTINATION ${CMAKE_INSTALL_PREFIX}/www/course)
    message(STATUS "50ohm.de course: offline")
else()
    message(STATUS "50ohm.de course: online only (run tools/build-course.sh for offline)")
endif()
