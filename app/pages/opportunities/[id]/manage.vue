<script setup lang="ts">
import { onUnmounted } from 'vue';
import type { ManagedOpportunityResult } from '../../../../shared/types/application';
import type { PublishOpportunityInput } from '../../../../shared/types/opportunity';

const route = useRoute();
const applicationId = typeof route.params.id === 'string' ? route.params.id : '';
const token = typeof route.query.token === 'string' ? route.query.token : '';
const isSaving = ref(false);
const isDeleting = ref(false);
const isChangingStatus = ref(false);
const showDeleteConfirmation = ref(false);
const errorMessage = ref('');
const successMessage = ref('');
const isBusy = computed(() => isSaving.value || isDeleting.value || isChangingStatus.value);
const {
  data,
  pending,
  error,
  refresh,
} = await useFetch<ManagedOpportunityResult>(
  `/api/opportunities/${encodeURIComponent(applicationId)}/manage`,
  { headers: { Authorization: `Bearer ${token}` } },
);
const opportunityForm = reactive<PublishOpportunityInput>({
  title: '',
  organization_name: '',
  description: '',
  required_volunteers: 1,
  location: '',
  is_remote: false,
  organization_contact: '',
  start_date: null,
  end_date: null,
});

watch(
  () => data.value?.opportunity,
  (opportunity) => {
    if (opportunity) {
      Object.assign(opportunityForm, {
        title: opportunity.title,
        organization_name: opportunity.organization_name,
        description: opportunity.description,
        required_volunteers: opportunity.required_volunteers,
        location: opportunity.location,
        is_remote: opportunity.is_remote,
        organization_contact: opportunity.organization_contact,
        start_date: opportunity.start_date,
        end_date: opportunity.end_date,
      });
    }
  },
  { immediate: true },
);

function requestErrorMessage(requestError: unknown, fallback: string): string {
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

  return typeof message === 'string' ? message : fallback;
}

// Toast system for feedback
const manageToast = ref<{ message: string; type: 'success' | 'error'; visible: boolean }>({
  message: '',
  type: 'success',
  visible: false,
});

let manageToastTimer: number | null = null;

function showManageToast(message: string, type: 'success' | 'error') {
  manageToast.value = { message, type, visible: true };
  
  if (manageToastTimer) {
    clearTimeout(manageToastTimer);
  }
  
  manageToastTimer = window.setTimeout(() => {
    manageToast.value.visible = false;
  }, 3000);
}

onUnmounted(() => {
  if (manageToastTimer) {
    clearTimeout(manageToastTimer);
  }
});

async function saveOpportunity() {
  if (isBusy.value) return;
  errorMessage.value = '';
  successMessage.value = '';
  isSaving.value = true;

  try {
    await $fetch<ManagedOpportunityResult>(
      `/api/opportunities/${encodeURIComponent(applicationId)}/manage`,
      {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
        body: { ...opportunityForm },
      },
    );
    await refresh();
    successMessage.value = 'تم حفظ تعديلات الفرصة.';
    showManageToast('تم حفظ تعديلات الفرصة.', 'success');
  } catch (requestError: unknown) {
    errorMessage.value = requestErrorMessage(requestError, 'تعذر حفظ التعديلات حاليًا.');
    showManageToast('تعذر حفظ التعديلات.', 'error');
  } finally {
    isSaving.value = false;
  }
}

async function changeOpportunityStatus(status: 'available' | 'closed') {
  if (isBusy.value) return;
  errorMessage.value = '';
  successMessage.value = '';
  isChangingStatus.value = true;

  try {
    await $fetch<ManagedOpportunityResult>(
      `/api/opportunities/${encodeURIComponent(applicationId)}/manage`,
      {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
        body: { status },
      },
    );
    await refresh();
    const msg = status === 'closed' ? 'تم إغلاق الفرصة.' : 'تمت إعادة فتح الفرصة.';
    successMessage.value = msg;
    showManageToast(msg, 'success');
  } catch (requestError: unknown) {
    errorMessage.value = requestErrorMessage(requestError, 'تعذر تغيير حالة الفرصة.');
    showManageToast('تعذر تغيير حالة الفرصة.', 'error');
  } finally {
    isChangingStatus.value = false;
  }
}

