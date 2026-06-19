param(
    [Parameter(Position = 0)]
    [ValidateSet("up", "down", "restart", "build", "logs", "ps", "config", "tools", "clean")]
    [string]$Command = "ps",

    [Parameter(Position = 1, ValueFromRemainingArguments = $true)]
    [string[]]$ExtraArgs
)

$ErrorActionPreference = "Stop"

$ProjectRoot = Resolve-Path (Join-Path $PSScriptRoot "..\..")
Set-Location $ProjectRoot

$ExtraArgs = @($ExtraArgs | Where-Object { -not [string]::IsNullOrWhiteSpace($_) })

function Invoke-Compose {
    param(
        [Parameter(Mandatory = $true)]
        [string[]]$Arguments
    )

    docker compose @Arguments
}

switch ($Command) {
    "up" {
        Invoke-Compose -Arguments (@("up", "--build", "-d") + $ExtraArgs)
    }
    "down" {
        Invoke-Compose -Arguments (@("down") + $ExtraArgs)
    }
    "restart" {
        Invoke-Compose -Arguments (@("restart") + $ExtraArgs)
    }
    "build" {
        Invoke-Compose -Arguments (@("build") + $ExtraArgs)
    }
    "logs" {
        if ($ExtraArgs.Count -eq 0) {
            Invoke-Compose -Arguments @("logs", "-f", "--tail=100")
        } else {
            Invoke-Compose -Arguments (@("logs", "-f", "--tail=100") + $ExtraArgs)
        }
    }
    "ps" {
        Invoke-Compose -Arguments (@("ps", "-a") + $ExtraArgs)
    }
    "config" {
        Invoke-Compose -Arguments (@("config") + $ExtraArgs)
    }
    "tools" {
        Invoke-Compose -Arguments (@("--profile", "tools", "up", "-d", "adminer") + $ExtraArgs)
    }
    "clean" {
        Invoke-Compose -Arguments (@("down", "--remove-orphans", "--volumes") + $ExtraArgs)
    }
}
