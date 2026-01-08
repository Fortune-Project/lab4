document.addEventListener('DOMContentLoaded', function() {
    // Основные объекты приложения
    class TaskManager {
        constructor() {
            // Используем Map для хранения задач по датам
            this.tasks = new Map();
            
            // Загружаем задачи из localStorage при инициализации
            this.loadFromLocalStorage();
        }
        
        // Добавление задачи для определенной даты
        addTask(date, taskText) {
            if (!taskText.trim()) return false;
            
            const dateString = this.formatDateKey(date);
            
            // Если для этой даты еще нет задач, создаем массив
            if (!this.tasks.has(dateString)) {
                this.tasks.set(dateString, []);
            }
            
            // Добавляем задачу
            const tasksForDate = this.tasks.get(dateString);
            tasksForDate.push({
                id: Date.now() + Math.random(), // Уникальный идентификатор
                text: taskText.trim(),
                date: date
            });
            
            // Сохраняем в localStorage
            this.saveToLocalStorage();
            
            return true;
        }
        
        // Получение задач для определенной даты
        getTasks(date) {
            const dateString = this.formatDateKey(date);
            return this.tasks.get(dateString) || [];
        }
        
        // Удаление задачи по ID
        removeTask(date, taskId) {
            const dateString = this.formatDateKey(date);
            const tasksForDate = this.tasks.get(dateString);
            
            if (tasksForDate) {
                const updatedTasks = tasksForDate.filter(task => task.id !== taskId);
                
                if (updatedTasks.length === 0) {
                    // Если задач не осталось, удаляем запись для этой даты
                    this.tasks.delete(dateString);
                } else {
                    this.tasks.set(dateString, updatedTasks);
                }
                
                // Сохраняем в localStorage
                this.saveToLocalStorage();
                return true;
            }
            
            return false;
        }
        
        // Удаление всех задач для определенной даты
        removeAllTasks(date) {
            const dateString = this.formatDateKey(date);
            this.tasks.delete(dateString);
            this.saveToLocalStorage();
        }
        
        // Удаление всех задач
        removeAllTasksAllDates() {
            this.tasks.clear();
            this.saveToLocalStorage();
        }
        
        // Проверка, есть ли задачи для определенной даты
        hasTasks(date) {
            const dateString = this.formatDateKey(date);
            return this.tasks.has(dateString) && this.tasks.get(dateString).length > 0;
        }
        
        // Форматирование даты в строку для использования как ключ
        formatDateKey(date) {
            return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
        }
        
        // Сохранение в localStorage
        saveToLocalStorage() {
            const tasksObj = {};
            
            // Преобразуем Map в обычный объект для localStorage
            this.tasks.forEach((value, key) => {
                tasksObj[key] = value;
            });
            
            localStorage.setItem('organizerTasks', JSON.stringify(tasksObj));
        }
        
        // Загрузка из localStorage
        loadFromLocalStorage() {
            const savedTasks = localStorage.getItem('organizerTasks');
            
            if (savedTasks) {
                const tasksObj = JSON.parse(savedTasks);
                
                // Восстанавливаем Map из объекта
                Object.keys(tasksObj).forEach(key => {
                    // Восстанавливаем объекты Date
                    const tasksWithDates = tasksObj[key].map(task => ({
                        ...task,
                        date: new Date(task.date)
                    }));
                    
                    this.tasks.set(key, tasksWithDates);
                });
            }
        }
    }
    
    class Calendar {
        constructor(taskManager) {
            this.taskManager = taskManager;
            this.currentDate = new Date();
            this.selectedDate = null;
            
            // Элементы DOM
            this.currentMonthYearEl = document.getElementById('current-month-year');
            this.calendarGridEl = document.getElementById('calendar-grid');
            this.selectedDateEl = document.getElementById('selected-date');
            this.tasksContainerEl = document.getElementById('tasks-container');
            this.taskInputEl = document.getElementById('task-input');
            this.addTaskBtnEl = document.getElementById('add-task-btn');
            
            // Инициализация
            this.init();
        }
        
        init() {
            // Отображаем календарь текущего месяца
            this.renderCalendar();
            
            // Инициализируем обработчики событий
            this.initEventListeners();
            
            // Устанавливаем сегодняшнюю дату как выбранную
            this.selectDate(new Date());
        }
        
        renderCalendar() {
            // Очищаем календарь
            this.calendarGridEl.innerHTML = '';
            
            // Устанавливаем заголовок с текущим месяцем и годом
            const monthNames = [
                'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
                'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'
            ];
            
            const currentMonth = this.currentDate.getMonth();
            const currentYear = this.currentDate.getFullYear();
            
            this.currentMonthYearEl.textContent = `${monthNames[currentMonth]} ${currentYear}`;
            
            // Получаем первый день месяца и день недели, с которого начинается месяц
            const firstDayOfMonth = new Date(currentYear, currentMonth, 1);
            const firstDayWeekday = firstDayOfMonth.getDay();
            
            // Корректируем день недели для российского формата (понедельник - первый день)
            const adjustedFirstDayWeekday = firstDayWeekday === 0 ? 6 : firstDayWeekday - 1;
            
            // Получаем последний день месяца
            const lastDayOfMonth = new Date(currentYear, currentMonth + 1, 0);
            const daysInMonth = lastDayOfMonth.getDate();
            
            // Получаем последний день предыдущего месяца
            const lastDayPrevMonth = new Date(currentYear, currentMonth, 0);
            const daysInPrevMonth = lastDayPrevMonth.getDate();
            
            // Генерируем дни предыдущего месяца
            for (let i = 0; i < adjustedFirstDayWeekday; i++) {
                const day = daysInPrevMonth - adjustedFirstDayWeekday + i + 1;
                const date = new Date(currentYear, currentMonth - 1, day);
                this.createDayElement(date, true);
            }
            
            // Генерируем дни текущего месяца
            for (let i = 1; i <= daysInMonth; i++) {
                const date = new Date(currentYear, currentMonth, i);
                this.createDayElement(date, false);
            }
            
            // Генерируем дни следующего месяца, чтобы заполнить сетку
            const totalCells = 42; // 6 недель по 7 дней
            const daysAlreadyRendered = adjustedFirstDayWeekday + daysInMonth;
            const daysNextMonth = totalCells - daysAlreadyRendered;
            
            for (let i = 1; i <= daysNextMonth; i++) {
                const date = new Date(currentYear, currentMonth + 1, i);
                this.createDayElement(date, true);
            }
        }
        
        createDayElement(date, isOtherMonth) {
            const dayEl = document.createElement('div');
            dayEl.className = 'day';
            
            // Добавляем класс для дней других месяцев
            if (isOtherMonth) {
                dayEl.classList.add('day-other-month');
            }
            
            // Проверяем, является ли день сегодняшним
            const today = new Date();
            if (date.getDate() === today.getDate() &&
                date.getMonth() === today.getMonth() &&
                date.getFullYear() === today.getFullYear()) {
                dayEl.classList.add('day-today');
            }
            
            // Проверяем, есть ли задачи на этот день
            if (this.taskManager.hasTasks(date)) {
                dayEl.classList.add('day-has-tasks');
                
                // Добавляем индикатор задач
                const taskIndicator = document.createElement('div');
                taskIndicator.className = 'task-indicator';
                dayEl.appendChild(taskIndicator);
            }
            
            // Номер дня
            const dayNumberEl = document.createElement('div');
            dayNumberEl.className = 'day-number';
            dayNumberEl.textContent = date.getDate();
            dayEl.appendChild(dayNumberEl);
            
            // Обработчик клика по дню
            dayEl.addEventListener('click', () => {
                this.selectDate(date);
            });
            
            this.calendarGridEl.appendChild(dayEl);
        }
        
        selectDate(date) {
            this.selectedDate = date;
            
            // Обновляем отображение выбранной даты
            const dateOptions = { 
                weekday: 'long', 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric' 
            };
            this.selectedDateEl.textContent = date.toLocaleDateString('ru-RU', dateOptions);
            
            // Отображаем задачи для выбранной даты
            this.renderTasksForSelectedDate();
            
            // Активируем поле ввода задачи
            this.taskInputEl.disabled = false;
            this.addTaskBtnEl.disabled = false;
            this.taskInputEl.focus();
        }
        
        renderTasksForSelectedDate() {
            // Очищаем контейнер задач
            this.tasksContainerEl.innerHTML = '';
            
            // Получаем задачи для выбранной даты
            const tasks = this.taskManager.getTasks(this.selectedDate);
            
            if (tasks.length === 0) {
                // Если задач нет, отображаем сообщение
                const noTasksEl = document.createElement('p');
                noTasksEl.className = 'no-tasks';
                noTasksEl.textContent = 'Нет задач';
                this.tasksContainerEl.appendChild(noTasksEl);
            } else {
                // Отображаем задачи
                tasks.forEach(task => {
                    this.createTaskElement(task);
                });
            }
        }
        
        createTaskElement(task) {
            const taskEl = document.createElement('div');
            taskEl.className = 'task-item';
            
            const taskTextEl = document.createElement('div');
            taskTextEl.className = 'task-text';
            taskTextEl.textContent = task.text;
            
            const deleteBtnEl = document.createElement('button');
            deleteBtnEl.className = 'delete-task-btn';
            deleteBtnEl.textContent = '×';
            deleteBtnEl.title = 'Удалить задачу';
            
            // Обработчик удаления задачи
            deleteBtnEl.addEventListener('click', (e) => {
                e.stopPropagation();
                this.taskManager.removeTask(this.selectedDate, task.id);
                this.renderTasksForSelectedDate();
                this.renderCalendar(); // Обновляем календарь, чтобы убрать индикатор задач, если их не осталось
            });
            
            taskEl.appendChild(taskTextEl);
            taskEl.appendChild(deleteBtnEl);
            this.tasksContainerEl.appendChild(taskEl);
        }
        
        addTask() {
            const taskText = this.taskInputEl.value.trim();
            
            if (taskText && this.selectedDate) {
                const success = this.taskManager.addTask(this.selectedDate, taskText);
                
                if (success) {
                    // Очищаем поле ввода
                    this.taskInputEl.value = '';
                    
                    // Обновляем отображение задач
                    this.renderTasksForSelectedDate();
                    
                    // Обновляем календарь, чтобы отобразить индикатор задач
                    this.renderCalendar();
                }
            }
        }
        
        initEventListeners() {
            // Кнопки навигации по месяцам
            document.getElementById('prev-month').addEventListener('click', () => {
                this.currentDate.setMonth(this.currentDate.getMonth() - 1);
                this.renderCalendar();
            });
            
            document.getElementById('next-month').addEventListener('click', () => {
                this.currentDate.setMonth(this.currentDate.getMonth() + 1);
                this.renderCalendar();
            });
            
            // Кнопка "Сегодня"
            document.getElementById('today-btn').addEventListener('click', () => {
                this.currentDate = new Date();
                this.renderCalendar();
                this.selectDate(new Date());
            });
            
            // Кнопка "Очистить все"
            document.getElementById('clear-all-btn').addEventListener('click', () => {
                if (confirm('Вы уверены, что хотите удалить все задачи?')) {
                    this.taskManager.removeAllTasksAllDates();
                    this.renderTasksForSelectedDate();
                    this.renderCalendar();
                }
            });
            
            // Добавление задачи
            this.addTaskBtnEl.addEventListener('click', () => {
                this.addTask();
            });
            
            // Добавление задачи по нажатию Enter
            this.taskInputEl.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    this.addTask();
                }
            });
        }
    }
    
    // Расширение стандартных объектов JavaScript
    // Добавляем метод форматирования даты в объект Date
    Date.prototype.toRussianString = function() {
        const options = { 
            weekday: 'long', 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
        };
        return this.toLocaleDateString('ru-RU', options);
    };
    
    // Добавляем метод проверки на "сегодня" в объект Date
    Date.prototype.isToday = function() {
        const today = new Date();
        return this.getDate() === today.getDate() &&
               this.getMonth() === today.getMonth() &&
               this.getFullYear() === today.getFullYear();
    };
    
    // Добавляем метод для получения первого дня месяца
    Date.prototype.getFirstDayOfMonth = function() {
        return new Date(this.getFullYear(), this.getMonth(), 1);
    };
    
    // Добавляем метод для получения последнего дня месяца
    Date.prototype.getLastDayOfMonth = function() {
        return new Date(this.getFullYear(), this.getMonth() + 1, 0);
    };
    
    // Инициализация приложения
    const taskManager = new TaskManager();
    const calendar = new Calendar(taskManager);
});