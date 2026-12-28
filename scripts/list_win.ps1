$out = $args[0]
$procs = Get-Process | Where-Object ProcessName -like "法考*"
foreach ($proc in $procs) { Write-Output ("PID=" + $proc.Id + " TITLE=[" + $proc.MainWindowTitle + "] HANDLE=" + $proc.MainWindowHandle) }