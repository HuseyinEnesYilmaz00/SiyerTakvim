# Siyer Takvim — Ürün Yol Haritası

Bu belge geliştirme sırasını sabit tutmak için hazırlanmıştır. Yeni fikirler doğrudan koda eklenmez; önce bu listedeki uygun aşamaya yerleştirilir.

## Sabit ürün kararları

- Ürün adı **Siyer Takvim**.
- İlk hedef kitle üniversite öğrencileri; lise öğrencileri, çalışanlar ve hem okuyup hem çalışanlar da desteklenecek.
- İlk ürün Recep ve Şaban boyunca kullanıcıyı Ramazan'a hazırlayan kişisel bir planlayıcıdır.
- Plan üretiminde yapay zekâ kullanılabilir; ancak ürettiği plan kurallı doğrulamadan geçmeden kullanıcıya sunulmayacak.
- Yapay zekâya yalnızca anketin planlama için gerekli, kimliksiz alanları gönderilecek. Hitap adı, e-posta, kullanıcı kimliği ve hesap bilgileri gönderilmeyecek.
- Yapay zekâ önerisi kullanıcı açıkça onaylamadan programa dönüşmeyecek. Yapay zekâ çalışmazsa kurallı plan motoru devreye girecek.
- Dinî hükümler yapay zekâ tarafından üretilmeyecek. İçerik kataloğu doğrulanmış kaynaklar ve proje yöneticisinin onayladığı önerilerle sınırlı olacak.
- Yol arkadaşı/pet sistemi ilk sürümden tamamen çıkarıldı.
- Hayız modu yalnızca kadın kullanıcılarda profil içinde görünecek; uygun görevleri durduracak ve zinciri kırmayacak.
- Yerel testler tamamlanmadan Cloudflare'a yeni sürüm gönderilmeyecek.

## Teknik başlangıç kararı

`SVOBS el emeği göz nuru` klasörü kullanılması zorunlu bir kod tabanı değildir. İçinde eski SVOBS ile yeni Siyer Takvim aynı projeye eklenmiş durumda:

- `app/`: şu anda çalışan yeni Siyer Takvim uygulamasının kopyası.
- `src/app/`: aynı Siyer Takvim sayfalarının ikinci kopyası ve geride kalan eski SVOBS sayfaları.
- `src/components/` ve `src/lib/`: eski SVOBS'nin yararlanabileceğimiz arayüz, takvim, PWA ve Supabase parçaları.

Bu iki uygulama katmanı birlikte geliştirilmemeli. `SVOBS el emeği göz nuru` yalnızca kaynak ve görsel referans olarak korunacak. Aktif geliştirme tek kod tabanında, `SVOBS-yedek/SVOSB/siyer-takvim` içinde sürdürülecek. Yararlı parçalar tek tek taşınacak; eski öğrenci/öğretmen/admin özellikleri topluca aktarılmayacak.

## Öncelik 0 — Kod tabanını güvenli hâle getir

- [ ] Mevcut Siyer Takvim sürümünün yerel bir kontrol noktasını oluştur.
- [ ] `SVOBS el emeği göz nuru` içindeki kullanılabilir bileşenleri listele.
- [ ] Taşınacak parçaları belirle: geniş ekran düzeni, sade giriş ekranı, alt menü, PWA kurulumu ve uygun Supabase yardımcıları.
- [ ] Taşınmayacak parçaları belirle: öğretmen, ödev, rapor, admin ve eski öğrenci sorumluluk akışları.
- [ ] Tek `app` yapısı, tek Supabase istemcisi ve tek PWA manifesti bırak.
- [ ] Ortam değişkenlerini ve Supabase proje bağlantısını doğrula; gizli anahtarları istemci koduna koyma.
- [ ] TypeScript kontrolü ve yerel derlemeyi hatasız tamamla.

**Bitti ölçütü:** Uygulamanın hangi klasörden çalıştığı tartışmasız olacak; aynı sayfanın veya Supabase istemcisinin ikinci kopyası bulunmayacak.

## Öncelik 1 — Kayıt, giriş ve dallanan anket

Kayıt akışı uzun tek bir form olmayacak. Her ekranda tek konu bulunacak ve önceki cevaba göre gereksiz adımlar gösterilmeyecek.

### Ekran sırası

1. **Hitap adı**
   - “Sana nasıl hitap edelim?”
   - Gerçek ad zorunlu değil; kullanıcı istediği hitap adını yazabilir.

