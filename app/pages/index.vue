<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue';
import type { PublicOpportunity, PublishOpportunityInput, PublishedOpportunity } from '../../shared/types/opportunity';
import { filterOpportunities, type OpportunityLocationFilter } from '../utils/filter-opportunities';
import { formatOpportunityDate } from '../utils/format-date';

const route = useRoute();
const {
  data,
  pending,
  error,
  refresh,
} = await useFetch<{ opportunities: PublicOpportunity[] }>('/api/opportunities');

const searchTerm = ref('');
const locationFilter = ref<OpportunityLocationFilter>('all');
const showPublishForm = ref(false);
const isPublishing = ref(false);
const publishError = ref('');
const publishedOpportunity = ref<PublishedOpportunity | null>(null);
const publishForm = reactive<PublishOpportunityInput>({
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
const filteredOpportunities = computed(() => filterOpportunities(
  data.value?.opportunities ?? [],
  searchTerm.value,
  locationFilter.value,
));

// Hero Live Stats - computed from actual data
const heroStats = computed(() => {
  const opportunities = data.value?.opportunities ?? [];
  const totalOpportunities = opportunities.length;
  const totalAvailableSeats = opportunities.reduce((sum, opp) => sum + (opp.remaining_volunteers ?? 0), 0);
  const uniqueOrganizations = new Set(opportunities.map(opp => opp.organization_name)).size;
  return { totalOpportunities, totalAvailableSeats, uniqueOrganizations };
});

// Animated counter values for hero stats
const animatedStats = reactive({
  opportunities: 0,
  seats: 0,
  organizations: 0,
});

let animationFrameId: number | null = null;
let animationStartTime = 0;
const ANIMATION_DURATION = 1200; // ms

function animateCounters() {
  if (animationFrameId) cancelAnimationFrame(animationFrameId);
  const target = heroStats.value;

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    animatedStats.opportunities = target.totalOpportunities;
    animatedStats.seats = target.totalAvailableSeats;
    animatedStats.organizations = target.uniqueOrganizations;
    return;
  }

  animationStartTime = performance.now();

  function tick(now: number) {
    const elapsed = now - animationStartTime;
    const progress = Math.min(elapsed / ANIMATION_DURATION, 1);
    // Ease-out cubic
    const eased = 1 - Math.pow(1 - progress, 3);

    animatedStats.opportunities = Math.floor(target.totalOpportunities * eased);
    animatedStats.seats = Math.floor(target.totalAvailableSeats * eased);
    animatedStats.organizations = Math.floor(target.uniqueOrganizations * eased);

    if (progress < 1) {
      animationFrameId = requestAnimationFrame(tick);
    }
  }
  animationFrameId = requestAnimationFrame(tick);
}

// Trigger animation on mount (client-side only)
let stopHeroDataWatch: (() => void) | undefined;

onMounted(() => {
  animateCounters();

  // Watch for future data changes
  stopHeroDataWatch = watch(() => data.value, (newData) => {
    if (newData) {
      animateCounters();
    }
  });
});


// Cleanup on unmount
onUnmounted(() => {
  if (animationFrameId) cancelAnimationFrame(animationFrameId);
  stopHeroDataWatch?.();
});

// Helper methods for status badges
function isAvailable(opportunity: PublicOpportunity): boolean {
  return opportunity.status === 'available' && opportunity.remaining_volunteers > 0;
}

function isCompleted(opportunity: PublicOpportunity): boolean {
  return opportunity.status === 'completed' || opportunity.remaining_volunteers === 0;
}

function statusBadgeClass(opportunity: PublicOpportunity): string {
  if (isAvailable(opportunity)) return 'badge--success';
  if (isCompleted(opportunity)) return 'badge--warning';
  return 'badge--neutral';
}

function statusBadgeLabel(opportunity: PublicOpportunity): string {
  if (isAvailable(opportunity)) return 'متاحة';
  if (isCompleted(opportunity)) return 'مكتملة';
  return 'مغلقة';
}

function statusBadgeIconViewBox(opportunity: PublicOpportunity): string {
  if (isAvailable(opportunity)) return '0 0 14 14';
  if (isCompleted(opportunity)) return '0 0 16 16';
  return '0 0 16 16';
}

function statusBadgeStrokeWidth(opportunity: PublicOpportunity): string | number {
  if (isAvailable(opportunity)) return '2.5';
  if (isCompleted(opportunity)) return '2';
  return '1.8';
}

function clearFilters() {
  searchTerm.value = '';
  locationFilter.value = 'all';
}

watch(
  () => route.query.publish,
  (value) => {
    if (value === '1') {
      showPublishForm.value = true;
    }
  },
  { immediate: true },
);

async function togglePublishForm() {
  showPublishForm.value = !showPublishForm.value;

  if (!showPublishForm.value && route.query.publish === '1') {
    const query = { ...route.query };
    delete query.publish;
    await navigateTo({ path: '/', query });
  }
}

async function submitOpportunity() {
  publishError.value = '';
  publishedOpportunity.value = null;
  isPublishing.value = true;

  try {
    publishedOpportunity.value = await $fetch<PublishedOpportunity>('/api/opportunities', {
      method: 'POST',
      body: { ...publishForm },
    });
    Object.assign(publishForm, {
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
    await refresh();
  } catch (error: unknown) {
    if (publishedOpportunity.value) {
      publishError.value = 'نُشرت الفرصة، لكن تعذر تحديث القائمة. أعد تحميل الصفحة لرؤية الفرصة.';
      return;
    }

    const data = typeof error === 'object' && error !== null && 'data' in error
      ? error.data
      : null;
    const message = typeof data === 'object' && data !== null && 'message' in data
      ? data.message
      : null;
    publishError.value = typeof message === 'string'
      ? message
      : 'تعذر نشر الفرصة حاليًا. يرجى المحاولة مرة أخرى.';
  } finally {
    isPublishing.value = false;
  }
}

async function copyManagementLink() {
  if (!publishedOpportunity.value) {
    return;
  }

  try {
    await navigator.clipboard.writeText(new URL(
      publishedOpportunity.value.management_url,
      window.location.origin,
    ).toString());
    showCopyToast('تم نسخ رابط الإدارة.', 'success');
  } catch {
    showCopyToast('تعذر النسخ تلقائيًا. افتح الرابط ثم انسخه من شريط العنوان.', 'error');
  }
}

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
</script>

<template>
  <div class="page">
    <!-- Hero Section - Warm & Human -->
    <header class="hero" aria-labelledby="hero-title">
      <div class="hero-content">
        <div class="hero-text">
          <p class="hero-eyebrow" aria-hidden="true">
            <span class="hero-dot" aria-hidden="true"></span>
            منصة تربط الجهات بالمتطوعين لصنع أثر حقيقي
          </p>
          <h1 id="hero-title" class="hero-title">
            خطوتك الصغيرة،<br><span class="hero-highlight">أثرٌ يمتد للجميع</span>
          </h1>
          <p class="hero-copy">
            كل فرصة تُنشر هنا تبدأ برغبة في العطاء، وكل متقدم يضيف طاقة لمبادرة تحتاجها.<br>
            نحن الجسر الذي يوصل النية بالفعل — بلا تعقيد، بلا وسطاء، بأثرٍ تراه.
          </p>

          <!-- Live Stats Bar -->
          <div class="hero-stats" aria-label="إحصائيات المنصة الحالية">
            <div class="stat-item">
              <span class="stat-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                  <polyline points="22 4 12 14.01 9 11.01" />
                </svg>
              </span>
              <div>
                <span class="stat-value" data-target="opportunities">{{ animatedStats.opportunities }}</span>
                <span class="stat-label">فرصة متاحة</span>
              </div>
            </div>
            <div class="stat-divider" aria-hidden="true"></div>
            <div class="stat-item">
              <span class="stat-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                  <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
              </span>
              <div>
                <span class="stat-value" data-target="seats">{{ animatedStats.seats }}</span>
                <span class="stat-label">مقعد ينتظر متطوعًا</span>
              </div>
            </div>
            <div class="stat-divider" aria-hidden="true"></div>
            <div class="stat-item">
              <span class="stat-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M22 19a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2" />
                  <path d="M18 19V5a2 2 0 0 0-2-2h-8a2 2 0 0 0-2 2v14" />
                </svg>
              </span>
              <div>
                <span class="stat-value" data-target="organizations">{{ animatedStats.organizations }}</span>
                <span class="stat-label">جهة تثق بالمنصة</span>
              </div>
            </div>
          </div>

          <!-- Dual CTA -->
          <div class="hero-actions">
            <button
              class="btn btn--primary btn--lg"
              type="button"
              :aria-expanded="showPublishForm"
              aria-controls="publish-opportunity"
              @click="togglePublishForm"
            >
              <svg class="btn-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 5v14M5 12h14" />
              </svg>
              <span>نشر فرصة</span>
            </button>
            <a href="#opportunities" class="btn btn--secondary btn--lg" data-scroll-target>
              <span>تصفح الفرص</span>
              <svg class="btn-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 5v14M5 12l7 7 7-7" />
              </svg>
            </a>
          </div>
        </div>

        <!-- Hero Visual - Warm Illustration: Connected Hands + Growing Plant -->
        <div class="hero-visual" aria-hidden="true">
          <svg class="hero-illustration" viewBox="0 0 360 320" aria-hidden="true">
            <defs>
              <linearGradient id="heroGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#FFF7ED"/>
                <stop offset="50%" stop-color="#FFEDD5"/>
                <stop offset="100%" stop-color="#FEF9F3"/>
              </linearGradient>
              <linearGradient id="plantGradient" x1="0%" y1="100%" x2="0%" y2="0%">
                <stop offset="0%" stop-color="#0D9488"/>
                <stop offset="50%" stop-color="#14B8A6"/>
                <stop offset="100%" stop-color="#2DD4BF"/>
              </linearGradient>
              <radialGradient id="glowWarm" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stop-color="#F97316" stop-opacity="0.12"/>
                <stop offset="70%" stop-color="#F97316" stop-opacity="0"/>
              </radialGradient>
              <filter id="softShadow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="6" result="blur"/>
                <feMerge>
                  <feMergeNode in="blur"/>
                  <feMergeNode in="SourceGraphic"/>
                </feMerge>
              </filter>
            </defs>

            <!-- Warm background -->
            <rect x="0" y="0" width="360" height="320" fill="url(#heroGradient)"/>

            <!-- Subtle geometric accents -->
            <g fill="#F97316" fill-opacity="0.06">
              <circle cx="40" cy="40" r="35" class="float-slow"/>
              <circle cx="320" cy="280" r="50" class="float-slow-reverse"/>
              <polygon points="180,25 210,65 150,65" class="float-medium"/>
              <polygon points="180,295 210,255 150,255" class="float-medium-reverse"/>
            </g>

            <!-- Central Illustration: Connected Hands Nurturing a Growing Plant -->
            <g transform="translate(180, 170)" class="illustration-group">
              <!-- Warm glow behind -->
              <circle cx="0" cy="10" r="85" fill="url(#glowWarm)" class="pulse-ring"/>

              <!-- Soil / Ground -->
              <ellipse cx="0" cy="85" rx="100" ry="18" fill="#E7E5E4" opacity="0.5"/>

              <!-- Plant Pot -->
              <g class="pot-group">
                <path d="M-35 60 L-30 45 L30 45 L35 60 Z" fill="#E7E5E4" stroke="#D6D3D1" stroke-width="1.5"/>
                <path d="M-30 45 L-25 35 L25 35 L30 45" fill="#FFF" opacity="0.8" stroke="#D6D3D1" stroke-width="1"/>
              </g>

              <!-- Plant Stem & Leaves - Animated Growth -->
              <g class="plant-group" transform="translate(0, 45)">
                <!-- Main stem -->
                <path class="stem-main" d="M0 0 Q0 -40 0 -75" fill="none" stroke="url(#plantGradient)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
                
                <!-- Leaves - staggered animation -->
                <g class="leaf leaf-1" transform="translate(-18, -25)">
                  <path d="M0 0 Q-15 -12 0 -25 Q15 -12 0 0" fill="url(#plantGradient)" opacity="0.9"/>
                </g>
                <g class="leaf leaf-2" transform="translate(18, -25)">
                  <path d="M0 0 Q15 -12 0 -25 Q-15 -12 0 0" fill="url(#plantGradient)" opacity="0.9"/>
                </g>
                <g class="leaf leaf-3" transform="translate(-28, -50)">
                  <path d="M0 0 Q-12 -10 0 -20 Q12 -10 0 0" fill="url(#plantGradient)" opacity="0.85"/>
                </g>
                <g class="leaf leaf-4" transform="translate(28, -50)">
                  <path d="M0 0 Q12 -10 0 -20 Q-12 -10 0 0" fill="url(#plantGradient)" opacity="0.85"/>
                </g>
                <g class="leaf leaf-5" transform="translate(-20, -68)">
                  <path d="M0 0 Q-10 -8 0 -15 Q10 -8 0 0" fill="url(#plantGradient)" opacity="0.9"/>
                </g>
                <g class="leaf leaf-6" transform="translate(20, -68)">
                  <path d="M0 0 Q10 -8 0 -15 Q-10 -8 0 0" fill="url(#plantGradient)" opacity="0.9"/>
                </g>
                <!-- Top bud -->
                <circle class="plant-bud" cx="0" cy="-80" r="6" fill="#F97316" opacity="0.9"/>
              </g>

              <!-- Hands holding the plant - Connected Hands -->
              <g class="hands-group" transform="translate(0, 55)">
                <!-- Left hand -->
                <g class="hand hand-left">
                  <path d="M-70 15 Q-55 5 -45 15 Q-40 20 -35 15 Q-45 30 -30 25 Q-20 20 -30 10 Q-25 0 -35 10 Z" fill="#FFEDD5" stroke="#F97316" stroke-width="1.5" opacity="0.95"/>
                  <!-- Thumb -->
                  <path d="M-35 15 Q-28 12 -20 18 Q-15 22 -25 25 Q-30 20 -35 15" fill="#FFF5EB" stroke="#F97316" stroke-width="1" opacity="0.9"/>
                </g>

                <!-- Right hand -->
                <g class="hand hand-right">
                  <path d="M70 15 Q55 5 45 15 Q40 20 35 15 Q45 30 30 25 Q20 20 30 10 Q25 0 35 10 Z" fill="#FFEDD5" stroke="#F97316" stroke-width="1.5" opacity="0.95"/>
                  <!-- Thumb -->
                  <path d="M35 15 Q28 12 20 18 Q15 22 25 25 Q30 20 35 15" fill="#FFF5EB" stroke="#F97316" stroke-width="1" opacity="0.9"/>
                </g>

                <!-- Connection sparkles -->
                <g class="connection-sparkles" fill="#F97316" opacity="0">
                  <circle cx="-20" cy="10" r="3" class="sparkle sparkle-1"/>
                  <circle cx="20" cy="10" r="2.5" class="sparkle sparkle-2"/>
                  <circle cx="0" cy="5" r="2" class="sparkle sparkle-3"/>
                  <circle cx="-35" cy="5" r="2" class="sparkle sparkle-4"/>
                  <circle cx="35" cy="5" r="2" class="sparkle sparkle-5"/>
                </g>
              </g>

              <!-- Floating warm particles -->
              <g class="warm-particles" fill="#F97316" fill-opacity="0.6">
                <circle cx="-90" cy="-20" r="3" class="particle particle-1"/>
                <circle cx="95" cy="-30" r="2.5" class="particle particle-2"/>
                <circle cx="-100" cy="40" r="2" class="particle particle-3"/>
                <circle cx="100" cy="35" r="3" class="particle particle-4"/>
                <circle cx="-60" cy="-60" r="2" class="particle particle-5"/>
                <circle cx="60" cy="-55" r="2.5" class="particle particle-6"/>
              </g>
            </g>

            <!-- Floating accent shapes -->
            <g fill="#F97316" fill-opacity="0.08">
              <rect x="20" y="20" width="16" height="16" rx="3" transform="rotate(10 28 28)" class="spin-slow"/>
              <rect x="325" y="280" width="22" height="22" rx="4" transform="rotate(-12 336 291)" class="spin-slow-reverse"/>
              <circle cx="330" cy="35" r="8" class="float-medium"/>
              <polygon points="25,285 35,265 45,285" transform="rotate(4 35 275)" class="float-medium-reverse"/>
            </g>
          </svg>
        </div>
      </div>

      <!-- Visual separator transition to opportunities section -->
      <div class="hero-transition" aria-hidden="true">
        <svg viewBox="0 0 1200 60" fill="none" preserveAspectRatio="none">
          <path d="M0,30 Q300,0 600,30 T1200,30" stroke="url(#transitionGradient)" stroke-width="2" fill="none" stroke-opacity="0.4"/>
          <defs>
            <linearGradient id="transitionGradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stop-color="#F97316" stop-opacity="0"/>
              <stop offset="50%" stop-color="#0D9488" stop-opacity="0.6"/>
              <stop offset="100%" stop-color="#F97316" stop-opacity="0"/>
            </linearGradient>
          </defs>
        </svg>
      </div>
    </header>

    <!-- Publish Opportunity Panel -->
    <Transition name="slide" appear mode="out-in">
      <section
        v-if="showPublishForm"
        key="publish-panel"
        id="publish-opportunity"
        class="panel"
        aria-labelledby="publish-heading"
      >
        <div class="panel-header">
          <h2 id="publish-heading" class="panel-title">نشر فرصة تطوعية</h2>
          <button
            class="btn btn--ghost btn--icon"
            type="button"
            @click="togglePublishForm"
            aria-label="إغلاق نموذج النشر"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        <p class="panel-description">أدخل تفاصيل الفرصة. ستظهر الفرصة للعامة بعد نشرها.</p>

        <!-- Success State with Animated Checkmark -->
        <Transition name="fade" appear>
          <div v-if="publishedOpportunity" class="alert alert--success alert-slide" role="status">
            <div class="alert-icon checkmark">
              <svg class="checkmark__svg" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
                <path d="M5 12 9 16l9-10" />
              </svg>
            </div>
            <div class="alert-content">
              <h3 class="alert-title">نُشرت الفرصة بنجاح، وأصبحت جاهزة لاستقبال المتطوعين.</h3>
              <div class="alert-actions">
                <a :href="publishedOpportunity.management_url" class="btn btn--outline btn--sm" target="_blank" rel="noopener">
                  فتح رابط الإدارة
                </a>
                <button class="btn btn--secondary btn--sm" type="button" @click="copyManagementLink">
                  نسخ رابط الإدارة
                </button>
              </div>
            </div>
            <div class="alert-notice">
              <svg class="alert-notice-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <rect x="5" y="10" width="14" height="11" rx="2" />
                <path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2" />
              </svg>
              <p class="alert-notice-text">رابط الإدارة سري ويمنح صلاحية إدارة الفرصة والاطلاع على المتقدمين. انسخه واحفظه الآن؛ لا يمكن استعادته لاحقًا.</p>
            </div>
          </div>
        </Transition>

        <!-- Form -->
        <form class="form" @submit.prevent="submitOpportunity">
        <div class="form-grid">
          <label class="form-field">
            <span class="form-label">اسم الفرصة <span class="required" aria-hidden="true">*</span></span>
            <input v-model="publishForm.title" type="text" required autocomplete="off" class="form-input" placeholder="مثال: تنظيف حديقة الحي">
          </label>

          <label class="form-field">
            <span class="form-label">الجهة <span class="required" aria-hidden="true">*</span></span>
            <input v-model="publishForm.organization_name" type="text" required autocomplete="off" class="form-input" placeholder="مثال: جمعية الخير الأهلية">
          </label>

          <label class="form-field form-field--full">
            <span class="form-label">وصف الفرصة <span class="required" aria-hidden="true">*</span></span>
            <textarea v-model="publishForm.description" rows="4" required class="form-textarea" placeholder="صف الفرصة والمهام المطلوبة والمهارات المرغوبة..."></textarea>
          </label>

          <label class="form-field">
            <span class="form-label">العدد المطلوب <span class="required" aria-hidden="true">*</span></span>
            <input v-model.number="publishForm.required_volunteers" type="number" min="1" step="1" required class="form-input" placeholder="5">
          </label>

          <label class="form-field">
            <span class="form-label">نمط الفرصة <span class="required" aria-hidden="true">*</span></span>
            <div class="form-select-wrapper">
              <select v-model="publishForm.is_remote" class="form-select">
                <option :value="false">حضوري</option>
                <option :value="true">عن بُعد</option>
              </select>
              <svg class="select-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="m6 9 6 6 6-6" />
              </svg>
            </div>
          </label>

          <label class="form-field">
            <span class="form-label">الموقع <span v-if="!publishForm.is_remote" class="required" aria-hidden="true">*</span></span>
            <input v-model="publishForm.location" type="text" :required="!publishForm.is_remote" class="form-input" placeholder="مثال: الرياض، حي الملقا" :disabled="publishForm.is_remote">
          </label>

          <label class="form-field">
            <span class="form-label">وسيلة تواصل الجهة <span class="required" aria-hidden="true">*</span></span>
            <input v-model="publishForm.organization_contact" type="text" required autocomplete="off" class="form-input" placeholder="بريد إلكتروني أو هاتف (سيظهر للإدارة فقط)">
          </label>

          <label class="form-field">
            <span class="form-label">تاريخ البداية (اختياري)</span>
            <input v-model="publishForm.start_date" type="date" class="form-input">
          </label>

          <label class="form-field">
            <span class="form-label">تاريخ النهاية (اختياري)</span>
            <input v-model="publishForm.end_date" type="date" class="form-input">
          </label>
        </div>

        <p v-if="publishError" class="alert alert--error alert-slide" role="alert">
          <svg class="alert-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="10" />
            <path d="M12 8v4M12 16h.01" />
          </svg>
          {{ publishError }}
        </p>

        <button class="btn btn--primary btn--lg btn--full" type="submit" :disabled="isPublishing">
          <span v-if="isPublishing" class="btn-spinner" aria-hidden="true"></span>
          {{ isPublishing ? 'جارٍ النشر...' : 'نشر الفرصة' }}
        </button>
      </form>
      </section>
    </Transition>

    <!-- Opportunities Section -->
    <section id="opportunities" class="opportunities-section" aria-labelledby="opportunities-heading">
      <div class="section-header">
        <div>
          <h2 id="opportunities-heading" class="section-title">الفرص المتاحة</h2>
          <p class="section-subtitle">ابحث عن فرصة تناسبك وابدأ بصنع الأثر</p>
        </div>
        <span v-if="data?.opportunities" class="section-count badge badge--neutral">
          {{ filteredOpportunities.length }} {{ filteredOpportunities.length === 1 ? 'فرصة' : 'فرص' }}
        </span>
      </div>

      <!-- Filters -->
      <div class="filters" role="search" aria-label="تصفية الفرص">
        <label class="filter-field">
          <span class="filter-label">ابحث في الفرص</span>
          <div class="filter-input-wrapper">
            <svg class="filter-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            <input v-model="searchTerm" type="search" class="form-input" placeholder="ابحث بالاسم، الجهة، أو الوصف...">
          </div>
        </label>

        <label class="filter-field filter-field--select">
          <span class="filter-label">نوع الموقع</span>
          <div class="filter-select-wrapper">
            <select v-model="locationFilter" class="form-select">
              <option value="all">كل المواقع</option>
              <option value="remote">عن بُعد</option>
              <option value="in-person">حضوري</option>
            </select>
            <svg class="select-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="m6 9 6 6 6-6" />
            </svg>
          </div>
        </label>
      </div>

      <!-- Skeleton Loading State -->
      <div v-if="pending" class="skeleton-grid" role="status" aria-label="جارٍ تحميل الفرص">
        <article class="skeleton-card" v-for="i in 4" :key="i" aria-hidden="true">
          <div class="skeleton-header">
            <div class="skeleton-title-group">
              <div class="skeleton-line skeleton-line--title"></div>
              <div class="skeleton-line skeleton-line--org"></div>
            </div>
            <div class="skeleton-badge"></div>
          </div>
          <div class="skeleton-line skeleton-line--desc"></div>
          <div class="skeleton-line skeleton-line--desc"></div>
          <div class="skeleton-meta">
            <div class="skeleton-line skeleton-line--meta"></div>
            <div class="skeleton-line skeleton-line--meta"></div>
          </div>
          <div class="skeleton-progress">
            <div class="skeleton-progress-header">
              <div class="skeleton-line skeleton-line--progress-label"></div>
              <div class="skeleton-line skeleton-line--progress-value"></div>
            </div>
            <div class="skeleton-line skeleton-line--progress-bar"></div>
            <div class="skeleton-line skeleton-line--progress-text"></div>
          </div>
          <div class="skeleton-btn"></div>
        </article>
      </div>

      <!-- Error State -->
      <div v-else-if="error" class="state state--error" role="alert">
        <svg class="state-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="10" />
          <path d="M12 8v4M12 16h.01" />
        </svg>
        <p>تعذر تحميل الفرص الآن. يرجى المحاولة مرة أخرى.</p>
        <button class="btn btn--primary" type="button" @click="refresh">إعادة المحاولة</button>
      </div>

      <!-- Empty State - No opportunities at all -->
      <section v-else-if="!data?.opportunities.length" class="state state--empty" aria-labelledby="empty-heading">
        <div class="empty-illustration" aria-hidden="true">
          <svg viewBox="0 0 120 120" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M60 95S20 70 20 42c0-22 28-30 40-7 12-22 40-15 40 7 0 28-40 53-40 53Z" stroke="#F97316" stroke-opacity="0.3" stroke-width="40" fill="none"/>
            <path d="M20 30h20m80 0h20M60 10v20" stroke="#F97316"/>
          </svg>
        </div>
        <h3 id="empty-heading" class="state-title">مساحة تنتظر أول فرصة</h3>
        <p class="state-description">كل مبادرة تبدأ بخطوة. شارك فرصتك لتصل إلى متطوعين مستعدين للعطاء.</p>
        <NuxtLink class="btn btn--secondary btn--lg" to="/?publish=1#publish-opportunity">
          <svg class="btn-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 5v14M5 12h14" />
          </svg>
          ابدأ بنشر فرصة
        </NuxtLink>
      </section>

      <!-- Empty State - No filtered results -->
      <section v-else-if="!filteredOpportunities.length" class="state state--empty state--filtered" aria-live="polite">
        <div class="empty-illustration" aria-hidden="true">
          <svg viewBox="0 0 80 80" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="40" cy="35" r="18" stroke="#F97316" stroke-opacity="0.3" stroke-width="30" fill="none"/>
            <path d="M55 55 70 70M30 40h25" stroke="#F97316"/>
          </svg>
        </div>
        <h3 class="state-title">لم نعثر على فرصة مطابقة</h3>
        <p class="state-description">جرّب كلمة بحث أخرى، أو وسّع نطاق البحث.</p>
        <button 
          v-if="searchTerm || locationFilter !== 'all'" 
          class="btn btn--ghost btn--sm" 
          type="button" 
          @click="clearFilters"
        >
          <svg class="btn-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
          مسح الفلاتر والبحث
        </button>
      </section>

      <!-- Opportunities List -->
      <ul v-else class="opportunities-grid" role="list">
        <li v-for="(opportunity, index) in filteredOpportunities" :key="opportunity.id" class="stagger-item" :style="{ animationDelay: `${index * 50}ms` }">
          <article class="card card--opportunity card-lift">
            <div class="card-header">
              <div class="card-title-group">
                <h3 class="card-title">{{ opportunity.title }}</h3>
                <p class="card-organization">{{ opportunity.organization_name }}</p>
              </div>
              <span class="badge" :class="statusBadgeClass(opportunity)">
                <svg class="badge-icon" :viewBox="statusBadgeIconViewBox(opportunity)" aria-hidden="true" fill="none" stroke="currentColor" :stroke-width="statusBadgeStrokeWidth(opportunity)" stroke-linecap="round" stroke-linejoin="round">
                  <path v-if="isAvailable(opportunity)" d="M3 8 5 10 11 4" />
                  <circle v-else-if="isCompleted(opportunity)" cx="8" cy="8" r="6" fill="currentColor" stroke="none" />
                  <circle v-else cx="8" cy="8" r="6" />
                </svg>
                {{ statusBadgeLabel(opportunity) }}
              </span>
            </div>

            <p class="card-description">{{ opportunity.description }}</p>

            <div class="card-meta">
              <span class="meta-item">
                <svg class="meta-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M19 10c0 5-7 12-7 12S5 15 5 10a7 7 0 1 1 14 0Z" />
                  <circle cx="12" cy="10" r="2" />
                </svg>
                {{ opportunity.is_remote ? 'عن بُعد' : opportunity.location }}
              </span>
              <span v-if="opportunity.start_date || opportunity.end_date" class="meta-item">
                <svg class="meta-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                  <rect x="3" y="5" width="18" height="16" rx="2" />
                  <path d="M16 3v4M8 3v4M3 10h18" />
                </svg>
                <template v-if="opportunity.start_date">
                  {{ formatOpportunityDate(opportunity.start_date) }}
                </template>
                <template v-if="opportunity.start_date && opportunity.end_date">
                  <span class="meta-separator">–</span>
                </template>
                <template v-if="opportunity.end_date">
                  {{ formatOpportunityDate(opportunity.end_date) }}
                </template>
              </span>
            </div>

            <div class="card-seats-indicator">
              <progress class="progress-bar" :value="opportunity.confirmed_volunteers" :max="opportunity.required_volunteers" aria-label="المقاعد المحجوزة" />
              <div class="seats-mini-label">
                <span class="seats-remaining" :class="{ 'seats-low': opportunity.remaining_volunteers <= 2 && opportunity.remaining_volunteers > 0 }">
                  <bdi>{{ opportunity.remaining_volunteers }}</bdi> {{ opportunity.remaining_volunteers === 1 ? 'مقعد' : 'مقاعد' }} متبقٍ
                </span>
                <span class="seats-total">من {{ opportunity.required_volunteers }}</span>
              </div>
            </div>

            <NuxtLink class="btn btn--primary btn--full" :to="`/opportunities/${opportunity.id}`">
              <span>التفاصيل والتقديم</span>
              <svg class="btn-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <path d="M19 12H5m6 6-6-6 6-6" />
              </svg>
            </NuxtLink>
          </article>
        </li>
      </ul>
    </section>

    <!-- Copy Toast -->
    <Transition name="toast">
      <div v-if="copyToast.visible" class="copy-toast" :class="`copy-toast--${copyToast.type}`" role="status" aria-live="polite">
        <svg class="checkmark__svg" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
          <path d="M5 12 9 16l9-10" />
        </svg>
        <span>{{ copyToast.message }}</span>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
/* ============================================================
   PAGE LAYOUT
   ============================================================ */
.page {
  min-height: 100vh;
  padding: var(--space-12) var(--space-4) var(--space-16);
  color: var(--color-text);
  background: var(--color-background);
  font-family: var(--font-arabic);
}

@media (min-width: 640px) {
  .page {
    padding-inline: var(--space-8);
  }
}

/* ============================================================
   HERO SECTION (Warm & Human Redesign)
   ============================================================ */
.hero {
  width: min(100%, var(--container-xl));
  margin-inline: auto;
  margin-block-end: var(--space-12);
  position: relative;
}

.hero-content {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-items: start;
  gap: var(--space-10);
  padding: clamp(var(--space-10), 7vw, var(--space-20));
  border-radius: var(--radius-panel);
  background: linear-gradient(135deg, #FFF7ED 0%, #FFFBF5 50%, #FEF9F3 100%);
  box-shadow: var(--shadow-elevated), 0 0 0 1px rgba(249, 115, 22, 0.08) inset;
  overflow: hidden;
  position: relative;
  isolation: isolate;
}

.hero-content::before {
  content: "";
  position: absolute;
  inset: 0;
  background-image:
    radial-gradient(ellipse at 15% 15%, rgba(249, 115, 22, 0.08) 0%, transparent 55%),
    radial-gradient(ellipse at 85% 85%, rgba(13, 148, 136, 0.06) 0%, transparent 55%);
  pointer-events: none;
}

.hero-content::after {
  content: "";
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(45deg, transparent 48%, rgba(249, 115, 22, 0.02) 48%, rgba(249, 115, 22, 0.02) 52%, transparent 52%),
    linear-gradient(-45deg, transparent 48%, rgba(249, 115, 22, 0.02) 48%, rgba(249, 115, 22, 0.02) 52%, transparent 52%);
  background-size: 80px 80px;
  pointer-events: none;
  opacity: 0.5;
}

.hero-text {
  position: relative;
  z-index: 1;
  max-width: 640px;
  text-align: center;
}

@media (min-width: 768px) {
  .hero-content {
    grid-template-columns: minmax(0, 1.25fr) minmax(320px, 0.75fr);
    text-align: start;
    min-height: 520px;
    align-items: center;
  }

  .hero-text {
    text-align: start;
    margin-inline: 0;
  }
}

.hero-eyebrow {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  margin: 0 0 var(--space-5);
  padding: var(--space-2) var(--space-5);
  border-radius: var(--radius-full);
  background: rgba(249, 115, 22, 0.12);
  color: var(--color-primary);
  font-weight: var(--font-weight-semibold);
  font-size: var(--text-body-sm);
  border: 1px solid rgba(249, 115, 22, 0.15);
  letter-spacing: var(--tracking-wide);
  text-transform: uppercase;
}

.hero-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--color-primary);
  box-shadow: 0 0 12px rgba(249, 115, 22, 0.4);
  animation: pulse 2.5s ease-in-out infinite;
}

@keyframes pulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.6; transform: scale(0.85); }
}

