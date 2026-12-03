param(
  [int]$Port = 8090,
  [switch]$NoBrowser
)

$ErrorActionPreference = "Stop"
$root = $PSScriptRoot
$publicDir = Join-Path $root "public"
$updater = Join-Path $root "scripts\update-news.ps1"
$feedJson = Join-Path $publicDir "data\news-feed.json"
$postsJson = Join-Path $root "data-posts.json"

Write-Host "[Prohor] Running initial Kolkata news & live market sync..."
try { & $updater -RootDir $root } catch { Write-Warning "Initial sync warning: $_" }

$listener = New-Object System.Net.HttpListener
$prefix = "http://localhost:$Port/"
$listener.Prefixes.Add($prefix)
$listener.Start()

Write-Host "[Prohor] Server running at $prefix (Ctrl+C to stop)"
if (-not $NoBrowser) { Start-Process $prefix }

$mimeTypes = @{
  ".html" = "text/html; charset=utf-8"; ".css" = "text/css; charset=utf-8"
  ".js" = "application/javascript; charset=utf-8"; ".json" = "application/json; charset=utf-8"
  ".svg" = "image/svg+xml"; ".png" = "image/png"; ".jpg" = "image/jpeg"; ".ico" = "image/x-icon"
}

$lastSync = Get-Date
$pendingTask = $listener.GetContextAsync()

try {
  while ($listener.IsListening) {
    if ($pendingTask.Wait(1000)) {
      $ctx = $pendingTask.Result
      $pendingTask = $listener.GetContextAsync()
      $req = $ctx.Request; $res = $ctx.Response; $path = $req.Url.AbsolutePath

      try {
        if ($path -eq "/api/news" -or ($path -eq "/api/refresh" -and $req.HttpMethod -eq "POST")) {
          if ($path -eq "/api/refresh") { & $updater -RootDir $root | Out-Null; $lastSync = Get-Date }
          $feedObj = Get-Content -Raw -Encoding UTF8 $feedJson | ConvertFrom-Json
          if (Test-Path $postsJson) {
            $posts = @(Get-Content -Raw -Encoding UTF8 $postsJson | ConvertFrom-Json)
            $feedObj.items = @($posts) + @($feedObj.items)
          }
          $bytes = [System.Text.Encoding]::UTF8.GetBytes(($feedObj | ConvertTo-Json -Depth 8))
          $res.ContentType = "application/json; charset=utf-8"; $res.AddHeader("Cache-Control", "no-store")
          $res.OutputStream.Write($bytes, 0, $bytes.Length)
        }
        elseif ($path -eq "/api/markets") {
          $feedObj = Get-Content -Raw -Encoding UTF8 $feedJson | ConvertFrom-Json
          $bytes = [System.Text.Encoding]::UTF8.GetBytes(($feedObj.markets | ConvertTo-Json -Depth 8))
          $res.ContentType = "application/json; charset=utf-8"; $res.AddHeader("Cache-Control", "no-store")
          $res.OutputStream.Write($bytes, 0, $bytes.Length)
        }
        elseif ($path -eq "/api/posts" -and $req.HttpMethod -eq "POST") {
          $sr = New-Object System.IO.StreamReader($req.InputStream, [System.Text.Encoding]::UTF8)
          $body = $sr.ReadToEnd() | ConvertFrom-Json
          $post = [pscustomobject]@{
            id = "user_" + ([DateTimeOffset]::Now.ToUnixTimeMilliseconds()); cat = $body.cat; kind = $body.kind
            title = $body.title; dek = $body.dek; body = $body.body; by = $body.by; source = "আপনার প্রকাশনা"
            tag = $body.tag; url = ""; ts = [int64]$body.ts; hot = $true; isLive = $false
          }
          $posts = if (Test-Path $postsJson) { @(Get-Content -Raw -Encoding UTF8 $postsJson | ConvertFrom-Json) } else { @() }
          $posts = @($post) + @($posts)
          [System.IO.File]::WriteAllText($postsJson, ($posts | ConvertTo-Json -Depth 5), (New-Object System.Text.UTF8Encoding($false)))
          $res.StatusCode = 201
          $bytes = [System.Text.Encoding]::UTF8.GetBytes(($post | ConvertTo-Json -Depth 5))
          $res.ContentType = "application/json; charset=utf-8"; $res.OutputStream.Write($bytes, 0, $bytes.Length)
        }
        elseif ($path.StartsWith("/api/posts/") -and $req.HttpMethod -eq "DELETE") {
          $id = $path.Substring("/api/posts/".Length)
          if (Test-Path $postsJson) {
            $posts = @(Get-Content -Raw -Encoding UTF8 $postsJson | ConvertFrom-Json | Where-Object { $_.id -ne $id })
            [System.IO.File]::WriteAllText($postsJson, ($posts | ConvertTo-Json -Depth 5), (New-Object System.Text.UTF8Encoding($false)))
          }
          $bytes = [System.Text.Encoding]::UTF8.GetBytes('{"ok":true}')
          $res.ContentType = "application/json; charset=utf-8"; $res.OutputStream.Write($bytes, 0, $bytes.Length)
        }
        else {
          if ($path -eq "/") { $path = "/index.html" }
          $relPath = $path.TrimStart("/").Replace("/", "\")
          $fullPath = [System.IO.Path]::GetFullPath((Join-Path $publicDir $relPath))
          if (-not $fullPath.StartsWith($publicDir, [System.StringComparison]::OrdinalIgnoreCase) -or -not (Test-Path $fullPath -PathType Leaf)) {
            $res.StatusCode = 404
            $err = [System.Text.Encoding]::UTF8.GetBytes("404 Not Found")
            $res.OutputStream.Write($err, 0, $err.Length)
          } else {
            $ext = [System.IO.Path]::GetExtension($fullPath).ToLowerInvariant()
            $res.ContentType = if ($mimeTypes.ContainsKey($ext)) { $mimeTypes[$ext] } else { "application/octet-stream" }
            $res.AddHeader("Cache-Control", "no-store")
            $bytes = [System.IO.File]::ReadAllBytes($fullPath)
            $res.OutputStream.Write($bytes, 0, $bytes.Length)
          }
        }
      } catch {
        $res.StatusCode = 500
        $err = [System.Text.Encoding]::UTF8.GetBytes("Server error: $($_.Exception.Message)")
        $res.OutputStream.Write($err, 0, $err.Length)
      } finally { $res.OutputStream.Close() }
    }

    if (((Get-Date) - $lastSync).TotalMinutes -ge 60) {
      try { & $updater -RootDir $root; $lastSync = Get-Date } catch {}
    }
  }
} finally { $listener.Stop(); $listener.Close() }
