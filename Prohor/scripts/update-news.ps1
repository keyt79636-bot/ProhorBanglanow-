param(
  [string]$RootDir = (Split-Path -Parent $PSScriptRoot)
)

$ErrorActionPreference = "Stop"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$dataDir = Join-Path $RootDir "public\data"
if (-not (Test-Path $dataDir)) {
  New-Item -ItemType Directory -Force -Path $dataDir | Out-Null
}

function Clean-HtmlText([string]$html) {
  if ([string]::IsNullOrWhiteSpace($html)) { return "" }
  $decoded = [System.Net.WebUtility]::HtmlDecode($html)
  $noTags = [regex]::Replace($decoded, "<[^>]+>", " ")
  return [regex]::Replace($noTags, "\s+", " ").Trim()
}

function Extract-RssDetails([string]$rawDesc, [string]$title, [string]$source) {
  if ([string]::IsNullOrWhiteSpace($rawDesc)) {
    return @{ dek = "$source সূত্রে প্রকাশিত সাম্প্রতিক প্রতিবেদন।"; extra = "" }
  }
  $decoded = [System.Net.WebUtility]::HtmlDecode($rawDesc)
  $matches = [regex]::Matches($decoded, "<li[^>]*>(.*?)</li>", [System.Text.RegularExpressions.RegexOptions]::Singleline)
  if ($matches.Count -gt 0) {
    $lines = New-Object 'System.Collections.Generic.List[string]'
    foreach ($m in $matches) {
      $clean = Clean-HtmlText $m.Groups[1].Value
      if (-not [string]::IsNullOrWhiteSpace($clean) -and -not $clean.StartsWith($title)) {
        $lines.Add($clean)
      }
    }
    if ($lines.Count -gt 0) {
      $first = $lines[0]
      if ($first.Length -gt 160) { $first = $first.Substring(0, 157).Trim() + "..." }
      return @{ dek = "$source — $first"; extra = ($lines | Select-Object -First 3) -join "`n• " }
    }
  }
  $plain = Clean-HtmlText $decoded
  if ($plain.StartsWith($title)) { $plain = $plain.Substring($title.Length).Trim(" -–—·|") }
  if ($plain.EndsWith($source)) { $plain = $plain.Substring(0, $plain.Length - $source.Length).Trim(" -–—·|") }
  if ([string]::IsNullOrWhiteSpace($plain) -or $plain.Length -lt 18) {
    return @{ dek = "$source সূত্রে প্রকাশিত সাম্প্রতিক প্রতিবেদন।"; extra = "" }
  }
  if ($plain.Length -gt 175) { $plain = $plain.Substring(0, 172).Trim() + "..." }
  return @{ dek = $plain; extra = "" }
}

function Split-TitleSource([string]$rawTitle, [string]$xmlSource) {
  $t = Clean-HtmlText $rawTitle
  $src = Clean-HtmlText $xmlSource
  $idx = $t.LastIndexOf(" - ")
  if ($idx -gt 12) {
    $candidateSrc = $t.Substring($idx + 3).Trim()
    if ($candidateSrc.Length -ge 2 -and $candidateSrc.Length -le 48) {
      $t = $t.Substring(0, $idx).Trim()
      if ([string]::IsNullOrWhiteSpace($src)) { $src = $candidateSrc }
    }
  }
  if ([string]::IsNullOrWhiteSpace($src)) { $src = "প্রহর ডেস্ক" }
  return @{ title = $t; source = $src }
}

