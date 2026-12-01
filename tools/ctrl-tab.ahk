#Requires AutoHotkey v2.0
#SingleInstance Force
; Chrome never lets extensions take Ctrl+Tab, so while Chrome is focused this turns
; Ctrl+Tab into the extension's Ctrl+. shortcut ({Blind} keeps Ctrl/Shift held down,
; so releasing Ctrl still commits the switch). Other apps keep their normal Ctrl+Tab.
#HotIf WinActive("ahk_exe chrome.exe")
^Tab::Send "{Blind}."
^+Tab::Send "{Blind}."
