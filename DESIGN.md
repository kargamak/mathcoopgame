# DESIGN.md — Rakam Denklem

## Brand & Visual Tone
- **Yönelim:** Koyu Odak (Dark Minimalist), keskin, sakin, dikkat dağıtmayan zihinsel bulmaca atmosferi.
- **Amaç:** Oyuncunun yalnızca denkleme ve `0–9` rakam seçimlerine odaklanmasını sağlamak; yüksek kontrastlı tipografi ve net durum geri bildirimleriyle bilişsel yükü azaltmak.

## Color Tokens
- **Yüzeyler (Surfaces):**
  - `--bg-canvas`: `#0B0F17` (ana arka plan — derin koyu arduvaz)
  - `--bg-elevated`: `#131A26` (denklem panosu ve kartlar)
  - `--bg-subtle`: `#1B2434` (ikincil yüzeyler, rakam tuşları, boş kutular)
  - `--bg-hover`: `#243047` (etkileşimli tuş üzeri)
  - `--bg-active`: `#2D3B56` (basılma durumu)
- **Metin (Text):**
  - `--text-primary`: `#F1F5F9` (denklem rakamları, başlıklar, ana metin)
  - `--text-secondary`: `#94A3B8` (etiketler, ikincil açıklamalar)
  - `--text-muted`: `#64748B` (boş slot harfleri `a..e`, pasif yardımcı metin)
- **Vurgu & Semantik (Accent & Semantic):**
  - `--accent-focus`: `#38BDF8` (gök mavisi — aktif seçili slot ve odak halkası)
  - `--accent-focus-bg`: `rgba(56, 189, 248, 0.14)`
  - `--color-success`: `#34D399` (zümrüt — doğru çözüm ve tamamlanan adım)
  - `--color-success-bg`: `rgba(52, 211, 153, 0.14)`
  - `--color-warning`: `#FBBF24` (amber — ipucu ve dikkat gerektiren durum)
  - `--color-warning-bg`: `rgba(251, 191, 36, 0.14)`
  - `--color-danger`: `#F87171` (mercan kırmızı — yanlış sonuç / çakışan slot / bölme hatası)
  - `--color-danger-bg`: `rgba(248, 113, 113, 0.14)`
- **Kenarlıklar (Borders):**
  - `--border-subtle`: `#263248`
  - `--border-strong`: `#334155`

## Typography Scale
- **Font Aileleri:**
  - `--font-sans`: `'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`
  - `--font-mono`: `'JetBrains Mono', 'Fira Code', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`
- **Ölçek & Kurallar:**
  - Tüm rakamlar, slot değerleri, hedefler ve skorlar `font-variant-numeric: tabular-nums` kullanır.
  - Denklem slotu ve hedef: `1.5rem–2.25rem`, ağırlık `700`, monospace.
  - Tuş takımı rakamları: `1.375rem`, ağırlık `600`, monospace.
  - Gövde metni: `0.9375rem`, satır yüksekliği `1.5`.
  - Yardımcı etiketler / rozetler: `0.75rem–0.8125rem`, ağırlık `500–600`.

## Spacing & Radius
- **Temel Birim:** `4px` / `8px` ritmi (`--space-1: 4px`, `--space-2: 8px`, `--space-3: 12px`, `--space-4: 16px`, `--space-6: 24px`, `--space-8: 32px`).
- **Maksimum Konteyner Genişliği:** `640px` (tek kolon, ortalanmış odak alanı).
- **Yuvarlatma (Radius):**
  - `--radius-sm`: `8px`
  - `--radius-md`: `12px`
  - `--radius-lg`: `16px`
  - `--radius-full`: `9999px`

## Component & Motion Rules
- **Dokunma Hedefleri:** Mobil ve dokunmatik ekranlarda tüm tuşlar ve slot kutuları en az `48px × 48px`.
- **Odak & Erişilebilirlik:** Tüm etkileşimli öğeler yerel `<button>` elemanlarıdır; net `:focus-visible` `2px solid #38BDF8` halkası ve `aria-label` taşır.
- **Etkileşim Durumları:** `default`, `hover`, `active` (hafif `translateY(1px)` dokunsal tepki), `focus-visible`, `disabled`, `error`, `success`, `hint`.
- **Hareket:** Durum geçişleri `140ms cubic-bezier(0.2, 0.8, 0.2, 1)`. `@media (prefers-reduced-motion: reduce)` altında tüm animasyon ve geçişler devre dışı kalır.

## Do / Don't
- **Do:** Denklemi tek bakışta okunur kıl; boşlukları büyük, operatörleri (`·`, `÷`, `−`, `+`) nefes alacak boşlukla yerleştir.
- **Do:** Yanlış cevaplarda yalnızca "Yanlış" demek yerine hesaplanan sonucu (`Senin sonucun: X`) ve bölme hatalarını net Türkçe ile bildir.
- **Don't:** Gratuitous neon gölgeler, mor/pembe gradyanlar, dikkati dağıtan konfeti yağmurları veya gereksiz kart içi kart yığınları kullanma.
