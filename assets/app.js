(function () {
  'use strict';

  const speciesSelect = document.getElementById('sdi-species');
  const chart = document.getElementById('sdi-chart');
  const status = document.getElementById('explorer-status');
  if (!speciesSelect || !chart || !status) return;

  const labels = {
    bill_length_mm: '喙长 Culmen length',
    bill_depth_mm: '喙深 Culmen depth',
    flipper_length_mm: '鳍肢长 Flipper length',
    body_mass_g: '体重 Body mass',
    overall_all_four: '四项综合 SDI',
    overall_excluding_body_mass: '三项综合（不含体重）'
  };
  const names = { Adelie: '阿德利企鹅', Chinstrap: '帽带企鹅', Gentoo: '巴布亚企鹅' };
  const order = [
    'bill_length_mm', 'bill_depth_mm', 'flipper_length_mm', 'body_mass_g',
    'overall_all_four', 'overall_excluding_body_mass'
  ];
  const maxMagnitude = 0.24;
  let rows = [];

  function fixed(value, digits) {
    return Number(value).toFixed(digits);
  }

  function make(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }

  function render(species) {
    chart.replaceChildren();
    let exact = 0;
    let close = 0;
    let material = 0;
    order.forEach(function (metric) {
      const row = rows.find(function (item) {
        return item.species === species && item.metric_key === metric;
      });
      if (!row) return;
      if (row.comparison_status === 'exact_at_reported_precision') exact += 1;
      else if (row.comparison_status === 'close_within_0.01') close += 1;
      else material += 1;

      const observed = Math.abs(row.sdi);
      const published = Math.abs(row.published_sdi);
      const lowMagnitude = Math.abs(row.ci95_high);
      const highMagnitude = Math.abs(row.ci95_low);
      const item = make('div', 'explorer-row');
      item.dataset.status = row.comparison_status;
      item.setAttribute(
        'aria-label',
        labels[metric] + '：公开数据 SDI ' + fixed(row.sdi, 3) +
        '，论文值 ' + fixed(row.published_sdi, 2) +
        '，bootstrap 95% 区间 ' + fixed(row.ci95_low, 3) + ' 到 ' + fixed(row.ci95_high, 3)
      );
      item.appendChild(make('div', 'explorer-label', labels[metric]));

      const plot = make('div', 'explorer-plot');
      const bar = make('div', 'explorer-bar');
      bar.style.width = Math.min(100, observed / maxMagnitude * 100) + '%';
      plot.appendChild(bar);

      const ci = make('div', 'explorer-ci');
      ci.style.left = Math.min(100, lowMagnitude / maxMagnitude * 100) + '%';
      ci.style.width = Math.max(0.6, (highMagnitude - lowMagnitude) / maxMagnitude * 100) + '%';
      plot.appendChild(ci);

      const target = make('div', 'explorer-target');
      target.style.left = Math.min(100, published / maxMagnitude * 100) + '%';
      target.title = '论文 Table 2 显示值';
      plot.appendChild(target);
      item.appendChild(plot);

      item.appendChild(make('div', 'explorer-value', fixed(observed, 3) + ' / ' + fixed(published, 2)));
      chart.appendChild(item);
    });
    status.textContent = names[species] + '：' + exact + ' 项两位小数一致，' + close + ' 项接近，' + material + ' 项差异大于 0.01。显示格式为“公开数据 | 论文值”。';
  }

  fetch('results/metrics.json', { cache: 'no-store' })
    .then(function (response) {
      if (!response.ok) throw new Error('HTTP ' + response.status);
      return response.json();
    })
    .then(function (metrics) {
      rows = metrics.table2_replication;
      speciesSelect.disabled = false;
      render(speciesSelect.value);
      speciesSelect.addEventListener('change', function () {
        render(speciesSelect.value);
      });
    })
    .catch(function () {
      status.textContent = '交互图需要启用 JavaScript 并通过网页服务器访问；上方静态图与完整数值表不受影响。';
      chart.hidden = true;
    });
}());
