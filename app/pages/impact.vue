<script setup lang="ts">
/**
 * صفحة "الأثر المجتمعي" — إحصائيات عامة منصة التطوع
 *
 * ملاحظة: هذه الصفحة ميزة إضافية (Portfolio Feature) فوق نطاق الـ MVP الأصلي.
 * لا تخالف بند "لا تصفية متقدمة" أو "لا لوحة أدمن" لأنها:
 * - عرض عام للجميع (Public read-only)
 * - لا تتضمن تحكمًا إداريًا أو صلاحيات خاصة
 * - تعرض فقط أرقامًا مجمعة (Aggregate) من البيانات العامة
 * - لا تكشف أي بيانات شخصية أو تواصل
 */
import type { PublicOpportunity } from '../../shared/types/opportunity';
import { onMounted, watch } from 'vue';

const {
  data,
  pending,
  error,
  refresh,
} = await useFetch<{ opportunities: PublicOpportunity[] }>('/api/opportunities');

// Computed statistics from actual data
const stats = computed(() => {
  const opportunities = data.value?.opportunities ?? [];
  
  if (!opportunities.length) {
    return {
      totalOpportunities: 0,
      totalSeats: 0,
      filledSeats: 0,
      availableSeats: 0,
      totalOrganizations: 0,
      remoteCount: 0,
      inPersonCount: 0,
      fillRate: 0,
    };
  }

  const totalOpportunities = opportunities.length;
  const totalSeats = opportunities.reduce((sum, o) => sum + (o.required_volunteers ?? 0), 0);
  const filledSeats = opportunities.reduce((sum, o) => sum + (o.confirmed_volunteers ?? 0), 0);
  const availableSeats = opportunities.reduce((sum, o) => sum + (o.remaining_volunteers ?? 0), 0);
  const totalOrganizations = new Set(opportunities.map(o => o.organization_name)).size;
  const remoteCount = opportunities.filter(o => o.is_remote).length;
  const inPersonCount = totalOpportunities - remoteCount;
  const fillRate = totalSeats > 0 ? Math.round((filledSeats / totalSeats) * 100) : 0;

  return {
    totalOpportunities,
    totalSeats,
    filledSeats,
    availableSeats,
    totalOrganizations,
    remoteCount,
    inPersonCount,
    fillRate,
  };
});

// Animated counter values
const animatedStats = reactive({
  totalOpportunities: 0,
  filledSeats: 0,
  totalOrganizations: 0,
  fillRate: 0,
});

let animationFrameId: number | null = null;
const ANIMATION_DURATION = 1000;

function animateCounters() {
  if (animationFrameId) cancelAnimationFrame(animationFrameId);
  const target = stats.value;

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    animatedStats.totalOpportunities = target.totalOpportunities;
    animatedStats.filledSeats = target.filledSeats;
    animatedStats.totalOrganizations = target.totalOrganizations;
    animatedStats.fillRate = target.fillRate;
    return;
  }

  const startTime = performance.now();

  function tick(now: number) {
    const elapsed = now - startTime;
    const progress = Math.min(elapsed / ANIMATION_DURATION, 1);
    const eased = 1 - Math.pow(1 - progress, 3);

    animatedStats.totalOpportunities = Math.floor(target.totalOpportunities * eased);
    animatedStats.filledSeats = Math.floor(target.filledSeats * eased);
    animatedStats.totalOrganizations = Math.floor(target.totalOrganizations * eased);
    animatedStats.fillRate = Math.floor(target.fillRate * eased);

    if (progress < 1) {
      animationFrameId = requestAnimationFrame(tick);
    }
  }
  animationFrameId = requestAnimationFrame(tick);
}

let stopDataWatch: (() => void) | undefined;

onMounted(() => {
  animateCounters();
  stopDataWatch = watch(() => data.value, () => {
    animateCounters();
  });
});

onUnmounted(() => {
  if (animationFrameId) cancelAnimationFrame(animationFrameId);
  stopDataWatch?.();
});

// Helper for donut chart
function donutStrokeDasharray(percentage: number, radius: number = 44): string {
  const circumference = 2 * Math.PI * radius;
  const progress = (percentage / 100) * circumference;
  return `${progress} ${circumference}`;
}

function semicircleDasharray(percentage: number, radius: number = 40): string {
  const arcLength = Math.PI * radius;
  const progress = (percentage / 100) * arcLength;
  return `${progress} ${arcLength}`;
}
</script>