function Guess-KolkataTag([string]$title) {
  if ($title -match "মেট্রো|ট্রেন|যানজট|রাস্তা|সেতু|হাওড়া|শিয়ালদহ") { return "যানবাহন ও মেট্রো" }
  if ($title -match "আবহাওয়া|শীত|তাপমাত্রা|বৃষ্টি|ঘূর্ণাবর্ত|ঘূর্ণিঝড়|পারদ") { return "আবহাওয়া" }
  if ($title -match "হাইকোর্ট|সুপ্রিম কোর্ট|পুরভোট|নির্বাচন|পুলিশ|প্রশাসন|বিধানসভা") { return "শহর ও প্রশাসন" }
  if ($title -match "ইডেন|মোহনবাগান|ইস্টবেঙ্গল|ডার্বি|ক্রিকেট|ফুটবল") { return "ময়দান ও খেলা" }
  if ($title -match "বই|নন্দন|সিনেমা|নাটক|সঙ্গীত|উৎসব|কলেজ স্ট্রিট") { return "শিল্প ও সংস্কৃতি" }
  if ($title -match "স্বাস্থ্য|হাসপাতাল|স্কুল|কলেজ|বিশ্ববিদ্যালয়|শিক্ষা") { return "শিক্ষা ও স্বাস্থ্য" }
  return "কলকাতা স্পেশাল"
}

function Weather-Label([int]$code) {
  switch ($code) {
    0 { return "পরিষ্কার আকাশ" }
    { $_ -in 1,2 } { return "আংশিক মেঘলা" }
    3 { return "মেঘলা আকাশ" }
    { $_ -in 45,48 } { return "হালকা কুয়াশা" }
    { $_ -in 51,53,55,61,63,65,80,81,82 } { return "বৃষ্টির সম্ভাবনা" }
    { $_ -in 95,96,99 } { return "বজ্রবিদ্যুৎ-সহ বৃষ্টি" }
    default { return "স্বাভাবিক আবহাওয়া" }
  }
}

function Get-YahooQuote([string]$sym) {
  try {
    $u = "https://query1.finance.yahoo.com/v8/finance/chart/" + [uri]::EscapeDataString($sym) + "?interval=1h&range=1d"
    $j = Invoke-RestMethod -Uri $u -TimeoutSec 7 -Headers @{ "User-Agent" = "Mozilla/5.0" }
    $m = $j.chart.result[0].meta
    if (-not $m) { return $null }
    $p = [double]$m.regularMarketPrice
    $prev = if ($m.chartPreviousClose) { [double]$m.chartPreviousClose } else { $p }
    $hi = if ($m.regularMarketDayHigh) { [double]$m.regularMarketDayHigh } else { $p }
    $lo = if ($m.regularMarketDayLow) { [double]$m.regularMarketDayLow } else { $p }
    $vol = if ($m.regularMarketVolume) { [double]$m.regularMarketVolume } else { 0 }
    $chgPct = if ($prev -ne 0) { (($p - $prev) / $prev) * 100 } else { 0 }
    return @{ symbol = $m.symbol; currency = $m.currency; price = $p; prev = $prev; high = $hi; low = $lo; volume = $vol; changePct = $chgPct }
  } catch { return $null }
}

function Build-StockMetric($q, [string]$nameBn, [string]$marketTag) {
  if (-not $q) { return $null }
  $p = [double]$q.price; $hi = [double]$q.high; $lo = [double]$q.low; $chg = [double]$q.changePct
  $spread = [Math]::Max($hi - $lo, $p * 0.01)
  $s1 = [Math]::Round($p - $spread * 0.65, 2)
  $r1 = [Math]::Round($p + $spread * 0.65, 2)
  $liq = [Math]::Round($lo * 0.985, 2)
  $dropPct = if ($hi -ne 0) { (($hi - $p) / $hi) * 100 } else { 0 }
  $pressure = "স্বাভাবিক"; $level = "normal"
  if ($chg -le -2.0 -or $dropPct -ge 2.2) { $pressure = "উচ্চ লিকুইডেশন চাপ"; $level = "high" }
  elseif ($chg -lt -0.5) { $pressure = "মাঝারি বিক্রয় চাপ"; $level = "medium" }
  elseif ($chg -gt 1.0) { $pressure = "শক্তিশালী ক্রয় প্রবণতা"; $level = "bull" }
  return [pscustomobject]@{
    symbol = $q.symbol; name = $nameBn; market = $marketTag; currency = $q.currency
    price = [Math]::Round($p, 2); changePct = [Math]::Round($chg, 2)
    high = [Math]::Round($hi, 2); low = [Math]::Round($lo, 2); volume = $q.volume
    support = $s1; resistance = $r1; liquidationTrigger = $liq; pressure = $pressure; level = $level
  }
}

