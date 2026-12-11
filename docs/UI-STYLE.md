# دليل نظام التصميم — منصة فرص التطوع

> **الإصدار:** 2.0 — تصميم دافئ وإنساني (Warm & Human)
> **الاتجاه البصري:** تباين عالٍ، ألوان دافئة حيوية، أشكال هندسية
> **الحالة:** معتمد للإنتاج — MVP

---

## 1. الفلسفة البصرية — Visual Philosophy

### 1.1 الاتجاه المختار: حديث وجريء (Modern & Bold)

| المبدأ | التطبيق |
|----------|---------|
| **تباين عالٍ** | ألوان أساسية مشبعة على خلفيات محايدة؛ نصوص بتباين ≥ 4.5:1 |
| **ألوان حيوية** | برتقالي أساسي (`#F97316`)، تيل ثانوي (`#0D9488`) |
| **أشكال هندسية** | زوايا محددة (8px/16px)، دوائر كاملة، مثلثات/مضلعات للرسوم |
| **شبكة صارمة** | مسافات مبنية على 4px، حاويات بعرض أقصى 1120px |
| **حركة ذات معنى** | انتقالات 160ms، تأثيرات hover/active واضحة، احترام `prefers-reduced-motion` |

### 1.2 استعارة "ربط الأيدي" — The Connecting Hands Metaphor

الشعار والرسوم مستوحاة من **نبتة تنمو بين يدي متطوعين** — ترمز إلى:
- **ساقان منحنيان** ← يدان ترعيان وتحتضنان
- **نقطة مركزية (بذرة)** ← أثر العطاء النامي
- **نقطتان تيل في الطرفين** ← ثمار النمو المجتمعي

---

## 2. الرموز التصميمية — Design Tokens

جميع الرموز معرفة كـ **CSS Custom Properties** في `app/assets/css/main.css` وتستخدم حصريًا عبر `var(--token-name)`.

### 2.1 لوحة الألوان — Color Palette

#### المقاييس اللونية (Color Scales)
كل لون له مقياس من 9 درجات (50–900) + درجة 950 للمحايدات:

```css
/* Primary — برتقالي دافئ: الطاقة والعطاء */
--color-primary-50:   #FFF7ED;
--color-primary-100:  #FFEDD5;
--color-primary-200:  #FED7AA;
--color-primary-300:  #FDBA74;
--color-primary-400:  #FB923C;
--color-primary-500:  #F97316;   /* Primary Base */
--color-primary-600:  #EA580C;
--color-primary-700:  #C2410C;
--color-primary-800:  #9A3412;
--color-primary-900:  #7C2D12;

/* Secondary — تيل/أخضر مزرق هادئ: النمو والأثر المجتمعي */
--color-secondary-50:  #F0FDFA;
--color-secondary-100: #CCFBF1;
--color-secondary-200: #99F6E4;
--color-secondary-300: #5EEAD4;
--color-secondary-400: #2DD4BF;
--color-secondary-500:  #14B8A6;
--color-secondary-600:  #0D9488;  /* Secondary Base */
--color-secondary-700:  #0F766E;
--color-secondary-800:  #115E59;
--color-secondary-900:  #134E4A;

/* Neutral Warm — محايدات دافئة */
--color-neutral-0:    #FFFFFF;
--color-neutral-50:   #FAFAF9;
--color-neutral-100:  #F5F5F4;
--color-neutral-200:  #E7E5E4;    /* حدود العناصر */
--color-neutral-300:  #D6D3D1;
--color-neutral-400:  #A8A29E;
--color-neutral-500:  #78716C;    /* نص ثانوي */
--color-neutral-600:  #57534E;
--color-neutral-700:  #44403C;
--color-neutral-800:  #292524;    /* نص أساسي */
--color-neutral-900:  #1C1917;
--color-neutral-950:  #0C0A09;
```

#### أدوار الألوان الدلالية (Semantic Color Roles)
**استخدم هذه المتغيرات فقط في المكونات** — لا تستخدم المقاييس الخام مباشرة:

