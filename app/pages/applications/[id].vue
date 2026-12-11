<script setup lang="ts">
import { onUnmounted } from 'vue';
import type { ApplicationStatusResult } from '../../../shared/types/application';

const route = useRoute();
const applicationId = typeof route.params.id === 'string' ? route.params.id : '';
const token = typeof route.query.token === 'string' ? route.query.token : '';
const isCancelling = ref(false);
const showCancelConfirmation = ref(false);
const cancelError = ref('');
const cancelMessage = ref('');
const {
  data,
  pending,
  error,
  refresh,
} = await useFetch<ApplicationStatusResult>(
  `/api/applications/${encodeURIComponent(applicationId)}`,
  { headers: { Authorization: `Bearer ${token}` } },
);

// Toast system for feedback
const cancelToast = ref<{ message: string; type: 'success' | 'error'; visible: boolean }>({
  message: '',
  type: 'success',
  visible: false,
});

let cancelToastTimer: number | null = null;

function showCancelToast(message: string, type: 'success' | 'error') {
  cancelToast.value = { message, type, visible: true };
  
  if (cancelToastTimer) {
    clearTimeout(cancelToastTimer);
  }
  
  cancelToastTimer = window.setTimeout(() => {
    cancelToast.value.visible = false;
  }, 3000);
}

onUnmounted(() => {
  if (cancelToastTimer) {
    clearTimeout(cancelToastTimer);
  }
});