<template>
  <div class="impact-page">
    <header class="page-header">
      <h1 class="page-title">الأثر المجتمعي</h1>
      <p class="page-subtitle">إحصائيات مباشرة من الفرص المتاحة المنشورة — تحديث تلقائي</p>
    </header>

    <div v-if="pending" class="state state--loading" role="status">
      <span class="spinner" aria-hidden="true"></span>
      جارٍ تحميل الإحصائيات...
    </div>

    <div v-else-if="error" class="state state--error" role="alert">
      <svg class="state-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="12" cy="12" r="10" />
        <path d="M12 8v4M12 16h.01" />
      </svg>
      <p>تعذر تحميل الإحصائيات. يرجى المحاولة مرة أخرى.</p>
      <button type="button" class="btn btn--primary" :disabled="pending" @click="refresh">إعادة المحاولة</button>
    </div>

    <div v-else-if="stats.totalOpportunities === 0" class="state state--empty" role="status">
      <svg class="state-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
        <path d="M18 20V10M12 20V4M6 20v-6" />
      </svg>
      <h2 class="state-title">لا توجد فرص متاحة بعد</h2>
      <p class="state-description">تظهر الإحصائيات فور نشر أول فرصة.</p>
    </div>

    <template v-else>
      <!-- Stat Cards Grid -->
      <section class="stats-grid" aria-labelledby="stats-heading">
        <h2 id="stats-heading" class="sr-only">إحصائيات المنصة</h2>

        <article class="stat-card stat-card--primary stagger-item" style="animation-delay: 0ms;">
          <div class="stat-card__icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
              <polyline points="22 4 12 14.01 9 11.01" />
            </svg>
          </div>
          <div class="stat-card__content">
            <span class="stat-card__value">{{ animatedStats.totalOpportunities }}</span>
            <span class="stat-card__label">فرصة متاحة</span>
          </div>
        </article>

        <article class="stat-card stat-card--accent stagger-item" style="animation-delay: 50ms;">
          <div class="stat-card__icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
              <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
          </div>
          <div class="stat-card__content">
            <span class="stat-card__value">{{ animatedStats.filledSeats }}</span>
            <span class="stat-card__label">مقعد تم شغلها</span>
          </div>
        </article>

        <article class="stat-card stat-card--secondary stagger-item" style="animation-delay: 100ms;">
          <div class="stat-card__icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M22 19a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2" />
              <path d="M18 19V5a2 2 0 0 0-2-2h-8a2 2 0 0 0-2 2v14" />
            </svg>
          </div>
          <div class="stat-card__content">
            <span class="stat-card__value">{{ animatedStats.totalOrganizations }}</span>
            <span class="stat-card__label">جهة مشاركة</span>
          </div>
        </article>

        <article class="stat-card stat-card--info stagger-item" style="animation-delay: 150ms;">
          <div class="stat-card__icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="12" r="10" />
              <path d="M12 6v6l4 2" />
            </svg>
          </div>
          <div class="stat-card__content">
            <span class="stat-card__value">{{ animatedStats.fillRate }}%</span>
            <span class="stat-card__label">معدل شغل المقاعد</span>
          </div>
        </article>
      </section>

      <!-- Distribution Charts -->
      <section class="charts-section" aria-labelledby="charts-heading">
        <h2 id="charts-heading" class="section-title">توزيع الفرص</h2>

        <div class="charts-grid">
          <!-- Remote vs In-Person Donut -->
          <article class="chart-card stagger-item" style="animation-delay: 200ms;">
            <h3 class="chart-title">نوع الفرصة</h3>
            <div class="donut-wrapper">
              <svg class="donut-chart" viewBox="0 0 100 100" role="img" :aria-label="`توزيع الفرص: ${stats.remoteCount} عن بُعد، ${stats.inPersonCount} حضوري`">
                <circle class="donut-bg" cx="50" cy="50" r="44" fill="none" stroke="var(--color-border)" stroke-width="8" />
                <circle
                  v-if="stats.inPersonCount > 0"
                  class="donut-segment donut-segment--primary"
                  cx="50" cy="50" r="44"
                  fill="none"
                  stroke="var(--color-primary)"
                  stroke-width="8"
                  stroke-linecap="butt"
                  :stroke-dasharray="donutStrokeDasharray((stats.inPersonCount / stats.totalOpportunities) * 100, 44)"
                  transform="rotate(-90 50 50)"
                />
                <circle
                  v-if="stats.remoteCount > 0"
                  class="donut-segment donut-segment--secondary"
                  cx="50" cy="50" r="44"
                  fill="none"
                  stroke="var(--color-secondary)"
                  stroke-width="8"
                  stroke-linecap="butt"
                  :stroke-dasharray="donutStrokeDasharray((stats.remoteCount / stats.totalOpportunities) * 100, 44)"
                  transform="rotate(-90 50 50)"
                  :style="{ strokeDashoffset: -((stats.inPersonCount / stats.totalOpportunities) * (2 * Math.PI * 44)) }"
                />
              </svg>
              <div class="donut-center">
                <span class="donut-total">{{ stats.totalOpportunities }}</span>
                <span class="donut-label">فرصة</span>
              </div>
            </div>
            <ul class="donut-legend">
              <li>
                <span class="legend-color legend-color--primary" aria-hidden="true"></span>
                <span>{{ stats.inPersonCount }} حضوري</span>
              </li>
              <li>
                <span class="legend-color legend-color--secondary" aria-hidden="true"></span>
                <span>{{ stats.remoteCount }} عن بُعد</span>
              </li>
            </ul>
          </article>

          <!-- Fill Rate Gauge -->
          <article class="chart-card stagger-item" style="animation-delay: 250ms;">
            <h3 class="chart-title">معدل شغل المقاعد</h3>
            <div class="gauge-wrapper">
              <svg class="gauge-chart" viewBox="0 0 100 60" role="progressbar" aria-valuemin="0" aria-valuemax="100" :aria-valuenow="stats.fillRate" :aria-label="`معدل الشغل ${stats.fillRate}%`">
                <!-- Background arc -->
                <path
                  class="gauge-bg"
                  d="M 10 50 A 40 40 0 0 1 90 50"
                  fill="none"
                  stroke="var(--color-border)"
                  stroke-width="10"
                  stroke-linecap="round"
                />
                <!-- Progress arc -->
                <path
                  class="gauge-progress"
                  d="M 90 50 A 40 40 0 0 0 10 50"
                  fill="none"
                  stroke="var(--color-accent)"
                  stroke-width="10"
                  stroke-linecap="round"
                  :stroke-dasharray="semicircleDasharray(stats.fillRate, 40)"
                  stroke-dashoffset="0"
                />
              </svg>
              <div class="gauge-value">
                <span class="gauge-percentage">{{ stats.fillRate }}%</span>
                <span class="gauge-detail">{{ stats.filledSeats }} من {{ stats.totalSeats }} مقعد</span>
              </div>
            </div>
          </article>
        </div>
      </section>

      <!-- Seats Breakdown -->
      <section class="breakdown-section" aria-labelledby="breakdown-heading">
        <h2 id="breakdown-heading" class="section-title">تفاصيل المقاعد</h2>
        <div class="breakdown-grid">
          <div class="breakdown-item">
            <span class="breakdown-label">إجمالي المقاعد</span>
            <span class="breakdown-value">{{ stats.totalSeats }}</span>
          </div>
          <div class="breakdown-item breakdown-item--filled">
            <span class="breakdown-label">مقاعد مشغولة</span>
            <span class="breakdown-value">{{ stats.filledSeats }}</span>
          </div>
          <div class="breakdown-item breakdown-item--available">
            <span class="breakdown-label">مقاعد متاحة</span>
            <span class="breakdown-value">{{ stats.availableSeats }}</span>
          </div>
        </div>
      </section>

      <!-- Data Source Note -->
      <footer class="impact-footer">
        <p class="data-source-note">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="10" />
            <path d="M12 16v-4M12 8h.01" />
          </svg>
          هذه الإحصائيات محسوبة تلقائيًا من الفرص المتاحة المنشورة علنًا. لا تُعرض أي بيانات شخصية أو تواصل.
        </p>
      </footer>
    </template>
  </div>