| الرمز | الاستخدام | Light Mode | Dark Mode |
|-------|-----------|------------|-----------|
| `--color-primary` | أزرار رئيسية، روابط، تركيز | `#F97316` | — |
| `--color-primary-hover` | حالة التحويم | `#EA580C` | — |
| `--color-primary-light` | خلفيات خفيفة، badges | `#FFEDD5` | — |
| `--color-secondary` | أزرار ثانوية بارزة | `#0D9488` | — |
| `--color-accent` | نجاح، مؤشرات أثر | `#EA580C` | — |
| `--color-text` | نص أساسي | `#292524` | — |
| `--color-text-muted` | نص ثانوي | `#78716C` | — |
| `--color-background` | خلفية الصفحة | `#FFFBF5` | — |
| `--color-surface` | بطاقات، نماذج | `#FFFFFF` | — |
| `--color-border` | حدود افتراضية | `#E7E5E4` | — |
| `--color-border-focus` | حلقة التركيز | `#F97316` | — |

> **الوضع الداكن:** غير مدعوم — الثيم فاتح دافئ فقط (انظر §6).

#### حالات دلالية (State Colors)
```css
/* نجاح */
--color-success-text:   #166534;
--color-success-bg:     #F0FDF4;
--color-success-border: #BBF7D0;

/* تنبيه */
--color-warning-text:   #92400E;
--color-warning-bg:     #FFFBEB;
--color-warning-border: #FDE68A;

/* خطأ */
--color-error-text:     #991B1B;
--color-error-bg:       #FEF2F2;
--color-error-border:   #FECACA;

/* معلومة */
--color-info-text:      #0F766E;
--color-info-bg:        #F0FDFA;
--color-info-border:    #99F6E4;
```

> **قاعدة تباين:** جميع أزواج نص/خلفية أعلاه تحقق ≥ 4.5:1 (WCAG AA). لا تستخدم اللون وحده لنقل المعنى — ارفق دائمًا بنص/أيقونة.

---

### 2.2 الطباعة — Typography

#### الخط
```css
--font-arabic: 'IBM Plex Sans Arabic', 'IBM Plex Sans', system-ui, sans-serif;
```
- أوزان متاحة: `400` (Regular)، `700` (Bold)
- يُحمّل محليًا من `public/fonts/` — لا استيراد خارجي

#### مقياس الأحجام (Fluid Type Scale)
يستخدم `clamp(min, preferred, max)` للتجاوب السلس:

| الرمز | clamp value | النطاق | الاستخدام |
|-------|-------------|--------|-----------|
| `--text-display` | `clamp(2.5rem, 5vw + 1rem, 4rem)` | 40–64px | Hero main headline |
| `--text-h1` | `clamp(2rem, 4vw + 0.5rem, 3rem)` | 32–48px | Page titles |
| `--text-h2` | `clamp(1.5rem, 3vw + 0.25rem, 2.25rem)` | 24–36px | Section headers |
| `--text-h3` | `clamp(1.25rem, 2vw + 0.25rem, 1.75rem)` | 20–28px | Card titles |
| `--text-h4` | `clamp(1.125rem, 1.5vw + 0.25rem, 1.5rem)` | 18–24px | Sub-headings |
| `--text-body-lg` | `clamp(1.125rem, 1vw + 0.5rem, 1.25rem)` | 18–20px | Lead paragraphs |
| `--text-body` | `clamp(1rem, 0.5vw + 0.5rem, 1.125rem)` | 16–18px | **نص أساسي** |
| `--text-body-sm` | `clamp(0.875rem, 0.25vw + 0.5rem, 1rem)` | 14–16px | Labels, meta |
| `--text-caption` | `clamp(0.75rem, 0.25vw + 0.25rem, 0.875rem)` | 12–14px | Timestamps, hints |

#### الأوزان والخطوط
```css
--font-weight-regular: 400;
--font-weight-medium:  500;   /* عبر font-synthesis */
--font-weight-semibold: 600;  /* عبر font-synthesis */
--font-weight-bold:    700;

--leading-tight:   1.2;   /* للعناوين */
--leading-snug:    1.35;
--leading-normal:  1.6;   /* للنص الأساسي */
--leading-relaxed: 1.8;   /* للنصوص الطويلة */

--tracking-tight:  -0.02em;  /* للعناوين الكبيرة */
--tracking-normal: 0;
--tracking-wide:   0.02em;   /* للـ eyebrow/badges */
```