.hero-title {
  margin: 0 0 var(--space-5);
  font-size: var(--text-display);
  line-height: var(--leading-tight);
  color: var(--color-text);
  letter-spacing: var(--tracking-tight);
}

.hero-highlight {
  background: linear-gradient(135deg, var(--color-primary) 0%, #FBBF24 100%);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
  text-fill-color: transparent;
}

.hero-copy {
  margin: 0 0 var(--space-8);
  font-size: var(--text-body-lg);
  line-height: var(--leading-relaxed);
  color: var(--color-text-muted);
  max-width: 56ch;
  font-weight: var(--font-weight-regular);
}

/* Hero Live Stats Bar */
.hero-stats {
  display: flex;
  flex-direction: column;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: var(--space-3);
  margin-block-end: var(--space-8);
}

@media (min-width: 768px) {
  .hero-stats {
    justify-content: flex-start;
  }
}

.stat-item {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  flex: 1;
  min-width: 140px;
}

.stat-icon {
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-lg);
  background: var(--color-primary-light);
  color: var(--color-primary);
  flex-shrink: 0;
}

.stat-icon svg {
  width: 20px;
  height: 20px;
}

.stat-value {
  font-family: var(--font-arabic);
  font-size: var(--text-h2);
  font-weight: var(--font-weight-bold);
  line-height: var(--leading-tight);
  color: var(--color-text);
  letter-spacing: var(--tracking-tight);
  font-variant-numeric: tabular-nums;
}

