<script setup lang="ts">
import { onUnmounted } from 'vue';
import type { SubmittedApplication, SubmitApplicationInput } from '../../../shared/types/application';
import type { PublicOpportunity } from '../../../shared/types/opportunity';
import { formatOpportunityDate } from '../../utils/format-date';

const route = useRoute();
const opportunityId = typeof route.params.id === 'string' ? route.params.id : '';
const isSubmitting = ref(false);
const submitError = ref('');
const submittedApplication = ref<SubmittedApplication | null>(null);
const applicationForm = reactive<SubmitApplicationInput>({
  full_name: '',
  email: '',
  whatsapp_number: '',
  bio_or_skills: null,
});
const {
  data,
  pending,
  error,
  refresh,
} = await useFetch<PublicOpportunity>(
  `/api/opportunities/${encodeURIComponent(opportunityId)}`,
);

// Toast system for copy feedback
const copyToast = ref<{ message: string; type: 'success' | 'error'; visible: boolean }>({
  message: '',
  type: 'success',
  visible: false,
});

let copyToastTimer: number | null = null;

function showCopyToast(message: string, type: 'success' | 'error') {
  copyToast.value = { message, type, visible: true };
  
  if (copyToastTimer) {
    clearTimeout(copyToastTimer);
  }
  
  copyToastTimer = window.setTimeout(() => {
    copyToast.value.visible = false;
  }, 3000);
}

onUnmounted(() => {
  if (copyToastTimer) {
    clearTimeout(copyToastTimer);
  }
});

async function submitApplication() {
  if (!data.value) {
    return;
  }

  submitError.value = '';
  isSubmitting.value = true;

  try {
    submittedApplication.value = await $fetch<SubmittedApplication>(
      `/api/opportunities/${encodeURIComponent(opportunityId)}/applications`,
      {
        method: 'POST',
        body: { ...applicationForm },
      },
    );
    data.value.remaining_volunteers = submittedApplication.value.remaining_volunteers;
  } catch (requestError: unknown) {
    const responseData = typeof requestError === 'object'
      && requestError !== null
      && 'data' in requestError
      ? requestError.data
      : null;
    const message = typeof responseData === 'object'
      && responseData !== null
      && 'message' in responseData
      ? responseData.message
      : null;
    const statusCode = typeof requestError === 'object'
      && requestError !== null
      && 'statusCode' in requestError
      ? requestError.statusCode
      : typeof requestError === 'object' && requestError !== null && 'status' in requestError
        ? requestError.status
        : null;
    if (statusCode === 409) {
      await refresh();
      return;
    }
    submitError.value = typeof message === 'string'
      ? message
      : 'تعذر إرسال الطلب حاليًا. يرجى المحاولة مرة أخرى.';
  } finally {
    isSubmitting.value = false;
  }
}

function fieldError(field: 'full_name' | 'email' | 'whatsapp_number'): boolean {
  if (!submitError.value) {
    return false;
  }
  const msg = submitError.value;
  const checks: Record<string, boolean> = {
    full_name: msg.includes('الاسم'),
    email: msg.includes('البريد') || msg.includes('بريد'),
    whatsapp_number: msg.includes('واتساب') || msg.includes('الهاتف') || msg.includes('رقم'),
  };
  if (!checks.full_name && !checks.email && !checks.whatsapp_number) {
    return true;
  }
  return checks[field] ?? false;
}

async function copyTrackingLink() {
  if (!submittedApplication.value) {
    return;
  }

  try {
    await navigator.clipboard.writeText(new URL(
      submittedApplication.value.tracking_url,
      window.location.origin,
    ).toString());
    showCopyToast('تم نسخ رابط المتابعة.', 'success');
  } catch {
    showCopyToast('تعذر النسخ تلقائيًا. افتح الرابط ثم انسخه من شريط العنوان.', 'error');
  }
}
</script>