#### قواعد الاستخدام
- **العناوين:** `font-weight: 700`, `line-height: var(--leading-tight)`, `letter-spacing: var(--tracking-tight)`
- **النص الأساسي:** `font-weight: 400`, `line-height: var(--leading-relaxed)`
- **التسميات (Labels):** `font-weight: 600`, `font-size: var(--text-body-sm)`
- **لا تستخدم `v-html` أو `innerHTML`** — النصوص عبر Vue interpolation أو `textContent` فقط

---

### 2.3 نظام المسافات — Spacing Scale

**أساس 4px** — جميع المسافات مشتقات من هذه الوحدة:

| الرمز | القيمة | الاستخدام المقترح |
|-------|--------|------------------|
| `--space-0` | 0 | reset |
| `--space-1` | 4px | فجوات أيقونة/نص، padding داخلي ضيق |
| `--space-2` | 8px | gaps صغيرة، stack ضيق |
| `--space-3` | 12px | padding حقول، gaps متوسطة |
| `--space-4` | 16px | **وحدة الأساس** — padding بطاقات، gaps قياسية |
| `--space-5` | 20px | مسافات متوسطة+ |
| `--space-6` | 24px | أقسام، stack كبير |
| `--space-8` | 32px | فواصل كبرى |
| `--space-10` | 40px | |
| `--space-12` | 48px | Sections |
| `--space-16` | 64px | Hero, page margins |
| `--space-20` | 80px | |
| `--space-24` | 96px | |

#### توكنات مكونات (Component Spacing Tokens)
```css
/* Insets (padding داخل المكون) */
--space-inset-xs:  var(--space-2);   /* 8px */
--space-inset-sm:  var(--space-3);   /* 12px */
--space-inset-md:  var(--space-4);   /* 16px */
--space-inset-lg:  var(--space-6);   /* 24px */
--space-inset-xl:  var(--space-8);   /* 32px */

/* Stack (margin-block بين العناصر) */
--space-stack-xs:  var(--space-2);
--space-stack-sm:  var(--space-3);
--space-stack-md:  var(--space-4);
--space-stack-lg:  var(--space-6);
--space-stack-xl:  var(--space-8);
--space-stack-2xl: var(--space-12);

/* Inline (gap أفقي) */
--space-inline-xs: var(--space-2);
--space-inline-sm: var(--space-3);
--space-inline-md: var(--space-4);
--space-inline-lg: var(--space-6);
```

> **قاعدة:** لا تستخدم قيمًا اعتباطية (مثل `13px`، `22px`). إن احتجت قيمة غير موجودة، أضفها للتوكنز أولاً.

---

### 2.4 الزوايا — Border Radius

| الرمز | القيمة | الاستخدام |
|-------|--------|-----------|
| `--radius-none` | 0 | صور، عناصر ملتصقة بالحافة |
| `--radius-xs` | 4px | Badges صغيرة، مؤشرات |
| `--radius-sm` | 6px | حقول نماذج صغيرة |
| `--radius-md` | **8px** | `--radius-control` — أزرار، حقول، selects |
| `--radius-lg` | 12px | Panels، modals |
| `--radius-xl` | **16px** | `--radius-card` — بطاقات، containers |
| `--radius-2xl` | **24px** | `--radius-panel` — Hero، sections كبيرة |
| `--radius-full` | 9999px | طوابع (badges)، أقراص، avatars |

---

### 2.5 الظلال — Shadows

نظام طبقي من 6 مستويات + ظلال ملونة للعلامة التجارية:

