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

// --- Helpers ---
function isCompleted(item) {
    return Boolean(item.config?.completed) || item.state === 'completed';
}

function escapeHTML(str = '') {
    const div = document.createElement('div');
    div.textContent = String(str);
    return div.innerHTML;
}

// --- 4 UI States ---
function showLoading(message = 'Loading data...') {
    resultsGrid.innerHTML = '';
    statusContainer.innerHTML = `
        <div class="state-box loading-state" role="status">
            <div class="spinner"></div>
            <p>${escapeHTML(message)}</p>
        </div>
    `;
}

function showError(message) {
    resultsGrid.innerHTML = '';
    statusContainer.innerHTML = `
        <div class="state-box error-banner" role="alert">
            <h3>Request Failed</h3>
            <p>${escapeHTML(message)}</p>
            <button type="button" id="retry-btn" class="btn-retry">Retry</button>
        </div>
    `;
    document.getElementById('retry-btn')?.addEventListener('click', loadDashboard);
}

function showEmpty(message = 'No matching items found.') {
    resultsGrid.innerHTML = '';
    statusContainer.innerHTML = `
        <div class="state-box empty-state">
            <h3>Empty State</h3>
            <p>${escapeHTML(message)}</p>
        </div>
    `;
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
    const filtered = getFilteredResources();

    if (filtered.length === 0) {
        showEmpty('No matching tasks/resources found for the current filter.');
        return;
    }

    clearStatus();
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
        showError(error.message);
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
            showError(error.message);
        }
    }

    if (action === 'delete') {
        try {
            await deleteResource(id);
            resources.splice(index, 1);
            renderSuccess();
        } catch (error) {
            showError(error.message);
        }
    }
}

// --- Initial Load ---
async function loadDashboard() {
    showLoading('Fetching resources from API...');
    try {
        // Fetch initial resources (empty array for demonstration)
        const initialIds = [];
        resources = await fetchResources(initialIds);
        renderSuccess();
    } catch (error) {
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