.stat-label {
  font-size: var(--text-body-sm);
  color: var(--color-text-muted);
  font-weight: var(--font-weight-medium);
}

.stat-divider {
  width: 100%;
  height: 1px;
  background: linear-gradient(90deg, transparent, rgba(249, 115, 22, 0.25), transparent);
  flex-shrink: 0;
}

@media (min-width: 481px) {
  .hero-stats {
    flex-direction: row;
    gap: var(--space-4);
  }

  .stat-divider {
    width: 1px;
    height: 40px;
    background: linear-gradient(180deg, transparent, rgba(249, 115, 22, 0.25), transparent);
  }
}

/* Dual CTA */
.hero-actions {
  display: flex;
  flex-direction: column;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-4);
  justify-content: center;
  width: 100%;
}

.hero-actions .btn--lg {
  width: 100%;
}

@media (min-width: 768px) {
  .hero-actions {
    justify-content: flex-start;
  }
}

.hero-actions .btn--lg {
  padding-inline: var(--space-6);
  min-width: 180px;
}

.hero-actions .btn--secondary {
  background: transparent;
  border-color: var(--color-secondary);
  color: var(--color-secondary);
}

.hero-actions .btn--secondary:hover:not(:disabled) {
  background: var(--color-secondary-light);
  border-color: var(--color-secondary);
  color: var(--color-secondary-hover);
  transform: translateY(-2px);
  box-shadow: var(--shadow-secondary);
}