```css
/* ظلال محايدة دافئة */
--shadow-xs:  0 1px 2px rgba(41, 37, 36, 0.04);
--shadow-sm:  0 1px 3px rgba(41, 37, 36, 0.06), 0 1px 2px rgba(41, 37, 36, 0.04);
--shadow-md:  0 4px 6px rgba(41, 37, 36, 0.05), 0 2px 4px rgba(41, 37, 36, 0.03);  /* --shadow-card */
--shadow-lg:  0 10px 15px rgba(41, 37, 36, 0.06), 0 4px 6px rgba(41, 37, 36, 0.04); /* --shadow-card-hover */
--shadow-xl:  0 20px 25px rgba(41, 37, 36, 0.08), 0 8px 10px rgba(41, 37, 36, 0.05); /* --shadow-elevated */
--shadow-2xl: 0 25px 50px rgba(41, 37, 36, 0.1), 0 12px 24px rgba(41, 37, 36, 0.06);

/* ظلال تركيز */
--shadow-focus:       0 0 0 3px var(--color-primary-light);
--shadow-focus-error: 0 0 0 3px var(--color-error-bg);

/* ظلال العلامة التجارية (للحظات مميزة) */
--shadow-primary:      0 8px 20px rgba(249, 115, 22, 0.25);
--shadow-primary-sm:   0 4px 12px rgba(249, 115, 22, 0.18);
--shadow-secondary:    0 8px 20px rgba(13, 148, 136, 0.2);
--shadow-accent:       0 8px 20px rgba(34, 197, 94, 0.2);
```

لا يوجد وضع داكن — الظلال الدافئة للثيم الفاتح فقط.

---

### 2.6 التحولات — Transitions

```css
--transition-fast:   120ms ease;      /* hover states بسيطة */
--transition-base:   160ms ease;      /* **الافتراضي** — معظم التفاعلات */
--transition-slow:   240ms ease;      /* توسع/انكماش panels */
--transition-spring: 300ms cubic-bezier(0.34,1.56,0.64,1); /* تأثيرات مرحة */
```

---

### 2.7 نقاط التحول — Breakpoints

```css
--bp-sm:  640px;   /* mobile landscape / small tablet */
--bp-md:  768px;   /* tablet portrait */
--bp-lg:  1024px;  /* desktop small */
--bp-xl:  1280px;  /* desktop standard */
--bp-2xl: 1536px;  /* wide desktop */
```

**استراتيجية Mobile-First:** اكتب CSS للجوّال أولاً، ثم أضف `@media (min-width: var(--bp-*))` للتوسعة.

---

### 2.8 عرض الحاويات — Container Widths

```css
--container-sm:  640px;
--container-md:  768px;
--container-lg:  1024px;
--container-xl:  1120px;   /* **العرض الأقصى للمحتوى الرئيسي** */
--container-2xl: 1280px;
```

الفئة `.container` تطبق: `width: min(100%, var(--container-xl)); margin-inline: auto;`

---

### 2.9 Z-Index Scale

```css
--z-dropdown:   100;
--z-sticky:     200;   /* Header */
--z-fixed:      300;
--z-modal-backdrop: 400;
--z-modal:      500;
--z-popover:    600;
--z-tooltip:    700;
```

---

## 3. المكونات — Components

جميع المكونات مبنية كـ **Vue SFCs** مع `<style scoped>` وتستخدم التوكنز أعلاه حصريًا.

### 3.1 الأزرار — Buttons

#### المتغيرات (Variants)
| الفئة | الوصف | الاستخدام |
|--------|--------|-----------|
| `.btn--primary` | إجراء أساسي واحد لكل شاشة | نشر، تقديم، حفظ |
| `.btn--secondary` | إجراء ثانوي/بديل | إلغاء، نسخة، ثانوي |
| `.btn--outline` | إجراء ثانوي بارز | روابط بأسلوب زر |
| `.btn--ghost` | إجراء ثانوي هادئ | إغلاق، back links |
| `.btn--danger` | إجراء مدمر | حذف، إلغاء تأكيدي |
| `.btn--danger-text` | نص مدمر | زر إلغاء في نموذج |

#### الأحجام (Sizes)
| الفئة | الارتفاع الأدنى | padding | حجم الخط |
|--------|----------------|---------|----------|
| `.btn--sm` | 40px | 8px 16px | 14px |
| `.btn` (default) | 48px | 12px 24px | 16px |
| `.btn--lg` | 56px | 16px 32px | 18px |

#### الحالات (States)
- **Default:** ألوان الأساس
- **Hover:** `transform: translateY(-2px)` + shadow ملون + تغميق اللون
- **Active:** `transform: translateY(0)` + لون أغمق
- **Focus-visible:** حلقة 3px `--color-border-focus` + offset 3px
- **Disabled:** `opacity: 0.6`, `cursor: not-allowed`, بدون transform/shadow

