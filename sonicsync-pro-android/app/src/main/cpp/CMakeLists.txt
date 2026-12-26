cmake_minimum_required(VERSION 3.22.1)
project(sonicsync_audio LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

find_package(oboe REQUIRED CONFIG)
find_library(log-lib log)
find_library(aaudio-lib aaudio)

add_library(sonicsync_audio SHARED
    dsp_chain.cpp
    native_mixer.cpp
)

target_include_directories(sonicsync_audio PRIVATE ${CMAKE_CURRENT_SOURCE_DIR})

target_link_libraries(sonicsync_audio
    oboe::oboe
    ${aaudio-lib}
    ${log-lib}
)