<template>
  <div class="detail-page">
    <a class="btn btn--ghost btn--back" href="/#opportunities">
      <svg class="btn-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M5 12h14m-6-6 6 6-6 6" />
      </svg>
      العودة إلى الفرص المتاحة
    </a>

    <p v-if="pending" class="state state--loading" role="status">
      <span class="spinner" aria-hidden="true"></span>
      جارٍ تجهيز تفاصيل الفرصة...
    </p>

    <div v-else-if="error" class="state state--error" role="alert">
      <svg class="state-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="12" cy="12" r="10" />
        <path d="M12 8v4M12 16h.01" />
      </svg>
      <p>{{ error.data?.message ?? 'هذه الفرصة غير متاحة أو لم تعد موجودة.' }}</p>
      <button type="button" class="btn btn--primary" :disabled="pending" @click="refresh">إعادة المحاولة</button>
    </div>

    <template v-else-if="data">
      <article class="card card--detail" aria-labelledby="detail-title">
        <header class="card-header">
          <div>
            <p class="eyebrow">فرصة تصنع أثرًا</p>
            <h1 id="detail-title" class="card-title">{{ data.title }}</h1>
            <p class="card-organization">{{ data.organization_name }}</p>
          </div>
          <span class="badge" :class="data.remaining_volunteers > 0 ? 'badge--success' : 'badge--warning'">
            <svg class="badge-dot" aria-hidden="true" viewBox="0 0 8 8">
              <circle cx="4" cy="4" r="4" fill="currentColor" />
            </svg>
            {{ data.remaining_volunteers > 0 ? 'متاحة للتقديم' : 'اكتملت المقاعد' }}
          </span>
        </header>

        <p class="card-description">{{ data.description }}</p>

        <dl class="details-grid">
          <div class="detail-item">
            <dt class="detail-label">الموقع</dt>
            <dd class="detail-value">{{ data.is_remote ? 'عن بُعد' : data.location }}</dd>
          </div>
          <div class="detail-item">
            <dt class="detail-label">المقاعد المتبقية</dt>
            <dd class="detail-value"><strong>{{ data.remaining_volunteers }}</strong> من {{ data.required_volunteers }}</dd>
          </div>
          <div v-if="data.start_date" class="detail-item">
            <dt class="detail-label">تاريخ البداية</dt>
            <dd class="detail-value">{{ formatOpportunityDate(data.start_date) }}</dd>
          </div>
          <div v-if="data.end_date" class="detail-item">
            <dt class="detail-label">تاريخ النهاية</dt>
            <dd class="detail-value">{{ formatOpportunityDate(data.end_date) }}</dd>
          </div>
        </dl>
      </article>

      <section class="card card--application" aria-labelledby="application-heading">
        <h2 id="application-heading" class="section-title">التقديم على الفرصة</h2>

        <!-- Success State with Animated Checkmark -->
        <Transition v-if="submittedApplication" name="fade" appear>
          <div class="alert alert--success alert--detailed alert-slide" role="status">
            <div class="alert-icon alert-icon--lg checkmark">
              <svg class="checkmark__svg" aria-hidden="true" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="16" cy="16" r="14" />
                <path d="m9 16 5 5 9-10" />
              </svg>
            </div>
            <div class="alert-content">
              <h3 class="alert-title">مقعدك محجوز، شكرًا لعطائك</h3>
              <p>يسعدنا انضمامك إلى هذه المبادرة ومساهمتك في صنع أثر مجتمعي.</p>
              <p v-if="submittedApplication.opportunity_status === 'completed'">اكتملت المقاعد المتاحة لهذه الفرصة.</p>
              <p>احتفظ بالرابط الخاص لمتابعة الطلب أو إلغائه:</p>
              <div class="alert-actions">
                <a class="btn btn--primary" :href="submittedApplication.tracking_url" target="_blank" rel="noopener">
                  فتح صفحة متابعة الطلب
                </a>
                <button class="btn btn--secondary" type="button" @click="copyTrackingLink">
                  نسخ رابط المتابعة
                </button>
              </div>
            </div>
          </div>
        </Transition>

        <!-- Full State -->
        <p v-else-if="data.remaining_volunteers === 0" class="alert alert--warning" role="status">
          <svg class="alert-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
            <path d="M12 9v4M12 17h.01" />
          </svg>
          اكتملت المقاعد المتاحة لهذه الفرصة، ولا يمكن استقبال طلبات جديدة.
        </p>

        <!-- Application Form -->
        <form v-else class="form" @submit.prevent="submitApplication">
          <p class="form-notice">
            <svg class="form-notice-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <rect x="5" y="10" width="14" height="11" rx="2" />
              <path d="M8 10V7a4 4 0 0 1 8 0v3" />
            </svg>
            <span>بياناتك تبقى خاصة ولا تظهر في صفحة الفرص العامة.</span>
          </p>

          <div class="form-grid">
            <label class="form-field">
              <span class="form-label">الاسم الكامل <span class="required" aria-hidden="true">*</span></span>
              <input v-model="applicationForm.full_name" type="text" autocomplete="name" required class="form-input" :class="{ 'form-input--error': fieldError('full_name') }" :aria-invalid="fieldError('full_name') || undefined" :aria-describedby="fieldError('full_name') ? 'application-submit-error' : undefined" :disabled="isSubmitting" placeholder="أحمد محمد علي">
            </label>

            <label class="form-field">
              <span class="form-label">البريد الإلكتروني <span class="required" aria-hidden="true">*</span></span>
              <input v-model="applicationForm.email" type="email" autocomplete="email" required class="form-input" :class="{ 'form-input--error': fieldError('email') }" :aria-invalid="fieldError('email') || undefined" :aria-describedby="fieldError('email') ? 'application-submit-error' : undefined" :disabled="isSubmitting" placeholder="ahmed@example.com">
            </label>

            <label class="form-field">
              <span class="form-label">رقم الواتساب <span class="required" aria-hidden="true">*</span></span>
              <input v-model="applicationForm.whatsapp_number" type="tel" autocomplete="tel" inputmode="tel" required class="form-input" :class="{ 'form-input--error': fieldError('whatsapp_number') }" :aria-invalid="fieldError('whatsapp_number') || undefined" :aria-describedby="fieldError('whatsapp_number') ? 'application-submit-error' : undefined" :disabled="isSubmitting" placeholder="05XXXXXXXX">
            </label>

            <label class="form-field form-field--full">
              <span class="form-label">نبذة أو مهارات (اختياري)</span>
              <textarea v-model="applicationForm.bio_or_skills" rows="4" class="form-textarea" :disabled="isSubmitting" placeholder="أخبرنا عن خبرتك أو مهاراتك ذات الصلة..."></textarea>
            </label>
          </div>

          <p v-if="submitError" id="application-submit-error" class="alert alert--error" role="alert">
            <svg class="alert-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="12" r="10" />
              <path d="M12 8v4M12 16h.01" />
            </svg>
            {{ submitError }}
          </p>

          <button class="btn btn--primary btn--lg btn--full" type="submit" :disabled="isSubmitting || data.remaining_volunteers === 0">
            <span v-if="isSubmitting" class="btn-spinner" aria-hidden="true"></span>
            {{ isSubmitting ? 'جارٍ إرسال الطلب...' : 'تأكيد التقديم' }}
          </button>
        </form>
      </section>

      <!-- Copy Toast -->
      <Transition name="toast">
        <div v-if="copyToast.visible" class="copy-toast" :class="`copy-toast--${copyToast.type}`" role="status" aria-live="polite">
          <svg v-if="copyToast.type === 'success'" class="checkmark__svg" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
            <path d="M5 12 9 16l9-10" />
          </svg>
          <svg v-else class="checkmark__svg" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="10" />
            <path d="M12 8v4M12 16h.01" />
          </svg>
          <span>{{ copyToast.message }}</span>
        </div>
      </Transition>
    </template>
  </div>
