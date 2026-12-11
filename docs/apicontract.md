# API Contract Specification

This document defines the exact JSON request and response shapes, HTTP methods, status codes, and standard data structures for the service.

## 1. General Conventions

* **Base URL:** `https://api.example.com/v1`
* **Content-Type:** All requests with a payload and all responses must use `application/json`.
* **Authentication:** Bearer token required in the `Authorization` header (`Authorization: Bearer <token>`).
* **Timestamps:** All date and time fields follow the ISO 8601 standard in UTC (`YYYY-MM-DDTHH:mm:ssZ`).
* **Identifiers:** All resource IDs are UUID v4 strings.

---

## 2. Standard Response Envelopes

### Success Envelope (Single Resource)
```json
{
  "status": "success",
  "data": {},
  "meta": {
    "request_id": "req_8f92a1b4c3d5",
    "timestamp": "2026-12-11T13:50:00Z"
  }
}
```

### Success Envelope (Paginated Collection)
```json
{
  "status": "success",
  "data": [],
  "pagination": {
    "total_items": 100,
    "total_pages": 10,
    "current_page": 1,
    "per_page": 10,
    "next_page": 2,
    "prev_page": null
  },
  "meta": {
    "request_id": "req_8f92a1b4c3d5",
    "timestamp": "2026-12-11T13:50:00Z"
  }
}
```

### Error Envelope
```json
{
  "status": "error",
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "The request payload contains invalid parameters.",
    "details": [
      {
        "field": "email",
        "issue": "Must be a valid email address format."
      }
    ]
  },
  "meta": {
    "request_id": "req_8f92a1b4c3d5",
    "timestamp": "2026-12-11T13:50:00Z"
  }
}
```

---

## 3. Endpoints

### 3.1 Create Resource
* **Endpoint:** `POST /resources`
* **Description:** Creates a new resource item.

#### Request Body
| Field | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `name` | string | Yes | Human-readable name of the resource (3-64 chars). |
| `type` | string | Yes | Enum: `"standard"`, `"premium"`, `"enterprise"`. |
| `tags` | array[string] | No | Optional list of categorization tags. |
| `config` | object | No | Key-value configuration settings. |

```json
{
  "name": "Primary Production Node",
  "type": "enterprise",
  "tags": ["production", "us-east"],
  "config": {
    "auto_scale": true,
    "max_retries": 3
  }
}
```

#### Response (`201 Created`)
```json
{
  "status": "success",
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "name": "Primary Production Node",
    "type": "enterprise",
    "state": "provisioning",
    "tags": ["production", "us-east"],
    "config": {
      "auto_scale": true,
      "max_retries": 3
    },
    "created_at": "2026-12-11T13:50:00Z",
    "updated_at": "2026-12-11T13:50:00Z"
  },
  "meta": {
    "request_id": "req_1a2b3c4d5e6f",
    "timestamp": "2026-12-11T13:50:00Z"
  }
}
```

---

### 3.2 Retrieve Resource
* **Endpoint:** `GET /resources/{id}`
* **Description:** Retrieves the details of a specific resource by ID.

#### Path Parameters
| Parameter | Type | Description |
| :--- | :--- | :--- |
| `id` | string (UUID) | Unique identifier of the resource. |

#### Response (`200 OK`)
```json
{
  "status": "success",
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "name": "Primary Production Node",
    "type": "enterprise",
    "state": "active",
    "tags": ["production", "us-east"],
    "config": {
      "auto_scale": true,
      "max_retries": 3
    },
    "created_at": "2026-12-11T13:50:00Z",
    "updated_at": "2026-12-11T13:52:10Z"
  },
  "meta": {
    "request_id": "req_7g8h9i0j1k2l",
    "timestamp": "2026-12-11T13:55:00Z"
  }
}
```

---

### 3.3 Update Resource
* **Endpoint:** `PATCH /resources/{id}`
* **Description:** Partially updates an existing resource. Only provided fields are modified.

#### Request Body
| Field | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `name` | string | No | Updated name of the resource. |
| `tags` | array[string] | No | Replaces the existing tag array. |
| `config` | object | No | Merges with existing configuration settings. |

```json
{
  "name": "Primary Production Node v2",
  "config": {
    "max_retries": 5
  }
}
```

#### Response (`200 OK`)
```json
{
  "status": "success",
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "name": "Primary Production Node v2",
    "type": "enterprise",
    "state": "active",
    "tags": ["production", "us-east"],
    "config": {
      "auto_scale": true,
      "max_retries": 5
    },
    "created_at": "2026-12-11T13:50:00Z",
    "updated_at": "2026-12-11T14:00:00Z"
  },
  "meta": {
    "request_id": "req_3m4n5o6p7q8r",
    "timestamp": "2026-12-11T14:00:00Z"
  }
}
```

---

### 3.4 Delete Resource
* **Endpoint:** `DELETE /resources/{id}`
* **Description:** Permanently deletes a resource.

#### Response (`204 No Content`)
*Empty response body.*

---

## 4. Standard HTTP Status & Error Codes

| HTTP Status | Error Code | Description |
| :--- | :--- | :--- |
| `400 Bad Request` | `INVALID_JSON` | Malformed JSON syntax in request body. |
| `401 Unauthorized` | `UNAUTHENTICATED` | Missing, invalid, or expired authentication token. |
| `403 Forbidden` | `PERMISSION_DENIED` | Authenticated user lacks rights to perform the action. |
| `404 Not Found` | `RESOURCE_NOT_FOUND` | The requested resource ID does not exist. |
| `409 Conflict` | `RESOURCE_CONFLICT` | Operation conflicts with the current state of the resource. |
| `422 Unprocessable Entity` | `VALIDATION_ERROR` | JSON syntax is valid, but semantic validation failed. |
| `429 Too Many Requests` | `RATE_LIMIT_EXCEEDED` | Client has exceeded the allowed request rate. |
| `500 Internal Server Error` | `INTERNAL_ERROR` | Unexpected server-side failure. |