#### أمثلة
```html
<!-- Primary CTA -->
<button class="btn btn--primary btn--lg">
  <svg class="btn-icon" ...></svg>
  انشر فرصة
</button>

<!-- Secondary -->
<button class="btn btn--secondary">تراجع</button>

<!-- Danger confirmation -->
<button class="btn btn--danger">تأكيد الحذف</button>

<!-- Ghost back link -->
<a class="btn btn--ghost btn--back" href="/">
  <svg class="btn-icon" ...></svg>
  العودة
</a>
```

---

### 3.2 الحقول — Form Fields

#### الهيكل الموحد
```html
<label class="form-field">
  <span class="form-label">التسمية <span class="required" aria-hidden="true">*</span></span>
  <input v-model="value" type="text" class="form-input" placeholder="نص إرشادي">
</label>
```

#### الفئات
| الفئة | العنصر | ملاحظات |
|--------|--------|---------|
| `.form-field` | wrapper (grid) | gap: 8px |
| `.form-field--full` | grid-column: 1/-1 | للحقول عريضة (textarea) |
| `.form-label` | التسمية | bold, 14px, نص أساسي |
| `.required` | نجمة الإلزامية | لون الخطأ، `aria-hidden` |
| `.form-input` | input/text/email/tel/date | 48px ارتفاع، padding 12px 16px |
| `.form-textarea` | textarea | min-height 120px، resize vertical |
| `.form-select` | select | appearance: none، أيقونة سهم مخصصة |

#### الحالات
| الحالة | الحد | الظل | خلفية |
|---------|------|------|--------|
| Default | `--color-border` | — | `--color-surface` |
| Hover | `--color-border-strong` | — | — |
| Focus | `--color-border-focus` | `--shadow-focus` | — |
| Error | `--color-error-text` | `--shadow-focus-error` | — |
| Disabled | `--color-border` | — | `--color-surface-hover`، opacity 0.6 |

---

### 3.3 البطاقات — Cards

#### الفئة الأساسية: `.card`
```css
.card {
  padding: var(--space-6);           /* 24px */
  border: 1px solid var(--color-border);
  border-radius: var(--radius-card);  /* 16px */
  background: var(--color-surface);
  box-shadow: var(--shadow-card);
}
```

#### المتغيرات
| الفئة | الاستخدام | ميزات إضافية |
|--------|-----------|---------------|
| `.card--opportunity` | كرت فرصة في القائمة | hover: translateY(-4px) + border-primary + shadow-lg |
| `.card--detail` | صفحة تفاصيل الفرصة | border-block-start: 5px solid secondary |
| `.card--application` | قسم التقديم | — |
| `.card--management` | صفحة الإدارة | border-block-start: 5px solid primary |
| `.card--status` | متابعة الطلب | border-block-start: 5px solid secondary |

#### هيكل البطاقة القياسي
```html
<article class="card card--variant">
  <header class="card-header">
    <div class="card-title-group">
      <h3 class="card-title">العنوان</h3>
      <p class="card-organization">الجهة</p>
    </div>
    <span class="badge badge--success">متاحة</span>
  </header>

  <p class="card-description">الوصف...</p>

  <div class="card-meta">
    <span class="meta-item">...</span>
  </div>

  <div class="card-progress">...</div>

  <a class="btn btn--primary btn--full" href="...">إجراء</a>
</article>
```

---

### 3.4 الطوابع — Badges

```html
<span class="badge badge--success">
  <svg class="badge-dot" ...></svg>
  متاحة
</span>
```

| الفئة | اللون | الاستخدام |
|--------|-------|-----------|
| `.badge--success` | أخضر/accent | متاحة، مؤكد، نجاح |
| `.badge--warning` | برتقالي/secondary | مكتملة، تنبيه |
| `.badge--neutral` | محايد/neutral | مغلقة، ملغى، افتراضي |
| `.badge--error` | أحمر/error | خطأ، خطر |
| `.badge--primary` | أزرق/primary | معلومات، إجراءات |