</template>

<style scoped>
/* ============================================================
   DETAIL PAGE LAYOUT
   ============================================================ */
.detail-page {
  min-height: 100vh;
  padding: var(--space-12) var(--space-4) var(--space-16);
  color: var(--color-text);
  background: var(--color-background);
  font-family: var(--font-arabic);
}

.detail-page > * {
  width: min(100%, var(--container-md));
  margin-inline: auto;
}

@media (min-width: 640px) {
  .detail-page {
    padding-inline: var(--space-8);
  }
}

/* Back Button */
.btn--back {
  margin-block-end: var(--space-8);
  color: var(--color-primary);
}

.btn--back:hover {
  color: var(--color-primary-text);
  background: var(--color-primary);
}

/* ============================================================
   STATES
   ============================================================ */
.state {
  display: grid;
  justify-items: center;
  gap: var(--space-4);
  padding: var(--space-12) var(--space-4);
  text-align: center;
  border-radius: var(--radius-card);
}

.state--loading {
  border: 1px solid var(--color-border);
  background: var(--color-surface);
  color: var(--color-text-muted);
}

.state--error {
  border: 1px solid var(--color-error-border);
  background: var(--color-error-bg);
  color: var(--color-error-text);
}

.state-icon {
  width: 40px;
  height: 40px;
}

/* ============================================================
   CARD - DETAIL
   ============================================================ */
.card--detail {
  margin-block-end: var(--space-6);
  padding: var(--space-6);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-card);
  background: var(--color-surface);
  box-shadow: var(--shadow-card);
  border-block-start: 5px solid var(--color-secondary);
}

@media (min-width: 640px) {
  .card--detail {
    padding: var(--space-8);
  }
}

.card-header {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-4);
  margin-block-end: var(--space-6);
}