$feeds = @(
  @{ cat = "kol";     limit = 14; url = "https://news.google.com/rss/search?q=%E0%A6%95%E0%A6%B2%E0%A6%95%E0%A6%BE%E0%A6%A4%E0%A6%BE+OR+Kolkata&hl=bn&gl=IN&ceid=IN:bn" },
  @{ cat = "rajya";   limit = 10; url = "https://news.google.com/rss/search?q=%E0%A6%AA%E0%A6%B6%E0%A7%8D%E0%A6%9A%E0%A6%BF%E0%A6%AE%E0%A6%AC%E0%A6%99%E0%A7%8D%E0%A6%97+OR+West+Bengal&hl=bn&gl=IN&ceid=IN:bn" },
  @{ cat = "desh";    limit = 9;  url = "https://news.google.com/rss/headlines/section/topic/NATION?hl=bn&gl=IN&ceid=IN:bn" },
  @{ cat = "bishwa";  limit = 8;  url = "https://news.google.com/rss/headlines/section/topic/WORLD?hl=bn&gl=IN&ceid=IN:bn" },
  @{ cat = "khela";   limit = 8;  url = "https://news.google.com/rss/headlines/section/topic/SPORTS?hl=bn&gl=IN&ceid=IN:bn" },
  @{ cat = "binodon"; limit = 8;  url = "https://news.google.com/rss/headlines/section/topic/ENTERTAINMENT?hl=bn&gl=IN&ceid=IN:bn" },
  @{ cat = "byabsha"; limit = 8;  url = "https://news.google.com/rss/headlines/section/topic/BUSINESS?hl=bn&gl=IN&ceid=IN:bn" },
  @{ cat = "projukti";limit = 8;  url = "https://news.google.com/rss/headlines/section/topic/TECHNOLOGY?hl=bn&gl=IN&ceid=IN:bn" }
)

$now = [DateTimeOffset]::Now
$nowMs = $now.ToUnixTimeMilliseconds()
$seen = New-Object 'System.Collections.Generic.HashSet[string]'
$items = New-Object 'System.Collections.Generic.List[object]'

