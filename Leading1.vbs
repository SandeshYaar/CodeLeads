Set WshShell = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")
currentDir = fso.GetParentFolderName(WScript.ScriptFullName)
WshShell.CurrentDirectory = currentDir

' Launch electron silently (0 = hide window, false = don't wait)
WshShell.Run "cmd /c npx electron .", 0, False
