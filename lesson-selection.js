(() => {
  'use strict';

  const html = value => String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[character]);

  function mount(target, config) {
    const { title, gradeLabel, curriculumLabel, description, icon, units, activities } = config;
    const activityById = new Map(activities.map(activity => [activity.id, activity]));
    const types = [...new Map(activities.map(activity => [activity.type, activity.typeLabel]))];
    const image = (src, className = '', loading = 'lazy') => '<img src="' + html(src) +
      '" class="' + className + '" alt="" loading="' + loading + '" decoding="async">';
    const activityCount = count => count + ' etkinlik';
    target.dataset.theme = config.theme;
    target.innerHTML = `
      <header class="selection-hero">
        <div class="selection-hero-top">
          <button type="button" class="selection-back" data-action="back">← <span data-back-label>${html(config.backLabel)}</span></button>
          <button type="button" class="selection-share" data-action="share" aria-label="Dersi WhatsApp’ta paylaş">Paylaş</button>
        </div>
        <div class="selection-intro">
          ${image(icon, 'selection-hero-icon')}
          <div>
            <p class="selection-eyebrow">${html(gradeLabel)} <span>·</span> ${html(curriculumLabel)}</p>
            <h2>${html(title)}</h2>
            <p class="selection-description" data-selection-description>${html(description)}</p>
          </div>
        </div>
        ${image(config.mascot, 'selection-moli')}
      </header>
      <div class="selection-toolbar">
        <div class="selection-tabs" role="group" aria-label="Ders görünümü">
          <button type="button" data-action="units" aria-pressed="true">Üniteler</button>
          <button type="button" data-action="activities" aria-pressed="false">Tüm Etkinlikler (${activities.length})</button>
        </div>
        <button type="button" class="selection-workshop" data-action="workshop">Atölye oyunları ›</button>
      </div>
      <section class="selection-units" aria-labelledby="selection-unit-title">
        <h3 id="selection-unit-title" tabindex="-1">Ünite ve konu seçimi</h3>
        ${units.map((unit, index) => `
          <details class="selection-unit" name="selection-lesson-units"${index === 0 ? ' open' : ''}>
            <summary>
              ${image(unit.icon, 'selection-unit-icon')}
              <span class="selection-unit-name" lang="en">${html(unit.name)}</span>
              <span class="selection-unit-count">${activityCount(unit.activityIds.length)}</span>
              <span class="selection-chevron" aria-hidden="true"></span>
            </summary>
            <div class="selection-unit-content">
              <div>
                <h4 lang="en">${html(unit.description)}</h4>
                ${unit.activityIds.length ? `<p lang="en">${unit.activityIds.map(id => html(activityById.get(id).title)).join(' · ')}</p>` : ''}
              </div>
              ${unit.activityIds.length ? `<button type="button" class="selection-start" data-unit="${html(unit.id)}"
                aria-label="${html(unit.name)} etkinliklerine git">Etkinliklere Git <span aria-hidden="true">→</span></button>` : ''}
            </div>
          </details>`).join('')}
      </section>
      <section class="selection-activities" aria-labelledby="selection-activity-title" hidden>
        <div class="selection-activity-header">
          <h3 id="selection-activity-title" tabindex="-1">Etkinlikler</h3>
          <span data-result-count role="status"></span>
        </div>
        <div class="selection-types" role="group" aria-label="Etkinlik türü">
          <button type="button" data-type="all" aria-pressed="true">Tümü</button>
          ${types.map(([type, label]) => `<button type="button" data-type="${html(type)}" aria-pressed="false">${html(label)}</button>`).join('')}
        </div>
        <div class="selection-activity-grid">
          ${activities.map((activity, index) => `
            <article class="selection-activity" data-activity="${html(activity.id)}">
              <div class="selection-cover">
                ${image(activity.cover, '', index < 4 ? 'eager' : 'lazy')}
                ${activity.coverIcon ? image(activity.coverIcon, 'selection-cover-icon') : ''}
                <span class="selection-type-tag" data-kind="${html(activity.type)}">${html(activity.typeLabel)}</span>
              </div>
              <div class="selection-card-copy" lang="en">
                <h4>${html(activity.title)}</h4>
                <p class="selection-card-topic">${html(activity.enTitle)} · ${html(activity.badge)}</p>
                <p>${html(activity.desc)}</p>
              </div>
              <button type="button" class="selection-start" data-play="${html(activity.id)}"
                aria-label="${html(activity.title)} — Başla"><span aria-hidden="true">▶</span> Başla</button>
            </article>`).join('')}
        </div>
      </section>`;

    const unitsPanel = target.querySelector('.selection-units');
    const activitiesPanel = target.querySelector('.selection-activities');
    const activityHeading = target.querySelector('#selection-activity-title');
    const unitPanels = [...unitsPanel.querySelectorAll('details')];
    unitPanels.forEach(panel => panel.addEventListener('toggle', () => {
      if (panel.open) unitPanels.forEach(other => {
        if (other !== panel) other.open = false;
      });
    }));
    const typeButtons = [...target.querySelectorAll('[data-type]')];
    const typeLabels = new Map(types);
    const cards = [...target.querySelectorAll('[data-activity]')];
    let unit = null;
    let type = 'all';

    function updateResults() {
      const available = unit ? unit.activityIds.map(id => activityById.get(id)) : activities;
      typeButtons.forEach(button => {
        const key = button.dataset.type;
        const count = key === 'all' ? available.length : available.filter(activity => activity.type === key).length;
        button.hidden = count === 0;
        button.textContent = (typeLabels.get(key) || 'Tümü') + ' (' + count + ')';
        button.setAttribute('aria-pressed', String(key === type));
      });
      const visible = new Set(available.filter(activity => type === 'all' || activity.type === type).map(activity => activity.id));
      cards.forEach(card => { card.hidden = !visible.has(card.dataset.activity); });
      target.querySelector('[data-result-count]').textContent = activityCount(visible.size);
    }

    function show(view, selected = null) {
      unit = selected;
      type = 'all';
      const picking = view === 'activities';
      unitsPanel.hidden = picking;
      activitiesPanel.hidden = !picking;
      target.querySelector('[data-action=units]').setAttribute('aria-pressed', String(!picking));
      target.querySelector('[data-action=activities]').setAttribute('aria-pressed', String(picking && !unit));
      target.querySelector('[data-back-label]').textContent = picking ? 'Ünite seçimi' : config.backLabel;
      target.querySelector('[data-selection-description]').textContent = unit ? unit.description : description;
      activityHeading.textContent = unit ? unit.name : 'Etkinlikler';
      if (unit) activityHeading.lang = 'en';
      else activityHeading.removeAttribute('lang');
      updateResults();
      (picking ? activityHeading : unitsPanel.querySelector('h3')).focus({ preventScroll: true });
    }

    target.onclick = event => {
      const button = event.target.closest('button');
      if (!button) return;
      if (button.dataset.unit) {
        show('activities', units.find(item => item.id === button.dataset.unit));
      } else if (button.dataset.type) {
        type = button.dataset.type;
        updateResults();
      } else if (button.dataset.play) {
        config.onPlay(activityById.get(button.dataset.play));
      } else {
        switch (button.dataset.action) {
          case 'back':
            if (activitiesPanel.hidden) config.onBack();
            else show('units');
            break;
          case 'share': config.onShare(); break;
          case 'workshop': config.onWorkshop(); break;
          case 'units': show('units'); break;
          case 'activities': show('activities'); break;
        }
      }
    };
    updateResults();
  }

  function filterExistingCards(host, grid) {
    const cards = [...grid.querySelectorAll('.game-card')];
    const counts = new Map();
    cards.forEach(card => {
      const kind = card.dataset.lessonKind || 'Etkinlik';
      counts.set(kind, (counts.get(kind) || 0) + 1);
    });
    host.replaceChildren();
    if (counts.size < 2) return;
    const options = [['Tümü', cards.length], ...counts];
    options.forEach(([label, count], index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label + ' (' + count + ')';
      button.setAttribute('aria-pressed', String(index === 0));
      button.onclick = () => {
        [...host.children].forEach(other => other.setAttribute('aria-pressed', String(other === button)));
        cards.forEach(card => {
          card.hidden = index > 0 && (card.dataset.lessonKind || 'Etkinlik') !== label;
        });
      };
      host.append(button);
    });
  }

  window.LessonSelection = { mount, filterExistingCards };
})();
