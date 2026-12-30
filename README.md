<p align="center"><img src="docs/readme/kapak.jpg" alt="Siyer Takvim: Günüm ve Takvim ekranları" width="100%"></p>

<h1 align="center">Siyer Takvim</h1>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-000000?style=flat-square&logo=nextdotjs&logoColor=white" alt="Next.js">
  <img src="https://img.shields.io/badge/React-20232A?style=flat-square&logo=react&logoColor=61DAFB" alt="React">
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS">
  <img src="https://img.shields.io/badge/Supabase-3ECF8E?style=flat-square&logo=supabase&logoColor=white" alt="Supabase">
  <img src="https://img.shields.io/badge/Cloudflare_Workers-F38020?style=flat-square&logo=cloudflare&logoColor=white" alt="Cloudflare Workers">
</p>

Siyer Takvim, güzel alışkanlıklar kazanmak ve onları sürdürmek için dijital bir yol arkadaşıdır. Dersine, işine ve uykuna göre sana özel hafif bir plan kurar, sen de her gün küçük bir adım atarsın.

> **Takip etmek amaç değil, süreklilik kazanmak için bir vesiledir.** Mühim olan bir gün çok şey yapmak değil, az da olsa devam edebilmektir.

## Ekranlar

<p align="center"><img src="docs/readme/ekranlar.jpg" alt="Günüm, koyu görünümde Takvim, yolculuk haritası ve rozetler" width="100%"></p>

## Neler var?

| | |
|:---|:---|
| 🗓️ **Sana göre plan** | Ders, iş ve uyku saatlerine görev koymaz, sınav haftalarında kendiliğinden hafifler |
| 🕌 **Beş vakit** | Her vakti ayrı ayrı işaretlersin |
| 🌙 **Hicrî ve miladî takvim** | İki tarih yan yana durur, özel günler takvimde görünür |
| 🔥 **Zincir ve rozetler** | Devam ettiğin günler zincire eklenir, kazandığın rozet geri alınmaz |
| 📝 **Günün notu** | Gün sonunda hissini yazar, notunu Ramazan'a kadar mühürlersin |
| 🔔 **Hatırlatmalar** | Seçtiğin saatte günlük bildirim, pazar akşamı haftanın özeti gelir |
| 📅 **Google Takvim** | İstersen bağlarsın, etkinliklerin dolu saat sayılır |
| 📱 **Ana ekrana eklenir** | Telefonda uygulama gibi açılır, açık ve koyu görünümü var |

## Gizlilik

Bilgilerin yalnız planını hazırlamak, göstermek ve istersen hatırlatma göndermek için kullanılır. Yapay zekâ önerisi isteğe bağlıdır, hitap adın ve e-postan ona gönderilmez. Hesabını ve verilerini uygulamanın içinden silebilirsin.

## Kurulum

```bash
git clone https://github.com/HuseyinEnesYilmaz00/SiyerTakvim.git
cd SiyerTakvim
npm ci
npm run dev
```

Uygulama `http://localhost:3000` adresinde açılır. Giriş yapabilmek için aşağıdaki Supabase adımları da gerekir.

<details>
<summary><b>Teknik belge:</b> Supabase, yayın, bildirimler, plan motoru</summary>

Next.js uygulaması, Supabase Auth ve PostgreSQL kullanır. Cloudflare Workers dağıtımı OpenNext üzerinden yapılır.

## Yerel kurulum

1. `npm ci` ile bağımlılıkları yükle.
2. Siyer Takvim için ayrılmış Supabase projesinde `supabase/migrations/202612070001_journeys.sql` dosyasını uygula.
3. `.env.example` alanlarını `.env.local` dosyasında doldur. Tarayıcıya açık publishable key kullanılır.
4. Supabase Authentication URL Configuration bölümünde geliştirme adresini ve üretim adresini izinli yönlendirmelere ekle. Şifre yenileme için bu adreslerin `/?recover=1` biçimini de ekle.
5. `npm run dev` ile uygulamayı aç.

## Cloudflare yayını

Yayın, Cloudflare Workers Builds ile yapılır: `main` dalına giren her değişiklik derlenip canlı Worker'a gönderilir. Bağlantı, canlı Worker'ın kendi sayfasından kurulur (Settings > Builds > Connect):