.hero-actions .btn--secondary .btn-icon {
  transition: transform var(--transition-base);
}

.hero-actions .btn--secondary:hover .btn-icon {
  transform: translateX(-4px);
}

@media (min-width: 481px) {
  .hero-actions {
    flex-direction: row;
    width: auto;
  }
  .hero-actions .btn--lg { width: auto; }
}

/* Hero Visual */
.hero-visual {
  position: relative;
  z-index: 1;
  display: block;
  padding: var(--space-6);
  border-radius: var(--radius-panel);
  background: var(--color-primary-50);
}

.hero-illustration {
  width: 100%;
  height: auto;
  max-width: 420px;
  margin-inline: auto;
  filter: drop-shadow(0 20px 40px rgba(41, 37, 36, 0.1));
}

.hero-illustration [fill="#F97316"], .hero-illustration [stroke="#F97316"], .hero-illustration [stop-color="#F97316"] { fill: var(--color-primary-500); stroke: var(--color-primary-500); stop-color: var(--color-primary-500); }
.hero-illustration [fill="#0D9488"], .hero-illustration [stroke="#0D9488"], .hero-illustration [stop-color="#0D9488"] { fill: var(--color-secondary-600); stroke: var(--color-secondary-600); stop-color: var(--color-secondary-600); }
.hero-illustration [fill="#FFEDD5"], .hero-illustration [stroke="#FFEDD5"], .hero-illustration [stop-color="#FFEDD5"] { fill: var(--color-primary-100); stroke: var(--color-primary-100); stop-color: var(--color-primary-100); }
.hero-illustration [fill="#FFF5EB"], .hero-illustration [stroke="#FFF5EB"], .hero-illustration [stop-color="#FFF5EB"] { fill: var(--color-primary-50); stroke: var(--color-primary-50); stop-color: var(--color-primary-50); }
.hero-illustration [fill="#E7E5E4"], .hero-illustration [stroke="#E7E5E4"], .hero-illustration [stop-color="#E7E5E4"] { fill: var(--color-neutral-200); stroke: var(--color-neutral-200); stop-color: var(--color-neutral-200); }
.hero-illustration [fill="#D6D3D1"], .hero-illustration [stroke="#D6D3D1"], .hero-illustration [stop-color="#D6D3D1"] { fill: var(--color-neutral-300); stroke: var(--color-neutral-300); stop-color: var(--color-neutral-300); }
.hero-illustration [fill="#FFF7ED"], .hero-illustration [stroke="#FFF7ED"], .hero-illustration [stop-color="#FFF7ED"] { fill: var(--color-primary-50); stroke: var(--color-primary-50); stop-color: var(--color-primary-50); }
.hero-illustration [fill="#FEF9F3"], .hero-illustration [stroke="#FEF9F3"], .hero-illustration [stop-color="#FEF9F3"] { fill: var(--color-primary-50); stroke: var(--color-primary-50); stop-color: var(--color-primary-50); }
.hero-illustration [fill="#2DD4BF"], .hero-illustration [stroke="#2DD4BF"], .hero-illustration [stop-color="#2DD4BF"] { fill: var(--color-secondary-400); stroke: var(--color-secondary-400); stop-color: var(--color-secondary-400); }
.hero-illustration [fill="#14B8A6"], .hero-illustration [stroke="#14B8A6"], .hero-illustration [stop-color="#14B8A6"] { fill: var(--color-secondary-500); stroke: var(--color-secondary-500); stop-color: var(--color-secondary-500); }
.hero-illustration [fill="#FFFFFF"], .hero-illustration [stroke="#FFFFFF"], .hero-illustration [stop-color="#FFFFFF"] { fill: var(--color-neutral-0); stroke: var(--color-neutral-0); stop-color: var(--color-neutral-0); }
.hero-illustration [fill="#FFF"], .hero-illustration [stroke="#FFF"], .hero-illustration [stop-color="#FFF"] { fill: var(--color-neutral-0); stroke: var(--color-neutral-0); stop-color: var(--color-neutral-0); }

