// js/app.js
import {
    fetchResources,
    createResource,
    updateResource,
    deleteResource,
} from './services/apiService.js';

// State
let resources = [];
let searchQuery = '';
let selectedType = 'all'; // 'all' | 'standard' | 'premium' | 'enterprise'
let selectedStatus = 'all'; // 'all' | 'completed' | 'pending'
let loadFailed = false;
let toastTimeout;

// DOM Elements
const statusContainer = document.getElementById('status-container');
const resultsGrid = document.getElementById('results-grid');
const searchInput = document.getElementById('search-input');
const typeFilter = document.getElementById('type-filter');
const statusFilter = document.getElementById('status-filter');
const createForm = document.getElementById('resource-form');
const nameInput = document.getElementById('resource-name');
const typeInput = document.getElementById('resource-type');
const tagsInput = document.getElementById('resource-tags');
const statsEl = document.getElementById('stats-counter');
const toastContainer = document.getElementById('toast-container');

// --- Helpers ---
function isCompleted(item) {
    return Boolean(item.config?.completed) || item.state === 'completed';
}

function escapeHTML(str = '') {
    const div = document.createElement('div');
    div.textContent = String(str);
    return div.innerHTML;
}

// --- UI States ---
function showLoading(message = 'Loading tasks...') {
    statusContainer.innerHTML = `<span class="sr-only" role="status">${escapeHTML(message)}</span>`;
    resultsGrid.setAttribute('aria-busy', 'true');
    resultsGrid.innerHTML = Array.from({ length: 3 }, () => `
        <article class="skeleton-card" aria-hidden="true">
            <div class="skeleton-line skeleton-line--short"></div>
            <div class="skeleton-line skeleton-line--title"></div>
            <div class="skeleton-line skeleton-line--meta"></div>
            <div class="skeleton-actions">
                <div class="skeleton-line"></div>
                <div class="skeleton-line skeleton-line--button"></div>
            </div>
        </article>
    `).join('');
}

function showError(message = 'Something went wrong. Please try again.') {
    toastContainer.replaceChildren();
    const toast = document.createElement('div');
    toast.className = 'error-toast';
    toast.setAttribute('role', 'alert');

    const text = document.createElement('p');
    text.textContent = message;
    const dismiss = document.createElement('button');
    dismiss.type = 'button';
    dismiss.className = 'toast-dismiss';
    dismiss.setAttribute('aria-label', 'Dismiss notification');
    dismiss.textContent = '×';
    dismiss.addEventListener('click', dismissToast);
    toast.append(text, dismiss);
    toastContainer.append(toast);

    window.clearTimeout(toastTimeout);
    toastTimeout = window.setTimeout(dismissToast, 6000);
}

function dismissToast() {
    window.clearTimeout(toastTimeout);
    toastContainer.replaceChildren();
}

function showEmpty({ title, message, actionLabel, action }) {
    resultsGrid.removeAttribute('aria-busy');
    statusContainer.innerHTML = `
        <div class="state-box empty-state">
            <span class="empty-state-icon" aria-hidden="true">✓</span>
            <h2 class="empty-state-title">${escapeHTML(title)}</h2>
            <p class="empty-state-desc">${escapeHTML(message)}</p>
            ${actionLabel ? `<button type="button" class="btn btn-secondary empty-state-action">${escapeHTML(actionLabel)}</button>` : ''}
        </div>
    `;
    resultsGrid.replaceChildren();
    if (action) statusContainer.querySelector('.empty-state-action')?.addEventListener('click', action);
}

function showLoadFailure() {
    showEmpty({
        title: 'Tasks are unavailable',
        message: 'We couldn’t load your tasks. Check your connection and try again.',
        actionLabel: 'Retry',
        action: loadDashboard,
    });
}

function clearStatus() {
    statusContainer.innerHTML = '';
}

// --- Filtering & Rendering ---
function getFilteredResources() {
    const q = searchQuery.trim().toLowerCase();

    return resources.filter((item) => {
        const matchesSearch =
            !q ||
            item.name?.toLowerCase().includes(q) ||
            (Array.isArray(item.tags) && item.tags.some(t => t.toLowerCase().includes(q)));

        const matchesType = selectedType === 'all' || item.type === selectedType;

        const done = isCompleted(item);
        const matchesStatus =
            selectedStatus === 'all' ||
            (selectedStatus === 'completed' && done) ||
            (selectedStatus === 'pending' && !done);

        return matchesSearch && matchesType && matchesStatus;
    });
}

function updateStats() {
    if (!statsEl) return;
    const total = resources.length;
    const doneCount = resources.filter(isCompleted).length;
    statsEl.textContent = `Total: ${total} | Completed: ${doneCount} | Pending: ${total - doneCount}`;
}