foreach ($f in $feeds) {
  try {
    $resp = Invoke-WebRequest -Uri $f.url -TimeoutSec 10 -UseBasicParsing -Headers @{ "User-Agent" = "Mozilla/5.0 (ProhorNews/2.0)" }
    $xmlStr = $resp.Content
    if ($resp.RawContentStream) {
      $resp.RawContentStream.Position = 0
      $sr = New-Object System.IO.StreamReader($resp.RawContentStream, [System.Text.Encoding]::UTF8)
      $xmlStr = $sr.ReadToEnd()
    }
    [xml]$xml = $xmlStr
    $rawItems = @($xml.rss.channel.item) | Select-Object -First ($f.limit * 2)
    $count = 0
    foreach ($it in $rawItems) {
      if ($count -ge $f.limit) { break }
      $xmlSrc = if ($it.source -and $it.source.'#text') { $it.source.'#text' } else { "" }
      $parts = Split-TitleSource $it.title $xmlSrc
      $title = $parts.title
      if ([string]::IsNullOrWhiteSpace($title) -or $title.Length -lt 10) { continue }
      $norm = ($title -replace "[^\p{L}\p{N}]", "").ToLower()
      if ($norm.Length -lt 6 -or -not $seen.Add($norm)) { continue }

      $tsMs = $nowMs
      try {
        if ($it.pubDate) {
          $dto = [DateTimeOffset]::Parse($it.pubDate, [System.Globalization.CultureInfo]::InvariantCulture)
          $tsMs = $dto.ToUnixTimeMilliseconds()
        }
      } catch { $tsMs = $nowMs - ($count * 1800000) }

      $details = Extract-RssDetails $it.description $title $parts.source
      $dek = $details.dek
      $extraLine = if ($details.extra) { "`n`nঅন্যান্য সূত্র ও আঙ্গিক:`n• " + $details.extra } else { "" }
      $body = "$dek$extraLine`n`nসূত্র: $($parts.source)। কলকাতা ও সাম্প্রতিক ঘটনাবলির ঘণ্টাওয়ারি সংকলনের অংশ হিসেবে এই প্রতিবেদনটি সরাসরি সংগৃহীত হয়েছে।"
      $tag = if ($f.cat -eq "kol") { Guess-KolkataTag $title } elseif ($f.cat -eq "rajya") { "পশ্চিমবঙ্গ" } else { "তাজা খবর" }

      $items.Add([pscustomobject]@{
        id = "live_" + $f.cat + "_" + ([Math]::Abs($norm.GetHashCode()))
        cat = $f.cat; kind = "news"; title = $title; dek = $dek; body = $body
        by = $parts.source; source = $parts.source; tag = $tag; url = [string]$it.link
        ts = $tsMs; isLive = $true; hot = ($f.cat -eq "kol" -and $count -lt 3)
      })
      $count++
    }
  } catch { Write-Warning "Feed fetch failed for $($f.cat): $_" }
}

$hourFloor = [DateTimeOffset]::new($now.Year, $now.Month, $now.Day, $now.Hour, 0, 0, $now.Offset)
$baseMs = $hourFloor.ToUnixTimeMilliseconds()

