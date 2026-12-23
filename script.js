// У каждой страницы свой набор элементов. Общий файл подключён внизу body.
const find = (selector) => document.querySelector(selector);
const all = (selector) => document.querySelectorAll(selector);

// В приватном режиме браузер может запретить запись: сайт продолжит работать.
function remember(key, value) {
    try { localStorage.setItem('portfolio-' + key, value); } catch { /* только в этой вкладке */ }
}
function recall(key) {
    try { return localStorage.getItem('portfolio-' + key); } catch { return null; }
}

const themeButton = find('#theme-toggle');
function selectTheme(dark) {
    document.body.classList.toggle('dark-theme', dark);
    themeButton.setAttribute('aria-pressed', String(dark));
    themeButton.textContent = dark ? 'Светлая тема' : 'Тёмная тема';
}
selectTheme(recall('theme') === 'dark');
themeButton.addEventListener('click', () => {
    const dark = !document.body.classList.contains('dark-theme');
    selectTheme(dark);
    remember('theme', dark ? 'dark' : 'light');
});
function showTime() {
    find('#clock').textContent = new Date().toLocaleTimeString('ru-RU');
}
showTime();
setInterval(showTime, 1000);

// Кнопки управляют соответствующими разделами через aria-controls.
all('[data-toggle]').forEach((button) => {
    const box = document.getElementById(button.getAttribute('aria-controls'));
    button.addEventListener('click', () => {
        box.hidden = !box.hidden;
        button.setAttribute('aria-expanded', String(!box.hidden));
        button.textContent = box.hidden ? button.dataset.show : button.dataset.hide;
        if (!box.hidden && button.id === 'new-friend') find('#friend-name').focus();
    });
});

if (find('#greet-button')) {
    find('#greet-button').addEventListener('click', () => find('#greeting').showModal());
    find('#close-greeting').addEventListener('click', () => find('#greeting').close());
}

// Учебная форма: проверяет ввод, но не отправляет личные данные на сервер.
const feedback = find('#feedback-form');
if (feedback) {
    function validate(field) {
        const value = field.value.trim();
        let message = '';
        if (field.type === 'checkbox' && !field.checked) message = 'Подтвердите согласие.';
        else if (!value) message = 'Заполните это поле.';
        else if (field.minLength > 0 && value.length < field.minLength) message = 'Минимум символов: ' + field.minLength + '.';
        else if (field.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))
            message = 'Введите почту в формате имя@домен.ru.';
        document.getElementById(field.id + '-error').textContent = message;
        field.setAttribute('aria-invalid', String(Boolean(message)));
        return !message;
    }
    const fields = [...feedback.querySelectorAll('[required]')];
    fields.forEach((field) => field.addEventListener('input', () => {
        validate(field);
        find('#feedback-result').textContent = '';
    }));
    feedback.addEventListener('submit', (event) => {
        event.preventDefault();
        const errors = fields.filter((field) => !validate(field));
        if (errors.length) {
            errors[0].focus();
            find('#feedback-result').textContent = 'Проверьте выделенные поля.';
        } else {
            find('#feedback-result').textContent = 'Все поля заполнены верно. Учебная форма ничего не отправляет.';
        }
    });
}

const friendForm = find('#friend-form');
if (friendForm) {
    friendForm.addEventListener('submit', (event) => {
        event.preventDefault();
        const input = find('#friend-name');
        if (!input.value.trim()) { find('#friend-status').textContent = 'Введите имя.'; return; }
        const li = document.createElement('li');
        li.textContent = input.value.trim(); // имя выводится как текст, а не HTML
        find('#extra-friends').append(li);
        find('#friend-status').textContent = 'Друг добавлен: ' + li.textContent;
        input.value = '';
        input.focus();
    });
}

const photo = find('#gallery-picture');
if (photo) {
    const thumbnails = [...all('.thumbnail')];
    let position = 0;
    function showPhoto(index) {
        position = (index + thumbnails.length) % thumbnails.length;
        const chosen = thumbnails[position];
        photo.src = chosen.dataset.file;
        photo.alt = chosen.dataset.caption;
        find('#gallery-caption').textContent = chosen.dataset.caption;
        thumbnails.forEach((button, i) => button.setAttribute('aria-pressed', String(i === position)));
    }
    thumbnails.forEach((button, index) => button.addEventListener('click', () => showPhoto(index)));
    find('#previous-photo').addEventListener('click', () => showPhoto(position - 1));
    find('#next-photo').addEventListener('click', () => showPhoto(position + 1));
    showPhoto(0);
}

