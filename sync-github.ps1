param(
    [switch]$Watch,
    [int]$DebounceSeconds = 5,
    [string]$CommitMessage = "",
    [string]$RepoUrl = ""
)

$ErrorActionPreference = "Stop"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$Branch = "main"
$ProjectDir = $PSScriptRoot

Set-Location $ProjectDir

function Write-Log {
    param([string]$Message, [string]$Color = "Gray")
    $ts = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
    Write-Host "[$ts] $Message" -ForegroundColor $Color
}

function Ensure-GitSetup {
    if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
        throw "Git not found. Please install Git for Windows first."
    }

    if (-not (Test-Path (Join-Path $ProjectDir ".git"))) {
        Write-Log "Initializing local Git repository ($Branch)..." "Cyan"
        git init -b $Branch | Out-Null
    }

    $currentRemote = ""
    try {
        $currentRemote = (git remote get-url origin 2>$null).Trim()
    } catch {}

    if (-not [string]::IsNullOrWhiteSpace($RepoUrl)) {
        if ([string]::IsNullOrWhiteSpace($currentRemote)) {
            Write-Log "Adding remote origin -> $RepoUrl" "Cyan"
            git remote add origin $RepoUrl
        } elseif ($currentRemote -ne $RepoUrl) {
            Write-Log "Updating remote origin -> $RepoUrl" "Cyan"
            git remote set-url origin $RepoUrl
        }
    } elseif ([string]::IsNullOrWhiteSpace($currentRemote)) {
        $inputUrl = Read-Host "First-time setup: paste your GitHub repo URL (e.g. ending with .git)"
        $inputUrl = $inputUrl.Trim()
        if ([string]::IsNullOrWhiteSpace($inputUrl)) {
            throw "Remote repository URL is required for first-time sync."
        }
        git remote add origin $inputUrl
        Write-Log "Remote origin set to $inputUrl" "Cyan"
    }

    $userName = ""
    $userEmail = ""
    try { $userName = (git config user.name 2>$null).Trim() } catch {}
    try { $userEmail = (git config user.email 2>$null).Trim() } catch {}

    if ([string]::IsNullOrWhiteSpace($userName)) {
        $userName = Read-Host "First-time setup: enter Git user.name (e.g. winxwang)"
        if (-not [string]::IsNullOrWhiteSpace($userName)) {
            git config user.name $userName.Trim()
        }
    }
    if ([string]::IsNullOrWhiteSpace($userEmail)) {
        $userEmail = Read-Host "First-time setup: enter Git user.email (for GitHub commits)"
        if (-not [string]::IsNullOrWhiteSpace($userEmail)) {
            git config user.email $userEmail.Trim()
        }
    }
}

