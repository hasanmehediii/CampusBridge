param(
    [switch]$ContentOnly
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$jar = Join-Path $root 'backend/target/campusbridge.jar'
if (-not (Test-Path -LiteralPath $jar)) {
    throw 'Build backend/target/campusbridge.jar first with mvnw.cmd -DskipTests package from backend.'
}

function Read-EnvFile([string]$path) {
    $settings = @{}
    foreach ($line in Get-Content -LiteralPath $path) {
        if ($line -match '^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*?)\s*$') {
            $settings[$Matches[1]] = $Matches[2].Trim('"', "'")
        }
    }
    return $settings
}

function New-SeedSecret {
    $bytes = New-Object byte[] 32
    $random = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    try { $random.GetBytes($bytes) } finally { $random.Dispose() }
    return [Convert]::ToBase64String($bytes)
}

$settings = Read-EnvFile (Join-Path $root '.env')
foreach ($key in 'POSTGRES_URL', 'MONGODB_URL') {
    if ([string]::IsNullOrWhiteSpace($settings[$key])) {
        throw "Set $key in the repository .env before seeding."
    }
}

$environment = @{
    SPRING_PROFILES_ACTIVE = 'cloud,cloud-seed'
    POSTGRES_URL = $settings['POSTGRES_URL']
    POSTGRES_DIRECT_URL = $settings['POSTGRES_DIRECT_URL']
    MONGODB_URL = $settings['MONGODB_URL']
    CV_MONGODB_DATABASE = if ($settings['CV_MONGODB_DATABASE']) { $settings['CV_MONGODB_DATABASE'] } else { 'campusbridge_cvs' }
    CONTENT_SEED_ENABLED = 'true'
    DEMO_SEED_ENABLED = 'false'
    DEMO_PASSWORD = $null
    CAMPUSBRIDGE_ADMIN_EMAIL = $null
    CAMPUSBRIDGE_ADMIN_PASSWORD = $null
    JUDGE_ENABLED = 'false'
    DEBUG = 'false'
}

if (-not $ContentOnly) {
    $credentialsPath = Join-Path $root '.env.cloud-seed.local'
    if (-not (Test-Path -LiteralPath $credentialsPath)) {
        $adminId = [Guid]::NewGuid().ToString('N').Substring(0, 12)
        $credentials = @(
            "CAMPUSBRIDGE_ADMIN_EMAIL=admin-$adminId@cloud.campusbridge.local"
            "CAMPUSBRIDGE_ADMIN_PASSWORD=$(New-SeedSecret)"
            "DEMO_PASSWORD=$(New-SeedSecret)"
        )
        [IO.File]::WriteAllLines($credentialsPath, $credentials)
        Write-Host 'Generated private seed credentials in .env.cloud-seed.local.'
    }
    $credentials = Read-EnvFile $credentialsPath
    foreach ($key in 'CAMPUSBRIDGE_ADMIN_EMAIL', 'CAMPUSBRIDGE_ADMIN_PASSWORD', 'DEMO_PASSWORD') {
        if ([string]::IsNullOrWhiteSpace($credentials[$key])) {
            throw "Set $key in .env.cloud-seed.local before seeding demo accounts."
        }
        $environment[$key] = $credentials[$key]
    }
    $environment['DEMO_SEED_ENABLED'] = 'true'
}

$previous = @{}
try {
    foreach ($key in $environment.Keys) {
        $previous[$key] = [Environment]::GetEnvironmentVariable($key, 'Process')
        [Environment]::SetEnvironmentVariable($key, $environment[$key], 'Process')
    }
    & java -jar $jar
    if ($LASTEXITCODE -ne 0) {
        throw "Cloud seed exited with code $LASTEXITCODE. Review the import log before retrying."
    }
} finally {
    foreach ($key in $previous.Keys) {
        [Environment]::SetEnvironmentVariable($key, $previous[$key], 'Process')
    }
}