/* SVG Animations */
.illustration-group {
  transform-origin: center 170px;
}

.float-slow { animation: float 8s ease-in-out infinite; }
.float-slow-reverse { animation: float-reverse 8s ease-in-out infinite; }
.float-medium { animation: float 6s ease-in-out infinite; }
.float-medium-reverse { animation: float-reverse 6s ease-in-out infinite; }

.plant-group {
  transform-origin: center bottom;
  animation: plant-grow 2s ease-out forwards;
}

.stem-main {
  stroke-dasharray: 120;
  stroke-dashoffset: 120;
  animation: stem-grow 1.5s ease-out 0.3s forwards;
}

.leaf {
  transform-origin: center bottom;
  opacity: 0;
  animation: leaf-unfurl 0.8s ease-out forwards;
}

.leaf-1 { animation-delay: 0.8s; }
.leaf-2 { animation-delay: 1s; }
.leaf-3 { animation-delay: 1.2s; }
.leaf-4 { animation-delay: 1.4s; }
.leaf-5 { animation-delay: 1.6s; }
.leaf-6 { animation-delay: 1.8s; }

.plant-bud {
  animation: bud-bloom 0.6s ease-out 2s forwards;
  transform-origin: center;
  transform: scale(0);
}

.pot-group {
  animation: pot-settle 1s ease-out 0.5s forwards;
  transform-origin: center bottom;
  transform: translateY(20px) scale(0.9);
}