| Alan | Değer |
| --- | --- |
| Git branch | `main` |
| Build command | `npm run cf:build` |
| Deploy command | `npm run cf:deploy` |
| Build variables | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` |

`NEXT_PUBLIC_` değerleri derleme sırasında pakete gömülür, bu yüzden Worker'ın çalışma zamanı değişkenlerine değil Build variables bölümüne yazılır. Supabase değerleri eksikse `cf:build` yayından önce durur. `GEMINI_API_KEY` gibi sunucu değerleri Worker'ın Variables and Secrets bölümünde kalır; `keep_vars` bunların yayında silinmesini önler.

`wrangler.jsonc` içindeki `name`, canlı Worker'ın adıyla aynı olmalıdır. Workers Builds bağlı olduğu Worker'ın adını kullanır, ancak elle çalıştırılan `npm run deploy` doğrudan bu dosyadaki ada yayın yapar. Supabase Site URL alanı yayın adresiyle aynı olmalıdır.

### Veritabanı migrasyonları

Veritabanı Supabase'dedir ve Cloudflare yayını migrasyonları **uygulamaz**. Depo Supabase GitHub entegrasyonuna da bağlıdır. Supabase'de Project Settings > Integrations altındaki "Deploy to production" ayarı:

- **Açıksa** `supabase/migrations` altındaki yeni dosyalar `main` dalına girince Supabase tarafından uygulanır; aynı SQL ayrıca elle çalıştırılmaz.
- **Kapalıysa** yeni dosya önce SQL Editor'da bir kez çalıştırılır, sonra değişiklik `main` dalına alınır.

## Pilot doğrulaması

İki ayrı hesapla kayıt, e-posta doğrulama, şifre yenileme, plan onayı, görev işaretleme ve yeniden girişte planın geri yüklenmesi denenir. Bir hesabın diğer hesabın planına erişemediği ve iki sekmede aynı planı düzenlerken çakışmanın gösterildiği kontrol edilir.

## Anonim geri bildirim

`202612070002_feedback_limit.sql` şemasını uygula ve `anonymous-feedback` Supabase Edge Function'ını dağıt. İşlev için `RESEND_API_KEY`, `FEEDBACK_FROM_EMAIL` (doğrulanmış gönderici) ve `FEEDBACK_RECIPIENT_EMAIL` tanımlanır. Canlı adres değişirse `FEEDBACK_ORIGIN` güncellenir.

İşlev oturumu doğrular, hesap başına dakika sınırı uygular ve Resend'e yalnızca mesajı gönderir. Hesap bilgileri e-posta içeriğine veya Reply-To alanına eklenmez.

## PWA ve Web Push

Uygulama manifest, 192/512 px ikonlar, özel kurulum istemi ve service worker ile kurulabilir PWA olarak çalışır. Uygulama kabuğu, ikonlar ve açılış videosu önbelleğe alınır; ağ yoksa önbellekteki uygulama veya çevrimdışı sayfası gösterilir. Service worker yalnızca üretim derlemesinde kaydedilir. API cevapları ve kişisel veriler önbelleğe alınmaz.

Yeni service worker hazır olduğunda uygulama içi güncelleme bildirimi gösterilir. iPhone ve iPad kullanıcılarına Safari'nin Ana Ekrana Ekle adımları sunulur. Genel görev bildirimlerinin abonelik ve zamanlama altyapısı ayrıdır; bildirim izni yalnızca kullanıcının açık eylemiyle istenir.

Günlük hatırlatıcıyı Worker'ın kendi zamanlayıcısı gönderir (`worker.ts`, `wrangler.jsonc` içindeki `triggers.crons`). Her dakika çalışır, zamanı gelen kayıtlara push yollar ve sıradaki günü kullanıcının saat dilimine göre hesaplar. Kullanıcının uygulamayı açması gerekmez ve bitiş tarihi yoktur.

Kurulum:

1. Supabase'de `202612080001_push_notifications.sql` migrasyonunu uygula.
2. `npx web-push generate-vapid-keys` ile bir anahtar çifti üret. Yalnızca özel anahtar gerekir; açık anahtar ondan türetilir.
3. Worker'a iki secret ekle: `npx wrangler secret put VAPID_PRIVATE_KEY` ve `npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY`. İsteğe bağlı `VAPID_SUBJECT`, push servislerinin sana ulaşabileceği bir `mailto:` veya `https:` adresidir.
4. Dağıt, Profil sayfasından bildirimleri aç ve “Test bildirimi gönder” düğmesine bas. Bu düğme günlük hatırlatıcıyla aynı yolu kullanır.

Önceki `send-daily-reminders` Supabase Edge Function'ı kaldırıldı. Supabase'de dağıtılmışsa onu ve varsa cron işini sil. Ücretsiz Supabase projeleri yaklaşık bir hafta etkinlik olmayınca duraklatılır; proje duraklatılmışsa ne giriş ne de bildirim çalışır.

## Ramazan efektleri

Ramazan kandilleri MIT lisanslı `ramadan-overlay` 0.8.0 paketinden, sürümü sabitlenmiş jsDelivr dağıtımıyla yüklenir. Paket yalnızca Ramazan'da yüklenir; erişilemezse yerel CSS kandilleri yedek olarak gösterilmeye devam eder.

## Rozetler ve pekiştireç

Rozetler `lib/badges.ts` içinde bir sayaç ve hedefle tanımlanır; ilerleme ve sıradaki rozet buradan hesaplanır. En az bir görevin tamamlandığı gün devam zincirine eklenir (`lib/streak.ts`). Zincir rozetleri en uzun zincire bakar, bu yüzden zincir kopunca kazanılmış rozet geri alınmaz. Övgü metinleri `lib/encouragement.ts` içinde hazır durur, dış servise bağlanmaz. Görev, gün ve rozet kutlamaları `siyer:celebrate` olayıyla uygulamanın kendi çiziminden gelir.

## Gizlilik, rıza ve hesap silme

`/gizlilik` sayfası herkese açıktır. Uygulamanın sakladığı veya paylaştığı bir şey değişirse sayfayı güncelle; anlam değişiyorsa `lib/consent.ts` içindeki `CONSENT_VERSION` değerini artır, herkese yeniden sorulur. Veri sorumlusunun adı ve e-postası `lib/privacy.ts` içindedir.

Aydınlatma teyidi ve iki açık rıza `consents` tablosuna yazılır (`202612291710_consents.sql`). Satırlar değiştirilmez; geçerli olan en son satırdır. Yeni kullanıcı kayıtta, mevcut kullanıcı ilk açılışta yanıtlar (`ConsentGate`). Yapay zekâ rızası isteğe bağlıdır ve `/api/plan-strategy` içinde ayrıca denetlenir.

Hesap silme `DELETE /api/account` ile yapılır, son beş dakikada girilmiş şifre ister ve `SUPABASE_SERVICE_ROLE_KEY` gerektirir. Kullanıcıya bağlı her tablo `references auth.users(id) on delete cascade` kullanmalıdır; `npm test` bunu denetler.

## İsteğe bağlı AI plan stratejisi

Gemini yalnızca kullanıcının açık rızasıyla ve lise öğrencileri dışında kullanılır; Gemini API şartları 18 yaş altına izin vermez.

Plan oluşturma uç noktası önce kullanıcının Supabase oturumunu doğrular, ardından profilden yalnızca planlama için izin verilen alanları çıkarır. Hitap adı, e-posta ve kullanıcı kimliği dış servise gönderilmez.

`GEMINI_API_KEY` ve `GEMINI_MODEL` sunucu ortamında tanımlıysa Gemini Interactions API üzerinden şemalı bir plan stratejisi istenir. Anahtarlar `NEXT_PUBLIC_` ile başlamaz ve tarayıcı paketine eklenmez. AI yanıtı katalog kimlikleri, sıklık ve artış sınırlarıyla yeniden doğrulanır. Değişkenler tanımlı değilse veya istek başarısız olursa aynı uç nokta kurallı stratejiyi döndürür. Gemini kişi başı günde 3, ayda 10 öneriyle sınırlıdır; sınır `claim_ai_plan_slot` fonksiyonunda (`202612291650_ai_plan_limit.sql`) tutulur. Hak dolunca veya sayaç okunamayınca planı kurallı strateji hazırlar.

## Plan motoru

Plan yıl boyu çalışır: her zaman 56 gün ileriye kurulur ve uygulama açıldıkça uzar. Hicrî günler `lib/hijri.ts` içinde Ümmü'l-Kurâ takviminden hesaplanır; `npm test` bunları yayımlanmış 2026–2027 dinî günler listesiyle karşılaştırır. Yeni yılın Diyanet listesi çıktığında bu testi genişlet. Üretim kuralları değişirse `PLAN_VERSION` değerini artır; kayıtlı planların geleceği bir sonraki açılışta yenilenir, geçmiş ve elle düzenlenen günler korunur.

Saatli hiçbir görev dolu saatlere (ders, iş, diğer program, uyku) konmaz; yer yoksa görev o gün plana girmez. Bu kural `lib/planner.ts` içindeki `placeTasks` ile uygulanır ve Gemini'den bağımsızdır: Gemini yalnızca öncelik ve miktar önerir, gün ve saat seçmez. Plan varsayılan olarak hafiftir (`dayLimit`); final dönemi, sınav günü ve bir gün öncesi en fazla 10 dakikadır, finalden önceki yedi gün de hafifler (`examPhase`).

Takvimdeki saatli etkinlikler de dolu saat sayılır (`busyEvents`). Uygulama açıkken bir etkinlik eklenir ya da değişirse `avoidBusyHours` yalnızca çakışan görevleri taşır. Google etkinlikleri canlı okunur ve kaydedilmez; bu yüzden Google'daki bir değişiklik plana uygulama bir sonraki açılışta yansır. Tüm gün süren ve Google'da "müsait" işaretli etkinlikler saat doldurmaz.

</details>

<p align="center"><sub>🌙 Siyer Takvim · Güzel alışkanlıklara açılan küçük bir kapı.</sub></p>