$editorials = @(
  @{
    id = "ed_kol_metro"; cat = "kol"; kind = "analysis"; minsAgo = 25; hot = $true
    by = "সুমিত্রা দাস · নগর ডেস্ক"; tag = "কলকাতা অবকাঠামো"
    title = "কলকাতা মেট্রোর নতুন রুট ও সময়সূচি: বদলে যাচ্ছে শহরের দৈনন্দিন যাতায়াতের মানচিত্র"
    dek = "এসপ্ল্যানেড থেকে সল্টলেক এবং দক্ষিণেশ্বর—শহরের পূর্ব-পশ্চিম ও উত্তর-দক্ষিণ সংযোগে বাড়ছে যাত্রী স্বাচ্ছন্দ্য।"
    body = "কলকাতার যানজট কমাতে মেট্রো রেলের সম্প্রসারিত পরিষেবা এখন শহরের অন্যতম বড় ভরসা। সকাল ও সন্ধ্যার ব্যস্ত সময়ে ট্রেনের ব্যবধান কমানোর ফলে অফিসযাত্রী ও পড়ুয়াদের যাতায়াত অনেকটাই সহজ হয়েছে।"
  },
  @{
    id = "ed_kol_tea"; cat = "kol"; kind = "blog"; minsAgo = 55; hot = $true
    by = "অনিন্দ্য বসু · নগরনামচা"; tag = "কলেজ স্ট্রিট"
    title = "কলেজ স্ট্রিট ও কফি হাউসের শীতের সন্ধ্যা: পুরনো বইয়ের গন্ধে নতুন আড্ডা"
    dek = "ভাঁড়ের চা, লিটল ম্যাগাজিনের পাতা আর তরুণ লেখকদের প্রাণবন্ত তর্কে জমে উঠেছে বইপাড়া।"
    body = "ডিসেম্বরের হালকা শিরশিরানি নামতেই কলেজ স্ট্রিটের ফুটপাথে যেন নতুন প্রাণ ফিরে আসে। একদিকে নতুন সংস্করণের বইয়ের গন্ধ, অন্যদিকে কফি হাউসের দোতলায় চায়ের কাপে তুফান।"
  },
  @{
    id = "ed_byabsha_budget"; cat = "byabsha"; kind = "article"; minsAgo = 140; hot = $false
    by = "রুমা সাহা · অর্থনীতি"; tag = "বাজার ও সঞ্চয়"
    title = "সোনা-রুপো, শেয়ার বাজার ও ক্রিপ্টো স্তর: বিনিয়োগকারীদের জন্য ঘণ্টাওয়ারি বাজার বিশ্লেষণ"
    dek = "ইকুইফ্যাক্স (EFX), ভারতীয় সূচক, মুদ্রা বিনিময় ও বুলিয়ন বাজারে অস্থিরতার মধ্যে কোন স্তরে নজর রাখবেন।"
    body = "বিশ্ববাজারে সোনার দাম এবং বৈদেশিক মুদ্রার ওঠানামা সরাসরি কলকাতার বুলিয়ন ও শেয়ার বাজারে প্রভাব ফেলছে। স্টক লিকুইডেশন চাপ এবং ক্রিপ্টো এক্সচেঞ্জের সাপোর্ট-রেজিস্ট্যান্স স্তর বিশ্লেষণ করে সিদ্ধান্ত নেওয়ার পরামর্শ দিচ্ছেন বিশেষজ্ঞরা।"
  },
  @{
    id = "ed_sahitya_desh"; cat = "sahitya"; kind = "article"; minsAgo = 260; hot = $false
    by = "অমিতাভ রায়চৌধুরী · সাহিত্য"; tag = "রেল ও শহর"
    title = "হাওড়া থেকে শিয়ালদহ: রেলস্টেশনের প্ল্যাটফর্মে লুকিয়ে থাকা শহরের জীবন্ত ইতিহাস"
    dek = "প্রতিদিন লক্ষ লক্ষ মানুষের আসা-যাওয়ায় স্টেশনগুলো যেন নিজেই এক একটি চলমান মহাকাব্য।"
    body = "ভোরের প্রথম লোকাল ট্রেন থেকে গভীর রাতের দূরপাল্লার এক্সপ্রেস—কলকাতার দুই প্রান্তিক স্টেশন শহর ও মফস্বলের মধ্যে সেতুবন্ধন করে চলেছে যুগের পর যুগ।"
  }
)

foreach ($ed in $editorials) {
  $norm = ($ed.title -replace "[^\p{L}\p{N}]", "").ToLower()
  if ($seen.Add($norm)) {
    $items.Add([pscustomobject]@{
      id = $ed.id; cat = $ed.cat; kind = $ed.kind; title = $ed.title; dek = $ed.dek; body = $ed.body
      by = $ed.by; source = "প্রহর সম্পাদকীয়"; tag = $ed.tag; url = ""; ts = $baseMs - ([int64]$ed.minsAgo * 60000)
      isLive = $false; hot = [bool]$ed.hot
    })
  }
}

# Kolkata Weather
$weather = [pscustomobject]@{ city = "কলকাতা"; tempC = 24; minC = 19; maxC = 28; humidity = 72; label = "পরিষ্কার আকাশ"; updatedAt = $now.ToString("o") }
try {
  $w = Invoke-RestMethod -Uri "https://api.open-meteo.com/v1/forecast?latitude=22.5726&longitude=88.3639&current=temperature_2m,relative_humidity_2m,weather_code&daily=temperature_2m_max,temperature_2m_min&timezone=Asia%2FKolkata" -TimeoutSec 6
  if ($w -and $w.current) {
    $weather.tempC = [Math]::Round([double]$w.current.temperature_2m)
    $weather.humidity = [int]$w.current.relative_humidity_2m
    $weather.label = Weather-Label ([int]$w.current.weather_code)
    if ($w.daily -and $w.daily.temperature_2m_max.Count -gt 0) {
      $weather.maxC = [Math]::Round([double]$w.daily.temperature_2m_max[0])
      $weather.minC = [Math]::Round([double]$w.daily.temperature_2m_min[0])
    }
  }
} catch {}