</template>

<style scoped>
/* ============================================================
   IMPACT PAGE
   ============================================================ */
.impact-page {
  min-height: 100vh;
  padding: var(--space-12) var(--space-4) var(--space-16);
  color: var(--color-text);
  background: var(--color-background);
  font-family: var(--font-arabic);
}

.impact-page > * {
  width: min(100%, var(--container-xl));
  margin-inline: auto;
}

@media (min-width: 640px) {
  .impact-page {
    padding-inline: var(--space-8);
  }
}

/* Page Header */
.page-header {
  margin-block-end: var(--space-10);
  text-align: center;
}

.page-title {
  margin: 0 0 var(--space-2);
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

.state--empty {
  border: 1px solid var(--color-border);
  background: var(--color-surface);
  color: var(--color-text-muted);
}

.state-title {
  margin: 0;
  font-size: var(--text-h3);
  color: var(--color-text);
}

.state-description {
  margin: 0;
  font-size: var(--text-body);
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

/* ============================================================
   STAT CARDS
   ============================================================ */
.stats-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: var(--space-4);
  margin-block-end: var(--space-10);
}

@media (min-width: 768px) {
  .stats-grid {
    grid-template-columns: repeat(4, 1fr);
    gap: var(--space-5);
  }
}

.stat-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-6);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-card);
  background: var(--color-surface);
  box-shadow: var(--shadow-card);
  text-align: center;
  transition: transform var(--transition-base), box-shadow var(--transition-base), border-color var(--transition-base);
}