2. **Hesap bilgileri**
   - E-posta
   - Şifre
   - E-posta yalnızca hesap ve giriş işlemlerinde kullanılacak.

3. **Cinsiyet**
   - Kadın
   - Erkek
   - Boş bırakılamaz.
   - Bu bilgi yalnızca hayız modu gibi kullanıcıya uygun özellikleri göstermek için kullanılır.

4. **Hayat düzeni**
   - Üniversite öğrencisiyim
   - Lise öğrencisiyim
   - Çalışıyorum
   - Hem okuyorum hem çalışıyorum
   - Diğer

5. **Duruma özel takvim bilgileri**
   - Üniversite: dönem bitişi, final döneminin başlangıç/bitişi, haftalık ders programı.
   - Lise: okul gün ve saatleri, dönem bitişi, bilinen sınav günleri veya sınav haftaları.
   - Çalışan: çalışma gün ve saatleri; düzenli, vardiyalı veya değişken çalışma biçimi.
   - Hem okuyan hem çalışan: okul ve iş blokları aynı haftalık takvimde.
   - Aynı bilgi iki kez sorulmayacak. Final dönemi aralığı alınan kullanıcıdan ayrıca tek tek final tarihleri istenmeyecek.

6. **Diğer dolu vakitler**
   - Ulaşım, kurs, aile sorumluluğu gibi düzenli dolu saatler.
   - “Günde kaç dakika ayırabilirsin?” sorulmayacak.

7. **Mevcut manevi düzen**
   - Tek bir genel “yeniyim/düzenliyim” sorusu yerine seçilen alışkanlıklar için kısa mevcut durum bilgisi alınacak.
   - Örnek sıklıklar: henüz yok, ara sıra, çoğu gün, düzenli.
   - Bu cevaplar yargılayıcı bir dil kullanmadan başlangıç seviyesini belirleyecek.

8. **Üç Aylar niyeti**
   - Küçük adımlarla başlamak
   - Mevcut düzeni korumak
   - Ramazan'a doğru geliştirmek
   - Kullanıcı birden fazla hedef alanı seçebilir.

9. **Alışkanlık seçimi**
   - Aşağıdaki onaylı katalogdan seçim.
   - Kullanıcının kendi alışkanlığını eklemesi.
   - Sayı, sayfa, süre, saat veya haftalık sıklık gerektiren hedefler kendi alanlarıyla sorulur.
   - Kadın kullanıcı kendi eklediği alışkanlığın hayız modunda durup durmayacağını belirleyebilir.

10. **Zaman tercihi ve bildirim**
    - Sabah, öğle, akşam veya uygun boşluk.
    - Bildirim isteğe bağlıdır; izin kayıt sırasında zorlanmaz.

11. **Plan önizleme ve açık onay**
    - İlk hafta örnek planı gösterilir.
    - Neden bu yoğunlukta hazırlandığı kısa şekilde açıklanır.
    - Kullanıcı onaylarsa Supabase'e kaydedilir; istemezse cevaplarını düzenler.

### Anket geliştirme işleri

- [ ] Soruları yukarıdaki akışa göre yeniden yaz.
- [ ] Her adımda geri dönüşte cevapları koru.
- [ ] Üniversite, lise, çalışan ve karma senaryoları ayrı ayrı test et.
- [ ] Mobilde her ekranda yalnızca karar vermek için gerekli alanları göster.
- [ ] Kayıt, e-posta doğrulama, yeniden giriş ve yarım kalan anket akışlarını test et.
- [ ] Anket verisini plan onayından önce kalıcı yolculuk verisine dönüştürme.

**Bitti ölçütü:** Dört kullanıcı tipi gereksiz soru görmeden hesap oluşturabilir, planını önizleyebilir ve açıkça onaylayabilir.

## Öncelik 2 — Alışkanlık kataloğu ve hedef modeli

### İlk katalog

