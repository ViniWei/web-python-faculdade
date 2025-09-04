// Variáveis globais
let currentUser = null;
let users = [];
let tasks = [];
let currentTaskId = null;

// Elementos do DOM
const boardContainer = document.getElementById('board-container');
const authModal = document.getElementById('auth-modal');
const taskModal = document.getElementById('task-modal');
const currentUserElement = document.getElementById('current-user');

// Inicialização
document.addEventListener('DOMContentLoaded', () => {
    // Configurar event listeners
    document.getElementById('login-btn').addEventListener('click', () => openAuthModal('login'));
    document.getElementById('register-btn').addEventListener('click', () => openAuthModal('register'));
    document.getElementById('cancel-auth-btn').addEventListener('click', closeAuthModal);
    document.getElementById('submit-auth-btn').addEventListener('click', handleAuth);
    document.getElementById('cancel-task-btn').addEventListener('click', closeTaskModal);
    document.getElementById('save-task-btn').addEventListener('click', saveTask);
    document.getElementById('delete-task-btn').addEventListener('click', deleteTask);

    // Carregar dados iniciais
    loadUsers();
});

// Funções de Autenticação
function openAuthModal(mode) {
    const modalTitle = document.getElementById('auth-modal-title');
    const submitBtn = document.getElementById('submit-auth-btn');
    
    if (mode === 'login') {
        modalTitle.textContent = 'Login';
        submitBtn.textContent = 'Entrar';
    } else {
        modalTitle.textContent = 'Registrar';
        submitBtn.textContent = 'Registrar';
    }
    
    submitBtn.dataset.mode = mode;
    authModal.style.display = 'flex';
}

function closeAuthModal() {
    authModal.style.display = 'none';
    document.getElementById('email').value = '';
    document.getElementById('password').value = '';
}

async function handleAuth() {
    const mode = this.dataset.mode;
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;

    if (!email || !password) {
        alert('Por favor, preencha todos os campos');
        return;
    }

    try {
        if (mode === 'login') {
            // Para login, precisamos verificar se o usuário existe
            const response = await fetch('http://localhost:5000/users');
            const users = await response.json();
            const user = users.find(u => u.email === email && u.password === password);
            
            if (user) {
                currentUser = user;
                currentUserElement.textContent = user.email;
                closeAuthModal();
                loadTasks();
            } else {
                alert('Email ou senha incorretos');
            }
        } else {
            // Para registro, criar um novo usuário
            const response = await fetch('http://localhost:5000/users', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ email, password })
            });
            
            if (response.ok) {
                const data = await response.json();
                currentUser = data.user;
                currentUserElement.textContent = data.user.email;
                closeAuthModal();
                loadUsers(); // Recarregar lista de usuários
                alert('Usuário criado com sucesso!');
            } else {
                const error = await response.json();
                alert(error.error || 'Erro ao criar usuário');
            }
        }
    } catch (error) {
        console.error('Erro na autenticação:', error);
        alert('Erro de conexão com o servidor');
    }
}

// Funções para Gerenciar Tarefas
function openTaskModal(taskId = null) {
    const modalTitle = document.getElementById('task-modal-title');
    const deleteBtn = document.getElementById('delete-task-btn');
    
    if (taskId) {
        // Modo edição
        modalTitle.textContent = 'Editar Tarefa';
        deleteBtn.style.display = 'block';
        currentTaskId = taskId;
        
        // Preencher formulário com dados da tarefa
        const task = tasks.find(t => t.id === taskId);
        document.getElementById('task-title').value = task.title;
        document.getElementById('task-description').value = task.description || '';
        document.getElementById('task-status').value = task.status;
        document.getElementById('task-user').value = task.user_id;
    } else {
        // Modo criação
        modalTitle.textContent = 'Nova Tarefa';
        deleteBtn.style.display = 'none';
        currentTaskId = null;
        
        // Limpar formulário
        document.getElementById('task-title').value = '';
        document.getElementById('task-description').value = '';
        document.getElementById('task-status').value = 'pending';
        document.getElementById('task-user').value = currentUser ? currentUser.id : '';
    }
    
    taskModal.style.display = 'flex';
}

function closeTaskModal() {
    taskModal.style.display = 'none';
}

async function saveTask() {
    const title = document.getElementById('task-title').value;
    const description = document.getElementById('task-description').value;
    const status = document.getElementById('task-status').value;
    const userId = document.getElementById('task-user').value;

    if (!title) {
        alert('O título é obrigatório');
        return;
    }

    try {
        let url = 'http://localhost:5000/tasks';
        let method = 'POST';
        
        if (currentTaskId) {
            url = `http://localhost:5000/tasks/${currentTaskId}`;
            method = 'PUT';
        }
        
        const response = await fetch(url, {
            method,
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                title,
                description,
                status,
                user_id: parseInt(userId)
            })
        });
        
        if (response.ok) {
            closeTaskModal();
            loadTasks(); // Recarregar a lista de tarefas
        } else {
            const error = await response.json();
            alert(error.error || 'Erro ao salvar tarefa');
        }
    } catch (error) {
        console.error('Erro ao salvar tarefa:', error);
        alert('Erro de conexão com o servidor');
    }
}

