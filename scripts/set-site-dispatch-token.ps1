<#
.SYNOPSIS
    Prompts for SITE_DISPATCH_TOKEN (never saved to disk) and sets it on all non-archived
    prophetzopu repositories except prophetzopu/prophetzopu.github.io.
#>

$ErrorActionPreference = "Stop"

$Owner = "prophetzopu"
$SiteRepo = "prophetzopu/prophetzopu.github.io"
$SecretName = "SITE_DISPATCH_TOKEN"

$secureToken = Read-Host "Enter $SecretName (input hidden)" -AsSecureString
$bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secureToken)
$plainToken = $null

try {
    $plainToken = [Runtime.InteropServices.Marshal]::PtrToStringAuto($bstr)

    if ([string]::IsNullOrWhiteSpace($plainToken)) {
        Write-Error "No token provided. Aborting."
        exit 1
    }

    Write-Host "Fetching active (non-archived) repositories for $Owner..."
    $repos = gh repo list $Owner --no-archived --limit 200 --json nameWithOwner --jq '.[].nameWithOwner' |
        Where-Object { $_ -and $_ -ne $SiteRepo }

    if (-not $repos) {
        Write-Host "No matching repositories found."
        exit 0
    }

    $lastChoice = "N"
    foreach ($repo in $repos) {
        $hint = if ($lastChoice -eq "Y") { "Y/n" } else { "y/N" }
        $answer = Read-Host "Set ${SecretName} on ${repo}? (${hint})"
        if ([string]::IsNullOrWhiteSpace($answer)) {
            $answer = $lastChoice
        }

        if ($answer -in @("y", "Y", "yes", "YES")) {
            $lastChoice = "Y"
            Write-Host "Setting ${SecretName} on ${repo}..."
            $plainToken | gh secret set $SecretName --repo $repo
        }
        else {
            $lastChoice = "N"
            Write-Host "Skipped ${repo}."
        }
    }

    Write-Host "`nDone."
}
finally {
    if ($bstr -ne [IntPtr]::Zero) {
        [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
    }
    $plainToken = $null
    $secureToken.Dispose()
}