function renderSuccess() {
    updateStats();
    if (loadFailed) {
        showLoadFailure();
        return;
    }

    const filtered = getFilteredResources();

    if (filtered.length === 0) {
        resultsGrid.removeAttribute('aria-busy');
        if (resources.length === 0) {
            showEmpty({
                title: 'Your workspace is clear',
                message: 'Add a task to start organizing your day, week, or month.',
                actionLabel: 'Create a task',
                action: () => nameInput?.focus(),
            });
        } else {
            showEmpty({
                title: 'No matching tasks',
                message: 'Try another search or clear the selected filters.',
                actionLabel: 'Clear filters',
                action: () => {
                    if (searchInput) searchInput.value = '';
                    if (typeFilter) typeFilter.value = 'all';
                    if (statusFilter) statusFilter.value = 'all';
                    searchQuery = '';
                    selectedType = 'all';
                    selectedStatus = 'all';
                    renderSuccess();
                },
            });
        }
        return;
    }

    clearStatus();
    resultsGrid.removeAttribute('aria-busy');
    resultsGrid.innerHTML = filtered.map((item) => {
        const done = isCompleted(item);
        const tagsHtml = Array.isArray(item.tags) && item.tags.length > 0
            ? `<div class="tags">${item.tags.map(tag => `<span class="tag">#${escapeHTML(tag)}</span>`).join('')}</div>`
            : '';

        return `
            <article class="task-card ${done ? 'completed' : ''}" data-id="${escapeHTML(item.id)}">
                <div class="card-top">
                    <span class="badge type-${escapeHTML(item.type)}">${escapeHTML(item.type)}</span>
                    <span class="badge state">${done ? 'Completed' : escapeHTML(item.state || 'active')}</span>
                </div>
                <h3 class="card-title">${escapeHTML(item.name)}</h3>
                ${tagsHtml}
                <small class="meta-id">ID: ${escapeHTML(item.id)}</small>
                <div class="card-actions">
                    <button type="button" class="btn-toggle" data-action="toggle" data-id="${escapeHTML(item.id)}">
                        ${done ? 'Mark Pending' : 'Mark Completed'}
                    </button>
                    <button type="button" class="btn-delete" data-action="delete" data-id="${escapeHTML(item.id)}">
                        Delete
                    </button>
                </div>
            </article>
        `;
    }).join('');
}

// --- CRUD Handlers ---
async function handleCreate(e) {
    e.preventDefault();
    const name = nameInput?.value.trim();
    const type = typeInput?.value || 'standard';
    const rawTags = tagsInput?.value || '';

    if (!name || name.length < 3 || name.length > 64) {
        showError('Name must be between 3 and 64 characters.');
        return;
    }

    const tags = rawTags
        .split(',')
        .map(t => t.trim())
        .filter(Boolean);

    try {
        const created = await createResource({
            name,
            type,
            tags,
            config: { completed: false },
        });
        resources.unshift(created);
        createForm.reset();
        renderSuccess();
    } catch (error) {
        showError(error.message || 'Unable to create the task.');
    }
}

async function handleGridClick(e) {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;

    const action = btn.dataset.action;
    const id = btn.dataset.id;
    const index = resources.findIndex(r => String(r.id) === String(id));
    if (index === -1) return;

    const current = resources[index];

    if (action === 'toggle') {
        const nextCompleted = !isCompleted(current);
        try {
            const updated = await updateResource(id, {
                config: {
                    ...(current.config || {}),
                    completed: nextCompleted,
                },
            });
            resources[index] = updated;
            renderSuccess();
        } catch (error) {
            showError(error.message || 'Unable to update the task.');
        }
    }

    if (action === 'delete') {
        try {
            await deleteResource(id);
            resources.splice(index, 1);
            renderSuccess();
        } catch (error) {
            showError(error.message || 'Unable to delete the task.');
        }
    }
}

// --- Initial Load ---
async function loadDashboard() {
    showLoading('Fetching resources from API...');
    loadFailed = false;
    try {
        // Fetch initial resources (empty array for demonstration)
        const initialIds = [];
        resources = await fetchResources(initialIds);
        renderSuccess();
    } catch (error) {
        loadFailed = true;
        showLoadFailure();
        showError(error.message || 'Unable to connect to the service.');
    }
}

// Listeners
searchInput?.addEventListener('input', (e) => {
    searchQuery = e.target.value;
    renderSuccess();
});

typeFilter?.addEventListener('change', (e) => {
    selectedType = e.target.value;
    renderSuccess();
});

statusFilter?.addEventListener('change', (e) => {
    selectedStatus = e.target.value;
    renderSuccess();
});

createForm?.addEventListener('submit', handleCreate);
resultsGrid?.addEventListener('click', handleGridClick);

loadDashboard();