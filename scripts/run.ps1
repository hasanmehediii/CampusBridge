$ErrorActionPreference = 'Stop'

if (-not (Get-Command docker -CommandType Application -ErrorAction SilentlyContinue)) {
    throw 'Install Docker with Compose and make sure the docker command is on your PATH.'
}

docker compose version --short | Out-Null
if ($LASTEXITCODE -ne 0) {
    throw 'Docker Compose is required. Install or update Docker Desktop or the Docker Compose plugin.'
}

docker info --format '{{.ServerVersion}}' | Out-Null
if ($LASTEXITCODE -ne 0) {
    throw 'Start Docker Desktop or the Docker Engine, then run this script again.'
}

Push-Location -LiteralPath (Join-Path $PSScriptRoot '..')
try {
    if (-not (Test-Path -LiteralPath '.env') -and -not $env:POSTGRES_PASSWORD) {
        $template = Get-Content -LiteralPath '.env.example' -Raw
        $password = [Guid]::NewGuid().ToString('N')
        $adminPassword = [Guid]::NewGuid().ToString('N')
        $demoPassword = [Guid]::NewGuid().ToString('N')
        $settings = $template.Replace(
            'POSTGRES_PASSWORD=replace_with_local_secret',
            "POSTGRES_PASSWORD=$password"
        ).Replace(
            'CAMPUSBRIDGE_ADMIN_EMAIL=',
            'CAMPUSBRIDGE_ADMIN_EMAIL=admin@campusbridge.local'
        ).Replace(
            'CAMPUSBRIDGE_ADMIN_PASSWORD=',
            "CAMPUSBRIDGE_ADMIN_PASSWORD=$adminPassword"
        ).Replace(
            'DEMO_PASSWORD=',
            "DEMO_PASSWORD=$demoPassword"
        )
        New-Item -Path '.env' -ItemType File -Value $settings | Out-Null
        Write-Host 'Created .env with a generated local database password and admin account.'
        Write-Host 'Admin sign-in: admin@campusbridge.local (password is CAMPUSBRIDGE_ADMIN_PASSWORD in .env)'
        Write-Host 'Demo accounts are off. Set DEMO_SEED_ENABLED=true in .env to create them (password is DEMO_PASSWORD).'
    }

    docker compose up --build --wait --wait-timeout 120
    if ($LASTEXITCODE -ne 0) {
        throw 'CampusBridge failed to start. From the repository root, run docker compose ps and docker compose logs for details.'
    }

    $gatewayAddress = docker compose port gateway 80
    if ($LASTEXITCODE -ne 0 -or -not $gatewayAddress) {
        throw 'Docker Compose could not report the CampusBridge gateway address.'
    }
    Write-Host "CampusBridge is running at http://$gatewayAddress"
}
finally {
    Pop-Location
}