.hands-group {
  transform-origin: center 100px;
  animation: hands-approach 1.5s ease-out 1s forwards;
  transform: translateX(0) scale(0.95);
}

.hand-left {
  transform-origin: right center;
  animation: hand-close-left 1s ease-out 1.8s forwards;
  transform: rotate(-15deg) translateX(20px);
}

.hand-right {
  transform-origin: left center;
  animation: hand-close-right 1s ease-out 1.8s forwards;
  transform: rotate(15deg) translateX(-20px);
}

.connection-sparkles .sparkle {
  animation: sparkle-pop 0.6s ease-out forwards;
  opacity: 0;
}

.sparkle-1 { animation-delay: 2.2s; }
.sparkle-2 { animation-delay: 2.3s; }
.sparkle-3 { animation-delay: 2.4s; }
.sparkle-4 { animation-delay: 2.5s; }
.sparkle-5 { animation-delay: 2.6s; }

.warm-particles .particle {
  animation: particle-float 6s ease-in-out infinite;
  opacity: 0.6;
}

.particle-1 { animation-delay: 0s; }
.particle-2 { animation-delay: -1s; }
.particle-3 { animation-delay: -2s; }
.particle-4 { animation-delay: -3s; }
.particle-5 { animation-delay: -1.5s; }
.particle-6 { animation-delay: -2.5s; }

.spin-slow { animation: spin 20s linear infinite; }
.spin-slow-reverse { animation: spin-reverse 20s linear infinite; }

.pulse-ring {
  animation: ring-pulse 3s ease-out infinite;
}

@keyframes float {
  0%, 100% { transform: translate(0, 0) rotate(0deg); }
  25% { transform: translate(8px, -12px) rotate(2deg); }
  50% { transform: translate(-6px, 8px) rotate(-1deg); }
  75% { transform: translate(10px, 4px) rotate(1deg); }
}

@keyframes float-reverse {
  0%, 100% { transform: translate(0, 0) rotate(0deg); }
  25% { transform: translate(-8px, -12px) rotate(-2deg); }
  50% { transform: translate(6px, 8px) rotate(1deg); }
  75% { transform: translate(-10px, 4px) rotate(-1deg); }
}

@keyframes pot-breathe {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.02); }
}

@keyframes plant-grow {
  from { transform: scaleY(0); opacity: 0; }
  to { transform: scaleY(1); opacity: 1; }
}

@keyframes stem-grow {
  to { stroke-dashoffset: 0; }
}

@keyframes leaf-unfurl {
  0% { transform: scale(0) rotate(-30deg); opacity: 0; }
  50% { transform: scale(1.1) rotate(5deg); opacity: 1; }
  100% { transform: scale(1) rotate(0deg); opacity: 1; }
}

@keyframes bud-bloom {
  0% { transform: scale(0); opacity: 0; }
  50% { transform: scale(1.3); opacity: 1; }
  100% { transform: scale(1); opacity: 1; }
}

@keyframes pot-settle {
  to { transform: translateY(0) scale(1); }
}

@keyframes hands-approach {
  to { transform: translateX(0) scale(1); }
}

@keyframes hand-close-left {
  to { transform: rotate(0deg) translateX(0); }
}

@keyframes hand-close-right {
  to { transform: rotate(0deg) translateX(0); }
}

@keyframes sparkle-pop {
  0% { transform: scale(0); opacity: 0; }
  50% { transform: scale(1.5); opacity: 1; }
  100% { transform: scale(1); opacity: 1; }
}

@keyframes particle-float {
  0%, 100% { transform: translate(0, 0) scale(1); opacity: 0.6; }
  50% { transform: translate(-10px, -15px) scale(1.2); opacity: 1; }
}

@keyframes ring-pulse {
  0% { transform: scale(0.6); opacity: 0.3; }
  100% { transform: scale(1.3); opacity: 0; }
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

@keyframes spin-reverse {
  from { transform: rotate(360deg); }
  to { transform: rotate(0deg); }
}

/* Hero Transition Separator */
.hero-transition {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  height: 60px;
  pointer-events: none;
  overflow: hidden;
}

.hero-transition svg {
  width: 100%;
  height: 100%;
  display: block;
}

/* Respect reduced motion globally */
@media (prefers-reduced-motion: reduce) {
  .ambient-shapes *, .illustration-group *, .pot-group *, .plant-group *, .hands-group *, .connection-sparkles *, .warm-particles *, .pulse-ring, .scroll-indicator, .scroll-wheel, .scroll-arrow-path {
    animation: none !important;
  }
}

/* ============================================================
   PANEL (Publish Form Container)
   ============================================================ */
.panel {
  width: min(100%, var(--container-xl));
  margin: 0 auto var(--space-12);
  padding: var(--space-6);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-card);
  background: var(--color-surface);
  box-shadow: var(--shadow-card);
}

@media (min-width: 640px) {
  .panel {
    padding: var(--space-8);
  }
}

.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  margin-block-end: var(--space-3);
}

.panel-title {
  font-size: var(--text-h2);
  margin: 0;
}

.panel-description {
  margin: 0 0 var(--space-6);
  color: var(--color-text-muted);
  font-size: var(--text-body);
}

/* ============================================================
   ALERTS
   ============================================================ */
.alert {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
  padding: var(--space-4);
  border-radius: var(--radius-control);
  margin-block-end: var(--space-4);
}

.alert-icon {
  flex: 0 0 auto;
  width: 24px;
  height: 24px;
  margin-block-start: 2px;
}

.checkmark__svg {
  width: 24px;
  height: 24px;
  flex: 0 0 auto;
}

.alert-content {
  flex: 1;
  min-width: 0;
}

.alert-title {
  margin: 0 0 var(--space-2);
  font-size: var(--text-body);
  font-weight: var(--font-weight-semibold);
}

.alert-actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin-block-end: var(--space-2);
}

.alert-message {
  margin: 0;
  font-size: var(--text-body-sm);
  opacity: 0.9;
}

.alert-notice {
  display: flex;
  flex-basis: 100%;
  gap: var(--space-2);
  margin-block-start: var(--space-3);
  padding: var(--space-3);
  border-radius: var(--radius-control);
  border: 1px solid rgba(249, 115, 22, 0.3);
  border-inline-start: 4px solid var(--color-primary);
  background: var(--color-warning-bg);
  color: var(--color-warning-text);
  line-height: var(--leading-relaxed);
}

.alert-notice-icon {
  flex: 0 0 auto;
  width: 20px;
  height: 20px;
  margin-block-start: 2px;
}

.alert-notice-text {
  margin: 0;
  font-size: var(--text-body-sm);
  line-height: var(--leading-relaxed);
}

/* Success Alert */
.alert--success {
  color: var(--color-success-text);
  background: var(--color-success-bg);
  border: 1px solid var(--color-success-border);
}