async function cancelApplication() {
  cancelError.value = '';
  cancelMessage.value = '';
  isCancelling.value = true;

  try {
    await $fetch(`/api/applications/${encodeURIComponent(applicationId)}/cancel`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    await refresh();
    showCancelConfirmation.value = false;
    cancelMessage.value = 'تم إلغاء الطلب وتحرير المقعد.';
    showCancelToast('تم إلغاء الطلب وتحرير المقعد.', 'success');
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
    cancelError.value = typeof message === 'string'
      ? message
      : 'تعذر إلغاء الطلب حاليًا. يرجى المحاولة مرة أخرى.';
    showCancelToast('تعذر إلغاء الطلب.', 'error');
  } finally {
    isCancelling.value = false;
  }
}
</script>

<template>
  <div class="status-page">
    <a class="btn btn--ghost btn--back" href="/">
      <svg class="btn-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M5 12h14m-6-6 6 6-6 6" />
      </svg>
      العودة إلى الفرص
    </a>

    <header class="page-header">
      <h1 class="page-title">متابعة طلب التطوع</h1>
      <p class="page-subtitle">رابط متابعة خاص — احتفظ به بأمان</p>
    </header>

    <p v-if="pending" class="state state--loading" role="status">
      <span class="spinner" aria-hidden="true"></span>
      جارٍ تجهيز تفاصيل طلبك...
    </p>

    <div v-else-if="error" class="state state--error" role="alert">
      <svg class="state-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="12" cy="12" r="10" />
        <path d="M12 8v4M12 16h.01" />
      </svg>
      <p>{{ error.data?.message ?? 'رابط متابعة الطلب غير صالح أو انتهت صلاحيته.' }}</p>
      <button type="button" class="btn btn--primary" :disabled="pending" @click="refresh">إعادة المحاولة</button>
    </div>

    <section v-else-if="data" class="card card--status" aria-labelledby="status-heading">
      <header class="card-header">
        <div>
          <p class="eyebrow">رحلتك التطوعية</p>
          <h2 id="status-heading" class="card-title">{{ data.application.full_name }}</h2>
        </div>
        <span class="badge" :class="data.application.status === 'confirmed' ? 'badge--success' : 'badge--neutral'">
          <svg class="badge-icon" aria-hidden="true" :viewBox="data.application.status === 'confirmed' ? '0 0 16 16' : '0 0 16 16'">
            <path v-if="data.application.status === 'confirmed'" d="m3 8 3 3 7-7" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />
            <path v-else d="m4 4 8 8m0-8-8 8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
          {{ data.application.status === 'confirmed' ? 'طلبك مؤكد' : 'الطلب ملغى' }}
        </span>
      </header>

      <div class="opportunity-ref">
        <span class="opportunity-ref-label">الفرصة</span>
        <strong class="opportunity-ref-title">{{ data.opportunity.title }}</strong>
      </div>

      <p v-if="data.application.status === 'confirmed' && data.opportunity.status === 'closed'" class="notice notice--info">
        <svg class="notice-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="10" />
          <path d="M12 16v-4M12 8h.01" />
        </svg>
        أُغلقت الفرصة، ولن تُقبل طلبات جديدة.
      </p>

      <p v-else-if="data.application.status === 'confirmed' && data.opportunity.status === 'completed'" class="notice notice--warning">
        <svg class="notice-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
          <path d="M12 9v4M12 17h.01" />
        </svg>
        اكتملت مقاعد الفرصة.
      </p>

      <Transition name="fade" appear>
        <div v-if="cancelMessage" class="alert alert--success alert--detailed alert-slide" role="status">
          <div class="alert-icon alert-icon--lg checkmark">
            <svg class="checkmark__svg" aria-hidden="true" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="16" cy="16" r="14" />
              <path d="m9 16 5 5 9-10" />
            </svg>
          </div>
          <div class="alert-content">
            <h3 class="alert-title">{{ cancelMessage }}</h3>
            <p>نأمل أن تجد فرصة مناسبة لمشاركتك القادمة.</p>
          </div>
        </div>
      </Transition>

      <p v-if="cancelError" class="alert alert--error" role="alert">{{ cancelError }}</p>

      <div v-if="data.application.status === 'confirmed'">
        <button
          v-if="!showCancelConfirmation"
          class="btn btn--outline btn--danger-text btn--full"
          type="button"
          @click="showCancelConfirmation = true"
        >
          <svg class="btn-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
          إلغاء الطلب
        </button>

        <div v-else class="confirmation-dialog alert alert--warning alert--detailed">
          <div class="alert-icon">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
              <path d="M12 9v4M12 17h.01" />
            </svg>
          </div>
          <div class="alert-content">
            <h3 class="alert-title">تأكيد إلغاء الطلب</h3>
            <p>سيُلغى طلبك ويُحرر المقعد المحجوز. هل تريد المتابعة؟</p>
            <div class="alert-actions">
              <button class="btn btn--danger" type="button" :disabled="isCancelling" @click="cancelApplication">
                <span v-if="isCancelling" class="btn-spinner" aria-hidden="true"></span>
                {{ isCancelling ? 'جارٍ الإلغاء...' : 'تأكيد الإلغاء' }}
              </button>
              <button class="btn btn--secondary" type="button" :disabled="isCancelling" @click="showCancelConfirmation = false">
                تراجع
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Toast -->
    <Transition name="toast">
      <div v-if="cancelToast.visible" class="copy-toast" :class="`copy-toast--${cancelToast.type}`" role="status" aria-live="polite">
        <svg v-if="cancelToast.type === 'success'" class="checkmark__svg" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
          <path d="M5 12 9 16l9-10" />
        </svg>
        <svg v-else class="checkmark__svg" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="10" />
          <path d="M12 8v4M12 16h.01" />
        </svg>
        <span>{{ cancelToast.message }}</span>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
/* ============================================================
   STATUS PAGE LAYOUT
   ============================================================ */
.status-page {
  min-height: 100vh;
  padding: var(--space-12) var(--space-4) var(--space-16);
  color: var(--color-text);
  background: var(--color-background);
  font-family: var(--font-arabic);
}

.status-page > * {
  width: min(100%, var(--container-md));
  margin-inline: auto;
}

@media (min-width: 640px) {
  .status-page {
    padding-inline: var(--space-8);
  }
}

/* Back Button */
.btn--back {
  margin-block-end: var(--space-6);
  color: var(--color-primary);
}

.btn--back:hover {
  color: var(--color-primary-text);
  background: var(--color-primary);
}

/* Page Header */
.page-header {
  margin-block-end: var(--space-8);
}

.page-title {
  margin: 0 0 var(--space-1);
  font-size: var(--text-h1);
}

.page-subtitle {
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--text-body);
}

/* States */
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
  width: 48px;
  height: 48px;
}