| Alışkanlık | Hedef biçimi | Planlama notu |
| --- | --- | --- |
| Beş vakit farz namaz | Günlük takip | Beş vakit tek başlık altında veya vakit bazında işaretlenebilir. |
| Evvâbin namazı | Haftalık sıklık | Akşam/yatsı aralığı tercihiyle planlanır. |
| Duha namazı | Haftalık sıklık | Sabah/kuşluk dönemine yerleştirilir. |
| Teheccüd | Haftalık sıklık | Kullanıcının uyku düzenini bozmayacak seyrek başlangıç yapılır. |
| Kur'an-ı Kerim okuma | Sayfa veya süre | Mevcut düzeye göre küçük başlayıp kademeli artırılır. |
| Ezber tekrarı | Süre veya tekrar miktarı | Kullanıcı hedef biçimini seçer. |
| Tefsir okuma | Sayfa veya süre | Okuma görevleri aynı güne yığılmaz. |
| Delâilü'l-Hayrât okuma | Sayfa, bölüm veya süre | Kullanıcının kullandığı baskıya göre esnek hedef gerekir. |
| İstiğfar | Günlük adet | Hedef sayıyı kullanıcı belirler. |
| Vâkıa sûresi | Günlük bir kez | Tercihen kullanıcının seçtiği akşam vaktine konur. |
| Yatmadan önce Mülk sûresi | Günlük bir kez | Uyku saatinden önce planlanır. |
| Kitap okuma | Sayfa veya süre | Dinî veya genel kitap şeklinde ayrım zorunlu değildir. |
| Sohbet | Haftalık sıklık ve süre | Dinleme veya katılım şeklinde işaretlenebilir. |
| Egzersiz | Süre ve haftalık sıklık | Yoğun akademik/iş günlerine yığılmaz. |
| Su içme | Günlük bardak/adet | Gün içine dağıtılmış tek hedef olarak gösterilir. |
| Erken yatma | Hedef saat ve haftalık gün | Kullanıcının uyku düzeniyle birlikte değerlendirilir. |
| Pazartesi–Perşembe orucu | Sabit haftalık günler | Kullanıcı iki günden birini veya ikisini seçebilir. |
| Kamerî ayların 13, 14 ve 15. günleri orucu | Sabit Hicrî günler | Hicrî takvim doğrulamasıyla programa eklenir. |
| Kullanıcının kendi alışkanlığı | Kullanıcının seçtiği birim | Ad, birim, sıklık ve uygun zaman bilgisi alınır. |

### Katalog işleri

- [x] Her alışkanlığa sabit bir sistem kimliği ver; ekranda görünen başlığı veri anahtarı olarak kullanma.
- [x] Hedef türlerini tanımla: tamamlandı, adet, sayfa, dakika, saat ve haftalık sıklık.
- [x] Kullanıcının hedefi kendi belirlemesi ile sistemin başlangıç önerisi arasında seçim sun.
- [ ] Her alışkanlık için uygun zaman, asgari yük, artış sınırı, sabit gün ve hayız modu davranışını tanımla.
- [x] Kullanıcının eklediği alışkanlıklarda ad, hedef birimi, hedef miktarı, sıklık ve tercih edilen zamanı sakla.
- [ ] Dinî içeriklerin yazımını ve uygulama açıklamalarını yayın öncesi alan uzmanı kontrolüne hazırla.

**Bitti ölçütü:** Bütün katalog öğeleri doğru birim ve sıklıkla kaydedilebilir; yeni alışkanlık eklemek plan motorunu bozmadan mümkündür.

## Öncelik 3 — Kurallı planlama ve yapay zekâ önerisi

- [ ] Ders, okul, iş, sınav/final ve diğer dolu saatleri tek müsaitlik takviminde birleştir.
- [ ] Mevcut alışkanlık seviyesine göre başlangıç yükü belirle.
- [x] Her haftanın görev tamamlama ve aktif gün devam oranını birlikte değerlendir.
- [x] Başarılı haftada küçük artış, orta düzey haftada koruma, zorlanılan haftada hafifletme uygula.
- [x] Haftalık uyarlamada tamamlanmış geçmişi koru ve aynı haftayı ikinci kez değerlendirme.
- [ ] Aynı güne çok sayıda veya birbirine benzeyen görev yığma.
- [ ] Sabit günlü ibadetleri yalnızca doğru günlere yerleştir.
- [x] Yapay zekâya gönderilecek kimliksiz planlama nesnesini ayrı olarak üret.
- [x] Ad, e-posta ve Supabase kullanıcı kimliğinin yapay zekâ isteğine girmesini izin listesiyle teknik olarak engelle.
- [x] Yapay zekâdan yalnızca tanımlı JSON şemasına uyan plan önerisi kabul et.
- [x] Yapay zekânın yeni ibadet, dinî hüküm, miktar veya katalog dışı içerik uydurmasını engelle; yalnızca seçilen katalog kimliklerini kullanmasına izin ver.
- [x] Gelen öneriyi sıklık, başlangıç haftası ve artış üst sınırlarından geçir.
- [x] Geçersiz yapay zekâ cevabında kurallı plan motoruna otomatik dön.
- [x] Planın Gemini veya kurallı motor tarafından üretildiğini önizleme ve Günüm ekranında açıkça göster.
- [ ] Kullanıcıya ilk haftayı ve artış mantığını göster; onaydan önce Supabase'e aktif plan olarak yazma.
- [ ] “Yükümü hafiflet” ile kalan miktarın yüzde 80'ini sonraki dört uygun güne kapasiteyi aşmadan dağıt.
- [ ] Dağıtımın dolu günleri ve sınav dönemlerini yeniden kontrol etmesini sağla.
- [ ] Plan değişikliklerinde tamamlanmış geçmişi koru.
- [ ] Dinî içeriklerin kaynağını ve editör onay durumunu veri modelinde tut.
- [ ] Yapay zekâlı ve yapay zekâsız plan motorları için aynı otomatik senaryo testlerini çalıştır.