**الحجم:** `padding: 4px 12px`, `font-size: var(--text-caption)`, `border-radius: full`

---

### 3.5 التنبيهات — Alerts

```html
<div class="alert alert--success">
  <svg class="alert-icon" ...></svg>
  <div class="alert-content">
    <h3 class="alert-title">عنوان</h3>
    <p>رسالة تفصيلية</p>
  </div>
</div>
```

| الفئة | الاستخدام | ألوان |
|--------|-----------|-------|
| `.alert--success` | نجاح، تأكيد | accent |
| `.alert--error` | خطأ، فشل | error |
| `.alert--warning` | تحذير، تأكيد مدمر | warning |
| `.alert--detailed` | مع أيقونة كبيرة + إجراءات | — |

**الحلقة الجانبية:** `border-inline-start: 4px solid` باللون الدلالي للتحذير/الخطأ.

---

### 3.6 شريط التقدم — Progress Bar

```html
<progress :value="confirmed" :max="required" class="progress-bar" aria-label="المقاعد المحجوزة"></progress>
```

- ارتفاع: 8px، زوايا full
- خلفية: `rgba(0,102,255,.15)`
- قيمة: `linear-gradient(90deg, primary, secondary)`
- اتجاه `rtl` لدعم RTL

---

### 3.7 الحالات الفارغة/التحميل/الخطأ — States

```html
<!-- Loading -->
<p class="state state--loading" role="status">
  <span class="spinner" aria-hidden="true"></span>
  جارٍ التحميل...
</p>

<!-- Error -->
<div class="state state--error" role="alert">
  <svg class="state-icon" ...></svg>
  <p>حدث خطأ</p>
  <button class="btn btn--primary" @click="retry">إعادة المحاولة</button>
</div>

<!-- Empty -->
<section class="state state--empty" aria-labelledby="empty-title">
  <svg class="state-illustration" ...></svg>
  <h3 id="empty-title" class="state-title">لا توجد نتائج</h3>
  <p class="state-description">وصف...</p>
  <a class="btn btn--secondary btn--lg" href="...">إجراء</a>
</section>
```

---

## 4. الأنماط المشتركة — Shared Patterns

### 4.1 الرأس — Header (AppHeader)
- `position: sticky`, `top: 0`, `z-index: var(--z-sticky)`
- خلفية شفافة مع `backdrop-filter: blur(16px)`
- شعار أفقي SVG (`logo-horizontal.svg`)
- تنقل: رابط عادي + زر أساسي "نشر فرصة"

### 4.2 البطل — Hero Section
```html
<header class="hero">
  <div class="hero-content">
    <div class="hero-text">
      <p class="hero-eyebrow"><span class="hero-dot"></span>وصف قصير</p>
      <h1 class="hero-title">عنوان رئيسي<br><span class="hero-highlight">مُبرز</span></h1>
      <p class="hero-copy">فقرة وصفية...</p>
      <div class="hero-actions">أزرار</div>
    </div>
    <div class="hero-visual">
      <svg class="hero-illustration" ...></svg>
    </div>
  </div>
</header>
```
- خلفية: تدرج كريمي دافئ (`#FFF7ED` → `#FFFBF5` → `#FEF9F3`)
- نمط شبكي خفيف (`::after`) + دوائر `::before`
- رسوم SVG هندسية تمثل "ربط الأيدي"
- على الشاشات < 768px: عمودي، الرسم مخفي

### 4.3 اللوحات — Panels (نموذج النشر)
- `.panel`: حاوية بخلفية surface، حدود، ظل card
- رأس مع عنوان + زر إغلاق (ghost)
- نموذج بحقول على شبكة (2 عمود ≥ 640px)
- حالات: نجاح (alert مفصل)، خطأ، تحميل

### 4.4 قائمة الفرص — Opportunities Grid
- CSS Grid: `1fr` (mobile) → `repeat(2, 1fr)` (≥ 768px) → `repeat(3, 1fr)` (≥ 1024px)
- كل بطاقة: `.card--opportunity` مع تأثير hover
- فلاتر: بحث + select نوع الموقع في `.filters` card

---

## 5. إمكانية الوصول — Accessibility

