import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { CONSENT_VERSION } from '@/lib/consent';
import { controller } from '@/lib/privacy';
import { Sky } from '../components/sky';

export const metadata: Metadata = {
  title: 'Gizlilik ve aydınlatma metni · Siyer Takvim',
  description: 'Siyer Takvim hangi bilgileri saklar, kimlerle paylaşır ve bunları nasıl silebilirsin.',
};

const updated = new Date(`${CONSENT_VERSION}T12:00:00Z`).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const link = 'text-primary underline underline-offset-4 break-words';

function Section({ id, title, children, lang }: { id?: string; title: string; children: ReactNode; lang?: string }) {
  return (
    <section id={id} lang={lang} className="space-y-4 scroll-mt-8">
      <h2 className="text-2xl font-semibold tracking-tight text-foreground">{title}</h2>
      {children}
    </section>
  );
}

function Rows({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="divide-y divide-border">
      {items.map(([title, detail]) => (
        <div key={title} className="py-4 first:pt-0 sm:grid sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-6">
          <dt className="font-medium text-foreground">{title}</dt>
          <dd className="mt-1 sm:mt-0">{detail}</dd>
        </div>
      ))}
    </dl>
  );
}

const contact = controller.email
  ? <><a className={link} href={`mailto:${controller.email}`}>{controller.email}</a> adresine</>
  : <>uygulamada Profil sayfasındaki Geri Bildirim alanından</>;