**Bitti ölçütü:** Yapay zekâ yalnızca öneri üretir; kuralların dışına çıkamaz. Yapay zekâ kapalıyken de sistem geçerli bir plan üretir.

## Öncelik 4 — Ana ekran: Günüm

- [ ] Girişten sonra ilk açılan ekranı “Günüm” yap.
- [ ] Bugünün görevlerini, miktarını ve uygun saatini sade biçimde göster.
- [ ] Görev işaretlemeyi Supabase'e güvenli ve hızlı kaydet.
- [ ] “Yükümü hafiflet” sonucunu kullanıcı onayından önce özetle.
- [ ] Mola, hayız modu, sınav yoğunluğu ve tamamlanan gün durumlarını ayır.
- [ ] Hata veya bağlantı kesilmesinde kullanıcının işaretini kaybetme.

**Bitti ölçütü:** Kullanıcı uygulamayı açıp birkaç saniye içinde yalnızca bugünkü işini görebilir ve tamamlayabilir.

## Öncelik 5 — Hicrî takvim

- [ ] Takvim sayfasında yalnızca takvim ve gün işaretlerini göster; büyük tanıtım metinlerini kaldır.
- [ ] Geniş ekranda alanı dolduran, mobilde rahat dokunulan düzen kullan.
- [ ] Recep, Şaban ve Ramazan sınırlarını doğrulanmış tek takvim kaynağına bağla.
- [ ] Gün seçildiğinde ayrıntıyı ayrı bir alt panel veya sayfa olarak göster.
- [ ] Tamamlanan, hafifletilen, mola verilen ve yoğun günleri sade işaretlerle ayır.

**Bitti ölçütü:** Takvim hem telefonda hem geniş ekranda sıkışmadan görünür ve Hicrî tarih hesapları testlerle doğrulanır.

## Öncelik 6 — Profil, hayız modu, rozetler ve geri bildirim

- [ ] Profilde hitap adı ve temel yolculuk özetini göster.
- [ ] Hayız modunu yalnızca kadın kullanıcıya profil ayarı olarak göster.
- [ ] Rozetleri ibadet miktarını yarıştırmadan; devam, geri dönüş ve kişisel istikrar üzerinden tasarla.
- [ ] Zincir kaçırıldığında tamamen sıfırlayan veya suçlayan dil kullanma.
- [ ] Anonim geri bildirimde ad ve e-postayı mesaj içeriğine ekleme.
- [ ] Geri bildirim hız sınırı, kötüye kullanım koruması ve gönderim durumunu tamamla.
- [ ] Hesap verisini dışa aktarma ve hesap silme gereksinimini planla.

**Bitti ölçütü:** Kullanıcı hassas ayarını yönetebilir; rozet ve geri bildirim akışları veri gizliliği ilkesine uyar.

## Öncelik 7 — PWA ve bildirimler

- [ ] PWA kurulumunu ve çevrimdışı açılış davranışını test et.
- [ ] Bildirim iznini yalnızca kullanıcı açıklamayı görüp butona bastığında iste.
- [ ] Bildirim tercihlerini aç/kapat ve sessiz saatlerle birlikte sakla.
- [ ] Hatırlatmaları seyrek, yumuşak ve farklılaştırılmış hazır metinlerden gönder.
- [ ] Görevini tamamlayan, hayız modunda olan veya planlı mola yapan kullanıcıya gereksiz hatırlatma gönderme.
- [ ] iOS ana ekrana ekleme ve Web Push gereksinimlerini ayrı test et.