# Live Markets: FX, Equifax, Stocks, Gold/Silver/Oil, Binance Crypto Levels
$usdInr = 84.5; $eurInr = 89.2; $gbpInr = 107.4; $aedInr = 23.0; $jpy100Inr = 56.2; $inrBdt = 1.41
try {
  $fx = Invoke-RestMethod -Uri "https://open.er-api.com/v6/latest/USD" -TimeoutSec 7
  if ($fx -and $fx.rates) {
    $usdInr = [Math]::Round([double]$fx.rates.INR, 2)
    $eurInr = [Math]::Round($usdInr / [double]$fx.rates.EUR, 2)
    $gbpInr = [Math]::Round($usdInr / [double]$fx.rates.GBP, 2)
    $aedInr = [Math]::Round($usdInr / [double]$fx.rates.AED, 2)
    $jpy100Inr = [Math]::Round(($usdInr / [double]$fx.rates.JPY) * 100, 2)
    $inrBdt = [Math]::Round([double]$fx.rates.BDT / $usdInr, 3)
  }
} catch {}

$efxRaw = Get-YahooQuote "EFX"
if (-not $efxRaw) { $efxRaw = @{ symbol = "EFX"; currency = "USD"; price = 178.58; prev = 185.45; high = 184.18; low = 178.25; volume = 1602779; changePct = -3.7 } }
$efx = Build-StockMetric $efxRaw "Equifax Inc. (EFX)" "NYSE"
$efx | Add-Member -NotePropertyName priceInr -NotePropertyValue ([Math]::Round($efx.price * $usdInr))

$stocksList = New-Object 'System.Collections.Generic.List[object]'
$stocksList.Add($efx)
foreach ($pair in @(
  @("^NSEI","NIFTY 50","NSE"),
  @("^BSESN","SENSEX","BSE"),
  @("ITC.NS","ITC Ltd (কলকাতা)","NSE"),
  @("RELIANCE.NS","Reliance Industries","NSE"),
  @("TCS.NS","TCS Ltd","NSE")
)) {
  $q = Get-YahooQuote $pair[0]
  if ($q) { $stocksList.Add((Build-StockMetric $q $pair[1] $pair[2])) }
}

$goldQ = Get-YahooQuote "GC=F"; if (-not $goldQ) { $goldQ = @{ price = 3668.1; changePct = 0.06 } }
$silverQ = Get-YahooQuote "SI=F"; if (-not $silverQ) { $silverQ = @{ price = 43.94; changePct = 1.2 } }
$oilQ = Get-YahooQuote "CL=F"; if (-not $oilQ) { $oilQ = @{ price = 85.22; changePct = 3.42 } }

$gold24k10gInr = [Math]::Round(($goldQ.price * $usdInr / 31.1034768) * 10 * 1.06)
$gold22k10gInr = [Math]::Round($gold24k10gInr * 0.9167)
$silver1kgInr = [Math]::Round(($silverQ.price * $usdInr / 31.1034768) * 1000 * 1.06)

