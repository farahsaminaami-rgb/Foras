<script setup lang="ts">
// AppHeader - مكون الرأس المحدث وفق نظام التصميم الجديد
</script>

<template>
  <header class="site-header" role="banner">
    <!-- Skip link for keyboard users -->
    <a href="#main-content" class="skip-link">
      تخطي إلى المحتوى الرئيسي
    </a>

    <div class="header-content">
      <NuxtLink class="brand" to="/" aria-label="فُرص - الصفحة الرئيسية">
        <!-- اللوغو: الأيقونة (SVG بالضبط كما هو) + النص "فُرص" في حاوية flex RTL -->
        <div class="brand-logo">
          <!-- كود الـ SVG للأيقونة بالضبط كما هو - لا تعديل -->
          <svg width="40" height="40" viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <rect width="40" height="40" rx="10" fill="#F97316"/>
            <path d="M20 28 Q13 22 11 15" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round" fill="none"/>
            <path d="M20 28 Q27 22 29 15" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round" fill="none"/>
            <circle cx="11" cy="15" r="2.5" fill="#0D9488"/>
            <circle cx="29" cy="15" r="2.5" fill="#0D9488"/>
            <circle cx="20" cy="29" r="4" fill="#FFFFFF"/>
          </svg>
          <span class="brand-name">فُرص</span>
        </div>
      </NuxtLink>

      <nav class="navigation" aria-label="التنقل الرئيسي">
        <NuxtLink to="/#opportunities" class="nav-link">
          الفرص المتاحة
        </NuxtLink>
        <NuxtLink to="/impact" class="nav-link">
          الأثر المجتمعي
        </NuxtLink>
        <NuxtLink to="/?publish=1#publish-opportunity" class="nav-link nav-link--primary">
          نشر فرصة
        </NuxtLink>
      </nav>
    </div>
  </header>
</template>

<style scoped>
.site-header {
  position: sticky;
  inset-block-start: 0;
  z-index: var(--z-sticky);
  border-block-end: 1px solid var(--color-border);
  background: rgba(255, 251, 245, 0.95);
  backdrop-filter: blur(16px);
  box-shadow: var(--shadow-sm);
}

.header-content {
  display: flex;
  flex-wrap: wrap;
  width: min(100%, var(--container-xl));
  min-height: calc(var(--space-12) + var(--space-5));
  margin-inline: auto;
  padding: var(--space-3);
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
}

@media (min-width: 481px) {
  .header-content {
    flex-wrap: nowrap;
    padding-inline: var(--space-4);
    gap: var(--space-4);
  }

  .navigation {
    gap: var(--space-2);
  }

  .nav-link {
    padding-inline: var(--space-4);
    font-size: var(--text-body-sm);
  }
}

@media (min-width: 640px) {
  .header-content {
    padding-inline: var(--space-8);
  }
}

.brand {
  display: inline-flex;
  align-items: center;
  color: var(--color-text);
  text-decoration: none;
  transition: opacity var(--transition-fast);
}

.brand:focus-visible {
  outline: 3px solid var(--color-border-focus);
  outline-offset: 4px;
  border-radius: var(--radius-md);
}

.brand:hover {
  opacity: 0.8;
}

.brand-logo {
  display: flex;
  align-items: center;
  gap: 10px;
  flex: 0 0 auto;
  height: 34px;
}

.brand-logo svg {
  width: 34px;
  height: 34px;
}

.brand-name {
  font-family: var(--font-arabic);
  font-weight: var(--font-weight-bold);
  font-size: 22px;
  color: var(--color-text);
  white-space: nowrap;
}

@media (min-width: 481px) {
  .brand-logo {
    height: 40px;
  }
  .brand-logo svg {
    width: 40px;
    height: 40px;
  }
}

.navigation {
  display: flex;
  align-items: center;
  gap: var(--space-1);
}

.nav-link {
  display: inline-flex;
  min-height: var(--space-10);
  padding: var(--space-2) var(--space-3);
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-control);
  font-weight: var(--font-weight-semibold);
  font-size: var(--text-caption);
  text-decoration: none;
  transition: all var(--transition-fast);
  white-space: nowrap;
}

.nav-link:focus-visible {
  outline: 3px solid var(--color-border-focus);
  outline-offset: 3px;
}

/* Nav link - default (ghost) */
.nav-link:not(.nav-link--primary) {
  color: var(--color-text);
  background: transparent;
}

.nav-link:not(.nav-link--primary):hover {
  color: var(--color-primary);
  background: var(--color-primary-light);
}

.nav-link:not(.nav-link--primary):active {
  color: var(--color-primary-hover);
}

.nav-link[aria-current='page']:not(.nav-link--primary) {
  color: var(--color-primary);
  background: var(--color-primary-light);
}

/* Nav link - primary (CTA) */
.nav-link--primary {
  color: var(--color-primary-text);
  background: var(--color-primary);
  box-shadow: var(--shadow-primary-sm);
}

.nav-link--primary:hover {
  color: var(--color-primary-text);
  background: var(--color-primary-hover);
  box-shadow: var(--shadow-primary);
  transform: translateY(-1px);
}

.nav-link--primary:active {
  background: var(--color-primary-active);
  transform: translateY(0);
}

</style>