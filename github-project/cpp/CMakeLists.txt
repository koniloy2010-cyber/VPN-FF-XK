cmake_minimum_required(VERSION 3.22.1)

project("xkb_dsp_core")

add_library(
    xkb_dsp_core
    SHARED
    xkb_dsp_core.cpp
)

find_library(
    log-lib
    log
)

target_link_libraries(
    xkb_dsp_core
    ${log-lib}
)
