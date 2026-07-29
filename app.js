(() => {
  'use strict';

  const PRIORITY_LABEL = { high: 'Yüksək', medium: 'Orta', low: 'Aşağı' };

  const STORAGE_KEY = 'kanban-board-tasks';

  function seedTasks() {
    return [
      { id: 1, title: 'task 1', description: 'Layihə strukturunu qur', priority: 'medium', column: 'done' },
      { id: 2, title: 'task 2', description: 'Sürükləmə funksionallığını yaz', priority: 'high', column: 'doing' },
      { id: 3, title: 'task 3', description: 'localStorage inteqrasiyası', priority: 'medium', column: 'todo' },
      { id: 4, title: 'task 4', description: 'Axtarış və filtri əlavə et', priority: 'low', column: 'todo' },
    ];
  }

  function loadTasks() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return seedTasks();
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : seedTasks();
    } catch (err) {
      console.error('Tapşırıqları yükləmək mümkün olmadı:', err);
      return seedTasks();
    }
  }

  function saveTasks() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    } catch (err) {
      console.error('Yadda saxlamaq mümkün olmadı:', err);
    }
  }

  const tasks = loadTasks();

  const COLUMNS = [
    { id: 'todo', listEl: 'listTodo', countEl: 'countTodo' },
    { id: 'doing', listEl: 'listDoing', countEl: 'countDoing' },
    { id: 'done', listEl: 'listDone', countEl: 'countDone' },
  ];

  let nextId = tasks.reduce((max, t) => Math.max(max, t.id), 0) + 1;
  let editingId = null;   // id of task open in the modal (null = "add" mode)
  let deletingId = null;  // id of task pending delete confirmation
  let draggedId = null;   // id of task currently being dragged
  let filters = { search: '', priority: 'all' };

  function render() {
    const search = filters.search.trim().toLowerCase();

    COLUMNS.forEach(col => {
      const list = document.getElementById(col.listEl);
      const countBadge = document.getElementById(col.countEl);

      const colTasks = tasks
        .filter(t => t.column === col.id)
        .filter(t => filters.priority === 'all' || t.priority === filters.priority)
        .filter(t =>
          !search ||
          t.title.toLowerCase().includes(search) ||
          t.description.toLowerCase().includes(search)
        );

      list.innerHTML = '';

      if (colTasks.length === 0) {
        const empty = document.createElement('p');
        empty.className = 'empty-slot';
        empty.textContent = (search || filters.priority !== 'all')
          ? 'Uyğun tapşırıq yoxdur'
          : 'Bura tapşırıq sürüklə';
        list.appendChild(empty);
      } else {
        colTasks.forEach(task => list.appendChild(buildCard(task)));
      }

      countBadge.textContent = String(colTasks.length);
    });

    updateProgress();
  }

  function updateProgress() {
    const total = tasks.length;
    const done = tasks.filter(t => t.column === 'done').length;
    const percent = total === 0 ? 0 : Math.round((done / total) * 100);

    document.getElementById('progressFill').style.width = percent + '%';
    document.getElementById('progressLabel').textContent = percent + '%';
  }

  // NOTE (Checkpoint 6 — XSS protection): every user-provided string (title,
  // description) is written via textContent inside buildCard(), never via
  // innerHTML. So a task titled e.g. `<script>alert(1)</script>` renders as
  // inert plain text instead of executing or breaking the layout.

  function buildCard(task) {
    const card = document.createElement('article');
    card.className = 'task-card';
    card.dataset.id = task.id;
    card.dataset.priority = task.priority;
    card.draggable = true;
    card.style.setProperty('--tilt', (Math.random() * 3 - 1.5).toFixed(2) + 'deg');

    card.addEventListener('dragstart', e => {
      draggedId = task.id;
      card.classList.add('dragging');
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', String(task.id));
    });
    card.addEventListener('dragend', () => {
      card.classList.remove('dragging');
      draggedId = null;
    });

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

    const actions = document.createElement('div');
    actions.className = 'card-actions';

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'icon-btn';
    editBtn.textContent = 'Düzəlt';
    editBtn.addEventListener('click', () => openTaskModal(task.id));

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'icon-btn';
    delBtn.textContent = 'Sil';
    delBtn.addEventListener('click', () => openDeleteModal(task.id));

    actions.appendChild(editBtn);
    actions.appendChild(delBtn);

    footer.appendChild(tag);
    footer.appendChild(actions);
    card.appendChild(footer);

    return card;
  }

  // ---------------- Mutations ----------------

  function addTask(data) {
    tasks.push({ id: nextId++, ...data });
    saveTasks();
    render();
  }

  function updateTask(id, data) {
    const task = tasks.find(t => t.id === id);
    if (!task) return;
    const justCompleted = data.column === 'done' && task.column !== 'done';
    Object.assign(task, data);
    saveTasks();
    render();
    if (justCompleted) launchConfetti();
  }

  function deleteTask(id) {
    const index = tasks.findIndex(t => t.id === id);
    if (index !== -1) tasks.splice(index, 1);
    saveTasks();
    render();
  }

  function moveTask(id, newColumn) {
    const task = tasks.find(t => t.id === id);
    if (!task || task.column === newColumn) return;
    const justCompleted = newColumn === 'done' && task.column !== 'done';
    task.column = newColumn;
    saveTasks();
    render();
    if (justCompleted) launchConfetti();
  }

  function launchConfetti() {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) return;

    const colors = ['#778873', '#A1BC98', '#DCCFC0', '#47543F'];
    for (let i = 0; i < 26; i++) {
      const piece = document.createElement('span');
      piece.className = 'confetti-piece';
      piece.style.left = Math.random() * 100 + 'vw';
      piece.style.background = colors[Math.floor(Math.random() * colors.length)];
      piece.style.animationDelay = (Math.random() * 0.3) + 's';
      document.body.appendChild(piece);
      setTimeout(() => piece.remove(), 2000);
    }
  }

  function normalizedTitle(str) {
    return str.trim().toLowerCase().replace(/\s+/g, ' ');
  }

  function isDuplicate(title, column, ignoreId = null) {
    const norm = normalizedTitle(title);
    return tasks.some(t =>
      t.id !== ignoreId &&
      t.column === column &&
      normalizedTitle(t.title) === norm
    );
  }

  function setGreeting() {
    const hour = new Date().getHours();
    let greeting;
    if (hour >= 5 && hour < 12) greeting = 'Sabahınız xeyir!';
    else if (hour >= 12 && hour < 18) greeting = 'Gününüz xeyir!';
    else if (hour >= 18 && hour < 23) greeting = 'Axşamınız xeyir!';
    else greeting = 'Gecəniz xeyir!';

    document.getElementById('tagline').textContent =
      `${greeting} Tapşırıqları sürüşdür, önəm ver, vaxtında bitir.`;
  }

  let toastTimer = null;
  function showToast(message, onUndo = null) {
    const toast = document.getElementById('toast');
    const messageEl = document.getElementById('toastMessage');
    const undoBtn = document.getElementById('toastUndoBtn');

    messageEl.textContent = message;
    toast.hidden = false;

    undoBtn.hidden = !onUndo;
    undoBtn.onclick = () => {
      if (onUndo) onUndo();
      toast.hidden = true;
      clearTimeout(toastTimer);
    };

    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.hidden = true; }, onUndo ? 4500 : 2200);
  }

  // ---------------- Drag and drop (Checkpoint 3) ----------------
  // Wired once on the static column elements (they're not re-created on render).

  COLUMNS.forEach(col => {
    const columnEl = document.querySelector(`.column[data-column="${col.id}"]`);

    columnEl.addEventListener('dragover', e => {
      e.preventDefault(); // required to allow dropping
      columnEl.classList.add('drag-over');
    });

    columnEl.addEventListener('dragleave', () => {
      columnEl.classList.remove('drag-over');
    });

    columnEl.addEventListener('drop', e => {
      e.preventDefault();
      columnEl.classList.remove('drag-over');
      if (draggedId) moveTask(draggedId, col.id);
    });
  });

  // ---------------- Search & filter (Checkpoint 5) ----------------

  document.getElementById('searchInput').addEventListener('input', e => {
    filters.search = e.target.value;
    render();
  });

  document.getElementById('priorityFilter').addEventListener('change', e => {
    filters.priority = e.target.value;
    render();
  });

  // ---------------- Add / edit modal ----------------

  const taskModal = document.getElementById('taskModal');
  const taskForm = document.getElementById('taskForm');
  const titleInput = document.getElementById('taskTitle');
  const descInput = document.getElementById('taskDesc');
  const priorityInput = document.getElementById('taskPriority');
  const columnInput = document.getElementById('taskColumn');
  const formError = document.getElementById('formError');
  const modalTitle = document.getElementById('modalTitle');

  function openTaskModal(id = null) {
    editingId = id;
    formError.hidden = true;
    taskForm.reset();

    if (id) {
      const task = tasks.find(t => t.id === id);
      modalTitle.textContent = 'Tapşırığı redaktə et';
      titleInput.value = task.title;
      descInput.value = task.description;
      priorityInput.value = task.priority;
      columnInput.value = task.column;
    } else {
      modalTitle.textContent = 'Yeni tapşırıq';
      priorityInput.value = 'medium';
      columnInput.value = 'todo';
    }

    taskModal.hidden = false;
    titleInput.focus();
  }

  function closeTaskModal() {
    taskModal.hidden = true;
    editingId = null;
  }

  taskForm.addEventListener('submit', e => {
    e.preventDefault();
    const title = titleInput.value.trim();

    if (!title) {
      formError.textContent = 'Başlıq boş ola bilməz.';
      formError.hidden = false;
      return;
    }

    const column = columnInput.value;
    if (isDuplicate(title, column, editingId)) {
      formError.textContent = 'Bu sütunda eyni başlıqlı tapşırıq artıq mövcuddur.';
      formError.hidden = false;
      return;
    }

    const data = {
      title,
      description: descInput.value.trim(),
      priority: priorityInput.value,
      column,
    };

    if (editingId) updateTask(editingId, data);
    else addTask(data);

    showToast(editingId ? 'Tapşırıq yeniləndi.' : 'Tapşırıq əlavə edildi.');
    closeTaskModal();
  });

  document.getElementById('addTaskBtn').addEventListener('click', () => openTaskModal(null));
  document.getElementById('cancelBtn').addEventListener('click', closeTaskModal);
  taskModal.addEventListener('click', e => {
    if (e.target === taskModal) closeTaskModal();
  });

  // ---------------- Delete confirm modal ----------------

  const deleteModal = document.getElementById('deleteModal');

  function openDeleteModal(id) {
    deletingId = id;
    deleteModal.hidden = false;
  }

  function closeDeleteModal() {
    deleteModal.hidden = true;
    deletingId = null;
  }

  document.getElementById('deleteCancelBtn').addEventListener('click', closeDeleteModal);
  document.getElementById('deleteConfirmBtn').addEventListener('click', () => {
    if (deletingId) {
      const index = tasks.findIndex(t => t.id === deletingId);
      const removedTask = index !== -1 ? { ...tasks[index] } : null;

      deleteTask(deletingId);

      showToast('Tapşırıq silindi.', removedTask
        ? () => {
            tasks.splice(Math.min(index, tasks.length), 0, removedTask);
            saveTasks();
            render();
          }
        : null
      );
    }
    closeDeleteModal();
  });
  deleteModal.addEventListener('click', e => {
    if (e.target === deleteModal) closeDeleteModal();
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if (!taskModal.hidden) closeTaskModal();
      if (!deleteModal.hidden) closeDeleteModal();
    }
  });

  setGreeting();
  render();
})();