.alert--success .alert-icon {
  color: var(--color-secondary);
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

/* Alert Slide Transition */
.alert-slide {
  animation: alert-slide-in 0.3s ease-out forwards;
}

@keyframes alert-slide-in {
  from {
    opacity: 0;
    transform: translateY(-10px);
    max-height: 0;
  }
  to {
    opacity: 1;
    transform: translateY(0);
    max-height: 500px;
  }
}

/* Fade Transition */
.fade-enter-active,
.fade-leave-active {
  transition: opacity var(--transition-base), transform var(--transition-base);
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}

/* Slide Transition */
.slide-enter-active,
.slide-leave-active {
  transition: opacity var(--transition-base), transform var(--transition-base), max-height var(--transition-slow);
}

.slide-enter-from,
.slide-leave-to {
  opacity: 0;
  transform: translateY(-12px);
  max-height: 0;
}

/* Toast Transition */
.toast-enter-active,
.toast-leave-active {
  transition: opacity var(--transition-base), transform var(--transition-base);
}

.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translateX(100%);
}

/* ============================================================
   FORM
   ============================================================ */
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
}

.form-select-wrapper {
  position: relative;
}

.filter-select-wrapper,
.filter-input-wrapper {
  position: relative;
  display: flex;
  align-items: center;
}

.filter-icon {
  position: absolute;
  inset-inline-start: var(--space-3);
  width: 20px;
  height: 20px;
  color: var(--color-text-muted);
  pointer-events: none;
}

.filter-input-wrapper .form-input {
  padding-inline-start: 44px;
}

.select-icon {
  position: absolute;
  inset-inline-end: var(--space-3);
  width: 20px;
  height: 20px;
  color: var(--color-text-muted);
  pointer-events: none;
}

/* ============================================================
   BUTTONS
   ============================================================ */
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  min-height: 48px;
  padding: var(--space-3) var(--space-6);
  border: 1px solid transparent;
  border-radius: var(--radius-control);
  font-family: var(--font-arabic);
  font-weight: var(--font-weight-semibold);
  font-size: var(--text-body);
  line-height: 1.5;
  text-decoration: none;
  cursor: pointer;
  transition: all var(--transition-fast);
  white-space: nowrap;
}

.btn:focus-visible {
  outline: 3px solid var(--color-border-focus);
  outline-offset: 3px;
}

.btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
  transform: none !important;
  box-shadow: none !important;
}

.btn--full {
  width: 100%;
}

.btn-icon {
  flex: 0 0 auto;
  width: 20px;
  height: 20px;
}

/* Primary Button - Orange */
.btn--primary {
  color: var(--color-primary-text);
  background: var(--color-primary);
  box-shadow: var(--shadow-primary-sm);
}

.btn--primary:hover:not(:disabled) {
  background: var(--color-primary-hover);
  box-shadow: var(--shadow-primary);
  transform: translateY(-2px);
}

.btn--primary:active:not(:disabled) {
  background: var(--color-primary-active);
  transform: translateY(0);
}

/* Secondary Button - Teal Outline */
.btn--secondary {
  color: var(--color-secondary);
  background: var(--color-surface);
  border-color: var(--color-border);
}

.btn--secondary:hover:not(:disabled) {
  background: var(--color-secondary-light);
  border-color: var(--color-secondary);
  color: var(--color-secondary-hover);
  transform: translateY(-1px);
  box-shadow: var(--shadow-secondary);
}

.btn--secondary:active:not(:disabled) {
  transform: translateY(0);
}

/* Outline Button */
.btn--outline {
  color: var(--color-primary);
  background: transparent;
  border-color: var(--color-primary);
}

.btn--outline:hover:not(:disabled) {
  color: var(--color-primary-text);
  background: var(--color-primary);
}

/* Ghost Button */
.btn--ghost {
  color: var(--color-text-muted);
  background: transparent;
  padding: var(--space-2);
  min-width: 44px;
}

.btn--ghost:hover:not(:disabled) {
  color: var(--color-text);
  background: var(--color-surface-hover);
}

.btn--icon {
  padding: var(--space-2);
  min-width: 40px;
}

/* Danger Button */
.btn--danger {
  color: white;
  background: var(--color-error-text);
  box-shadow: 0 4px 12px rgba(220, 38, 38, 0.25);
}

.btn--danger:hover:not(:disabled) {
  background: #991B1B;
  transform: translateY(-2px);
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

/* Sizes */
.btn--sm {
  min-height: 40px;
  padding: var(--space-2) var(--space-4);
  font-size: var(--text-body-sm);
}

.btn--sm .btn-icon {
  width: 18px;
  height: 18px;
}

.btn--lg {
  min-height: 56px;
  padding: var(--space-4) var(--space-8);
  font-size: var(--text-body-lg);
}

.btn--lg .btn-icon {
  width: 22px;
  height: 22px;
}

/* Spinner */
.btn-spinner {
  width: 20px;
  height: 20px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-block-start-color: white;
  border-radius: 50%;
  animation: spin 750ms linear infinite;
}

.btn-spinner--secondary {
  border-color: rgba(13, 148, 136, 0.3);
  border-block-start-color: var(--color-secondary);
}

/* ============================================================
   SECTION HEADER
   ============================================================ */
.section-header {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: var(--space-4);
  margin-block-end: var(--space-6);
}

.section-title {
  font-size: var(--text-h2);
  margin: 0;
}

.section-subtitle {
  margin: var(--space-1) 0 0;
  color: var(--color-text-muted);
  font-size: var(--text-body);
}

.section-count {
  flex: 0 0 auto;
  margin-block-start: var(--space-2);
}

/* ============================================================
   BADGES — الأنماط الأساسية والمتغيرات في main.css (§3.4)
   ============================================================ */
.badge-icon {
  flex: 0 0 auto;
  width: 12px;
  height: 12px;
}

/* ============================================================
   FILTERS
   ============================================================ */
.filters {
  display: grid;
  grid-template-columns: 1fr;
  gap: var(--space-4);
  margin-block-end: var(--space-8);
  padding: var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-card);
  background: var(--color-surface);
}

@media (min-width: 640px) {
  .filters {
    grid-template-columns: minmax(0, 2fr) minmax(180px, 1fr);
    padding: var(--space-5);
  }
}

.filter-field {
  display: grid;
  gap: var(--space-2);
}

.filter-label {
  font-weight: var(--font-weight-semibold);
  font-size: var(--text-body-sm);
  color: var(--color-text);
}

.filter-field--select .form-select {
  padding-inline-end: 44px;
}

/* ============================================================
   STATES (Loading, Error, Empty)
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

.state--empty {
  border: 1px dashed var(--color-border);
  background: var(--color-surface);
}

.state--compact {
  padding: var(--space-8) var(--space-4);
}

.state--filtered {
  border-style: dashed;
  border-color: var(--color-border);
  background: var(--color-surface);
}

.state--filtered .empty-illustration {
  display: flex;
  justify-content: center;
  margin-block-end: var(--space-4);
}

.state--filtered .state-title {
  margin-block-end: var(--space-2);
}

.state--filtered .state-description {
  margin-block-end: var(--space-4);
  max-width: 40ch;
}

.state--filtered .btn {
  margin-block-start: var(--space-2);
}

.state-icon {
  width: 48px;
  height: 48px;
  color: var(--color-primary);
}

.state--error .state-icon {
  color: var(--color-error-text);
}

.empty-illustration {
  width: 100%;
  max-width: 120px;
  color: var(--color-primary);
  opacity: 0.6;
}

.state-illustration {
  width: 100%;
  height: auto;
}

.state-title {
  margin: 0;
  font-size: var(--text-h3);
}

.state-description {
  margin: 0;
  max-width: 48ch;
  color: var(--color-text-muted);
  font-size: var(--text-body);
}

/* ============================================================
   SKELETON LOADING
   ============================================================ */
.skeleton-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: var(--space-5);
  margin: 0;
  padding: 0;
  list-style: none;
}

@media (min-width: 768px) {
  .skeleton-grid {
    grid-template-columns: repeat(2, 1fr);
    gap: var(--space-6);
  }
}

@media (min-width: 1024px) {
  .skeleton-grid {
    grid-template-columns: repeat(3, 1fr);
  }
}

.skeleton-card {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: var(--space-6);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-card);
  background: var(--color-surface);
  box-shadow: var(--shadow-card);
}

.skeleton-header {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-3);
  margin-block-end: var(--space-4);
}