.spinner {
  width: 40px;
  height: 40px;
  border: 3px solid var(--color-primary-light);
  border-block-start-color: var(--color-primary);
  border-radius: 50%;
  animation: spin 750ms linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

/* Card Status */
.card--status {
  padding: var(--space-6);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-card);
  background: var(--color-surface);
  box-shadow: var(--shadow-card);
  border-block-start: 5px solid var(--color-secondary);
}

@media (min-width: 640px) {
  .card--status {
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
  margin: 0;
  font-size: var(--text-h2);
}

/* Badge with custom icon */
.badge-icon {
  flex: 0 0 auto;
  width: 14px;
  height: 14px;
  margin-inline-end: var(--space-1);
}

/* Opportunity Reference */
.opportunity-ref {
  display: grid;
  gap: var(--space-1);
  margin-block: var(--space-6);
  padding: var(--space-4);
  border-radius: var(--radius-control);
  background: var(--color-surface-hover);
  border: 1px solid var(--color-border);
}

.opportunity-ref-label {
  font-size: var(--text-caption);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-muted);
  text-transform: uppercase;
  letter-spacing: var(--tracking-wide);
}

.opportunity-ref-title {
  font-size: var(--text-body-lg);
  color: var(--color-text);
  line-height: var(--leading-snug);
}

/* Notices */
.notice {
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
  padding: var(--space-4);
  border-radius: var(--radius-control);
  font-size: var(--text-body-sm);
  line-height: var(--leading-relaxed);
}

.notice-icon {
  flex: 0 0 auto;
  width: 20px;
  height: 20px;
  margin-block-start: 2px;
}

.notice--info {
  color: var(--color-info-text);
  background: var(--color-info-bg);
  border: 1px solid var(--color-info-border);
}

.notice--info .notice-icon {
  color: var(--color-primary);
}

.notice--warning {
  color: var(--color-warning-text);
  background: var(--color-warning-bg);
  border: 1px solid var(--color-warning-border);
}

.notice--warning .notice-icon {
  color: var(--color-secondary);
}

/* Alerts */
.alert {
  display: flex;
  gap: var(--space-3);
  padding: var(--space-4);
  border-radius: var(--radius-control);
  margin-block: var(--space-4);
}

.alert--detailed {
  flex-wrap: wrap;
}

.alert-icon {
  flex: 0 0 auto;
  width: 24px;
  height: 24px;
  margin-block-start: 2px;
}

.alert-icon--lg {
  width: 40px;
  height: 40px;
  flex: 0 0 auto;
  color: var(--color-accent);
}

.alert-content {
  flex: 1 1 280px;
  min-width: 0;
}

.alert-title {
  margin: 0 0 var(--space-2);
  font-size: var(--text-h4);
}

.alert-content p {
  margin: 0 0 var(--space-2);
  line-height: var(--leading-relaxed);
}

.alert-content p:last-child {
  margin: 0;
}

.alert-actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin-block: var(--space-3) var(--space-2);
}

.alert-message {
  margin: 0;
  font-size: var(--text-body-sm);
  opacity: 0.9;
}

/* Success Alert */
.alert--success {
  color: var(--color-success-text);
  background: var(--color-success-bg);
  border: 1px solid var(--color-success-border);
}

.alert--success .alert-icon {
  color: var(--color-accent);
}

/* Error Alert */
.alert--error {
  color: var(--color-error-text);
  background: var(--color-error-bg);
  border: 1px solid var(--color-error-border);
}

.alert--error .alert-icon {
  color: var(--color-error-text);
}

/* Warning Alert */
.alert--warning {
  color: var(--color-warning-text);
  background: var(--color-warning-bg);
  border: 1px solid var(--color-warning-border);
}

.alert--warning .alert-icon {
  color: var(--color-secondary);
}

/* Confirmation Dialog */
.confirmation-dialog {
  flex-wrap: wrap;
  border-color: var(--color-warning-border);
  border-inline-start-width: 4px;
}

/* Buttons */
.btn--outline.btn--danger-text {
  color: var(--color-error-text);
  border-color: var(--color-error-text);
}

.btn--outline.btn--danger-text:hover {
  color: white;
  background: var(--color-error-text);
}

.btn--danger-text {
  color: var(--color-error-text);
  background: transparent;
}

.btn--danger-text:hover {
  color: var(--color-error-text);
  background: var(--color-error-bg);
}
</style>