// План занятий хранится только в этом браузере.
const taskForm = find('#task-form');
if (taskForm) {
    let tasks = [];
    try {
        const saved = JSON.parse(recall('tasks') || '[]');
        if (Array.isArray(saved)) tasks = saved.filter(t => t && typeof t.title === 'string' && typeof t.done === 'boolean');
    } catch { /* пустой список при повреждении записи */ }
    function drawTasks() {
        const list = find('#task-list');
        list.replaceChildren();
        tasks.forEach((task, i) => {
            const row = document.createElement('li');
            const checkbox = document.createElement('input');
            checkbox.type = 'checkbox';
            checkbox.checked = task.done;
            const label = document.createElement('label');
            label.append(checkbox, ' ' + task.title);
            if (task.done) label.classList.add('finished');
            checkbox.addEventListener('change', () => {
                task.done = checkbox.checked;
                label.classList.toggle('finished', task.done);
                remember('tasks', JSON.stringify(tasks));
            });
            const remove = document.createElement('button');
            remove.type = 'button';
            remove.textContent = 'Удалить';
            remove.setAttribute('aria-label', 'Удалить задачу: ' + task.title);
            remove.addEventListener('click', () => {
                tasks.splice(i, 1);
                remember('tasks', JSON.stringify(tasks));
                drawTasks();
                find('#task-name').focus();
            });
            row.append(label, remove);
            list.append(row);
        });
    }
    taskForm.addEventListener('submit', (event) => {
        event.preventDefault();
        const name = find('#task-name');
        if (!name.value.trim()) { name.focus(); return; }
        tasks.push({title: name.value.trim(), done: false});
        remember('tasks', JSON.stringify(tasks));
        name.value = '';
        drawTasks();
        name.focus();
    });
    drawTasks();
}

const search = find('#student-search');
if (search) search.addEventListener('input', () => {
    const term = search.value.toLowerCase().trim();
    let count = 0;
    all('#study-table tbody tr').forEach((row) => {
        row.hidden = !row.cells[0].textContent.toLowerCase().includes(term);
        if (!row.hidden) count++;
    });
    find('#student-count').textContent = 'Найдено: ' + count;
});

all('.map-point').forEach(button => button.addEventListener('click', () => {
    all('.map-point').forEach(b => b.setAttribute('aria-pressed', String(b === button)));
    find('#map-info').textContent = button.dataset.info;
}));

// Представления одной системы: общий контекст, контейнеры, компоненты.
const diagram = find('#sps-diagram');
if (diagram) {
    const views = {
        context: ['Студент', 'Образовательная среда', 'Преподаватель'],
        containers: ['Браузер', 'Сервер API', 'База данных'],
        components: ['Приём работы', 'Проверка прав', 'Сохранение результата']
    };
    const links = {
        context: 'Студент сдаёт работу в систему. Преподаватель открывает её для проверки.',
        containers: 'Браузер отправляет запрос серверу API. Сервер читает и записывает данные в базе.',
        components: 'Модуль приёма передаёт запрос на проверку прав. Разрешённый результат сохраняется.'
    };
    function changeView(mode) {
        if (!Object.hasOwn(views, mode)) mode = 'context';
        diagram.replaceChildren();
        views[mode].forEach((name) => {
            const node = document.createElement('li');
            node.textContent = name;
            diagram.append(node);
        });
        find('#diagram-links').textContent = links[mode];
        all('[data-mode]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
        remember('sps-view', mode);
    }
    all('[data-mode]').forEach(b => b.addEventListener('click', () => changeView(b.dataset.mode)));
    changeView(recall('sps-view'));
    find('#component-filter').addEventListener('change', (event) => {
        filterRegistry();
    });
}

if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('just-visible');
                observer.unobserve(entry.target);
            }
        });
    });
    all('main > section').forEach(section => observer.observe(section));
}

// Координаты отсчитываются в процентах от левого верхнего угла схемы.
const campus = find('#campus-map');
if (campus) {
    const marker = find('#campus-marker');
    function moveMark(x, y) {
        x = Math.max(0, Math.min(100, Math.round(x)));
        y = Math.max(0, Math.min(100, Math.round(y)));
        marker.style.left = x + '%';
        marker.style.top = y + '%';
        marker.hidden = false;
        find('#map-coordinates').textContent = 'Координаты метки: X = ' + x + '%, Y = ' + y + '%.';
    }
    campus.addEventListener('click', event => {
        const bounds = campus.getBoundingClientRect();
        moveMark(100 * (event.clientX - bounds.left) / bounds.width,
                 100 * (event.clientY - bounds.top) / bounds.height);
    });
    campus.addEventListener('keydown', event => {
        let x = parseFloat(marker.style.left) || 0;
        let y = parseFloat(marker.style.top) || 0;
        if (event.key === 'ArrowLeft') x -= 5;
        else if (event.key === 'ArrowRight') x += 5;
        else if (event.key === 'ArrowUp') y -= 5;
        else if (event.key === 'ArrowDown') y += 5;
        else return;
        event.preventDefault();
        moveMark(x, y);
    });
}

// Объединяем выбор типа с поиском по настоящему реестру из предыдущей работы.
function filterRegistry() {
    const type = find('#component-filter').value;
    const term = find('#component-search').value.toLowerCase().trim();
    let count = 0;
    all('#registry tbody tr').forEach(row => {
        row.hidden = (type !== 'all' && row.dataset.type !== type) || !row.textContent.toLowerCase().includes(term);
        if (!row.hidden) count++;
    });
    find('.table-filter output').textContent = 'Компонентов найдено: ' + count;
}
if (find('#component-search')) {
    find('#component-search').addEventListener('input', filterRegistry);
    find('.table-filter').addEventListener('submit', event => { event.preventDefault(); filterRegistry(); });
}
all('form[action="#"]').forEach(form => {
    if (form.id === 'feedback-form' || form.classList.contains('table-filter')) return;
    form.addEventListener('submit', event => {
        event.preventDefault();
        form.querySelector('output').textContent = 'Данные проверены в браузере. Отправки на сервер нет.';
    });
});