**Bitti ölçütü:** İzin vermeyen kullanıcı hiçbir eksiklik yaşamaz; izin veren kullanıcı gereksiz bildirim almaz.

## Öncelik 8 — Güvenlik ve işlevsel testler

- [ ] Supabase RLS politikalarını iki farklı hesapla çapraz test et.
- [ ] Anket, plan, görev ve bildirim tablolarını birbirinden açık sorumluluklarla ayır.
- [ ] Ad/e-posta gibi hesap verileriyle plan verilerinin dış servislere gönderilmediğini doğrula.
- [ ] Üniversite kadın, üniversite erkek, lise, çalışan ve karma kullanıcı senaryolarını uçtan uca test et.
- [ ] Mobil Safari, Android Chrome ve masaüstü tarayıcı kontrollerini yap.
- [ ] Yapay zekâ isteğinde kimlik verisi sızıntısı olmadığını otomatik test et.
- [ ] Yapay zekâ servisi kapalıyken kurallı plan üretimini uçtan uca test et.

**Bitti ölçütü:** Veri izolasyonu doğrulanmış ve bütün temel işlevler gerçek Supabase üzerinde tasarım cilası olmadan çalışıyor olacak.

## Öncelik 9 — Minimalist görsel sistem

İşlevler ve veri akışları tamamlandıktan sonra bütün ekranlar tek seferde aynı görsel sistemle ele alınacak.

- [ ] Xiaomi Takvim örneğindeki boşluk, sakinlik ve içerik önceliğini temel al.
- [ ] Büyük kart yığınları, büyük başlıklar ve gereksiz açıklamaları azalt.
- [ ] Üst header kullanma; ana gezinmeyi Günüm, Takvim ve Profil için sabit alt menüde tut.
- [ ] Geniş ekranda alanı verimli kullan; mobil görünümü masaüstüne germekle yetinme.
- [ ] Kadın ve erkek temalarında yapı aynı kalsın; yalnızca kontrollü renk ayrıntıları değişsin.
- [ ] Tek tip boşluk, yazı boyutu, buton, form alanı ve durum rengi sistemi oluştur.
- [ ] Kontrast, klavye kullanımı, ekran okuyucu etiketleri ve hareket azaltma desteğini kontrol et.
- [ ] Erişilebilirlik, performans ve PWA denetimlerini tamamla.

**Bitti ölçütü:** Giriş, anket, Günüm, Takvim ve Profil aynı ürüne ait görünür; mobil ve geniş ekran ayrı ayrı dengelidir.

## Öncelik 10 — Yerel kabul ve yayın

- [ ] Bütün kullanıcı senaryolarını son tasarımla yeniden kontrol et.
- [ ] Kullanıcıyla localhost üzerinde kabul kontrolü yap.
- [ ] Açık yayın onayı al.
- [ ] En son Cloudflare Worker'a yayınla ve üretim ortamında kısa kabul testi yap.

**Bitti ölçütü:** Kullanıcının açık yayın onayı alınmış ve yerelde kabul edilen sürüm değiştirilmeden üretime taşınmış olacak.

## İlk uygulanacak çalışma paketi

Bir sonraki kodlama oturumunda yalnızca şu paket ele alınacak:

1. Kod tabanındaki çift yapıyı temizlemek için taşıma planını uygulamak.
2. Yeni alışkanlık kataloğunu ve farklı hedef türlerini veri modeline eklemek.
3. Dallanan anketi yukarıdaki 11 ekranlık akışa göre işlevsel olarak kurmak.
4. Kimliksiz yapay zekâ planlama nesnesini ve kurallı yedek plan motorunu hazırlamak.
5. Üniversite, lise ve çalışan senaryolarını yerelde test etmek.
6. Tasarım cilasına geçmeden sonuçları kullanıcıya göstermek.

## Şimdilik kapsam dışında

- Serbest biçimli yapay zekâ sohbeti.
- Sosyal sıralama veya kullanıcılar arası puan yarışı.
- Öğretmen, sınıf, ödev ve öğrenci raporlama modülleri.
- Yol arkadaşı/pet ve karakter büyütme sistemi.
- Yerel kabul tamamlanmadan yeni üretim dağıtımı.