.stat-card:hover {
  transform: translateY(-3px);
  box-shadow: var(--shadow-card-hover);
  border-color: var(--color-primary);
}

.stat-card__icon {
  width: 48px;
  height: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-lg);
  color: var(--color-primary-text);
}

.stat-card__icon svg {
  width: 24px;
  height: 24px;
}

.stat-card--primary .stat-card__icon { background: var(--color-primary); }
.stat-card--accent .stat-card__icon { background: var(--color-accent); }
.stat-card--secondary .stat-card__icon { background: var(--color-secondary); }
.stat-card--info .stat-card__icon { background: var(--color-primary); opacity: 0.8; }

.stat-card__value {
  font-size: var(--text-h2);
  font-weight: var(--font-weight-bold);
  line-height: var(--leading-tight);
  color: var(--color-text);
  font-variant-numeric: tabular-nums;
}

.stat-card__label {
  font-size: var(--text-body-sm);
  color: var(--color-text-muted);
  font-weight: var(--font-weight-medium);
}

/* ============================================================
   CHARTS SECTION
   ============================================================ */
.charts-section {
  margin-block-end: var(--space-10);
}

.section-title {
  margin: 0 0 var(--space-6);
  font-size: var(--text-h2);
  text-align: center;
}

.charts-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: var(--space-5);
}

@media (min-width: 768px) {
  .charts-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

.chart-card {
  padding: var(--space-6);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-card);
  background: var(--color-surface);
  box-shadow: var(--shadow-card);
}

.chart-title {
  margin: 0 0 var(--space-4);
  font-size: var(--text-h4);
  color: var(--color-text);
  text-align: center;
}

/* Donut Chart */
.donut-wrapper {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-4);
  margin-block-end: var(--space-4);
}

.donut-chart {
  width: 160px;
  height: 160px;
}

.donut-bg {
  transition: stroke 0.3s;
}


.donut-center {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-1);
}

.donut-total {
  font-size: var(--text-h2);
  font-weight: var(--font-weight-bold);
  color: var(--color-text);
}

.donut-label {
  font-size: var(--text-body-sm);
  color: var(--color-text-muted);
}

.donut-legend {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: 0;
  margin: 0;
  list-style: none;
}

.donut-legend li {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--text-body-sm);
  color: var(--color-text);
}

.legend-color {
  width: 12px;
  height: 12px;
  border-radius: var(--radius-full);
  flex-shrink: 0;
}

.legend-color--primary { background: var(--color-primary); }
.legend-color--secondary { background: var(--color-secondary); }

/* Gauge Chart */
.gauge-wrapper {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-3);
}

.gauge-chart {
  width: 200px;
  height: 120px;
}

.gauge-bg {
  transition: stroke 0.3s;
}


.gauge-value {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-1);
}

.gauge-percentage {
  font-size: var(--text-h1);
  font-weight: var(--font-weight-bold);
  color: var(--color-success-text);
}

.gauge-detail {
  font-size: var(--text-body-sm);
  color: var(--color-text-muted);
}

/* ============================================================
   BREAKDOWN SECTION
   ============================================================ */
.breakdown-section {
  margin-block-end: var(--space-10);
}

.breakdown-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: var(--space-4);
}

@media (min-width: 640px) {
  .breakdown-grid {
    grid-template-columns: repeat(3, 1fr);
  }
}

.breakdown-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-5);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-control);
  background: var(--color-surface);
  text-align: center;
}

.breakdown-item--filled { border-color: var(--color-accent); }
.breakdown-item--available { border-color: var(--color-primary); }

.breakdown-label {
  font-size: var(--text-body-sm);
  color: var(--color-text-muted);
  font-weight: var(--font-weight-medium);
}

.breakdown-value {
  font-size: var(--text-h3);
  font-weight: var(--font-weight-bold);
  color: var(--color-text);
}

.breakdown-item--filled .breakdown-value { color: var(--color-success-text); }
.breakdown-item--available .breakdown-value { color: var(--color-primary); }

/* ============================================================
   FOOTER
   ============================================================ */
.impact-footer {
  padding-block-start: var(--space-8);
  border-block-start: 1px solid var(--color-border);
}

.data-source-note {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  margin: 0;
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius-control);
  background: var(--color-surface-hover);
  border: 1px solid var(--color-border);
  color: var(--color-text-muted);
  font-size: var(--text-body-sm);
  line-height: var(--leading-relaxed);
}

.data-source-note svg {
  width: 18px;
  height: 18px;
  flex-shrink: 0;
  color: var(--color-primary);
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

/* Reduced Motion */
@media (prefers-reduced-motion: reduce) {
  .stagger-item,
  .donut-segment,
  .gauge-progress,
  .stat-card {
    animation: none !important;
    transition: none !important;
    opacity: 1;
    transform: none;
  }
}
</style>