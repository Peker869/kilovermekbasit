# Kilo Vermek Basit — Vercel sürümü

## 1) Vercel'e yükleme
1. Klasörü GitHub'a yükle (zip'i aç → GitHub'da yeni depo → dosyaları sürükle). Vercel'de **Add New → Project** → depoyu seç → **Deploy**. Ayar değiştirmene gerek yok.
2. **Veritabanı:** Vercel projesinde **Storage → Create Database → Neon (Postgres)** → projeye bağla. `DATABASE_URL` otomatik eklenir.
3. **Yönetici bilgileri:** **Settings → Environment Variables** bölümüne ekle:
   - `ADMIN_PASSWORD` → en az 10 karakterlik güçlü parola (sadece sen bil)
   - `SESSION_SECRET` → en az 32 karakterlik rastgele uzun metin
   - `ADMIN_USER` → (isteğe bağlı) yazmazsan kullanıcı adı `admin` olur
4. Değişkenleri ekledikten sonra **Deployments → ⋯ → Redeploy** yap.

## 2) Yönetim paneline giriş
`https://SİTENİN-ADRESİ/admin` → kullanıcı adı `admin` (ya da `ADMIN_USER`) → parola `ADMIN_PASSWORD`.
Oturum 7 gün açık kalır. 8 hatalı denemeden sonra 10 dakika kilitlenir.

## 3) Panelde neler var
Randevular (durum, not, silme) · Paketler ve fiyatlar · Blog yazıları · Sayfa yazıları (ana bölüm HTML'i, "Varsayılana dön" ile geri alma) · Görseller (yükle, adresi kopyala).

## 4) Yerelde deneme
`npm install` → `npm run dev` → http://localhost:3000 (panel: /admin, parola: yerel-deneme-parolasi). `npm test` testleri çalıştırır. Yerelde SQLite, Vercel'de Neon kullanılır.

## Bilinen sınırlar
- Neon bağlantısı yerelde denenemedi; ilk dağıtımda randevu gönderip panelde görüldüğünü kontrol et.
- İngilizce paketler sayfasındaki fiyatlar sabittir, panelden değişmez.
- Yeni randevu için e-posta bildirimi yok; panele bak.
- Gizlilik metni taslaktır; hukuki danışmanlık değildir.