async function deleteTask() {
    if (!confirm('Tem certeza que deseja excluir esta tarefa?')) {
        return;
    }
    
    try {
        const response = await fetch(`http://localhost:5000/tasks/${currentTaskId}`, {
            method: 'DELETE'
        });
        
        if (response.ok) {
            closeTaskModal();
            loadTasks(); // Recarregar a lista de tarefas
        } else {
            const error = await response.json();
            alert(error.error || 'Erro ao excluir tarefa');
        }
    } catch (error) {
        console.error('Erro ao excluir tarefa:', error);
        alert('Erro de conexão com o servidor');
    }
}

// Funções para Carregar Dados
async function loadUsers() {
    try {
        const response = await fetch('http://localhost:5000/users');
        if (response.ok) {
            users = await response.json();
            populateUserDropdown();
        }
    } catch (error) {
        console.error('Erro ao carregar usuários:', error);
    }
}

async function loadTasks() {
    try {
        const response = await fetch('http://localhost:5000/tasks');
        if (response.ok) {
            tasks = await response.json();
            renderBoard();
        }
    } catch (error) {
        console.error('Erro ao carregar tarefas:', error);
    }
}

function populateUserDropdown() {
    const userSelect = document.getElementById('task-user');
    userSelect.innerHTML = '';
    
    users.forEach(user => {
        const option = document.createElement('option');
        option.value = user.id;
        option.textContent = user.email;
        userSelect.appendChild(option);
    });
    
    // Selecionar o usuário atual por padrão, se disponível
    if (currentUser) {
        userSelect.value = currentUser.id;
    }
}

// Funções de Renderização
function renderBoard() {
    boardContainer.innerHTML = '';
    
    // Criar colunas para cada status
    const statuses = [
        { id: 'pending', name: 'Pendente' },
        { id: 'doing', name: 'Em Andamento' },
        { id: 'done', name: 'Concluído' }
    ];
    
    statuses.forEach(status => {
        const column = document.createElement('div');
        column.className = `column ${status.id}-column`;
        
        const columnHeader = document.createElement('div');
        columnHeader.className = 'column-header';
        
        const columnTitle = document.createElement('h3');
        columnTitle.textContent = `${status.name} (${tasks.filter(t => t.status === status.id).length})`;
        
        const addTaskBtn = document.createElement('button');
        addTaskBtn.className = 'add-task-btn';
        addTaskBtn.innerHTML = '+ Adicionar tarefa';
        addTaskBtn.addEventListener('click', () => {
            if (!currentUser) {
                alert('Por favor, faça login primeiro');
                return;
            }
            openTaskModal();
        });
        
        columnHeader.appendChild(columnTitle);
        column.appendChild(columnHeader);
        
        const taskList = document.createElement('div');
        taskList.className = 'task-list';
        
        // Adicionar tarefas a esta coluna
        tasks
            .filter(task => task.status === status.id)
            .forEach(task => {
                const taskCard = createTaskCard(task);
                taskList.appendChild(taskCard);
            });
        
        column.appendChild(taskList);
        column.appendChild(addTaskBtn);
        boardContainer.appendChild(column);
    });
}

function createTaskCard(task) {
    const taskCard = document.createElement('div');
    taskCard.className = 'task-card';
    taskCard.setAttribute('draggable', 'true');
    taskCard.dataset.taskId = task.id;
    
    const title = document.createElement('div');
    title.className = 'task-title';
    title.textContent = task.title;
    
    const description = document.createElement('div');
    description.className = 'task-description';
    description.textContent = task.description || '';
    
    const footer = document.createElement('div');
    footer.className = 'task-footer';
    
    const userBadge = document.createElement('div');
    userBadge.className = 'user-badge';
    userBadge.textContent = task.user_email ? task.user_email.charAt(0).toUpperCase() : '?';
    userBadge.title = task.user_email || 'Usuário desconhecido';
    
    footer.appendChild(userBadge);
    
    taskCard.appendChild(title);
    taskCard.appendChild(description);
    taskCard.appendChild(footer);
    
    // Event listeners para a tarefa
    taskCard.addEventListener('click', () => openTaskModal(task.id));
    
    // Funcionalidade de arrastar e soltar
    taskCard.addEventListener('dragstart', (e) => {
        e.dataTransfer.setData('text/plain', task.id);
    });
    
    return taskCard;
}

// Configurar funcionalidade de arrastar e soltar
document.addEventListener('DOMContentLoaded', () => {
    // Permitir soltar nas colunas
    document.addEventListener('dragover', (e) => {
        e.preventDefault();
    });
    
    document.addEventListener('drop', async (e) => {
        e.preventDefault();
        
        // Verificar se o alvo é uma coluna
        const column = e.target.closest('.column');
        if (!column) return;
        
        // Obter o ID da tarefa e o novo status
        const taskId = parseInt(e.dataTransfer.getData('text/plain'));
        const newStatus = column.classList.contains('pending-column') ? 'pending' :
                         column.classList.contains('doing-column') ? 'doing' :
                         column.classList.contains('done-column') ? 'done' : null;
        
        if (!newStatus) return;
        
        try {
            // Atualizar a tarefa no servidor
            const response = await fetch(`http://localhost:5000/tasks/${taskId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    status: newStatus
                })
            });
            
            if (response.ok) {
                // Recarregar as tarefas se a atualização for bem-sucedida
                loadTasks();
            } else {
                const error = await response.json();
                alert(error.error || 'Erro ao mover tarefa');
            }
        } catch (error) {
            console.error('Erro ao mover tarefa:', error);
            alert('Erro de conexão com o servidor');
        }
    });
});
