(() => {
  'use strict';

  const PRIORITY_LABEL = { high: 'Yüksək', medium: 'Orta', low: 'Aşağı' };

  const tasks = [
    {
      id: 1,
      title: 'task 1',
      description: 'Layihə strukturunu qur',
      priority: 'medium',
      column: 'done',
    },
    {
      id: 2,
      title: 'task 2',
      description: 'Sürükləmə funksionallığını yaz',
      priority: 'high',
      column: 'doing',
    },
    {
      id: 3,
      title: 'task 3',
      description: 'localStorage inteqrasiyası',
      priority: 'medium',
      column: 'todo',
    },
    {
      id: 4,
      title: 'task 4',
      description: 'Axtarış və filtri əlavə et',
      priority: 'low',
      column: 'todo',
    },
  ];

  const COLUMNS = [
    { id: 'todo', listEl: 'listTodo', countEl: 'countTodo' },
    { id: 'doing', listEl: 'listDoing', countEl: 'countDoing' },
    { id: 'done', listEl: 'listDone', countEl: 'countDone' },
  ];

  function render() {
    COLUMNS.forEach(col => {
      const list = document.getElementById(col.listEl);
      const countBadge = document.getElementById(col.countEl);

      const colTasks = tasks.filter(t => t.column === col.id);

      list.innerHTML = ''; 
      colTasks.forEach(task => list.appendChild(buildCard(task)));

      countBadge.textContent = String(colTasks.length);
    });
  }

  function buildCard(task) {
    const card = document.createElement('article');
    card.className = 'task-card';
    card.dataset.id = task.id;
    card.dataset.priority = task.priority;

    const title = document.createElement('h3');
    title.textContent = task.title;
    card.appendChild(title);

    if (task.description) {
      const desc = document.createElement('p');
      desc.className = 'desc';
      desc.textContent = task.description;
      card.appendChild(desc);
    }

    const footer = document.createElement('div');
    footer.className = 'card-footer';

    const tag = document.createElement('span');
    tag.className = 'priority-tag';
    tag.dataset.p = task.priority;
    tag.textContent = PRIORITY_LABEL[task.priority] || task.priority;

    footer.appendChild(tag);
    card.appendChild(footer);

    return card;
  }

  render();
})();