export default function PrivacyPage() {
  return (
    <main className="px-5 pb-24">
      <Sky className="!max-w-[45rem]">
        <a href="/" className="text-sm text-muted-foreground underline underline-offset-4">Siyer Takvim</a>
        <h1 className="mt-3 text-4xl sm:text-6xl font-semibold leading-[1.1] tracking-tight text-foreground">Gizlilik ve aydınlatma metni</h1>
        <p className="mt-4 text-muted-foreground">Son güncelleme: {updated}</p>
      </Sky>
      <article className="mx-auto max-w-2xl pt-4 space-y-14 text-base leading-relaxed text-muted-foreground">
        <Section title="Kısaca">
          <p>
            Siyer Takvim, ibadet ve günlük alışkanlıkların için kişisel plan hazırlayan bir takvim uygulamasıdır.
            Bilgilerini planını hazırlamak, göstermek ve istersen hatırlatma göndermek için kullanırız. Satmayız, reklam için kullanmayız.
            Hesabını ve verilerini istediğin an uygulamanın içinden silebilirsin.
          </p>
        </Section>

        <Section title={controller.name ? 'Veri sorumlusu ve iletişim' : 'İletişim'}>
          <p>
            {controller.name
              ? <>Verilerinin sorumlusu: {controller.name}. </>
              : 'Siyer Takvim, küçük bir çevrenin kullandığı ve herkese duyurulmamış bir uygulamadır. '}
            Verilerinle ilgili soru ve isteklerini {contact} yazabilirsin.
          </p>
        </Section>

        <Section title="Hangi bilgileri saklıyoruz?">
          <Rows items={[
            ['Hesap', 'E-posta adresin, şifrenin geri döndürülemeyen özeti, hitap adın ve giriş zamanların.'],
            ['Plan bilgilerin', 'Cinsiyetin, öğrenim ve çalışma durumun, ders, iş, uyku ve diğer dolu saatlerin, sınav tarihlerin, hedeflerin ve kendi yazdığın alışkanlıklar.'],
            ['İbadet kayıtların', 'Seçtiğin ibadetler, günlük görevlerin, hangilerini tamamladığın ve beş vakitten hangilerini işaretlediğin. Bunlar dinî inancınla ilgili özel nitelikli verilerdir.'],
            ['Seri Koruma Modu', 'Açarsan açık olduğu ve hangi günleri kapsadığı. Bu bilgi özel hâlini gösterebildiği için sağlık verisi gibi korunur. Kullanmak zorunda değilsin.'],
            ['Notların', 'Gün sonunda seçtiğin ruh hâli ve yazdığın not.'],
            ['Etkinliklerin', 'Takvime kendin eklediğin etkinliklerin adı, tarihi, saati ve notu.'],
            ['Bildirimler', 'Açarsan cihazının bildirim adresi, hatırlatma saatin ve saat dilimin.'],
            ['Google Takvim', 'Bağlarsan Google hesap adresin ve şifrelenmiş bağlantı anahtarı. Etkinliklerin saklanmaz.'],
            ['Kullanım sayıları', 'Yapay zekâ önerisini gün ve ay içinde kaç kez kullandığın ile son geri bildiriminin zamanı; yalnızca aşırı kullanımı önlemek için.'],
            ['İzin kayıtların', 'Bu metni okuduğuna ve verdiğin ya da geri aldığın rızalara ait tarihler.'],
          ]} />
          <p>
            Ramazan’da vakitleri görmek için konumunu açarsan yaklaşık konumun (1 km kadar yuvarlanmış) yalnızca cihazında saklanır.
            Tema, silüet, oturum bilgisi ve uygulama simgesinde gösterilen kalan görev sayısı da cihazında durur. Reklam veya izleme çerezi kullanmayız.
          </p>
        </Section>

        <Section title="Neden ve hangi hukuki sebeple?">
          <Rows items={[
            ['Hesabın ve takvimin', 'Uygulamayı sana sunabilmek için, aramızdaki hizmet ilişkisinin gereği olarak (KVKK madde 5/2-c).'],
            ['İbadet, not ve özel hâl', 'Planını hazırlamak ve göstermek için, yalnızca açık rızanla (KVKK madde 6/3-a).'],
            ['Yapay zekâ önerisi', 'Plan önerisi almak için, yalnızca ayrıca verdiğin açık rızayla. Vermezsen uygulama eksiksiz çalışır.'],
            ['Pazar özeti', 'Bildirimleri açtıysan ve ibadet bilgilerine rıza verdiysen o hafta tamamladığın görevler ve not yazdığın günler sayılır. Notlarının metni okunmaz.'],
            ['Google Takvim ve bildirimler', 'Yalnızca sen açarsan; istediğin an Profil sayfasından kapatabilirsin.'],
          ]} />
          <p>Bilgilerin, uygulamadaki formlardan, işaretlemelerinden ve bağlamayı seçtiğin Google hesabından elektronik yolla alınır.</p>
        </Section>

        <Section title="Kimlerle paylaşıyoruz?">
          <p>Uygulama aşağıdaki hizmetlerle çalışır. Bu şirketlerin sunucuları yurt dışında olabilir, yani bilgilerin yurt dışına aktarılabilir.</p>
          <Rows items={[
            ['Supabase', 'Hesabın ve yukarıda sayılan kayıtlar burada saklanır.'],
            ['Cloudflare', 'Uygulamayı yayınlar; istekler ve IP adresin buradan geçer.'],
            ['Google Gemini', 'Yalnızca yapay zekâ önerisine izin verirsen: seçtiğin ibadet ve hedefler, yazdığın alışkanlık adları, alışkanlık düzenin, öğrenim ve çalışma durumun, ders, iş, sınav, uyku ve diğer dolu saatlerin gider. Adın, e-postan, cinsiyetin, notların, tamamladığın görevler, Seri Koruma Modu ve takvim etkinliklerin gitmez. Lise öğrencileri için hiç kullanılmaz.'],
            ['Google Takvim', 'Yalnızca bağlarsan etkinliklerin buradan okunur.'],
            ['Bildirim hizmetleri', 'Bildirimler tarayıcının hizmetinden (Google, Apple, Mozilla veya Microsoft) şifreli olarak geçer.'],
            ['Resend', 'Geri Bildirim’den yazdığın mesajı e-postayla bize ulaştırır. Bu e-postada mesajınla birlikte hitap adın ve e-posta adresin de bulunur.'],
            ['Aladhan', 'Vakitleri istersen yaklaşık konumun, kim olduğun belirtilmeden gönderilir.'],
            ['jsDelivr', 'Ramazan süslemesi buradan yüklenir; bu sırada IP adresini görebilir.'],
          ]} />
          <p>Bunların dışında bilgilerini yalnızca kanun gereği zorunlu olduğumuzda yetkili kurumlarla paylaşırız.</p>
        </Section>

        <Section id="google" title="Google Takvim verilerin">
          <p>
            Uygulama yalnızca okuma izni ister ve Google Takvim’inde hiçbir şeyi değiştiremez. Etkinliklerinin adı, tarihi, saati,
            takvim adı ve katılım durumun takvimini göstermek ve planını dolu saatlerine göre yerleştirmek için o anda okunur.
            Sunucuda saklanmaz, yapay zekâya gönderilmez, reklam için kullanılmaz ve kimseye aktarılmaz.
          </p>
          <p>
            Bağlantıyı Profil sayfasından kestiğinde veya hesabını sildiğinde bağlantı anahtarı silinir ve Google’daki izin geri verilir.
            İzni ayrıca <a className={link} href="https://myaccount.google.com/connections">Google hesabından</a> da kaldırabilirsin.
          </p>
        </Section>

        <Section title="Ne kadar saklıyoruz, nasıl siliyoruz?">
          <p>
            Bilgilerin hesabın açık olduğu sürece saklanır. Uygulamada <strong className="font-semibold text-foreground">Profil, Gizlilik ve hesap, Hesabımı ve bütün verilerimi sil</strong> yolunu
            izlediğinde hesabın, planın, notların, etkinliklerin, bildirim kayıtların, Google bağlantın ve izin kayıtların veritabanından hemen ve kalıcı olarak silinir.
            Bu işlem geri alınamaz.
          </p>
          <p>
            Hizmet sağlayıcıların yedeklerinde ve teknik kayıtlarında bilgiler sınırlı bir süre daha kalabilir. Daha önce gönderdiğin geri bildirim
            e-postaları hesapla birlikte silinmez; silinmelerini istersen {controller.email ? 'bize ayrıca yaz' : 'hesabını silmeden önce Geri Bildirim’den yaz'}.
          </p>
        </Section>

        <Section title="Rızanı geri almak ve hakların">
          <p>
            Yapay zekâ iznini Profil sayfasından kapatabilirsin. İbadet ve özel hâl bilgilerine verdiğin rızayı, uygulama bu bilgiler olmadan
            çalışamadığı için hesabını silerek geri alırsın. Geri almak, önceki kullanımı hukuka aykırı hâle getirmez.
          </p>
          <p>
            KVKK’nın 11. maddesine göre verilerinin işlenip işlenmediğini, neden ve nasıl kullanıldığını ve kimlere aktarıldığını öğrenebilir;
            düzeltilmesini, silinmesini ve bunun aktarılan yerlere bildirilmesini isteyebilir; yalnızca otomatik sistemlerle yapılan bir analizin aleyhine
            sonucuna itiraz edebilir ve kanuna aykırı kullanımdan doğan zararının giderilmesini talep edebilirsin. Başvurunu en geç 30 gün içinde yanıtlarız.
            Yanıttan memnun kalmazsan <a className={link} href="https://www.kvkk.gov.tr">Kişisel Verileri Koruma Kurulu</a>’na şikâyette bulunabilirsin.
          </p>
        </Section>

        <Section title="Değişiklikler">
          <p>Bu metnin anlamını değiştiren bir güncelleme olursa uygulamayı açtığında sana yeniden sorarız.</p>
        </Section>

        <Section lang="en" title="Google user data (English)">
          <p>
            Siyer Takvim is a personal planning calendar. If you choose to connect Google Calendar, the app requests read-only access
            (calendar.readonly). It reads event titles, dates, times, calendar names and your attendance status to show them in your calendar and to keep your plan
            out of your busy hours. Events are read live and are not stored on our servers. We store only your Google account address and an
            encrypted refresh token.
          </p>
          <p>
            Google user data is not sold, not used for advertising, not transferred to others, and not sent to or used to train AI models. Disconnecting in the
            Profile page, or deleting your account there, deletes the token and revokes the access.
          </p>
          <p>
            Siyer Takvim’s use and transfer of information received from Google APIs to any other app will adhere to
            the <a className={link} href="https://developers.google.com/terms/api-services-user-data-policy">Google API Services User Data Policy</a>, including the Limited Use requirements.
          </p>
        </Section>
      </article>
    </main>
  );
}
