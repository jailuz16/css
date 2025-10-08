/* ===================== CONFIGURACIÓN ===================== */
const BASE_URL = 'https://todoapitest.juansegaliz.com/Todos';
let currentFilter = 'all';
let todos = [];

/* ===================== ELEMENTOS DEL DOM ===================== */
const el = id => document.getElementById(id);
const elements = {
    // Form elements
    todoForm: el('todo-form'),
    formTitle: el('form-title'),
    editId: el('edit-id'),
    title: el('title'),
    desc: el('desc'),
    toggleCompleted: el('toggle-completed'),
    saveBtn: el('save-btn'),
    resetBtn: el('reset-btn'),
    formMsg: el('form-msg'),
    apiUrl: el('api-url'),
    
    // List elements
    todosContainer: el('todos-container'),
    total: el('total'),
    refresh: el('refresh'),
    listMsg: el('list-msg'),
    filterBtns: document.querySelectorAll('.filter-btn'),
    
    // Modal elements
    modal: el('detail-modal'),
    modalBody: el('modal-body'),
    closeModal: document.querySelector('.close')
};

// Configurar URL de la API
elements.apiUrl.textContent = BASE_URL;

/* ===================== ESTADO DE LA APLICACIÓN ===================== */
let currentCompleted = false;

/* ===================== FUNCIONES DE LA API ===================== */

/**
 * Obtener todas las tareas
 */
async function fetchTodos() {
    showLoading();
    elements.listMsg.textContent = '';
    
    try {
        const response = await fetch(BASE_URL);
        
        if (!response.ok) {
            throw new Error(`Error ${response.status}: ${response.statusText}`);
        }
        
        const data = await response.json();
        console.log('Tareas obtenidas:', data);
        
        // La API devuelve los datos en data.data
        todos = data.data || [];
        
        if (!Array.isArray(todos)) {
            throw new Error('Formato de respuesta inválido');
        }
        
        renderTodos();
        updateCounter();
        
    } catch (error) {
        console.error('Error fetching todos:', error);
        showError('Error al cargar las tareas: ' + error.message);
    }
}

/**
 * Obtener una tarea individual por ID
 */
async function fetchTodoById(id) {
    try {
        const response = await fetch(`${BASE_URL}/${id}`);
        
        if (!response.ok) {
            throw new Error(`Error ${response.status}: ${response.statusText}`);
        }
        
        const data = await response.json();
        console.log('Tarea individual:', data);
        return data;
        
    } catch (error) {
        console.error('Error fetching todo by id:', error);
        throw error;
    }
}

/**
 * Crear nueva tarea
 */
async function createTodo(payload) {
    elements.formMsg.textContent = 'Creando tarea...';
    elements.formMsg.className = 'muted';
    
    try {
        const response = await fetch(BASE_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(payload)
        });
        
        if (!response.ok) {
            const errorData = await response.json().catch(() => null);
            throw new Error(errorData?.message || `Error ${response.status}`);
        }
        
        const data = await response.json();
        console.log('Tarea creada:', data);
        
        elements.formMsg.textContent = '✅ Tarea creada correctamente';
        elements.formMsg.className = 'success';
        
        await fetchTodos();
        resetForm();
        
    } catch (error) {
        console.error('Error creating todo:', error);
        elements.formMsg.textContent = '❌ Error al crear: ' + error.message;
        elements.formMsg.className = 'error';
    }
}

/**
 * Actualizar tarea existente
 */