function Invoke-Sync {
    param([string]$CustomMessage = "")

    Ensure-GitSetup

    $gitDir = Join-Path $ProjectDir ".git"
    $prevPref = $ErrorActionPreference
    $ErrorActionPreference = "Continue"
    if (Test-Path (Join-Path $gitDir "MERGE_HEAD")) {
        Write-Log "Cleaning up unfinished merge from previous run..." "Yellow"
        git merge --abort 2>$null
    }
    if ((Test-Path (Join-Path $gitDir "rebase-merge")) -or (Test-Path (Join-Path $gitDir "rebase-apply"))) {
        Write-Log "Cleaning up unfinished rebase from previous run..." "Yellow"
        git rebase --abort 2>$null
    }
    $ErrorActionPreference = $prevPref

    $status = git status --porcelain
    if (-not [string]::IsNullOrWhiteSpace(($status -join ""))) {
        git add -A
        $msg = if (-not [string]::IsNullOrWhiteSpace($CustomMessage)) {
            $CustomMessage
        } else {
            "Auto-sync: $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')"
        }
        Write-Log "Local changes detected, committing: $msg" "Yellow"
        git commit -m $msg
    } else {
        Write-Log "Working tree clean (no new local changes)." "DarkGray"
    }

    $hasHead = $true
    try {
        git rev-parse --verify HEAD 2>$null | Out-Null
    } catch {
        $hasHead = $false
    }
    if (-not $hasHead) {
        Write-Log "No commits yet, skipping push." "DarkGray"
        return
    }

    Write-Log "Fetching remote origin/$Branch..." "Cyan"
    $prevPref = $ErrorActionPreference
    $ErrorActionPreference = "Continue"
    git fetch origin $Branch 2>$null
    $remoteExists = ($LASTEXITCODE -eq 0)

    if ($remoteExists) {
        git pull --rebase --autostash origin $Branch
        if ($LASTEXITCODE -ne 0) {
            Write-Log "Rebase conflict or unrelated history detected; retrying merge preferring local files..." "Yellow"
            git rebase --abort 2>$null
            git merge --allow-unrelated-histories --no-edit -X ours "origin/$Branch"
            if ($LASTEXITCODE -ne 0) {
                Write-Log "Add/add conflict detected; applying ours merge strategy to keep all local files..." "Yellow"
                git merge --abort 2>$null
                git merge --allow-unrelated-histories --no-edit -s ours "origin/$Branch"
                if ($LASTEXITCODE -ne 0) {
                    $ErrorActionPreference = $prevPref
                    Write-Log "Automatic merge failed. Run 'git status' to resolve conflicts manually." "Red"
                    return
                }
            }
        }
    }

    Write-Log "Pushing to GitHub ($Branch)..." "Cyan"
    git push -u origin $Branch
    $pushCode = $LASTEXITCODE
    $ErrorActionPreference = $prevPref

    if ($pushCode -eq 0) {
        $remoteNow = (git remote get-url origin 2>$null).Trim()
        Write-Log "Sync succeeded! Pushed to $remoteNow" "Green"
    } else {
        Write-Log "Push failed (exit code $pushCode). If this is your first push, complete GitHub sign-in in the popup window." "Red"
    }
}

if (-not $Watch) {
    Invoke-Sync -CustomMessage $CommitMessage
    exit 0
}

Write-Log "Auto-sync watcher started (debounce: ${DebounceSeconds}s, press Ctrl+C to stop)..." "Green"
Invoke-Sync -CustomMessage $CommitMessage

$watcher = New-Object System.IO.FileSystemWatcher
$watcher.Path = $ProjectDir
$watcher.IncludeSubdirectories = $true
$watcher.NotifyFilter = [System.IO.NotifyFilters]::FileName -bor `
                        [System.IO.NotifyFilters]::DirectoryName -bor `
                        [System.IO.NotifyFilters]::LastWrite
$watcher.EnableRaisingEvents = $true

$sourcePrefix = "GitHubAutoSync_"
Register-ObjectEvent -InputObject $watcher -EventName Changed -SourceIdentifier "${sourcePrefix}Changed" | Out-Null
Register-ObjectEvent -InputObject $watcher -EventName Created -SourceIdentifier "${sourcePrefix}Created" | Out-Null
Register-ObjectEvent -InputObject $watcher -EventName Deleted -SourceIdentifier "${sourcePrefix}Deleted" | Out-Null
Register-ObjectEvent -InputObject $watcher -EventName Renamed -SourceIdentifier "${sourcePrefix}Renamed" | Out-Null

$pendingSync = $false
$lastChangeTime = Get-Date

try {
    while ($true) {
        $ev = Wait-Event -Timeout 1
        if ($null -ne $ev) {
            $fullPath = $ev.SourceEventArgs.FullPath
            Remove-Event -EventIdentifier $ev.EventIdentifier -ErrorAction SilentlyContinue

            if ($fullPath -and
                ($fullPath -notmatch '[\\/]\.git([\\/]|$)') -and
                ($fullPath -notmatch '\.(tmp|log|swp|swo)$')) {
                $pendingSync = $true
                $lastChangeTime = Get-Date
                Write-Log "Change detected: $fullPath" "DarkCyan"
            }
        }

        if ($pendingSync -and (((Get-Date) - $lastChangeTime).TotalSeconds -ge $DebounceSeconds)) {
            $pendingSync = $false
            Invoke-Sync
        }
    }
} finally {
    Get-EventSubscriber | Where-Object { $_.SourceIdentifier -like "${sourcePrefix}*" } | Unregister-Event
    $watcher.Dispose()
    Write-Log "Auto-sync watcher stopped." "Yellow"
}
