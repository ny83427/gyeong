// 独立入口保留自己的页头，附录内嵌时由外壳提供导航。
if (new URLSearchParams(location.search).get('embed') === '1') document.documentElement.classList.add('embedded');
document.addEventListener('DOMContentLoaded', () => {
  const main = document.querySelector('main');
  const panel = document.querySelector('aside');
  panel.id = 'viewer-panel';
  const toggle = document.getElementById('panel-toggle');
  const update = open => {
    main.classList.toggle('panel-open', open);
    panel.inert = !open;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.textContent = open ? '收起面板' : toggle.dataset.label;
    window.dispatchEvent(new Event('resize'));
  };
  toggle.addEventListener('click', () => update(!main.classList.contains('panel-open')));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && main.classList.contains('panel-open')) { update(false); toggle.focus(); }
  });
  // 点建筑标注时展示用途，便于从全景直接进入人物生活空间。
  document.querySelector('#labels')?.addEventListener('click', e => {
    if (e.target.closest('button')) update(true);
  });
  update(false);
});