async function updateTodo(id, payload) {
    elements.formMsg.textContent = 'Actualizando tarea...';
    elements.formMsg.className = 'muted';
    
    try {
        const response = await fetch(`${BASE_URL}/${id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(payload)
        });
        
        if (!response.ok) {
            const errorData = await response.json().catch(() => null);
            throw new Error(errorData?.message || `Error ${response.status}`);
        }
        
        const data = await response.json();
        console.log('Tarea actualizada:', data);
        
        elements.formMsg.textContent = '✅ Tarea actualizada correctamente';
        elements.formMsg.className = 'success';
        
        await fetchTodos();
        resetForm();
        
    } catch (error) {
        console.error('Error updating todo:', error);
        elements.formMsg.textContent = '❌ Error al actualizar: ' + error.message;
        elements.formMsg.className = 'error';
    }
}

/**
 * Eliminar tarea
 */
async function deleteTodo(id) {
    if (!confirm('¿Estás seguro de que quieres eliminar esta tarea?')) {
        return;
    }
    
    elements.listMsg.textContent = 'Eliminando tarea...';
    elements.listMsg.className = 'muted';
    
    try {
        const response = await fetch(`${BASE_URL}/${id}`, {
            method: 'DELETE'
        });
        
        if (response.status === 204) {
            // Eliminación exitosa sin contenido
            console.log(`Tarea ${id} eliminada (204 No Content)`);
            elements.listMsg.textContent = '✅ Tarea eliminada correctamente';
            elements.listMsg.className = 'success';
            
            await fetchTodos();
            return;
        }
        
        if (!response.ok) {
            const errorData = await response.json().catch(() => null);
            throw new Error(errorData?.message || `Error ${response.status}`);
        }
        
        const data = await response.json();
        console.log('Tarea eliminada:', data);
        
        elements.listMsg.textContent = '✅ Tarea eliminada correctamente';
        elements.listMsg.className = 'success';
        
        await fetchTodos();
        
    } catch (error) {
        console.error('Error deleting todo:', error);
        elements.listMsg.textContent = '❌ Error al eliminar: ' + error.message;
        elements.listMsg.className = 'error';
    }
}

/* ===================== RENDERIZADO ===================== */

/**
 * Mostrar estado de carga
 */
function showLoading() {
    elements.todosContainer.innerHTML = `
        <div class="loading-state">
            <div class="spinner"></div>
            <p>Cargando tareas...</p>
        </div>
    `;
}

/**
 * Mostrar error
 */
function showError(message) {
    elements.todosContainer.innerHTML = `
        <div class="error text-center">
            <p>❌ ${message}</p>
            <button class="ghost mt-4" onclick="fetchTodos()">
                Reintentar
            </button>
        </div>
    `;
}

/**
 * Renderizar lista de tareas
 */
function renderTodos() {
    const filteredTodos = filterTodos();
    
    if (filteredTodos.length === 0) {
        showEmptyState();
        return;
    }
    
    elements.todosContainer.innerHTML = '';
    
    filteredTodos.forEach(todo => {
        const todoElement = createTodoElement(todo);
        elements.todosContainer.appendChild(todoElement);
    });
}

/**
 * Filtrar tareas según el filtro activo
 */
function filterTodos() {
    switch (currentFilter) {
        case 'completed':
            return todos.filter(todo => todo.isCompleted);
        case 'pending':
            return todos.filter(todo => !todo.isCompleted);
        case 'all':
        default:
            return todos;
    }
}

/**
 * Mostrar estado vacío
 */
function showEmptyState() {
    let message = '';
    let icon = '📝';
    
    switch (currentFilter) {
        case 'completed':
            message = 'No hay tareas completadas';
            icon = '✅';
            break;
        case 'pending':
            message = 'No hay tareas pendientes';
            icon = '⏳';
            break;
        default:
            message = 'No hay tareas creadas';
            icon = '📝';
    }
    
    elements.todosContainer.innerHTML = `
        <div class="empty-state">
            <div class="icon">${icon}</div>
            <h3>${message}</h3>
            <p class="muted">${currentFilter === 'all' ? 'Crea tu primera tarea usando el formulario' : 'Intenta cambiar el filtro'}</p>
        </div>
    `;
}

/**
 * Crear elemento de tarea
 */
function createTodoElement(todo) {
    const div = document.createElement('div');
    div.className = `todo ${todo.isCompleted ? 'completed' : ''}`;
    
    const statusBadge = todo.isCompleted ? 
        '<span class="badge completed">✅ Completada</span>' : 
        '<span class="badge pending">⏳ Pendiente</span>';
    
    div.innerHTML = `
        <div class="meta">
            <p class="title" onclick="showTodoDetail(${todo.id})">${escapeHtml(todo.title || 'Sin título')}</p>
            ${todo.description ? `<p class="desc">${escapeHtml(todo.description)}</p>` : ''}
            <div class="meta-footer">
                ${statusBadge}
                <span class="todo-id muted">ID: ${todo.id}</span>
                <span class="muted">${formatDate(todo.createdAt)}</span>
            </div>
        </div>
        <div class="controls">
            <button class="small detail" onclick="showTodoDetail(${todo.id})">
                👁️ Ver
            </button>
            <button class="small edit" onclick="editTodo(${JSON.stringify(todo).replace(/"/g, '&quot;')})">
                ✏️ Editar
            </button>
            <button class="small delete" onclick="deleteTodo(${todo.id})">
                🗑️ Eliminar
            </button>
        </div>
    `;
    
    return div;
}

/**
 * Actualizar contador
 */
function updateCounter() {
    const total = todos.length;
    const completed = todos.filter(todo => todo.isCompleted).length;
    const pending = total - completed;
    
    elements.total.textContent = `${total} tareas (${completed} completadas, ${pending} pendientes)`;
}

/* ===================== FORMULARIO ===================== */

/**
 * Editar tarea
 */
function editTodo(todo) {
    elements.formTitle.textContent = 'Editar Tarea';
    elements.editId.value = todo.id;
    elements.title.value = todo.title || '';
    elements.desc.value = todo.description || '';
    currentCompleted = Boolean(todo.isCompleted);
    
    updateToggleButton();
    elements.formMsg.textContent = '';
    
    // Scroll suave al formulario
    elements.todoForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/**
 * Resetear formulario
 */
function resetForm() {
    elements.formTitle.textContent = 'Crear Nueva Tarea';
    elements.editId.value = '';
    elements.title.value = '';
    elements.desc.value = '';
    currentCompleted = false;
    
    updateToggleButton();
    
    // Limpiar mensaje después de 3 segundos
    setTimeout(() => {
        elements.formMsg.textContent = '';
        elements.formMsg.className = 'muted';
    }, 3000);
}

/**
 * Actualizar botón de toggle
 */
function updateToggleButton() {
    const toggleIcon = elements.toggleCompleted.querySelector('.toggle-icon');
    const toggleText = elements.toggleCompleted.querySelector('.toggle-text');
    
    if (currentCompleted) {
        toggleIcon.textContent = '✅';
        toggleText.textContent = 'Completada';
        elements.toggleCompleted.style.background = 'rgba(16, 185, 129, 0.1)';
        elements.toggleCompleted.style.borderColor = '#10b981';
    } else {
        toggleIcon.textContent = '⏳';
        toggleText.textContent = 'Pendiente';
        elements.toggleCompleted.style.background = '';
        elements.toggleCompleted.style.borderColor = '';
    }
}

/* ===================== MODAL ===================== */

/**
 * Mostrar detalle de tarea
 */
async function showTodoDetail(id) {
    try {
        const todo = await fetchTodoById(id);
        
        elements.modalBody.innerHTML = `
            <div class="todo-detail">
                <h4>${escapeHtml(todo.title || 'Sin título')}</h4>
                ${todo.description ? `<p><strong>Descripción:</strong><br>${escapeHtml(todo.description)}</p>` : ''}
                <p><strong>Estado:</strong> ${todo.isCompleted ? '✅ Completada' : '⏳ Pendiente'}</p>
                <p><strong>ID:</strong> ${todo.id}</p>
                ${todo.createdAt ? `<p><strong>Creada:</strong> ${formatDate(todo.createdAt)}</p>` : ''}
                ${todo.updatedAt ? `<p><strong>Actualizada:</strong> ${formatDate(todo.updatedAt)}</p>` : ''}
            </div>
        `;
        
        elements.modal.style.display = 'block';
        
    } catch (error) {
        console.error('Error showing todo detail:', error);
        elements.modalBody.innerHTML = `
            <div class="error">
                <p>Error al cargar los detalles: ${error.message}</p>
            </div>
        `;
        elements.modal.style.display = 'block';
    }
}

/* ===================== EVENT LISTENERS ===================== */

/**
 * Configurar event listeners
 */
function setupEventListeners() {
    // Toggle estado
    elements.toggleCompleted.addEventListener('click', () => {
        currentCompleted = !currentCompleted;
        updateToggleButton();
    });
    
    // Reset form
    elements.resetBtn.addEventListener('click', resetForm);
    
    // Refresh list
    elements.refresh.addEventListener('click', fetchTodos);
    
    // Save todo
    elements.saveBtn.addEventListener('click', handleSaveTodo);
    
    // Filters
    elements.filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            // Remove active class from all buttons
            elements.filterBtns.forEach(b => b.classList.remove('active'));
            // Add active class to clicked button
            btn.classList.add('active');
            // Update current filter
            currentFilter = btn.dataset.filter;
            // Re-render todos
            renderTodos();
        });
    });
    
    // Modal
    elements.closeModal.addEventListener('click', () => {
        elements.modal.style.display = 'none';
    });
    
    // Close modal when clicking outside
    window.addEventListener('click', (event) => {
        if (event.target === elements.modal) {
            elements.modal.style.display = 'none';
        }
    });
    
    // Prevent form submission
    elements.todoForm.addEventListener('submit', (e) => {
        e.preventDefault();
        handleSaveTodo();
    });
}

/**
 * Manejar guardado de tarea
 */
async function handleSaveTodo() {
    const id = elements.editId.value.trim();
    const title = elements.title.value.trim();
    const description = elements.desc.value.trim();
    
    if (!title) {
        elements.formMsg.textContent = '❌ El título es obligatorio';
        elements.formMsg.className = 'error';
        elements.title.focus();
        return;
    }
    
    const payload = {
        title: title,
        description: description,
        isCompleted: currentCompleted
    };
    
    try {
        if (id) {
            await updateTodo(id, payload);
        } else {
            await createTodo(payload);
        }
    } catch (error) {
        console.error('Error in handleSaveTodo:', error);
        elements.formMsg.textContent = '❌ Error: ' + error.message;
        elements.formMsg.className = 'error';
    }
}

/* ===================== UTILIDADES ===================== */

/**
 * Escapar HTML
 */
function escapeHtml(str) {
    if (!str) return '';
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

/**
 * Formatear fecha
 */
function formatDate(dateString) {
    if (!dateString) return 'N/A';
    
    try {
        const date = new Date(dateString);
        return date.toLocaleDateString('es-ES', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    } catch (error) {
        return dateString;
    }
}

/* ===================== INICIALIZACIÓN ===================== */

/**
 * Inicializar aplicación
 */
function initApp() {
    console.log('🚀 Inicializando Todo App...');
    
    setupEventListeners();
    updateToggleButton();
    fetchTodos();
    
    // Mostrar información de la API
    console.log('API Base URL:', BASE_URL);
}

// Inicializar cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', initApp);