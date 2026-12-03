# Thử API TechNews bằng PowerShell (chạy được trên PowerShell 5.1 và 7).
# Cách dùng (trong thư mục web/, cần npm run dev đang chạy ở cửa sổ khác):
#   . .\scripts\goi-api.ps1                          # nạp hàm (dấu chấm + dấu cách ở đầu)
#   Goi-Api GET "/api/health"                        # in mã HTTP + JSON
#   Goi-Api POST "/api/admin/categories" -Body @{ code = "test-x"; name = "TEST-Danh mục" } -Token $token
#   $token = Lay-Token "admin@technews.test"         # hỏi mật khẩu (ẩn), trả access_token (cần W03)
# Không ghi mật khẩu/token vào file. Dữ liệu thử trên cloud phải có tiền tố TEST-.

function Goi-Api {
    param(
        [Parameter(Mandatory = $true, Position = 0)]
        [ValidateSet("GET", "POST", "PATCH", "DELETE")]
        [string]$Method,

        [Parameter(Mandatory = $true, Position = 1)]
        [string]$Path,

        [hashtable]$Body,
        [string]$Token,
        [string]$BaseUrl = "http://localhost:8000",
        # Không in ra màn hình (Lay-Token dùng để không lộ token)
        [switch]$Im
    )

    Add-Type -AssemblyName System.Net.Http
    $client = [System.Net.Http.HttpClient]::new()
    try {
        $request = [System.Net.Http.HttpRequestMessage]::new([System.Net.Http.HttpMethod]::new($Method), ($BaseUrl.TrimEnd("/") + $Path))
        if ($Token) {
            $request.Headers.Authorization = [System.Net.Http.Headers.AuthenticationHeaderValue]::new("Bearer", $Token)
        }
        if ($Body) {
            # Gửi JSON dạng byte UTF-8 để tiếng Việt không bị lỗi font trên PowerShell 5.1
            $json = $Body | ConvertTo-Json -Depth 10 -Compress
            $bytes = [System.Text.Encoding]::UTF8.GetBytes($json)
            $request.Content = [System.Net.Http.ByteArrayContent]::new($bytes)
            $request.Content.Headers.ContentType = [System.Net.Http.Headers.MediaTypeHeaderValue]::new("application/json")
            $request.Content.Headers.ContentType.CharSet = "utf-8"
        }

        $response = $client.SendAsync($request).GetAwaiter().GetResult()
        $status = [int]$response.StatusCode
        # Đọc byte rồi tự giải mã UTF-8 (không phụ thuộc bảng mã của máy)
        $raw = [System.Text.Encoding]::UTF8.GetString($response.Content.ReadAsByteArrayAsync().GetAwaiter().GetResult())

        $data = $null
        if ($raw) {
            try { $data = $raw | ConvertFrom-Json } catch { $data = $raw }
        }

        if (-not $Im) {
            Write-Host "HTTP $status"
            if ($data -is [string]) { Write-Host $data }
            elseif ($null -ne $data) { Write-Host ($data | ConvertTo-Json -Depth 10) }
        }
        return @{ Status = $status; Body = $data }
    }
    catch {
        # Không kết nối được (chưa chạy npm run dev, sai cổng...). 4xx/5xx không rơi vào đây.
        Write-Host "Không gọi được $BaseUrl$Path : $($_.Exception.Message)"
        return @{ Status = 0; Body = $null }
    }
    finally {
        $client.Dispose()
    }
}

# Đăng nhập lấy access_token. Mật khẩu nhập ẩn, không in mật khẩu/token ra màn hình.
# Trước khi có W03 (POST /api/auth/login của Khánh) sẽ nhận HTTP 404.
function Lay-Token {
    param(
        [Parameter(Mandatory = $true, Position = 0)]
        [string]$Email,
        [string]$BaseUrl = "http://localhost:8000"
    )

    $matKhauAn = Read-Host -AsSecureString "Mật khẩu của $Email"
    $bstr = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($matKhauAn)
    try {
        $matKhau = [System.Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr)
        $ketQua = Goi-Api POST "/api/auth/login" -Body @{ email = $Email; password = $matKhau } -BaseUrl $BaseUrl -Im
    }
    finally {
        [System.Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
        $matKhau = $null
    }

    if ($ketQua.Status -eq 200 -and $ketQua.Body.data.access_token) {
        Write-Host "HTTP 200 — đăng nhập thành công, đã lấy token"
        return $ketQua.Body.data.access_token
    }
    $thongBao = if ($ketQua.Body.error) { "$($ketQua.Body.error.code): $($ketQua.Body.error.message)" } else { "" }
    Write-Host "HTTP $($ketQua.Status) — không lấy được token. $thongBao"
    return $null
}
