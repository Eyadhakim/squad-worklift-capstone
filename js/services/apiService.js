// js/services/apiService.js

const BASE_URL = 'https://api.example.com/v1';

// function to get the auth token from localStorage
function getAuthToken() {
    return localStorage.getItem('auth_token') || '';
}

// request function to handle API requests with error handling
async function request(endpoint, options = {}) {
    const token = getAuthToken();

    const headers = {
        'Accept': 'application/json',
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
        ...options.headers,
    };

    const response = await fetch(`${BASE_URL}${endpoint}`, {
        ...options,
        headers,
    });

    // Handle 204 No Content responses
    const isNoContent = response.status === 204;
    let payload = null;

    if (!isNoContent) {
        const text = await response.text();
        if (text) {
            payload = JSON.parse(text);
        }
    }

    // Mandatory HTTP Status Guard (4xx / 5xx)
    if (!response.ok) {
        const apiError = payload?.error;
        const detailsText = Array.isArray(apiError?.details) && apiError.details.length > 0
            ? ` (${apiError.details.map(d => `${d.field}: ${d.issue}`).join(', ')})`
            : '';

        const message = apiError?.message
            ? `${apiError.message}${detailsText} [${apiError.code || response.status}]`
            : `HTTP Error ${response.status}: Request failed.`;

        const err = new Error(message);
        err.status = response.status;
        err.code = apiError?.code;
        err.details = apiError?.details;
        throw err;
    }

    return isNoContent ? null : payload;
}

// fetchResourceById function to fetch a single resource by ID
export async function getResourceById(id) {
    const res = await request(`/resources/${encodeURIComponent(id)}`, {
        method: 'GET',
    });
    return res.data;
}

// fetchResources function to fetch multiple resources by IDs
export async function fetchResources(ids = []) {
    if (!Array.isArray(ids) || ids.length === 0) {
        return [];
    }
    const items = await Promise.all(
        ids.map(async (id) => {
            const res = await getResourceById(id);
            return res;
        })
    );
    return items;
}

// basic CRUD operations for resources
export async function createResource({ name, type = 'standard', tags = [], config = {} }) {
    const res = await request('/resources', {
        method: 'POST',
        body: JSON.stringify({
            name,
            type,
            tags,
            config,
        }),
    });
    return res.data;
}

export async function updateResource(id, updates) {
    const res = await request(`/resources/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify(updates),
    });
    return res.data;
}

// deleteResource function with HTTP Status Guard
export async function deleteResource(id) {
    await request(`/resources/${encodeURIComponent(id)}`, {
        method: 'DELETE',
    });
    return true;
}