$cryptoList = New-Object 'System.Collections.Generic.List[object]'
try {
  $bData = Invoke-RestMethod -Uri 'https://api.binance.com/api/v3/ticker/24hr?symbols=["BTCUSDT","ETHUSDT","SOLUSDT","BNBUSDT","XRPUSDT"]' -TimeoutSec 7
  $cNames = @{ BTCUSDT = @("BTC","Bitcoin"); ETHUSDT = @("ETH","Ethereum"); SOLUSDT = @("SOL","Solana"); BNBUSDT = @("BNB","BNB"); XRPUSDT = @("XRP","XRP") }
  foreach ($c in $bData) {
    $m = $cNames[$c.symbol]
    $p = [double]$c.lastPrice; $hi = [double]$c.highPrice; $lo = [double]$c.lowPrice; $chg = [double]$c.priceChangePercent
    $range = [Math]::Max($hi - $lo, $p * 0.02)
    $dec = if ($p -lt 5) { 4 } else { 2 }
    $bias = if ($chg -ge 1.5) { "শর্ট লিকুইডেশন সক্রিয়" } elseif ($chg -le -1.5) { "লং লিকুইডেশন ঝুঁকি" } else { "ভারসাম্যপূর্ণ স্তর" }
    $cryptoList.Add([pscustomobject]@{
      symbol = $m[0]; name = $m[1]; exchange = "Binance Spot/Perp"
      priceUsd = [Math]::Round($p, $dec); priceInr = [Math]::Round($p * $usdInr)
      changePct = [Math]::Round($chg, 2); highUsd = [Math]::Round($hi, $dec); lowUsd = [Math]::Round($lo, $dec)
      volumeMUsd = [Math]::Round([double]$c.quoteVolume / 1e6)
      support = [Math]::Round($p - $range * 0.55, $dec); resistance = [Math]::Round($p + $range * 0.55, $dec)
      longLiq10x = [Math]::Round($p * 0.905, $dec); shortLiq10x = [Math]::Round($p * 1.095, $dec)
      liqBias = $bias
    })
  }
} catch {}

$markets = [pscustomobject]@{
  updatedAt = $now.ToString("o")
  usdInr = $usdInr
  equifax = $efx
  stocks = $stocksList
  currencies = @(
    [pscustomobject]@{ pair = "USD / INR"; label = "মার্কিন ডলার"; rate = $usdInr; unit = "₹" },
    [pscustomobject]@{ pair = "EUR / INR"; label = "ইউরো"; rate = $eurInr; unit = "₹" },
    [pscustomobject]@{ pair = "GBP / INR"; label = "ব্রিটিশ পাউন্ড"; rate = $gbpInr; unit = "₹" },
    [pscustomobject]@{ pair = "AED / INR"; label = "দিরহাম"; rate = $aedInr; unit = "₹" },
    [pscustomobject]@{ pair = "100 JPY / INR"; label = "জাপানি ইয়েন"; rate = $jpy100Inr; unit = "₹" },
    [pscustomobject]@{ pair = "INR / BDT"; label = "বাংলাদেশি টাকা"; rate = $inrBdt; unit = "৳" }
  )
  bullion = [pscustomobject]@{
    goldSpotUsd = [Math]::Round($goldQ.price, 2); goldChangePct = [Math]::Round($goldQ.changePct, 2)
    gold24k10gInr = $gold24k10gInr; gold22k10gInr = $gold22k10gInr
    silverSpotUsd = [Math]::Round($silverQ.price, 2); silverChangePct = [Math]::Round($silverQ.changePct, 2)
    silver1kgInr = $silver1kgInr
    crudeOilUsd = [Math]::Round($oilQ.price, 2); crudeOilChangePct = [Math]::Round($oilQ.changePct, 2)
    crudeOilInr = [Math]::Round($oilQ.price * $usdInr)
  }
  crypto = $cryptoList
}

$sortedItems = $items | Sort-Object -Property ts -Descending
$payload = [pscustomobject]@{
  generatedAt   = $now.ToString("o")
  generatedAtMs = $nowMs
  nextUpdateMs  = $nowMs + 3600000
  editionHour   = $now.Hour
  weather       = $weather
  markets       = $markets
  totalCount    = $sortedItems.Count
  items         = $sortedItems
}

$json = $payload | ConvertTo-Json -Depth 7
$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
[System.IO.File]::WriteAllText((Join-Path $dataDir "news-feed.json"), $json, $utf8NoBom)
[System.IO.File]::WriteAllText((Join-Path $dataDir "news-feed.js"), "window.__PROHOR_LIVE_DATA__ = $json;`n", $utf8NoBom)
Write-Host "Updated Prohor feed + markets: $($sortedItems.Count) stories, EFX=$($efx.price), BTC=$($cryptoList[0].priceUsd)"