async function deleteOpportunity() {
  if (isBusy.value) return;
  errorMessage.value = '';
  successMessage.value = '';
  isDeleting.value = true;

  try {
    await $fetch(`/api/opportunities/${encodeURIComponent(applicationId)}/manage`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    await navigateTo('/');
  } catch (requestError: unknown) {
    errorMessage.value = requestErrorMessage(requestError, 'تعذر حذف الفرصة وطلبات التقديم المرتبطة بها.');
    showManageToast('تعذر حذف الفرصة.', 'error');
    isDeleting.value = false;
  }
}
</script>

<template>
  <div class="management-page">
    <a class="btn btn--ghost btn--back" href="/">
      <svg class="btn-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M5 12h14m-6-6 6 6-6 6" />
      </svg>
      العودة إلى الفرص
    </a>

    <header class="page-header">
      <h1 class="page-title">إدارة الفرصة</h1>
      <p class="page-subtitle">رابط إدارة خاص — لا تشاركه مع أحد</p>
    </header>

    <p v-if="pending" class="state state--loading" role="status">
      <span class="spinner" aria-hidden="true"></span>
      جارٍ التحقق من رابط الإدارة...
    </p>

    <div v-else-if="error" class="state state--error" role="alert">
      <svg class="state-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="12" cy="12" r="10" />
        <path d="M12 8v4M12 16h.01" />
      </svg>
      <p>{{ error.data?.message ?? 'رابط الإدارة غير صالح أو انتهت صلاحيته.' }}</p>
      <button type="button" class="btn btn--primary" :disabled="pending" @click="refresh">إعادة المحاولة</button>
    </div>

    <template v-else-if="data">
      <section class="card card--management" aria-labelledby="edit-heading">
        <header class="card-header">
          <div>
            <h2 id="edit-heading" class="card-title">تفاصيل الفرصة</h2>
          </div>
          <span class="badge" :class="`badge--${data.opportunity.status === 'available' ? 'success' : data.opportunity.status === 'completed' ? 'warning' : 'neutral'}`">
            <svg class="badge-dot" aria-hidden="true" viewBox="0 0 8 8">
              <circle cx="4" cy="4" r="4" fill="currentColor" />
            </svg>
            {{ data.opportunity.status === 'available' ? 'متاحة' : data.opportunity.status === 'completed' ? 'مكتملة' : 'مغلقة' }}
          </span>
        </header>

        <Transition name="fade" appear>
          <div v-if="successMessage" class="alert alert--success alert-slide" role="status">
            <div class="alert-icon checkmark">
              <svg class="checkmark__svg" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
                <path d="M5 12 9 16l9-10" />
              </svg>
            </div>
            {{ successMessage }}
          </div>
        </Transition>

        <p v-if="errorMessage" class="alert alert--error alert-slide" role="alert">{{ errorMessage }}</p>

        <form class="form" @submit.prevent="saveOpportunity">
          <div class="form-grid">
            <label class="form-field">
              <span class="form-label">اسم الفرصة <span class="required" aria-hidden="true">*</span></span>
              <input v-model="opportunityForm.title" type="text" required class="form-input" placeholder="مثال: تنظيف حديقة الحي">
            </label>

            <label class="form-field">
              <span class="form-label">الجهة <span class="required" aria-hidden="true">*</span></span>
              <input v-model="opportunityForm.organization_name" type="text" required class="form-input" placeholder="مثال: جمعية الخير الأهلية">
            </label>

            <label class="form-field form-field--full">
              <span class="form-label">وصف الفرصة <span class="required" aria-hidden="true">*</span></span>
              <textarea v-model="opportunityForm.description" rows="4" required class="form-textarea" placeholder="صف الفرصة والمهام المطلوبة والمهارات المرغوبة..."></textarea>
            </label>

            <label class="form-field">
              <span class="form-label">العدد المطلوب <span class="required" aria-hidden="true">*</span></span>
              <input v-model.number="opportunityForm.required_volunteers" type="number" min="1" step="1" required class="form-input" placeholder="5">
            </label>

            <label class="form-field">
              <span class="form-label">نمط الفرصة <span class="required" aria-hidden="true">*</span></span>
              <select v-model="opportunityForm.is_remote" class="form-select">
                <option :value="false">حضوري</option>
                <option :value="true">عن بُعد</option>
              </select>
            </label>

            <label class="form-field">
              <span class="form-label">الموقع <span v-if="!opportunityForm.is_remote" class="required" aria-hidden="true">*</span></span>
              <input v-model="opportunityForm.location" type="text" :required="!opportunityForm.is_remote" class="form-input" placeholder="مثال: الرياض، حي الملقا" :disabled="opportunityForm.is_remote">
            </label>

            <label class="form-field">
              <span class="form-label">وسيلة تواصل الجهة (خاصة) <span class="required" aria-hidden="true">*</span></span>
              <input v-model="opportunityForm.organization_contact" type="text" required class="form-input" placeholder="بريد إلكتروني أو هاتف">
            </label>

            <label class="form-field">
              <span class="form-label">تاريخ البداية (اختياري)</span>
              <input v-model="opportunityForm.start_date" type="date" class="form-input">
            </label>

            <label class="form-field">
              <span class="form-label">تاريخ النهاية (اختياري)</span>
              <input v-model="opportunityForm.end_date" type="date" class="form-input">
            </label>
          </div>

          <button class="btn btn--primary btn--lg btn--full" type="submit" :disabled="isBusy">
            <span v-if="isSaving" class="btn-spinner" aria-hidden="true"></span>
            {{ isSaving ? 'جارٍ الحفظ...' : 'حفظ التعديلات' }}
          </button>
        </form>

        <div class="actions-group">
          <div class="actions-row">
            <button
              v-if="data.opportunity.status === 'closed'"
              class="btn btn--secondary"
              type="button"
              :disabled="isBusy"
              @click="changeOpportunityStatus('available')"
            >
              <svg class="btn-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 22v-8M9 15l3-3 3 3" />
              </svg>
              إعادة فتح الفرصة
            </button>
            <button
              v-else-if="data.opportunity.status === 'available'"
              class="btn btn--outline"
              type="button"
              :disabled="isBusy"
              @click="changeOpportunityStatus('closed')"
            >
              <svg class="btn-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
              إغلاق الفرصة
            </button>
            <button
              v-if="!showDeleteConfirmation"
              class="btn btn--ghost btn--danger-text"
              type="button"
              :disabled="isBusy"
              @click="showDeleteConfirmation = true"
            >
              <svg class="btn-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
              </svg>
              حذف الفرصة
            </button>
          </div>

          <div v-if="showDeleteConfirmation" class="delete-confirmation alert alert--warning alert--detailed">
            <div class="alert-icon">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                <path d="M12 9v4M12 17h.01" />
              </svg>
            </div>
            <div class="alert-content">
              <h3 class="alert-title">تأكيد حذف الفرصة</h3>
              <p>سيؤدي الحذف إلى إزالة جميع طلبات التقديم وبيانات المتطوعين المرتبطة بهذه الفرصة. لا يمكن التراجع عن ذلك.</p>
              <div class="alert-actions">
                <button class="btn btn--danger" type="button" :disabled="isBusy" @click="deleteOpportunity">
                  <span v-if="isDeleting" class="btn-spinner" aria-hidden="true"></span>
                  {{ isDeleting ? 'جارٍ الحذف...' : 'تأكيد حذف الفرصة' }}
                </button>
                <button class="btn btn--secondary" type="button" :disabled="isBusy" @click="showDeleteConfirmation = false">
                  تراجع
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section class="card card--management" aria-labelledby="applicants-heading">
        <header class="card-header">
          <h2 id="applicants-heading" class="card-title">المتقدمون ({{ data.applications.length }})</h2>
        </header>

        <div v-if="!data.applications.length" class="state state--empty state--compact state--inline">
          <svg class="state-illustration" aria-hidden="true" viewBox="0 0 96 96" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <circle class="illus-ring" cx="48" cy="31" r="13" stroke-opacity="0.2" stroke-width="24" fill="none"/>
            <path class="illus-accent" d="M22 78c2-20 11-30 26-30s24 10 26 30M15 20h15m36 0h15"/>
          </svg>
          <div>
            <h3 class="state-title">ستظهر طلبات المتطوعين هنا</h3>
            <p class="state-description">عندما يتقدم أحدهم إلى الفرصة، ستجد بياناته في هذه المساحة الخاصة.</p>
          </div>
        </div>

        <ul v-else class="applicant-list" role="list">
          <li v-for="application in data.applications" :key="application.id" class="applicant-card">
            <div class="applicant-header">
              <h3 class="applicant-name">{{ application.full_name }}</h3>
              <span class="badge" :class="application.status === 'confirmed' ? 'badge--success' : 'badge--neutral'">
                {{ application.status === 'confirmed' ? 'مؤكد' : 'ملغى' }}
              </span>
            </div>
            <dl class="applicant-details">
              <div class="applicant-detail">
                <dt class="applicant-detail-label">البريد الإلكتروني</dt>
                <dd class="applicant-detail-value"><bdi>{{ application.email }}</bdi></dd>
              </div>
              <div class="applicant-detail">
                <dt class="applicant-detail-label">رقم الواتساب</dt>
                <dd class="applicant-detail-value"><bdi>{{ application.whatsapp_number }}</bdi></dd>
              </div>
              <div v-if="application.bio_or_skills" class="applicant-detail">
                <dt class="applicant-detail-label">نبذة أو مهارات</dt>
                <dd class="applicant-detail-value">{{ application.bio_or_skills }}</dd>
              </div>
            </dl>
          </li>
        </ul>
      </section>

      <!-- Toast -->
      <Transition name="toast">
        <div v-if="manageToast.visible" class="copy-toast" :class="`copy-toast--${manageToast.type}`" role="status" aria-live="polite">
          <svg v-if="manageToast.type === 'success'" class="checkmark__svg" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
            <path d="M5 12 9 16l9-10" />
          </svg>
          <svg v-else class="checkmark__svg" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="10" />
            <path d="M12 8v4M12 16h.01" />
          </svg>
          <span>{{ manageToast.message }}</span>
        </div>
      </Transition>
    </template>
  </div>
</template>

<style scoped>
/* ============================================================
   MANAGEMENT PAGE LAYOUT
   ============================================================ */
.management-page {
  min-height: 100vh;
  padding: var(--space-12) var(--space-4) var(--space-16);
  color: var(--color-text);
  background: var(--color-background);
  font-family: var(--font-arabic);
}

.management-page > * {
  width: min(100%, var(--container-xl));
  margin-inline: auto;
}

@media (min-width: 640px) {
  .management-page {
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

.state--inline {
  grid-template-columns: auto 1fr;
  justify-items: start;
  text-align: start;
  padding: var(--space-8);
}

.state--inline .state-illustration {
  width: 72px;
  height: 72px;
  flex: 0 0 auto;
}

.state--inline .state-title {
  margin: 0 0 var(--space-1);
}

.state--inline .state-description {
  margin: 0;
}

/* Cards */
.card--management {
  margin-block-end: var(--space-6);
  padding: var(--space-6);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-card);
  background: var(--color-surface);
  box-shadow: var(--shadow-card);
}

@media (min-width: 640px) {
  .card--management {
    padding: var(--space-8);
  }
}

.card--management:first-of-type {
  border-block-start: 5px solid var(--color-primary);
}

.card-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  margin-block-end: var(--space-6);
}

.card-title {
  margin: 0;
  font-size: var(--text-h3);
}

/* Form */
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

.form-field {
  display: grid;
  gap: var(--space-2);
}

.form-field--full {
  grid-column: 1 / -1;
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
.form-textarea,
.form-select {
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
.form-textarea:hover,
.form-select:hover {
  border-color: var(--color-border-strong);
}

.form-input:focus,
.form-textarea:focus,
.form-select:focus {
  outline: none;
  border-color: var(--color-border-focus);
  box-shadow: var(--shadow-focus);
}

.form-input:disabled,
.form-textarea:disabled,
.form-select:disabled {
  opacity: 0.6;
  cursor: not-allowed;
  background: var(--color-surface-hover);
}

.form-textarea {
  min-height: 120px;
  resize: vertical;
}

.form-select {
  appearance: none;
  padding-inline-end: 44px;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23737373' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: left 12px center;
  background-size: 20px;
}

/* Actions Group */
.actions-group {
  margin-block-start: var(--space-6);
  padding-block-start: var(--space-6);
  border-block-start: 1px solid var(--color-border);
}

.actions-row {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
  margin-block-end: var(--space-4);
}

/* Danger Text Button */
.btn--danger-text {
  color: var(--color-error-text);
  background: transparent;
}

.btn--danger-text:hover {
  color: var(--color-error-text);
  background: var(--color-error-bg);
}

/* Delete Confirmation */
.delete-confirmation {
  flex-wrap: wrap;
  border-color: var(--color-warning-border);
  border-inline-start-width: 4px;
}

.delete-confirmation .alert-title {
  margin: 0 0 var(--space-2);
}

.delete-confirmation .alert-content p {
  margin: 0 0 var(--space-3);
  line-height: var(--leading-relaxed);
}

.delete-confirmation .alert-actions {
  margin-block-start: var(--space-2);
}

/* Applicant List */
.applicant-list {
  display: grid;
  gap: var(--space-3);
  margin: 0;
  padding: 0;
  list-style: none;
}

.applicant-card {
  padding: var(--space-5);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-control);
  background: var(--color-surface);
  transition: all var(--transition-fast);
}

.applicant-card:hover {
  border-color: var(--color-primary);
  box-shadow: var(--shadow-md);
}

.applicant-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  margin-block-end: var(--space-4);
}

.applicant-name {
  margin: 0;
  font-size: var(--text-h4);
  color: var(--color-text);
}

.applicant-details {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 200px), 1fr));
  gap: var(--space-3);
  margin: 0;
  padding: 0;
}

.applicant-detail {
  display: grid;
  gap: var(--space-1);
}

.applicant-detail-label {
  font-size: var(--text-caption);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-muted);
  text-transform: uppercase;
  letter-spacing: var(--tracking-wide);
}

.applicant-detail-value {
  margin: 0;
  font-size: var(--text-body-sm);
  color: var(--color-text);
  word-break: break-word;
}
.illus-ring {
  stroke: var(--color-primary);
}

.illus-accent {
  stroke: var(--color-secondary);
}
</style>