### 5.1 قائمة التحقق (Checklist)
- [x] **HTML دلالي:** `header`, `main`, `section`, `article`, `nav`, `form`, `dl/dt/dd`
- [x] **ترتيب العناوين:** h1 → h2 → h3 منطقي في كل صفحة
- [x] **التسميات:** كل حقل `<label>` مرتبط بـ `for`/`id` أو يغلف `input`
- [x] **التركيز المرئي:** `outline: 3px solid var(--color-border-focus); outline-offset: 3px` على جميع العناصر التفاعلية
- [x] **تباين الألوان:** جميع أزواج النص/خلفية ≥ 4.5:1
- [x] **اللون ليس وحيد المعنى:** أيقونات/نص ترافق badges، alerts، states
- [x] **لغة الصفحة:** `<html lang="ar" dir="rtl">`
- [x] **خصائص منطقية:** `margin-inline`, `padding-inline`, `border-inline-start`, `text-align: start`
- [x] **SVG dekorative:** `aria-hidden="true"` مع `<title>`/`<desc>` للرسوم المعبرة
- [x] `prefers-reduced-motion`: إلغاء جميع الانتقالات/الحركات
- [ ] `prefers-color-scheme: dark`: غير مدعوم — الثيم فاتح دافئ فقط

### 5.2 ARIA Patterns المستخدمة
| النمط | التنفيذ |
|-------|---------|
| `role="status"` | رسائل التحميل، نجاح النسخ |
| `role="alert"` | أخطاء النماذج، رسائل النظام |
| `aria-label` | أزرار أيقونية، روابط أيقونية |
| `aria-labelledby` | ربط العناوين بالمناطق |
| `aria-describedby` | ربط رسائل الخطأ بالحقول (عند الحاجة) |
| `aria-expanded` / `aria-controls` | أزرار التبديل (نشر/إلغاء) |
| `aria-live="polite"` | رسائل النسخ، تحديثات غير حرجة |

---

## 6. الوضع الداكن — Dark Mode

### 6.1 الاستراتيجية
- **غير مدعوم** — الثيم دافئ فاتح فقط في MVP
- لا توجد قاعدة `@media (prefers-color-scheme: dark)` في CSS؛ كل الأسطح فاتحة دافئة دائمًا

### 6.2 تغييرات رئيسية
لا توجد تغييرات داكنة — الثيم الفاتح الدافئ هو الوحيد المعتمد.

### 6.3 صور SVG
- الشعارات والرسوم تستخدم `currentColor` أو ألوان التوكنز الدافئة عبر CSS variables في `fill`/`stroke`
- لا `filter: invert()` مطلوبة

---

## 7. الشعار والأيقونات — Logo & Icons

### 7.1 الشعار الرئيسي — Logo
**الملف:** `public/logo.svg`
- أيقونة مربعة برتقالية (`#F97316`) بزوايا دائرية (`rx=10`)
- ساقان منحنيان أبيضان من النواة = يدان ترعيان
- نقطتان تيل (`#0D9488`) عند طرفي الساقين = ثمار النمو
- دائرة نواة بيضاء سفلية مركزية = بذرة الأثر

### 7.2 الشعار الأفقي — Horizontal Logo
**الملف:** `public/logo-horizontal.svg`
- أيقونة مربعة برتقالية + نص "فُرص" بخط IBM Plex Sans Arabic ‏Bold ‏22px بلون بني داكن (`#292524`)
- يستخدم في **AppHeader**

### 7.3 أيقونات الواجهة — UI Icons
- **جميع الأيقونات SVG مضمّنة (inline)** — لا مكتبات خارجية
- `stroke="currentColor"` — ترث لون النص
- `stroke-width: 1.8–2.5` حسب الحجم
- `stroke-linecap="round"`, `stroke-linejoin="round"`
- أحجام قياسية: 16px, 18px, 20px, 22px, 24px, 32px, 40px

### 7.4 الرسوم التوضيحية — Illustrations
- Hero: `hero-illustration` (SVG مضمن في `index.vue`)
- Empty states: رسوم SVG بسيطة لكل حالة
- جميعها تستخدم `currentColor` أو ألوان التوكنز عبر CSS variables في `fill`/`stroke`