.skeleton-title-group {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.skeleton-line {
  background: linear-gradient(90deg, var(--color-surface-hover) 25%, var(--color-border) 50%, var(--color-surface-hover) 75%);
  background-size: 200% 100%;
  animation: shimmer 1.5s ease-in-out infinite;
  border-radius: var(--radius-sm);
}

@keyframes shimmer {
  0% { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}

.skeleton-line--title {
  height: 22px;
  width: 80%;
  min-width: 120px;
}

.skeleton-line--org {
  height: 16px;
  width: 60%;
  min-width: 80px;
}

.skeleton-badge {
  background: linear-gradient(90deg, var(--color-surface-hover) 25%, var(--color-border) 50%, var(--color-surface-hover) 75%);
  background-size: 200% 100%;
  animation: shimmer 1.5s ease-in-out infinite;
  height: 28px;
  width: 72px;
  flex-shrink: 0;
  border-radius: var(--radius-full);
}

.skeleton-line--desc {
  height: 14px;
  width: 100%;
}

.skeleton-line--desc:nth-child(2) {
  width: 85%;
}

.skeleton-meta {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin-block: var(--space-4);
}

.skeleton-line--meta {
  height: 30px;
  width: 100px;
  flex-shrink: 0;
  border-radius: var(--radius-full);
}

.skeleton-progress {
  margin-block-end: var(--space-4);
  padding: var(--space-4);
  border-radius: var(--radius-control);
  background: var(--color-surface-hover);
}

.skeleton-progress-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  margin-block-end: var(--space-2);
}

.skeleton-line--progress-label {
  height: 16px;
  width: 90px;
}

.skeleton-line--progress-value {
  height: 24px;
  width: 48px;
}

.skeleton-line--progress-bar {
  height: 8px;
  width: 100%;
  border-radius: var(--radius-full);
}

.skeleton-line--progress-text {
  height: 12px;
  width: 70%;
}

.skeleton-btn {
  background: linear-gradient(90deg, var(--color-surface-hover) 25%, var(--color-border) 50%, var(--color-surface-hover) 75%);
  background-size: 200% 100%;
  animation: shimmer 1.5s ease-in-out infinite;
  height: 48px;
  width: 100%;
  border-radius: var(--radius-control);
}

/* ============================================================
   OPPORTUNITIES GRID
   ============================================================ */
.opportunities-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: var(--space-5);
  margin: 0;
  padding: 0;
  list-style: none;
}

@media (min-width: 768px) {
  .opportunities-grid {
    grid-template-columns: repeat(2, 1fr);
    gap: var(--space-6);
  }
}

@media (min-width: 1024px) {
  .opportunities-grid {
    grid-template-columns: repeat(3, 1fr);
  }
}

/* ============================================================
   CARD - OPPORTUNITY (Redesigned - Warm)
   ============================================================ */
.card--opportunity {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: var(--space-6);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-card);
  background: var(--color-surface);
  box-shadow: var(--shadow-card);
  transition: transform var(--transition-base), box-shadow var(--transition-base), border-color var(--transition-base);
}

.card--opportunity:hover {
  transform: translateY(-3px);
  border-color: var(--color-primary);
  box-shadow: var(--shadow-card-hover);
}

.card--opportunity:focus-within {
  outline: none;
  border-color: var(--color-border-focus);
  box-shadow: var(--shadow-focus), var(--shadow-card);
}

.card-header {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-3);
  margin-block-end: var(--space-4);
}

.card-title-group {
  flex: 1;
  min-width: 0;
}

.card-title {
  margin: 0 0 var(--space-1);
  font-size: var(--text-h4);
  line-height: var(--leading-snug);
  color: var(--color-text);
  font-weight: var(--font-weight-bold);
}

.card-organization {
  margin: 0;
  font-size: var(--text-body-sm);
  color: var(--color-text-muted);
  font-weight: var(--font-weight-medium);
}

.card-description {
  margin: 0 0 var(--space-4);
  color: var(--color-text-muted);
  line-height: var(--leading-relaxed);
  font-size: var(--text-body-sm);
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

/* Compact Seats Indicator */
.card-seats-indicator {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  margin-block-end: var(--space-4);
  padding: var(--space-3);
  border-radius: var(--radius-control);
  background: var(--color-surface-hover);
  border: 1px solid var(--color-border);
}

.card-seats-indicator .progress-bar {
  flex: 1;
  min-width: 0;
}

.seats-mini-label {
  display: flex;
  align-items: center;
  gap: var(--space-1);
  flex-shrink: 0;
  font-size: var(--text-body-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text);
  white-space: nowrap;
}

.seats-remaining {
  color: var(--color-primary);
}

.seats-remaining.seats-low {
  color: var(--color-error-text);
  animation: pulse-soft 2s ease-in-out infinite;
}

@keyframes pulse-soft {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.6; }
}

.seats-total {
  color: var(--color-text-muted);
  font-weight: var(--font-weight-medium);
}

/* Card Meta */
.card-meta {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin-block-end: var(--space-4);
}

.meta-item {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  padding: var(--space-1) var(--space-2);
  min-height: 32px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-full);
  background: var(--color-surface-hover);
  color: var(--color-text-muted);
  font-size: var(--text-caption);
  font-weight: var(--font-weight-medium);
  overflow-wrap: anywhere;
  transition: border-color var(--transition-fast), color var(--transition-fast);
}

.meta-item:hover {
  border-color: var(--color-primary);
  color: var(--color-text);
}

.meta-icon {
  flex: 0 0 auto;
  width: 14px;
  height: 14px;
  color: var(--color-primary);
}

.meta-separator {
  color: var(--color-secondary);
  font-weight: var(--font-weight-bold);
}

/* Button in card */
.card--opportunity .btn--full {
  margin-block-start: auto;
  padding-block: var(--space-3);
}

/* Card Lift Effect */
.card-lift {
  transition: transform var(--transition-base), box-shadow var(--transition-base), border-color var(--transition-base);
}

.card-lift:hover {
  transform: translateY(-3px);
  box-shadow: var(--shadow-card-hover);
  border-color: var(--color-primary);
}

.card-lift:focus-within {
  border-color: var(--color-border-focus);
  box-shadow: var(--shadow-focus), var(--shadow-card);
}

/* ============================================================
   STAGGER ANIMATION
   ============================================================ */
.stagger-item {
  opacity: 0;
  transform: translateY(16px);
  animation: stagger-in 0.5s ease-out forwards;
}

.stagger-item:nth-child(1) { animation-delay: 0ms; }
.stagger-item:nth-child(2) { animation-delay: 60ms; }
.stagger-item:nth-child(3) { animation-delay: 120ms; }
.stagger-item:nth-child(4) { animation-delay: 180ms; }
.stagger-item:nth-child(5) { animation-delay: 240ms; }
.stagger-item:nth-child(6) { animation-delay: 300ms; }

@keyframes stagger-in {
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* ============================================================
   COPY TOAST
   ============================================================ */
.copy-toast {
  position: fixed;
  bottom: var(--space-6);
  left: 50%;
  transform: translateX(-50%);
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-3) var(--space-5);
  border-radius: var(--radius-control);
  background: var(--color-neutral-800);
  color: var(--color-neutral-0);
  font-weight: var(--font-weight-medium);
  font-size: var(--text-body-sm);
  box-shadow: var(--shadow-elevated);
  z-index: var(--z-tooltip);
  animation: toast-slide-up 0.3s ease-out forwards;
}

.copy-toast--success {
  background: var(--color-secondary);
}

.copy-toast--error {
  background: var(--color-error-text);
}

@keyframes toast-slide-up {
  from {
    opacity: 0;
    transform: translateX(-50%) translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateX(-50%) translateY(0);
  }
}

/* Toast Transition */
.toast-enter-active,
.toast-leave-active {
  transition: opacity var(--transition-base), transform var(--transition-base);
}

.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translateX(-50%) translateY(20px);
}

/* ============================================================
   REDUCED MOTION
   ============================================================ */
@media (prefers-reduced-motion: reduce) {
  .stagger-item,
  .skeleton-line,
  .seats-remaining.seats-low,
  .hero-illustration *,
  .scroll-indicator,
  .scroll-wheel,
  .scroll-arrow-path {
    animation: none !important;
    transition: none !important;
    opacity: 1;
    transform: none;
  }
}
</style>