.eyebrow {
  margin: 0 0 var(--space-2);
  color: var(--color-secondary);
  font-weight: var(--font-weight-semibold);
  font-size: var(--text-body-sm);
  text-transform: uppercase;
  letter-spacing: var(--tracking-wide);
}

.card-title {
  margin: 0 0 var(--space-2);
  font-size: var(--text-h1);
  line-height: var(--leading-tight);
}

.card-organization {
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--text-body);
  font-weight: var(--font-weight-medium);
}

.card-description {
  margin: 0 0 var(--space-6);
  line-height: var(--leading-relaxed);
  white-space: pre-line;
  color: var(--color-text);
}

/* Details Grid */
.details-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 160px), 1fr));
  gap: var(--space-4);
  margin: 0;
  padding: 0;
}

.detail-item {
  min-height: 80px;
  padding: var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-control);
  background: var(--color-surface-hover);
}

.detail-label {
  display: block;
  margin: 0 0 var(--space-2);
  color: var(--color-text-muted);
  font-size: var(--text-body-sm);
  font-weight: var(--font-weight-medium);
}

.detail-value {
  margin: 0;
  font-weight: var(--font-weight-semibold);
  font-size: var(--text-body);
  color: var(--color-text);
}

/* ============================================================
   CARD - APPLICATION
   ============================================================ */
.card--application {
  padding: var(--space-6);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-card);
  background: var(--color-surface);
  box-shadow: var(--shadow-card);
}

@media (min-width: 640px) {
  .card--application {
    padding: var(--space-8);
  }
}

.section-title {
  margin: 0 0 var(--space-6);
  font-size: var(--text-h3);
}

/* Alert Detailed */
.alert--detailed {
  flex-wrap: wrap;
  gap: var(--space-4);
}

.alert--detailed .alert-icon--lg {
  width: 40px;
  height: 40px;
  flex: 0 0 auto;
  color: var(--color-accent);
}

.alert--detailed .alert-content {
  flex: 1 1 280px;
}

.alert--detailed .alert-title {
  margin: 0 0 var(--space-2);
  font-size: var(--text-h4);
}

.alert--detailed .alert-content p {
  margin: 0 0 var(--space-2);
  line-height: var(--leading-relaxed);
}

.alert--detailed .alert-actions {
  margin-block: var(--space-3) var(--space-2);
}

.alert--detailed .alert-message {
  margin: 0;
}

/* Alert Warning */
.alert--warning {
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
  padding: var(--space-4);
  color: var(--color-warning-text);
  background: var(--color-warning-bg);
  border: 1px solid var(--color-warning-border);
  border-radius: var(--radius-control);
}

.alert--warning .alert-icon {
  flex: 0 0 auto;
  width: 24px;
  height: 24px;
  color: var(--color-secondary);
}

/* Form Notice */
.form-notice {
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
  margin: 0 0 var(--space-6);
  padding: var(--space-4);
  border-radius: var(--radius-control);
  background: var(--color-info-bg);
  border: 1px solid var(--color-info-border);
  color: var(--color-info-text);
  font-size: var(--text-body-sm);
  line-height: var(--leading-relaxed);
}

.form-notice-icon {
  flex: 0 0 auto;
  width: 20px;
  height: 20px;
  margin-block-start: 2px;
  color: var(--color-primary);
}

/* Form Grid */
.form {
  display: grid;
  gap: var(--space-4);
}

.form-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: var(--space-4);
}

@media (min-width: 640px) {
  .form-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

.form-field--full {
  grid-column: 1 / -1;
}

/* Reuse form field styles from index.vue */
.form-field {
  display: grid;
  gap: var(--space-2);
}

.form-label {
  font-weight: var(--font-weight-semibold);
  font-size: var(--text-body-sm);
  color: var(--color-text);
}

.required {
  color: var(--color-error-text);
}

.form-input,
.form-textarea {
  width: 100%;
  min-height: 48px;
  padding: var(--space-3) var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-control);
  color: var(--color-text);
  background: var(--color-surface);
  font-size: var(--text-body);
  transition: all var(--transition-fast);
}

.form-input::placeholder,
.form-textarea::placeholder {
  color: var(--color-text-subtle);
}

.form-input:hover,
.form-textarea:hover {
  border-color: var(--color-border-strong);
}

.form-input:focus,
.form-textarea:focus {
  outline: none;
  border-color: var(--color-border-focus);
  box-shadow: var(--shadow-focus);
}

.form-textarea {
  min-height: 120px;
  resize: vertical;
}
</style>