---

## 8. قواعد الترميز — Coding Standards

### 8.1 CSS
- **متغيرات فقط** — لا قيم صريحة للألوان/المسافات/الظلال/الزوايا
- **Scoped styles** — `<style scoped>` في كل مكون Vue
- **لا `@import` خارجي** — كل CSS في `main.css` أو scoped
- **Mobile-First** — `@media (min-width: ...)` فقط
- **خصائص منطقية** — `margin-inline`, `padding-inline`, `border-inline-start`, `inset-inline-start`

### 8.2 Vue Templates
- لا `v-html` ولا `innerHTML`
- نصوص المستخدم/الخادم عبر `{{ }}` أو `textContent`
- `aria-*` على كل عنصر تفاعلي معقد
- `type="button"` على الأزرار غير `submit`

### 8.3命名规范 (Naming Conventions)
| النوع | النمط | مثال |
|------|-------|------|
| CSS Custom Properties | `--kebab-case` | `--color-primary-500` |
| CSS Classes (BEM-like) | `.block__element--modifier` | `.card__title--large` |
| Vue Components | `PascalCase` | `AppHeader.vue` |
| Composables/Utils | `kebab-case` | `filter-opportunities.ts` |
| TypeScript Types | `PascalCase` | `PublicOpportunity` |

---

## 9. قائمة المراجعة للتعديلات المستقبلية — Change Checklist

عند إضافة/تعديل مكون أو صفحة:

- [ ] استخدم **توكنز التصميم فقط** (`var(--token)`) — لا قيم صريحة
- [ ] اتبع **Mobile-First** مع `@media (min-width: var(--bp-*))`
- [ ] أضف **حالات التركيز** (`:focus-visible`) بوضوح
- [ ] اختبر **Dark Mode** (محاكاة في DevTools)
- [ ] اختبر **RTL** واتجاه النص العربي
- [ ] تحقق من **التباين** (أدوات DevTools → Accessibility)
- [ ] احترم `prefers-reduced-motion`
- [ ] استخدم **HTML دلالي** و ARIA عند الحاجة
- [ ] وثق أي توكنز جديدة في هذا الملف
- [ ] شغّل `npm test` وتأكد من عدم كسر الموجود

---

## 10. المراجع السريعة — Quick Reference

### ألوان الاستخدام الشائع
```css
/* نص أساسي */           color: var(--color-text);
/* نص ثانوي */           color: var(--color-text-muted);
/* خلفية صفحة */         background: var(--color-background);
/* سطح بطاقة */          background: var(--color-surface);
/* حد افتراضي */         border: 1px solid var(--color-border);
/* حد تركيز */           box-shadow: var(--shadow-focus);
/* زر أساسي */           background: var(--color-primary); color: var(--color-primary-text);
/* نجاح */               color: var(--color-success-text); background: var(--color-success-bg);
/* خطأ */                color: var(--color-error-text); background: var(--color-error-bg);
/* ظل بطاقة */           box-shadow: var(--shadow-card);
/* ظل بطاقة هوفر */       box-shadow: var(--shadow-card-hover);
/* نصف قطر زر/حقل */     border-radius: var(--radius-control);
/* نصف قطر بطاقة */       border-radius: var(--radius-card);
/* مسافة أساس */         gap: var(--space-4); padding: var(--space-4);
/* خط عنوان */           font-size: var(--text-h2); font-weight: 700; line-height: var(--leading-tight);
/* خط نص */              font-size: var(--text-body); line-height: var(--leading-relaxed);
```

### نقاط التحول الشائعة
```css
@media (min-width: 640px)  { /* ≥ sm */ }
@media (min-width: 768px)  { /* ≥ md */ }
@media (min-width: 1024px) { /* ≥ lg */ }
```

---

> **ملاحظة:** هذا المستند هو **المرجع الوحيد** لنظام التصميم. أي قرار بصري يجب أن يرجع إليه. عند توسع المشروع، يمكن فصل الأقسام إلى ملفات مستقلة (`COLORS.md`, `TYPOGRAPHY.md`, `COMPONENTS.md`) مع إبقاء هذا الملف كنقطة دخول (Index).